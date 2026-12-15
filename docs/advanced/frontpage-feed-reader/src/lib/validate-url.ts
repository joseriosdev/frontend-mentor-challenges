// What the user typed in "Feed URL" → an address we can fetch, or a reason
// not to. Pure: no network, so it runs before anything is requested.

import type { Feed } from './types.ts';

export type NormalizedUrl = { ok: true; url: string } | { ok: false };

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i;

/**
 * "css-tricks.com/feed" → "https://css-tricks.com/feed". Rejects what can't
 * be a public feed address: no host, a host without a dot ("https://feed"),
 * or a scheme other than http(s) (javascript:, ftp:, file:…). The proxy checks
 * again on the server (private hosts): this is only the friendly first pass.
 */
export function normalizeFeedUrl(input: string): NormalizedUrl {
  const text = input.trim();
  if (!text || /\s/.test(text)) return { ok: false };
  const withScheme = HAS_SCHEME.test(text) && !/^[^/:]+:\d/.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false };
  if (!url.hostname.includes('.') || url.hostname.endsWith('.')) return { ok: false };
  url.hash = ''; // a fragment never reaches the server
  return { ok: true, url: url.href };
}

/**
 * A comparison key for "is this the same feed?": the scheme, a leading
 * "www.", letter case in the host and a trailing slash don't make a
 * different feed. The query string does (?category=css is another feed).
 */
export function feedKey(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const path = u.pathname.replace(/\/+$/, '');
    return `${host}${u.port ? `:${u.port}` : ''}${path}${u.search}`;
  } catch {
    return url.trim().toLowerCase();
  }
}

/** The feed already followed at this address, if any. */
export function findDuplicate(feeds: Iterable<Feed>, url: string): Feed | undefined {
  const key = feedKey(url);
  for (const feed of feeds) if (feedKey(feed.url) === key) return feed;
  return undefined;
}
