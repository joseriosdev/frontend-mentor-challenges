import type { Outcome } from '../lib/rules';

/** One source for the result words: shown by Round and spoken by App's live region.
 *  Its own module (not exported from Round.tsx), so Round stays a components-only file for Fast Refresh. */
export const RESULT_TEXT: Record<Outcome, string> = { win: 'You win', lose: 'You lose', draw: 'Draw' };
