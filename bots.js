// Bot policy for Flip 7. Pure helpers so they can be unit tested.
import { computeLine } from './game.js';

// Bank thresholds by number of unique numbers in the line. With one flip per
// turn the risk of busting climbs quickly, so bots bank once the line is worth
// protecting. They still push hard with small lines.
const STAY_THRESHOLDS = [0, 58, 50, 44, 34, 26, 12];

export function botWantsStay(player) {
  if (!player) return false;
  const numbers = player.cards.filter((c) => c.kind === 'number').length;
  if (!numbers) return false;
  const total = computeLine(player.cards, player.flip7).total;
  const threshold = STAY_THRESHOLDS[Math.min(numbers, 6)];
  return total >= threshold;
}

export function chooseBotTarget(game, actorId) {
  const pending = game?.pending;
  if (!pending) return null;
  const eligible = (pending.eligible || []).filter((id) => game.playerById(id));
  if (!eligible.length) return actorId;

  const others = eligible.filter((id) => id !== actorId);
  const lineTotal = (id) => {
    const p = game.playerById(id);
    return p ? computeLine(p.cards, p.flip7).total : 0;
  };

  if (pending.type === 'sc-give') {
    // Hand the spare Second Chance to the trailing player.
    return [...others].sort((a, b) => lineTotal(a) - lineTotal(b))[0] || eligible[0];
  }

  if (pending.action === 'freeze') {
    // Freeze the biggest threat (or bank self if nobody else is active).
    const pool = others.length ? others : eligible;
    return [...pool].sort((a, b) => lineTotal(b) - lineTotal(a))[0];
  }

  if (pending.action === 'flipThree') {
    // Flip Three is a curse: give it to the lowest line.
    const pool = others.length ? others : eligible;
    return [...pool].sort((a, b) => lineTotal(a) - lineTotal(b))[0];
  }

  return others[0] || eligible[0];
}
