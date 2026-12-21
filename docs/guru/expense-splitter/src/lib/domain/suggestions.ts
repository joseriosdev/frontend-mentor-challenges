import type { Debt } from './balances';
import { decimalsOf } from './money';
import type { Currency } from './types';

/** Simplified: the fewest payments. Direct: who owes whom from the expenses themselves. */
export type DebtView = 'simplified' | 'direct';

export interface SuggestionGroups {
  /** Payments you make or receive: shown first */
  yours: Debt[];
  others: Debt[];
  /** Under one unit of the currency ($0.32): listed apart, without a nudge, still recordable */
  small: Debt[];
}

/** Sorts payments for the suggestions panel. The order inside each list is kept. */
export function groupSuggestions(debts: readonly Debt[], selfId: string | undefined, currency: Currency): SuggestionGroups {
  const oneUnit = 10 ** decimalsOf(currency);
  const groups: SuggestionGroups = { yours: [], others: [], small: [] };
  for (const debt of debts) {
    if (debt.amount < oneUnit) groups.small.push(debt);
    else if (debt.from === selfId || debt.to === selfId) groups.yours.push(debt);
    else groups.others.push(debt);
  }
  return groups;
}
