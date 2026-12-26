// FLIP 7 — browser client

import { LANGUAGES, lang, pickLang, setLang, t } from './i18n.js';

const appEl = document.getElementById('app');
const fxLayer = document.getElementById('fx-layer');
const toastLayer = document.getElementById('toasts');
// Modals live outside #app so game updates don't rebuild (and re-scroll) them.
const modalRoot = document.createElement('div');
appEl.after(modalRoot);

const TARGET_OPTIONS = [100, 150, 200, 300];
const NUM_COLORS = {
  0: ['#737a86', '#ffffff'],
  1: ['#ef4444', '#ffffff'],
  2: ['#f97316', '#27180a'],
  3: ['#f59e0b', '#27180a'],
  4: ['#facc15', '#27180a'],
  5: ['#a3e635', '#1c2907'],
  6: ['#22c55e', '#ffffff'],
  7: ['#14b8a6', '#04322d'],
  8: ['#06b6d4', '#032b36'],
  9: ['#3b82f6', '#ffffff'],
  10: ['#6366f1', '#ffffff'],
  11: ['#8b5cf6', '#ffffff'],
  12: ['#d946ef', '#ffffff'],
};
const ACTION_META = {
  freeze: {
    get label() { return t('Freeze'); },
    cls: 'freeze',
    get me() { return t('Freeze me'); },
    get them() { return t('Freeze them'); },
  },
  flipThree: {
    get label() { return t('Flip Three'); },
    cls: 'flip3',
    get me() { return t('Take Flip 3'); },
    get them() { return t('Send Flip 3'); },
  },
  secondChance: {
    get label() { return t('Second Chance'); },
    cls: 'sc',
    get me() { return t('Give to me'); },
    get them() { return t('Give to them'); },
  },
};
const STATUS_LABEL = {
  get active() { return t('In play'); },
  get stayed() { return t('Stopped'); },
  get frozen() { return t('Frozen'); },
  get busted() { return t('Busted'); },
};
const LOG_ICONS = {
  draw: '🎴',
  bust: '💥',
  freeze: '❄️',
  flip7: '🌟',
  turn: '▶️',
  stay: '✋',
  secondChance: '♥',
  flipThree: '🔄',
  gameEnd: '🏆',
  tieBreak: '⚖️',
};

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

const ICONS = {
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  users:
    '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.300 15.300 0 0 1 4 10 15.300 15.300 0 0 1-4 10 15.300 15.300 0 0 1-4-10 15.300 15.300 0 0 1 4-10z"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14 0"/><path d="M8.5 16.03a6 6 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 20 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  volume:
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  exit: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  log: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  crown: '<path d="m3 7 4.5 4L12 4l4.5 7L21 7l-2 11H5L3 7Z"/><path d="M5 18h14"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  arrow: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  spark: '<path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/><path d="m5 15 .6 1.6L7 17l-1.4.4L5 19l-.6-1.6L3 17l1.4-.4L5 15Z"/>',
  cards: '<rect x="3" y="5" width="11" height="15" rx="2"/><path d="M9 3h9a2 2 0 0 1 2 2v12"/><path d="M7 10h3M8.5 8.5v3M15 9h1M15 16h1"/>',
  // Table icons: these stand in for words, so each is also explained in the rules.
  hit: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  tap: '<path d="M18 11v-1a2 2 0 0 0-4 0"/><path d="M14 10V9a2 2 0 0 0-4 0v1"/><path d="M10 9.5V4a2 2 0 0 0-4 0v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  snow: '<path d="M12 2v20M3.34 7l17.32 10M20.66 7 3.34 17"/><path d="m9 3.5 3 3 3-3M9 20.5l3-3 3 3"/>',
  bust: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="m14 2.5-3.5 6 4 3-4.5 5 2 5"/>',
  star: '<polygon fill="currentColor" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  bot: '<path d="M12 8V4H8"/><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
  offline: '<line x1="2" y1="2" x2="22" y2="22"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
  shuffle: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
  hourglass: '<path d="M5 22h14M5 2h14"/><path d="M17 22v-4.17a2 2 0 0 0-.59-1.420L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22"/><path d="M7 2v4.17a2 2 0 0 0 .59 1.420L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
  scales: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.210C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.210C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  display: '<rect x="2" y="4" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="18" x2="12" y2="21"/>',
};

// Full-face symbols for the action cards. They have to read at 30px wide, so
// they use heavy shapes and no lettering.
const CARD_ICONS = {
  freeze:
    '<g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' +
    [0, 60, 120, 180, 240, 300]
      .map((r) => `<path transform="rotate(${r} 24 24)" d="M24 24V4M17.5 7.5 24 13.5l6.5-6"/>`)
      .join('') +
    '</g>',
  flipThree:
    '<g fill="#fffdf5" stroke="currentColor" stroke-width="3" stroke-linejoin="round">' +
    [-22, 0, 22]
      .map((r) => `<rect transform="rotate(${r} 24 44)" x="14.5" y="9" width="19" height="28" rx="3.5"/>`)
      .join('') +
    '</g>',
  secondChance:
    '<path fill="currentColor" d="M24 43C10 33.5 4 26 4 17.5 4 11 9 6 15 6c3.8 0 7 1.9 9 5 2-3.1 5.2-5 9-5 6 0 11 5 11 11.5C44 26 38 33.5 24 43Z"/>',
};

function cardIcon(value) {
  return `<svg class="act-icon" viewBox="0 0 48 48" aria-hidden="true">${CARD_ICONS[value] || CARD_ICONS.freeze}</svg>`;
}

