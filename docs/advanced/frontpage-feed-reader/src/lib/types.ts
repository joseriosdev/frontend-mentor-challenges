// Shared types. The parser produces Parsed*; normalizeItems() turns those into
// the stored Item / ItemContent records. Feed, Category, Bookmark… are the
// library records kept in IndexedDB (see db.ts) and in LibraryState.

export type FeedFormat = 'rss2' | 'atom' | 'rss1';

/** One entry as found in the feed, before ids and excerpts are computed. */
export interface ParsedItem {
  guid?: string;
  link?: string;
  title: string;
  author?: string;
  /** ISO 8601, or null when the feed gives no (readable) date */
  publishedAt: string | null;
  summaryHtml?: string;
  contentHtml?: string;
  imageUrl?: string;
}

export interface ParsedFeed {
  format: FeedFormat;
  title: string;
  siteUrl?: string;
  description?: string;
  iconUrl?: string;
  language?: string;
  items: ParsedItem[];
}

export type ParseResult =
  | { ok: true; feed: ParsedFeed; partial: boolean }
  | { ok: false; error: 'not-a-feed' | 'unparseable' };

/** A feed item as stored and listed. No HTML: the list stays small in memory. */
export interface Item {
  id: string;
  feedId: string;
  title: string;
  link: string;
  author?: string;
  publishedAt: string | null;
  /** publishedAt, or fetchedAt when the feed has no date: what lists sort by */
  sortDate: string;
  fetchedAt: string;
  excerpt: string;
  hasFullContent: boolean;
  imageUrl?: string;
}

/** The item's raw feed HTML, loaded only when the reader view opens it. */
export interface ItemContent {
  itemId: string;
  html: string;
}

// ── Library ────────────────────────────────────────────────────────────────

/** Why a fetch failed: the proxy's error kinds, plus parser and client ones. */
export type FetchErrorKind =
  | 'invalid-url'
  | 'blocked'
  | 'rate-limited'
  | 'timeout'
  | 'network'
  | 'http'
  | 'not-xml'
  | 'too-large'
  | 'proxy-unavailable'
  | 'not-a-feed'
  | 'unparseable';

/** Result of fetchFeed(): never thrown, always returned. */
export type FetchResult =
  | { ok: true; xml: string; finalUrl: string; movedTo: string | null; fetchedAt: string }
  | { ok: false; kind: FetchErrorKind; status?: number };

export interface FeedError {
  kind: FetchErrorKind;
  status?: number;
  temporary: boolean;
  message: string;
  at: string;
}

export interface Feed {
  id: string;
  url: string;
  siteUrl?: string;
  title: string;
  /** The user's own title; shown instead of `title` when set */
  customTitle?: string;
  description?: string;
  iconUrl?: string;
  language?: string;
  categoryId: string | null;
  addedAt: string;
  lastFetchedAt?: string;
  lastSuccessAt?: string;
  lastError?: FeedError;
  /** Failed fetches in a row (resets on success); drives the backoff */
  errorCount: number;
  nextRetryAt?: string;
}

export interface Category {
  id: string;
  name: string;
  order: number;
  /** Index into the --cat-0…5 colors, fixed at creation */
  colorIndex: number;
}

export interface BookmarkSnapshot {
  /** Missing on bookmarks saved before T4; tells a removed feed from a pruned item */
  feedId?: string;
  title: string;
  link: string;
  feedTitle: string;
  excerpt: string;
  publishedAt: string | null;
  hasFullContent: boolean;
}

/** A saved item. The snapshot keeps it readable after its feed is removed. */
export interface Bookmark {
  itemId: string;
  savedAt: string;
  snapshot: BookmarkSnapshot;
}

export type FeedHealth = 'active' | 'stale' | 'error';

/** Which items a list shows. Category id 'uncategorized' = feeds with no category. */
export type ListFilter =
  | { kind: 'all' }
  | { kind: 'category'; id: string }
  | { kind: 'feed'; id: string };

export type SortOrder = 'newest' | 'oldest';

/** Saved list order: date saved or date published (newest first either way) */
export type SavedSort = 'saved' | 'published';

/** How lists show items; one global choice, every list's toolbar can change it */
export type Layout = 'comfortable' | 'compact' | 'cards';
