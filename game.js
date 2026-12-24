// Flip 7 — server-authoritative game engine.
// Official deck: 94 cards. Number 0 (x1), 1 (x1), 2..12 (x2..x12),
// six modifiers (+2,+4,+6,+8,+10,x2), and three each of
// Freeze, Flip Three, Second Chance.

export const ACTIONS = ['freeze', 'flipThree', 'secondChance'];
export const MODIFIERS = [2, 4, 6, 8, 10, 'x2'];

let cardSeq = 0;

export function makeCard(kind, value) {
  return { id: `c${++cardSeq}`, kind, value };
}

export function createDeck() {
  const deck = [];
  for (let v = 0; v <= 12; v++) {
    const copies = v <= 1 ? 1 : v;
    for (let i = 0; i < copies; i++) deck.push(makeCard('number', v));
  }
  for (const m of MODIFIERS) deck.push(makeCard('modifier', m));
  for (const a of ACTIONS) {
    for (let i = 0; i < 3; i++) deck.push(makeCard('action', a));
  }
  return deck;
}

export function shuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function cardName(c) {
  if (!c) return '?';
  if (c.kind === 'number') return String(c.value);
  if (c.kind === 'modifier') return c.value === 'x2' ? '×2' : `+${c.value}`;
  if (c.value === 'freeze') return 'Freeze';
  if (c.value === 'flipThree') return 'Flip Three';
  return 'Second Chance';
}

export function computeLine(cards = [], flipped7 = false) {
  const numbers = cards.filter((c) => c.kind === 'number');
  const numberSum = numbers.reduce((n, c) => n + c.value, 0);
  const modifiers = cards.filter((c) => c.kind === 'modifier');
  const hasX2 = modifiers.some((c) => c.value === 'x2');
  const plus = modifiers.reduce((n, c) => n + (c.value === 'x2' ? 0 : c.value), 0);
  const bonus = flipped7 ? 15 : 0;
  const base = hasX2 ? numberSum * 2 : numberSum;
  return {
    numberSum,
    doubled: hasX2,
    plus,
    bonus,
    total: base + plus + bonus,
    numberCount: numbers.length,
  };
}

function cloneCard(c) {
  return c ? { id: c.id, kind: c.kind, value: c.value } : null;
}

const AUTO_NAMES = ['Player'];

export class Game {
  constructor({ players, targetScore = 200, deck = null, rng = Math.random } = {}) {
    if (!Array.isArray(players)) throw new Error('players required');
    if (players.length < 2) throw new Error('Need at least 2 players');
    if (players.length > 18) throw new Error('Maximum 18 players');

    this.players = players.map((p, i) => ({
      id: p.id,
      name: String(p.name || AUTO_NAMES[0]).slice(0, 24),
      connected: p.connected !== false,
      totalScore: 0,
      roundScore: 0,
      cards: [],
      status: 'active',
      flip7: false,
      seat: i,
    }));
    this.targetScore = Number(targetScore) || 200;
    this.rng = rng;
    this.deck = deck ? deck.map((c) => ({ ...c })) : shuffle(createDeck(), rng);
    this.discard = [];
    this.round = 0;
    this.dealerIndex = 0;
    this.turnIndex = 0;
    this.phase = 'lobby';
    this.pending = null;
    this.pendingResume = null;
    this.log = [];
    this.logSeq = 0;
    this.lastEvent = null;
    this.events = [];
    this.eventSeq = 0;
    this.roundSummary = null;
    this.winners = null;
    this.tieBreak = false;
    this.drawsThisRound = 0;
  }

  // ---------- helpers ----------

  get playerList() {
    return this.players;
  }

  playerById(id) {
    return this.players.find((p) => p.id === id) || null;
  }

  isActive(p) {
    return !!p && p.status === 'active';
  }

  activePlayers() {
    return this.players.filter((p) => p.status === 'active');
  }

  currentPlayer() {
    return this.players[this.turnIndex] || null;
  }

  logLine(text, kind = 'info', playerId = null) {
    this.log.unshift({ id: ++this.logSeq, text, kind, playerId, ts: Date.now() });
    if (this.log.length > 80) this.log.length = 80;
  }

