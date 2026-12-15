import { DayHeading } from '@/components/DayHeading/DayHeading.tsx';
import { ItemRow } from '@/components/ItemRow/ItemRow.tsx';
import type { DayGroup } from '@/lib/library.ts';
import type { Category, Feed, Item } from '@/lib/types.ts';

interface ItemListProps {
  groups: DayGroup[];
  feeds: Record<string, Feed>;
  categories: Category[];
  readIds: ReadonlySet<string>;
  /** Mixed lists show each item's category tag */
  showCategory: boolean;
  now: number;
  onOpen: (item: Item) => void;
  onToggleRead: (item: Item, unread: boolean) => void;
}

/** Day groups, each a <section> labelled by its h2, holding a list of items. */
export function ItemList({ groups, feeds, categories, readIds, showCategory, now, onOpen, onToggleRead }: ItemListProps) {
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  return (
    <div>
      {groups.map((group) => {
        const headingId = `day-${group.key}`;
        return (
          <section key={group.key} aria-labelledby={headingId}>
            <DayHeading id={headingId} label={group.label} />
            <ul role="list">
              {group.items.map((item) => {
                const feed = feeds[item.feedId];
                const categoryId = feed?.categoryId;
                return (
                  <li key={item.id}>
                    <ItemRow
                      item={item}
                      feed={feed}
                      category={showCategory && categoryId ? categoryById.get(categoryId) : undefined}
                      unread={!readIds.has(item.id)}
                      now={now}
                      onOpen={onOpen}
                      onToggleRead={onToggleRead}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
