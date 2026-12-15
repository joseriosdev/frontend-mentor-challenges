// Shared types. The parser produces Parsed*; normalizeItems() turns those into
// the stored Item / ItemContent records. Library-level types (Feed, Category,
// bookmarks, fetch status) are added in T1.4.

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
