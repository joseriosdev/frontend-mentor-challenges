import { feedTitle } from '@/lib/library.ts';
import type { Feed, Item } from '@/lib/types.ts';

/** Saved list rows: when the item was saved, and what is left of it. */
export interface SavedInfo {
  savedAt: string;
  /** The feed title at save time, shown when the feed is gone */
  sourceTitle: string;
  /** Only the snapshot is left: no read state to show or change */
  archived: boolean;
  sourceRemoved: boolean;
}

interface DisplayInput {
  item: Item;
  feed: Feed | undefined;
  savedInfo?: SavedInfo;
  unread: boolean;
}

/** What every layout (rows and cards) derives from an item the same way. */
export function itemDisplay({ item, feed, savedInfo, unread }: DisplayInput) {
  const archived = savedInfo?.archived ?? false;
  return {
    archived,
    // An archived item has no read state left: it shows as read, without a toggle
    unread: unread && !archived,
    titleId: `item-title-${item.id}`,
    source: feed ? feedTitle(feed) : savedInfo?.sourceTitle || 'Unknown source',
  };
}
