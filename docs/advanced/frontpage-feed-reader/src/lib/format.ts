// Display formatting. Pure: "now" is always passed in.

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "just now", "5m ago", "2h ago", "yesterday", "3d ago", then "3 Mar" / "3 Mar 2025". */
export function formatRelativeTime(iso: string, now: number): string {
  const then = Date.parse(iso);
  const seconds = Math.round((now - then) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return relative.format(-1, 'day'); // "yesterday"
  if (days < 7) return `${days}d ago`;
  const date = new Date(then);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
}

/** Full date for tooltips: "Tuesday 10 March 2026, 12:00". */
export function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' });
}

/** Badge text: nothing for 0, the number up to 99, then "99+" (no anxiety counts). */
export function formatCount(n: number): string {
  if (n <= 0) return '';
  return n > 99 ? '99+' : String(n);
}

/**
 * A nav link's accessible name: "Frontend, 14 unread", plus a status when
 * there is one ("CSS-Tricks, Error: Feed not found (404)…, 3 unread"). Built
 * as one string for aria-label: names computed from several hidden spans pick
 * up stray spaces ("Frontend , 14 unread").
 */
export function navLabel(name: string, unread: number, status?: string): string {
  return [name, status, unread > 0 ? `${unread} unread` : ''].filter(Boolean).join(', ');
}

// Tile backgrounds with white text at ≥ 4.5:1 contrast
const TILE_COLORS = ['#1d4ed8', '#be185d', '#b45309', '#4338ca', '#6d28d9', '#0f766e', '#b91c1c', '#15803d'];

/** A stable color for a source's letter tile, picked from its name. */
export function sourceColor(name: string): string {
  let h = 0;
  for (const char of name.toLowerCase()) h = (h * 31 + char.codePointAt(0)!) >>> 0;
  return TILE_COLORS[h % TILE_COLORS.length];
}

/** The letter shown in a source's tile: first letter or digit, skipping "The ". */
export function letterFor(name: string): string {
  const match = name.replace(/^the\s+/i, '').match(/[\p{L}\p{N}]/u);
  return match ? match[0].toUpperCase() : '?';
}
