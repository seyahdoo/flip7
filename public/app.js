// FLIP 7 — browser client

const appEl = document.getElementById('app');
const fxLayer = document.getElementById('fx-layer');
const toastLayer = document.getElementById('toasts');

const TARGET_OPTIONS = [100, 150, 200, 300];
const REACTIONS = ['😂', '🔥', '😱', '👏', '❄️', '💥', '🃏', '🎉'];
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
    label: 'Freeze',
    icon: '❄️',
    cls: 'freeze',
    verb: 'freeze',
    pick: 'Tap a highlighted player to freeze them.',
    me: 'Freeze me',
    them: 'Freeze them',
  },
  flipThree: {
    label: 'Flip Three',
    icon: '🔄',
    cls: 'flip3',
    verb: 'give Flip Three to',
    pick: 'Tap a highlighted player to give them Flip Three.',
    me: 'Take Flip 3',
    them: 'Send Flip 3',
  },
  secondChance: {
    label: 'Second Chance',
    icon: '♥',
    cls: 'sc',
    verb: 'give it to',
    pick: 'Tap a highlighted player to hand over the extra Second Chance.',
    me: 'Give to me',
    them: 'Give to them',
  },
};
const STATUS_LABEL = {
  active: 'In play',
  stayed: 'Stayed',
  frozen: 'Frozen',
  busted: 'Busted',
};
const LOG_ICONS = {
  draw: '🎴',
  bust: '💥',
  freeze: '❄️',
  flip7: '🌟',
  round: '🏁',
  turn: '▶️',
  stay: '✋',
  secondChance: '♥',
  flipThree: '🔄',
  gameEnd: '🏆',
  tieBreak: '⚖️',
  info: '•',
};

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

const ICONS = {
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  users:
    '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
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
  display: '<rect x="2" y="4" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="18" x2="12" y2="21"/>',
};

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
let info = { urls: [], local: '', origin: '' };
let rejoinInFlight = false;

const params = new URLSearchParams(location.search);
const roomParam = String(params.get('room') || '')
  .toUpperCase()
  .replace(/[^A-Z0-9]/g, '')
  .slice(0, 4);

const ui = {
  screen: 'home',
  modal: null,
  lastModal: null,
  tab: roomParam ? 'join' : 'create',
  nameValue: localStorage.getItem('flip7.name') || '',
  codeValue: roomParam,
  inviteBase: null,
  busy: false,
  connected: true,
  sound: localStorage.getItem('flip7.sound') !== '0',
  lastScreen: null,
  hasBooted: false,
};

