// "Add feed": check that an address really is a feed before saving it.
// Fetch through the proxy → parse → build the Feed record and its first items.
// Never throws: every outcome is a result the form can turn into a message.

import { fetchFeed } from './api.ts';
import { applyFetchSuccess } from './fetch-status.ts';
import { normalizeItems } from './feed/normalize.ts';
import { parseFeed } from './feed/parse-feed.ts';
import { feedTitle } from './library.ts';
import type { Feed, FetchErrorKind, Item, ItemContent } from './types.ts';
import { findDuplicate, normalizeFeedUrl } from './validate-url.ts';

export type AddFeedError =
  | { kind: 'invalid-url' }
  | { kind: 'duplicate'; title: string }
  | { kind: FetchErrorKind; status?: number };

export type CheckedFeed =
  | { ok: true; feed: Feed; items: Item[]; contents: ItemContent[] }
  | { ok: false; error: AddFeedError };

interface CheckOptions {
  categoryId: string | null;
  existing: Iterable<Feed>;
  now: string;
  newId?: () => string;
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
}

export async function checkFeed(input: string, options: CheckOptions): Promise<CheckedFeed> {
  const { categoryId, now, newId = () => crypto.randomUUID(), fetchFn, signal } = options;
  const existing = [...options.existing];

  const normalized = normalizeFeedUrl(input);
  if (!normalized.ok) return { ok: false, error: { kind: 'invalid-url' } };

  // Before fetching: no request for a feed we already have
  const known = findDuplicate(existing, normalized.url);
  if (known) return { ok: false, error: { kind: 'duplicate', title: feedTitle(known) } };

  const result = await fetchFeed(normalized.url, fetchFn, signal);
  if (!result.ok) return { ok: false, error: { kind: result.kind, status: result.status } };

  // After fetching: the address may redirect to a feed we already have
  // (http → https, or an old /rss that moved to /feed/)
  const url = result.movedTo ?? normalized.url;
  const movedOnto = findDuplicate(existing, url) ?? findDuplicate(existing, result.finalUrl);
  if (movedOnto) return { ok: false, error: { kind: 'duplicate', title: feedTitle(movedOnto) } };

  const parsed = parseFeed(result.xml, result.finalUrl);
  if (!parsed.ok) return { ok: false, error: { kind: parsed.error } };

  const blank: Feed = { id: newId(), url, title: '', categoryId, addedAt: now, errorCount: 0 };
  const feed = applyFetchSuccess(blank, parsed.feed, result);
  // A feed without a <title>: name it after its site, never leave it blank
  if (!feed.title) feed.title = new URL(feed.siteUrl ?? url).hostname.replace(/^www\./, '');
  const { items, contents } = normalizeItems(parsed.feed, feed.id, result.fetchedAt);
  return { ok: true, feed, items, contents };
}

/**
 * The form's wording: specific, plain, and saying what to do next. Kinds the
 * spec doesn't word for this form reuse the feed-health messages.
 */
export function addFeedErrorMessage(error: AddFeedError): string {
  switch (error.kind) {
    case 'invalid-url':
      return "This doesn't look like a web address";
    case 'duplicate':
      return `You already follow ${error.title}`;
    case 'http':
      if (error.status === 404 || error.status === 410) return `We couldn't find a feed at this address (${error.status})`;
      if (error.status === 401 || error.status === 403) return `The site refused access to this feed (${error.status})`;
      return `The site answered with an error (${error.status ?? 'unknown'}). Try again later`;
    case 'not-xml':
    case 'not-a-feed':
      return "This page is HTML, not a feed. Try the site's /feed or /rss address";
    case 'unparseable':
      return "This feed is too broken to read. Check the address or try the site's other feed";
    case 'timeout':
      return 'The site took too long to answer. Try again';
    case 'network':
      return "The site couldn't be reached. Check the address or try again";
    case 'rate-limited':
      return 'Too many requests right now. Wait a minute and try again';
    case 'proxy-unavailable':
      return 'The feed service is unavailable right now. Try again later';
    case 'blocked':
      return 'This address is not allowed (local and private addresses are blocked)';
    case 'too-large':
      return 'This feed is too large to load (over 5 MB)';
  }
}
