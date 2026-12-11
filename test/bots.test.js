import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCard } from '../game.js';
import { botWantsStay, chooseBotTarget } from '../bots.js';

function player(id, numbers = [], modifiers = []) {
  return {
    id,
    cards: [
      ...numbers.map((n) => makeCard('number', n)),
      ...modifiers.map((m) => makeCard('modifier', m)),
    ],
    flip7: false,
  };
}

test('bots hit weak lines and bank strong ones', () => {
  assert.equal(botWantsStay(player('p', [])), false);
  assert.equal(botWantsStay(player('p', [2])), false);
  assert.equal(botWantsStay(player('p', [3, 4, 5])), false); // 12 pts, 3 cards
  assert.equal(botWantsStay(player('p', [10, 12, 8, 7])), true); // 37 pts, 4 cards
  assert.equal(botWantsStay(player('p', [4, 5, 6, 7])), false); // 22 pts, 4 cards
  assert.equal(botWantsStay(player('p', [5, 6, 7, 8], [10])), true); // 36 pts, 4 cards
  assert.equal(botWantsStay(player('p', [1, 2, 3, 4, 5, 6])), true); // 21 pts, 6 cards
});

test('bots freeze the biggest threat and curse the weakest line', () => {
  const players = {
    bot: player('bot', [10]),
    low: player('low', [3]),
    high: player('high', [12, 11]),
  };
  const game = (pending) => ({
    pending,
    playerById: (id) => players[id] || null,
  });

  assert.equal(
    chooseBotTarget(
      game({ type: 'target', action: 'freeze', actorId: 'bot', eligible: ['bot', 'low', 'high'] }),
      'bot',
    ),
    'high',
  );
  assert.equal(
    chooseBotTarget(
      game({ type: 'target', action: 'flipThree', actorId: 'bot', eligible: ['bot', 'low', 'high'] }),
      'bot',
    ),
    'low',
  );
  assert.equal(
    chooseBotTarget(
      game({ type: 'sc-give', action: 'secondChance', actorId: 'bot', eligible: ['low', 'high'] }),
      'bot',
    ),
    'low',
  );
});

test('bot freezes itself when nobody else is eligible', () => {
  const players = { bot: player('bot', [7]) };
  const game = {
    pending: { type: 'target', action: 'freeze', actorId: 'bot', eligible: ['bot'] },
    playerById: (id) => players[id] || null,
  };
  assert.equal(chooseBotTarget(game, 'bot'), 'bot');
});
