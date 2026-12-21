import { allocate } from './allocate';
import { toBase } from './rates';
import { computeSplits, withBaseAmounts, type SplitError, type SplitInput } from './splits';
import { err, ok, type CategoryRef, type Currency, type Day, type Expense, type Group, type Ledger, type Minor, type Result } from './types';

/** What the expense form collects, already parsed: amounts are integers, never text */
export interface ExpenseDraft {
  id: string;
  createdAt: string;
  description: string;
  amount: Minor;
  currency: Currency;
  /**
   * From the expense's currency to the group's. 1 when they are the same, unless the expense
   * kept a rate from before the group changed currency (see `convertLedger`).
   */
  rate: number;
  rateIsCustom: boolean;
  paidBy: string;
  split: SplitInput;
  category: CategoryRef;
  spentOn: Day;
  notes: string;
}

export const DESCRIPTION_MAX = 80;

export type ExpenseError =
  | { kind: 'noDescription' }
  | { kind: 'descriptionTooLong' }
  | { kind: 'split'; error: SplitError };

/**
 * The one way an expense is made, for adding and for editing. The split is computed in the
 * expense's currency, then the converted total is shared with the same weights, so the parts
 * add up in both currencies.
 */
export function buildExpense(draft: ExpenseDraft, group: Group): Result<Expense, ExpenseError> {
  const description = draft.description.trim();
  if (description === '') return err({ kind: 'noDescription' });
  if (description.length > DESCRIPTION_MAX) return err({ kind: 'descriptionTooLong' });

  const parts = computeSplits(draft.amount, draft.split, draft.paidBy);
  if (!parts.ok) return err({ kind: 'split', error: parts.error });

  const rate = draft.rate;
  const baseAmount = toBase(draft.amount, rate, draft.currency, group.currency);
  // What was typed is kept for percent and shares, so editing shows it again
  const typed = draft.split.type === 'percent' || draft.split.type === 'shares' ? draft.split.values : null;
  const splits = withBaseAmounts(parts.value, baseAmount, draft.paidBy).map((part, i) =>
    typed ? { ...part, input: typed[i].value } : part,
  );
  const notes = draft.notes.trim();

  return ok({
    id: draft.id,
    description,
    amount: draft.amount,
    currency: draft.currency,
    rate,
    rateIsCustom: rate !== 1 && draft.rateIsCustom,
    baseAmount,
    paidBy: draft.paidBy,
    splitType: draft.split.type,
    splits,
    category: draft.category,
    spentOn: draft.spentOn,
    ...(notes && { notes }),
    createdAt: draft.createdAt,
  });
}

export function expenseErrorText(error: Exclude<ExpenseError, { kind: 'split' }>): string {
  switch (error.kind) {
    case 'noDescription':
      return 'Enter what it was for.';
    case 'descriptionTooLong':
      return `Keep it under ${DESCRIPTION_MAX} characters.`;
  }
}

/**
 * The rules a saved expense must keep, checked by the repo as the database will: known
 * members, amounts above 0, and splits that add up in both currencies.
 */
export function isValidExpense(expense: Expense, group: Group): boolean {
  const known = (id: string) => group.members.some((member) => member.id === id);
  const sum = (key: 'amount' | 'baseAmount') => expense.splits.reduce((total, split) => total + split[key], 0);
  return (
    expense.description.trim() !== '' &&
    Number.isSafeInteger(expense.amount) &&
    expense.amount > 0 &&
    known(expense.paidBy) &&
    expense.splits.length > 0 &&
    expense.splits.every((split) => known(split.memberId) && split.amount >= 0 && split.baseAmount >= 0) &&
    sum('amount') === expense.amount &&
    sum('baseAmount') === expense.baseAmount
  );
}

/**
 * A saved expense back into what the form edits. Percent and shares come from what was
 * typed; amounts and equal splits from the parts themselves.
 */
export function splitInputOf(expense: Expense): SplitInput {
  const values = (value: (split: Expense['splits'][number], i: number) => number) =>
    expense.splits.map((split, i) => ({ memberId: split.memberId, value: value(split, i) }));
  switch (expense.splitType) {
    case 'equal':
      return { type: 'equal', memberIds: expense.splits.map(({ memberId }) => memberId) };
    case 'exact':
      return { type: 'exact', values: values(({ amount }) => amount) };
    case 'percent': {
      // Data without the typed percentages: they are worked out from the amounts
      const fallback = allocate(100_00, expense.splits.map(({ amount }) => amount));
      return { type: 'percent', values: values(({ input }, i) => input ?? fallback[i]) };
    }
    case 'shares':
      return { type: 'shares', values: values(({ input, amount }) => input ?? (amount > 0 ? 1 : 0)) };
  }
}

export const removeExpense = (ledger: Ledger, expenseId: string): Ledger => ({
  ...ledger,
  expenses: ledger.expenses.filter(({ id }) => id !== expenseId),
});

/** Adds the expense, or replaces the one with the same id: saving twice changes nothing */
export const putExpense = (ledger: Ledger, expense: Expense): Ledger => ({
  ...ledger,
  expenses: ledger.expenses.some(({ id }) => id === expense.id)
    ? ledger.expenses.map((old) => (old.id === expense.id ? expense : old))
    : [...ledger.expenses, expense],
});

