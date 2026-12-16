// PURE: the game's rules as data. No React, no DOM.

export type Mode = 'original' | 'bonus';
export type Choice = 'rock' | 'paper' | 'scissors' | 'lizard' | 'spock';
export type Outcome = 'win' | 'lose' | 'draw';

/** Who each choice beats. One table for both games: the bonus game is "more rows", not more code. */
export const BEATS: Record<Choice, readonly Choice[]> = {
  scissors: ['paper', 'lizard'],
  paper: ['rock', 'spock'],
  rock: ['lizard', 'scissors'],
  lizard: ['spock', 'paper'],
  spock: ['scissors', 'rock'],
};

/** The chips of each board, in board order (tests rely on it: the last one is picked by random() ≈ 1). */
export const CHOICES: Record<Mode, readonly Choice[]> = {
  original: ['paper', 'scissors', 'rock'], // top-left, top-right, bottom
  bonus: ['scissors', 'paper', 'rock', 'lizard', 'spock'], // clockwise from the top
};

export function getOutcome(player: Choice, house: Choice): Outcome {
  if (player === house) return 'draw';
  return BEATS[player].includes(house) ? 'win' : 'lose';
}

export function scoreDelta(outcome: Outcome): number {
  if (outcome === 'win') return 1;
  if (outcome === 'lose') return -1;
  return 0;
}
