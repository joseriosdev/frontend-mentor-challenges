import { DayHeading } from '@/components/DayHeading/DayHeading.tsx';
import { ItemRow, type SavedInfo } from '@/components/ItemRow/ItemRow.tsx';
import type { DayGroup } from '@/lib/library.ts';
import type { Bookmark, Category, Feed, Item } from '@/lib/types.ts';

interface ItemListProps {
  /** Day groups; a group with an empty label is a plain list (Saved) */
  groups: DayGroup[];
  feeds: Record<string, Feed>;
  categories: Category[];
  readIds: ReadonlySet<string>;
  bookmarks: Record<string, Bookmark>;
  /** Saved list only: per item id, when it was saved and what is left of it */
  savedInfo?: Record<string, SavedInfo>;
  /** Search results: terms to mark */
  highlight?: string[];
  /** Mixed lists show each item's category tag */
  showCategory: boolean;
  now: number;
  onOpen: (item: Item) => void;
  onToggleRead: (item: Item, unread: boolean) => void;
  onToggleSaved: (item: Item) => void;
}

/** Day groups, each a <section> labelled by its h2, holding a list of items. */
export function ItemList(props: ItemListProps) {
  const { groups, feeds, categories, readIds, bookmarks, savedInfo, highlight, showCategory, now, onOpen, onToggleRead, onToggleSaved } = props;
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  function renderItems(items: Item[]) {
    return (
      <ul role="list">
        {items.map((item) => {
          const feed = feeds[item.feedId];
          const categoryId = feed?.categoryId;
          return (
            <li key={item.id}>
              <ItemRow
                item={item}
                feed={feed}
                category={showCategory && categoryId ? categoryById.get(categoryId) : undefined}
                unread={!readIds.has(item.id)}
                saved={item.id in bookmarks}
                savedInfo={savedInfo?.[item.id]}
                highlight={highlight}
                now={now}
                onOpen={onOpen}
                onToggleRead={onToggleRead}
                onToggleSaved={onToggleSaved}
              />
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div>
      {groups.map((group) => {
        if (!group.label) return <div key={group.key}>{renderItems(group.items)}</div>;
        const headingId = `day-${group.key}`;
        return (
          <section key={group.key} aria-labelledby={headingId}>
            <DayHeading id={headingId} label={group.label} />
            {renderItems(group.items)}
          </section>
        );
      })}
    </div>
  );
}
