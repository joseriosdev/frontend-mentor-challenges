import type { Day } from './types';

// The day has no time zone, so it is read and written in UTC: it can never shift
const dayFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const fullDayFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });

const toUtc = (day: Day): Date => new Date(`${day}T00:00:00Z`);

/** `2024-03-27` → `Mar 27, 2024` */
export const formatDay = (day: Day): string => dayFormat.format(toUtc(day));

/** `2024-03-27` → `Wednesday, March 27, 2024` */
export const formatFullDay = (day: Day): string => fullDayFormat.format(toUtc(day));

/** The visitor's calendar day: what "today" means to them, not to UTC */
export function localDay(date: Date): Day {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const DAY_MS = 86_400_000;

/**
 * "today", "yesterday", "3 days ago" within a week, then the date. `today` is passed in, so
 * the result never depends on when the function runs.
 */
export function relativeDay(day: Day, today: Day): string {
  const days = Math.round((toUtc(today).getTime() - toUtc(day).getTime()) / DAY_MS);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days > 1 && days < 7) return `${days} days ago`;
  return formatDay(day);
}
