import { useEffect, type Dispatch } from 'react';
import type { GameAction, Phase } from '../lib/game';

export const REVEAL_DELAY = 800; // ms from "You picked" to the house's chip
export const RESULT_DELAY = 600; // ms from the house's chip to the result

/**
 * Moves the round forward on its own: 'waiting' → reveal, 'revealed' → finish.
 * The cleanup clears the timer when the phase changes or the component unmounts, so a timer can
 * never fire for a phase that is over (and StrictMode's mount → unmount → mount stays harmless).
 * These delays are game pacing, not decoration, so they also run with reduced motion.
 */
export function useRoundTimers(phase: Phase, dispatch: Dispatch<GameAction>) {
  useEffect(() => {
    if (phase === 'waiting') {
      const id = setTimeout(() => dispatch({ type: 'reveal' }), REVEAL_DELAY);
      return () => clearTimeout(id);
    }
    if (phase === 'revealed') {
      const id = setTimeout(() => dispatch({ type: 'finish' }), RESULT_DELAY);
      return () => clearTimeout(id);
    }
  }, [phase, dispatch]);
}