  emit(type, player = null, card = null, extra = {}) {
    this.eventSeq++;
    this.lastEvent = {
      seq: this.eventSeq,
      type,
      playerId: player ? player.id : null,
      card: cloneCard(card),
      ...extra,
    };
    this.events.push(this.lastEvent);
    if (this.events.length > 60) this.events.shift();
  }

  clearEvents() {
    this.events = [];
  }

  countNumbers(p) {
    return p.cards.filter((c) => c.kind === 'number').length;
  }

  hasNumber(p, value) {
    return p.cards.some((c) => c.kind === 'number' && c.value === value);
  }

  hasSecondChance(p) {
    return p.cards.some((c) => c.kind === 'action' && c.value === 'secondChance');
  }

  secondChanceCard(p) {
    return p.cards.find((c) => c.kind === 'action' && c.value === 'secondChance') || null;
  }

  removeCard(cardId) {
    for (const p of this.players) {
      const idx = p.cards.findIndex((c) => c.id === cardId);
      if (idx !== -1) return p.cards.splice(idx, 1)[0];
    }
    return null;
  }

  moveActionCard(card, target) {
    this.removeCard(card.id);
    target.cards.push(card);
  }

  draw() {
    if (this.deck.length === 0) {
      if (this.discard.length === 0) return null;
      this.deck = shuffle(this.discard, this.rng);
      this.discard = [];
      this.logLine('Deck ran out — discards reshuffled.', 'info');
    }
    this.drawsThisRound++;
    return this.deck.pop();
  }

  // ---------- lifecycle ----------

  start() {
    if (this.phase !== 'lobby') return;
    this.round = 1;
    this.dealerIndex = 0;
    for (const p of this.players) {
      p.totalScore = 0;
      p.roundScore = 0;
      p.cards = [];
      p.status = 'active';
      p.flip7 = false;
    }
    this.beginRound();
  }

  beginRound() {
    this.phase = 'setup';
    this.pending = null;
    this.pendingResume = null;
    this.roundSummary = null;
    this.winners = null;
    this.tieBreak = false;
    this.drawsThisRound = 0;
    for (const p of this.players) {
      // Return any cards still displayed from the previous round.
      if (p.cards.length) this.discard.push(...p.cards);
      p.cards = [];
      p.roundScore = 0;
      p.status = 'active';
      p.flip7 = false;
    }
    this.logLine(`Round ${this.round} — ${this.players[this.dealerIndex].name} deals.`, 'round');

    // Start the initial deal - emit draw events so they animate properly.
    const order = [];
    for (let i = 0; i < this.players.length; i++) {
      order.push((this.dealerIndex + i) % this.players.length);
    }
    this.dealInitial(order, 0);
  }

