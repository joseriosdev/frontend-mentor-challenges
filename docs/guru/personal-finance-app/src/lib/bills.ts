import { dayOf } from './dates';
import type { Bill, BillStatus, Cents, ListQuery, SortId, Transaction } from './types';

const DUE_SOON_DAYS = 5;

function dayOfMonth(day: string): number {
  return Number(day.slice(8, 10));
}

function statusOf(lastPaid: string, today: string): BillStatus {
  // Same 'YYYY-MM': this month's payment is already made
  if (lastPaid.slice(0, 7) === today.slice(0, 7)) return 'paid';

  const daysLeft = dayOfMonth(lastPaid) - dayOfMonth(today);
  return daysLeft >= 1 && daysLeft <= DUE_SOON_DAYS ? 'due-soon' : 'upcoming';
}

/** One bill per vendor, from its latest recurring transaction. Today is a UTC day: '2024-08-19'. */
export function buildBills(transactions: readonly Transaction[], today: string): Bill[] {
  const latest = new Map<string, Transaction>();
  for (const transaction of transactions) {
    if (!transaction.recurring) continue;
    const known = latest.get(transaction.name);
    // ISO dates sort correctly as text
    if (!known || transaction.date > known.date) latest.set(transaction.name, transaction);
  }

  return [...latest.values()].map(({ id, avatar, name, date, amount }) => ({
    id,
    avatar,
    name,
    amount: Math.abs(amount),
    day: dayOfMonth(dayOf(date)),
    status: statusOf(dayOf(date), today),
  }));
}

function totalOf(bills: readonly Bill[]): { count: number; amount: Cents } {
  return { count: bills.length, amount: bills.reduce((sum, { amount }) => sum + amount, 0) };
}

/** Counts and totals. "Upcoming" is every unpaid bill, so it includes the ones due soon. */
export function summariseBills(bills: readonly Bill[]) {
  return {
    total: totalOf(bills),
    paid: totalOf(bills.filter(({ status }) => status === 'paid')),
    upcoming: totalOf(bills.filter(({ status }) => status !== 'paid')),
    dueSoon: totalOf(bills.filter(({ status }) => status === 'due-soon')),
  };
}

// Unlike transactions, "Latest" is the earliest day of the month first
const COMPARE: Record<SortId, (a: Bill, b: Bill) => number> = {
  latest: (a, b) => a.day - b.day,
  oldest: (a, b) => b.day - a.day,
  'a-to-z': (a, b) => a.name.localeCompare(b.name),
  'z-to-a': (a, b) => b.name.localeCompare(a.name),
  highest: (a, b) => b.amount - a.amount,
  lowest: (a, b) => a.amount - b.amount,
};

/** Filters by name, then sorts. Never changes the list it receives. */
export function queryBills(
  bills: readonly Bill[],
  { search, sort }: Pick<ListQuery, 'search' | 'sort'>,
): Bill[] {
  const text = search.trim().toLowerCase();
  return bills.filter(({ name }) => name.toLowerCase().includes(text)).sort(COMPARE[sort]);
}
