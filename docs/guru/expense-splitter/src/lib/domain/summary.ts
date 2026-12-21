import { isSettled, memberBalances } from './balances';
import type { Currency, GroupData, Member, Minor } from './types';

/** What the groups overview needs, without the expenses themselves */
export interface GroupSummary {
  id: string;
  name: string;
  description: string;
  currency: Currency;
  members: Member[];
  expenseCount: number;
  total: Minor;
  /** Your balance: above 0 you are owed, below 0 you owe */
  net: Minor;
  /** True when nobody in the group owes anything, not only you */
  settled: boolean;
}

export function summarize({ group, ledger }: GroupData): GroupSummary {
  const balances = memberBalances(group.members, ledger);
  const self = group.members.find((member) => member.isSelf);
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    currency: group.currency,
    // The card shows who is in the group now
    members: group.members.filter(({ removedAt }) => !removedAt),
    expenseCount: ledger.expenses.length,
    total: ledger.expenses.reduce((sum, { baseAmount }) => sum + baseAmount, 0),
    net: balances.find(({ memberId }) => memberId === self?.id)?.net ?? 0,
    settled: isSettled(balances),
  };
}

/** Your overall balance, one per currency: different currencies are never added together. */
export function overallBalances(groups: readonly GroupSummary[]): { currency: Currency; net: Minor }[] {
  const nets = new Map<Currency, Minor>();
  for (const { currency, net } of groups) nets.set(currency, (nets.get(currency) ?? 0) + net);
  return [...nets].map(([currency, net]) => ({ currency, net }));
}