  dealInitial(order, pos) {
    if (this.phase !== 'setup') return;

    // Phase 1: Everyone draws one card in turn order. Fly animations play, no pauses.
    const initialDraws = [];
    let drawIdx = 0;
    while (drawIdx < order.length) {
      const p = this.players[order[drawIdx]];
      if (!this.isActive(p)) {
        drawIdx++;
        continue;
      }

      const card = this.draw();
      if (!card) {
        this.discard.push(...initialDraws.map((d) => d.card));
        this.endRound('deck');
        return;
      }

      this.emit('draw', p, card, { setup: true });
      this.logLine(`${p.name} drew ${cardName(card)}.`, 'draw', p.id);
      
      // Resolve immediately for non-action cards (number/modifier/secondChance).
      // Action cards are handled in Phase 2.
      if (card.kind === 'number') {
        if (this.hasNumber(p, card.value)) {
          if (this.hasSecondChance(p)) {
            const sc = this.secondChanceCard(p);
            this.discard.push(card);
            this.removeCard(sc.id);
            this.discard.push(sc);
            this.emit('secondChance', p, card);
            this.logLine(
              `${p.name} used Second Chance — duplicate ${card.value} discarded.`,
              'secondChance',
              p.id,
            );
          } else {
            this.bust(p, card);
          }
        } else {
          p.cards.push(card);
          if (this.countNumbers(p) === 7) {
            this.flip7(p);
            return;
          }
        }
      } else if (card.kind === 'modifier') {
        p.cards.push(card);
      } else if (card.value === 'secondChance') {
        // Second Chance drawn - add to hand and emit event
        p.cards.push(card);
        this.emit('secondChance', p, card, { drawn: true });
        this.logLine(`${p.name} drew ${cardName(card)}.`, 'secondChance', p.id);
      } else if (['freeze', 'flipThree'].includes(card.value)) {
        // Action cards: emit the draw animation and store for Phase 2 resolution.
        initialDraws.push({ player: p, card });
      }

      drawIdx++;
    }

    // If no action cards to resolve in this round, finish setup immediately.
    if (initialDraws.length === 0) {
      this.finishSetup();
      return;
    }

    // Phase 2: Resolve all action cards in turn order (preserving original drawIdx).
    let resolveIdx = 0;
    
    const continuePhase2 = () => {
      if (this.phase !== 'setup') {
        // Resolving a card ended the round (a Flip 7 during the deal). The
        // remaining action cards are never played.
        this.discard.push(...initialDraws.slice(resolveIdx).map((d) => d.card));
        return;
      }
      if (resolveIdx >= initialDraws.length) {
        this.finishSetup();
        return;
      }
      
      const drawInfo = initialDraws[resolveIdx];
      const p = drawInfo.player;
      const card = drawInfo.card;

      if (card.value === 'secondChance') {
        // Second Chance - add to hand and emit event
        p.cards.push(card);
        this.emit('secondChance', p, card, { drawn: true });
        this.logLine(`${p.name} drew ${cardName(card)}.`, 'secondChance', p.id);
      } else {
        // Action cards (freeze/flipThree) - pause for target selection.
        this.pauseTarget(p, card, (target) => {
          this.applyAction(p, card, target, () => {
            resolveIdx++;
            continuePhase2();
          });
        });
      }
    };
    
    continuePhase2();
  }

  finishSetup() {
    if (this.phase !== 'setup') return;
    const n = this.players.length;
    let found = -1;
    for (let k = 1; k <= n; k++) {
      const i = (this.dealerIndex + k) % n;
      if (this.isActive(this.players[i])) {
        found = i;
        break;
      }
    }
    if (found === -1) {
      this.endRound('allInactive');
      return;
    }
    this.turnIndex = found;
    this.phase = 'playing';
    this.emit('turn', this.players[found]);
    this.logLine(`${this.players[found].name} is up first.`, 'turn', this.players[found].id);
  }

  // ---------- drawing / cards ----------

  /**
   * Draw and fully resolve one card.
   * done(continueFlag) fires when the draw and its immediate action are finished.
   * mode: 'setup' | 'turn' | 'flipThree'
   */
  drawAndResolve(player, mode, done, deferred = null) {
    if (this.phase !== 'setup' && this.phase !== 'playing') return done(false);
    const card = this.draw();
    if (!card) {
      this.endRound('deck');
      return done(false);
    }
    this.emit('draw', player, card, mode === 'setup' ? { setup: true } : {});
    this.logLine(`${player.name} drew ${cardName(card)}.`, 'draw', player.id);

    if (card.kind === 'number') {
      if (this.hasNumber(player, card.value)) {
        if (this.hasSecondChance(player)) {
          const sc = this.secondChanceCard(player);
          this.discard.push(card);
          this.removeCard(sc.id);
          this.discard.push(sc);
          this.emit('secondChance', player, card);
          this.logLine(
            `${player.name} used Second Chance — duplicate ${card.value} discarded.`,
            'secondChance',
            player.id,
          );
          return done(true);
        }
        player.cards.push(card);
        this.bust(player, card);
        return done(false);
      }
      player.cards.push(card);
      if (this.countNumbers(player) === 7) {
        this.flip7(player);
        return done(false);
      }
      return done(true);
    }

    if (card.kind === 'modifier') {
      player.cards.push(card);
      return done(true);
    }

    // Action cards
    if (card.value === 'secondChance') {
      player.cards.push(card);
      this.emit('secondChance', player, card, { drawn: true });
      const copies = player.cards.filter(
        (c) => c.kind === 'action' && c.value === 'secondChance',
      );
      if (copies.length > 1) {
        this.logLine(`${player.name} already has a Second Chance.`, 'secondChance', player.id);
        this.pauseSecondChanceGive(player, card, () => done(true));
        return;
      }
      this.logLine(`${player.name} keeps a Second Chance.`, 'secondChance', player.id);
      return done(true);
    }

    // Freeze / Flip Three
    this.logLine(`${player.name} drew ${cardName(card)}.`, card.value, player.id);
    if (mode === 'flipThree' && deferred) {
      player.cards.push(card);
      deferred.push(card);
      this.emit('defer', player, card);
      return done(true);
    }
    this.pauseTarget(player, card, (target) => {
      this.applyAction(player, card, target, () => done(true));
    });
  }

