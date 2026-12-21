import type { Debt } from './balances';
import type { Minor } from './types';

export interface Net {
  memberId: string;
  net: Minor;
}

/** The exact search doubles with each member: 15 is instant, 25 would not be. */
const EXACT_LIMIT = 15;

/**
 * The fewest payments that bring every net to 0.
 *
 * A group of n people needs n − 1 payments, unless it divides into smaller groups that
 * each sum to 0: every such group saves one. So the minimum is `members − groups`, and the
 * real problem is finding the most groups.
 */
export function simplifyDebts(balances: readonly Net[]): Debt[] {
  const open = balances.filter(({ net }) => net !== 0).map(({ memberId, net }) => ({ memberId, net }));
  if (open.length === 0) return [];

  const groups = open.length <= EXACT_LIMIT ? zeroSumGroups(open) : [open];
  return groups.flatMap(settleGroup).toSorted((a, b) => b.amount - a.amount);
}

/**
 * Dynamic programming over subsets. A bitmask stands for a set of members, and best[mask]
 * is the most zero-sum groups found when adding its members one at a time: each time the
 * running sum touches 0, a group is complete.
 */
function zeroSumGroups(open: Net[]): Net[][] {
  const size = 1 << open.length;
  const sum = new Float64Array(size);
  const best = new Uint8Array(size);
  /** The member added last on the best way to this set */
  const last = new Uint8Array(size);

  for (let mask = 1; mask < size; mask++) {
    const lowest = 31 - Math.clz32(mask & -mask);
    sum[mask] = sum[mask & (mask - 1)] + open[lowest].net;

    let most = -1;
    for (let i = 0; i < open.length; i++) {
      if (!(mask & (1 << i))) continue;
      const before = best[mask ^ (1 << i)];
      if (before > most) {
        most = before;
        last[mask] = i;
      }
    }
    best[mask] = most + (sum[mask] === 0 ? 1 : 0);
  }

  // Walk back from the full set: every set that sums to 0 closes a group
  const groups: Net[][] = [];
  let group: number[] = [];
  for (let mask = size - 1; mask > 0; mask ^= 1 << last[mask]) {
    if (sum[mask] === 0 && group.length > 0) {
      groups.push(membersOf(group, open));
      group = [];
    }
    group.push(last[mask]);
  }
  groups.push(membersOf(group, open));
  return groups;
}

const membersOf = (indexes: number[], open: Net[]): Net[] =>
  indexes.toSorted((a, b) => a - b).map((i) => open[i]);

/** Largest debtor pays largest creditor, until nobody owes. Ties follow member order. */
function settleGroup(group: Net[]): Debt[] {
  const left = group.map((member) => ({ ...member }));
  const debts: Debt[] = [];

  for (;;) {
    const debtor = left.reduce((a, b) => (b.net < a.net ? b : a));
    const creditor = left.reduce((a, b) => (b.net > a.net ? b : a));
    if (debtor.net >= 0 || creditor.net <= 0) return debts;

    const amount = Math.min(-debtor.net, creditor.net);
    debtor.net += amount;
    creditor.net -= amount;
    debts.push({ from: debtor.memberId, to: creditor.memberId, amount });
  }
}
