import { memberBalances, type MemberBalance } from './balances';
import { formatMoney } from './money';
import { crossRate, toBase, type UsdRates } from './rates';
import { allocate } from './allocate';
import { err, ok, PRESET_CATEGORIES, type Currency, type CustomCategory, type Group, type Ledger, type Member, type Minor, type NumberFormat, type Result } from './types';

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
 * A new currency is new units for the same balances: who owes whom must not change. So the
 * amounts already in the group's currency are converted with one rate, today's, from the old
 * currency to the new one. Re-converting each ¥ or € amount from scratch would not do: today's
 * ¥ rate is not the one the ryokan was paid at, and a settled group would owe money again.
 *
 * Each amount is rounded on its own, so a few cents can drift. The parts of each expense are
 * shared with `allocate`, so they still add up, and the sum stays 0. Then anyone who was at
 * exactly 0 is put back there (see `keepZerosAtZero`): settled people stay settled, and a
 * removed member never ends up owing a cent nobody can ask them for.
 */
export function convertLedger(group: Group, ledger: Ledger, to: Currency, usd: UsdRates): Result<Ledger, 'unbalanced'> {
  const from = group.currency;
  const rate = crossRate(usd, from, to);
  // From the item's own currency to the new one, through its value in the old one. An item
  // already in the new currency keeps rate 1 only if it comes out at its own amount: the ryokan's
  // ¥120,000, worth $804 at 0.0067, is ¥121,886 at today's 151.6, and that is what it counts as.
  const rateOf = (item: { currency: Currency; rate: number; amount: Minor }, baseAmount: Minor) =>
    item.currency === to && baseAmount === item.amount ? 1 : item.currency === from ? rate : item.rate * rate;

  const converted: Ledger = {
    expenses: ledger.expenses.map((expense) => {
      const baseAmount = toBase(expense.baseAmount, rate, from, to);
      const payer = expense.splits.findIndex(({ memberId }) => memberId === expense.paidBy);
      // Weighted by the parts in the old currency; by the expense's own if those rounded to 0
      const weights = expense.splits.map((split) => (expense.baseAmount > 0 ? split.baseAmount : split.amount));
      const parts = allocate(baseAmount, weights, payer);
      return {
        ...expense,
        // Worked out from today's rate now, even if it started as one somebody typed
        rate: rateOf(expense, baseAmount),
        rateIsCustom: false,
        baseAmount,
        splits: expense.splits.map((split, i) => ({ ...split, baseAmount: parts[i] })),
      };
    }),
    settlements: ledger.settlements.map((settlement) => {
      const baseAmount = toBase(settlement.baseAmount, rate, from, to);
      return { ...settlement, rate: rateOf(settlement, baseAmount), baseAmount };
    }),
  };
  return keepZerosAtZero(group.members, ledger, converted);
}

/** One cent moved between two members through one item: `up` gains it, `down` loses it */
interface CentMove {
  up: string;
  down: string;
  apply: () => void;
}

/**
 * The cents an item can move, without breaking it. Raising an expense's total and one part
 * by a cent moves it from that member to the payer; lowering both moves it back, if the part
 * has one to give. A payment moves cents between its two people. Items at rate 1 are exact
 * (the amount is the group's amount) and are left alone.
 */
function centMoves(ledger: Ledger): CentMove[] {
  const moves: CentMove[] = [];
  for (const expense of ledger.expenses) {
    if (expense.rate === 1) continue;
    for (const split of expense.splits) {
      if (split.memberId === expense.paidBy) continue;
      moves.push({ up: expense.paidBy, down: split.memberId, apply: () => void (expense.baseAmount++, split.baseAmount++) });
      if (split.baseAmount > 0 && expense.baseAmount > 1) {
        moves.push({ up: split.memberId, down: expense.paidBy, apply: () => void (expense.baseAmount--, split.baseAmount--) });
      }
    }
  }
  for (const settlement of ledger.settlements) {
    if (settlement.rate === 1) continue;
    moves.push({ up: settlement.from, down: settlement.to, apply: () => void settlement.baseAmount++ });
    if (settlement.baseAmount > 1) moves.push({ up: settlement.to, down: settlement.from, apply: () => void settlement.baseAmount-- });
  }
  return moves;
}

/**
 * Puts back at 0 everyone who was at 0 before, one cent at a time. A cent is passed along a
 * chain of items, found breadth first, to someone who still owes or is owed (or who drifted
 * the other way): everyone in between gains and loses it, so only the two ends change. Each
 * pass brings the drift closer to 0, so it ends. `converted` is this module's own copy, so
 * changing it in place is safe.
 */
function keepZerosAtZero(members: readonly Member[], before: Ledger, converted: Ledger): Result<Ledger, 'unbalanced'> {
  const nets = (ledger: Ledger) => new Map(memberBalances(members, ledger).map(({ memberId, net }) => [memberId, net]));
  const was = nets(before);

  for (;;) {
    const now = nets(converted);
    const off = members.find(({ id }) => was.get(id) === 0 && now.get(id) !== 0);
    if (!off) return ok(converted);

    // A member above 0 hands a cent down the chain; one below 0 takes one up it
    const gives = (now.get(off.id) ?? 0) > 0;
    const isEnd = (id: string) => id !== off.id && (was.get(id) !== 0 || (gives ? (now.get(id) ?? 0) < 0 : (now.get(id) ?? 0) > 0));
    const moves = centMoves(converted);
    const via = new Map<string, CentMove[]>([[off.id, []]]);
    const queue = [off.id];
    let path: CentMove[] | null = null;
    while (queue.length > 0 && !path) {
      const id = queue.shift() as string;
      for (const move of moves) {
        const [here, next] = gives ? [move.down, move.up] : [move.up, move.down];
        if (here !== id || via.has(next)) continue;
        via.set(next, [...(via.get(id) ?? []), move]);
        if (isEnd(next)) path = via.get(next) ?? null;
        else queue.push(next);
        if (path) break;
      }
    }
    if (!path) return err('unbalanced');
    for (const move of path) move.apply();
  }
}