  bust(player, card) {
    player.status = 'busted';
    this.emit('bust', player, card);
    this.logLine(`💥 ${player.name} busted on ${card.value}!`, 'bust', player.id);
    if (this.phase === 'playing' && this.currentPlayer()?.id === player.id) {
      this.advanceTurn();
    }
  }

  flip7(player) {
    player.flip7 = true;
    this.emit('flip7', player);
    this.logLine(`🌟 ${player.name} flipped SEVEN! +15 bonus.`, 'flip7', player.id);
    this.endRound('flip7');
  }

  freeze(target, card) {
    if (!this.isActive(target)) return;
    target.status = 'frozen';
    this.emit('freeze', target, card);
    const line = computeLine(target.cards, target.flip7);
    this.logLine(
      `❄️ ${target.name} is frozen and banks ${line.total} point${line.total === 1 ? '' : 's'}.`,
      'freeze',
      target.id,
    );
    if (this.phase === 'playing' && this.currentPlayer()?.id === target.id) {
      this.advanceTurn();
    }
  }

  // ---------- action resolution ----------

  pauseTarget(actor, card, onResolve) {
    const eligible = this.activePlayers();
    if (!eligible.length) {
      onResolve(null); // applyAction discards the card
      return;
    }
    if (eligible.length === 1) {
      onResolve(eligible[0]);
      return;
    }
    this.pending = {
      type: 'target',
      action: card.value,
      card: cloneCard(card),
      actorId: actor.id,
      eligible: eligible.map((p) => p.id),
    };
    this.pendingResume = (targetId) => {
      const target = this.playerById(targetId);
      if (!target || !this.isActive(target)) return false;
      this.pending = null;
      this.pendingResume = null;
      onResolve(target);
      return true;
    };
  }

  pauseSecondChanceGive(actor, card, done) {
    const eligible = this.players.filter(
      (p) => p.id !== actor.id && this.isActive(p) && !this.hasSecondChance(p),
    );
    if (!eligible.length) {
      const removed = this.removeCard(card.id);
      if (removed) this.discard.push(removed);
      this.logLine(`No one can take ${actor.name}'s extra Second Chance — discarded.`, 'secondChance', actor.id);
      done();
      return;
    }
    if (eligible.length === 1) {
      const target = eligible[0];
      const moved = this.removeCard(card.id);
      if (moved) target.cards.push(moved);
      this.emit('secondChanceGive', target, card);
      this.logLine(`${actor.name} gives a Second Chance to ${target.name}.`, 'secondChance', target.id);
      done();
      return;
    }
    this.pending = {
      type: 'sc-give',
      action: 'secondChance',
      card: cloneCard(card),
      actorId: actor.id,
      eligible: eligible.map((p) => p.id),
    };
    this.pendingResume = (targetId) => {
      const target = this.playerById(targetId);
      if (!target || !this.isActive(target) || target.id === actor.id) return false;
      this.pending = null;
      this.pendingResume = null;
      const moved = this.removeCard(card.id);
      if (moved) target.cards.push(moved);
      this.emit('secondChanceGive', target, card);
      this.logLine(`${actor.name} gives a Second Chance to ${target.name}.`, 'secondChance', target.id);
      done();
      return true;
    };
  }

