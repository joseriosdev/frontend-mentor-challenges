import { memberBalances, type MemberBalance } from './balances';
import { formatMoney } from './money';
import { crossRate, toBase, type UsdRates } from './rates';
import { withBaseAmounts } from './splits';
import { err, ok, PRESET_CATEGORIES, type Currency, type CustomCategory, type Group, type Ledger, type Member, type NumberFormat, type Result } from './types';

/** New members take the next color nobody in the group uses yet */
export const MEMBER_COLORS = [
  '#6366F1', '#F59E0B', '#EC4899', '#14B8A6', '#8B5CF6', '#F97316',
  '#06B6D4', '#10B981', '#F43F5E', '#A855F7', '#EF4444', '#3B82F6',
] as const;

export function nextMemberColor(members: readonly Pick<Member, 'color'>[]): string {
  const used = new Set(members.map(({ color }) => color.toUpperCase()));
  return MEMBER_COLORS.find((color) => !used.has(color)) ?? MEMBER_COLORS[members.length % MEMBER_COLORS.length];
}

export const NAME_MAX = 60;
export const DESCRIPTION_MAX = 200;

export type TextError = 'empty' | 'tooLong' | 'taken' | 'invalidEmail';

const same = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

function checkName(name: string, taken: readonly string[]): Result<string, TextError> {
  const trimmed = name.trim();
  if (trimmed === '') return err('empty');
  if (trimmed.length > NAME_MAX) return err('tooLong');
  if (taken.some((other) => same(other, trimmed))) return err('taken');
  return ok(trimmed);
}

export const checkGroupName = (name: string): Result<string, TextError> => checkName(name, []);

/** Two members with one name would make every sentence ambiguous: "Sam paid Sam" */
export const checkMemberName = (name: string, members: readonly Member[], exceptId?: string) =>
  checkName(name, members.filter(({ id, removedAt }) => id !== exceptId && !removedAt).map(({ name: n }) => n));

/** A custom category can't copy a preset one either: the filters would show it twice */
export const checkCategoryName = (name: string, categories: readonly CustomCategory[], exceptId?: string) =>
  checkName(name, [...PRESET_CATEGORIES, ...categories.filter(({ id }) => id !== exceptId).map(({ name: n }) => n)]);

/** Optional. Only the shape is checked: nothing is ever sent to it. */
export function checkEmail(email: string): Result<string | undefined, TextError> {
  const trimmed = email.trim();
  if (trimmed === '') return ok(undefined);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? ok(trimmed) : err('invalidEmail');
}

export function textErrorText(error: TextError, what: 'name' | 'group name' | 'category'): string {
  switch (error) {
    case 'empty':
      return `Enter a ${what}.`;
    case 'tooLong':
      return `Keep it under ${NAME_MAX} characters.`;
    case 'taken':
      return what === 'category' ? 'There is already a category with that name.' : 'Someone in this group already has that name.';
    case 'invalidEmail':
      return 'Enter an email like name@example.com, or leave it empty.';
  }
}

// ---- Removing a member ---------------------------------------------------------------------

export type RemovalError = { kind: 'self' } | { kind: 'hasBalance'; net: number };

/**
 * `delete`: nobody will miss the member, they appear nowhere. `archive`: they are in past
 * expenses or payments, so they stay there, but are no longer offered for new ones. Only a
 * member at exactly 0 can go: their debts would otherwise vanish with them.
 */
export function memberRemoval(memberId: string, group: Group, ledger: Ledger): Result<'delete' | 'archive', RemovalError> {
  const member = group.members.find(({ id }) => id === memberId);
  if (member?.isSelf) return err({ kind: 'self' });
  const net = memberBalances(group.members, ledger).find((balance) => balance.memberId === memberId)?.net ?? 0;
  if (net !== 0) return err({ kind: 'hasBalance', net });

  const inHistory =
    ledger.expenses.some(({ paidBy, splits }) => paidBy === memberId || splits.some((split) => split.memberId === memberId)) ||
    ledger.settlements.some(({ from, to }) => from === memberId || to === memberId);
  return ok(inHistory ? 'archive' : 'delete');
}

export function removalErrorText(error: RemovalError, member: Member, currency: Currency, format: NumberFormat = 'en-US'): string {
  if (error.kind === 'self') return "You can't remove yourself from your own group.";
  const amount = formatMoney(Math.abs(error.net), currency, format);
  return error.net < 0
    ? `${member.name} still owes ${amount}. Settle up first.`
    : `${member.name} is still owed ${amount}. Settle up first.`;
}

/** Removed members keep their history, but no change may leave them owing or owed */
export function removedMembersSettled(group: Group, ledger: Ledger): boolean {
  const removed = new Set(group.members.filter(({ removedAt }) => removedAt).map(({ id }) => id));
  if (removed.size === 0) return true;
  return memberBalances(group.members, ledger).every(({ memberId, net }) => !removed.has(memberId) || net === 0);
}

/** The members to offer for new expenses and payments */
export const activeMembers = (group: Group): Member[] => group.members.filter(({ removedAt }) => !removedAt);

/** A group can only be deleted once nobody owes anything: its debts would vanish with it */
export const canDeleteGroup = (balances: readonly MemberBalance[]): boolean => balances.every(({ net }) => net === 0);

// ---- Changing the group's currency ---------------------------------------------------------

/**
 * Every expense and payment converted again at today's rate, with the same functions as a
 * new expense: one rounding per amount, then the parts shared with `allocate`. So every split
 * still adds up, and the balances still sum to exactly 0. Typed rates don't carry over: they
 * were for the old currency.
 */
export function convertLedger(ledger: Ledger, to: Currency, usd: UsdRates): Ledger {
  return {
    expenses: ledger.expenses.map((expense) => {
      const rate = crossRate(usd, expense.currency, to);
      const baseAmount = toBase(expense.amount, rate, expense.currency, to);
      return {
        ...expense,
        rate,
        rateIsCustom: false,
        baseAmount,
        splits: withBaseAmounts(expense.splits, baseAmount, expense.paidBy),
      };
    }),
    settlements: ledger.settlements.map((settlement) => {
      const rate = crossRate(usd, settlement.currency, to);
      return { ...settlement, rate, baseAmount: toBase(settlement.amount, rate, settlement.currency, to) };
    }),
  };
}
