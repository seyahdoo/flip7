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
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', HOST_TRANSFER_MS: '600' },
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
