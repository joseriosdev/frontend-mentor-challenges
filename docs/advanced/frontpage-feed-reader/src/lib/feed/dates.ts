// Feed dates → ISO 8601 (UTC). Pure.
//
// RSS uses RFC 822 ("Mon, 15 Jan 2024 10:30:00 GMT"), Atom uses ISO 8601
// ("2024-01-15T10:30:00Z"), and real feeds mix in two-digit years, named US
// time zones, missing zones and "2024-01-15 10:30:00". We parse the known
// shapes ourselves instead of trusting Date.parse(), whose result for many of
// these depends on the browser and on the user's time zone.

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Named zones from RFC 822, in minutes east of UTC. */
const ZONES: Record<string, number> = {
  z: 0, ut: 0, utc: 0, gmt: 0,
  est: -300, edt: -240, cst: -360, cdt: -300,
  mst: -420, mdt: -360, pst: -480, pdt: -420,
};

// 2024-01-15, 2024-01-15T10:30, 2024-01-15 10:30:00.123+01:00, …Z
const ISO =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;

// [Mon,] 15 Jan 2024 10:30[:00] [GMT|+0100|+01:00]
const RFC822 =
  /^(?:[a-z]+,?\s+)?(\d{1,2})\s+([a-z]{3,})\.?,?\s+(\d{2,4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([a-z]{1,5}|[+-]\d{2}:?\d{2})?$/i;

export function parseFeedDate(raw: string | null | undefined): string | null {
  const text = raw?.replace(/\s+/g, ' ').trim();
  if (!text) return null;

  const iso = text.match(ISO);
  if (iso) {
    const [, y, mo, d, h = '0', mi = '0', s = '0', zone] = iso;
    return toIso(+y, +mo, +d, +h, +mi, +s, zoneOffset(zone));
  }

  const rfc = text.match(RFC822);
  if (rfc) {
    const [, d, monthName, yearText, h, mi, s = '0', zone] = rfc;
    const month = MONTHS.indexOf(monthName.slice(0, 3).toLowerCase()) + 1;
    if (month === 0) return null;
    let year = +yearText;
    if (yearText.length === 2) year += year < 50 ? 2000 : 1900;
    return toIso(year, month, +d, +h, +mi, +s, zoneOffset(zone));
  }

  // Last resort for other formats ("January 15, 2024"). Date.parse reads a
  // zone-less string in the user's own zone, so these may be off by a few
  // hours; good enough for sorting, and rare in real feeds.
  const fallback = Date.parse(text);
  return Number.isFinite(fallback) ? new Date(fallback).toISOString() : null;
}

/** Offset in minutes east of UTC; a missing or unknown zone is UTC. */
function zoneOffset(zone: string | undefined): number {
  if (!zone) return 0;
  const numeric = zone.match(/^([+-])(\d{2}):?(\d{2})$/);
  if (numeric) {
    const minutes = +numeric[2] * 60 + +numeric[3];
    return numeric[1] === '-' ? -minutes : minutes;
  }
  return ZONES[zone.toLowerCase()] ?? 0;
}

function toIso(y: number, mo: number, d: number, h: number, mi: number, s: number, offset: number): string | null {
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 60) return null;
  const utc = Date.UTC(y, mo - 1, d, h, mi, s) - offset * 60_000;
  const date = new Date(utc);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
