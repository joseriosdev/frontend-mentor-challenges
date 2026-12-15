import { createContext, type Dispatch } from 'react';
import type { FeedEdit, LibraryAction, LibraryState } from '@/lib/library.ts';
import type { Bookmark, Category, Feed, Item } from '@/lib/types.ts';

/** Changes that are saved: the state updates at once, then IndexedDB follows. */
export interface LibraryActions {
  markRead: (ids: string[]) => void;
  markUnread: (ids: string[]) => void;
  /** Saves the item (with a snapshot) or removes it from Saved; returns true when now saved */
  toggleBookmark: (item: Item) => boolean;
  /** Puts back a bookmark exactly as it was (Undo in Saved) */
  restoreBookmark: (bookmark: Bookmark) => void;
  /** Title and category; `feed` is the copy before the edit (for the rollback) */
  editFeed: (feed: Feed, patch: FeedEdit) => void;
  /** Deletes the feed with its items and read history; bookmarks stay */
  removeFeed: (id: string) => void;
  /** Gets the next color; the name must already be valid (categoryNameError) */
  addCategory: (name: string) => Category;
  renameCategory: (id: string, name: string) => void;
  moveCategory: (id: string, direction: 'up' | 'down') => void;
  /** Its feeds go to another category, or to none (null) */
  deleteCategory: (id: string, moveFeedsTo: string | null) => void;
  /** Re-adds the sample feeds that are missing; resolves to how many */
  restoreSampleFeeds: () => Promise<number>;
}

export interface LibraryContextValue {
  state: LibraryState;
  /** Raw dispatch, for state that isn't saved by the provider (fetch progress) */
  dispatch: Dispatch<LibraryAction>;
  actions: LibraryActions;
}

// Separate from LibraryProvider.tsx: a component file should only export
// components, so fast refresh can keep state while you edit it.
export const LibraryContext = createContext<LibraryContextValue | null>(null);
