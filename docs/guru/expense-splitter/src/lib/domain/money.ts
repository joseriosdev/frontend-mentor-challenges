import { err, ok, type Currency, type Minor, type NumberFormat, type Result } from './types';

interface CurrencyInfo {
  decimals: 0 | 2;
  /** Spoken names: one, many, one hundredth, many hundredths */
  unit: string;
  units: string;
  part?: string;
  parts?: string;
}

const hundredths = (unit: string, units: string, part = 'cent', parts = 'cents'): CurrencyInfo => ({
  decimals: 2, unit, units, part, parts,
});

export const CURRENCY_INFO: Record<Currency, CurrencyInfo> = {
  USD: hundredths('dollar', 'dollars'),
  EUR: hundredths('euro', 'euros'),
  GBP: hundredths('pound', 'pounds', 'penny', 'pence'),
  JPY: { decimals: 0, unit: 'yen', units: 'yen' },
  CAD: hundredths('Canadian dollar', 'Canadian dollars'),
  AUD: hundredths('Australian dollar', 'Australian dollars'),
  CHF: hundredths('Swiss franc', 'Swiss francs', 'centime', 'centimes'),
  CNY: hundredths('yuan', 'yuan', 'fen', 'fen'),
  INR: hundredths('rupee', 'rupees', 'paisa', 'paise'),
  MXN: hundredths('Mexican peso', 'Mexican pesos', 'centavo', 'centavos'),
  BRL: hundredths('Brazilian real', 'Brazilian reais', 'centavo', 'centavos'),
  KRW: { decimals: 0, unit: 'won', units: 'won' },
  NZD: hundredths('New Zealand dollar', 'New Zealand dollars'),
  SEK: hundredths('Swedish krona', 'Swedish kronor', 'öre', 'öre'),
  SGD: hundredths('Singapore dollar', 'Singapore dollars'),
  THB: hundredths('baht', 'baht', 'satang', 'satang'),
};

export const decimalsOf = (currency: Currency): number => CURRENCY_INFO[currency].decimals;

const MAX_UNITS = 999_999_999;

export type AmountError = 'empty' | 'notANumber' | 'notPositive' | 'tooManyDecimals' | 'tooLarge';

/** `group` is a character class: French uses several kinds of space. */
const SEPARATORS: Record<NumberFormat, { group: string; decimal: string }> = {
  'en-US': { group: ',', decimal: '.' },
  'de-DE': { group: '.', decimal: ',' },
  'fr-FR': { group: '\\s', decimal: ',' },
};

/** The decimal separator of a number format: what a typed rate or percentage uses */
export const decimalSeparator = (format: NumberFormat): '.' | ',' => (SEPARATORS[format].decimal === ',' ? ',' : '.');

/** Reads what a person typed. The digits are used as text, so no decimal number ever exists. */
export function parseAmount(
  text: string,
  currency: Currency,
  format: NumberFormat = 'en-US',
): Result<Minor, AmountError> {
  const typed = text.trim();
  if (typed === '') return err('empty');

  const { group, decimal } = SEPARATORS[format];
  // Groups must have three digits, so "1,50" is an error in en-US and never becomes 150
  const pattern = new RegExp(`^([-−]?)(\\d{1,3}(?:[${group}]\\d{3})+|\\d*)(?:[${decimal}](\\d*))?$`);
  const match = pattern.exec(typed);
  if (!match || !/\d/.test(typed)) return err('notANumber');

  const [, sign, whole = '', fraction = ''] = match;
  if (sign) return err('notPositive');

  const decimals = decimalsOf(currency);
  if (fraction.length > decimals) return err('tooManyDecimals');

  const units = whole.replace(/\D/g, '');
  if (Number(units) > MAX_UNITS) return err('tooLarge');

  const minor = Number(units + fraction.padEnd(decimals, '0'));
  return minor === 0 ? err('notPositive') : ok(minor);
}

export function amountErrorText(error: AmountError, currency: Currency): string {
  switch (error) {
    case 'empty':
      return 'Enter an amount.';
    case 'notANumber':
      return decimalsOf(currency) === 0 ? 'Enter a whole number, like 1500.' : 'Enter a number, like 45.00.';
    case 'notPositive':
      return 'Enter an amount above 0.';
    case 'tooManyDecimals':
      return decimalsOf(currency) === 0
        ? `${currency} amounts have no decimals.`
        : `${currency} amounts have at most ${decimalsOf(currency)} decimals.`;
    case 'tooLarge':
      return 'That amount is too large.';
  }
}

const formatters = new Map<string, Intl.NumberFormat>();

/** Building an Intl.NumberFormat is slow and lists need hundreds, so each one is kept. */
function formatterFor(currency: Currency, format: NumberFormat): Intl.NumberFormat {
  const key = `${format} ${currency}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    const digits = decimalsOf(currency);
    formatter = new Intl.NumberFormat(format, {
      style: 'currency',
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    formatters.set(key, formatter);
  }
  return formatter;
}

export function formatMoney(amount: Minor, currency: Currency, format: NumberFormat = 'en-US'): string {
  return formatterFor(currency, format).format(amount / 10 ** decimalsOf(currency));
}

/** `+$216.46`, `-$45.00`, and `$0.00` without a sign */
export function formatSigned(amount: Minor, currency: Currency, format: NumberFormat = 'en-US'): string {
  return (amount > 0 ? '+' : '') + formatMoney(amount, currency, format);
}

/** A balance in words, for screen readers: the sign alone is easy to miss when listening */
export function spokenBalance(net: Minor, currency: Currency): string {
  if (net === 0) return 'you are settled up';
  return `${net > 0 ? 'you are owed' : 'you owe'} ${spokenMoney(net, currency)}`;
}

/** For screen readers: "216 dollars and 46 cents". The sign is left to the sentence around it. */
export function spokenMoney(amount: Minor, currency: Currency): string {
  const info = CURRENCY_INFO[currency];
  const scale = 10 ** info.decimals;
  const units = Math.floor(Math.abs(amount) / scale);
  const parts = Math.abs(amount) % scale;

  const spokenUnits = `${units.toLocaleString('en-US')} ${units === 1 ? info.unit : info.units}`;
  if (parts === 0) return spokenUnits;
  const spokenParts = `${parts} ${parts === 1 ? info.part : info.parts}`;
  return units === 0 ? spokenParts : `${spokenUnits} and ${spokenParts}`;
}

/**
 * An integer back into the text a person would type: `1500` cents → `15.00`, or `15,00` with
 * the de-DE format. No grouping, so `parseAmount` reads it back to the same integer.
 */
export function toInputText(minor: Minor, decimals: number, format: NumberFormat = 'en-US'): string {
  if (decimals === 0) return String(minor);
  const text = (minor / 10 ** decimals).toFixed(decimals);
  return text.replace('.', SEPARATORS[format].decimal);
}
