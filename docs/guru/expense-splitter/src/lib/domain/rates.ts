import { decimalsOf } from './money';
import { CURRENCIES, err, ok, type Currency, type Minor, type Result } from './types';

/** How many units of each currency one US dollar buys */
export type UsdRates = Record<Currency, number>;

export interface RatesTable {
  usd: UsdRates;
  /** Unix milliseconds, from the service */
  updatedAt: number;
  nextUpdateAt: number;
}

/** One table is enough for every pair: go through the dollar. */
export const crossRate = (usd: UsdRates, from: Currency, to: Currency): number =>
  from === to ? 1 : usd[to] / usd[from];

/**
 * Converts once and rounds once, half up.
 *
 * The rate is read as 15 decimal digits and the rest is integer math. With floats, ¥275 at
 * 0.0062 gives 170.49999 cents instead of 170.5, and rounds the wrong way.
 */
export function toBase(amount: Minor, rate: number, from: Currency, to: Currency): Minor {
  const [mantissa, exponent] = rate.toExponential(14).split('e');
  const digits = BigInt(mantissa.replace('.', ''));
  // Power of ten still to apply: the rate's own, plus the difference in decimals
  const power = Number(exponent) - 14 + decimalsOf(to) - decimalsOf(from);

  const product = BigInt(amount) * digits;
  if (power >= 0) return Number(product * 10n ** BigInt(power));
  const divisor = 10n ** BigInt(-power);
  return Number((2n * product + divisor) / (2n * divisor));
}

/** `1 JPY = 0.0067 USD`: up to 6 significant digits, enough for any rate a person types */
export const formatRate = (rate: number, from: Currency, to: Currency): string =>
  `1 ${from} = ${rate.toLocaleString('en-US', { maximumSignificantDigits: 6 })} ${to}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Checks the answer of open.er-api.com before anything trusts it. */
export function parseRates(data: unknown): Result<RatesTable, 'invalidRates'> {
  if (!isRecord(data) || data.result !== 'success' || !isRecord(data.rates)) return err('invalidRates');

  const { time_last_update_unix: updated, time_next_update_unix: next } = data;
  if (typeof updated !== 'number' || typeof next !== 'number') return err('invalidRates');

  const usd: Partial<UsdRates> = {};
  for (const currency of CURRENCIES) {
    const rate = data.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) return err('invalidRates');
    usd[currency] = rate;
  }
  return ok({ usd: usd as UsdRates, updatedAt: updated * 1000, nextUpdateAt: next * 1000 });
}
