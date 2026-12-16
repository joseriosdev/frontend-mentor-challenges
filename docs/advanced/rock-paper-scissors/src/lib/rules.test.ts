import { describe, expect, test } from 'vitest';
import { BEATS, CHOICES, getOutcome, type Choice, type Mode } from './rules';

describe('getOutcome', () => {
  // 1
  test('original game: win, lose and draw', () => {
    expect(getOutcome('paper', 'rock')).toBe('win');
    expect(getOutcome('rock', 'paper')).toBe('lose');
    expect(getOutcome('scissors', 'paper')).toBe('win');
    expect(getOutcome('rock', 'rock')).toBe('draw');
  });

  // 2: the brief's ten bonus rules, as [winner, loser]
  const BONUS_RULES: [Choice, Choice][] = [
    ['scissors', 'paper'],
    ['paper', 'rock'],
    ['rock', 'lizard'],
    ['lizard', 'spock'],
    ['spock', 'scissors'],
    ['scissors', 'lizard'],
    ['lizard', 'paper'],
    ['paper', 'spock'],
    ['spock', 'rock'],
    ['rock', 'scissors'],
  ];
  test.each(BONUS_RULES)('%s beats %s, both ways', (winner, loser) => {
    expect(getOutcome(winner, loser)).toBe('win');
    expect(getOutcome(loser, winner)).toBe('lose');
  });
});

// 3
test.each<Mode>(['original', 'bonus'])('BEATS is complete and consistent for the %s board', (mode) => {
  const choices = CHOICES[mode];
  for (const a of choices) {
    for (const b of choices) {
      if (a === b) continue;
      const aBeatsB = BEATS[a].includes(b);
      const bBeatsA = BEATS[b].includes(a);
      expect(aBeatsB !== bBeatsA, `${a} vs ${b}`).toBe(true); // exactly one wins
    }
  }
});