  applyAction(actor, card, target, done) {
    if (!target) {
      // Nothing legal — drop the card.
      // It may not be in anyone's line yet.
      this.discard.push(this.removeCard(card.id) || card);
      return done();
    }
    this.moveActionCard(card, target);
    if (card.value === 'freeze') {
      this.freeze(target, card);
      done();
      return;
    }
    if (card.value === 'flipThree') {
      this.flipThree(target, done);
      return;
    }
    done();
  }

  flipThree(recipient, done) {
    if (!this.isActive(recipient)) return done();
    const deferred = [];
    let remaining = 3;
    this.emit('flipThree', recipient);
    this.logLine(`🔄 ${recipient.name} must flip three!`, 'flipThree', recipient.id);

    const step = () => {
      if (this.phase !== 'setup' && this.phase !== 'playing') return;
      if (!this.isActive(recipient)) return done();
      if (remaining === 0) {
        this.resolveDeferred(recipient, deferred, done);
        return;
      }
      remaining--;
      this.drawAndResolve(
        recipient,
        'flipThree',
        (ok) => {
          if (!ok || !this.isActive(recipient)) return done();
          step();
        },
        deferred,
      );
    };
    step();
  }

  resolveDeferred(actor, cards, done) {
    let i = 0;
    const next = () => {
      if (this.phase !== 'setup' && this.phase !== 'playing') return;
      if (actor.status === 'busted') return done();
      if (i >= cards.length) return done();
      const card = cards[i++];
      const eligible = this.activePlayers();
      if (!eligible.length) return done();
      if (eligible.length === 1) {
        this.applyAction(actor, card, eligible[0], next);
        return;
      }
      this.pauseTarget(actor, card, (target) => {
        this.applyAction(actor, card, target, next);
      });
    };
    next();
  }

  // ---------- public moves ----------

  chooseTarget(playerId, targetId) {
    if (!this.pending || this.pending.type !== 'target') {
      return { ok: false, error: 'Nothing to choose right now.' };
    }
    if (this.pending.actorId !== playerId) {
      return { ok: false, error: 'Someone else is choosing a target.' };
    }
    if (!this.pending.eligible.includes(targetId)) {
      return { ok: false, error: 'That player is not a legal target.' };
    }
    const resume = this.pendingResume;
    this.pending = null;
    this.pendingResume = null;
    const accepted = resume ? resume(targetId) : false;
    if (!accepted) return { ok: false, error: 'That target is no longer legal.' };
    return { ok: true };
  }

  chooseSecondChanceGive(playerId, targetId) {
    if (!this.pending || this.pending.type !== 'sc-give') {
      return { ok: false, error: 'Nothing to choose right now.' };
    }
    if (this.pending.actorId !== playerId) {
      return { ok: false, error: 'Someone else is choosing a target.' };
    }
    if (!this.pending.eligible.includes(targetId)) {
      return { ok: false, error: 'That player cannot take the card.' };
    }
    const resume = this.pendingResume;
    this.pending = null;
    this.pendingResume = null;
    const accepted = resume ? resume(targetId) : false;
    if (!accepted) return { ok: false, error: 'That target is no longer legal.' };
    return { ok: true };
  }

  hit(playerId) {
    if (this.phase !== 'playing') return { ok: false, error: 'The round is not in play.' };
    if (this.pending) return { ok: false, error: 'Resolve the current card first.' };
    const p = this.currentPlayer();
    if (!p || p.id !== playerId) return { ok: false, error: "It's not your turn." };
    if (!this.isActive(p)) return { ok: false, error: 'You are out this round.' };
    const startIndex = this.turnIndex;
    this.drawAndResolve(p, 'turn', (ok) => {
      if (!ok || this.phase !== 'playing') return;
      // One flip per turn: bust/freeze already advance the turn themselves.
      // If they did not, pass play to the next active player now.
      if (this.turnIndex === startIndex) this.advanceTurn();
    });
    return { ok: true };
  }

