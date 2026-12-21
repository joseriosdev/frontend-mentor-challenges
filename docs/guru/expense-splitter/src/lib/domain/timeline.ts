import type { Day, Expense, Ledger, Settlement } from './types';

export type TimelineEntry =
  | { kind: 'expense'; id: string; day: Day; createdAt: string; expense: Expense }
  | { kind: 'settlement'; id: string; day: Day; createdAt: string; settlement: Settlement };

/**
 * Expenses and payments in one list, newest first. Ordered by calendar day, then by the full
 * timestamp, so two things on the same day keep the order in which they happened.
 */
export function toTimeline({ expenses, settlements }: Ledger): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    ...expenses.map((expense) => ({
      kind: 'expense' as const,
      id: expense.id,
      day: expense.spentOn,
      createdAt: expense.createdAt,
      expense,
    })),
    ...settlements.map((settlement) => ({
      kind: 'settlement' as const,
      id: settlement.id,
      day: settlement.paidOn,
      createdAt: settlement.createdAt,
      settlement,
    })),
  ];
  // Both are ISO text, so comparing them as text compares them as dates
  const newestFirst = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
  return entries.toSorted((a, b) => newestFirst(a.day, b.day) || newestFirst(a.createdAt, b.createdAt));
}
