import { formatMoney } from './domain/money';
import type { Currency, Group, Member, Minor, NumberFormat } from './domain/types';

const UNKNOWN: Member = { id: '', name: 'Unknown member', color: '#94A3B8', isSelf: false };

/** Never fails: a row must still render if a member is missing from the data */
export const memberOf = (group: Group, id: string): Member =>
  group.members.find((member) => member.id === id) ?? UNKNOWN;

/**
 * "Jordan Park paid you $216.46", "You paid Taylor Kim $3.03", "Sam Rivera paid Taylor Kim $315.09".
 * The words say the direction, so it never depends on an arrow or a color.
 */
export function paidSentence(
  from: Member,
  to: Member,
  amount: Minor,
  currency: Currency,
  format: NumberFormat = 'en-US',
): string {
  const money = formatMoney(amount, currency, format);
  if (to.isSelf) return `${from.name} paid you ${money}`;
  if (from.isSelf) return `You paid ${to.name} ${money}`;
  return `${from.name} paid ${to.name} ${money}`;
}
