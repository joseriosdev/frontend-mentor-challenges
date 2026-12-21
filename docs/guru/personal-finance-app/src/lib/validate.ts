import { parseAmount } from './money';
import type { Budget, Category, ThemeId } from './types';

/** Either a value that is safe to use, or one message per wrong field. */
export type Validation<Value, Field extends string> =
  | { ok: true; value: Value }
  | { ok: false; errors: Partial<Record<Field, string>> };

export const AMOUNT_ERROR = 'Enter an amount greater than 0, for example 50 or 49.99.';

/** The fields as the user left them: the amount is still text. */
export type BudgetFields = { category: Category; maximum: string; theme: ThemeId };

/** Others are the budgets that aren't being edited: their categories and themes are taken. */
export function validateBudget(
  { category, maximum, theme }: BudgetFields,
  others: readonly Budget[],
): Validation<Budget, keyof BudgetFields> {
  const cents = parseAmount(maximum);
  const categoryTaken = others.some((budget) => budget.category === category);
  const themeTaken = others.some((budget) => budget.theme === theme);

  if (cents !== null && !categoryTaken && !themeTaken) {
    return { ok: true, value: { category, maximum: cents, theme } };
  }
  return {
    ok: false,
    errors: {
      category: categoryTaken ? 'This category already has a budget.' : undefined,
      maximum: cents === null ? AMOUNT_ERROR : undefined,
      theme: themeTaken ? 'Another budget already uses this theme.' : undefined,
    },
  };
}
