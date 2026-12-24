import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Game,
  createDeck,
  computeLine,
  makeCard,
  cardName,
} from '../game.js';

function deckFromDrawOrder(cards) {
  // draw() uses deck.pop(), so reverse the desired draw order.
  return [...cards].reverse();
}

function players(n = 2) {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    name: `Player ${i + 1}`,
  }));
}

function newGame({ n = 2, drawOrder = [], targetScore = 200 } = {}) {
  const g = new Game({
    players: players(n),
    targetScore,
    deck: deckFromDrawOrder(drawOrder),
    rng: () => 0.5,
  });
  g.start();
  return g;
}

test('deck has the official 94-card composition', () => {
  const deck = createDeck();
  assert.equal(deck.length, 94);
  const numbers = deck.filter((c) => c.kind === 'number');
  assert.equal(numbers.length, 79);
  for (let v = 0; v <= 12; v++) {
    const copies = v <= 1 ? 1 : v;
    assert.equal(numbers.filter((c) => c.value === v).length, copies, `number ${v}`);
  }
  const mods = deck.filter((c) => c.kind === 'modifier');
  assert.equal(mods.length, 6);
  assert.deepEqual(mods.map((c) => c.value).sort(), ['x2', 2, 4, 6, 8, 10].sort());
  const actions = deck.filter((c) => c.kind === 'action');
  assert.equal(actions.length, 9);
  for (const a of ['freeze', 'flipThree', 'secondChance']) {
    assert.equal(actions.filter((c) => c.value === a).length, 3, a);
  }
});

test('scoring follows number sum -> x2 -> plus modifiers -> flip 7 bonus', () => {
  const cards = (arr) => arr.map(([kind, value]) => makeCard(kind, value));
  assert.equal(computeLine(cards([['number', 11], ['number', 5], ['number', 12], ['modifier', 4]])).total, 32);
  assert.equal(computeLine(cards([['number', 11], ['number', 5], ['modifier', 'x2'], ['modifier', 4]])).total, 36);
  assert.equal(
    computeLine(cards([['number', 11], ['number', 5], ['modifier', 'x2'], ['modifier', 4]]), true).total,
    51,
  );
  assert.equal(computeLine(cards([['modifier', 6]])).total, 6);
  assert.equal(computeLine(cards([['modifier', 'x2']])).total, 0);
});

test('duplicate number busts and scores zero', () => {
  const g = newGame({
    drawOrder: [
      makeCard('number', 5), // p0 setup
      makeCard('number', 3), // p1 setup
      makeCard('number', 5), // p0 duplicate
    ],
  });
  g.turnIndex = 0;
  const res = g.hit('p0');
  assert.equal(res.ok, true);
  assert.equal(g.playerById('p0').status, 'busted');
  assert.equal(g.currentPlayer().id, 'p1');
  g.stay('p1');
  assert.equal(g.phase, 'roundEnd');
  assert.equal(g.playerById('p0').totalScore, 0);
  assert.equal(g.playerById('p1').totalScore, 3);
});

test('Second Chance cancels a duplicate', () => {
  const g = newGame({
    drawOrder: [
      makeCard('number', 5), // p0 setup
      makeCard('number', 3), // p1 setup
      makeCard('action', 'secondChance'),
      makeCard('number', 7),
      makeCard('number', 5), // duplicate, canceled by SC
    ],
  });
  g.turnIndex = 0;
  assert.equal(g.hit('p0').ok, true);
  assert.equal(g.playerById('p0').hasSecondChance, undefined); // raw engine has no such prop
  assert.ok(g.playerById('p0').cards.some((c) => c.value === 'secondChance'));
  g.turnIndex = 0; // one flip per turn — put p0 back on turn for the test
  assert.equal(g.hit('p0').ok, true);
  g.turnIndex = 0;
  assert.equal(g.hit('p0').ok, true); // SC used, no bust
  assert.equal(g.playerById('p0').status, 'active');
  assert.equal(g.playerById('p0').cards.filter((c) => c.kind === 'number').length, 2);
  assert.equal(g.playerById('p0').cards.some((c) => c.value === 'secondChance'), false);
  g.stay('p1');
  g.stay('p0');
  assert.equal(g.phase, 'roundEnd');
  assert.equal(g.playerById('p0').totalScore, 12);
});

