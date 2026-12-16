// PURE: the round as a finite state machine. Randomness and timers live outside (click handler, effect).
import { CHOICES, getOutcome, scoreDelta, type Choice, type Mode, type Outcome } from './rules';

export type Phase = 'pick' | 'waiting' | 'revealed' | 'result';

export interface GameState {
  mode: Mode;
  scores: Record<Mode, number>;
  phase: Phase;
  player: Choice | null;
  house: Choice | null;
  outcome: Outcome | null;
}

export type GameAction =
  | { type: 'pick'; player: Choice; house: Choice }
  | { type: 'reveal' }
  | { type: 'finish' }
  | { type: 'playAgain' }
  | { type: 'setMode'; mode: Mode };

export const initialState: GameState = {
  mode: 'original',
  scores: { original: 0, bonus: 0 },
  phase: 'pick',
  player: null,
  house: null,
  outcome: null,
};

/** The house's choice. `random` is injected so tests can pass a fixed number. */
export function pickHouseChoice(mode: Mode, random: () => number = Math.random): Choice {
  const choices = CHOICES[mode];
  // Clamp: a stubbed random() of exactly 1 would otherwise index past the end.
  const index = Math.min(Math.floor(random() * choices.length), choices.length - 1);
  return choices[index];
}

/**
 * pick → waiting → revealed → result → pick.
 * Each action is valid in one phase; anywhere else it returns the same state object,
 * so a stray timer or a double click can't break a round (and React skips the re-render).
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'pick': {
      const allowed = CHOICES[state.mode];
      if (state.phase !== 'pick' || !allowed.includes(action.player) || !allowed.includes(action.house)) {
        return state;
      }
      return { ...state, phase: 'waiting', player: action.player, house: action.house };
    }
    case 'reveal':
      return state.phase === 'waiting' ? { ...state, phase: 'revealed' } : state;
    case 'finish': {
      if (state.phase !== 'revealed' || !state.player || !state.house) return state;
      const outcome = getOutcome(state.player, state.house);
      return {
        ...state,
        phase: 'result',
        outcome,
        scores: { ...state.scores, [state.mode]: state.scores[state.mode] + scoreDelta(outcome) },
      };
    }
    case 'playAgain':
      return state.phase === 'result'
        ? { ...state, phase: 'pick', player: null, house: null, outcome: null }
        : state;
    case 'setMode':
      return state.phase === 'pick' && state.mode !== action.mode ? { ...state, mode: action.mode } : state;
    default: {
      const unreachable: never = action;
      return unreachable;
    }
  }
}
