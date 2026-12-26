# FLIP 7 — LAN party edition

A fast, server-authoritative take on the **Flip 7** card game for 2–18 players on
the same Wi‑Fi. One person runs a small Node server, everyone else joins from their
phone or laptop with a room code, invite link, or QR code.

This edition uses one flip per turn: draw to flip a single card, then play passes to
the next player. Stop instead if you want to bank your line and sit out the round.

You can also fill empty seats with **server-run bots**, so a single person can test or
play a full table without waiting for friends.

No accounts, no installs for players, no internet required.

## Requirements

- Node.js 20 or newer (tested on Node 26)
- Everyone on the same local network (same Wi‑Fi / LAN)

## Run it

```bash
npm install
npm start
```

Open <http://localhost:3000> on the host machine and create a room. The lobby shows
the LAN address, the room code, and a QR code to share.

The console also prints the usable addresses:

```
Local:  http://localhost:3000
LAN:    http://192.168.1.114:3000
```

Send friends the `http://<your-lan-ip>:3000` link (or just the 4‑character room code).
They open it in any browser and enter a name.

### Windows firewall

The first time the server starts, Windows may ask whether to allow Node.js on private
networks. **Allow it.** If friends cannot connect, check that the network is marked
"Private" and that Node.js is allowed through Windows Defender Firewall. Some guest
Wi‑Fi networks also isolate clients from each other, in which case nobody can reach
the host.

### Configuration

```bash
PORT=8080 npm start          # custom port (macOS/Linux)
$env:PORT=8080; npm start    # PowerShell
```

`HOST` defaults to `0.0.0.0` so other devices can connect.

## Host it online (Render, free)

`render.yaml` describes a free web service, so friends can play without sharing a Wi‑Fi.

1. Sign in at <https://dashboard.render.com> and choose **New > Blueprint**.
2. Connect this GitHub repo, name the Blueprint, and click **Deploy Blueprint**.
3. Open the service's `https://….onrender.com` address and create a room.

Rooms live in memory. They are lost when the service restarts, which includes every push
to `main` (Render redeploys on each one), and when it sleeps after 15 minutes without
traffic. Waking up takes about a minute.

## Play

1. The host creates a room and shares the code/link/QR.
2. In the lobby the host can **Add bot** to fill seats (and remove them again with the ×
   on a bot's seat). Bots count toward the 2–18 player limit.
3. When everyone is in, the host picks the target score (100/150/200/300) and starts.
4. On your turn, **Draw** to flip one card (then play passes), or **Stop** to bank your
   line and sit out the round.
5. The first player to reach the target with the highest score wins.

Keyboard shortcuts in game: **H** to draw, **B** (or **S**) to stop and bank, **Space** to start the next round (host).

### Find a game

**Find a game** on the home page puts you in a waiting room with other people who pressed it,
up to 6. These rooms have no host:

- The game starts 15 seconds after the second player joins, or 3 seconds after the room is full.
- Waiting alone, you can start right away against 3 bots.
- Each turn has 30 seconds, then the server plays it. After two missed turns in a row a player
  gets 5 seconds, until they play again. Someone who leaves is played at once.
- The next round starts after 12 seconds. The game is always to 200 points.

Private rooms are never matched. Friends can still join a waiting room with its invite link.

### Bots

Bots are normal seats owned by the server, marked with a **BOT** badge. They take their
turn after a short "thinking" pause and follow a simple push-your-luck policy: they bank
lines that are worth protecting, keep hitting thin ones, freeze the biggest threat, aim
Flip Three at the lowest line, and hand spare Second Chances to the trailing player.
Bots stay in the room across rounds, rematches, and returning to the lobby; a lobby left
with only bots is cleaned up.

### House flow

- Turn order starts to the left of the dealer; the deal rotates every round.
- A player who loses connection is auto-played after 20 seconds so the table keeps moving.
- Disconnected players have 90 seconds to rejoin a lobby before they are dropped.
- If the host disconnects, hosting passes to the next connected player after 15 seconds.
- Refresh the page or reopen the tab and you rejoin the same seat automatically.

## Rules

- **Turns (house rule):** each player flips at most **one card per turn**; once it resolves,
  play passes to the next active player. Choose **Stop** instead to bank your line and sit
  out the rest of the round. You can stop on any of your turns.
- **94-card deck:** 79 number cards (one `0`, one `1`, two `2`s, three `3`s, … twelve `12`s),
  six score modifiers (`+2`, `+4`, `+6`, `+8`, `+10`, `×2`), and nine action cards
  (Freeze ×3, Flip Three ×3, Second Chance ×3).
- **Line:** collect unique numbers. Drawing a number you already have busts you and scores 0
  for the round.
- **Scoring:** add number cards → apply `×2` → add `+` modifiers → add `+15` for Flip 7.
  Action cards and Second Chance never score.
- **Flip 7:** seven unique number cards ends the round immediately for everyone; that player
  gets the +15 bonus.
- **Modifiers:** `+` cards stay in the line; `×2` doubles the number sum before plus cards.
- **Freeze:** the target immediately banks their line and sits out the rest of the round.
- **Flip Three:** the target flips three cards one at a time. Action cards drawn during those
  flips are resolved after all three flips.
- **Second Chance:** held until you draw a duplicate; discard both the duplicate and the
  Second Chance to survive. You may hold only one, so an extra is given to another active
  player.
- **Round end:** banked, frozen, and Flip 7 lines score; busted players score 0.
- **Target:** rounds continue until a player is at or above the target. Ties above the target
  are broken by sudden-death rounds.

Cards are discarded and the deck reshuffles as needed. The server owns all game state, so
clients cannot cheat by editing the page.

## Development

```bash
npm run dev   # restart on file changes
npm test      # engine unit tests + randomized fuzz games
```

Project layout:

| File | Purpose |
| --- | --- |
| `game.js` | Authoritative rules engine, deck, scoring, action resolution |
| `server.js` | Express + Socket.IO rooms, host controls, reconnect/auto-play, bots, QR |
| `bots.js` | Pure bot policy: when to stay and which player to target |
| `public/app.js` | Client state, rendering, modals, sound and effects |
| `public/i18n.js` | Language choice and the `t()` text lookup |
| `public/lang/*.js` | One file per language, keyed by the English texts |
| `public/styles.css` | Visual system and responsive/mobile layout |
| `public/index.html` | App shell |
| `test/engine.test.js` | Deck, scoring, actions, Flip 7, and fuzz tests |
| `test/i18n.test.js` | Every text has a translation in every language |
| `test/server.test.js` | Malformed input, host transfer, and seat reclaim over real sockets |
| `test/bots.test.js` | Bot stay thresholds and target selection |

### Languages

The game is in English, Arabic, Chinese (Simplified), French, German, Hindi, Indonesian, Japanese,
Portuguese (Brazilian), Russian, Spanish and Turkish, plus emoji and a language without any text,
which shows icons, numbers and names only. Each player sees their browser's language, and can pick
another one on the home page or in the rules. Texts are written in English in the code, as
`t('Got it')`, and the server sends its errors in English for the client to translate. To add
a language, copy `public/lang/tr.js`, translate it, and list it in `public/i18n.js`.
`npm test` names every text that is missing. A right-to-left language also goes in `RIGHT_TO_LEFT`
there, and one without Latin letters in the last section of `public/styles.css`.

For the language without text, `words('Back', {}, 'back')` shows the icon and `say('Back')` is for
screen readers, which still get the English words.

No build step: the browser loads plain ES modules and local fonts.