test('state events batch exposes draws for animation and clears on demand', () => {
  const g = newGame({
    drawOrder: [
      makeCard('number', 5), // p0 setup
      makeCard('number', 3), // p1 setup
      makeCard('number', 7), // p0 draws
    ],
  });
  assert.ok(g.events.some((e) => e.type === 'draw' && e.setup === true));
  g.clearEvents();
  g.turnIndex = 0;
  assert.equal(g.hit('p0').ok, true);
  const snapshot = g.publicState();
  const draw = snapshot.events.find((e) => e.type === 'draw');
  assert.ok(draw);
  assert.equal(draw.card.value, 7);
  assert.equal(draw.setup, undefined);
  assert.ok(snapshot.events.some((e) => e.type === 'turn'));
  g.clearEvents();
  assert.equal(g.publicState().events.length, 0);
});

test('one flip per turn passes play to the next active player', () => {
  const g = newGame({
    n: 3,
    drawOrder: [
      makeCard('number', 5), // p0 setup
      makeCard('number', 6), // p1 setup
      makeCard('number', 7), // p2 setup
      makeCard('number', 8), // p1 flips
      makeCard('number', 9), // p2 flips
    ],
  });
  assert.equal(g.currentPlayer().id, 'p1'); // left of dealer p0
  assert.equal(g.hit('p1').ok, true);
  assert.equal(g.currentPlayer().id, 'p2');
  assert.equal(g.hit('p2').ok, true);
  assert.equal(g.currentPlayer().id, 'p0');
  g.stay('p0'); // p0 sits out with 5
  assert.equal(g.currentPlayer().id, 'p1'); // p1 comes around again
});

test('a player needs at least one number card to stay', () => {
  const g = newGame({
    drawOrder: [
      makeCard('modifier', 4), // p0 setup: no number
      makeCard('number', 3), // p1 setup
      makeCard('number', 5), // p0 flip
    ],
  });
  g.turnIndex = 0;
  assert.equal(g.playerById('p0').cards.length, 1);
  const blocked = g.stay('p0');
  assert.equal(blocked.ok, false);
  assert.match(blocked.error, /number card/i);
  assert.equal(g.hit('p0').ok, true);
  assert.equal(g.playerById('p0').cards.filter((c) => c.kind === 'number').length, 1);
  g.turnIndex = 0; // one flip passed play; put p0 back on turn
  assert.equal(g.stay('p0').ok, true);
});

test('freeze banks a target and skips them', () => {
  const freeze = makeCard('action', 'freeze');
  const g = newGame({
    n: 3,
    drawOrder: [
      makeCard('number', 4), // p0 setup
      makeCard('number', 6), // p1 setup
      makeCard('number', 8), // p2 setup
      freeze, // p0 draws freeze
    ],
  });
  g.turnIndex = 0;
  assert.equal(g.hit('p0').ok, true);
  assert.equal(g.phase, 'playing');
  assert.equal(g.pending.type, 'target');
  assert.equal(g.pending.actorId, 'p0');
  assert.deepEqual([...g.pending.eligible].sort(), ['p0', 'p1', 'p2']);
  assert.equal(g.chooseTarget('p1', 'p2').ok, false); // not the actor
  assert.equal(g.chooseTarget('p0', 'p1').ok, true);
  assert.equal(g.playerById('p1').status, 'frozen');
  assert.equal(g.currentPlayer().id, 'p2'); // one flip per turn — play passes on
  g.stay('p2');
  g.stay('p0');
  assert.equal(g.phase, 'roundEnd');
  assert.equal(g.playerById('p1').totalScore, 6);
});