  stay(playerId) {
    if (this.phase !== 'playing') return { ok: false, error: 'The round is not in play.' };
    if (this.pending) return { ok: false, error: 'Resolve the current card first.' };
    const p = this.currentPlayer();
    if (!p || p.id !== playerId) return { ok: false, error: "It's not your turn." };
    if (!this.isActive(p)) return { ok: false, error: 'You are out this round.' };
    if (this.countNumbers(p) === 0) {
      return { ok: false, error: 'Flip a number card before you can stay.' };
    }
    p.status = 'stayed';
    const line = computeLine(p.cards, p.flip7);
    this.emit('stay', p);
    this.logLine(`${p.name} stays with ${line.total} points.`, 'stay', p.id);
    this.advanceTurn();
    return { ok: true };
  }

  advanceTurn() {
    if (this.phase !== 'playing') return;
    const n = this.players.length;
    for (let k = 1; k <= n; k++) {
      const i = (this.turnIndex + k) % n;
      const p = this.players[i];
      if (this.isActive(p)) {
        this.turnIndex = i;
        this.emit('turn', p);
        this.logLine(`${p.name}'s turn.`, 'turn', p.id);
        return;
      }
    }
    this.endRound('allInactive');
  }

  endRound(reason = 'allInactive') {
    if (this.phase === 'roundEnd' || this.phase === 'gameEnd') return;
    this.phase = 'roundEnd';
    this.pending = null;
    this.pendingResume = null;

    const summary = [];
    for (const p of this.players) {
      const line = computeLine(p.cards, p.flip7);
      const score = p.status === 'busted' ? 0 : line.total;
      p.roundScore = score;
      p.totalScore += score;
      summary.push({
        playerId: p.id,
        roundScore: score,
        totalScore: p.totalScore,
        status: p.status,
        flip7: p.flip7,
        line,
      });
    }
    this.roundSummary = summary;

    const max = Math.max(...this.players.map((p) => p.totalScore));
    if (max >= this.targetScore) {
      const leaders = this.players.filter((p) => p.totalScore === max);
      if (leaders.length === 1) {
        this.phase = 'gameEnd';
        this.winners = leaders.map((p) => p.id);
        this.logLine(
          `🏆 ${leaders[0].name} wins with ${leaders[0].totalScore} points!`,
          'gameEnd',
          leaders[0].id,
        );
      } else {
        this.tieBreak = true;
        this.logLine(
          `Tied at ${max} points — sudden-death round to crown a winner!`,
          'tieBreak',
        );
      }
    }

    this.emit('roundEnd', null, null, {
      reason,
      gameEnd: this.phase === 'gameEnd',
      tieBreak: this.tieBreak,
    });
    this.logLine(
      `Round ${this.round} over${reason === 'flip7' ? ' — FLIP 7!' : ''}.`,
      'round',
    );
  }

  nextRound() {
    if (this.phase !== 'roundEnd') return { ok: false, error: 'Round is still in play.' };
    this.round += 1;
    this.dealerIndex = (this.dealerIndex + 1) % this.players.length;
    this.beginRound();
    return { ok: true };
  }

  setConnected(playerId, connected) {
    const p = this.playerById(playerId);
    if (p) p.connected = !!connected;
  }

  // ---------- serialization ----------

  liveScore(p) {
    if (this.phase === 'roundEnd' || this.phase === 'gameEnd') return p.roundScore;
    if (p.status === 'busted') return 0;
    return computeLine(p.cards, p.flip7).total;
  }

  publicState() {
    return {
      phase: this.phase,
      round: this.round,
      dealerId: this.players[this.dealerIndex]?.id || null,
      turnId: this.phase === 'playing' ? this.players[this.turnIndex]?.id || null : null,
      targetScore: this.targetScore,
      deckCount: this.deck.length,
      discardCount: this.discard.length,
      pending: this.pending,
      players: this.players.map((p) => {
        const line = computeLine(p.cards, p.flip7);
        return {
          id: p.id,
          name: p.name,
          seat: p.seat,
          connected: p.connected,
          totalScore: p.totalScore,
          roundScore: this.liveScore(p),
          line,
          cards: p.cards.map(cloneCard),
          status: p.status,
          flip7: p.flip7,
          hasSecondChance: this.hasSecondChance(p),
        };
      }),
      log: this.log,
      lastEvent: this.lastEvent,
      events: this.events.map((e) => ({ ...e })),
      roundSummary: this.roundSummary,
      winners: this.winners,
      tieBreak: this.tieBreak,
    };
  }
}
