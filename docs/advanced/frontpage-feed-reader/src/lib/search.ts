// Text search over items the library already holds in memory: no index, no
// server. A few thousand short records (title + excerpt) scan in milliseconds,
// so a plain filter is the simplest thing that is fast enough. Pure.

import type { Feed, Item } from './types.ts';

/**
 * Lowercase with accents stripped ("Café" → "cafe"), so "cafe" finds "Café"
 * and the other way round. NFD splits "é" into "e" + a combining accent,
 * which the regex then drops.
 */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** The query's words, folded: "  Container   Queries " → ["container", "queries"]. */
export function searchTerms(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean);
}

/**
 * Every term appears somewhere in the text. Substrings count ("contain" finds
 * "container"), and `includes` takes the term literally: "c++" or ".net" are
 * just characters here, never a pattern that could throw.
 */
export function matchesAll(text: string, terms: string[]): boolean {
  const folded = foldText(text);
  return terms.every((term) => folded.includes(term));
}

// ── Full search ────────────────────────────────────────────────────────────

export type DateRange = 'any' | 'day' | 'week' | 'month';

const RANGE_MS: Record<Exclude<DateRange, 'any'>, number> = {
  day: 86_400_000,
  week: 7 * 86_400_000,
  month: 30 * 86_400_000,
};

export interface SearchOptions {
  feeds: Record<string, Feed>;
  feedId?: string;
  /** A category id, or 'uncategorized' for feeds without one */
  categoryId?: string;
  range?: DateRange;
  now: number;
}

// Items are immutable records (a refresh replaces them), so each one's folded
// text can be cached by the object itself. Typing then folds only the query,
// not 3,000 excerpts per keystroke; replaced items are garbage-collected.
const foldedItems = new WeakMap<Item, { title: string; excerpt: string }>();

function folded(item: Item) {
  let entry = foldedItems.get(item);
  if (!entry) {
    entry = { title: foldText(item.title), excerpt: foldText(item.excerpt) };
    foldedItems.set(item, entry);
  }
  return entry;
}

/**
 * Items where every term appears in the title, excerpt or feed title, within
 * the filters. Ranked: title matches (all terms in the title) first, then
 * newest first. An empty query matches nothing (the page shows recent searches).
 */
export function searchItems(items: Iterable<Item>, query: string, options: SearchOptions): Item[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const { feeds, feedId, categoryId, range = 'any', now } = options;
  const after = range === 'any' ? null : new Date(now - RANGE_MS[range]).toISOString();
  const feedTitles = new Map(Object.values(feeds).map((f) => [f.id, foldText(f.customTitle || f.title)]));

  const titleHits: Item[] = [];
  const otherHits: Item[] = [];
  for (const item of items) {
    if (feedId && item.feedId !== feedId) continue;
    if (categoryId) {
      const itemCategory = feeds[item.feedId]?.categoryId ?? null;
      if (categoryId === 'uncategorized' ? itemCategory !== null : itemCategory !== categoryId) continue;
    }
    if (after && item.sortDate < after) continue;
    const text = folded(item);
    const haystack = `${text.title}\n${text.excerpt}\n${feedTitles.get(item.feedId) ?? ''}`;
    if (!terms.every((term) => haystack.includes(term))) continue;
    (terms.every((term) => text.title.includes(term)) ? titleHits : otherHits).push(item);
  }
  const newest = (a: Item, b: Item) => (a.sortDate < b.sortDate ? 1 : a.sortDate > b.sortDate ? -1 : 0);
  return [...titleHits.sort(newest), ...otherHits.sort(newest)];
}

export interface Segment {
  text: string;
  match: boolean;
}

/**
 * Splits text into plain and matching parts, for <mark>. Matching happens on
 * the folded text, then maps back to the original characters, so "cafe"
 * marks "Café". Overlapping or touching matches ("con" + "container") merge
 * into one mark.
 */
export function highlightSegments(text: string, terms: string[]): Segment[] {
  if (!text || terms.length === 0) return [{ text, match: false }];

  // Fold one character at a time, remembering where each folded character
  // came from: folding can change the length ("é" → "e" is fine, but some
  // characters fold to two or to none)
  let foldedText = '';
  const origin: number[] = [];
  let index = 0;
  for (const char of text) {
    const f = foldText(char);
    for (let k = 0; k < f.length; k++) origin.push(index);
    foldedText += f;
    index += char.length;
  }
  origin.push(text.length);

  const ranges: [number, number][] = [];
  for (const term of terms) {
    for (let at = foldedText.indexOf(term); at !== -1; at = foldedText.indexOf(term, at + 1)) {
      const start = origin[at];
      const lastOrigin = origin[at + term.length - 1];
      const end = lastOrigin + (text.codePointAt(lastOrigin)! > 0xffff ? 2 : 1);
      ranges.push([start, end]);
    }
  }
  if (ranges.length === 0) return [{ text, match: false }];

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
  }

  const segments: Segment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), match: false });
    segments.push({ text: text.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });
  return segments;
}
