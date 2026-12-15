// ParsedFeed → stored records. Gives every item a stable id (so a re-fetch
// updates the same item instead of adding a duplicate), a plain-text excerpt,
// a sort date and the "has full content" flag that decides reader vs original.

import type { Item, ItemContent, ParsedFeed, ParsedItem } from '../types.ts';
import { textFromHtml, toExcerpt } from './entities.ts';

const DAY_MS = 86_400_000;
const FULL_CONTENT_MIN_CHARS = 600;
const BLOCK_MARKUP = /<(p|pre|h[1-6]|ul|ol|blockquote|figure|table)[\s>]/i;

/** feedId + the feed's own id (guid), else the link, else a hash of title + date. */
export function itemId(feedId: string, item: ParsedItem): string {
  const key = item.guid || item.link || `h${hash(`${item.title}|${item.publishedAt ?? ''}`)}`;
  return `${feedId}:${key}`;
}

export function normalizeItems(
  parsed: ParsedFeed,
  feedId: string,
  fetchedAt: string,
): { items: Item[]; contents: ItemContent[] } {
  const items: Item[] = [];
  const contents: ItemContent[] = [];
  const seen = new Set<string>();
  const latestAllowed = Date.parse(fetchedAt) + DAY_MS;

  for (const raw of parsed.items) {
    const id = itemId(feedId, raw);
    if (seen.has(id)) continue; // the same entry twice in one feed
    seen.add(id);

    // Dates far in the future are feed mistakes: clamp them to "now"
    const publishedAt =
      raw.publishedAt && Date.parse(raw.publishedAt) > latestAllowed ? fetchedAt : raw.publishedAt;
    const html = raw.contentHtml || raw.summaryHtml || '';

    items.push({
      id,
      feedId,
      title: raw.title || 'Untitled',
      link: raw.link ?? parsed.siteUrl ?? '',
      author: raw.author,
      publishedAt,
      sortDate: publishedAt ?? fetchedAt,
      fetchedAt,
      excerpt: toExcerpt(raw.summaryHtml || raw.contentHtml),
      hasFullContent: hasFullContent(html),
      imageUrl: raw.imageUrl,
    });
    if (html) contents.push({ itemId: id, html });
  }
  return { items, contents };
}

/** Long enough and structured (paragraphs, code…) to be worth a reader view. */
export function hasFullContent(html: string): boolean {
  return BLOCK_MARKUP.test(html) && textFromHtml(html).length > FULL_CONTENT_MIN_CHARS;
}

/** FNV-1a 32-bit, base 36: short and stable, not cryptographic. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
