// The library state: feeds, categories, items, read state, bookmarks and which
// feeds are fetching. libraryReducer is the only place it changes; selectors
// derive everything the UI shows (counts, lists, day groups, health), so no
// value is stored twice. Pure: no React, no IndexedDB, no clock.

import { feedHealth } from './fetch-status.ts';
import type { Bookmark, BookmarkSnapshot, Category, Feed, FeedHealth, Item, ListFilter, SavedSort, SortOrder } from './types.ts';

export const UNCATEGORIZED = 'uncategorized';
export const MAX_ITEMS_PER_FEED = 200;

export interface LibraryState {
  status: 'loading' | 'ready';
  feeds: Record<string, Feed>;
  /** Sorted by `order` */
  categories: Category[];
  items: Record<string, Item>;
  readIds: ReadonlySet<string>;
  bookmarks: Record<string, Bookmark>;
  /** Feeds with a fetch in flight */
  fetching: Record<string, true>;
  /** The list an item was opened from: the reader walks it (prev/next) and links back to it */
  lastList: LastList | null;
}

export interface LastList {
  ids: string[];
  /** Route path, e.g. /app/category/<id> */
  path: string;
  title: string;
}

export const initialLibrary: LibraryState = {
  status: 'loading',
  feeds: {},
  categories: [],
  items: {},
  readIds: new Set(),
  bookmarks: {},
  fetching: {},
  lastList: null,
};

export type LibraryAction =
  | {
      type: 'libraryLoaded';
      feeds: Feed[];
      categories: Category[];
      items: Item[];
      readIds: string[];
      bookmarks: Bookmark[];
    }
  | { type: 'feedAdded'; feed: Feed; items: Item[] }
  /** The user edited a feed (title, category) */
  | { type: 'feedUpdated'; id: string; patch: FeedEdit }
  | { type: 'feedRemoved'; id: string }
  | { type: 'categoryAdded'; category: Category }
  | { type: 'categoryRenamed'; id: string; name: string }
  | { type: 'categoryMoved'; id: string; direction: 'up' | 'down' }
  | { type: 'categoryDeleted'; id: string; moveFeedsTo: string | null }
  | { type: 'fetchStarted'; feedId: string }
  /** `items`: the feed's complete item list after merging and pruning */
  | { type: 'feedFetched'; feed: Feed; items: Item[] }
  | { type: 'feedFailed'; feed: Feed }
  | { type: 'itemsMarkedRead'; ids: string[] }
  | { type: 'itemsMarkedUnread'; ids: string[] }
  | { type: 'bookmarkToggled'; itemId: string; snapshot: BookmarkSnapshot; at: string }
  | { type: 'listViewed'; list: LastList };

