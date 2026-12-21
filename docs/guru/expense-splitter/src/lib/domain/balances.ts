import type { Ledger, Member, Minor } from './types';

export interface MemberBalance {
  memberId: string;
  /** Expenses this member paid for */
  paid: Minor;
  /** This member's part of all expenses */
  share: Minor;
  /** Above 0: is owed. Below 0: owes. */
  net: Minor;
}

export interface Debt {
  from: string;
  to: string;
  amount: Minor;
}

/**
 * net = paid − share + payments made − payments received, in the group's currency.
 * Everything is an integer and every split sums to its total, so the nets sum to exactly 0.
 */
export function memberBalances(members: readonly Member[], ledger: Ledger): MemberBalance[] {
  const balances = new Map<string, MemberBalance>(
    members.map(({ id }) => [id, { memberId: id, paid: 0, share: 0, net: 0 }]),
  );
  const of = (memberId: string): MemberBalance => {
    const balance = balances.get(memberId);
    if (!balance) throw new Error(`Unknown member: ${memberId}`);
    return balance;
  };

  for (const expense of ledger.expenses) {
    const payer = of(expense.paidBy);
    payer.paid += expense.baseAmount;
    payer.net += expense.baseAmount;
    for (const split of expense.splits) {
      const member = of(split.memberId);
      member.share += split.baseAmount;
      member.net -= split.baseAmount;
    }
  }
  for (const settlement of ledger.settlements) {
    of(settlement.from).net += settlement.baseAmount;
    of(settlement.to).net -= settlement.baseAmount;
  }
  return [...balances.values()];
}

/** Who owes whom from the expenses themselves, one debt per pair at most. */
export function directDebts(members: readonly Member[], ledger: Ledger): Debt[] {
  const owed = new Map<string, Minor>();
  const key = (from: string, to: string) => JSON.stringify([from, to]);
  const add = (from: string, to: string, amount: Minor) =>
    owed.set(key(from, to), (owed.get(key(from, to)) ?? 0) + amount);

  for (const { paidBy, splits } of ledger.expenses) {
    for (const split of splits) add(split.memberId, paidBy, split.baseAmount);
  }
  // A payment lowers the debt; paying more than was owed turns it around
  for (const { from, to, baseAmount } of ledger.settlements) add(from, to, -baseAmount);

  const debts: Debt[] = [];
  members.forEach(({ id: a }, i) => {
    for (const { id: b } of members.slice(i + 1)) {
      const net = (owed.get(key(a, b)) ?? 0) - (owed.get(key(b, a)) ?? 0);
      if (net > 0) debts.push({ from: a, to: b, amount: net });
      if (net < 0) debts.push({ from: b, to: a, amount: -net });
    }
  });
  return debts;
}

export interface DebtSource {
  kind: 'expense' | 'settlement';
  id: string;
  /** The expense's description, or null for a payment */
  description: string | null;
  day: string;
  /** Above 0 makes `from` owe `to` more, below 0 less. They sum to the direct debt. */
  amount: Minor;
}

/** The expenses and payments behind one direct debt, so a person can check it */
export function debtSources(from: string, to: string, ledger: Ledger): DebtSource[] {
  const sources: DebtSource[] = [];
  for (const { id, description, spentOn, paidBy, splits } of ledger.expenses) {
    // `from`'s share of what `to` paid, minus `to`'s share of what `from` paid
    const sign = paidBy === to ? 1 : paidBy === from ? -1 : 0;
    const other = sign === 1 ? from : to;
    const split = sign === 0 ? undefined : splits.find(({ memberId }) => memberId === other);
    if (split && split.baseAmount > 0) {
      sources.push({ kind: 'expense', id, description, day: spentOn, amount: sign * split.baseAmount });
    }
  }
  for (const settlement of ledger.settlements) {
    const sign = settlement.from === from && settlement.to === to ? -1 : settlement.from === to && settlement.to === from ? 1 : 0;
    if (sign !== 0) {
      sources.push({
        kind: 'settlement',
        id: settlement.id,
        description: null,
        day: settlement.paidOn,
        amount: sign * settlement.baseAmount,
      });
    }
  }
  return sources;
}

/** Settled means every net is 0. Direct debts can still form circles, which cancel out. */
export const isSettled = (balances: readonly MemberBalance[]): boolean =>
  balances.every(({ net }) => net === 0);

/**
 * The most that `from` can pay `to`: the direct debt, or what a simplified payment could
 * reach, whichever is larger. 0 means there is nothing to pay.
 */
export function maxPayment(
  from: string,
  to: string,
  balances: readonly MemberBalance[],
  debts: readonly Debt[],
): Minor {
  const netOf = (id: string) => balances.find(({ memberId }) => memberId === id)?.net ?? 0;
  const direct = debts.find((debt) => debt.from === from && debt.to === to)?.amount ?? 0;
  return Math.max(0, direct, Math.min(-netOf(from), netOf(to)));
}