function icon(name, cls = 'icon') {
  const path = ICONS[name] || '';
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let me = null;
let state = null;
let socket = null;
let lastEventSeen = 0;
let lastWinnersKey = null;
let audioCtx = null;
let info = { hosted: false, urls: [], local: '', origin: '' };
let infoReady = null;
let rejoinInFlight = false;
// True while `me` is a seat remembered from a closed tab, not yet reclaimed.
let resumingSeat = false;

const params = new URLSearchParams(location.search);
const roomParam = String(params.get('room') || '')
  .toUpperCase()
  .replace(/[^A-Z0-9]/g, '')
  .slice(0, 4);

const ui = {
  screen: 'home',
  modal: null,
  lastModal: null,
  modalKey: null,
  tab: roomParam ? 'join' : 'create',
  nameValue: localStorage.getItem('flip7.name') || '',
  codeValue: roomParam,
  inviteBase: null,
  busy: false,
  connected: true,
  sound: localStorage.getItem('flip7.sound') !== '0',
  lastScreen: null,
  hasBooted: false,
  asking: false,
};

// sessionStorage keeps each tab on its own seat; the localStorage copy lets a
// reopened tab reclaim the last seat used in this browser.
function readSession(storage) {
  try {
    const raw = window[storage].getItem('flip7.session');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.code || !parsed.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

function loadSession() {
  const own = readSession('sessionStorage');
  if (own) return own;
  const remembered = readSession('localStorage');
  // An invite to a different room wins over the remembered seat.
  if (!remembered || (roomParam && roomParam !== remembered.code)) return null;
  resumingSeat = true;
  return remembered;
}

function saveSession() {
  if (!me) return;
  for (const storage of ['sessionStorage', 'localStorage']) {
    try {
      window[storage].setItem('flip7.session', JSON.stringify(me));
    } catch {
      /* private mode */
    }
  }
}

function clearSession({ keepRemembered = false } = {}) {
  try {
    sessionStorage.removeItem('flip7.session');
    // Another tab may have stored its own seat since; leave that one alone.
    if (!keepRemembered && readSession('localStorage')?.token === me?.token) {
      localStorage.removeItem('flip7.session');
    }
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cardName(card) {
  if (!card) return '?';
  if (card.kind === 'number') return String(card.value);
  if (card.kind === 'modifier') return card.value === 'x2' ? '×2' : `+${card.value}`;
  if (card.value === 'freeze') return 'Freeze';
  if (card.value === 'flipThree') return 'Flip Three';
  return 'Second Chance';
}

function playerById(id) {
  return state?.players?.find((p) => p.id === id) || null;
}

function currentActorId() {
  if (!state) return null;
  if (state.pending) return state.pending.actorId;
  return state.turnId || null;
}

function canHit() {
  return (
    !!state &&
    state.phase === 'playing' &&
    !state.pending &&
    state.turnId === me?.playerId &&
    !ui.busy &&
    !fxActive()
  );
}

function autoSeconds() {
  if (!state?.autoActionAt) return 0;
  return Math.max(0, Math.ceil((state.autoActionAt - Date.now()) / 1000));
}

function avatarColor(id) {
  let hash = 0;
  for (const ch of String(id)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  return `hsl(${hue} 76% 78%)`;
}

function initials(name) {
  const parts = String(name || '?')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return Array.from(parts[0])[0] || '?';
  return (Array.from(parts[0])[0] || '') + (Array.from(parts[parts.length - 1])[0] || '');
}

function possibleBases() {
  const set = new Set();
  if (location.origin && location.origin !== 'null') set.add(location.origin);
  for (const url of info.urls || []) set.add(url);
  return [...set];
}

function inviteBase() {
  if (ui.inviteBase) return ui.inviteBase;
  const bases = possibleBases();
  const nonLocal = bases.find((b) => !/\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(b));
  return nonLocal || bases[0] || location.origin;
}

function inviteUrl() {
  const code = state?.code || me?.code || '';
  const base = inviteBase().replace(/\/+$/, '');
  return `${base}/?room=${encodeURIComponent(code)}`;
}

function qrSrc() {
  return `/api/qr?url=${encodeURIComponent(inviteUrl())}`;
}

function totalConnected() {
  return state?.players?.filter((p) => p.connected).length || 0;
}

function playerName(id) {
  return playerById(id)?.name || t('Player');
}

// ---------------------------------------------------------------------------
// Toasts / copy / ack
// ---------------------------------------------------------------------------

function toast(message, type = '') {
  if (!message) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`.trim();
  el.textContent = message;
  toastLayer.appendChild(el);
  setTimeout(() => el.remove(), 3800);
  while (toastLayer.children.length > 4) toastLayer.firstElementChild.remove();
}

async function copyText(text, successMessage) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    toast(successMessage || t('Copied!'), 'success');
  } catch {
    toast(t('Could not copy — select it manually.'), 'error');
  }
}

function emitAck(event, payload, timeout = 8000) {
  return new Promise((resolve) => {
    if (!socket) {
      resolve({ ok: false, error: 'Not connected. Reconnecting…' });
      return;
    }
    let settled = false;
    let timer = null;
    let connectTimer = null;

    const finish = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(connectTimer);
      socket.off('connect', onConnect);
      resolve(res || { ok: false, error: 'No response from the server.' });
    };

    const send = () => {
      clearTimeout(connectTimer);
      timer = setTimeout(() => {
        finish({ ok: false, offline: true, error: 'The server did not respond. Try again.' });
      }, timeout);
      socket.emit(event, payload, finish);
    };

    const onConnect = () => {
      if (!settled) send();
    };

    // Clicking right after a reload can land before the socket is ready.
    // Wait briefly for the reconnect instead of failing the action outright.
    if (!socket.connected) {
      connectTimer = setTimeout(() => {
        finish({ ok: false, offline: true, error: 'Still reconnecting — try again in a moment.' });
      }, Math.min(timeout, 5000));
      socket.once('connect', onConnect);
      return;
    }

    send();
  });
}

async function doAction(event, payload) {
  if (ui.busy) return { ok: false };
  ui.busy = true;
  render();
  const res = await emitAck(event, payload);
  ui.busy = false;
  if (!res.ok && res.error) toast(t(res.error), 'error');
  render();
  return res;
}

// ---------------------------------------------------------------------------
// Socket
// ---------------------------------------------------------------------------

function setupSocket() {
  socket = io({ autoConnect: false });

  socket.on('connect', async () => {
    ui.connected = true;
    if (me?.token && me?.code) {
      if (!rejoinInFlight) await attemptRejoin();
    } else if (!ui.hasBooted) {
      await infoReady;
      ui.screen = 'home';
    }
    ui.hasBooted = true;
    render();
  });

  socket.on('disconnect', () => {
    ui.connected = false;
    render();
  });

  socket.on('state', (next) => {
    ui.connected = true;
    handleState(next);
  });

  socket.on('toast', (payload) => {
    if (payload?.message) toast(t(payload.message), payload.type || 'error');
  });


  socket.on('session:replaced', () => {
    clearSession({ keepRemembered: true });
    me = null;
    state = null;
    resetFx();
    lastEventSeen = 0;
    ui.screen = 'home';
    ui.modal = null;
    ui.tab = 'join';
    ui.codeValue = roomParam;
    toast(t('This room was opened in another tab.'), 'error');
    render();
  });

  socket.on('connect_error', () => {
    ui.connected = false;
    if (!ui.hasBooted) {
      ui.hasBooted = true;
      ui.screen = 'home';
    }
    render();
  });

  socket.connect();
}

async function attemptRejoin() {
  if (!me?.token || !me?.code || rejoinInFlight) return;
  rejoinInFlight = true;
  const resume = resumingSeat;
  const res = await emitAck('room:join', { code: me.code, token: me.token, resume });
  rejoinInFlight = false;
  resumingSeat = false;
  if (res.ok) {
    me = {
      code: res.code,
      token: res.token,
      playerId: res.playerId,
      name: me.name,
    };
    saveSession();
    try {
      history.replaceState({}, '', `?room=${encodeURIComponent(res.code)}`);
    } catch {
      /* ignore */
    }
  } else {
    clearSession({ keepRemembered: !!(res.inUse || res.offline) });
    me = null;
    state = null;
    resetFx();
    lastEventSeen = 0;
    ui.screen = 'home';
    ui.tab = roomParam ? 'join' : 'create';
    ui.codeValue = roomParam;
    if (!resume && res.error && !/not found/i.test(res.error)) toast(t(res.error), 'error');
    render();
  }
}

// States are shown one at a time: each waits until the animations of the one
// before it have played, so every card is on screen where it was drawn before
// anything else happens to it.
let stateQueue = [];
const MAX_QUEUED_STATES = 12;

function handleState(next) {
  if (!next) return;
  if (next.matchIn != null) next.matchAt = Date.now() + next.matchIn;
  if (next.autoActionIn != null) {
    next.autoActionAt = Date.now() + next.autoActionIn;
    // The server sends only the time left, so the first value seen is the whole.
    const latest = stateQueue.at(-1) || state;
    const same =
      latest?.autoActionFor === next.autoActionFor && Math.abs(latest.autoActionAt - next.autoActionAt) < 1500;
    next.autoActionTotal = same ? latest.autoActionTotal : next.autoActionIn;
  }
  const leavingTable = next.phase === 'lobby' || (state && state.gameId !== next.gameId);
  if (leavingTable || document.hidden || stateQueue.length >= MAX_QUEUED_STATES) {
    // Nothing to watch, or too far behind to be worth replaying.
    const animate = leavingTable && !document.hidden;
    resetFx();
    applyState(next, animate);
  } else if (fxActive()) {
    stateQueue.push(next);
  } else {
    applyState(next, true);
  }
}

// Jump to the newest state without playing what led to it.
function skipToLatest() {
  const latest = stateQueue.at(-1);
  resetFx();
  if (latest) applyState(latest, false);
  else settleTable();
}

function applyState(next, animate) {
  const prev = state;
  // Each game numbers its events from 1.
  const newGame = prev?.gameId !== next.gameId;
  if (newGame) lastEventSeen = 0;
  const newDeal = !!prev && (newGame || prev.round !== next.round);

  view = null;
  const batch = next.events?.length ? next.events : next.lastEvent ? [next.lastEvent] : [];
  const fresh = batch.filter((e) => e && e.seq > lastEventSeen && e.type !== 'turn');
  lastEventSeen = batch.reduce((m, e) => Math.max(m, e?.seq || 0), lastEventSeen);

  // Joining mid-game: what already happened is on the table, don't replay it.
  if (prev && animate && next.phase !== 'lobby' && fresh.length) {
    // A new deal starts by sweeping the previous round into the discard pile.
    const swept = newDeal && prev.phase !== 'lobby' ? captureDiscardCards() : [];
    if (swept.length) fresh.unshift({ type: 'clearTable', cards: swept });
    view = startView(prev, next, newDeal);
    fxQueue.push(...fresh);
  }

  state = next;
  ui.screen = next.phase === 'lobby' ? 'lobby' : 'game';
  // Playing an event renders the table first, so there is no need to here.
  if (fxQueue.length || stateQueue.length) drainEventFx();
  else settleTable();
}

// The table has caught up with the current state.
function settleTable() {
  view = null;
  if (!flipThreeRun?.left) flipThreeRun = null;
  flyingCardIds.clear();
  if (state?.phase === 'gameEnd') {
    const key = `${state.code}:${state.gameId}:${state.round}`;
    if (key !== lastWinnersKey) {
      lastWinnersKey = key;
      celebrate(90);
      playSound('fanfare');
    }
  }
  render();
}

// ---------------------------------------------------------------------------
// Entry actions
// ---------------------------------------------------------------------------

async function submitEntry(match = false) {
  const nameEl = document.getElementById('name-input');
  const codeEl = document.getElementById('code-input');
  const name = (nameEl?.value || ui.nameValue || '').trim();
  const code = (codeEl?.value || ui.codeValue || '').trim().toUpperCase();
  if (!name) {
    toast(t('Enter your name first.'), 'error');
    nameEl?.focus();
    return;
  }
  if (name.length > 16) {
    toast(t('Names are 16 characters max.'), 'error');
    return;
  }
  ui.nameValue = name;
  try {
    localStorage.setItem('flip7.name', name);
  } catch {
    /* ignore */
  }

  if (!match && ui.tab === 'join' && !/^[A-Z0-9]{4}$/.test(code)) {
    toast(t('Enter the 4-character room code.'), 'error');
    codeEl?.focus();
    return;
  }

  if (ui.busy) return;
  ui.busy = true;
  render();
  const res = match
    ? await emitAck('room:match', { name })
    : ui.tab === 'create'
      ? await emitAck('room:create', { name })
      : await emitAck('room:join', { code, name });
  ui.busy = false;

  if (!res.ok) {
    toast(t(res.error || 'Could not join the room.'), 'error');
    render();
    return;
  }

  me = { code: res.code, token: res.token, playerId: res.playerId, name };
  saveSession();
  ui.tab = 'create';
  try {
    history.replaceState({}, '', `?room=${encodeURIComponent(res.code)}`);
  } catch {
    /* ignore */
  }
  playSound('click');
  render();
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

function captureInputs() {
  const nameEl = document.getElementById('name-input');
  const codeEl = document.getElementById('code-input');
  if (nameEl) ui.nameValue = nameEl.value;
  if (codeEl) ui.codeValue = codeEl.value.toUpperCase();
}

// What makes two nodes "the same" between renders: players and cards by id,
// anything else by its tag and first class.
function patchKey(node) {
  if (node.nodeType !== Node.ELEMENT_NODE) return node.nodeName;
  const id = node.dataset.playerId || node.dataset.cardId || '';
  return `${node.nodeName}.${node.classList[0] || ''}#${id}`;
}

function patchNode(old, next) {
  if (old.nodeType !== Node.ELEMENT_NODE) {
    if (old.nodeValue !== next.nodeValue) old.nodeValue = next.nodeValue;
    return;
  }
  if (next.hasAttribute('data-unchanged') || old.isEqualNode(next)) return;
  for (const name of old.getAttributeNames()) {
    if (!next.hasAttribute(name)) old.removeAttribute(name);
  }
  for (const { name, value } of next.attributes) {
    if (old.getAttribute(name) !== value) old.setAttribute(name, value);
  }
  patchChildren(old, next);
}

// The HTML each player panel was last drawn from. A panel that would come out
// the same is sent as an empty stand-in, so phones needn't parse and compare it.
// Effects on a panel clean up after themselves, so skipping it is safe.
let shownPanels = new Map();

function playerPanelsHtml(patching) {
  const before = patching ? shownPanels : new Map();
  shownPanels = new Map();
  return tablePlayers()
    .map((p) => {
      const html = playerHtml(p).trim();
      shownPanels.set(p.id, html);
      return before.get(p.id) === html
        ? `<article class="player" data-player-id="${esc(p.id)}" data-unchanged></article>`
        : html;
    })
    .join('');
}

// Make `parent` hold the same content as `source`, touching only what differs.
function patchChildren(parent, source) {
  const pool = new Map();
  for (const child of parent.childNodes) {
    const key = patchKey(child);
    if (pool.has(key)) pool.get(key).push(child);
    else pool.set(key, [child]);
  }
  const pairs = [...source.childNodes].map((next) => [pool.get(patchKey(next))?.shift(), next]);
  // Drop leftovers first so the nodes that stay never have to move.
  for (const rest of pool.values()) rest.forEach((child) => child.remove());
  let cursor = parent.firstChild;
  for (const [old, next] of pairs) {
    if (!old) {
      parent.insertBefore(next, cursor);
      continue;
    }
    if (old === cursor) cursor = cursor.nextSibling;
    else parent.insertBefore(old, cursor);
    patchNode(old, next);
  }
}

function patchHtml(parent, html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  patchChildren(parent, template.content);
}

function render() {
  captureInputs();
  const previousScreen = ui.lastScreen;
  if (ui.screen === 'booting') {
    appEl.innerHTML = bootHtml();
  } else if (ui.screen === 'home') {
    appEl.innerHTML = homeHtml();
  } else if (ui.screen === 'lobby') {
    appEl.innerHTML = lobbyHtml();
  } else if (previousScreen === ui.screen) {
    patchHtml(appEl, gameHtml(true));
  } else {
    appEl.innerHTML = gameHtml();
  }
  const asking = ui.screen === 'game' && canHit();
  if (asking && !ui.asking) showOwnCards(prefersReducedMotion() ? 'instant' : 'smooth');
  // Stop a scroll that is still going, or the drawn card would miss its place.
  if (!asking && ui.asking) window.scrollTo({ top: window.scrollY, behavior: 'instant' });
  ui.asking = asking;
  const modalKey = ui.modal && `${lang}:${ui.modal}:${!!state && state.phase !== 'lobby'}`;
  if (modalKey !== ui.modalKey) {
    ui.modalKey = modalKey;
    modalRoot.innerHTML = modalHtml();
  }

  document.body.classList.toggle('modal-open', !!ui.modal);
  const modalOpened = !!ui.modal && ui.modal !== ui.lastModal;
  ui.lastModal = ui.modal;
  if (modalOpened) {
    requestAnimationFrame(() => {
      const target =
        document.querySelector('.sheet [data-autofocus]') || document.querySelector('.sheet-close');
      target?.focus({ preventScroll: true });
    });
  }
  if (previousScreen && previousScreen !== ui.screen) {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }
  ui.lastScreen = ui.screen;
}

function bootHtml() {
  return `
    <div class="boot-screen">
      <div class="boot-logo">FLIP <span>7</span></div>
      <div class="boot-dots"><i></i><i></i><i></i></div>
    </div>`;
}

function homeHtml() {
  const join = ui.tab === 'join';
  return `
  <div class="home">
    ${langPickerHtml()}
    <section class="hero">
      <div class="hero-topline">
        <span class="dot-live"></span>
        <span class="hero-kicker">${info.hosted ? t('Play from anywhere') : t('Same Wi-Fi')} · ${t('No downloads')}</span>
      </div>
      <h1 class="hero-title">FLIP<span class="seven">7</span></h1>
      <p class="hero-tagline">${t("Push your luck. <b>Flip seven.</b><br/>Don't flip the same number twice.")}</p>
      <div class="hero-chips">
        <span class="hero-chip"><span>👥</span> ${t('2–18 players')}</span>
        <span class="hero-chip"><span>🎴</span> ${t('94 cards')}</span>
        <span class="hero-chip"><span>⏱️</span> ${t('20 minutes')}</span>
        <span class="hero-chip"><span>🏆</span> ${t('First to 200')}</span>
      </div>
      <div class="hero-deck" aria-hidden="true">
        <div class="hero-card hc1"><span class="corner tl">5</span><span class="big">5</span><span class="corner br">5</span></div>
        <div class="hero-card hc2"><span class="corner tl">7</span><span class="big">7</span><span class="corner br">7</span></div>
        <div class="hero-card hc3"><span class="corner tl">12</span><span class="big">12</span><span class="corner br">12</span></div>
        <div class="hero-card hc4"><span class="corner tl">?</span><span class="big">♠</span><span class="corner br">?</span></div>
      </div>
    </section>

    <section class="entry">
      <div class="entry-card">
        <div class="entry-head">
          <div>
            <h2 class="entry-title">${t('Game night starts here')}</h2>
            <p class="entry-sub">${t('Create a room or join your friends.')}</p>
          </div>
          <button class="btn btn-icon btn-ghost" data-action="open-rules" aria-label="${t('How to play')}" title="${t('How to play')}">${icon('help')}</button>
        </div>

        <div class="tabs" role="tablist" aria-label="${t('Create or join')}">
          <button role="tab" aria-selected="${!join}" class="tab ${!join ? 'active' : ''}" data-action="tab" data-tab="create">${t('Create room')}</button>
          <button role="tab" aria-selected="${join}" class="tab ${join ? 'active' : ''}" data-action="tab" data-tab="join">${t('Join room')}</button>
        </div>

        <form id="entry-form" autocomplete="off">
          <div class="field">
            <label for="name-input">${t('Your name')}</label>
            <input class="input" id="name-input" name="name" maxlength="16" value="${esc(ui.nameValue)}" placeholder="${t('e.g. Maya')}" autocomplete="nickname" />
          </div>
          ${
            join
              ? `<div class="field">
                  <label for="code-input">${t('Room code')}</label>
                  <input class="input code" id="code-input" name="code" maxlength="4" value="${esc(ui.codeValue)}" placeholder="ABCD" autocapitalize="characters" spellcheck="false" autocomplete="off" />
                </div>`
              : ''
          }
          <button class="btn btn-primary btn-lg btn-block" type="submit" ${ui.busy ? 'disabled' : ''}>
            ${join ? `${icon('arrow')} ${t('Join the room')}` : `${icon('play')} ${t('Create a room')}`}
          </button>
          <div class="entry-or"><span>${t('or')}</span></div>
          <button class="btn btn-yellow btn-lg btn-block" type="button" data-action="match" ${ui.busy ? 'disabled' : ''}>
            ${icon('users')} ${t('Find a game')}
          </button>
          <p class="entry-hint">${t('Play with other people who are looking for a game.')}</p>
        </form>

        <div class="entry-foot">
          <span>${join ? t('No room yet?') : t('Have a code from a friend?')}</span>
          <button class="link-btn" data-action="tab" data-tab="${join ? 'create' : 'join'}">
            ${join ? t('Create one instead') : t('Join a room')}
          </button>
          <span aria-hidden="true">·</span>
          <button class="link-btn" data-action="open-rules">${t('How to play')}</button>
        </div>

        <div class="entry-note">
          ${icon('wifi')}
          <span><strong>${info.hosted ? t('Friends can join from anywhere.') : t('Everyone needs the same Wi-Fi.')}</strong> ${t('The host shares a link or room code, and everyone plays from their own phone or laptop.')}</span>
        </div>
      </div>
    </section>
  </div>`;
}

function langPickerHtml() {
  const options = Object.entries(LANGUAGES)
    .map(([code, name]) => `<option value="${code}" lang="${code}" ${code === lang ? 'selected' : ''}>${name}</option>`)
    .join('');
  return `<label class="lang-pick" title="${t('Language')}">${icon('globe', 'icon icon-sm')}<select data-lang-pick aria-label="${t('Language')}">${options}</select></label>`;
}

function applyLang(code) {
  setLang(code);
  document.documentElement.lang = lang;
  document.title = t('FLIP 7 — Play with friends');
}

function seatHtml(p, isHost) {
  const isBot = !!p.isBot;
  const hostTag = p.isHost ? `<span class="seat-host" title="${t('Host')}">👑</span>` : '';
  return `<div class="seat ${isBot ? 'is-bot' : ''}" title="${esc(p.name)}${isBot ? ` (${t('bot')})` : p.connected ? '' : ` (${t('away')})`}">
        <span class="avatar" style="background:${avatarColor(p.id)}">${esc(initials(p.name))}</span>
        <span class="seat-name">${esc(p.name)}</span>
        ${hostTag}
        ${isBot ? `<span class="bot-tag">${t('BOT')}</span>` : ''}
        ${!isBot && !p.connected ? `<span class="seat-away">${t('away')}</span>` : ''}
        ${
          isBot && isHost
            ? `<button class="seat-remove" data-action="remove-bot" data-player-id="${esc(p.id)}" aria-label="${t('Remove {name}', { name: esc(p.name) })}" title="${t('Remove bot')}">×</button>`
            : ''
        }
      </div>`;
}

function emptySeatsHtml(count) {
  return `<span class="seat-empty">${t('Waiting…')}</span>`.repeat(Math.max(0, count));
}

function lobbyTopHtml() {
  return `
    <div class="lobby-top">
      <div class="gamebar-logo">FLIP<span>7</span></div>
      <span class="pill dark">${t('Room {code}', { code: esc(state.code) })}</span>
      <div class="gamebar-spacer"></div>
      <button class="btn btn-sm" data-action="open-rules">${icon('help', 'icon icon-sm')} <span>${t('Rules')}</span></button>
      <button class="btn btn-icon btn-sm" data-action="leave" aria-label="${t('Leave room')}" title="${t('Leave room')}">${icon('exit', 'icon icon-sm')}</button>
    </div>`;
}

// Seconds left until `at`, kept up to date by the timer at the end of this file.
function secondsHtml(at) {
  return `<span data-auto-at="${at}"><b>${Math.max(0, Math.ceil((at - Date.now()) / 1000))}</b></span>`;
}

// The waiting room of a matched game. It has no host: the game starts by itself.
function matchHtml() {
  const starting = state.matchIn != null;
  return `
  <div class="lobby match">
    ${lobbyTopHtml()}
    <section class="lobby-main">
      <div class="lobby-kicker"><span class="dot-live"></span> ${t('Find a game')} · ${state.players.length}/${state.maxPlayers}</div>
      <h1 class="lobby-title">${starting ? t('Get ready!') : t('Looking for players…')}</h1>
      <p class="lobby-sub" role="status">${
        starting
          ? t('The game starts in {n} seconds.', { n: secondsHtml(state.matchAt) })
          : t('The game starts by itself when someone joins you.')
      }</p>
      <div class="player-list">${state.players.map((p) => seatHtml(p, false)).join('')}${emptySeatsHtml(state.maxPlayers - state.players.length)}</div>
      <div class="start-row">
        ${starting ? '' : `<button class="btn btn-primary btn-lg" data-action="match-bots" ${ui.busy ? 'disabled' : ''}>${icon('bot')} ${t('Play with bots now')}</button>`}
        <button class="btn btn-lg" data-action="copy-link">${icon('copy')} ${t('Copy invite')}</button>
      </div>
    </section>
  </div>`;
}

function lobbyHtml() {
  if (state.match) return matchHtml();
  const isHost = state.hostId === me?.playerId;
  const host = playerById(state.hostId);
  const connected = totalConnected();
  const bases = possibleBases();
  const selectedBase = inviteBase();
  const seats = state.players.map((p) => seatHtml(p, isHost)).join('');
  const empties = emptySeatsHtml(Math.min(3, 4 - state.players.length));

  return `
  <div class="lobby">
    ${lobbyTopHtml()}

    <div class="lobby-hero">
      <section class="lobby-main">
        <div class="lobby-kicker"><span class="dot-live"></span> ${t('Lobby · {n} in the room', { n: state.players.length })}</div>
        <h1 class="lobby-title">${t("Room's open.")}</h1>
        <p class="lobby-sub">${t('Send the code to your friends, or add bots — the game starts when the host is ready.')}</p>

        <div class="code-panel">
          <div>
            <div class="code-label">${t('Room code')}</div>
            <div class="code-letters">${Array.from(state.code)
              .map((ch) => `<span class="code-letter">${esc(ch)}</span>`)
              .join('')}</div>
          </div>
          <div class="code-actions">
            <button class="btn btn-sm" data-action="copy-code">${icon('copy', 'icon icon-sm')} ${t('Copy code')}</button>
            <button class="btn btn-sm btn-primary" data-action="copy-link">${icon('arrow', 'icon icon-sm')} ${t('Copy invite')}</button>
          </div>
          <div class="code-hint">${t('Friends can also open the invite link or scan the QR code.')}</div>
        </div>

        <div class="lobby-section">
          <div class="section-head">
            <h4>${t('Players')}</h4>
            <span class="count">${state.players.length}</span>
            ${
              isHost
                ? `<button class="btn btn-sm add-bot-btn" data-action="add-bot" ${state.players.length >= (state.maxPlayers || 18) ? 'disabled' : ''}>${t('+ Add bot')}</button>`
                : ''
            }
          </div>
          <div class="player-list">${seats}${empties}</div>
        </div>

        <div class="settings-row">
          <span class="settings-label">${t('Play to')}</span>
          <div class="segmented" role="group" aria-label="${t('Target score')}">
            ${TARGET_OPTIONS.map(
              (t) =>
                `<button data-action="set-target" data-target="${t}" class="${state.targetScore === t ? 'active' : ''}" ${isHost ? '' : 'disabled'} aria-pressed="${state.targetScore === t}">${t}</button>`,
            ).join('')}
          </div>
          <span class="muted" style="font-size:11px;font-weight:700">${t('points')}</span>
        </div>

        <div class="start-row">
          <button class="btn btn-primary btn-lg" data-action="start" ${!isHost || connected < 2 || ui.busy ? 'disabled' : ''}>
            ${icon('play')} ${isHost ? t('Start the game') : t('Waiting for host')}
          </button>
          <div class="start-hint">
            ${
              isHost
                ? connected < 2
                  ? t('<b>At least 2 players</b> are needed to start.')
                  : t("<b>{n} players</b> ready. You're the host.", { n: connected })
                : t('Only <b>{name}</b> can start the game.', { name: esc(host?.name || t('the host')) })
            }
          </div>
        </div>
      </section>

      <aside class="invite-panel">
        <div class="invite-head">
          <h3>${t('Scan to join')}</h3>
          <span class="pill yellow">${state.players.length}/${state.maxPlayers}</span>
        </div>
        <div class="qr-wrap">
          <img src="${qrSrc()}" alt="${t('QR code to join room {code}', { code: esc(state.code) })}" width="172" height="172" />
        </div>
        <div class="invite-url"><span>${esc(inviteUrl())}</span></div>
        ${
          bases.length > 1
            ? `<label class="invite-alt">${t('Network')}
                <select id="invite-base">
                  ${bases
                    .map((b) => {
                      const label = b.replace(/^https?:\/\//, '').replace(/\/+$/, '');
                      return `<option value="${esc(b)}" ${b === selectedBase ? 'selected' : ''}>${esc(label)}</option>`;
                    })
                    .join('')}
                </select>
              </label>`
            : ''
        }
        <div class="invite-actions">
          <button class="btn btn-yellow btn-sm" data-action="copy-link">${icon('copy', 'icon icon-sm')} ${t('Copy link')}</button>
          <button class="btn btn-sm btn-ghost" style="color:var(--paper);border-color:rgba(255,248,232,.3)" data-action="open-rules">${icon('help', 'icon icon-sm')} ${t('Rules')}</button>
        </div>
        <div class="invite-note">
          ${
            info.hosted
              ? t('Friends can join from anywhere with this link, the QR code, or the room code.')
              : t("Everyone must be on the same Wi-Fi. If the link won't open, check that your firewall allows Node.js, or just share the room code.")
          }
        </div>
      </aside>
    </div>
  </div>`;
}

function gameHtml(patching = false) {
  return `
  <div class="game${canHit() ? ' asking' : ''}">
    <header class="gamebar">
      <div class="gamebar-logo">FLIP<span>7</span></div>
      <div class="gamebar-center">
        <div class="room-chip">
          <span class="room-code-text">${esc(state.code)}</span>
          <button data-action="copy-code" aria-label="${t('Copy room code')}" title="${t('Copy room code')}">${icon('copy', 'icon icon-sm')}</button>
        </div>
        <span class="header-stat round-stat" title="${t('Round')}">${icon('refresh', 'icon icon-sm')}<span class="sr-only">${t('Round')}</span> <b>${state.round}</b></span>
        <span class="header-stat" title="${t('Target score')}">${icon('flag', 'icon icon-sm')}<span class="sr-only">${t('Target')}</span> <b>${state.targetScore}</b></span>
      </div>
      <div class="gamebar-spacer"></div>
      <div class="gamebar-actions">
        <button class="btn btn-icon btn-sm sound-btn" data-action="toggle-sound" aria-label="${ui.sound ? t('Mute sounds') : t('Enable sounds')}" aria-pressed="${ui.sound}" title="${ui.sound ? t('Mute sounds') : t('Enable sounds')}">
          ${icon(ui.sound ? 'volume' : 'mute', 'icon icon-sm')}
        </button>
        <button class="btn btn-icon btn-sm" data-action="open-rules" aria-label="${t('How to play')}" title="${t('How to play')}">${icon('help', 'icon icon-sm')}</button>
        <button class="btn btn-icon btn-sm" data-action="leave" aria-label="${t('Leave game')}" title="${t('Leave game')}">${icon('exit', 'icon icon-sm')}</button>
      </div>
    </header>

    ${!ui.connected ? `<div class="conn-banner"><span class="spin"></span> ${t('Connection lost — trying to reconnect…')}</div>` : ''}

    <section class="table-strip${state.phase === 'roundEnd' || state.phase === 'gameEnd' ? ' with-results' : ''}">
      ${pileHtml('deck')}
      ${turnPanelHtml()}
      ${pileHtml('discard')}
    </section>

    <section class="players-grid">
      ${playerPanelsHtml(patching)}
    </section>

    ${tableFooterHtml()}
    ${askHtml()}
  </div>`;
}

function pileHtml(kind) {
  if (kind === 'deck') {
    return `
      <div class="pile" title="${t('Deck')}">
        <span class="sr-only">${t('Cards left in the deck')}</span>
        <div class="deck-stack" aria-hidden="true">
          ${cardBackHtml()}
          ${cardBackHtml()}
          ${cardBackHtml()}
        </div>
        <div class="pile-count">${state.deckCount}</div>
      </div>`;
  }
  return `
    <div class="pile" title="${t('Discard pile')}">
      <span class="sr-only">${t('Cards in the discard pile')}</span>
      <div class="discard-stack">${icon('close')}</div>
      <div class="pile-count">${state.discardCount || 0}</div>
    </div>`;
}

function playerHtml(p) {
  const pending = fxActive() ? null : state.pending;
  const eligible = !!pending && pending.eligible.includes(p.id);
  const canChoose = !!pending && pending.actorId === me?.playerId;
  const targetable = eligible && canChoose;
  const isMe = p.id === me?.playerId;
  const isTurn = view ? view.turnId === p.id : state.phase === 'playing' && state.turnId === p.id;
  const st = statusFor(p);
  const nums = p.cards.filter((c) => c.kind === 'number');
  const others = p.cards.filter((c) => c.kind !== 'number');
  const roundScore = p.roundScore || 0;
  const lineClass = p.status === 'busted' ? 'zero' : p.flip7 ? 'flip' : roundScore > 0 ? 'plus' : '';
  const roundText = p.status === 'busted' ? '0' : `+${roundScore}`;
  // The two equal cards that caused the bust, so it explains itself.
  const values = nums.map((c) => c.value);
  const dup = p.status === 'busted' ? values.find((v, i) => values.indexOf(v) !== i) : undefined;
  const settled = !view && !fxActive();
  const isWinner = settled && state.phase === 'gameEnd' && !!state.winners?.includes(p.id);
  const isTied = settled && tiedPlayers().includes(p);
  // Once the round is counted, these points are part of the total.
  const banked = settled && ['roundEnd', 'gameEnd'].includes(state.phase) && p.status !== 'busted' && roundScore > 0;
  const targetLabel = pending
    ? pending.type === 'sc-give'
      ? isMe
        ? t('Give to me')
        : t('Give to them')
      : (isMe ? ACTION_META[pending.action]?.me : ACTION_META[pending.action]?.them) || ''
    : '';
  const classes = [
    'player',
    isTurn ? 'is-turn' : '',
    isMe ? 'is-me' : '',
    p.connected === false ? 'is-away' : '',
    `status-${p.status}`,
    targetable ? 'is-targetable' : eligible ? 'is-eligible' : '',
    isWinner ? 'is-winner' : '',
    isTied ? 'is-tied' : '',
    nums.length === 6 && p.status === 'active' ? 'is-close' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `
  <article class="${classes}" data-player-id="${esc(p.id)}" ${targetable ? `data-action="choose-target" aria-label="${esc(`${targetLabel}: ${p.name}`)}" role="button" tabindex="0"` : ''}>
    <div class="p-head">
      <span class="avatar" style="background:${avatarColor(p.id)}">${esc(initials(p.name))}</span>
      <div class="p-name">
        <span class="name-text">${esc(p.name)}</span>
        ${isMe ? tagHtml('you-tag', 'user', t('You')) : ''}
        ${p.isBot ? tagHtml('bot-tag', 'bot', t('Bot')) : ''}
        ${p.isHost ? `<span class="crown" title="${t('Host')}">👑</span>` : ''}
      </div>
      <div class="p-head-right">
        ${p.connected === false ? tagHtml('away-tag', 'offline', t('Away')) : ''}
        ${isTurn && p.status === 'active' ? tagHtml('status-pill turn', 'play', t('Playing now')) : ''}
        ${st.icon ? tagHtml(`status-pill ${st.cls}`, st.icon, st.label) : `<span class="sr-only">${st.label}</span>`}
      </div>
    </div>

    <div class="p-body">
      <div class="score-box">
        <div class="total-score">
          <span class="sr-only">${t('Total')}</span><span class="total-num">${p.totalScore}</span>
          <div class="progress-bar" title="${p.totalScore} / ${state.targetScore}" style="--progress:${progressPct(p.totalScore)}%">
            <i></i>
          </div>
        </div>
        <span class="round-chip ${lineClass}${banked ? ' banked' : ''}" title="${t('This round')}">${roundText}</span>
      </div>
      <div class="cards-zone">
        <div class="mods-row">${others.map(extraCardHtml).join('')}</div>
        <div class="num-row">
          ${
            nums.length
              ? nums.map((c) => cardHtml(c, dup !== undefined && c.value === dup ? 'dup' : '')).join('')
              : '<span class="card-slot" aria-hidden="true"></span>'
          }
        </div>
      </div>
    </div>

    ${p.status === 'busted' ? `<span class="bust-stamp">${icon('bust')}</span>` : ''}
    ${p.flip7 ? `<span class="flip7-stamp"><b>7</b>${icon('star')}<b>+15</b></span>` : ''}

    ${isWinner ? `<span class="win-badge">${icon('trophy')}</span>` : ''}
    ${isTied ? `<span class="win-badge tied">${icon('scales')}</span>` : ''}
    ${targetable ? `<span class="target-badge" aria-hidden="true">${cardHtml({ kind: 'action', value: pending.action })}${icon('tap')}</span>` : ''}

    <div class="p-foot">
      <div class="dots" title="${t('{n} of 7 number cards', { n: nums.length })}">
        ${Array.from({ length: 7 }, (_, i) => `<span class="dot ${i < nums.length ? 'on' : ''} ${p.flip7 ? 'gold' : ''}"></span>`).join('')}
        <span class="sr-only">${t('{n} of 7 number cards', { n: nums.length })}</span>
      </div>
    </div>
  </article>`;
}

// An icon with its meaning kept for screen readers and mouse hover.
function tagHtml(cls, iconName, label) {
  return `<span class="${cls}" title="${esc(label)}">${icon(iconName, 'icon icon-sm')}<span class="sr-only">${esc(label)}</span></span>`;
}

const STATUS_ICON = { stayed: 'hand', frozen: 'snow', busted: 'bust' };

function statusFor(p) {
  if (p.flip7) return { cls: 'flip7', label: t('Flip 7!'), icon: 'star' };
  if (!view && (state.phase === 'roundEnd' || state.phase === 'gameEnd') && p.status === 'active') {
    return { cls: 'stayed', label: t('Scored'), icon: 'check' };
  }
  return { cls: p.status, label: STATUS_LABEL[p.status] || p.status, icon: STATUS_ICON[p.status] };
}

function tiedPlayers() {
  if (state.phase !== 'roundEnd' || !state.tieBreak) return [];
  const top = Math.max(...state.players.map((p) => p.totalScore));
  return state.players.filter((p) => p.totalScore === top);
}

function bigAvatarHtml(p) {
  return `<span class="avatar big" style="background:${avatarColor(p.id)}" aria-hidden="true">${esc(initials(p.name))}</span>`;
}

// Time left before a player is played automatically: they are away, or slow in a
// matched game.
function autoRingHtml() {
  const away = playerById(state.autoActionFor)?.connected === false;
  return `<span class="auto-ring" data-auto-at="${state.autoActionAt}" title="${t('Plays automatically')}" style="--left:${autoFraction()}">
    ${icon(away ? 'offline' : 'hourglass', 'icon icon-sm')}<b>${autoSeconds()}</b></span>`;
}

function autoFraction() {
  return Math.min(1, Math.max(0, (state.autoActionAt - Date.now()) / (state.autoActionTotal || 1))).toFixed(3);
}

// The three cards of a Flip Three; each one is ticked off as it lands.
function flipThreePipsHtml() {
  if (!flipThreeRun) return '';
  const done = 3 - flipThreeRun.left;
  return `<div class="f3-pips">
    <span class="sr-only">${t('{n} of 3 flips left', { n: flipThreeRun.left })}</span>
    ${[0, 1, 2].map((i) => `<span class="f3-pip ${i < done ? 'done' : i === done ? 'next' : ''}" aria-hidden="true">${i < done ? icon('check') : ''}</span>`).join('')}
  </div>`;
}

const THINKING = '<span class="thinking" aria-hidden="true"><i></i><i></i><i></i></span>';

function turnPanelHtml() {
  if (view?.clearing) {
    return `
    <div class="turn-panel">
      <div class="turn-main turn-scene">
        <span class="sr-only">${t('New round. Clearing the table.')}</span>
        <span class="scene-icon">${icon('shuffle')}</span>
      </div>
    </div>`;
  }
  if (fxActive()) {
    // Keep the next turn (or a special-card prompt) off screen until every
    // queued draw has landed. This is what makes Flip Three read as three
    // separate draws instead of one instant update.
    const who = playerById(view?.focusId);
    return `
    <div class="turn-panel">
      <div class="turn-main turn-scene">
        <span class="sr-only">${who ? t('{name} is playing', { name: esc(who.name) }) : t('Drawing cards')}</span>
        ${who ? `${bigAvatarHtml(who)}<span class="turn-name" aria-hidden="true">${esc(who.name)}</span>` : `<span class="scene-icon">${icon('cards')}</span>`}
      </div>
      ${flipThreePipsHtml()}
    </div>`;
  }
  const pending = state.pending;
  if (pending) {
    const actor = playerById(pending.actorId);
    const mine = pending.actorId === me?.playerId;
    const meta = ACTION_META[pending.action] || ACTION_META.freeze;
    const autoForActor = state.autoActionFor && state.autoActionFor === pending.actorId;
    return `
    <div class="turn-panel pending ${mine ? 'mine' : ''}">
      <div class="turn-main turn-scene">
        <span class="sr-only">${mine ? t('Pick a player for {card}', { card: esc(meta.label) }) : t('{name} is choosing who gets {card}', { name: esc(actor?.name || t('Player')), card: esc(meta.label) })}</span>
        ${actor ? bigAvatarHtml(actor) : ''}
        ${mine ? '' : `<span class="turn-name" aria-hidden="true">${esc(actor?.name || '')}</span>`}
        <div class="pending-card">${cardHtml(pending.card)}</div>
        ${mine ? `<span class="point-down">${icon('arrow')}</span>` : `<span class="scene-arrow">${icon('arrow')}</span>${THINKING}`}
      </div>
      ${flipThreePipsHtml()}
      ${autoForActor ? autoRingHtml() : ''}
    </div>`;
  }

  if (state.phase === 'setup') {
    return `
    <div class="turn-panel">
      <div class="turn-main turn-scene">
        <span class="sr-only">${t('Dealing the first cards')}</span>
        <span class="scene-icon">${icon('cards')}</span>
      </div>
    </div>`;
  }

  if (state.phase === 'roundEnd' || state.phase === 'gameEnd') {
    const winner = state.phase === 'gameEnd' ? playerById(state.winners?.[0]) : null;
    const tied = tiedPlayers();
    let scene;
    if (winner) {
      scene = `<span class="sr-only">${t('{name} wins with {n} points', { name: esc(winner.name), n: winner.totalScore })}</span>
        <span class="scene-icon gold">${icon('trophy')}</span>${bigAvatarHtml(winner)}
        <span class="turn-name" aria-hidden="true">${esc(winner.name)}</span>
        <span class="turn-points" aria-hidden="true">${winner.totalScore}</span>`;
    } else if (tied.length) {
      scene = `<span class="sr-only">${t('Tied at the top: {names}. Another round decides it.', { names: tied.map((p) => esc(p.name)).join(', ') })}</span>
        <span class="scene-icon gold tilt">${icon('scales')}</span>
        ${tied.slice(0, 4).map(bigAvatarHtml).join('<span class="equals" aria-hidden="true">=</span>')}`;
    } else {
      const flip7 = state.players.some((p) => p.flip7);
      scene = `<span class="sr-only">${t('Round {n} is over', { n: state.round })}</span>
        <span class="scene-icon ${flip7 ? 'gold' : ''}">${icon(flip7 ? 'star' : 'refresh')}</span>
        <span class="turn-points" aria-hidden="true">${state.round}</span>
        <span class="scene-icon ok">${icon('check')}</span>`;
    }
    return `
    <div class="turn-panel">
      <div class="turn-main turn-scene">${scene}</div>
      <div class="results-actions">${resultsActionsHtml()}</div>
    </div>`;
  }

  const cur = playerById(state.turnId);
  const mine = state.turnId === me?.playerId;
  const pts = cur?.roundScore || 0;
  const auto = state.autoActionFor && state.autoActionFor === state.turnId;

  return `
  <div class="turn-panel ${mine ? 'mine' : ''}">
    <div class="turn-main turn-scene">
      <span class="sr-only">${mine ? t('Your turn') : cur ? t("{name}'s turn", { name: esc(cur.name) }) : t('Waiting')}, ${t('{n} points this round', { n: pts })}</span>
      ${cur ? bigAvatarHtml(cur) : ''}
      <span class="turn-name" aria-hidden="true">${esc(cur?.name || '')}</span>
    </div>
    ${auto ? autoRingHtml() : ''}
    ${mine ? '' : THINKING}
  </div>`;
}

// The draw or stop question. It is only there while the player can answer it.
function askHtml() {
  if (!canHit()) return '';
  const p = playerById(me.playerId);
  const pts = p.roundScore || 0;
  // Only a second copy of a number can bust, so without one nothing is at risk.
  const atRisk = pts > 0 && p.cards.some((c) => c.kind === 'number');
  return `
  <div class="ask-dim" aria-hidden="true"></div>
  <section class="ask" role="group" aria-labelledby="ask-title">
    <h2 id="ask-title">${t('Your turn')}${state.autoActionFor === me.playerId ? ` · ${secondsHtml(state.autoActionAt)}` : ''}</h2>
    <div class="ask-actions">
      <button class="action-btn hit" data-action="hit" title="${t('Draw')} (H)">
        ${icon('hit')}<b>${t('Draw')}</b><span>${atRisk ? t('risk your {n}', { n: pts }) : t('one more card')}</span>
      </button>
      <button class="action-btn stay" data-action="stay" title="${t('Stop')} (B)">
        ${icon('hand')}<b>${t('Stop')}</b><span>${t('keep {n}', { n: pts })}</span>
      </button>
    </div>
  </section>`;
}

// Scroll the player's own cards into the part of the table that the bars and
// the draw or stop question leave free.
function showOwnCards(behavior) {
  const ask = document.querySelector('.ask');
  const panel = document.querySelector('.player.is-me');
  if (!ask || !panel) return;
  const gap = 10;
  const strip = document.querySelector('.table-strip');
  const stripTop = parseFloat(getComputedStyle(strip).top); // NaN unless it sticks to the top
  const top = gap + (stripTop ? stripTop + strip.offsetHeight : document.querySelector('.gamebar').offsetHeight);
  const bottom = ask.offsetTop - gap;
  // On a very short screen the cards matter more than the rest of the panel.
  const fits = panel.offsetHeight <= bottom - top;
  const rect = (fits ? panel : panel.querySelector('.cards-zone')).getBoundingClientRect();
  const move = rect.top < top ? rect.top - top : Math.min(rect.top - top, Math.max(0, rect.bottom - bottom));
  if (Math.abs(move) > 1) window.scrollBy({ top: move, behavior });
}

function tableFooterHtml() {
  const latest = state.log?.[0];
  return `
  <footer class="table-footer">
  </footer>`;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function cardHtml(card, extra = '', forceVisible = false) {
  if (!card) return '';
  const idAttr = card.id ? ` data-card-id="${esc(card.id)}"` : '';
  const hidden = !forceVisible && !!card.id && flyingCardIds.has(card.id);
  const hideAttr = hidden ? ' style="visibility:hidden"' : '';
  const hideNumAttr = hidden ? ';visibility:hidden' : '';
  if (card.kind === 'number') {
    const [bg, ink] = NUM_COLORS[card.value] || ['#ffd336', '#1a1713'];
    const v = esc(card.value);
    return `<div class="card num ${extra}"${idAttr} style="--card-bg:${bg};--card-ink:${ink}${hideNumAttr}" aria-label="${t('Number {n}', { n: v })}">
      <span class="corner tl">${v}</span><span class="big">${v}</span><span class="corner br">${v}</span>
    </div>`;
  }
  if (card.kind === 'modifier') {
    const label = card.value === 'x2' ? '×2' : `+${esc(card.value)}`;
    return `<div class="card mod ${extra}"${idAttr}${hideAttr} aria-label="${t('Modifier {n}', { n: label })}">
      <span class="big">${label}</span>
    </div>`;
  }
  const meta = ACTION_META[card.value] || ACTION_META.freeze;
  return `<div class="card action ${meta.cls} ${extra}"${idAttr}${hideAttr} role="img" aria-label="${esc(meta.label)}" title="${esc(meta.label)}">
    ${cardIcon(card.value)}
  </div>`;
}

function cardBackHtml() {
  return `<div class="card back" aria-hidden="true"><span class="big">7</span></div>`;
}

function extraCardHtml(card) {
  if (!card) return '';
  return cardHtml(card, 'mod-mini');
}

// ---------------------------------------------------------------------------
// Modals
// ---------------------------------------------------------------------------

function modalHtml() {
  if (!ui.modal) return '';
  let title = '';
  let body = '';
  let foot = '';
  let narrow = false;

  if (ui.modal === 'rules') {
    title = t('How to play');
    body = rulesBody();
    foot = `${langPickerHtml()}<button class="btn btn-primary" data-action="close-modal" data-autofocus>${t('Got it')}</button>`;
    narrow = false;
  } else if (ui.modal === 'leave') {
    title = t('Leave the table?');
    body = leaveBody();
    foot = `
      <button class="btn btn-primary" data-action="close-modal" data-autofocus>${t('Stay')}</button>
      <button class="btn" style="--btn-bg:#f04a4a;--btn-ink:#fff" data-action="confirm-leave">${icon('exit', 'icon icon-sm')} ${t('Leave')}</button>`;
    narrow = true;
  }

  return `
  <div class="overlay" data-overlay>
    <section class="sheet ${narrow ? 'narrow' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header class="sheet-head">
        <h2 id="modal-title">${esc(title)}</h2>
        <button class="sheet-close" data-action="close-modal" aria-label="${t('Close')}">${icon('close', 'icon icon-sm')}</button>
      </header>
      <div class="sheet-body">${body}</div>
      ${foot ? `<footer class="sheet-foot">${foot}</footer>` : ''}
    </section>
  </div>`;
}

function rulesBody() {
  return `
  <div class="rules-grid">
    <div class="rule">
      <span class="rule-num">1</span>
      <div><h4>${t('Build a line of unique numbers')}</h4><p>${t('On your turn, <b>draw</b> to flip one card into your line — then play passes to the next player. <b>Stop</b> instead to bank your line and sit out. Draw a number you already have and you <b>bust</b> — scoring nothing for the round.')}</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">2</span>
      <div><h4>${t('Seven different numbers = FLIP 7')}</h4><p>${t('Collect seven unique <b>number</b> cards and the round ends immediately. You score a <b>+15 bonus</b> on top of your line. Only number cards count toward the seven.')}</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">3</span>
      <div><h4>${t('Modifiers boost your line')}</h4><p>${t('<b>+2 … +10</b> add to your number total. <b>×2</b> doubles your number cards — apply ×2 first, then add the other modifiers.')}</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">4</span>
      <div><h4>${t('Action cards go to any active player')}</h4><p>${t('<b>Freeze</b> makes a player bank and sit out. <b>Flip Three</b> makes a player flip three cards in a row. You choose who gets it — including yourself.')}</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">5</span>
      <div><h4>${t('Second Chance saves you once')}</h4><p>${t('Keep it until you draw a duplicate, then discard both the duplicate and the Second Chance. You can only hold one; extras must go to another active player.')}</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">6</span>
      <div><h4>${t('Score the round')}</h4><p>${t('Add your numbers, apply ×2, add the plus modifiers, then add +15 if you flipped seven. Busted players score <b>0</b>. Frozen and stopped players keep their points.')}</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">7</span>
      <div><h4>${t('Race to the target')}</h4><p>${t('Play rounds until at least one player reaches the target (default <b>200</b>). The highest total wins. Ties above the target continue with sudden-death rounds.')}</p></div>
    </div>
  </div>
  <div class="card-legend">
    <div class="legend-item"><b>${t('94 cards')}</b>${t('79 numbers (0–12, more copies of high values), 6 score modifiers, 9 action cards.')}</div>
    <div class="legend-item"><b>${t('Number cards')}</b>${t('0 ×1 · 1 ×1 · 2 ×2 · 3 ×3 … 12 ×12. The 0 counts as a number for Flip 7.')}</div>
    <div class="legend-item"><b>${t('Table icons')}</b>
      <div class="legend-icons">${[
        ['hit', t('Draw')],
        ['hand', t('Stop, or stopped')],
        ['play', t('Playing now')],
        ['snow', t('Frozen')],
        ['bust', t('Busted')],
        ['star', t('Flip 7')],
        ['scales', t('Tied, one more round')],
        ['offline', t('Away, plays automatically')],
        ['hourglass', t('Waiting for the host')],
      ]
        .map(([name, label]) => `<span>${icon(name)}${label}</span>`)
        .join('')}</div>
    </div>
    <div class="legend-item"><b>${t('Action cards')}</b>
      <div class="legend-cards">${['freeze', 'flipThree', 'secondChance']
        .map((value) => `<span>${cardHtml({ kind: 'action', value }, 'mod-mini')}${ACTION_META[value].label} ×3</span>`)
        .join('')}</div>
    </div>
  </div>
  <div class="scoring-note">${t('<b>Quick scoring:</b> number sum → ×2 (if you have it) → plus modifiers → +15 for Flip 7. Second Chance and action cards never score.')}</div>`;
}


function leaveBody() {
  const inGame = state && state.phase !== 'lobby';
  if (!inGame) {
    return `<p style="font-size:14px;line-height:1.55;font-weight:700;margin:0">${t("Leave this room? You can rejoin later with the room code if the game hasn't started.")}</p>`;
  }
  return `
    <p style="font-size:14px;line-height:1.55;font-weight:700;margin:0 0 10px">${t('Leave the game in progress?')}</p>
    <p class="muted" style="font-size:12.5px;line-height:1.55;font-weight:700;margin:0">${t("Your seat stays on the table and the server will auto-play your turns. You won't be able to reclaim it from this browser.")}</p>`;
}

// Whoever may deal the next round: the host, or in a matched game a player with
// nobody else to wait for. A finished matched game is not played again.
function canAdvance() {
  if (!state || !['roundEnd', 'gameEnd'].includes(state.phase)) return false;
  if (!state.match) return state.hostId === me?.playerId;
  return state.phase === 'roundEnd' && state.players.filter((p) => p.connected && !p.isBot).length === 1;
}

function resultsActionsHtml() {
  if (!state) return '';
  if (state.match) {
    if (state.phase === 'gameEnd') {
      return `<button class="btn btn-primary btn-lg" data-action="rematch" ${ui.busy ? 'disabled' : ''}>${t('New game')}</button>`;
    }
    const wait = state.matchIn != null
      ? `<span class="results-wait"><span class="sr-only">${t('Next round')}</span>${icon('hourglass')}${secondsHtml(state.matchAt)}</span>`
      : '';
    return wait + (canAdvance() ? nextRoundHtml() : '');
  }
  const isHost = state.hostId === me?.playerId;
  if (!isHost) {
    const host = playerById(state.hostId);
    return `<span class="results-wait"><span class="sr-only">${t('Waiting for the host')}</span>${icon('hourglass')}${host ? bigAvatarHtml(host) : ''}</span>`;
  }
  if (state.phase === 'gameEnd') {
    return `
      <button class="btn btn-primary btn-lg" data-action="play-again" aria-label="${t('Play again')}" title="${t('Play again')} (${t('Space')})" ${ui.busy ? 'disabled' : ''}>${icon('refresh')}</button>
      <button class="btn btn-lg" data-action="to-lobby" aria-label="${t('Back to the lobby')}" title="${t('Back to the lobby')}" ${ui.busy ? 'disabled' : ''}>${icon('users')}</button>`;
  }
  return nextRoundHtml();
}

function nextRoundHtml() {
  const label = state.tieBreak ? t('Sudden-death round') : t('Next round');
  return `<button class="btn btn-primary btn-lg" data-action="next-round" aria-label="${label}" title="${label} (${t('Space')})" ${ui.busy ? 'disabled' : ''}>${icon('arrow')}</button>`;
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

let fxQueue = [];
let fxDraining = false;
let fxTimer = null;
// Cards on the table whose flying copy hasn't landed yet. The real card keeps
// its place but stays hidden, so only one copy is ever visible.
const flyingCardIds = new Set();
// The table as shown while events play: it starts from the previous state and
// each event changes it, so nothing appears before its own animation. Null when
// the table simply shows `state`.
let view = null;
// The Flip Three being played, { playerId, left }. It outlives a view because a
// drawn Second Chance can pause it to ask who gets the card.
let flipThreeRun = null;

function trackFlipThree(ev) {
  if (ev.type === 'flipThree') {
    flipThreeRun = { playerId: ev.playerId, left: 3 };
    return;
  }
  if (!flipThreeRun) return;
  // The last tick stays up until something else happens.
  if (flipThreeRun.left === 0 && ev.type !== 'secondChance' && ev.type !== 'defer') flipThreeRun = null;
  else if (ev.type === 'draw' && ev.playerId === flipThreeRun.playerId) flipThreeRun.left -= 1;
  else if (['bust', 'freeze', 'flip7', 'roundEnd', 'clearTable'].includes(ev.type)) flipThreeRun = null;
}

function fxActive() {
  return fxDraining || fxQueue.length > 0 || stateQueue.length > 0;
}

function tablePlayers() {
  return view ? view.players : state.players;
}

function startView(prev, next, newDeal) {
  return {
    turnId: newDeal ? null : prev.turnId,
    clearing: false,
    players: next.players.map((p) => {
      const before = prev.players.find((x) => x.id === p.id);
      const old = newDeal ? null : before;
      return {
        ...p,
        cards: old ? [...old.cards] : [],
        status: old ? old.status : 'active',
        flip7: !!old?.flip7,
        roundScore: old ? old.roundScore : 0,
        // Totals only change when the round is counted, after the last card.
        totalScore: (prev.gameId === next.gameId && before?.totalScore) || 0,
      };
    }),
  };
}

function lineScore(p) {
  if (p.status === 'busted') return 0;
  // Unique values: a duplicate is on the table for a moment before it busts or
  // is cancelled.
  const numbers = new Set();
  let plus = 0;
  let times = 1;
  for (const c of p.cards) {
    if (c.kind === 'number') numbers.add(c.value);
    else if (c.value === 'x2') times = 2;
    else if (c.kind === 'modifier') plus += c.value;
  }
  const sum = [...numbers].reduce((a, b) => a + b, 0);
  return sum * times + plus + (p.flip7 ? 15 : 0);
}

function takeFromView(cardId) {
  for (const p of view.players) p.cards = p.cards.filter((c) => c.id !== cardId);
}

// Apply one event to the shown table.
function applyEventToView(ev) {
  if (!view) return;
  view.clearing = ev.type === 'clearTable';
  view.focusId = ev.playerId || null;
  const p = view.players.find((x) => x.id === ev.playerId);
  if (!p) return;
  if (ev.card && ['draw', 'freeze', 'flipThree', 'secondChanceGive'].includes(ev.type)) {
    takeFromView(ev.card.id);
    p.cards = [...p.cards, ev.card];
  }
  if (ev.type === 'secondChance' && ev.used) {
    takeFromView(ev.card.id);
    takeFromView(ev.used.id);
  }
  if (ev.type === 'bust') p.status = 'busted';
  if (ev.type === 'freeze') p.status = 'frozen';
  if (ev.type === 'stay') p.status = 'stayed';
  if (ev.type === 'flip7') p.flip7 = true;
  p.roundScore = lineScore(p);
}

// Snapshot the visible table cards and their screen positions before a new
// round replaces the DOM.
function captureDiscardCards() {
  if (prefersReducedMotion()) return [];
  const cards = [];
  for (const el of document.querySelectorAll('.players-grid [data-card-id]')) {
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    cards.push({
      html: el.outerHTML,
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    });
  }
  return cards;
}

function resetFx() {
  clearTimeout(fxTimer);
  fxTimer = null;
  fxDraining = false;
  fxQueue = [];
  stateQueue = [];
  view = null;
  flipThreeRun = null;
  flyingCardIds.clear();
  document.querySelectorAll('#fx-layer .fly-card').forEach((el) => el.remove());
}

function drainEventFx() {
  if (fxDraining) return;
  const ev = fxQueue.shift();
  if (!ev) {
    const next = stateQueue.shift();
    if (next) applyState(next, true);
    else if (view) settleTable();
    return;
  }
  fxDraining = true;
  let hold = 0;
  try {
    hold = showEventFx(ev);
  } catch (err) {
    console.error(err);
  }
  fxTimer = setTimeout(() => {
    fxDraining = false;
    drainEventFx();
  }, hold);
}

function prefersReducedMotion() {
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function playerNode(playerId) {
  return playerId
    ? document.querySelector(`.player[data-player-id="${playerId}"]`)
    : null;
}

function tableCardNode(cardId) {
  return cardId
    ? document.querySelector(`.players-grid [data-card-id="${CSS.escape(cardId)}"]`)
    : null;
}

// Where drawn cards come from. The deck stays on screen in every normal layout;
// if it is scrolled away regardless, start at the nearest screen edge so the
// card is still seen coming in.
function deckRect() {
  const el = document.querySelector('.deck-stack .card:last-child');
  const r = el?.getBoundingClientRect();
  if (!r?.width) return null;
  const top = Math.min(Math.max(r.top, 0), Math.max(0, window.innerHeight - r.height));
  return { left: r.left, top, width: r.width, height: r.height };
}

// Fly a card to its place in a player's line. It must be on the table already;
// it is hidden there until the flying copy lands.
function flyCard(card, from) {
  const target = tableCardNode(card.id);
  const to = target?.getBoundingClientRect();
  const land = () => {
    flyingCardIds.delete(card.id);
    // The table may have been redrawn since takeoff, so look the card up again.
    const node = tableCardNode(card.id);
    if (!node) return;
    node.style.visibility = '';
    landPulse(node);
  };
  if (!from?.width || !to?.width || prefersReducedMotion()) {
    land();
    return;
  }
  const wrap = document.createElement('div');
  wrap.className = 'fly-card';
  wrap.style.left = `${from.left}px`;
  wrap.style.top = `${from.top}px`;
  wrap.style.width = `${from.width}px`;
  wrap.style.height = `${from.height}px`;
  wrap.innerHTML = cardHtml(card, '', true);
  fxLayer.appendChild(wrap);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = Math.min(1.05, Math.max(0.45, to.width / from.width));
  const dur = 480;
  wrap.animate(
    [
      { transform: 'translate(0, 0) rotate(-7deg) scale(1)', opacity: 1 },
      {
        transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) rotate(10deg) scale(1.08)`,
        opacity: 1,
        offset: 0.55,
      },
      { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(${scale})`, opacity: 1 },
    ],
    { duration: dur, easing: 'cubic-bezier(.22,.8,.32,1)', fill: 'both' },
  );
  setTimeout(() => {
    if (!wrap.isConnected) return; // animations were reset meanwhile
    wrap.remove();
    land();
  }, dur);
}

// The discard pile is hidden in compact layouts, so aim at the top edge of the
// table strip instead when there is no visible pile to land on.
function discardTargetRect() {
  const discard = document.querySelector('.discard-stack');
  const rect = discard?.getBoundingClientRect();
  if (rect && rect.width) return rect;
  const strip = document.querySelector('.table-strip');
  const s = strip?.getBoundingClientRect();
  if (!s || !s.width) return null;
  return { left: s.right - 66, top: s.top + 6, width: 44, height: 60 };
}

function flyCardToDiscard(item, to, index) {
  if (prefersReducedMotion() || !item?.rect) return;
  const from = item.rect;
  if (!from.width || !from.height) return;
  const wrap = document.createElement('div');
  wrap.className = 'fly-card discard-fly';
  wrap.style.left = `${from.left}px`;
  wrap.style.top = `${from.top}px`;
  wrap.style.width = `${from.width}px`;
  wrap.style.height = `${from.height}px`;
  wrap.innerHTML = item.html;
  fxLayer.appendChild(wrap);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = Math.min(0.5, Math.max(0.16, to.width / from.width));
  const delay = Math.min(index * 10, 180);
  const dur = 420;
  wrap.animate(
    [
      { transform: 'translate(0, 0) rotate(-5deg) scale(1)', opacity: 1 },
      {
        transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 34}px) rotate(9deg) scale(0.78)`,
        opacity: 0.95,
        offset: 0.55,
      },
      { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(${scale})`, opacity: 0 },
    ],
    { duration: dur, delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'both' },
  );
  setTimeout(() => wrap.remove(), delay + dur + 60);
}

const fxClassTimers = new WeakMap();

// Add an effect class for a while. Nodes outlive renders, so a repeat has to
// restart the animation and cancel the timer of the one before it.
function flashClass(node, cls, ms) {
  if (!node) return;
  const timers = fxClassTimers.get(node) || {};
  fxClassTimers.set(node, timers);
  if (timers[cls]) {
    clearTimeout(timers[cls]);
    node.classList.remove(cls);
    void node.offsetWidth;
  }
  node.classList.add(cls);
  timers[cls] = setTimeout(() => {
    delete timers[cls];
    node.classList.remove(cls);
  }, ms);
}

function landPulse(node) {
  if (node?.classList?.contains('card')) flashClass(node, 'landed', 650);
}

function burstAt(node, colors = ['#ff5b4a', '#ffb03a', '#ffd336'], count = 14) {
  if (!node || prefersReducedMotion()) return;
  const r = node.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'burst-particle';
    const size = 5 + Math.random() * 8;
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    p.style.left = `${cx}px`;
    p.style.top = `${cy}px`;
    p.style.background = colors[i % colors.length];
    p.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    fxLayer.appendChild(p);
    const dx = (Math.random() - 0.5) * r.width * 1.15;
    const dy = (Math.random() - 0.5) * r.height * 1.35;
    const dur = 480 + Math.random() * 380;
    p.animate(
      [
        { transform: 'translate(-50%, -50%) scale(.35) rotate(0deg)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${Math.random() * 360}deg)`,
          opacity: 0,
        },
      ],
      { duration: dur, easing: 'cubic-bezier(.17,.85,.32,1)', fill: 'forwards' },
    );
    setTimeout(() => p.remove(), dur + 60);
  }
}

function glyphFloat(node, glyph, count = 5) {
  if (!node || prefersReducedMotion()) return;
  const r = node.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'fx-glyph';
    el.textContent = glyph;
    el.style.left = `${r.left + r.width * (0.2 + Math.random() * 0.6)}px`;
    el.style.top = `${r.top + r.height * (0.35 + Math.random() * 0.4)}px`;
    el.style.fontSize = `${16 + Math.random() * 22}px`;
    fxLayer.appendChild(el);
    const drift = (Math.random() - 0.5) * 80;
    const dur = 800 + Math.random() * 500;
    el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(.4) rotate(-12deg)', opacity: 0 },
        { transform: 'translate(-50%, -72%) scale(1.15) rotate(8deg)', opacity: 1, offset: 0.25 },
        {
          transform: `translate(calc(-50% + ${drift}px), -210%) scale(.8) rotate(-8deg)`,
          opacity: 0,
        },
      ],
      { duration: dur, delay: i * 60, easing: 'ease-out', fill: 'forwards' },
    );
    setTimeout(() => el.remove(), dur + i * 60 + 80);
  }
}

function ringPulse(node, tone = 'gold') {
  if (!node || prefersReducedMotion()) return;
  const r = node.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `fx-ring ${tone}`;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height / 2}px`;
  el.style.width = `${Math.max(r.width, r.height) * 0.9}px`;
  el.style.height = `${Math.max(r.width, r.height) * 0.9}px`;
  fxLayer.appendChild(el);
  el.animate(
    [
      { transform: 'translate(-50%, -50%) scale(.35)', opacity: 0.9 },
      { transform: 'translate(-50%, -50%) scale(1.18)', opacity: 0 },
    ],
    { duration: 720, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' },
  );
  setTimeout(() => el.remove(), 780);
}

function frostOverlay(node, hold = 1100) {
  if (!node) return;
  const el = document.createElement('div');
  el.className = 'fx-overlay frost';
  node.appendChild(el);
  setTimeout(() => el.remove(), hold);
}

// A hand lands on the panel of a player who stays.
function stampHand(node) {
  if (!node || prefersReducedMotion()) return;
  const el = document.createElement('div');
  el.className = 'fx-overlay fx-hand';
  el.innerHTML = icon('hand');
  node.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

const MORPH_MS = 800;

function progressPct(total) {
  return ((total / state.targetScore) * 100).toFixed(1);
}

// Turn a round score into the stretch of progress bar it adds: it flies up,
// squashes to the size of that stretch and takes on the bar's color.
function morphScoreIntoBar(node, from, to) {
  const box = node?.querySelector('.score-box');
  const chip = node?.querySelector('.round-chip');
  const track = node?.querySelector('.progress-bar');
  if (!box || !chip || !track) return;
  const b = box.getBoundingClientRect();
  const c = chip.getBoundingClientRect();
  const t = track.getBoundingClientRect();
  if (!c.width || !t.width) return;
  const start = Math.min(1, from / state.targetScore);
  const end = Math.min(1, to / state.targetScore);
  const width = Math.max(4, (end - start) * t.width);
  const left = Math.min(t.left + start * t.width, t.right - width);

  const el = document.createElement('span');
  el.className = 'score-morph';
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = `left:${c.left - b.left}px;top:${c.top - b.top}px;width:${c.width}px;height:${c.height}px`;
  const label = chip.cloneNode(true);
  const fill = document.createElement('i');
  el.append(fill, label);
  box.appendChild(el);
  chip.style.visibility = 'hidden';

  const timing = { duration: MORPH_MS, easing: 'cubic-bezier(.5,0,.25,1)', fill: 'both' };
  const move = `translate(${left - c.left}px, ${t.top - c.top}px) scale(${width / c.width}, ${t.height / c.height})`;
  el.animate(
    [{ transform: 'none' }, { transform: 'translateY(3px) scale(1.12)', offset: 0.25 }, { transform: move }],
    timing,
  );
  label.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0, offset: 0.95 }, { opacity: 0 }], timing);
  fill.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 0.6, offset: 0.7 }, { opacity: 1, offset: 0.95 }, { opacity: 1 }], timing);
  setTimeout(() => el.remove(), MORPH_MS + 40);
}

// Morph every player's round points into their progress bar, then count up
// their total. Returns how long it takes.
function countUpTotals() {
  if (!view || prefersReducedMotion()) return 0;
  const shown = view;
  const rows = shown.players
    .map((p) => ({ p, from: p.totalScore, to: playerById(p.id)?.totalScore ?? p.totalScore }))
    .filter((r) => r.to !== r.from);
  if (!rows.length) return 0;
  for (const { p, from, to } of rows) morphScoreIntoBar(playerNode(p.id), from, to);

  const dur = 500;
  setTimeout(() => {
    if (view !== shown) return; // the table has moved on
    for (const { p, to } of rows) {
      const node = playerNode(p.id);
      const bar = node?.querySelector('.progress-bar');
      // The morphed score already covers this stretch, so fill it at once.
      if (bar) {
        bar.firstElementChild.style.transition = 'none';
        bar.style.setProperty('--progress', `${progressPct(to)}%`);
      }
      node
        ?.querySelector('.total-num')
        ?.animate([{ transform: 'none' }, { transform: 'scale(1.25)', offset: 0.4 }, { transform: 'none' }], {
          duration: dur,
          easing: 'ease-out',
        });
    }
    const start = performance.now();
    const step = (now) => {
      if (view !== shown) return;
      const t = Math.min(1, Math.max(0, (now - start) / dur));
      for (const { p, from, to } of rows) {
        p.totalScore = Math.round(from + (to - from) * t);
        const num = playerNode(p.id)?.querySelector('.total-num');
        if (num) num.textContent = p.totalScore;
      }
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, MORPH_MS);
  return MORPH_MS + dur + 250;
}

function showEventFx(ev) {
  if (!ev) return 0;
  trackFlipThree(ev);
  if (ev.type === 'clearTable') {
    applyEventToView(ev);
    render();
    const to = discardTargetRect();
    if (!to) return 0;
    ev.cards.forEach((item, i) => flyCardToDiscard(item, to, i));
    playSound('clear');
    return 760;
  }
  // Note where the cards are before this event moves them.
  const cardFrom = tableCardNode(ev.card?.id)?.getBoundingClientRect();
  const usedCards = ev.used
    ? [ev.card, ev.used].map((c) => ({
        html: cardHtml(c, '', true),
        rect: tableCardNode(c.id)?.getBoundingClientRect(),
      }))
    : [];
  const wasThere = !!playerNode(ev.playerId)?.querySelector(`[data-card-id="${CSS.escape(ev.card?.id || '')}"]`);
  const moves =
    !!view &&
    !!ev.card &&
    (ev.type === 'draw' ||
      (['freeze', 'flipThree', 'secondChanceGive'].includes(ev.type) && !wasThere));
  applyEventToView(ev);
  if (moves) flyingCardIds.add(ev.card.id);
  render();
  if (moves) flyCard(ev.card, ev.type === 'draw' ? deckRect() : cardFrom || deckRect());
  const node = playerNode(ev.playerId);
  if (ev.type === 'draw') {
    playSound('draw');
    return 620;
  }
  if (ev.type === 'bust') {
    flashClass(node, 'fx-bust', 950);
    flashClass(node?.querySelector('.num-row .card:last-child'), 'busting', 950);
    burstAt(node);
    playSound('bust');
    shake();
    return 980;
  }
  if (ev.type === 'freeze') {
    flashClass(node, 'fx-freeze', 1100);
    frostOverlay(node);
    glyphFloat(node, '❄', 7);
    ringPulse(node, 'ice');
    playSound('freeze');
    return 1000;
  }
  if (ev.type === 'flipThree') {
    flashClass(node, 'fx-flipthree', 1050);
    glyphFloat(node, '🎴', 3);
    playSound('flipThree');
    return 700;
  }
  if (ev.type === 'secondChance') {
    if (ev.drawn) return 0; // the draw event already shows the card
    flashClass(node, 'fx-save', 1050);
    const discard = discardTargetRect();
    if (discard) usedCards.forEach((item, i) => flyCardToDiscard(item, discard, i));
    ringPulse(node, 'gold');
    setTimeout(() => ringPulse(node, 'green'), 160);
    glyphFloat(node, '❤️', 5);
    playSound('secondChance');
    return 950;
  }
  if (ev.type === 'secondChanceGive') {
    flashClass(node, 'fx-save', 900);
    ringPulse(node, 'green');
    glyphFloat(node, '❤️', 4);
    playSound('secondChance');
    return 900;
  }
  if (ev.type === 'flip7') {
    playSound('flip7');
    celebrate(60);
    return 900;
  }
  if (ev.type === 'stay') {
    playSound('stay');
    stampHand(node);
    ringPulse(node, 'green');
    return 700;
  }
  if (ev.type === 'roundEnd') {
    playSound('roundEnd');
    return countUpTotals();
  }
  return 0;
}



function celebratoryColors() {
  return ['#ff6b2c', '#ffd336', '#17b8a6', '#3fbf5a', '#4f8cff', '#d946ef', '#fff8e8'];
}

function celebrate(count = 80) {
  const colors = celebratoryColors();
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'confetti';
    el.style.left = `${Math.random() * 100}vw`;
    el.style.background = colors[Math.floor(Math.random() * colors.length)];
    el.style.animationDuration = `${2.3 + Math.random() * 2.4}s`;
    el.style.animationDelay = `${Math.random() * 0.7}s`;
    el.style.transform = `rotate(${Math.random() * 360}deg)`;
    el.style.width = `${5 + Math.random() * 7}px`;
    el.style.height = `${8 + Math.random() * 10}px`;
    el.style.borderRadius = Math.random() > 0.65 ? '50%' : '2px';
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 5600);
  }
}

function shake() {
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 420);
}

// ---------------------------------------------------------------------------
// Sound (synthesized — no audio files)
// ---------------------------------------------------------------------------

function ensureAudio() {
  if (!ui.sound) return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(freq, start, duration, type = 'sine', volume = 0.05, slideTo = null) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(35, slideTo), t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function playSound(name) {
  if (!ui.sound) return;
  if (name === 'click') {
    tone(420, 0, 0.05, 'triangle', 0.022, 500);
  } else if (name === 'draw') {
    tone(520, 0, 0.08, 'triangle', 0.04, 680);
    tone(780, 0.045, 0.06, 'sine', 0.025);
  } else if (name === 'bust') {
    tone(190, 0, 0.32, 'sawtooth', 0.055, 65);
    tone(95, 0.04, 0.4, 'square', 0.03, 48);
  } else if (name === 'freeze') {
    tone(1250, 0, 0.16, 'sine', 0.035);
    tone(1660, 0.07, 0.22, 'sine', 0.028);
    tone(2100, 0.14, 0.2, 'sine', 0.018);
  } else if (name === 'secondChance') {
    tone(660, 0, 0.12, 'sine', 0.045);
    tone(990, 0.1, 0.2, 'sine', 0.04);
  } else if (name === 'flipThree') {
    tone(440, 0, 0.09, 'triangle', 0.04);
    tone(580, 0.08, 0.09, 'triangle', 0.04);
    tone(720, 0.16, 0.12, 'triangle', 0.04);
  } else if (name === 'stay') {
    tone(500, 0, 0.07, 'triangle', 0.035);
    tone(650, 0.06, 0.08, 'sine', 0.028);
  } else if (name === 'clear') {
    tone(340, 0, 0.1, 'triangle', 0.028, 250);
    tone(230, 0.07, 0.16, 'sine', 0.022, 150);
  } else if (name === 'flip7') {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.085, 0.22, 'triangle', 0.045));
    tone(1319, 0.36, 0.5, 'sine', 0.035);
  } else if (name === 'roundEnd') {
    [392, 494, 587].forEach((f, i) => tone(f, i * 0.09, 0.34, 'sine', 0.035));
  } else if (name === 'fanfare') {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.3, 'triangle', 0.045));
    tone(1568, 0.5, 0.6, 'sine', 0.04);
  }
}

// ---------------------------------------------------------------------------
// Event handlers
// ---------------------------------------------------------------------------

function closeModal() {
  ui.modal = null;
  render();
}

async function toggleSound() {
  ui.sound = !ui.sound;
  try {
    localStorage.setItem('flip7.sound', ui.sound ? '1' : '0');
  } catch {
    /* ignore */
  }
  if (ui.sound) {
    ensureAudio();
    playSound('click');
  }
  render();
}

// Leave a finished matched game and look for the next one.
async function rematch() {
  if (ui.busy) return;
  const name = me?.name || ui.nameValue;
  await confirmLeave();
  ui.nameValue = name;
  await submitEntry(true);
}

async function confirmLeave() {
  ui.busy = true;
  const res = await emitAck('room:leave', {});
  ui.busy = false;
  clearSession();
  me = null;
  state = null;
  resetFx();
  lastEventSeen = 0;
  lastWinnersKey = null;
  ui.screen = 'home';
  ui.modal = null;
  ui.tab = 'create';
  ui.codeValue = '';
  try {
    history.replaceState({}, '', location.pathname);
  } catch {
    /* ignore */
  }
  if (!res.ok && res.error && !/not in a room/i.test(res.error)) toast(t(res.error), 'error');
  render();
}

document.addEventListener('click', (e) => {
  const overlay = e.target.closest('[data-overlay]');
  if (overlay && e.target === overlay) {
    closeModal();
    return;
  }

  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'tab') {
    playSound('click');
    ui.tab = el.dataset.tab === 'join' ? 'join' : 'create';
    render();
    return;
  }
  if (action === 'open-rules') {
    playSound('click');
    ui.modal = 'rules';
    render();
    return;
  }
  if (action === 'close-modal') {
    playSound('click');
    closeModal();
    return;
  }
  if (action === 'leave') {
    playSound('click');
    ui.modal = 'leave';
    render();
    return;
  }
  if (action === 'confirm-leave') {
    playSound('click');
    confirmLeave();
    return;
  }
  if (action === 'toggle-sound') {
    toggleSound();
    return;
  }
  if (action === 'copy-code') {
    playSound('click');
    copyText(state?.code || me?.code || '', t('Room code copied!'));
    return;
  }
  if (action === 'copy-link') {
    playSound('click');
    copyText(inviteUrl(), t('Invite link copied!'));
    return;
  }
  if (action === 'set-target') {
    if (ui.busy) return;
    playSound('click');
    doAction('lobby:target', { target: Number(el.dataset.target) });
    return;
  }
  if (action === 'match') {
    submitEntry(true);
    return;
  }
  if (action === 'match-bots') {
    if (ui.busy) return;
    playSound('click');
    doAction('match:bots', {});
    return;
  }
  if (action === 'rematch') {
    rematch();
    return;
  }
  if (action === 'add-bot') {
    if (ui.busy) return;
    playSound('click');
    doAction('lobby:add-bot', {});
    return;
  }
  if (action === 'remove-bot') {
    if (ui.busy) return;
    const playerId = el.dataset.playerId;
    if (!playerId) return;
    playSound('click');
    doAction('lobby:remove-bot', { playerId });
    return;
  }
  if (action === 'start') {
    if (ui.busy) return;
    playSound('click');
    doAction('game:start', {});
    return;
  }
  if (action === 'hit') {
    if (!canHit()) return;
    playSound('click');
    doAction('game:hit', {});
    return;
  }
  if (action === 'stay') {
    if (!canHit()) return;
    playSound('click');
    doAction('game:stay', {});
    return;
  }
  if (action === 'choose-target') {
    if (!state?.pending || fxActive() || state.pending.actorId !== me?.playerId) return;
    const targetId = el.dataset.playerId;
    if (!targetId) return;
    playSound('click');
    const event = state.pending.type === 'sc-give' ? 'game:choose-second-chance' : 'game:choose-target';
    doAction(event, { targetId });
    return;
  }
  if (action === 'next-round') {
    if (ui.busy) return;
    playSound('click');
    doAction('game:next-round', {});
    return;
  }
  if (action === 'play-again') {
    if (ui.busy) return;
    playSound('click');
    doAction('game:play-again', {});
    return;
  }
  if (action === 'to-lobby') {
    if (ui.busy) return;
    playSound('click');
    doAction('game:to-lobby', {});
    return;
  }
});

document.addEventListener('submit', (e) => {
  if (e.target.id === 'entry-form') {
    e.preventDefault();
    submitEntry();
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'name-input') {
    ui.nameValue = e.target.value;
  }
  if (e.target.id === 'code-input') {
    const upper = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (e.target.value !== upper) e.target.value = upper;
    ui.codeValue = upper;
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'invite-base') {
    ui.inviteBase = e.target.value;
    render();
  }
  if (e.target.matches('[data-lang-pick]')) {
    applyLang(e.target.value);
    try {
      localStorage.setItem('flip7.lang', lang);
    } catch {
      /* private mode */
    }
    render();
    // The picker was drawn again, so give it back the focus.
    document.querySelector(ui.modal ? '.sheet [data-lang-pick]' : '[data-lang-pick]')?.focus();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.modal) {
    closeModal();
    return;
  }
  const targetEl = e.target.closest?.('[data-action="choose-target"]');
  if (targetEl && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    targetEl.click();
    return;
  }
  if (ui.modal || ui.screen !== 'game') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target.matches?.('input, textarea, select');
  if (typing) return;
  // Space triggers the host's primary round/game-end action. Handled even when a
  // button has focus, so it never triggers some other focused button by accident.
  if (e.key === ' ' || e.code === 'Space') {
    if (canAdvance() && !fxActive() && !ui.busy) {
      if (state?.phase === 'roundEnd') {
        e.preventDefault();
        if (e.repeat) return;
        playSound('click');
        doAction('game:next-round', {});
      } else if (state?.phase === 'gameEnd') {
        e.preventDefault();
        if (e.repeat) return;
        playSound('click');
        doAction('game:play-again', {});
      }
    }
    return;
  }
  if (e.key === 'h' || e.key === 'H') {
    if (canHit()) {
      playSound('click');
      doAction('game:hit', {});
    }
  } else if (e.key === 'b' || e.key === 'B' || e.key === 's' || e.key === 'S') {
    if (canHit()) {
      playSound('click');
      doAction('game:stay', {});
    }
  }
});

document.addEventListener(
  'pointerdown',
  () => {
    if (ui.sound) ensureAudio();
  },
  { once: true, capture: true },
);

// Browsers pause animations in background tabs. Show the current table on
// return instead of replaying everything that was missed.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && fxActive()) skipToLatest();
});

window.addEventListener('resize', () => showOwnCards('instant'));

setInterval(() => {
  document.querySelectorAll('[data-auto-at]').forEach((el) => {
    const at = Number(el.dataset.autoAt);
    if (!Number.isFinite(at)) return;
    const sec = Math.max(0, Math.ceil((at - Date.now()) / 1000));
    const num = el.querySelector('b');
    if (num) num.textContent = sec;
    if (state?.autoActionAt === at) el.style.setProperty('--left', autoFraction());
  });
}, 500);

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

async function fetchInfo() {
  try {
    const res = await fetch('/api/info');
    if (!res.ok) return;
    info = await res.json();
    if (ui.screen === 'lobby') render();
  } catch {
    /* offline is fine */
  }
}

applyLang(pickLang(localStorage.getItem('flip7.lang'), navigator.languages));

const session = loadSession();
if (session) me = session;
ui.screen = 'booting';
ui.tab = roomParam ? 'join' : 'create';
ui.codeValue = roomParam;

render();
infoReady = fetchInfo();
setupSocket();

// TEMP DEBUG HOOK
if (params.get('debug') === '1') {
  window.__flip7 = {
    setSession(nextMe) { me = nextMe; },
    feed(next) { handleState(next); },
    disconnect() { socket?.disconnect(); },
  };
}


