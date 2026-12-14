import type { Locale } from '@/lib/locale';
import type { innkeeperCopy } from './innkeeper-copy';

export type InnkeeperCopy = (typeof innkeeperCopy)[Locale];

export function rollAbility(rollDie: () => number) {
  const dice = Array.from({ length: 4 }, () => rollDie());
  const lowest = Math.min(...dice);
  return { dice, dropped: dice.indexOf(lowest), score: dice.reduce((a, b) => a + b) - lowest };
}

const d6 = () => Math.floor(Math.random() * 6) + 1;

export function rollInnkeeper(copy: InnkeeperCopy, rollDie = d6) {
  const abilities = Object.values(copy.abilities).map(({ label, actions, lines }) => {
    const roll = rollAbility(rollDie);
    const band = roll.score < 10 ? 0 : roll.score <= 12 ? 1 : 2;
    return { ...roll, label, action: actions[band], line: lines[band] };
  });
  // Keep the sheet in ability order. Play the strongest trait against a
  // weakness, or use another strength when there's no below-average roll.
  const ranked = [...abilities].sort((a, b) => b.score - a.score);
  const lowest = ranked[ranked.length - 1];
  return { abilities, gesture: ranked[0], speech: lowest.score < 10 ? lowest : ranked[1] };
}
