// Repository over IndexedDB (via the tiny `idb` promise wrapper). The rest of
// the app calls these functions and never sees a transaction or a store name.
// Every write tells the other open tabs which stores changed (sync.ts).
//
// Stores (database "frontpage", version 1), see spec §9:
//   feeds       key id, index url (unique)
//   categories  key id
//   items       key id, indexes feedId, sortDate   (no HTML: lists stay light)
//   contents    key itemId                         (raw HTML, read by the reader)
//   readItems   key itemId → readAt
//   bookmarks   key itemId, index savedAt
//   prefs       key 'prefs'
//   meta        key → value (seededAt, lastVisitAt)

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { mergeItems, withUserFields, type FeedEdit } from './library.ts';
import { postChange } from './sync.ts';
import type { Bookmark, Category, Feed, Item, ItemContent } from './types.ts';

interface FrontpageDB extends DBSchema {
  feeds: { key: string; value: Feed; indexes: { url: string } };
  categories: { key: string; value: Category };
  items: { key: string; value: Item; indexes: { feedId: string; sortDate: string } };
  contents: { key: string; value: ItemContent };
  readItems: { key: string; value: { itemId: string; readAt: string } };
  bookmarks: { key: string; value: Bookmark; indexes: { savedAt: string } };
  prefs: { key: string; value: unknown };
  meta: { key: string; value: unknown };
}

const DB_NAME = 'frontpage';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<FrontpageDB>> | null = null;

/** Opens (and on first use creates) the database. One connection per tab. */
export function openFrontpageDb(): Promise<IDBPDatabase<FrontpageDB>> {
  dbPromise ??= openDB<FrontpageDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Runs only when the version goes up; version 1 = first visit
      const feeds = db.createObjectStore('feeds', { keyPath: 'id' });
      feeds.createIndex('url', 'url', { unique: true });
      db.createObjectStore('categories', { keyPath: 'id' });
      const items = db.createObjectStore('items', { keyPath: 'id' });
      items.createIndex('feedId', 'feedId');
      items.createIndex('sortDate', 'sortDate');
      db.createObjectStore('contents', { keyPath: 'itemId' });
      db.createObjectStore('readItems', { keyPath: 'itemId' });
      const bookmarks = db.createObjectStore('bookmarks', { keyPath: 'itemId' });
      bookmarks.createIndex('savedAt', 'savedAt');
      db.createObjectStore('prefs');
      db.createObjectStore('meta');
    },
    blocking() {
      // A newer version is opening in another tab: let it upgrade
      void dbPromise?.then((db) => db.close());
      dbPromise = null;
    },
  });
  return dbPromise;
}

// ── Load & seed ────────────────────────────────────────────────────────────

export interface LibrarySnapshot {
  feeds: Feed[];
  categories: Category[];
  items: Item[];
  readIds: string[];
  bookmarks: Bookmark[];
}

export async function loadLibrary(): Promise<LibrarySnapshot> {
  const db = await openFrontpageDb();
  const tx = db.transaction(['feeds', 'categories', 'items', 'readItems', 'bookmarks']);
  const [feeds, categories, items, readIds, bookmarks] = await Promise.all([
    tx.objectStore('feeds').getAll(),
    tx.objectStore('categories').getAll(),
    tx.objectStore('items').getAll(),
    tx.objectStore('readItems').getAllKeys(),
    tx.objectStore('bookmarks').getAll(),
  ]);
  return { feeds, categories, items, readIds, bookmarks };
}

/** The shape of src/data/sample-feeds.json that seeding reads. */
export interface SampleFeeds {
  categories: Array<{
    name: string;
    feeds: Array<{ title: string; feedUrl: string; siteUrl?: string; description?: string }>;
  }>;
}

/**
 * First visit: creates the sample categories and feeds. Also used by "Restore
 * the sample feeds": feeds whose URL already exists are skipped, and existing
 * categories (same name) are reused. Returns how many feeds were added.
 */
