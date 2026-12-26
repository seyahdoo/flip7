import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import QRCode from 'qrcode';
import { Game } from './game.js';
import { botWantsStay, chooseBotTarget } from './bots.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
// Render sets this to the service's public https://….onrender.com address.
const PUBLIC_URL = process.env.RENDER_EXTERNAL_URL || '';

// Pick LAN addresses friends can actually reach. Prefer real Wi-Fi/Ethernet
// private addresses over APIPA, CGNAT and virtual adapters (Tailscale, Hyper-V,
// VirtualBox, Docker), which are common on dev machines.
function lanUrls() {
  const scored = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const net of list || []) {
      if (net.family !== 'IPv4' || net.internal) continue;
      const ip = net.address;
      if (/^169\.254\./.test(ip)) continue; // APIPA / link-local: unreachable
      if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) continue; // CGNAT / Tailscale
      const virtual = /vEthernet|tailscale|virtualbox|vmware|hyper-?v|docker|default switch|bridge|local area connection|loopback|wsl|npcap/i.test(name);
      const wifi = /wi-?fi|wlan|wireless/i.test(name);
      const ethernet = /ethernet/i.test(name);
      const privateIp = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
      let score = privateIp ? 20 : 8;
      if (wifi) score += 30;
      if (ethernet) score += 10;
      if (virtual) score -= 50;
      if (/^192\.168\.56\./.test(ip)) score -= 40; // VirtualBox host-only default
      scored.push({ url: `http://${ip}:${PORT}`, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  const usable = scored.filter((entry) => entry.score > 0);
  return (usable.length ? usable : scored).map((entry) => entry.url);
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  serveClient: true,
  pingInterval: 10000,
  pingTimeout: 20000,
});

app.disable('x-powered-by');
// Behind a host's proxy, trust its headers so req.protocol is https.
if (PUBLIC_URL) app.set('trust proxy', 1);
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0, etag: true, index: 'index.html' }));

app.get('/health', (_req, res) => res.json({ ok: true, rooms: rooms.size }));

app.get('/api/info', (req, res) => {
  res.json({
    hosted: Boolean(PUBLIC_URL),
    // The machine's own addresses are private to the host, so players can't use them.
    urls: PUBLIC_URL ? [] : lanUrls(),
    local: `http://localhost:${PORT}`,
    origin: `${req.protocol}://${req.get('host')}`,
  });
});

app.get('/api/qr', async (req, res) => {
  const url = String(req.query.url || '');
  if (!/^https?:\/\//i.test(url) || url.length > 400) {
    res.status(400).json({ error: 'Invalid URL' });
    return;
  }
  try {
    const svg = await QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      width: 260,
      color: { dark: '#181818', light: '#ffffff' },
    });
    res.type('image/svg+xml').set('Cache-Control', 'public, max-age=300').send(svg);
  } catch {
    res.status(500).json({ error: 'Could not create QR code' });
  }
});

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------

/** @type {Map<string, Room>} */
const rooms = new Map();
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_PLAYERS = 18;
const MIN_PLAYERS = 2;
const ALLOWED_TARGETS = [100, 150, 200, 300];
const DISCONNECT_AUTOPLAY_MS = 20000;
const HOST_TRANSFER_MS = Number(process.env.HOST_TRANSFER_MS) || 15000;
const LOBBY_DROP_MS = 90000;
// Matchmaking rooms have no host, so everything in them moves on by itself.
const MATCH_PLAYERS = 6;
const MATCH_BOTS = 3;
const MATCH_START_MS = Number(process.env.MATCH_START_MS) || 15000;
const MATCH_FULL_MS = Math.min(3000, MATCH_START_MS);
const MATCH_ROUND_MS = Number(process.env.MATCH_ROUND_MS) || 12000;
const MATCH_TURN_MS = Number(process.env.MATCH_TURN_MS) || 30000;
const MATCH_IDLE_MS = Math.min(5000, MATCH_TURN_MS); // after missing two turns in a row
const MATCH_LEFT_MS = 1500;
const BOT_THINK_MIN_MS = 800;
const BOT_THINK_MAX_MS = 1500;
const BOT_NAMES = [
  'Ada',
  'Bo',
  'Cleo',
  'Dax',
  'Echo',
  'Fern',
  'Gus',
  'Hana',
  'Iris',
  'Jax',
  'Kira',
  'Lumi',
  'Milo',
  'Nova',
  'Otis',
  'Pax',
  'Quinn',
  'Remy',
  'Sage',
  'Tess',
  'Uma',
  'Vex',
  'Wren',
  'Yuki',
];

