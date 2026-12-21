import { dayOf } from './dates';
import type { ListQuery, SortId, Transaction } from './types';

type Compare = (a: Transaction, b: Transaction) => number;

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// Dates compare by day only. Array sort is stable, so within a day the data keeps its order.
const COMPARE: Record<SortId, Compare> = {
  latest: (a, b) => compareText(dayOf(b.date), dayOf(a.date)),
  oldest: (a, b) => compareText(dayOf(a.date), dayOf(b.date)),
  'a-to-z': (a, b) => a.name.localeCompare(b.name),
  'z-to-a': (a, b) => b.name.localeCompare(a.name),
  highest: (a, b) => b.amount - a.amount,
  lowest: (a, b) => a.amount - b.amount,
};

/** Filters by category, then by name, then sorts. Never changes the list it receives. */
export function queryTransactions(
  list: readonly Transaction[],
  { search, sort, category }: Omit<ListQuery, 'page'>,
): Transaction[] {
  const text = search.trim().toLowerCase();
  return list
    .filter((transaction) => category === null || transaction.category === category)
    .filter((transaction) => transaction.name.toLowerCase().includes(text))
    .sort(COMPARE[sort]);
}

/** One page of a list. The page is clamped, so page 99 is the last page. */
export function paginate<T>(list: readonly T[], page: number, size: number) {
  const pageCount = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(1, page), pageCount);
  return { items: list.slice((current - 1) * size, current * size), page: current, pageCount };
}

/** The short page list for phones, at most four slots: 1 2 … 5, … 3 … or 1 … 4 5. */
export function pageWindow(page: number, pageCount: number): (number | 'gap')[] {
  if (pageCount <= 4) return Array.from({ length: pageCount }, (_, index) => index + 1);
  if (page <= 2) return [1, 2, 'gap', pageCount];
  if (page >= pageCount - 1) return [1, 'gap', pageCount - 1, pageCount];
  return ['gap', page, 'gap'];
}
