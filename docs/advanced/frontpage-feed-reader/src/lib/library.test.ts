import { describe, expect, it } from 'vitest';
import { initialLibrary, libraryReducer, unreadCounts, unreadIdsIn, type LibraryState } from './library.ts';
import type { Category, Feed, Item } from './types.ts';

const category = (id: string, order: number): Category => ({ id, name: id, order, colorIndex: order });
const feed = (id: string, categoryId: string | null): Feed => ({
  id,
  url: `https://${id}.example/feed`,
  title: id,
  categoryId,
  addedAt: '2026-03-01T00:00:00Z',
  errorCount: 0,
});
const item = (id: string, feedId: string, day: number): Item => ({
  id,
  feedId,
  title: id,
  link: `https://example.com/${id}`,
  publishedAt: `2026-03-0${day}T10:00:00.000Z`,
  sortDate: `2026-03-0${day}T10:00:00.000Z`,
  fetchedAt: '2026-03-10T00:00:00.000Z',
  excerpt: '',
  hasFullContent: false,
});

function loaded(): LibraryState {
  return libraryReducer(initialLibrary, {
    type: 'libraryLoaded',
    categories: [category('design', 1), category('frontend', 0)],
    feeds: [feed('css', 'frontend'), feed('josh', 'frontend'), feed('nng', 'design')],
    items: [item('a', 'css', 1), item('b', 'css', 2), item('c', 'josh', 3), item('d', 'nng', 4), item('e', 'nng', 5)],
    readIds: ['a', 'd'],
    bookmarks: [],
  });
}

describe('libraryReducer + unreadCounts (unit test 7)', () => {
  it('keeps counts right through mark-all-read, undo and deleting a category', () => {
    let state = loaded();
    expect(state.categories.map((c) => c.id)).toEqual(['frontend', 'design']); // sorted by order
    expect(unreadCounts(state)).toEqual({
      total: 3,
      byFeed: { css: 1, josh: 1, nng: 1 },
      byCategory: { frontend: 2, design: 1 },
      uncategorized: 0,
    });

    // "Mark all in Frontend as read", then Undo with the same ids
    const ids = unreadIdsIn(state, { kind: 'category', id: 'frontend' });
    expect(ids.sort()).toEqual(['b', 'c']);
    state = libraryReducer(state, { type: 'itemsMarkedRead', ids });
    expect(unreadCounts(state)).toMatchObject({ total: 1, byCategory: { design: 1 } });
    state = libraryReducer(state, { type: 'itemsMarkedUnread', ids });
    expect(unreadCounts(state)).toEqual(unreadCounts(loaded())); // exactly as before

    // Delete Frontend without a target: its feeds become uncategorized
    state = libraryReducer(state, { type: 'categoryDeleted', id: 'frontend', moveFeedsTo: null });
    expect(state.feeds.css.categoryId).toBeNull();
    expect(state.feeds.josh.categoryId).toBeNull();
    expect(state.categories).toEqual([{ ...category('design', 1), order: 0 }]);
    expect(unreadCounts(state)).toEqual({
      total: 3,
      byFeed: { css: 1, josh: 1, nng: 1 },
      byCategory: { design: 1 },
      uncategorized: 2,
    });
  });
});
