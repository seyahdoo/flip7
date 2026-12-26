import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { io } from 'socket.io-client';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let server;
let url;
const sockets = [];

before(async () => {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  url = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', HOST_TRANSFER_MS: '600', MATCH_START_MS: '400', MATCH_ROUND_MS: '300', MATCH_TURN_MS: '250' },
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  await once(server.stdout, 'data');
});

after(() => {
  for (const s of sockets) s.disconnect();
  server?.kill();
});

test('on Render, invites use the public address instead of private ones', async () => {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  const hosted = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), RENDER_EXTERNAL_URL: 'https://flip7.onrender.com' },
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  try {
    await once(hosted.stdout, 'data');
    const res = await fetch(`http://127.0.0.1:${port}/api/info`, { headers: { 'X-Forwarded-Proto': 'https' } });
    const info = await res.json();
    assert.equal(info.hosted, true);
    assert.deepEqual(info.urls, []);
    assert.match(info.origin, /^https:/);
  } finally {
    hosted.kill();
  }
});

async function client() {
  const s = io(url, { forceNew: true, reconnection: false });
  sockets.push(s);
  s.on('state', (state) => {
    s.state = state;
  });
  await once(s, 'connect');
  return s;
}

const send = (s, event, payload = {}) => s.timeout(3000).emitWithAck(event, payload);

async function until(check, message) {
  for (let i = 0; i < 100; i++) {
    if (check()) return;
    await sleep(30);
  }
  assert.fail(message);
}

test('malformed payloads do not crash the server', async () => {
  const s = await client();
  for (const event of [
    'room:create',
    'room:join',
    'lobby:target',
    'lobby:remove-bot',
    'game:choose-target',
    'game:choose-second-chance',
  ]) {
    assert.equal((await send(s, event, null)).ok, false, event);
  }
  assert.equal((await send(s, 'room:create', { name: 'Host' })).ok, true);
  // String() throws on this one inside the handler.
  assert.equal((await send(s, 'lobby:remove-bot', { playerId: { toString: 1 } })).ok, false);
  assert.equal(server.exitCode, null);
});

test('hosting passes on even when another player reconnects meanwhile', async () => {
  const host = await client();
  let guest = await client();
  const room = await send(host, 'room:create', { name: 'Host' });
  const seat = await send(guest, 'room:join', { code: room.code, name: 'Guest' });
  await send(host, 'game:start');
  host.disconnect();
  await sleep(150);
  guest.disconnect();
  await sleep(150);
  guest = await client();
  assert.equal((await send(guest, 'room:join', { code: room.code, token: seat.token })).ok, true);
  await until(() => guest.state?.hostId === seat.playerId, 'host was never transferred');
});

test('a remembered seat is reclaimed only once its tab is gone', async () => {
  const first = await client();
  const room = await send(first, 'room:create', { name: 'Host' });
  await send(first, 'lobby:add-bot');
  await send(first, 'game:start');
  const second = await client();
  const join = { code: room.code, token: room.token, resume: true };
  const refused = await send(second, 'room:join', join);
  assert.equal(refused.ok, false);
  assert.equal(refused.inUse, true);
  first.disconnect();
  await sleep(150);
  const res = await send(second, 'room:join', join);
  assert.equal(res.ok, true);
  assert.equal(res.playerId, room.playerId);
});

test('a rematch is distinguishable from the previous game', async () => {
  const s = await client();
  await send(s, 'room:create', { name: 'Host' });
  await send(s, 'lobby:add-bot');
  await send(s, 'game:start');
  await until(() => s.state?.gameId, 'no game state');
  const firstGame = s.state.gameId;
  await send(s, 'game:to-lobby');
  await send(s, 'game:start');
  await until(() => s.state?.gameId > firstGame, 'gameId did not change');
});

// Leave no waiting room behind for the next test to be matched into.
const leave = (...all) => Promise.all(all.map((s) => send(s, 'room:leave')));

test('matchmaking brings strangers together and starts without a host', async () => {
  const [host, a, b, c] = await Promise.all([client(), client(), client(), client()]);
  const own = await send(host, 'room:create', { name: 'Private' });
  const first = await send(a, 'room:match', { name: 'Ada' });
  assert.notEqual(first.code, own.code, 'matched into a private room');
  assert.equal(a.state.matchIn, null, 'counting down with one player');
  const second = await send(b, 'room:match', { name: 'ada' });
  assert.equal(second.code, first.code);
  assert.deepEqual(b.state.players.map((p) => p.name), ['Ada', 'ada 2']);
  assert.ok(a.state.matchIn > 0);
  assert.equal(a.state.hostId, null);
  assert.equal((await send(a, 'game:start')).ok, false, 'nobody hosts a matched room');
  await until(() => a.state.phase !== 'lobby', 'the game never started');
  // A running game takes no one in.
  const third = await send(c, 'room:match', { name: 'Cy' });
  assert.notEqual(third.code, first.code);
  await leave(host, a, b, c);
});

test('the countdown stops when a matched player leaves', async () => {
  const [a, b] = await Promise.all([client(), client()]);
  await send(a, 'room:match', { name: 'Ada' });
  await send(b, 'room:match', { name: 'Bo' });
  await leave(b);
  await sleep(600);
  assert.equal(a.state.phase, 'lobby');
  assert.equal(a.state.matchIn, null);
  await leave(a);
});

test('a full waiting room starts, and the next player gets a new one', async () => {
  const all = await Promise.all(Array.from({ length: 7 }, client));
  const codes = [];
  for (const [i, s] of all.entries()) codes.push((await send(s, 'room:match', { name: `P${i}` })).code);
  assert.equal(new Set(codes.slice(0, 6)).size, 1);
  assert.notEqual(codes[6], codes[0]);
  await leave(...all);
});

test('idle matched players are played for, and rounds follow by themselves', async () => {
  const [a, b] = await Promise.all([client(), client()]);
  await send(a, 'room:match', { name: 'Ada' });
  await send(b, 'room:match', { name: 'Bo' });
  let sawTurnTimer = false;
  a.on('state', (s) => {
    sawTurnTimer ||= s.autoActionIn > 0 && s.players.every((p) => p.connected);
  });
  for (let i = 0; i < 300 && !(a.state?.round >= 2); i++) await sleep(50);
  assert.ok(a.state.round >= 2, 'the second round never came');
  assert.ok(sawTurnTimer);
  await leave(a, b);
});

test('someone waiting alone can play bots, but only while alone', async () => {
  const [a, b] = await Promise.all([client(), client()]);
  await send(a, 'room:match', { name: 'Ada' });
  await send(b, 'room:match', { name: 'Bo' });
  assert.equal((await send(a, 'match:bots')).ok, false);
  await leave(b);
  assert.equal((await send(a, 'match:bots')).ok, true);
  await until(() => a.state.phase !== 'lobby', 'no game with bots');
  assert.equal(a.state.players.filter((p) => p.isBot).length, 3);
  await leave(a);
});

test('a private game never plays for someone who is connected', async () => {
  const s = await client();
  await send(s, 'room:create', { name: 'Host' });
  await send(s, 'lobby:add-bot');
  assert.equal((await send(s, 'match:bots')).ok, false);
  await send(s, 'game:start');
  await until(() => s.state?.gameId, 'no game state');
  await sleep(600);
  assert.equal(s.state.autoActionIn, null);
  assert.equal(s.state.matchIn, null);
});