export function libraryReducer(state: LibraryState, action: LibraryAction): LibraryState {
  switch (action.type) {
    case 'libraryLoaded':
      return {
        ...state,
        status: 'ready',
        feeds: byId(action.feeds),
        categories: sortCategories(action.categories),
        items: byId(action.items),
        readIds: new Set(action.readIds),
        bookmarks: Object.fromEntries(action.bookmarks.map((b) => [b.itemId, b])),
      };

    case 'feedAdded':
      return {
        ...state,
        feeds: { ...state.feeds, [action.feed.id]: action.feed },
        items: { ...state.items, ...byId(action.items) },
      };

    case 'feedUpdated': {
      const feed = state.feeds[action.id];
      if (!feed) return state;
      return { ...state, feeds: { ...state.feeds, [action.id]: { ...feed, ...action.patch } } };
    }

    case 'feedRemoved': {
      const { [action.id]: _removed, ...feeds } = state.feeds;
      const items = withoutFeedItems(state.items, action.id);
      return {
        ...state,
        feeds,
        items,
        readIds: keepExisting(state.readIds, items),
        fetching: omit(state.fetching, action.id),
        // bookmarks stay: they hold a snapshot of the item
      };
    }

    case 'categoryAdded':
      return { ...state, categories: sortCategories([...state.categories, action.category]) };

    case 'categoryRenamed':
      return {
        ...state,
        categories: state.categories.map((c) => (c.id === action.id ? { ...c, name: action.name } : c)),
      };

    case 'categoryMoved': {
      const list = [...state.categories];
      const from = list.findIndex((c) => c.id === action.id);
      const to = action.direction === 'up' ? from - 1 : from + 1;
      if (from < 0 || to < 0 || to >= list.length) return state;
      [list[from], list[to]] = [list[to], list[from]];
      return { ...state, categories: list.map((c, order) => ({ ...c, order })) };
    }

    case 'categoryDeleted': {
      const feeds = Object.fromEntries(
        Object.values(state.feeds).map((f) => [
          f.id,
          f.categoryId === action.id ? { ...f, categoryId: action.moveFeedsTo } : f,
        ]),
      );
      const categories = state.categories.filter((c) => c.id !== action.id).map((c, order) => ({ ...c, order }));
      return { ...state, feeds, categories };
    }

    case 'fetchStarted':
      return { ...state, fetching: { ...state.fetching, [action.feedId]: true } };

    // A fetch result may arrive after the user removed or edited the feed: a
    // removed feed stays removed, and the user's own fields win (see
    // withUserFields)
    case 'feedFetched': {
      const current = state.feeds[action.feed.id];
      if (!current) return { ...state, fetching: omit(state.fetching, action.feed.id) };
      const items = { ...withoutFeedItems(state.items, action.feed.id), ...byId(action.items) };
      return {
        ...state,
        feeds: { ...state.feeds, [action.feed.id]: withUserFields(action.feed, current) },
        items,
        readIds: keepExisting(state.readIds, items),
        fetching: omit(state.fetching, action.feed.id),
      };
    }

    case 'feedFailed': {
      const current = state.feeds[action.feed.id];
      if (!current) return { ...state, fetching: omit(state.fetching, action.feed.id) };
      return {
        ...state,
        feeds: { ...state.feeds, [action.feed.id]: withUserFields(action.feed, current) },
        fetching: omit(state.fetching, action.feed.id),
      };
    }

    case 'itemsMarkedRead': {
      const readIds = new Set(state.readIds);
      for (const id of action.ids) readIds.add(id);
      return { ...state, readIds };
    }

    case 'itemsMarkedUnread': {
      const readIds = new Set(state.readIds);
      for (const id of action.ids) readIds.delete(id);
      return { ...state, readIds };
    }

    case 'bookmarkToggled': {
      if (state.bookmarks[action.itemId]) {
        return { ...state, bookmarks: omit(state.bookmarks, action.itemId) };
      }
      const bookmark: Bookmark = { itemId: action.itemId, savedAt: action.at, snapshot: action.snapshot };
      return { ...state, bookmarks: { ...state.bookmarks, [action.itemId]: bookmark } };
    }

    case 'listViewed':
      return { ...state, lastList: action.list };
  }
}

// ── Pure helpers used by the reducer and by db.ts ──────────────────────────

/**
 * Merges a fresh fetch into a feed's stored items. Same id = same item: it is
 * updated, but keeps the time it was first seen. Keeps the `keep` newest.
 */
export function mergeItems(
  existing: Item[],
  incoming: Item[],
  keep = MAX_ITEMS_PER_FEED,
): { items: Item[]; removedIds: string[] } {
  const merged = new Map(existing.map((i) => [i.id, i]));
  for (const item of incoming) {
    const old = merged.get(item.id);
    merged.set(
      item.id,
      old
        ? { ...item, fetchedAt: old.fetchedAt, sortDate: item.publishedAt ?? old.fetchedAt }
        : item,
    );
  }
  const sorted = [...merged.values()].sort(compareNewest);
  return { items: sorted.slice(0, keep), removedIds: sorted.slice(keep).map((i) => i.id) };
}

/** What the user can change on a feed. Everything else belongs to fetching. */
export type FeedEdit = Pick<Feed, 'customTitle' | 'categoryId'>;

/**
 * Two writers touch a feed: the user (title, category) and fetching (status,
 * metadata). A fetch that started before an edit carries the old values, so
 * when its result lands, the user's fields are taken from the latest copy.
 */
export function withUserFields(fetched: Feed, latest: Feed): Feed {
  return { ...fetched, customTitle: latest.customTitle, categoryId: latest.categoryId };
}

export const CATEGORY_COLORS = 6; // --cat-0 … --cat-5
const MAX_CATEGORY_NAME = 40;

