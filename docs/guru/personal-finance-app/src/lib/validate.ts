import { MAX_AMOUNT } from './constants';
import { formatMoney, parseAmount } from './money';
import { sameName } from './pots';
import type { Budget, Category, Cents, Pot, ThemeId } from './types';

/** Either a value that is safe to use, or one message per wrong field. */
export type Validation<Value, Field extends string> =
  | { ok: true; value: Value }
  | { ok: false; errors: Partial<Record<Field, string>> };

export const AMOUNT_ERROR = 'Enter an amount greater than 0, for example 50 or 49.99.';
const LIMIT_ERROR = `Enter an amount of ${formatMoney(MAX_AMOUNT)} or less.`;

/** The fields as the user left them: the amount is still text. */
export type BudgetFields = { category: Category; maximum: string; theme: ThemeId };

/** Others are the budgets that aren't being edited: their categories and themes are taken. */
export function validateBudget(
  { category, maximum, theme }: BudgetFields,
  others: readonly Budget[],
): Validation<Budget, keyof BudgetFields> {
  const cents = parseAmount(maximum);
  const tooHigh = cents !== null && cents > MAX_AMOUNT;
  const categoryTaken = others.some((budget) => budget.category === category);
  const themeTaken = others.some((budget) => budget.theme === theme);

  if (cents !== null && !tooHigh && !categoryTaken && !themeTaken) {
    return { ok: true, value: { category, maximum: cents, theme } };
  }
  return {
    ok: false,
    errors: {
      category: categoryTaken ? 'This category already has a budget.' : undefined,
      maximum: cents === null ? AMOUNT_ERROR : tooHigh ? LIMIT_ERROR : undefined,
      theme: themeTaken ? 'Another budget already uses this theme.' : undefined,
    },
  };
}

export type PotFields = { name: string; target: string; theme: ThemeId };

function potNameError(name: string, others: readonly Pot[]): string | undefined {
  if (name === '') return 'Enter a name for this pot.';
  if (others.some((pot) => sameName(pot.name, name))) return 'You already have a pot with this name.';
}

function potTargetError(target: Cents | null, saved: Cents): string | undefined {
  if (target === null) return AMOUNT_ERROR;
  if (target > MAX_AMOUNT) return LIMIT_ERROR;
  if (target < saved) return `The target can't be lower than the ${formatMoney(saved)} already saved.`;
}

/** Others are the pots that aren't being edited. Saved is what the edited pot already holds. */
export function validatePot(
  fields: PotFields,
  others: readonly Pot[],
  saved: Cents = 0,
): Validation<Pick<Pot, 'name' | 'target' | 'theme'>, keyof PotFields> {
  const { theme } = fields;
  const name = fields.name.trim();
  const target = parseAmount(fields.target);

  const nameError = potNameError(name, others);
  const targetError = potTargetError(target, saved);
  const themeTaken = others.some((pot) => pot.theme === theme);

  if (target !== null && !targetError && !nameError && !themeTaken) {
    return { ok: true, value: { name, target, theme } };
  }
  return {
    ok: false,
    errors: {
      name: nameError,
      target: targetError,
      theme: themeTaken ? 'Another pot already uses this theme.' : undefined,
    },
  };
}

/** Money from the balance into a pot. */
export function validateDeposit(text: string, pot: Pot, balance: Cents): Validation<Cents, 'amount'> {
  const amount = parseAmount(text);
  if (amount === null) return { ok: false, errors: { amount: AMOUNT_ERROR } };

  // Only the tighter limit is reported: an amount that respects it respects both
  const left = pot.target - pot.total;
  if (amount <= Math.min(balance, left)) return { ok: true, value: amount };
  return {
    ok: false,
    errors: {
      amount:
        balance < left
          ? `You only have ${formatMoney(balance)} available.`
          : `Only ${formatMoney(left)} is left to reach this target.`,
    },
  };
}

/** Money from a pot back into the balance. */
export function validateWithdrawal(text: string, pot: Pot): Validation<Cents, 'amount'> {
  const amount = parseAmount(text);
  if (amount === null) return { ok: false, errors: { amount: AMOUNT_ERROR } };
  if (amount <= pot.total) return { ok: true, value: amount };
  return { ok: false, errors: { amount: `This pot only holds ${formatMoney(pot.total)}.` } };
}