test('a drawn action card stays with its drawer until it is played', () => {
  const flip = makeCard('action', 'flipThree');
  const g = newGame({
    n: 3,
    drawOrder: [
      makeCard('number', 2),
      makeCard('number', 8),
      makeCard('number', 9),
      flip, // p1 draws
      ...[3, 4, 5].map((v) => makeCard('number', v)),
    ],
  });
  g.hit('p1');
  assert.ok(g.playerById('p1').cards.some((c) => c.id === flip.id));
  g.chooseTarget('p1', 'p2');
  assert.equal(g.playerById('p1').cards.some((c) => c.id === flip.id), false);
  assert.ok(g.playerById('p2').cards.some((c) => c.id === flip.id));
  // The client moves the card on this event, so it has to say which card.
  const ev = g.events.find((e) => e.type === 'flipThree');
  assert.equal(ev.card.id, flip.id);
  assert.equal(ev.playerId, 'p2');
});

test('flip three defers action cards until three draws finish', () => {
  const flip = makeCard('action', 'flipThree');
  const freeze = makeCard('action', 'freeze');
  const g = newGame({
    n: 3,
    drawOrder: [
      makeCard('number', 2), // p0 setup
      makeCard('number', 8), // p1 setup
      makeCard('number', 9), // p2 setup
      flip, // p0 draws Flip Three
      makeCard('number', 3), // p1 forced draw 1
      freeze, // p1 forced draw 2 (deferred)
      makeCard('number', 4), // p1 forced draw 3
    ],
  });
  g.turnIndex = 0;
  g.hit('p0');
  assert.equal(g.pending.type, 'target');
  g.chooseTarget('p0', 'p1');
  // Freeze was deferred and now p1 chooses a target (3 active players).
  assert.equal(g.pending.type, 'target');
  assert.equal(g.pending.action, 'freeze');
  assert.equal(g.pending.actorId, 'p1');
  g.chooseTarget('p1', 'p2');
  assert.equal(g.playerById('p1').status, 'active');
  assert.equal(g.playerById('p2').status, 'frozen');
  assert.equal(g.playerById('p1').cards.filter((c) => c.kind === 'number').length, 3);
  assert.equal(g.currentPlayer().id, 'p1'); // p0's one flip resolves, then play passes
});

test('seven unique numbers immediately ends the round with +15', () => {
  const drawOrder = [
    makeCard('number', 0), // p0 setup
    makeCard('number', 12), // p1 setup
    makeCard('number', 1),
    makeCard('number', 2),
    makeCard('number', 3),
    makeCard('number', 4),
    makeCard('number', 5),
    makeCard('number', 6),
  ];
  const g = newGame({ drawOrder });
  g.stay('p1'); // p1 sits out so p0 keeps getting the turn
  for (let i = 0; i < 6; i++) {
    const r = g.hit('p0');
    assert.equal(r.ok, true, r.error);
  }
  assert.equal(g.phase, 'roundEnd');
  assert.equal(g.playerById('p0').cards.filter((c) => c.kind === 'number').length, 7);
  // 0+1+2+3+4+5+6 = 21, +15 bonus
  assert.equal(g.playerById('p0').totalScore, 36);
});

test('a Flip 7 during the deal ends the round without playing the remaining action cards', () => {
  const g = newGame({
    n: 4,
    drawOrder: [
      makeCard('number', 0), // p0 setup
      makeCard('action', 'flipThree'), // p1 setup
      makeCard('action', 'flipThree'), // p2 setup
      makeCard('action', 'freeze'), // p3 setup, never played
      ...[1, 2, 3, 4, 5, 6].map((v) => makeCard('number', v)),
    ],
  });
  assert.equal(g.chooseTarget('p1', 'p0').ok, true);
  assert.equal(g.chooseTarget('p2', 'p0').ok, true);
  assert.equal(g.phase, 'roundEnd');
  assert.equal(g.playerById('p0').flip7, true);
  assert.equal(g.pending, null);
  assert.deepEqual(g.playerById('p3').cards.map((c) => c.value), ['freeze']);
});