export async function seedLibrary(seed: SampleFeeds, now: string, newId = () => crypto.randomUUID()): Promise<number> {
  const db = await openFrontpageDb();
  const tx = db.transaction(['feeds', 'categories', 'meta'], 'readwrite');
  const feedStore = tx.objectStore('feeds');
  const categoryStore = tx.objectStore('categories');
  const existingCategories = await categoryStore.getAll();
  let order = existingCategories.length;
  let added = 0;

  for (const group of seed.categories) {
    let category = existingCategories.find((c) => c.name.toLowerCase() === group.name.toLowerCase());
    if (!category) {
      category = { id: newId(), name: group.name, order, colorIndex: order % 6 };
      order++;
      await categoryStore.put(category);
    }
    for (const f of group.feeds) {
      if (await feedStore.index('url').getKey(f.feedUrl)) continue;
      await feedStore.put({
        id: newId(),
        url: f.feedUrl,
        siteUrl: f.siteUrl,
        title: f.title,
        description: f.description,
        categoryId: category.id,
        addedAt: now,
        errorCount: 0,
      });
      added++;
    }
  }
  await tx.objectStore('meta').put(now, 'seededAt');
  await tx.done;
  if (added) postChange(['feeds', 'categories']);
  return added;
}

export async function isSeeded(): Promise<boolean> {
  const db = await openFrontpageDb();
  return (await db.get('meta', 'seededAt')) !== undefined;
}

// ── Feeds & items ──────────────────────────────────────────────────────────

export async function getFeed(id: string): Promise<Feed | undefined> {
  const db = await openFrontpageDb();
  return db.get('feeds', id);
}

/**
 * The user's edit (title, category), applied to the stored copy inside one
 * transaction: a patch, not a whole feed, so it can't overwrite fetch status
 * written in the meantime.
 */
export async function patchFeed(id: string, patch: FeedEdit): Promise<void> {
  const db = await openFrontpageDb();
  const tx = db.transaction('feeds', 'readwrite');
  const stored = await tx.store.get(id);
  if (stored) await tx.store.put({ ...stored, ...patch });
  await tx.done;
  postChange(['feeds']);
}

/**
 * Saves a failed fetch (error, next retry). Skipped if the feed was removed
 * while it was fetching; the user's fields come from the stored copy.
 */
export async function saveFetchFailure(feed: Feed): Promise<Feed | null> {
  const db = await openFrontpageDb();
  const tx = db.transaction('feeds', 'readwrite');
  const stored = await tx.store.get(feed.id);
  const next = stored ? withUserFields(feed, stored) : null;
  if (next) await tx.store.put(next);
  await tx.done;
  if (next) postChange(['feeds']);
  return next;
}

/**
 * Saves a fetch result in one transaction: the updated feed, its merged items
 * (deduplicated by id, pruned to the newest 200) and their HTML. Contents and
 * read rows of pruned items are deleted too, so storage can't grow forever.
 * Returns the feed as saved, its complete item list (for the `feedFetched`
 * action) and how many items are new (for "Feeds updated, 6 new items"), or
 * null if the feed was removed while it was fetching (nothing is written).
 */
export async function saveFetchedItems(
  fetched: Feed,
  incoming: Item[],
  contents: ItemContent[],
): Promise<{ feed: Feed; items: Item[]; added: number } | null> {
  const db = await openFrontpageDb();
  const tx = db.transaction(['feeds', 'items', 'contents', 'readItems'], 'readwrite');
  const itemStore = tx.objectStore('items');

  const stored = await tx.objectStore('feeds').get(fetched.id);
  if (!stored) {
    tx.abort();
    await tx.done.catch(() => {}); // the abort rejects `done`: expected here
    return null;
  }
  const feed = withUserFields(fetched, stored);

  const existing = await itemStore.index('feedId').getAll(feed.id);
  const { items, removedIds } = mergeItems(existing, incoming);
  // New = kept after pruning AND not stored before. Counting `incoming` instead
  // would call a big feed's old entries (Hugging Face sends 900+) "new" on
  // every fetch, though they are pruned again right away.
  const existingIds = new Set(existing.map((i) => i.id));
  const added = items.filter((i) => !existingIds.has(i.id)).length;
  const kept = new Set(items.map((i) => i.id));

  await tx.objectStore('feeds').put(feed);
  for (const item of items) await itemStore.put(item);
  for (const content of contents) {
    if (kept.has(content.itemId)) await tx.objectStore('contents').put(content);
  }
  for (const id of removedIds) {
    await itemStore.delete(id);
    await tx.objectStore('contents').delete(id);
    await tx.objectStore('readItems').delete(id);
  }
  await tx.done;
  postChange(['feeds', 'items']);
  return { feed, items, added };
}

/**
 * Saves a feed the user just added, with its first items (the newest 200) and
 * their HTML, in one transaction. The unique `url` index is the last word on
 * duplicates: if another tab added the same address a moment ago, this
 * returns 'duplicate' instead of failing halfway.
 */
