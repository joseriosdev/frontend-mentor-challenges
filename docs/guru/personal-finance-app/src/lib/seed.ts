import rawData from '../data/data.json';
import { CATEGORIES, THEMES } from './constants';
import { dayOf } from './dates';
import { toCents } from './money';
import type { Category, FinanceState, ThemeId, Transaction } from './types';

type RawData = typeof rawData;

// A bad data file is a developer mistake, so these fail loudly instead of guessing.
function toCategory(name: string): Category {
  const category = CATEGORIES.find((known) => known === name);
  if (!category) throw new Error(`data.json: unknown category "${name}"`);
  return category;
}

function toTheme(hex: string): ThemeId {
  const theme = THEMES.find(({ color }) => color.toLowerCase() === hex.toLowerCase());
  if (!theme) throw new Error(`data.json: unknown theme color "${hex}"`);
  return theme.id;
}

/** data.json → trusted app data: dollars become cents, hex colors become theme ids. */
export function buildSeed(raw: RawData) {
  const transactions: readonly Transaction[] = raw.transactions.map((transaction, index) => ({
    ...transaction,
    id: `transaction-${index + 1}`,
    category: toCategory(transaction.category),
    amount: toCents(transaction.amount),
  }));

  const initialState: FinanceState = {
    balance: toCents(raw.balance.current),
    budgets: raw.budgets.map(({ category, maximum, theme }) => ({
      category: toCategory(category),
      maximum: toCents(maximum),
      theme: toTheme(theme),
    })),
    pots: raw.pots.map(({ name, target, total, theme }, index) => ({
      id: `pot-${index + 1}`,
      name,
      target: toCents(target),
      total: toCents(total),
      theme: toTheme(theme),
    })),
  };

  // The app's "today" is the newest day in the data, not the clock
  const today = transactions
    .map(({ date }) => dayOf(date))
    .reduce((newest, day) => (day > newest ? day : newest), '');

  return {
    transactions,
    initialState,
    today,
    income: toCents(raw.balance.income),
    expenses: toCents(raw.balance.expenses),
  };
}

export const { transactions, initialState, today: TODAY, income, expenses } = buildSeed(rawData);
