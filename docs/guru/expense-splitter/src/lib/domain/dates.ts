import type { Day } from './types';

// The day has no time zone, so it is read and written in UTC: it can never shift
const dayFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

/** `2024-03-27` → `Mar 27, 2024` */
export const formatDay = (day: Day): string => dayFormat.format(new Date(`${day}T00:00:00Z`));