/**
 * The color for a new category: the least used one, so colors stay as
 * distinct as possible; on a tie, the one after the newest category's color
 * (5 seeded categories use 0-4, so the next one gets 5).
 */
export function nextColorIndex(categories: Category[]): number {
  const uses = Array.from({ length: CATEGORY_COLORS }, () => 0);
  for (const c of categories) uses[c.colorIndex % CATEGORY_COLORS]++;
  const newest = categories.reduce<Category | null>((a, c) => (!a || c.order > a.order ? c : a), null);
  const start = newest ? (newest.colorIndex + 1) % CATEGORY_COLORS : 0;
  const least = Math.min(...uses);
  for (let i = 0; i < CATEGORY_COLORS; i++) {
    const index = (start + i) % CATEGORY_COLORS;
    if (uses[index] === least) return index;
  }
  return start;
}

/**
 * The id if that category still exists, otherwise null (Uncategorized). A form
 * keeps the id it was given, but the category can be deleted while it is open
 * (on the same page or in another tab); a feed saved with a missing id would
 * belong to no group and vanish from the sidebar and the feeds list.
 */
export function existingCategoryId(categories: Category[], id: string | null | undefined): string | null {
  return id && categories.some((c) => c.id === id) ? id : null;
}

/** null when the name is fine; otherwise the message to show next to the field. */
export function categoryNameError(name: string, categories: Category[], exceptId?: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter a name';
  if (trimmed.length > MAX_CATEGORY_NAME) return `Keep it under ${MAX_CATEGORY_NAME} characters`;
  if (trimmed.toLowerCase() === 'uncategorized') return '"Uncategorized" is reserved for feeds without a category';
  const taken = categories.find((c) => c.id !== exceptId && c.name.toLowerCase() === trimmed.toLowerCase());
  return taken ? `You already have a category called ${taken.name}` : null;
}

export function feedTitle(feed: Feed): string {
  return feed.customTitle || feed.title;
}

export function snapshotOf(item: Item, feed: Feed | undefined): BookmarkSnapshot {
  return {
    feedId: item.feedId,
    title: item.title,
    link: item.link,
    feedTitle: feed ? feedTitle(feed) : '',
    excerpt: item.excerpt,
    publishedAt: item.publishedAt,
    hasFullContent: item.hasFullContent,
  };
}

// ── Selectors ──────────────────────────────────────────────────────────────

function inFilter(state: LibraryState, item: Item, filter: ListFilter): boolean {
  if (filter.kind === 'all') return true;
  if (filter.kind === 'feed') return item.feedId === filter.id;
  const categoryId = state.feeds[item.feedId]?.categoryId ?? null;
  return filter.id === UNCATEGORIZED ? categoryId === null : categoryId === filter.id;
}

export function visibleItems(state: LibraryState, filter: ListFilter, sort: SortOrder = 'newest'): Item[] {
  const list = Object.values(state.items).filter((item) => inFilter(state, item, filter));
  list.sort(compareNewest);
  return sort === 'oldest' ? list.reverse() : list;
}

/** Unread ids in a list: what "Mark all as read" marks (and Undo restores). */
export function unreadIdsIn(state: LibraryState, filter: ListFilter): string[] {
  return Object.values(state.items)
    .filter((item) => !state.readIds.has(item.id) && inFilter(state, item, filter))
    .map((item) => item.id);
}

/** A row of the Saved list. */
export interface SavedEntry {
  /** The live item when the library still has it, else one rebuilt from the snapshot */
  item: Item;
  bookmark: Bookmark;
  /** Only the snapshot is left: the item was pruned (200 per feed) or its feed removed */
  archived: boolean;
  /** Its feed was removed (the row says "source removed") */
  sourceRemoved: boolean;
}

/**
 * The Saved list, newest first by date saved or by the item's own date.
 * Bookmarks outlive their items, so a missing item is rebuilt from the
 * snapshot. Its full content was deleted with it, so it opens the original.
 */
