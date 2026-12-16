import { expect, test } from 'vitest';
import { gameReducer, initialState, pickHouseChoice, type GameAction, type GameState } from './game';

const run = (state: GameState, ...actions: GameAction[]) => actions.reduce(gameReducer, state);

// 4
test('pickHouseChoice uses the injected random and clamps to the last choice', () => {
  expect(pickHouseChoice('original', () => 0)).toBe('paper');
  expect(pickHouseChoice('original', () => 0.99)).toBe('rock');
  expect(pickHouseChoice('bonus', () => 0.5)).toBe('rock');
  expect(pickHouseChoice('original', () => 1)).toBe('rock');
  for (let i = 0; i < 100; i++) {
    expect(['paper', 'scissors', 'rock']).toContain(pickHouseChoice('original'));
  }
});

// 5
test('a winning round goes pick → waiting → revealed → result and adds a point to its mode', () => {
  const waiting = gameReducer(initialState, { type: 'pick', player: 'paper', house: 'rock' });
  expect(waiting.phase).toBe('waiting');
  const revealed = gameReducer(waiting, { type: 'reveal' });
  expect(revealed.phase).toBe('revealed');
  const result = gameReducer(revealed, { type: 'finish' });
  expect(result).toMatchObject({ phase: 'result', outcome: 'win', scores: { original: 1, bonus: 0 } });
});

// 6
test('a loss removes a point, Play again keeps the score, a draw leaves it', () => {
  const lost = run(initialState, { type: 'pick', player: 'rock', house: 'paper' }, { type: 'reveal' }, { type: 'finish' });
  expect(lost.scores.original).toBe(-1);

  const again = gameReducer(lost, { type: 'playAgain' });
  expect(again).toMatchObject({ phase: 'pick', player: null, house: null, outcome: null });
  expect(again.scores.original).toBe(-1);

  const draw = run(again, { type: 'pick', player: 'rock', house: 'rock' }, { type: 'reveal' }, { type: 'finish' });
  expect(draw.outcome).toBe('draw');
  expect(draw.scores.original).toBe(-1);
});

// 7
test('actions outside their phase are ignored; setMode switches mode in phase pick', () => {
  const waiting = gameReducer(initialState, { type: 'pick', player: 'paper', house: 'rock' });
  expect(gameReducer(waiting, { type: 'setMode', mode: 'bonus' })).toBe(waiting);
  expect(gameReducer(initialState, { type: 'finish' })).toBe(initialState);
  expect(gameReducer(initialState, { type: 'pick', player: 'lizard', house: 'rock' })).toBe(initialState);

  const bonus = gameReducer(initialState, { type: 'setMode', mode: 'bonus' });
  expect(bonus.mode).toBe('bonus');
  expect(bonus.scores).toEqual({ original: 0, bonus: 0 });
});
