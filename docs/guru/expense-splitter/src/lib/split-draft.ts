import { decimalsOf, parseAmount, toInputText } from './domain/money';
import type { SplitInput } from './domain/splits';
import type { Currency, NumberFormat, SplitType } from './domain/types';

/**
 * What the split part of the form holds while someone types: text, because "12." or "" are
 * fine to have on screen but aren't numbers yet. `readSplit` turns it into a SplitInput, which
 * is the only thing the money functions ever see.
 */
export interface SplitDraft {
  type: SplitType;
  /** Equally: who shares it */
  included: string[];
  /** Amounts or percentages, as typed, by member */
  texts: Record<string, string>;
  /** Shares, by member: a stepper, so always a whole number */
  shares: Record<string, number>;
}

/** Percentages are read like an amount with 2 decimals: 33.34% → 3334 hundredths */
const PERCENT_AS: Currency = 'USD';

/** An empty field or a typed zero means 0: both are allowed for one person's part */
function readPart(text: string, currency: Currency, format: NumberFormat): number | null {
  if (/^[\s0.,]*$/.test(text)) return 0;
  const parsed = parseAmount(text, currency, format);
  return parsed.ok ? parsed.value : null;
}

/** `invalid` lists the members whose text isn't a number, so their field can say so */
export function readSplit(
  draft: SplitDraft,
  memberIds: readonly string[],
  currency: Currency,
  format: NumberFormat,
): { input: SplitInput; invalid: string[] } {
  if (draft.type === 'equal') {
    return { input: { type: 'equal', memberIds: memberIds.filter((id) => draft.included.includes(id)) }, invalid: [] };
  }
  if (draft.type === 'shares') {
    const values = memberIds.map((memberId) => ({ memberId, value: draft.shares[memberId] ?? 0 }));
    return { input: { type: 'shares', values }, invalid: [] };
  }
  const as = draft.type === 'percent' ? PERCENT_AS : currency;
  const invalid: string[] = [];
  const values = memberIds.map((memberId) => {
    const value = readPart(draft.texts[memberId] ?? '', as, format);
    if (value === null) invalid.push(memberId);
    // NaN makes computeSplits refuse the split until the text is fixed
    return { memberId, value: value ?? Number.NaN };
  });
  return { input: { type: draft.type, values }, invalid };
}

/** The other way: a split shown as text again, after switching types or to edit an expense */
export function toDraft(input: SplitInput, currency: Currency, format: NumberFormat, base: SplitDraft): SplitDraft {
  if (input.type === 'equal') return { ...base, type: 'equal', included: input.memberIds };
  if (input.type === 'shares') {
    return { ...base, type: 'shares', shares: Object.fromEntries(input.values.map(({ memberId, value }) => [memberId, value])) };
  }
  const decimals = input.type === 'percent' ? 2 : decimalsOf(currency);
  const text = (value: number) => {
    if (value === 0) return '';
    const typed = toInputText(value, decimals, format);
    // 25.00% reads better as 25%: only zeros after the separator go, so 30 stays 30
    return input.type === 'percent' ? typed.replace(/([.,]\d*?)0+$/, '$1').replace(/[.,]$/, '') : typed;
  };
  return {
    ...base,
    type: input.type,
    texts: Object.fromEntries(input.values.map(({ memberId, value }) => [memberId, text(value)])),
  };
}
