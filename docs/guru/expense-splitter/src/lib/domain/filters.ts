import type { CategoryRef, Day, Expense, Ledger, Settlement } from './types';

/** Who the member filter means: anything they paid or were part of, only what they paid, or only their shares */
export const MEMBER_ROLES = ['any', 'paid', 'included'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export interface TimelineFilters {
  /** Preset names or custom category ids. Empty means every category. */
  categories: string[];
  from?: Day;
  to?: Day;
  member?: string;
  role: MemberRole;
}

export const NO_FILTERS: TimelineFilters = { categories: [], role: 'any' };

/** One text per category, the same for presets and custom ones, so it fits in a URL */
export const categoryKey = (ref: CategoryRef): string => (ref.kind === 'preset' ? ref.name : ref.id);

export const hasFilters = (filters: TimelineFilters): boolean =>
  filters.categories.length > 0 || !!filters.from || !!filters.to || !!filters.member;

const inRange = (day: Day, { from, to }: TimelineFilters) => (!from || day >= from) && (!to || day <= to);

function expenseMatches(expense: Expense, filters: TimelineFilters): boolean {
  if (filters.categories.length > 0 && !filters.categories.includes(categoryKey(expense.category))) return false;
  if (!inRange(expense.spentOn, filters)) return false;
  const { member, role } = filters;
  if (!member) return true;
  const paid = expense.paidBy === member;
  const included = expense.splits.some(({ memberId, amount }) => memberId === member && amount > 0);
  return role === 'paid' ? paid : role === 'included' ? included : paid || included;
}

function settlementMatches(settlement: Settlement, filters: TimelineFilters): boolean {
  // A payment has no category: filtering by category is a question about expenses only
  if (filters.categories.length > 0) return false;
  if (!inRange(settlement.paidOn, filters)) return false;
  const { member, role } = filters;
  if (!member) return true;
  const paid = settlement.from === member;
  const received = settlement.to === member;
  return role === 'paid' ? paid : role === 'included' ? received : paid || received;
}

/** Every filter must match: they combine with AND */
export function filterTimeline(ledger: Ledger, filters: TimelineFilters): Ledger {
  if (!hasFilters(filters)) return ledger;
  return {
    expenses: ledger.expenses.filter((expense) => expenseMatches(expense, filters)),
    settlements: ledger.settlements.filter((settlement) => settlementMatches(settlement, filters)),
  };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** "2024-02-30" has the right shape but no such day: Date moves it to March, so it won't round-trip */
const isDay = (text: string | null): text is Day =>
  text !== null && DAY.test(text) && new Date(`${text}T00:00:00Z`).toISOString().startsWith(text);

/**
 * Parse, don't validate: whatever the address holds becomes valid filters. Unknown values are
 * dropped, not reported, because a hand-edited or old link should still open the page.
 */
export function parseFilters(params: URLSearchParams): TimelineFilters {
  const from = params.get('from');
  const to = params.get('to');
  const member = params.get('member') || undefined;
  const role = MEMBER_ROLES.find((known) => known === params.get('role')) ?? 'any';
  return {
    categories: [...new Set(params.getAll('category').filter(Boolean))],
    ...(isDay(from) && { from }),
    ...(isDay(to) && { to }),
    ...(member && { member }),
    role: member ? role : 'any',
  };
}

/** The canonical query: fixed order, defaults left out, so one set of filters has one address */
export function filtersToQuery(filters: TimelineFilters): string {
  const params = new URLSearchParams();
  for (const category of filters.categories) params.append('category', category);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.member) {
    params.set('member', filters.member);
    if (filters.role !== 'any') params.set('role', filters.role);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}