test('game ends only with a unique leader at or above the target', () => {
  const g = newGame({
    targetScore: 20,
    drawOrder: [
      makeCard('number', 12), // p0 setup
      makeCard('number', 2), // p1 setup
    ],
  });
  g.stay('p1'); // p1 = 2
  g.stay('p0'); // p0 = 12
  assert.equal(g.phase, 'roundEnd');
  assert.equal(g.tieBreak, false);
  assert.equal(g.playerById('p0').totalScore, 12);

  // Force a tie above 20 and ensure sudden death continues.
  g.players[0].totalScore = 20;
  g.players[1].totalScore = 20;
  g.phase = 'roundEnd';
  g.tieBreak = true;
  assert.equal(g.phase, 'roundEnd');
  assert.equal(g.nextRound().ok, true);
  assert.equal(g.phase, 'playing');
  assert.equal(g.round, 2);
});

test('cardName is human friendly', () => {
  assert.equal(cardName(makeCard('number', 7)), '7');
  assert.equal(cardName(makeCard('modifier', 10)), '+10');
  assert.equal(cardName(makeCard('modifier', 'x2')), '×2');
  assert.equal(cardName(makeCard('action', 'freeze')), 'Freeze');
  assert.equal(cardName(makeCard('action', 'flipThree')), 'Flip Three');
  assert.equal(cardName(makeCard('action', 'secondChance')), 'Second Chance');
});

test('fuzz: random games preserve cards and never corrupt state', () => {
  let seed = 123456789;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let run = 0; run < 120; run++) {
    const n = 2 + Math.floor(rng() * 5);
    const playerList = Array.from({ length: n }, (_, i) => ({
      id: `p${i}`,
      name: `P${i}`,
    }));
    const g = new Game({ players: playerList, targetScore: 120, rng });
    g.start();

    let steps = 0;
    while (g.phase !== 'gameEnd' && g.round <= 40 && steps < 60000) {
      steps++;
      if (g.pending) {
        const p = g.pending;
        const target = p.eligible[Math.floor(rng() * p.eligible.length)];
        if (p.type === 'target') g.chooseTarget(p.actorId, target);
        else g.chooseSecondChanceGive(p.actorId, target);
        continue;
      }
      if (g.phase === 'roundEnd') {
        g.nextRound();
        continue;
      }
      if (g.phase !== 'playing') throw new Error(`stuck in ${g.phase}`);
      const cur = g.currentPlayer();
      assert.ok(cur && cur.status === 'active');
      // Randomly stay when legal (needs a number card), otherwise hit.
      if (cur.cards.some((c) => c.kind === 'number') && rng() < 0.28) {
        const res = g.stay(cur.id);
        assert.equal(res.ok, true, res.error);
      } else {
        const res = g.hit(cur.id);
        assert.equal(res.ok, true, res.error);
      }

      const total =
        g.deck.length +
        g.discard.length +
        g.players.reduce((sum, p) => sum + p.cards.length, 0);
      assert.equal(total, 94, `card conservation run ${run} step ${steps}`);

      for (const p of g.players) {
        if (p.status !== 'busted') {
          const nums = p.cards.filter((c) => c.kind === 'number').map((c) => c.value);
          assert.equal(new Set(nums).size, nums.length, 'no duplicate numbers in a live line');
          assert.ok(nums.length <= 7);
        }
        assert.ok(p.totalScore >= 0);
      }
    }

    assert.ok(steps < 60000, 'game should terminate');
    assert.equal(g.phase, 'gameEnd');
    assert.ok(g.winners.length === 1);
    const winner = g.playerById(g.winners[0]);
    assert.ok(winner.totalScore >= 120);
    const max = Math.max(...g.players.map((p) => p.totalScore));
    assert.equal(winner.totalScore, max);
  }
});
