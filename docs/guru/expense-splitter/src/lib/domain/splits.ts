import { allocate } from './allocate';
import { formatMoney } from './money';
import { err, ok, type Currency, type Minor, type NumberFormat, type Result } from './types';

export interface SplitValue {
  memberId: string;
  /** exact: minor units · percent: hundredths of a percent · shares: whole number */
  value: number;
}

export type SplitInput =
  | { type: 'equal'; memberIds: string[] }
  | { type: 'exact' | 'percent' | 'shares'; values: SplitValue[] };

export interface SplitPart {
  memberId: string;
  amount: Minor;
}

export type SplitError =
  | { kind: 'noMembers' }
  | { kind: 'invalidValue' }
  /** Above 0 when money is still unassigned, below 0 when too much is */
  | { kind: 'exactMismatch'; missing: Minor }
  | { kind: 'percentMismatch'; current: number }
  | { kind: 'noShares' };

const WHOLE_PERCENT = 100_00;

export function computeSplits(
  total: Minor,
  input: SplitInput,
  payerId: string,
): Result<SplitPart[], SplitError> {
  const values =
    input.type === 'equal' ? input.memberIds.map((memberId) => ({ memberId, value: 1 })) : input.values;

  if (values.length === 0) return err({ kind: 'noMembers' });
  if (values.some(({ value }) => !Number.isSafeInteger(value) || value < 0)) {
    return err({ kind: 'invalidValue' });
  }

  const sum = values.reduce((a, { value }) => a + value, 0);

  if (input.type === 'exact') {
    if (sum !== total) return err({ kind: 'exactMismatch', missing: total - sum });
    return ok(values.map(({ memberId, value }) => ({ memberId, amount: value })));
  }
  if (input.type === 'percent' && sum !== WHOLE_PERCENT) {
    return err({ kind: 'percentMismatch', current: sum });
  }
  if (sum === 0) return err({ kind: 'noShares' });

  const amounts = allocate(
    total,
    values.map(({ value }) => value),
    values.findIndex(({ memberId }) => memberId === payerId),
  );
  return ok(values.map(({ memberId }, i) => ({ memberId, amount: amounts[i] })));
}

export function splitErrorText(error: SplitError, currency: Currency, format: NumberFormat = 'en-US'): string {
  switch (error.kind) {
    case 'noMembers':
      return 'Choose at least one member.';
    case 'invalidValue':
      return 'Every part must be 0 or more.';
    case 'exactMismatch': {
      const amount = formatMoney(Math.abs(error.missing), currency, format);
      return error.missing > 0
        ? `Amounts must add up to the total. ${amount} left to assign.`
        : `Amounts must add up to the total. ${amount} too much.`;
    }
    case 'percentMismatch': {
      const current = (error.current / 100).toLocaleString(format, { maximumFractionDigits: 2 });
      return `Percentages must add up to 100%. Currently: ${current}%.`;
    }
    case 'noShares':
      return 'At least one member needs a share.';
  }
}

/**
 * Shares the converted total between members, using their parts in the original currency
 * as weights. This way the parts add up in both currencies.
 */
export function withBaseAmounts<T extends SplitPart>(
  parts: readonly T[],
  baseAmount: Minor,
  payerId: string,
): (T & { baseAmount: Minor })[] {
  const amounts = allocate(
    baseAmount,
    parts.map((part) => part.amount),
    parts.findIndex((part) => part.memberId === payerId),
  );
  return parts.map((part, i) => ({ ...part, baseAmount: amounts[i] }));
}
