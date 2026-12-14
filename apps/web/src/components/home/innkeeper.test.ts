import { describe, expect, it } from 'vitest';
import { innkeeperCopy } from './innkeeper-copy';
import { rollAbility, rollInnkeeper } from './innkeeper';

function sequence(...dice: number[]) {
  let index = 0;
  return () => dice[index++];
}

describe('the innkeeper at the Moonlit Inn', () => {
  it('drops exactly one minimum, even with ties, in all 1,296 possible rolls', () => {
    for (let n = 0; n < 6 ** 4; n++) {
      const dice = Array.from({ length: 4 }, (_, i) => 1 + (Math.floor(n / 6 ** i) % 6));
      const roll = rollAbility(sequence(...dice));
      const [lowest, a, b, c] = [...dice].sort((a, b) => a - b);
      expect(roll.dice).toEqual(dice);
      expect(dice[roll.dropped]).toBe(lowest);
      expect(roll.score).toBe(a + b + c);
    }
  });

  it('uses the strongest ability for the gesture and a weakness for speech, without sorting the sheet', () => {
    const keeper = rollInnkeeper(
      innkeeperCopy.en,
      sequence(1, 4, 4, 4, 1, 5, 5, 5, 1, 4, 4, 4, 1, 6, 6, 6, 1, 4, 4, 4, 1, 3, 3, 3),
    );
    expect(keeper.abilities.map(({ score }) => score)).toEqual([12, 15, 12, 18, 12, 9]);
    expect(keeper.gesture.action).toBe(innkeeperCopy.en.abilities.intelligence.actions[2]);
    expect(keeper.speech.line).toBe(innkeeperCopy.en.abilities.charisma.lines[0]);
  });

  it('uses two distinct traits even if all six scores are the same', () => {
    const keeper = rollInnkeeper(innkeeperCopy.de, () => 4);
    expect(keeper.gesture.label).not.toBe(keeper.speech.label);
    expect(keeper.gesture.action).toBe(innkeeperCopy.de.abilities.strength.actions[1]);
    expect(keeper.speech.line).toBe(innkeeperCopy.de.abilities.dexterity.lines[1]);
  });
});
