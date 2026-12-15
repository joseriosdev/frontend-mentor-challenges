// Open-Meteo returns the place's local time as strings with no offset ("2025-08-05T15:30").
// `new Date(str)` would read them in the browser's time zone, so instead we build a UTC date
// from the string's parts and format it with timeZone 'UTC': the place's time passes through untouched.

function toUtcDate(isoLocal: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}))?/.exec(isoLocal)
  if (!match) throw new Error(`Unexpected date: ${isoLocal}`)
  const [, y, m, d, h = '0'] = match
  return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(h)))
}

const longDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const weekdayFormats = {
  short: new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }),
  long: new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }),
}

/** "2025-08-05T15:30" → "Tuesday, Aug 5, 2025" */
export function formatLongDate(isoLocal: string): string {
  return longDate.format(toUtcDate(isoLocal))
}

/** "2025-08-05" → "Tue" / "Tuesday" */
export function formatWeekday(isoDate: string, style: 'short' | 'long'): string {
  return weekdayFormats[style].format(toUtcDate(isoDate))
}

/** "2025-08-05T15:00" → "3 PM". Built by hand: recent ICU versions put a narrow no-break space before "PM". */
export function formatHour(isoLocal: string): string {
  const hour = toUtcDate(isoLocal).getUTCHours()
  return `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`
}