export async function addFeed(
  feed: Feed,
  incoming: Item[],
  contents: ItemContent[],
): Promise<{ ok: true; items: Item[] } | { ok: false; reason: 'duplicate' }> {
  const db = await openFrontpageDb();
  const tx = db.transaction(['feeds', 'items', 'contents'], 'readwrite');
  if (await tx.objectStore('feeds').index('url').getKey(feed.url)) {
    tx.abort();
    await tx.done.catch(() => {}); // the abort rejects `done`: expected here
    return { ok: false, reason: 'duplicate' };
  }
  const { items } = mergeItems([], incoming);
  const kept = new Set(items.map((i) => i.id));
  await tx.objectStore('feeds').add(feed);
  for (const item of items) await tx.objectStore('items').put(item);
  for (const content of contents) {
    if (kept.has(content.itemId)) await tx.objectStore('contents').put(content);
  }
  await tx.done;
  postChange(['feeds', 'items']);
  return { ok: true, items };
}

/** Removes a feed with its items, contents and read rows. Bookmarks stay. */
export async function deleteFeed(feedId: string): Promise<void> {
  const db = await openFrontpageDb();
  const tx = db.transaction(['feeds', 'items', 'contents', 'readItems'], 'readwrite');
  const ids = await tx.objectStore('items').index('feedId').getAllKeys(feedId);
  for (const id of ids) {
    await tx.objectStore('items').delete(id);
    await tx.objectStore('contents').delete(id);
    await tx.objectStore('readItems').delete(id);
  }
  await tx.objectStore('feeds').delete(feedId);
  await tx.done;
  postChange(['feeds', 'items', 'readItems']);
}

export async function getContent(itemId: string): Promise<ItemContent | undefined> {
  const db = await openFrontpageDb();
  return db.get('contents', itemId);
}

// ── Categories ─────────────────────────────────────────────────────────────

/** Saves the whole (reordered or renamed) category list. */
export async function putCategories(categories: Category[]): Promise<void> {
  const db = await openFrontpageDb();
  const tx = db.transaction('categories', 'readwrite');
  for (const category of categories) await tx.store.put(category);
  await tx.done;
  postChange(['categories']);
}

/** Deletes a category and moves its feeds (to another category, or none). */
export async function deleteCategory(
  categoryId: string,
  moveFeedsTo: string | null,
  remaining: Category[],
): Promise<void> {
  const db = await openFrontpageDb();
  const tx = db.transaction(['categories', 'feeds'], 'readwrite');
  for (const feed of await tx.objectStore('feeds').getAll()) {
    if (feed.categoryId === categoryId) await tx.objectStore('feeds').put({ ...feed, categoryId: moveFeedsTo });
  }
  await tx.objectStore('categories').delete(categoryId);
  for (const category of remaining) await tx.objectStore('categories').put(category);
  await tx.done;
  postChange(['categories', 'feeds']);
}

// ── Read state & bookmarks ─────────────────────────────────────────────────

export async function markRead(itemIds: string[], at: string): Promise<void> {
  const db = await openFrontpageDb();
  const tx = db.transaction('readItems', 'readwrite');
  for (const itemId of itemIds) await tx.store.put({ itemId, readAt: at });
  await tx.done;
  postChange(['readItems']);
}

export async function markUnread(itemIds: string[]): Promise<void> {
  const db = await openFrontpageDb();
  const tx = db.transaction('readItems', 'readwrite');
  for (const itemId of itemIds) await tx.store.delete(itemId);
  await tx.done;
  postChange(['readItems']);
}

export async function putBookmark(bookmark: Bookmark): Promise<void> {
  const db = await openFrontpageDb();
  await db.put('bookmarks', bookmark);
  postChange(['bookmarks']);
}

export async function deleteBookmark(itemId: string): Promise<void> {
  const db = await openFrontpageDb();
  await db.delete('bookmarks', itemId);
  postChange(['bookmarks']);
}

// ── Preferences & meta ─────────────────────────────────────────────────────

export async function getPrefs<T>(): Promise<T | undefined> {
  const db = await openFrontpageDb();
  return (await db.get('prefs', 'prefs')) as T | undefined;
}

export async function putPrefs<T>(prefs: T): Promise<void> {
  const db = await openFrontpageDb();
  await db.put('prefs', prefs, 'prefs');
  postChange(['prefs']);
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const db = await openFrontpageDb();
  return (await db.get('meta', key)) as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  const db = await openFrontpageDb();
  await db.put('meta', value, key);
}