function loadSession() {
  try {
    const raw = sessionStorage.getItem('flip7.session');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.code || !parsed.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveSession() {
  if (!me) return;
  try {
    sessionStorage.setItem('flip7.session', JSON.stringify(me));
  } catch {
    /* private mode */
  }
}

function clearSession() {
  try {
    sessionStorage.removeItem('flip7.session');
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

function canStay() {
  if (!canHit()) return false;
  const p = playerById(me.playerId);
  return !!p && p.status === 'active' && p.cards.some((c) => c.kind === 'number');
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
  return playerById(id)?.name || 'Player';
}

function makeCard(kind, value) {
  return { kind, value };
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
    toast(successMessage || 'Copied!', 'success');
  } catch {
    toast('Could not copy — select it manually.', 'error');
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
        finish({ ok: false, error: 'The server did not respond. Try again.' });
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
        finish({ ok: false, error: 'Still reconnecting — try again in a moment.' });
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
  if (!res.ok && res.error) toast(res.error, 'error');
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
    if (payload?.message) toast(payload.message, payload.type || 'error');
  });

  socket.on('reaction', (payload) => {
    showReaction(payload);
  });

  socket.on('session:replaced', () => {
    clearSession();
    me = null;
    state = null;
    lastEventSeen = 0;
    ui.screen = 'home';
    ui.modal = null;
    ui.tab = 'join';
    ui.codeValue = roomParam;
    toast('This room was opened in another tab.', 'error');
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
  const res = await emitAck('room:join', { code: me.code, token: me.token });
  rejoinInFlight = false;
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
    clearSession();
    me = null;
    state = null;
    lastEventSeen = 0;
    ui.screen = 'home';
    ui.tab = roomParam ? 'join' : 'create';
    ui.codeValue = roomParam;
    if (res.error && !/not found/i.test(res.error)) toast(res.error, 'error');
    render();
  }
}

function handleState(next) {
  if (!next) return;
  const prev = state;
  const prevPhase = prev?.phase;
  // Capture the current table before replacing it so a new deal can sweep the
  // previous round's cards into the discard pile.
  const clearingRound = !!(
    prev &&
    prev.phase !== 'lobby' &&
    next.phase !== 'lobby' &&
    prev.round !== next.round
  );
  const discardCards = clearingRound ? captureDiscardCards() : [];
  state = next;

  if (next.phase === 'lobby') {
    ui.screen = 'lobby';
  } else {
    ui.screen = 'game';
  }

  // A new deal (or a return to the lobby) invalidates any draw animations that
  // are still queued from the previous round — replaying them would show cards
  // that no longer exist on the table.
  if (prev && (prev.round !== next.round || (prev.phase !== 'lobby' && next.phase === 'lobby'))) {
    clearEventFx();
  }

  if (discardCards.length && !prefersReducedMotion()) {
    tableClearFx = true;
    // Hold the freshly dealt cards back until the old table has been swept away.
    for (const p of next.players || []) {
      for (const c of p.cards || []) if (c.id) hiddenFxCardIds.add(c.id);
    }
    enqueueEventFx([{ type: 'clearTable', cards: discardCards }]);
  }

  const batch =
    Array.isArray(next.events) && next.events.length
      ? next.events
      : next.lastEvent
        ? [next.lastEvent]
        : [];
  const maxSeq = batch.reduce((m, e) => Math.max(m, e?.seq || 0), 0);
  if (maxSeq > lastEventSeen) {
    const fresh = batch.filter((e) => e && e.seq > lastEventSeen && e.type !== 'turn' && !e.setup);
    const isFirstState = lastEventSeen === 0;
    lastEventSeen = maxSeq;
    if (!isFirstState && fresh.length) enqueueEventFx(fresh);
  } else if (maxSeq && maxSeq < lastEventSeen) {
    lastEventSeen = maxSeq;
  }

  if (next.phase === 'gameEnd' && prevPhase !== 'gameEnd') {
    const key = `${next.code}:${next.round}:${(next.winners || []).join(',')}`;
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

async function submitEntry() {
  const nameEl = document.getElementById('name-input');
  const codeEl = document.getElementById('code-input');
  const name = (nameEl?.value || ui.nameValue || '').trim();
  const code = (codeEl?.value || ui.codeValue || '').trim().toUpperCase();
  if (!name) {
    toast('Enter your name first.', 'error');
    nameEl?.focus();
    return;
  }
  if (name.length > 16) {
    toast('Names are 16 characters max.', 'error');
    return;
  }
  ui.nameValue = name;
  try {
    localStorage.setItem('flip7.name', name);
  } catch {
    /* ignore */
  }

  if (ui.tab === 'join' && !/^[A-Z0-9]{4}$/.test(code)) {
    toast('Enter the 4-character room code.', 'error');
    codeEl?.focus();
    return;
  }

  if (ui.busy) return;
  ui.busy = true;
  render();
  const res =
    ui.tab === 'create'
      ? await emitAck('room:create', { name })
      : await emitAck('room:join', { code, name });
  ui.busy = false;

  if (!res.ok) {
    toast(res.error || 'Could not join.', 'error');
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

function applyFxHides() {
  if (!hiddenFxCardIds.size) return;
  for (const el of document.querySelectorAll('[data-card-id]')) {
    if (hiddenFxCardIds.has(el.dataset.cardId)) el.style.visibility = 'hidden';
  }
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
  } else {
    appEl.innerHTML = gameHtml();
  }
  if (ui.modal) appEl.insertAdjacentHTML('beforeend', modalHtml());
  applyFxHides();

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
    <section class="hero">
      <div class="hero-topline">
        <span class="dot-live"></span>
        <span class="hero-kicker">Same Wi-Fi · No downloads</span>
      </div>
      <h1 class="hero-title">FLIP<span class="seven">7</span></h1>
      <p class="hero-tagline">Push your luck. <b>Flip seven.</b><br/>Don't flip the same number twice.</p>
      <div class="hero-chips">
        <span class="hero-chip"><span>👥</span> 2–18 players</span>
        <span class="hero-chip"><span>🎴</span> 94 cards</span>
        <span class="hero-chip"><span>⏱️</span> 20 minutes</span>
        <span class="hero-chip"><span>🏆</span> First to 200</span>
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
            <h2 class="entry-title">Game night starts here</h2>
            <p class="entry-sub">Create a room or join your friends.</p>
          </div>
          <button class="btn btn-icon btn-ghost" data-action="open-rules" aria-label="How to play" title="How to play">${icon('help')}</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Create or join">
          <button role="tab" aria-selected="${!join}" class="tab ${!join ? 'active' : ''}" data-action="tab" data-tab="create">Create room</button>
          <button role="tab" aria-selected="${join}" class="tab ${join ? 'active' : ''}" data-action="tab" data-tab="join">Join room</button>
        </div>

        <form id="entry-form" autocomplete="off">
          <div class="field">
            <label for="name-input">Your name</label>
            <input class="input" id="name-input" name="name" maxlength="16" value="${esc(ui.nameValue)}" placeholder="e.g. Maya" autocomplete="nickname" />
          </div>
          ${
            join
              ? `<div class="field">
                  <label for="code-input">Room code</label>
                  <input class="input code" id="code-input" name="code" maxlength="4" value="${esc(ui.codeValue)}" placeholder="ABCD" autocapitalize="characters" spellcheck="false" autocomplete="off" />
                </div>`
              : ''
          }
          <button class="btn btn-primary btn-lg btn-block" type="submit" ${ui.busy ? 'disabled' : ''}>
            ${join ? `${icon('arrow')} Join the room` : `${icon('play')} Create a room`}
          </button>
        </form>

        <div class="entry-foot">
          <span>${join ? 'No room yet?' : 'Have a code from a friend?'}</span>
          <button class="link-btn" data-action="tab" data-tab="${join ? 'create' : 'join'}">
            ${join ? 'Create one instead' : 'Join a room'}
          </button>
          <span aria-hidden="true">·</span>
          <button class="link-btn" data-action="open-rules">How to play</button>
        </div>

        <div class="entry-note">
          ${icon('wifi')}
          <span><strong>Everyone needs the same Wi-Fi.</strong> The host shares a link or room code, and everyone plays from their own phone or laptop.</span>
        </div>
      </div>
    </section>
  </div>`;
}

function lobbyHtml() {
  const isHost = state.hostId === me?.playerId;
  const host = playerById(state.hostId);
  const connected = totalConnected();
  const bases = possibleBases();
  const selectedBase = inviteBase();
  const seats = state.players
    .map((p) => {
      const isBot = !!p.isBot;
      const hostTag = p.id === state.hostId ? `<span class="seat-host" title="Host">👑</span>` : '';
      return `<div class="seat ${isBot ? 'is-bot' : ''}" title="${esc(p.name)}${isBot ? ' (bot)' : p.connected ? '' : ' (away)'}">
        <span class="avatar" style="background:${avatarColor(p.id)}">${esc(initials(p.name))}</span>
        <span class="seat-name">${esc(p.name)}</span>
        ${hostTag}
        ${isBot ? '<span class="bot-tag">BOT</span>' : ''}
        ${!isBot && !p.connected ? `<span class="seat-away">away</span>` : ''}
        ${
          isBot && isHost
            ? `<button class="seat-remove" data-action="remove-bot" data-player-id="${esc(p.id)}" aria-label="Remove ${esc(p.name)}" title="Remove bot">×</button>`
            : ''
        }
      </div>`;
    })
    .join('');
  const emptySeats = Math.max(0, Math.min(3, 4 - state.players.length));
  const empties = Array.from({ length: emptySeats }, () => '<span class="seat-empty">Waiting…</span>').join('');

  return `
  <div class="lobby">
    <div class="lobby-top">
      <div class="gamebar-logo">FLIP<span>7</span></div>
      <span class="pill dark">Room ${esc(state.code)}</span>
      <div class="gamebar-spacer"></div>
      <button class="btn btn-sm" data-action="open-rules">${icon('help', 'icon icon-sm')} <span>Rules</span></button>
      <button class="btn btn-icon btn-sm" data-action="leave" aria-label="Leave room" title="Leave room">${icon('exit', 'icon icon-sm')}</button>
    </div>

    <div class="lobby-hero">
      <section class="lobby-main">
        <div class="lobby-kicker"><span class="dot-live"></span> Lobby · ${state.players.length} in the room</div>
        <h1 class="lobby-title">Room's open.</h1>
        <p class="lobby-sub">Send the code to your friends, or add bots — the game starts when the host is ready.</p>

        <div class="code-panel">
          <div>
            <div class="code-label">Room code</div>
            <div class="code-letters">${Array.from(state.code)
              .map((ch) => `<span class="code-letter">${esc(ch)}</span>`)
              .join('')}</div>
          </div>
          <div class="code-actions">
            <button class="btn btn-sm" data-action="copy-code">${icon('copy', 'icon icon-sm')} Copy code</button>
            <button class="btn btn-sm btn-primary" data-action="copy-link">${icon('arrow', 'icon icon-sm')} Copy invite</button>
          </div>
          <div class="code-hint">Friends can also open the invite link or scan the QR code.</div>
        </div>

        <div class="lobby-section">
          <div class="section-head">
            <h4>Players</h4>
            <span class="count">${state.players.length}</span>
            ${
              isHost
                ? `<button class="btn btn-sm add-bot-btn" data-action="add-bot" ${state.players.length >= (state.maxPlayers || 18) ? 'disabled' : ''}>+ Add bot</button>`
                : ''
            }
          </div>
          <div class="player-list">${seats}${empties}</div>
        </div>

        <div class="settings-row">
          <span class="settings-label">Play to</span>
          <div class="segmented" role="group" aria-label="Target score">
            ${TARGET_OPTIONS.map(
              (t) =>
                `<button data-action="set-target" data-target="${t}" class="${state.targetScore === t ? 'active' : ''}" ${isHost ? '' : 'disabled'} aria-pressed="${state.targetScore === t}">${t}</button>`,
            ).join('')}
          </div>
          <span class="muted" style="font-size:11px;font-weight:700">points</span>
        </div>

        <div class="start-row">
          <button class="btn btn-primary btn-lg" data-action="start" ${!isHost || connected < 2 || ui.busy ? 'disabled' : ''}>
            ${icon('play')} ${isHost ? 'Start the game' : 'Waiting for host'}
          </button>
          <div class="start-hint">
            ${
              isHost
                ? connected < 2
                  ? '<b>At least 2 players</b> are needed to start.'
                  : `<b>${connected} players</b> ready. You're the host.`
                : `Only <b>${esc(host?.name || 'the host')}</b> can start the game.`
            }
          </div>
        </div>
      </section>

      <aside class="invite-panel">
        <div class="invite-head">
          <h3>Scan to join</h3>
          <span class="pill yellow">${state.players.length}/18</span>
        </div>
        <div class="qr-wrap">
          <img src="${qrSrc()}" alt="QR code to join room ${esc(state.code)}" width="172" height="172" />
        </div>
        <div class="invite-url"><span>${esc(inviteUrl())}</span></div>
        ${
          bases.length > 1
            ? `<label class="invite-alt">Network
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
          <button class="btn btn-yellow btn-sm" data-action="copy-link">${icon('copy', 'icon icon-sm')} Copy link</button>
          <button class="btn btn-sm btn-ghost" style="color:var(--paper);border-color:rgba(255,248,232,.3)" data-action="open-rules">${icon('help', 'icon icon-sm')} Rules</button>
        </div>
        <div class="invite-note">
          Everyone must be on the same Wi-Fi. If the link won't open, check that your firewall allows Node.js, or just share the room code.
        </div>
      </aside>
    </div>
  </div>`;
}

function gameHtml() {
  return `
  <div class="game">
    <header class="gamebar">
      <div class="gamebar-logo">FLIP<span>7</span></div>
      <div class="gamebar-center">
        <div class="room-chip">
          <span class="room-code-text">${esc(state.code)}</span>
          <button data-action="copy-code" aria-label="Copy room code" title="Copy room code">${icon('copy', 'icon icon-sm')}</button>
        </div>
        <span class="header-stat round-stat">Round <b>${state.round}</b></span>
        <span class="header-stat">Target <b>${state.targetScore}</b></span>
      </div>
      <div class="gamebar-spacer"></div>
      <div class="gamebar-actions">
        <button class="btn btn-icon btn-sm sound-btn" data-action="toggle-sound" aria-label="${ui.sound ? 'Mute sounds' : 'Enable sounds'}" aria-pressed="${ui.sound}" title="${ui.sound ? 'Mute sounds' : 'Enable sounds'}">
          ${icon(ui.sound ? 'volume' : 'mute', 'icon icon-sm')}
        </button>
        <button class="btn btn-icon btn-sm" data-action="open-rules" aria-label="How to play" title="How to play">${icon('help', 'icon icon-sm')}</button>
        <button class="btn btn-icon btn-sm" data-action="leave" aria-label="Leave game" title="Leave game">${icon('exit', 'icon icon-sm')}</button>
      </div>
    </header>

    ${!ui.connected ? `<div class="conn-banner"><span class="spin"></span> Connection lost — trying to reconnect…</div>` : ''}

    <section class="table-strip">
      ${pileHtml('deck')}
      ${turnPanelHtml()}
      ${pileHtml('discard')}
    </section>

    ${resultsSectionHtml()}

    <section class="players-grid">
      ${state.players.map(playerHtml).join('')}
    </section>

    ${tableFooterHtml()}
  </div>`;
}

function pileHtml(kind) {
  if (kind === 'deck') {
    return `
      <div class="pile">
        <span class="pile-label">Deck</span>
        <div class="deck-stack" aria-hidden="true">
          ${cardBackHtml()}
          ${cardBackHtml()}
          ${cardBackHtml()}
        </div>
        <div class="pile-count">${state.deckCount}</div>
        <div class="pile-sub">cards left</div>
      </div>`;
  }
  return `
    <div class="pile">
      <span class="pile-label">Discard</span>
      <div class="discard-stack">${state.discardCount ? `${state.discardCount}<br/>cards` : 'empty'}</div>
      <div class="pile-sub">out of play</div>
    </div>`;
}

function playerHtml(p) {
  // Hold back the bust until its animation has played.
  if (p.status === 'busted' && bustHold.has(p.id)) p = { ...p, status: 'active' };
  const pending = pendingHeld() ? null : state.pending;
  const eligible = !!pending && pending.eligible.includes(p.id);
  const canChoose = !!pending && pending.actorId === me?.playerId;
  const targetable = eligible && canChoose;
  const isMe = p.id === me?.playerId;
  const isTurn = state.phase === 'playing' && state.turnId === p.id;
  const st = statusFor(p);
  const nums = p.cards.filter((c) => c.kind === 'number');
  const others = p.cards.filter((c) => c.kind !== 'number');
  const resultsPhase = state.phase === 'roundEnd' || state.phase === 'gameEnd';
  const roundScore = p.roundScore || 0;
  const lineClass = p.status === 'busted' ? 'zero' : p.flip7 ? 'flip' : roundScore > 0 ? 'plus' : '';
  const roundText =
    p.status === 'busted'
      ? 'Bust · 0'
      : `${resultsPhase ? '+' : 'On the line: +'}${roundScore}`;
  const targetLabel = pending
    ? pending.type === 'sc-give'
      ? isMe
        ? 'Give to me'
        : 'Give to them'
      : (isMe ? ACTION_META[pending.action]?.me : ACTION_META[pending.action]?.them) ||
        `${ACTION_META[pending.action]?.label || 'Target'} ${isMe ? 'me' : 'them'}`
    : '';
  const classes = [
    'player',
    isTurn ? 'is-turn' : '',
    isMe ? 'is-me' : '',
    p.connected === false ? 'is-away' : '',
    `status-${p.status}`,
    targetable ? 'is-targetable' : eligible ? 'is-eligible' : '',
  ]
    .filter(Boolean)
    .join(' ');

  let hint = '';
  if (p.flip7) hint = 'FLIP 7! +15';
  else if (p.status === 'busted') hint = 'Out for the round';
  else if (p.status === 'frozen') hint = 'Banked by freeze';
  else if (p.status === 'stayed') hint = 'Banked';
  else if (!nums.length) hint = 'Must hit';
  else if (nums.length === 6) hint = 'One more!';
  else hint = `${7 - nums.length} to FLIP 7`;

  return `
  <article class="${classes}" data-player-id="${esc(p.id)}" ${targetable ? `data-action="choose-target" data-target-label="${esc(targetLabel)}" role="button" tabindex="0"` : ''}>
    ${isTurn ? '<span class="turn-flag">TURN</span>' : ''}
    <div class="p-head">
      <span class="avatar" style="background:${avatarColor(p.id)}">${esc(initials(p.name))}</span>
      <div class="p-name">
        <span class="name-text">${esc(p.name)}</span>
        ${isMe ? '<span class="you-tag">YOU</span>' : ''}
        ${p.isBot ? '<span class="bot-tag">BOT</span>' : ''}
        ${p.isHost ? `<span class="crown" title="Host">👑</span>` : ''}
      </div>
      <div class="p-head-right">
        ${p.connected === false ? '<span class="away-tag">Away</span>' : ''}
        <span class="status-pill ${st.cls}">${st.label}</span>
      </div>
    </div>

    <div class="p-body">
      <div class="score-box">
        <div class="total-score">${p.totalScore}<small>Total</small></div>
        <span class="round-chip ${lineClass}">${roundText}</span>
      </div>
      <div class="cards-zone">
        <div class="mods-row">${others.map(extraCardHtml).join('')}</div>
        <div class="num-row">
          ${
            nums.length
              ? nums.map((c) => cardHtml(c)).join('')
              : `<span class="empty-line">${
                  p.status === 'busted'
                    ? 'No live cards'
                    : state.phase === 'setup' && !p.cards.length
                      ? 'Waiting for first card'
                      : 'No numbers yet'
                }</span>`
          }
        </div>
      </div>
    </div>

    ${p.status === 'busted' ? '<span class="bust-stamp">BUST</span>' : ''}
    ${p.flip7 ? '<span class="flip7-stamp">FLIP 7 · +15</span>' : ''}

    <div class="p-foot">
      <div class="dots" title="${nums.length} of 7 number cards">
        ${Array.from({ length: 7 }, (_, i) => `<span class="dot ${i < nums.length ? 'on' : ''} ${p.flip7 ? 'gold' : ''}"></span>`).join('')}
        <span class="dots-label">${nums.length}/7</span>
      </div>
      <span class="muted" style="font-size:10px;font-weight:900">${hint}</span>
    </div>
  </article>`;
}

function statusFor(p) {
  if (p.flip7) return { cls: 'flip7', label: 'Flip 7!' };
  if ((state.phase === 'roundEnd' || state.phase === 'gameEnd') && p.status === 'active') {
    return { cls: 'stayed', label: 'Scored' };
  }
  return { cls: p.status, label: STATUS_LABEL[p.status] || p.status };
}

function turnPanelHtml() {
  if (tableClearFx && fxActive()) {
    return `
    <div class="turn-panel">
      <div class="turn-main">
        <div class="turn-kicker"><span class="dot-live"></span> New round</div>
        <h2 class="turn-title">Clearing the table…</h2>
        <p class="turn-sub">Last round's cards are heading to the discard pile.</p>
      </div>
      <div class="turn-actions waiting"><span class="waiting-pill"><span class="spin"></span> Shuffling…</span></div>
    </div>`;
  }
  if (pendingHeld()) {
    const held = state.pending;
    return `
    <div class="turn-panel pending">
      <div class="pending-card">${cardHtml(held.card)}</div>
      <div class="turn-main">
        <div class="turn-kicker"><span class="dot-live"></span> Flipping</div>
        <h2 class="turn-title">Drawing…</h2>
      </div>
    </div>`;
  }
  if (resultsHeld()) {
    return `
    <div class="turn-panel">
      <div class="turn-main">
        <div class="turn-kicker"><span class="dot-live"></span> Flipping</div>
        <h2 class="turn-title">Drawing…</h2>
      </div>
      <div class="turn-actions waiting"><span class="waiting-pill"><span class="spin"></span> Drawing…</span></div>
    </div>`;
  }
  if (fxActive()) {
    // Keep the next turn (or a special-card prompt) off screen until every
    // queued draw has landed. This is what makes Flip Three read as three
    // separate draws instead of one instant update.
    return `
    <div class="turn-panel">
      <div class="turn-main">
        <div class="turn-kicker"><span class="dot-live"></span> Flipping</div>
        <h2 class="turn-title">Drawing…</h2>
        <p class="turn-sub">Cards are landing — play resumes when the table settles.</p>
      </div>
      <div class="turn-actions waiting"><span class="waiting-pill"><span class="spin"></span> Drawing…</span></div>
    </div>`;
  }
  const pending = state.pending;
  if (pending) {
    const actor = playerById(pending.actorId);
    const mine = pending.actorId === me?.playerId;
    const actorBot = !!actor?.isBot;
    const meta = ACTION_META[pending.action] || ACTION_META.freeze;
    const isGive = pending.type === 'sc-give';
    const title = mine ? 'Pick a player' : `${actor?.name || 'Player'} is choosing`;
    const pickHint = isGive
      ? 'Tap a highlighted player to hand over the extra Second Chance.'
      : meta.pick || `Tap a highlighted player to ${meta.verb} them.`;
    const sub = mine
      ? pickHint
      : actorBot
        ? 'The bot is picking a target…'
        : isGive
          ? `Who gets the extra Second Chance?`
          : `Who gets the ${meta.label}?`;
    const autoForActor = state.autoActionFor && state.autoActionFor === pending.actorId;
    return `
    <div class="turn-panel pending">
      <div class="pending-card">${cardHtml(pending.card)}</div>
      <div class="turn-main">
        <div class="pending-badge">${meta.icon} Action card</div>
        <h2 class="turn-title">${esc(title)}</h2>
        <p class="turn-sub">${esc(sub)}</p>
        ${mine ? '<span class="target-hint">↓ Tap a player below</span>' : ''}
        ${
          autoForActor
            ? `<span class="auto-note" data-auto-at="${state.autoActionAt}">Auto-play in ${autoSeconds()}s</span>`
            : ''
        }
      </div>
    </div>`;
  }

  if (state.phase === 'setup') {
    return `
    <div class="turn-panel">
      <div class="turn-main">
        <div class="turn-kicker"><span class="dot-live"></span> Setting the table</div>
        <h2 class="turn-title">Dealing the first cards…</h2>
        <p class="turn-sub">Action cards are resolved as they appear. The first turn starts right after.</p>
      </div>
      <div class="turn-actions waiting"><span class="waiting-pill"><span class="spin"></span> Dealing…</span></div>
    </div>`;
  }

  if (state.phase === 'roundEnd' || state.phase === 'gameEnd') {
    const winner = state.phase === 'gameEnd' ? playerById(state.winners?.[0]) : null;
    return `
    <div class="turn-panel results-summary">
      <div class="turn-main">
        <div class="turn-kicker"><span class="dot-live"></span> ${state.phase === 'gameEnd' ? 'Game over' : 'Round complete'}</div>
        <h2 class="turn-title">${winner ? `${esc(winner.name)} wins!` : state.tieBreak ? 'Tied at the top!' : 'Round counted.'}</h2>
        <p class="turn-sub">${
          state.tieBreak
            ? 'The top score is tied at the target — play another round to break it.'
            : state.phase === 'gameEnd'
              ? `${esc(winner?.name || 'The winner')} takes the game with ${winner?.totalScore} points.`
              : 'Scores are counted below. Banked lines stay on the table until the next deal.'
        }</p>
      </div>
      <div class="turn-actions waiting">
        <span class="waiting-pill"><span class="dot-live"></span> ${
          state.phase === 'gameEnd' ? 'Game over' : 'Round over'
        }</span>
      </div>
    </div>`;
  }

  const cur = playerById(state.turnId);
  const mine = state.turnId === me?.playerId;
  const botTurn = !!cur?.isBot;
  const nums = cur ? cur.cards.filter((c) => c.kind === 'number').length : 0;
  const pts = cur?.roundScore || 0;
  const autoMine = state.autoActionFor && state.autoActionFor === state.turnId;

  let title = 'Waiting…';
  let sub = 'The table is getting ready.';
  if (cur) {
    title = mine ? 'Your turn' : `${cur.name}'s turn`;
    if (mine) {
      if (!cur.cards.length) sub = 'Flip your first card — play then passes to the next player.';
      else if (nums === 6)
        sub = `One more unique number and you FLIP 7. Or stay and bank <b>${pts} pts</b>.`;
      else sub = `Flip one card and pass, or stay to bank <b>${pts} pts</b>.`;
    } else {
      sub = `${esc(cur.name)} has <b>${pts} pts</b> on the line. ${
        nums === 6 ? 'One card from a FLIP 7!' : 'One flip, then play passes.'
      }`;
    }
  }

  return `
  <div class="turn-panel">
    <div class="turn-main">
      <div class="turn-kicker"><span class="dot-live"></span> ${mine ? 'Your move' : botTurn ? 'Bot turn' : 'In play'}</div>
      <h2 class="turn-title">${mine ? `Your turn${cur ? `<span class="accent"> · ${pts} pts</span>` : ''}` : esc(title)}</h2>
      <p class="turn-sub">${sub}</p>
      ${autoMine ? `<span class="auto-note" data-auto-at="${state.autoActionAt}">Auto-play in ${autoSeconds()}s</span>` : ''}
    </div>
    ${
      mine
        ? `<div class="turn-actions">
            <button class="action-btn hit" data-action="hit" ${canHit() ? '' : 'disabled'}>HIT<small>H · draw</small></button>
            <button class="action-btn stay" data-action="stay" ${canStay() ? '' : 'disabled'}>STAY<small>B · bank</small></button>
          </div>`
        : `<div class="turn-actions waiting"><span class="waiting-pill"><span class="spin"></span> ${
            botTurn ? `${esc(cur.name)} is thinking…` : `Waiting for ${esc(cur?.name || 'the table')}`
          }</span></div>`
    }
  </div>`;
}

function tableFooterHtml() {
  const latest = state.log?.[0];
  return `
  <footer class="table-footer">
    <div class="reactions" aria-label="Reactions">
      <span class="reactions-label">React</span>
      ${REACTIONS.map(
        (emoji) =>
          `<button class="reaction-btn" data-action="reaction" data-emoji="${esc(emoji)}" aria-label="React ${esc(emoji)}" title="React ${esc(emoji)}">${emoji}</button>`,
      ).join('')}
    </div>
    <button class="log-ticker" data-action="open-log" title="Open table log">
      ${icon('log', 'icon icon-sm')}
      <span class="ticker-text">${
        latest
          ? `<b>${LOG_ICONS[latest.kind] || '•'}</b> ${esc(latest.text)}`
          : 'The table is quiet… for now.'
      }</span>
      <span class="ticker-more">Log</span>
    </button>
  </footer>`;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function cardHtml(card, extra = '', forceVisible = false) {
  if (!card) return '';
  const idAttr = card.id ? ` data-card-id="${esc(card.id)}"` : '';
  const hidden = !forceVisible && !!card.id && hiddenFxCardIds.has(card.id);
  const hideAttr = hidden ? ' style="visibility:hidden"' : '';
  const hideNumAttr = hidden ? ';visibility:hidden' : '';
  if (card.kind === 'number') {
    const [bg, ink] = NUM_COLORS[card.value] || ['#ffd336', '#1a1713'];
    const v = esc(card.value);
    return `<div class="card num ${extra}"${idAttr} style="--card-bg:${bg};--card-ink:${ink}${hideNumAttr}" aria-label="Number ${v}">
      <span class="corner tl">${v}</span><span class="big">${v}</span><span class="corner br">${v}</span>
    </div>`;
  }
  if (card.kind === 'modifier') {
    const label = card.value === 'x2' ? '×2' : `+${esc(card.value)}`;
    return `<div class="card mod ${extra}"${idAttr}${hideAttr} aria-label="Modifier ${label}">
      <span class="corner tl">${label}</span><span class="big">${label}</span><span class="mod-sub">${card.value === 'x2' ? 'DOUBLE' : 'BONUS'}</span>
    </div>`;
  }
  const meta = ACTION_META[card.value] || ACTION_META.freeze;
  return `<div class="card action ${meta.cls} ${extra}"${idAttr}${hideAttr} aria-label="${esc(meta.label)}">
    <span class="act-icon" aria-hidden="true">${meta.icon}</span>
    <span class="act-name">${card.value === 'flipThree' ? 'FLIP 3' : card.value === 'secondChance' ? '2ND CHANCE' : 'FREEZE'}</span>
    <span class="act-sub">ACTION</span>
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
    title = 'How to play';
    body = rulesBody();
    foot = `<button class="btn btn-primary" data-action="close-modal" data-autofocus>Got it</button>`;
    narrow = false;
  } else if (ui.modal === 'log') {
    title = 'Table log';
    body = logBody();
    foot = `<button class="btn btn-primary" data-action="close-modal">Close</button>`;
  } else if (ui.modal === 'leave') {
    title = 'Leave the table?';
    body = leaveBody();
    foot = `
      <button class="btn btn-primary" data-action="close-modal" data-autofocus>Stay</button>
      <button class="btn" style="--btn-bg:#f04a4a;--btn-ink:#fff" data-action="confirm-leave">${icon('exit', 'icon icon-sm')} Leave</button>`;
    narrow = true;
  }

  return `
  <div class="overlay" data-overlay>
    <section class="sheet ${narrow ? 'narrow' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header class="sheet-head">
        <h2 id="modal-title">${esc(title)}</h2>
        <button class="sheet-close" data-action="close-modal" aria-label="Close">${icon('close', 'icon icon-sm')}</button>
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
      <div><h4>Build a line of unique numbers</h4><p>On your turn, <b>hit</b> to flip one card into your line — then play passes to the next player. <b>Stay</b> instead to bank your line and sit out. Draw a number you already have and you <b>bust</b> — scoring nothing for the round.</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">2</span>
      <div><h4>Seven different numbers = FLIP 7</h4><p>Collect seven unique <b>number</b> cards and the round ends immediately. You score a <b>+15 bonus</b> on top of your line. Only number cards count toward the seven.</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">3</span>
      <div><h4>Modifiers boost your line</h4><p><b>+2 … +10</b> add to your number total. <b>×2</b> doubles your number cards — apply ×2 first, then add the other modifiers.</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">4</span>
      <div><h4>Action cards go to any active player</h4><p><b>Freeze</b> makes a player bank and sit out. <b>Flip Three</b> makes a player flip three cards in a row. You choose who gets it — including yourself.</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">5</span>
      <div><h4>Second Chance saves you once</h4><p>Keep it until you draw a duplicate, then discard both the duplicate and the Second Chance. You can only hold one; extras must go to another active player.</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">6</span>
      <div><h4>Score the round</h4><p>Add your numbers, apply ×2, add the plus modifiers, then add +15 if you flipped seven. Busted players score <b>0</b>. Frozen and stayed players keep their points.</p></div>
    </div>
    <div class="rule">
      <span class="rule-num">7</span>
      <div><h4>Race to the target</h4><p>Play rounds until at least one player reaches the target (default <b>200</b>). The highest total wins. Ties above the target continue with sudden-death rounds.</p></div>
    </div>
  </div>
  <div class="card-legend">
    <div class="legend-item"><b>94 cards</b>79 numbers (0–12, more copies of high values), 6 score modifiers, 9 action cards.</div>
    <div class="legend-item"><b>Number cards</b>0 ×1 · 1 ×1 · 2 ×2 · 3 ×3 … 12 ×12. The 0 counts as a number for Flip 7.</div>
    <div class="legend-item"><b>Action cards</b>Freeze ×3 · Flip Three ×3 · Second Chance ×3.</div>
  </div>
  <div class="scoring-note"><b>Quick scoring:</b> number sum → ×2 (if you have it) → plus modifiers → +15 for Flip 7. Second Chance and action cards never score.</div>`;
}

function logBody() {
  const entries = state?.log || [];
  if (!entries.length) return '<p class="muted">No events yet.</p>';
  return `<div class="log-list">${entries
    .map(
      (entry) =>
        `<div class="log-item kind-${esc(entry.kind)}"><span class="log-kind">${LOG_ICONS[entry.kind] || '•'}</span><span>${esc(entry.text)}</span></div>`,
    )
    .join('')}</div>`;
}

function leaveBody() {
  const inGame = state && state.phase !== 'lobby';
  if (!inGame) {
    return `<p style="font-size:14px;line-height:1.55;font-weight:700;margin:0">Leave this room? You can rejoin later with the room code if the game hasn't started.</p>`;
  }
  return `
    <p style="font-size:14px;line-height:1.55;font-weight:700;margin:0 0 10px">Leave the game in progress?</p>
    <p class="muted" style="font-size:12.5px;line-height:1.55;font-weight:700;margin:0">Your seat stays on the table and the server will auto-play your turns. You won't be able to reclaim it from this browser.</p>`;
}

function resultsSectionHtml() {
  if (!state || (state.phase !== 'roundEnd' && state.phase !== 'gameEnd')) return '';
  if (resultsHeld()) return '';
  const isGameEnd = state.phase === 'gameEnd';
  const winner = isGameEnd ? playerById(state.winners?.[0]) : null;
  const sorted = [...state.players].sort(
    (a, b) => b.totalScore - a.totalScore || b.roundScore - a.roundScore,
  );
  const leader = sorted[0] || null;
  const kicker = isGameEnd
    ? `Game over · target ${state.targetScore}`
    : `Round ${state.round} · target ${state.targetScore}`;
  const sub = isGameEnd
    ? `${esc(winner?.name || 'The champion')} wins with ${winner?.totalScore || 0} points.`
    : state.tieBreak
      ? `The leaders are tied at ${leader?.totalScore || 0}. Play another round to break the tie.`
      : state.lastEvent?.type === 'roundEnd' && state.lastEvent.reason === 'flip7'
        ? 'A FLIP 7 ended the round on the spot. Everyone keeps what they banked.'
        : 'All players are banked or busted. Here is the damage.';

  return `
  <section class="results-section" aria-label="${isGameEnd ? 'Final scores' : 'Round scores'}">
    <header class="results-head">
      <div class="results-head-main">
        <div class="results-kicker"><span class="dot-live"></span> ${esc(kicker)}</div>
        <h2 class="results-title">${isGameEnd ? 'Final scores' : 'Round scores'}</h2>
        <p class="results-sub">${sub}</p>
      </div>
      <div class="results-actions">${resultsActionsHtml()}</div>
    </header>
    ${
      state.tieBreak
        ? `<div class="scoring-note results-note"><b>Sudden death:</b> everyone keeps playing until one player has the highest score at or above ${state.targetScore}.</div>`
        : ''
    }
    <div class="results-table-wrap">${isGameEnd ? gameEndTableHtml() : roundEndTableHtml()}</div>
  </section>`;
}

function roundEndTableHtml() {
  const rows = (state.roundSummary || [])
    .map((r) => ({ ...r, player: playerById(r.playerId) }))
    .filter((r) => r.player)
    .sort((a, b) => b.roundScore - a.roundScore || b.totalScore - a.totalScore);
  const maxTotal = Math.max(...state.players.map((p) => p.totalScore), 0);

  return `
  <table class="score-table">
    <thead><tr><th>Player</th><th>This round</th><th>Total</th></tr></thead>
    <tbody>
      ${rows
        .map((r) => {
          const st = r.flip7 ? 'flip7' : r.status;
          const statusText = r.flip7
            ? 'FLIP 7'
            : r.status === 'active'
              ? 'Scored'
              : STATUS_LABEL[r.status] || r.status;
          const pct = Math.max(0, Math.min(100, (r.totalScore / state.targetScore) * 100));
          return `<tr class="${r.playerId === me?.playerId ? 'is-me' : ''} ${r.totalScore === maxTotal ? 'leader' : ''}">
            <td>
              <div class="t-name">
                <span class="avatar" style="background:${avatarColor(r.playerId)}">${esc(initials(r.player.name))}</span>
                <span>${esc(r.player.name)}</span>
                <span class="status-mini ${esc(st)}">${esc(statusText)}</span>
              </div>
            </td>
            <td><span class="t-round ${r.roundScore === 0 ? 'zero' : ''}">${r.roundScore > 0 ? '+' : ''}${r.roundScore}</span>${r.flip7 ? '<span class="bonus-tag">+15</span>' : ''}</td>
            <td>
              <span class="t-total">${r.totalScore}</span>
              <div class="progress" title="${r.totalScore} / ${state.targetScore}"><i style="width:${pct}%"></i></div>
            </td>
          </tr>`;
        })
        .join('')}
    </tbody>
  </table>`;
}

function gameEndTableHtml() {
  const sorted = [...state.players].sort((a, b) => b.totalScore - a.totalScore || b.roundScore - a.roundScore);
  const winner = sorted[0];
  return `
  <table class="score-table">
    <thead><tr><th>Player</th><th>Round</th><th>Total</th></tr></thead>
    <tbody>
      ${sorted
        .map((p) => {
          const pct = Math.max(0, Math.min(100, (p.totalScore / state.targetScore) * 100));
          return `<tr class="${p.id === me?.playerId ? 'is-me' : ''} ${p.id === winner?.id ? 'leader' : ''}">
            <td>
              <div class="t-name">
                <span class="avatar" style="background:${avatarColor(p.id)}">${esc(initials(p.name))}</span>
                <span>${esc(p.name)}</span>
                ${p.id === winner?.id ? '<span class="status-mini flip7">Winner</span>' : ''}
              </div>
            </td>
            <td><span class="t-round">+${p.roundScore}</span></td>
            <td><span class="t-total">${p.totalScore}</span><div class="progress"><i style="width:${pct}%"></i></div></td>
          </tr>`;
        })
        .join('')}
    </tbody>
  </table>`;
}

function resultsActionsHtml() {
  if (!state) return '';
  const isHost = state.hostId === me?.playerId;
  if (!isHost) {
    return `<span class="results-wait">${
      state.phase === 'gameEnd'
        ? 'Waiting for the host to start a rematch…'
        : 'Waiting for the host to start the next round…'
    }</span>`;
  }
  if (state.phase === 'gameEnd') {
    return `
      <button class="btn btn-primary" data-action="play-again" ${ui.busy ? 'disabled' : ''}>${icon('refresh', 'icon icon-sm')} Play again<small class="kbd-hint">Space</small></button>
      <button class="btn btn-sm" data-action="to-lobby" ${ui.busy ? 'disabled' : ''}>Lobby</button>`;
  }
  return `<button class="btn btn-primary" data-action="next-round" ${ui.busy ? 'disabled' : ''}>${state.tieBreak ? 'Sudden-death round' : 'Next round'} ${icon('arrow', 'icon icon-sm')}<small class="kbd-hint">Space</small></button>`;
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

let fxQueue = [];
let fxDraining = false;
// Players whose bust has been received but whose bust animation hasn't played
// yet. Their BUST styling is held back until the draw animation finishes.
const bustHold = new Set();
// Card IDs that are waiting for a draw/fly animation. Kept in a set so
// renders (which rebuild the DOM) can keep them hidden until revealed.
const hiddenFxCardIds = new Set();
// True while the previous round's cards are flying to the discard pile.
let tableClearFx = false;

function fxActive() {
  return fxDraining || fxQueue.length > 0;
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

// While animations are still playing, the consequences of the draw (a target
// prompt, the round results) stay hidden so the table reads in order.
function pendingHeld() {
  return !!state?.pending && fxActive();
}

function resultsHeld() {
  return !!state && (state.phase === 'roundEnd' || state.phase === 'gameEnd') && fxActive();
}

function revealAllHiddenFxCards() {
  if (!hiddenFxCardIds.size) return;
  for (const id of hiddenFxCardIds) {
    for (const el of document.querySelectorAll(`[data-card-id="${CSS.escape(id)}"]`)) {
      el.style.visibility = '';
    }
  }
  hiddenFxCardIds.clear();
}

function onFxIdle() {
  // Safety net: no animations pending, so no card should remain hidden.
  if (hiddenFxCardIds.size) {
    revealAllHiddenFxCards();
  }
  bustHold.clear();
  tableClearFx = false;
  // The held "Drawing…" panel (and any pending prompt) must be replaced with
  // the settled table now that the queue is empty.
  if (ui.screen === 'game' && state) render();
}

function fxCardTarget(ev) {
  if (!ev || !ev.card) return null;
  if (ev.type === 'draw' || ev.type === 'freeze') return drawTargetNode(ev.playerId, ev.card);
  if (ev.type === 'secondChanceGive') {
    return drawTargetNode(ev.playerId, ev.card || makeCard('action', 'secondChance'));
  }
  return null;
}

function fxCardId(ev) {
  if (!ev) return null;
  if (ev.type === 'draw' || ev.type === 'freeze') return ev.card?.id || null;
  if (ev.type === 'secondChanceGive') return (ev.card || null)?.id || null;
  return null;
}

function hidePendingFxCards(events) {
  if (prefersReducedMotion()) return;
  // This runs before the state has rendered, so only remember card IDs here.
  // Looking up a destination now would find the player's previous card and hide it.
  for (const ev of events) {
    const id = fxCardId(ev);
    if (id) hiddenFxCardIds.add(id);
  }
}

function enqueueEventFx(events) {
  fxQueue.push(...events);
  for (const ev of events) if (ev.type === 'bust' && ev.playerId) bustHold.add(ev.playerId);
  if (fxQueue.length > 24) {
    const dropped = fxQueue.splice(0, fxQueue.length - 24);
    for (const ev of dropped) {
      const id = fxCardId(ev);
      if (id) {
        hiddenFxCardIds.delete(id);
        for (const el of document.querySelectorAll(`[data-card-id="${CSS.escape(id)}"]`)) {
          el.style.visibility = '';
        }
      }
    }
  }
  // Cards are already rendered at their destinations. Hide any that will be
  // animated so they don't flash in place before (or while) earlier animations play.
  hidePendingFxCards(events);
  // Start after the next paint so the freshly rendered cards are laid out and
  // the flight can aim at their real positions.
  requestAnimationFrame(() => drainEventFx());
}

function clearEventFx() {
  fxQueue = [];
  bustHold.clear();
  hiddenFxCardIds.clear();
  tableClearFx = false;
  // Drop any in-flight clones from the previous round so they can't drift over
  // the new deal.
  document.querySelectorAll('#fx-layer .fly-card').forEach((el) => el.remove());
}

function drainEventFx() {
  if (fxDraining) return;
  const ev = fxQueue.shift();
  if (!ev) {
    onFxIdle();
    return;
  }
  fxDraining = true;
  // Safety net: keep the target hidden until this event's animation reveals it.
  const pendingId = fxCardId(ev);
  if (pendingId) hiddenFxCardIds.add(pendingId);
  const pendingTarget = fxCardTarget(ev);
  if (pendingTarget?.classList?.contains('card')) pendingTarget.style.visibility = 'hidden';
  let hold = 0;
  try {
    hold = showEventFx(ev);
  } catch (err) {
    console.error(err);
  }
  setTimeout(() => {
    if (pendingId) {
      hiddenFxCardIds.delete(pendingId);
      for (const el of document.querySelectorAll(`[data-card-id="${CSS.escape(pendingId)}"]`)) {
        el.style.visibility = '';
      }
    }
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

function cardNodeById(root, cardId) {
  if (!root || !cardId) return null;
  return (
    [...root.querySelectorAll('[data-card-id]')].find(
      (el) => el.dataset.cardId === cardId,
    ) || null
  );
}

function drawTargetNode(playerId, card) {
  const node = playerNode(playerId);
  const id = card?.id;
  if (id) {
    const own = cardNodeById(node, id);
    if (own) return own;
    const pending = cardNodeById(document.querySelector('.pending-card'), id);
    if (pending) return pending;
    const anywhere = cardNodeById(document.querySelector('.players-grid'), id);
    if (anywhere) return anywhere;
    // The card is not on the table (for example, a duplicate discarded by
    // Second Chance). Aim at the player's zone instead of guessing a card and
    // hiding one that is already on the table.
    return node?.querySelector('.cards-zone') || null;
  }
  if (!node) return null;
  if (card?.kind === 'number') {
    return node.querySelector('.num-row .card:last-child') || node.querySelector('.cards-zone');
  }
  if (card?.kind === 'modifier') {
    return node.querySelector('.mods-row .card:last-child') || node.querySelector('.cards-zone');
  }
  return node.querySelector('.cards-zone');
}

function flyCard(card, target, delay = 0, faceDown = false) {
  const hideTarget = target?.classList?.contains('card') ? target : null;
  const reveal = () => {
    const id = hideTarget?.dataset?.cardId || card?.id || null;
    if (id) {
      hiddenFxCardIds.delete(id);
      for (const el of document.querySelectorAll(`[data-card-id="${CSS.escape(id)}"]`)) {
        el.style.visibility = '';
      }
    }
    if (hideTarget) hideTarget.style.visibility = '';
  };

  if (!target || prefersReducedMotion()) {
    reveal();
    return;
  }
  const src =
    document.querySelector('.deck-stack .card:last-child') || document.querySelector('.deck-stack');
  if (!src) {
    reveal();
    return;
  }
  const from = src.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width) {
    reveal();
    return;
  }
  const wrap = document.createElement('div');
  wrap.className = 'fly-card';
  wrap.style.left = `${from.left}px`;
  wrap.style.top = `${from.top}px`;
  wrap.style.width = `${from.width}px`;
  wrap.style.height = `${from.height}px`;
  // The flying copy must stay visible even while the destination card is hidden
  // waiting for this animation to land.
  wrap.innerHTML = faceDown ? cardBackHtml() : cardHtml(card, '', true);
  fxLayer.appendChild(wrap);
  // The real card is already rendered at its destination. Keep it hidden while
  // the flying copy travels so only one card is ever visible, then reveal it.
  if (hideTarget) hideTarget.style.visibility = 'hidden';
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale =
    to.width > 120 ? 0.72 : Math.min(1.05, Math.max(0.45, to.width / from.width));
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
    { duration: dur, delay, easing: 'cubic-bezier(.22,.8,.32,1)', fill: 'both' },
  );
  setTimeout(() => {
    wrap.remove();
    reveal();
  }, delay + dur);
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

function landPulse(node) {
  if (!node?.classList?.contains('card')) return;
  node.classList.add('landed');
  setTimeout(() => node.classList.remove('landed'), 650);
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

function showEventFx(ev) {
  if (!ev) return 0;
  if (ev.type === 'clearTable') {
    const to = discardTargetRect();
    if (!to) return 0;
    ev.cards.forEach((item, i) => flyCardToDiscard(item, to, i));
    playSound('clear');
    return 760;
  }
  const name = playerName(ev.playerId) || 'Player';
  const node = playerNode(ev.playerId);
  if (ev.type === 'draw') {
    const target = drawTargetNode(ev.playerId, ev.card);
    flyCard(ev.card, target, 0);
    if (target) setTimeout(() => landPulse(target), 490);
    playSound('draw');
    return 620;
  }
  if (ev.type === 'bust') {
    // The draw animation before this has finished; now reveal the bust.
    bustHold.delete(ev.playerId);
    render();
    const node = playerNode(ev.playerId);
    node?.classList.add('fx-bust');
    const dup = node?.querySelector('.num-row .card:last-child');
    dup?.classList.add('busting');
    burstAt(node);
    playSound('bust');
    shake();
    setTimeout(() => {
      node?.classList.remove('fx-bust');
      dup?.classList.remove('busting');
    }, 950);
    return 980;
  }
  if (ev.type === 'freeze') {
    if (node) {
      node.classList.add('fx-freeze');
      frostOverlay(node);
      setTimeout(() => node.classList.remove('fx-freeze'), 1100);
    }
    glyphFloat(node, '❄', 7);
    flyCard(ev.card, drawTargetNode(ev.playerId, ev.card));
    ringPulse(node, 'ice');
    playSound('freeze');
    return 1000;
  }
  if (ev.type === 'flipThree') {
    if (node) {
      node.classList.add('fx-flipthree');
      setTimeout(() => node.classList.remove('fx-flipthree'), 1050);
    }
    glyphFloat(node, '🔄', 3);
    playSound('flipThree');
    return 700;
  }
  if (ev.type === 'secondChance') {
    if (ev.drawn) return 0; // the draw event already shows the card
    node?.classList.add('fx-save');
    ringPulse(node, 'gold');
    setTimeout(() => ringPulse(node, 'green'), 160);
    glyphFloat(node, '🍀', 5);
    playSound('secondChance');
    setTimeout(() => node?.classList.remove('fx-save'), 1050);
    return 950;
  }
  if (ev.type === 'secondChanceGive') {
    node?.classList.add('fx-save');
    ringPulse(node, 'green');
    glyphFloat(node, '🍀', 4);
    flyCard(ev.card || makeCard('action', 'secondChance'), drawTargetNode(ev.playerId, ev.card));
    playSound('secondChance');
    setTimeout(() => node?.classList.remove('fx-save'), 900);
    return 900;
  }
  if (ev.type === 'flip7') {
    playSound('flip7');
    celebrate(60);
    return 900;
  }
  if (ev.type === 'stay') {
    playSound('stay');
    return 0;
  }
  if (ev.type === 'roundEnd') {
    playSound('roundEnd');
    return 0;
  }
  return 0;
}


function showReaction(payload) {
  if (!payload?.emoji) return;
  const el = document.createElement('div');
  el.className = 'reaction-float';
  el.style.left = `${12 + Math.random() * 76}vw`;
  el.style.bottom = `${12 + Math.random() * 18}vh`;
  el.innerHTML = `<span class="emoji">${esc(payload.emoji)}</span><span class="who">${esc(payload.name || '')}</span>`;
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 2900);
  playSound('reaction');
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
  } else if (name === 'reaction') {
    tone(620 + Math.random() * 300, 0, 0.07, 'sine', 0.03);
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

async function confirmLeave() {
  ui.busy = true;
  const res = await emitAck('room:leave', {});
  ui.busy = false;
  clearSession();
  me = null;
  state = null;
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
  if (!res.ok && res.error && !/not in a room/i.test(res.error)) toast(res.error, 'error');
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
  if (action === 'open-log') {
    playSound('click');
    ui.modal = 'log';
    render();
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
    copyText(state?.code || me?.code || '', 'Room code copied!');
    return;
  }
  if (action === 'copy-link') {
    playSound('click');
    copyText(inviteUrl(), 'Invite link copied!');
    return;
  }
  if (action === 'set-target') {
    if (ui.busy) return;
    playSound('click');
    doAction('lobby:target', { target: Number(el.dataset.target) });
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
    if (!canStay()) return;
    playSound('click');
    doAction('game:stay', {});
    return;
  }
  if (action === 'choose-target') {
    if (!state?.pending || pendingHeld() || state.pending.actorId !== me?.playerId) return;
    const targetId = el.dataset.playerId;
    if (!targetId) return;
    playSound('click');
    const event = state.pending.type === 'sc-give' ? 'game:choose-second-chance' : 'game:choose-target';
    doAction(event, { targetId });
    return;
  }
  if (action === 'reaction') {
    const emoji = el.dataset.emoji;
    if (!emoji) return;
    playSound('click');
    socket.emit('reaction', { emoji }, () => {});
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
    if (state?.hostId === me?.playerId && !fxActive() && !ui.busy) {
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
  if (e.target.matches?.('button')) return;
  if (e.key === 'h' || e.key === 'H') {
    if (canHit()) {
      playSound('click');
      doAction('game:hit', {});
    }
  } else if (e.key === 'b' || e.key === 'B' || e.key === 's' || e.key === 'S') {
    if (canStay()) {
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

setInterval(() => {
  document.querySelectorAll('[data-auto-at]').forEach((el) => {
    const at = Number(el.dataset.autoAt);
    if (!Number.isFinite(at)) return;
    const sec = Math.max(0, Math.ceil((at - Date.now()) / 1000));
    el.textContent = `Auto-play in ${sec}s`;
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

const session = loadSession();
if (session) me = session;
ui.screen = 'booting';
ui.tab = roomParam ? 'join' : 'create';
ui.codeValue = roomParam;

render();
fetchInfo();
setupSocket();


