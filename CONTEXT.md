# FLIP 7 — Codebase Context

This document provides a comprehensive overview of the Flip 7 codebase for future reference.

---

## Architecture Overview

```
flip7/
├── server.js              # Express + Socket.IO server (~400 LOC)
├── game.js                # Game engine & rules (~340 LOC, exported module)
├── bots.js                # Bot AI policy (~50 LOC, imported by server)
├── public/
│   ├── index.html         # App shell with boot screen
│   ├── styles.css         # Full visual system + responsive layout
│   └── app.js             # Client-side state & rendering (~1700+ LOC)
├── test/
│   ├── engine.test.js     # Unit tests for deck, scoring, actions, Flip 7
│   └── bots.test.js       # Tests for bot stay/threshold logic
├── package.json           # ES modules + dependencies
├── README.md              # Public-facing documentation
├── TODO.md                 # Known issues to fix
└── CONTEXT.md             # This file
```

---

## Core Components

### 1. `game.js` — Authoritative Game Engine (~340 LOC)

**Deck Composition (94 cards):**
- Number cards: 79 total (0×1, 1×1, 2–12 each with matching count: 2×2, 3×3, ..., 12×12)
- Modifiers: 6 cards (+2, +4, +6, +8, +10, ×2)
- Action cards: 9 total (Freeze×3, Flip Three×3, Second Chance×3)

**Phases:** `lobby → setup → playing → roundEnd → gameEnd`

**Turn Model:** One flip per turn; play passes after each resolution.

**Scoring Formula:** `numberSum → ×2 multiplier → + modifiers → +15 Flip 7 bonus`

**Special Rules:**
- Duplicate number = bust (unless Second Chance active)
- 7 unique numbers = instant round end with +15 bonus
- Action cards target any active player
- Tie at target → sudden-death rounds

### 2. `server.js` — Socket.IO Room Manager (~400 LOC)

**Room Management:**
- Auto-generated 4-char codes (e.g., "ABCD"), max 18 players
- Lobby features: add/remove bots, set target score (100/150/200/300), QR code generation
- Host controls: start game, next round, play again, return to lobby

**Housekeeping Timers:**
- Disconnect auto-play: 20 seconds after connection lost
- Host transfer: 15 seconds if host disconnects
- Drop disconnected players: 90 seconds in lobby
- Cleanup empty rooms: 30 minutes of inactivity

**LAN Discovery:** Filters for usable Wi-Fi/Ethernet IPs, avoids virtual adapters (Tailscale, Hyper-V, etc.)

### 3. `bots.js` — Simple AI Policies (~50 LOC)

**Stay Thresholds by Number Count:**
```javascript
STAY_THRESHOLDS = [0, 58, 50, 44, 34, 26, 12];  // indices 0-6 (max 7 numbers)
```

**Target Selection:**
- `freeze`: biggest threat (highest score)
- `flipThree`: weakest line (lowest score - "curse" them)
- `secondChance`: trailing player (lowest score)
- Self-targeting if only one eligible

### 4. `public/app.js` — Client-Side Rendering (~1700+ LOC)

**State Sync:** Listens to `state` events from server; rebuilds entire DOM on updates.

**Actions Exposed:** `hit`, `stay`, `choose-target`, `choose-second-chance`, `next-round`

**Effects System:** Card fly animations, FX queue for smooth transitions across rounds.

**Responsive Design:** Mobile-first, touch-friendly controls with keyboard shortcuts:
- `H` to hit
- `B` or `S` to stay/bank
- `Space` for next round (host only)

---

## Game State Flow

### Phase Transitions

```
Lobby → Start Game → Setup (deal cards) → Playing (flip one per turn) 
  → RoundEnd (banked/busted/frozen flip 7) → GameEnd (target reached) 
  → Next Round (optional) → ...
```

### Event Emitted by Engine

- `turn` — New player's turn
- `draw` — Card revealed
- `bust` — Duplicate drawn
- `flip7` — 7 unique numbers collected
- `freeze` — Target frozen and banked
- `secondChance` — Duplicate canceled or extra given
- `stay` — Player banked and passed
- `roundEnd` — Round complete with summary
- `gameEnd` — Game over with winner

---

## Testing Strategy

### Unit Tests (`test/engine.test.js`)
- Deck composition (94 cards)
- Scoring rules with ×2, modifiers, Flip 7 bonus
- Bust mechanics and Second Chance cancellation
- Action card resolution (Freeze, Flip Three)
- Flip 7 instant round end
- Turn passing and one-flip-per-turn rule
- Fuzz testing: 120 randomized games, card conservation validation

### Bot Tests (`test/bots.test.js`)
- Stay threshold logic by number count
- Target selection for freeze (biggest threat)
- Target selection for flipThree (weakest line)
- Second Chance distribution (trailing player)

---

## Running the Game

```bash
# Install dependencies
npm install

# Start server (localhost:3000 + LAN IPs printed)
npm start

# Custom port
PORT=8080 npm start

# Development with auto-restart
npm run dev

# Run tests
npm test
```

---

## Known Issues (`TODO.md`)

1. Flip Three animation may not wait for deferred action cards to resolve visually
2. Occasional card draw animations don't play
3. Second Chance fly-to-position sometimes incorrect
4. Legacy React/table log code deleted (per TODO)

---

## External Resources

- **README.md** — Public-facing documentation with game rules and setup instructions
- **package.json** — Dependencies: express^5.1.0, socket.io^4.8.1, qrcode^1.5.4

---

## Quick Reference

| File | Purpose | Lines |
|------|---------|-------|
| `server.js` | Express/Socket.IO server, room management, bots, timers | ~400 |
| `game.js` | Game engine, deck, scoring, actions (exported module) | ~340 |
| `bots.js` | Bot AI: stay thresholds, target selection | ~50 |
| `app.js` | Client state, rendering, effects, modals | ~1700+ |
| `styles.css` | Visual system, responsive layout | — |
| `index.html` | App shell, boot screen | ~36 |

**Total:** ~2500+ LOC across core files.
