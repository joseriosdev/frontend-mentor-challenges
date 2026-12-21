import { queryTransactions } from './transactions';
import type { Budget, Category, Cents, Transaction } from './types';

/**
 * Money that went out in a category during a month ('2024-08'), as a positive amount.
 * Income in the category is ignored: being paid back doesn't undo the spending.
 */
export function spentByCategory(
  transactions: readonly Transaction[],
  category: Category,
  month: string,
): Cents {
  return transactions
    .filter((transaction) => transaction.category === category && transaction.amount < 0)
    .filter(({ date }) => date.startsWith(month))
    .reduce((sum, { amount }) => sum + Math.abs(amount), 0); // negating the sum would turn 0 into -0
}

/** Money spent in a month in all the categories that have a budget. */
export function totalSpent(
  transactions: readonly Transaction[],
  budgets: readonly Budget[],
  month: string,
): Cents {
  return budgets.reduce((sum, { category }) => sum + spentByCategory(transactions, category, month), 0);
}

/** The latest three transactions of a category, from any month. */
export function latestFor(transactions: readonly Transaction[], category: Category): Transaction[] {
  return queryTransactions(transactions, { search: '', sort: 'latest', category }).slice(0, 3);
}

/** Each budget's arc, as fractions of the full circle: its share of the total maximum. */
export function donutSegments(budgets: readonly Budget[]) {
  const total = budgets.reduce((sum, { maximum }) => sum + maximum, 0);
  let before = 0;
  return budgets.map(({ category, theme, maximum }) => {
    const segment = { category, theme, start: before / total, length: maximum / total };
    before += maximum;
    return segment;
  });
}
