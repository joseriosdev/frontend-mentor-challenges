import { maxPayment, type Debt, type MemberBalance } from './balances';
import { formatMoney } from './money';
import { err, ok, type Currency, type Minor, type NumberFormat, type Result } from './types';

export type PaymentError =
  | { kind: 'samePerson' }
  /** There is no debt in that direction */
  | { kind: 'nothingOwed' }
  | { kind: 'tooMuch'; max: Minor };

/**
 * The one rule for recording a payment, used by the form, the store and the repo: it must
 * go between two people, and never be more than `from` can owe `to`.
 */
export function checkPayment(
  from: string,
  to: string,
  amount: Minor,
  balances: readonly MemberBalance[],
  debts: readonly Debt[],
): Result<Minor, PaymentError> {
  if (from === to) return err({ kind: 'samePerson' });
  const max = maxPayment(from, to, balances, debts);
  if (max === 0) return err({ kind: 'nothingOwed' });
  if (amount > max) return err({ kind: 'tooMuch', max });
  return ok(max - amount);
}

export function paymentErrorText(
  error: PaymentError,
  names: { from: string; to: string },
  currency: Currency,
  format: NumberFormat = 'en-US',
): string {
  switch (error.kind) {
    case 'samePerson':
      return 'Choose two different people.';
    case 'nothingOwed':
      return `${names.from} ${names.from === 'You' ? "don't" : "doesn't"} owe ${names.to} anything.`;
    case 'tooMuch':
      return `That's more than is owed. The most you can record is ${formatMoney(error.max, currency, format)}.`;
  }
}
