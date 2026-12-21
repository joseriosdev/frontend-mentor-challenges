import type { Cents } from './types';

// Digits (with optional, well-placed thousands commas) and up to two decimals
const AMOUNT = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/;

/** Dollars from data.json → integer cents. Decimal dollars drift when added (0.1 + 0.2). */
export function toCents(dollars: number): Cents {
  return Math.round(dollars * 100);
}

/**
 * Text typed by the user → cents, or null when it is not a valid positive amount.
 * Reads the digits instead of multiplying: 1.15 * 100 is 114.99999999999999.
 */
export function parseAmount(text: string): Cents | null {
  const match = AMOUNT.exec(text.trim());
  if (!match) return null;

  const [, whole, decimals = ''] = match;
  // Not limited here: how much is too much depends on the field, see validate.ts
  const cents = Number(whole.replaceAll(',', '') + decimals.padEnd(2, '0'));
  return cents > 0 ? cents : null;
}

const full = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const whole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** '$4,836.00'. The short style drops '.00' from whole amounts: '$159'. */
export function formatMoney(cents: Cents, style: 'full' | 'short' = 'full'): string {
  const format = style === 'short' && cents % 100 === 0 ? whole : full;
  return format.format(cents / 100);
}

/** '+$75.50' or '-$55.50'. */
export function formatSigned(cents: Cents): string {
  return `${cents < 0 ? '-' : '+'}${formatMoney(Math.abs(cents))}`;
}
