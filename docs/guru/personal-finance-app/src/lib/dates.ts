// Always the UTC day: local time would move some transactions to another day.
const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const ordinalRules = new Intl.PluralRules('en-US', { type: 'ordinal' });
const SUFFIXES: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'st', two: 'nd', few: 'rd' };

/** '2024-08-19T14:23:11Z' → '2024-08-19'. Days in this form sort correctly as text. */
export function dayOf(isoDate: string): string {
  return isoDate.slice(0, 10);
}

/** '2024-08-19T14:23:11Z' → '19 Aug 2024'. */
export function formatDate(isoDate: string): string {
  return dayFormat.format(new Date(isoDate));
}

/** 2 → '2nd', 11 → '11th', 23 → '23rd'. */
export function ordinal(day: number): string {
  return `${day}${SUFFIXES[ordinalRules.select(day)] ?? 'th'}`;
}
