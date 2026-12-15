// Rules for fetching feeds: what an error means, when to retry, how healthy a
// feed is. Pure: time comes in as an argument, randomness can be injected.

import type { Feed, FeedHealth, FetchErrorKind, ParsedFeed } from './types.ts';

export const REFRESH_AFTER_MS = 15 * 60_000; // don't refetch a feed newer than this
export const STALE_AFTER_DAYS = 30; // newest item older than this → "stale"
export const MAX_AUTO_RETRIES = 5; // temporary errors retry by themselves this many times
export const DEAD_AFTER_ERRORS = 3; // permanent errors in a row → "looks dead"

const BASE_RETRY_MS = 30_000;
const MAX_RETRY_MS = 30 * 60_000;
const DAY_MS = 86_400_000;

/**
 * Temporary errors may go away by themselves (timeouts, overloaded servers),
 * so they are retried automatically. Permanent ones (404, not a feed) need the
 * user to act, so retrying would only hammer a broken server.
 */
export function classifyFetchError(kind: FetchErrorKind, status?: number): { temporary: boolean; message: string } {
  switch (kind) {
    case 'timeout':
      return { temporary: true, message: 'The site took too long to answer.' };
    case 'network':
      return { temporary: true, message: 'The site could not be reached.' };
    case 'rate-limited':
      return { temporary: true, message: 'Too many requests. Trying again shortly.' };
    case 'proxy-unavailable':
      return { temporary: true, message: 'The feed service is unavailable right now.' };
    case 'http':
      if (status === 404 || status === 410) {
        return { temporary: false, message: `Feed not found (${status}). It may have moved.` };
      }
      if (status === 401 || status === 403) {
        return { temporary: false, message: `The site refused access to this feed (${status}).` };
      }
      if (status === 408 || status === 429 || (status !== undefined && status >= 500)) {
        return { temporary: true, message: `The site had a problem (${status}).` };
      }
      return { temporary: false, message: `The site answered with an error (${status ?? 'unknown'}).` };
    case 'not-xml':
    case 'not-a-feed':
      return { temporary: false, message: 'This address returns a web page, not a feed.' };
    case 'unparseable':
      return { temporary: false, message: 'This feed is too broken to read.' };
    case 'too-large':
      return { temporary: false, message: 'This feed is too large to load.' };
    case 'invalid-url':
      return { temporary: false, message: "This doesn't look like a web address." };
    case 'blocked':
      return { temporary: false, message: 'This address is not allowed.' };
  }
}

/**
 * Exponential backoff: 30 s, 1 min, 2 min, 4 min… capped at 30 min. The
 * jitter (±20%) spreads retries out so many feeds don't all retry at once.
 */
export function retryDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(BASE_RETRY_MS * 2 ** attempt, MAX_RETRY_MS);
  return Math.round(base * (0.8 + 0.4 * random()));
}

export function feedHealth(feed: Feed, newestItemDate: string | null, now: number): FeedHealth {
  const lastError = feed.lastError?.at;
  if (lastError && (!feed.lastSuccessAt || lastError > feed.lastSuccessAt)) return 'error';
  if (newestItemDate && now - Date.parse(newestItemDate) > STALE_AFTER_DAYS * DAY_MS) return 'stale';
  return 'active';
}

/** Permanent errors several times in a row: tell the user to check or remove it. */
export function looksDead(feed: Feed): boolean {
  return feed.lastError?.temporary === false && feed.errorCount >= DEAD_AFTER_ERRORS;
}

/** Due when never fetched, older than 15 min, and not waiting for a retry. */
export function isDueForRefresh(feed: Feed, now: number): boolean {
  if (feed.nextRetryAt && Date.parse(feed.nextRetryAt) > now) return false;
  if (!feed.lastFetchedAt) return true;
  return now - Date.parse(feed.lastFetchedAt) >= REFRESH_AFTER_MS;
}

/** The feed after a successful fetch: metadata refreshed, error state cleared. */
export function applyFetchSuccess(
  feed: Feed,
  parsed: ParsedFeed,
  result: { movedTo: string | null; fetchedAt: string },
): Feed {
  return {
    ...feed,
    // A permanent redirect (301/308) means the feed moved: remember the new URL
    url: result.movedTo ?? feed.url,
    // The name we have (curated in the seed, or chosen by the user) wins; the
    // feed's own title only fills an empty one, e.g. a feed just added by URL
    title: feed.title || parsed.title,
    siteUrl: parsed.siteUrl ?? feed.siteUrl,
    description: parsed.description ?? feed.description,
    iconUrl: parsed.iconUrl ?? feed.iconUrl,
    language: parsed.language ?? feed.language,
    lastFetchedAt: result.fetchedAt,
    lastSuccessAt: result.fetchedAt,
    lastError: undefined,
    errorCount: 0,
    nextRetryAt: undefined,
  };
}

/** The feed after a failed fetch: error recorded, next automatic retry planned. */
export function applyFetchFailure(
  feed: Feed,
  error: { kind: FetchErrorKind; status?: number },
  now: number,
  random: () => number = Math.random,
): Feed {
  const { temporary, message } = classifyFetchError(error.kind, error.status);
  const errorCount = feed.errorCount + 1;
  const at = new Date(now).toISOString();
  const retries = temporary && errorCount <= MAX_AUTO_RETRIES;
  return {
    ...feed,
    lastFetchedAt: at,
    lastError: { kind: error.kind, status: error.status, temporary, message, at },
    errorCount,
    nextRetryAt: retries ? new Date(now + retryDelay(errorCount - 1, random)).toISOString() : undefined,
  };
}

/** "Active", "Stale: no new items in 45 days", "Error: Feed not found (404)…" */
export function healthLabel(feed: Feed, health: FeedHealth, newestItemDate: string | null, now: number): string {
  if (health === 'error') {
    const message = looksDead(feed) ? 'Feed looks dead. Check the address or remove it.' : (feed.lastError?.message ?? 'The last fetch failed.');
    return `Error: ${message}`;
  }
  if (health === 'stale' && newestItemDate) {
    const days = Math.floor((now - Date.parse(newestItemDate)) / 86_400_000);
    return `Stale: no new items in ${days} days`;
  }
  return 'Active';
}