function randomCode() {
  let code;
  let guard = 0;
  do {
    code = Array.from({ length: 4 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('');
    guard++;
  } while (rooms.has(code) && guard < 200);
  return code;
}

function newId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function sanitizeName(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(cleaned).slice(0, 16).join('');
}

function makeRoom(hostPlayer, { match = false } = {}) {
  return {
    code: randomCode(),
    match,
    maxPlayers: match ? MATCH_PLAYERS : MAX_PLAYERS,
    hostId: hostPlayer.id,
    players: [hostPlayer],
    targetScore: 200,
    game: null,
    createdAt: Date.now(),
    lastActive: Date.now(),
    autoTimer: null,
    autoActionAt: null,
    autoActionFor: null,
    autoKey: null,
    matchTimer: null,
    matchAt: null,
    matchKey: null,
    botTimer: null,
    botActionFor: null,
    hostTimer: null,
    gameSeq: 0,
    removeTimers: new Map(),
  };
}

function findPlayer(room, playerId) {
  return room.players.find((p) => p.id === playerId) || null;
}

function isHost(room, player) {
  return !room.match && room.hostId === player.id;
}

function connectedHumans(room) {
  return room.players.filter((p) => p.connected && !p.isBot);
}

function nextBotName(room) {
  const used = new Set(room.players.map((p) => p.name.toLowerCase()));
  for (const name of BOT_NAMES) {
    const candidate = `Bot ${name}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  let n = 2;
  while (used.has(`bot ${n}`)) n++;
  return `Bot ${n}`;
}

function lobbyState(room) {
  return {
    phase: 'lobby',
    code: room.code,
    match: room.match,
    matchIn: room.matchAt ? Math.max(0, room.matchAt - Date.now()) : null,
    hostId: room.match ? null : room.hostId,
    targetScore: room.targetScore,
    maxPlayers: room.maxPlayers,
    minPlayers: MIN_PLAYERS,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      connected: p.connected,
      isHost: !room.match && p.id === room.hostId,
      isBot: !!p.isBot,
    })),
    autoActionIn: null,
    autoActionFor: null,
  };
}

function gameState(room) {
  const state = room.game.publicState();
  state.code = room.code;
  state.gameId = room.gameSeq;
  state.match = room.match;
  state.matchIn = room.matchAt ? Math.max(0, room.matchAt - Date.now()) : null;
  state.hostId = room.match ? null : room.hostId;
  state.maxPlayers = room.maxPlayers;
  for (const p of state.players) {
    const rp = findPlayer(room, p.id);
    p.connected = !!(rp && rp.connected);
    p.isHost = !room.match && p.id === room.hostId;
    p.isBot = !!(rp && rp.isBot);
  }
  // Send time remaining, not a timestamp: device clocks rarely match the server.
  state.autoActionIn = room.autoActionAt ? Math.max(0, room.autoActionAt - Date.now()) : null;
  state.autoActionFor = room.autoActionFor;
  return state;
}

function publicState(room) {
  return room.game ? gameState(room) : lobbyState(room);
}

function broadcast(room) {
  room.lastActive = Date.now();
  ensureAutoTimer(room);
  ensureBotTimer(room);
  ensureMatchTimer(room);
  const snapshot = publicState(room);
  room.game?.clearEvents?.();
  io.to(room.code).emit('state', snapshot);
}

function touch(room) {
  room.lastActive = Date.now();
}

// ---------------------------------------------------------------------------
// Host / disconnect timers
// ---------------------------------------------------------------------------

function scheduleHostCheck(room) {
  const host = findPlayer(room, room.hostId);
  const candidates = connectedHumans(room);
  if (host?.connected || !candidates.length) {
    clearTimeout(room.hostTimer);
    room.hostTimer = null;
    return;
  }
  if (!host) {
    // The host's seat is gone, so there is nobody to wait for.
    clearTimeout(room.hostTimer);
    room.hostTimer = null;
    room.hostId = candidates[0].id;
    return;
  }
  // Other players coming and going must not cancel or restart the countdown.
  if (room.hostTimer) return;
  room.hostTimer = setTimeout(() => {
    room.hostTimer = null;
    const currentHost = findPlayer(room, room.hostId);
    if (!currentHost?.connected) {
      const next = connectedHumans(room)[0];
      if (next) {
        room.hostId = next.id;
        broadcast(room);
      }
    }
  }, HOST_TRANSFER_MS);
}

function currentActor(room) {
  const g = room.game;
  if (!g) return null;
  if (g.pending) return g.pending.actorId;
  if (g.phase === 'playing') return g.currentPlayer()?.id || null;
  return null;
}

// How long this player may take before the server plays for them. Null: as long
// as they like.
function autoDelay(room, player) {
  if (!player || player.isBot) return null;
  if (!player.connected) return room.match && player.left ? MATCH_LEFT_MS : DISCONNECT_AUTOPLAY_MS;
  if (!room.match) return null;
  return player.idle >= 2 ? MATCH_IDLE_MS : MATCH_TURN_MS;
}

function ensureAutoTimer(room) {
  const actorId = currentActor(room);
  const actor = actorId ? findPlayer(room, actorId) : null;
  const delay = autoDelay(room, actor);

  if (delay === null) {
    clearTimeout(room.autoTimer);
    room.autoTimer = null;
    room.autoActionAt = null;
    room.autoActionFor = null;
    return;
  }

  // Keep the existing countdown if it is already running for this very decision.
  const key = `${actorId}:${actor.connected}:${!!actor.left}:${room.gameSeq}:${room.game.eventSeq}`;
  if (room.autoTimer && room.autoKey === key) return;

  clearTimeout(room.autoTimer);
  room.autoKey = key;
  room.autoActionFor = actorId;
  room.autoActionAt = Date.now() + delay;
  room.autoTimer = setTimeout(() => {
    room.autoTimer = null;
    runAutoAction(room);
  }, delay);
}

function runAutoAction(room) {
  const g = room.game;
  if (!g) return;
  const actorId = currentActor(room);
  if (!actorId) return;
  const actor = findPlayer(room, actorId);
  if (autoDelay(room, actor) === null) {
    ensureAutoTimer(room);
    return;
  }
  touch(room);
  if (actor.connected) actor.idle = (actor.idle || 0) + 1;
  if (g.pending) {
    const eligible = g.pending.eligible;
    if (!eligible.length) {
      ensureAutoTimer(room);
      return;
    }
    const self = eligible.includes(actorId) ? actorId : eligible[0];
    if (g.pending.type === 'target') g.chooseTarget(actorId, self);
    else g.chooseSecondChanceGive(actorId, self);
  } else if (g.phase === 'playing') {
    // Without a number there is nothing to bust on, so an absent player draws.
    if (g.countNumbers(g.currentPlayer()) === 0) g.hit(actorId);
    else g.stay(actorId);
  }
  broadcast(room);
}

// What a matchmaking room does next without anyone asking: start the game once
// two people are in, and deal the next round.
function matchStep(room) {
  if (!room.match) return null;
  const humans = connectedHumans(room).length;
  if (!room.game) {
    return humans >= MIN_PLAYERS ? { key: 'start', delay: MATCH_START_MS, run: () => startGame(room) } : null;
  }
  if (room.game.phase !== 'roundEnd' || !humans) return null;
  return {
    key: `round:${room.gameSeq}:${room.game.round}`,
    delay: MATCH_ROUND_MS,
    run: () => room.game.nextRound(),
  };
}

function ensureMatchTimer(room) {
  const step = matchStep(room);
  if (!step) {
    clearTimeout(room.matchTimer);
    room.matchTimer = null;
    room.matchAt = null;
    room.matchKey = null;
    return;
  }
  let at = room.matchKey === step.key ? room.matchAt : Date.now() + step.delay;
  // Nobody else can join a full room, so there is no reason to wait.
  if (!room.game && room.players.length >= room.maxPlayers) at = Math.min(at, Date.now() + MATCH_FULL_MS);
  if (room.matchKey === step.key && room.matchAt === at) return;
  clearTimeout(room.matchTimer);
  room.matchKey = step.key;
  room.matchAt = at;
  room.matchTimer = setTimeout(() => {
    room.matchTimer = null;
    room.matchAt = null;
    room.matchKey = null;
    matchStep(room)?.run();
    broadcast(room);
  }, Math.max(0, at - Date.now()));
}

// Seat everyone who is connected and deal.
function startGame(room) {
  for (const p of room.players) {
    if (!p.connected) clearPlayerTimers(room, p.id);
  }
  room.players = room.players.filter((p) => p.connected);
  if (!findPlayer(room, room.hostId)) room.hostId = room.players[0].id;
  room.gameSeq += 1;
  room.game = new Game({
    players: room.players.map((p) => ({ id: p.id, name: p.name })),
    targetScore: room.targetScore,
  });
  room.game.start();
}

function addBot(room) {
  room.players.push({
    id: newId('b'),
    token: null,
    name: nextBotName(room),
    connected: true,
    socketId: null,
    isBot: true,
  });
}

// The waiting room closest to starting, so players gather instead of spreading out.
function findMatchRoom() {
  let best = null;
  for (const room of rooms.values()) {
    if (!room.match || room.game || room.players.length >= room.maxPlayers) continue;
    if (!connectedHumans(room).length) continue;
    if (!best || room.players.length > best.players.length) best = room;
  }
  return best;
}

// Strangers can share a name; tell them apart with a number.
function freeName(room, name) {
  const taken = (x) => room.players.some((p) => p.name.toLowerCase() === x.toLowerCase());
  let candidate = name;
  for (let n = 2; taken(candidate); n++) candidate = `${Array.from(name).slice(0, 13).join('').trim()} ${n}`;
  return candidate;
}

function newPlayer(socket, name) {
  return {
    id: newId('p'),
    token: crypto.randomUUID(),
    name,
    connected: true,
    socketId: socket.id,
  };
}

function ensureBotTimer(room) {
  const g = room.game;
  const actorId = g ? currentActor(room) : null;
  const actor = actorId ? findPlayer(room, actorId) : null;
  const needed =
    !!(g && actor?.isBot && (g.pending || g.phase === 'playing'));

  if (!needed) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
    room.botActionFor = null;
    return;
  }

  if (room.botTimer && room.botActionFor === actorId) return;

  clearTimeout(room.botTimer);
  room.botActionFor = actorId;
  const delay =
    BOT_THINK_MIN_MS + Math.random() * (BOT_THINK_MAX_MS - BOT_THINK_MIN_MS);
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    runBotAction(room);
  }, delay);
}

function runBotAction(room) {
  const g = room.game;
  if (!g) return;
  const actorId = currentActor(room);
  const actor = actorId ? findPlayer(room, actorId) : null;
  if (!actor?.isBot) {
    ensureBotTimer(room);
    return;
  }
  touch(room);
  if (g.pending) {
    const targetId = chooseBotTarget(g, actorId);
    if (!targetId) {
      ensureBotTimer(room);
      return;
    }
    if (g.pending.type === 'target') g.chooseTarget(actorId, targetId);
    else g.chooseSecondChanceGive(actorId, targetId);
  } else if (g.phase === 'playing') {
    const me = g.playerById(actorId);
    if (me && botWantsStay(me) && g.stay(actorId).ok) {
      // banked
    } else {
      g.hit(actorId);
    }
  }
  broadcast(room);
}

function scheduleLobbyDrop(room, playerId) {
  clearTimeout(room.removeTimers.get(playerId));
  if (room.game) return;
  room.removeTimers.set(
    playerId,
    setTimeout(() => {
      room.removeTimers.delete(playerId);
      if (room.game) return;
      const p = findPlayer(room, playerId);
      if (!p || p.connected) return;
      room.players = room.players.filter((x) => x.id !== playerId);
      if (room.hostId === playerId) {
        const next = connectedHumans(room)[0];
        if (next) room.hostId = next.id;
      }
      broadcast(room);
      cleanupIfEmpty(room);
    }, LOBBY_DROP_MS),
  );
}

function clearPlayerTimers(room, playerId) {
  clearTimeout(room.removeTimers.get(playerId));
  room.removeTimers.delete(playerId);
}

function clearRoomTimers(room) {
  clearTimeout(room.autoTimer);
  clearTimeout(room.botTimer);
  clearTimeout(room.hostTimer);
  clearTimeout(room.matchTimer);
  for (const t of room.removeTimers.values()) clearTimeout(t);
  room.removeTimers.clear();
}

function cleanupIfEmpty(room) {
  if (room.players.length === 0) {
    rooms.delete(room.code);
    clearRoomTimers(room);
    return;
  }
  // A lobby with only bots (the last human left) has nobody to play it.
  if (!room.game && connectedHumans(room).length === 0 && room.players.every((p) => p.isBot)) {
    rooms.delete(room.code);
    clearRoomTimers(room);
  }
}

// ---------------------------------------------------------------------------
// Socket helpers
// ---------------------------------------------------------------------------

function ackError(ack, error) {
  if (typeof ack === 'function') ack({ ok: false, error });
}

function attachSocket(socket, room, player) {
  const previousRoom = socket.data.roomCode;
  const previousId = socket.data.playerId;
  if (previousRoom && (previousRoom !== room.code || previousId !== player.id)) {
    socket.leave(previousRoom);
  }
  socket.join(room.code);
  socket.data.roomCode = room.code;
  socket.data.playerId = player.id;
}

function loadRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return null;
  const room = rooms.get(code);
  if (!room) return null;
  const player = findPlayer(room, socket.data.playerId);
  if (!player) return null;
  player.idle = 0;
  return { room, player };
}

function broadcastError(socket, message) {
  socket.emit('toast', { type: 'error', message });
}

// ---------------------------------------------------------------------------
// Socket events
// ---------------------------------------------------------------------------

io.on('connection', (socket) => {
  socket.data.lastAction = 0;

  // Payloads come from the network and can be anything. Normalize them and keep
  // a handler error from taking down the server and every room with it.
  const on = (event, handler) => {
    socket.on(event, (payload, ack) => {
      if (typeof payload === 'function') {
        ack = payload;
        payload = {};
      }
      if (!payload || typeof payload !== 'object') payload = {};
      try {
        handler(payload, ack);
      } catch (err) {
        console.error(err);
        ackError(ack, 'Something went wrong. Try again.');
      }
    });
  };

  on('room:create', ({ name } = {}, ack) => {
    try {
      if (socket.data.roomCode) return ackError(ack, 'You are already in a room.');
      const clean = sanitizeName(name);
      if (!clean) return ackError(ack, 'Please enter a name.');
      const player = newPlayer(socket, clean);
      const room = makeRoom(player);
      rooms.set(room.code, room);
      attachSocket(socket, room, player);
      broadcast(room);
      if (typeof ack === 'function') {
        ack({ ok: true, code: room.code, playerId: player.id, token: player.token });
      }
    } catch (err) {
      console.error(err);
      ackError(ack, 'Could not create the room.');
    }
  });

  on('room:match', ({ name } = {}, ack) => {
    if (loadRoom(socket)) return ackError(ack, 'You are already in a room.');
    const clean = sanitizeName(name);
    if (!clean) return ackError(ack, 'Please enter a name.');
    let room = findMatchRoom();
    const player = newPlayer(socket, room ? freeName(room, clean) : clean);
    if (room) {
      room.players.push(player);
    } else {
      room = makeRoom(player, { match: true });
      rooms.set(room.code, room);
    }
    attachSocket(socket, room, player);
    broadcast(room);
    if (typeof ack === 'function') {
      ack({ ok: true, code: room.code, playerId: player.id, token: player.token });
    }
  });

  // For someone who doesn't want to wait for other people.
  on('match:bots', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room } = ctx;
    if (!room.match) return ackError(ack, 'Something went wrong. Try again.');
    if (room.game) return ackError(ack, 'The game already started.');
    if (connectedHumans(room).length > 1) return ackError(ack, 'Someone just joined. The game starts soon.');
    for (let i = 0; i < MATCH_BOTS; i++) addBot(room);
    startGame(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('room:join', ({ code, name, token, resume } = {}, ack) => {
    try {
      const roomCode = String(code || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{4}$/.test(roomCode)) return ackError(ack, 'Room codes are 4 letters.');
      const room = rooms.get(roomCode);
      if (!room) return ackError(ack, 'Room not found. Check the code.');

      // Reconnect path
      if (token) {
        const existing = room.players.find((p) => p.token === token);
        if (existing) {
          // A new tab offering a remembered seat must not take it from a tab
          // that is still playing.
          if (resume && existing.connected && existing.socketId !== socket.id) {
            if (typeof ack === 'function') ack({ ok: false, inUse: true, error: 'That seat is open in another tab.' });
            return;
          }
          if (existing.socketId && existing.socketId !== socket.id) {
            const old = io.sockets.sockets.get(existing.socketId);
            if (old) {
              old.emit('session:replaced');
              old.leave(room.code);
              old.data.roomCode = null;
              old.data.playerId = null;
            }
          }
          clearPlayerTimers(room, existing.id);
          existing.connected = true;
          existing.idle = 0;
          existing.socketId = socket.id;
          scheduleHostCheck(room);
          if (room.game) room.game.setConnected(existing.id, true);
          attachSocket(socket, room, existing);
          broadcast(room);
          if (typeof ack === 'function') {
            ack({ ok: true, code: room.code, playerId: existing.id, token: existing.token, reconnected: true });
          }
          return;
        }
      }

      if (room.game) return ackError(ack, 'That game has already started.');
      const clean = sanitizeName(name);
      if (!clean) return ackError(ack, 'Please enter a name.');
      if (room.players.length >= room.maxPlayers) return ackError(ack, 'That room is full.');
      if (room.players.some((p) => p.name.toLowerCase() === clean.toLowerCase())) {
        return ackError(ack, 'That name is already taken in this room.');
      }

      const player = newPlayer(socket, clean);
      room.players.push(player);
      attachSocket(socket, room, player);
      scheduleHostCheck(room);
      broadcast(room);
      if (typeof ack === 'function') {
        ack({ ok: true, code: room.code, playerId: player.id, token: player.token });
      }
    } catch (err) {
      console.error(err);
      ackError(ack, 'Could not join the room.');
    }
  });

  on('lobby:target', ({ target } = {}, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (room.game) return ackError(ack, 'The game already started.');
    if (!isHost(room, player)) return ackError(ack, 'Only the host can change settings.');
    const score = Number(target);
    if (!ALLOWED_TARGETS.includes(score)) return ackError(ack, 'Choose 100, 150, 200, or 300.');
    room.targetScore = score;
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('lobby:add-bot', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (room.game) return ackError(ack, 'The game already started.');
    if (!isHost(room, player)) return ackError(ack, 'Only the host can add bots.');
    if (room.players.length >= MAX_PLAYERS) return ackError(ack, 'The room is full (18 players).');
    addBot(room);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('lobby:remove-bot', ({ playerId } = {}, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (room.game) return ackError(ack, 'The game already started.');
    if (!isHost(room, player)) return ackError(ack, 'Only the host can remove bots.');
    const bot = findPlayer(room, String(playerId || ''));
    if (!bot || !bot.isBot) return ackError(ack, 'That player is not a bot.');
    room.players = room.players.filter((p) => p.id !== bot.id);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('game:start', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (room.game) return ackError(ack, 'The game already started.');
    if (!isHost(room, player)) return ackError(ack, 'Only the host can start the game.');
    const seated = room.players.filter((p) => p.connected);
    if (seated.length < MIN_PLAYERS) return ackError(ack, 'You need at least 2 players.');
    if (seated.length > MAX_PLAYERS) return ackError(ack, 'Too many players.');

    startGame(room);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('game:hit', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (!room.game) return ackError(ack, 'No game in progress.');
    const res = room.game.hit(player.id);
    if (!res.ok) return ackError(ack, res.error);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('game:stay', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (!room.game) return ackError(ack, 'No game in progress.');
    const res = room.game.stay(player.id);
    if (!res.ok) return ackError(ack, res.error);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('game:choose-target', ({ targetId } = {}, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (!room.game) return ackError(ack, 'No game in progress.');
    const res = room.game.chooseTarget(player.id, String(targetId || ''));
    if (!res.ok) return ackError(ack, res.error);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('game:choose-second-chance', ({ targetId } = {}, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (!room.game) return ackError(ack, 'No game in progress.');
    const res = room.game.chooseSecondChanceGive(player.id, String(targetId || ''));
    if (!res.ok) return ackError(ack, res.error);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('game:next-round', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (!room.game) return ackError(ack, 'No game in progress.');
    // With nobody else to wait for, a matched player can go on too.
    const alone = room.match && connectedHumans(room).length === 1;
    if (!alone && !isHost(room, player)) return ackError(ack, 'Only the host can start the next round.');
    const res = room.game.nextRound();
    if (!res.ok) return ackError(ack, res.error);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('game:play-again', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (!room.game) return ackError(ack, 'No game in progress.');
    if (!isHost(room, player)) return ackError(ack, 'Only the host can start a new game.');
    if (room.game.phase !== 'gameEnd') return ackError(ack, 'The game is not over yet.');
    const seated = room.players.filter((p) => p.connected);
    if (seated.length < MIN_PLAYERS) return ackError(ack, 'You need at least 2 connected players.');
    startGame(room);
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('game:to-lobby', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    if (!room.game) return ackError(ack, 'Already in the lobby.');
    if (!isHost(room, player)) return ackError(ack, 'Only the host can return to the lobby.');
    room.players = room.players.filter((p) => p.connected);
    if (!findPlayer(room, room.hostId)) room.hostId = room.players[0]?.id || null;
    room.game = null;
    touch(room);
    broadcast(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  on('room:leave', (_payload, ack) => {
    const ctx = loadRoom(socket);
    if (!ctx) return ackError(ack, 'You are not in a room.');
    const { room, player } = ctx;
    socket.leave(room.code);
    socket.data.roomCode = null;
    socket.data.playerId = null;

    if (!room.game) {
      clearPlayerTimers(room, player.id);
      room.players = room.players.filter((p) => p.id !== player.id);
      if (room.hostId === player.id) {
        const next = connectedHumans(room)[0];
        if (next) room.hostId = next.id;
      }
    } else {
      player.connected = false;
      player.left = true;
      player.socketId = null;
      room.game.setConnected(player.id, false);
      ensureAutoTimer(room);
      scheduleHostCheck(room);
    }
    if (typeof ack === 'function') ack({ ok: true });
    broadcast(room);
    cleanupIfEmpty(room);
  });

  socket.on('disconnect', () => {
    const ctx = loadRoom(socket);
    if (!ctx) return;
    const { room, player } = ctx;
    // Ignore a stale socket if the player already reconnected elsewhere.
    if (player.socketId && player.socketId !== socket.id) return;
    player.connected = false;
    player.socketId = null;
    if (room.game) room.game.setConnected(player.id, false);
    scheduleHostCheck(room);
    if (!room.game) scheduleLobbyDrop(room, player.id);
    touch(room);
    broadcast(room);
    cleanupIfEmpty(room);
  });
});

// ---------------------------------------------------------------------------
// Housekeeping
// ---------------------------------------------------------------------------

setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [code, room] of rooms) {
    if (connectedHumans(room).length === 0 && room.lastActive < cutoff) {
      console.log(`Removing idle room ${code}`);
      clearRoomTimers(room);
      rooms.delete(code);
    }
  }
}, 60 * 1000).unref();

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

server.listen(PORT, HOST, () => {
  if (PUBLIC_URL) {
    console.log(`FLIP 7 is running at ${PUBLIC_URL} (port ${PORT})`);
    return;
  }
  console.log('');
  console.log('  ♠ ♥  FLIP 7  ♦ ♣');
  console.log('  ------------------------------------');
  console.log(`  Local:  http://localhost:${PORT}`);
  for (const url of lanUrls()) console.log(`  LAN:    ${url}`);
  console.log('');
  console.log('  Share a LAN link with friends on the same Wi-Fi.');
  console.log('  Press Ctrl+C to stop.');
  console.log('');
});