export function savedEntries(state: LibraryState, sort: SavedSort): SavedEntry[] {
  const entries = Object.values(state.bookmarks).map((bookmark): SavedEntry => {
    const { snapshot, itemId, savedAt } = bookmark;
    const live = state.items[itemId];
    const feedId = live?.feedId ?? snapshot.feedId;
    const sourceRemoved = feedId ? !state.feeds[feedId] : false;
    if (live && !sourceRemoved) return { item: live, bookmark, archived: false, sourceRemoved };
    const item: Item = {
      id: itemId,
      feedId: feedId ?? '',
      title: snapshot.title,
      link: snapshot.link,
      publishedAt: snapshot.publishedAt,
      sortDate: snapshot.publishedAt ?? savedAt,
      fetchedAt: savedAt,
      excerpt: snapshot.excerpt,
      hasFullContent: false,
    };
    return { item, bookmark, archived: true, sourceRemoved };
  });
  const key = (e: SavedEntry) => (sort === 'saved' ? e.bookmark.savedAt : e.item.sortDate);
  return entries.sort((a, b) => key(b).localeCompare(key(a)) || a.item.id.localeCompare(b.item.id));
}

export interface UnreadCounts {
  total: number;
  byFeed: Record<string, number>;
  byCategory: Record<string, number>;
  uncategorized: number;
}

export function unreadCounts(state: LibraryState): UnreadCounts {
  const counts: UnreadCounts = { total: 0, byFeed: {}, byCategory: {}, uncategorized: 0 };
  for (const item of Object.values(state.items)) {
    if (state.readIds.has(item.id)) continue;
    const feed = state.feeds[item.feedId];
    if (!feed) continue;
    counts.total++;
    counts.byFeed[feed.id] = (counts.byFeed[feed.id] ?? 0) + 1;
    if (feed.categoryId === null) counts.uncategorized++;
    else counts.byCategory[feed.categoryId] = (counts.byCategory[feed.categoryId] ?? 0) + 1;
  }
  return counts;
}

/** Newest item date per feed (for the "stale" rule). */
export function newestItemDates(state: LibraryState): Record<string, string> {
  const newest: Record<string, string> = {};
  for (const item of Object.values(state.items)) {
    if (!newest[item.feedId] || item.sortDate > newest[item.feedId]) newest[item.feedId] = item.sortDate;
  }
  return newest;
}

export function healthSummary(state: LibraryState, now: number): Record<FeedHealth, number> {
  const newest = newestItemDates(state);
  const summary: Record<FeedHealth, number> = { active: 0, stale: 0, error: 0 };
  for (const feed of Object.values(state.feeds)) summary[feedHealth(feed, newest[feed.id] ?? null, now)]++;
  return summary;
}

export interface DayGroup {
  key: string;
  label: string;
  items: Item[];
}

/** Groups a sorted list by local calendar day: Today, Yesterday, weekday, date. */
export function groupByDay(items: Item[], now: Date, locale = 'en-GB'): DayGroup[] {
  const groups: DayGroup[] = [];
  const today = startOfDay(now);
  for (const item of items) {
    const date = new Date(item.sortDate);
    const day = startOfDay(date);
    const key = String(day);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, label: dayLabel(date, Math.round((today - day) / 86_400_000), locale), items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

function dayLabel(date: Date, daysAgo: number, locale: string): string {
  if (daysAgo <= 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo < 7) return date.toLocaleDateString(locale, { weekday: 'long' });
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

// ── Small utilities ────────────────────────────────────────────────────────

function compareNewest(a: Item, b: Item): number {
  return a.sortDate < b.sortDate ? 1 : a.sortDate > b.sortDate ? -1 : a.id.localeCompare(b.id);
}

function byId<T extends { id: string }>(list: T[]): Record<string, T> {
  return Object.fromEntries(list.map((x) => [x.id, x]));
}

function sortCategories(list: Category[]): Category[] {
  return [...list].sort((a, b) => a.order - b.order);
}

function withoutFeedItems(items: Record<string, Item>, feedId: string): Record<string, Item> {
  return Object.fromEntries(Object.entries(items).filter(([, item]) => item.feedId !== feedId));
}

function keepExisting(readIds: ReadonlySet<string>, items: Record<string, Item>): ReadonlySet<string> {
  return new Set([...readIds].filter((id) => id in items));
}

function omit<T>(record: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _omitted, ...rest } = record;
  return rest;
}
