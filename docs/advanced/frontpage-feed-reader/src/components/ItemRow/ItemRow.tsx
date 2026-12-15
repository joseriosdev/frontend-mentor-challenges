import { CategoryTag } from '@/components/CategoryTag/CategoryTag.tsx';
import { FeedIcon } from '@/components/FeedIcon/FeedIcon.tsx';
import { Highlight } from '@/components/Highlight/Highlight.tsx';
import { ItemTitleLink, OpenOriginal, ReadToggle, SaveToggle } from '@/components/ItemParts/ItemParts.tsx';
import { UnreadDot } from '@/components/UnreadDot/UnreadDot.tsx';
import { formatFullDate, formatRelativeTime } from '@/lib/format.ts';
import { itemDisplay, type SavedInfo } from '@/components/ItemParts/item-display.ts';
import type { Category, Feed, Item } from '@/lib/types.ts';
import styles from './ItemRow.module.scss';

export type { SavedInfo };

export interface ItemRowProps {
  item: Item;
  feed: Feed | undefined;
  /** Shown as a tag in mixed lists (All Items); omitted when filtered by category */
  category?: Category;
  unread: boolean;
  saved: boolean;
  /** Rows of the Saved list: when it was saved, and whether only its snapshot is left */
  savedInfo?: SavedInfo;
  /** Search results: these terms are marked in the title and excerpt */
  highlight?: string[];
  now: number;
  /** The item was opened (title or "Open original"): it becomes read */
  onOpen: (item: Item) => void;
  onToggleRead: (item: Item, unread: boolean) => void;
  onToggleSaved: (item: Item) => void;
}

/**
 * One item as a list row: Comfortable (the preview's, with excerpt and tag)
 * or Compact (one line). An <article> labelled by its title. In the DOM the
 * h3 comes first, so heading navigation lands on the title; CSS grid areas
 * put the meta line visually above it.
 */
export function ItemRow(props: ItemRowProps & { variant?: 'comfortable' | 'compact' }) {
  const { item, feed, category, saved, savedInfo, highlight, now, onOpen, onToggleRead, onToggleSaved, variant = 'comfortable' } = props;
  const { archived, unread, titleId, source } = itemDisplay(props);
  const removed = savedInfo?.sourceRemoved && <span className={styles.removed}> (source removed)</span>;
  const published = (
    <time dateTime={item.sortDate} title={item.publishedAt ? formatFullDate(item.sortDate) : 'Date unknown'}>
      {formatRelativeTime(item.sortDate, now)}
    </time>
  );

  // Compact: dot · icon · title · source (from md) · time · Save (from md)
  if (variant === 'compact') {
    return (
      <article className={styles.compact} aria-labelledby={titleId} data-read={!unread}>
        <h3 id={titleId} className={styles.compactTitle}>
          <ItemTitleLink item={item} unread={unread} highlight={highlight} className={styles.titleLink} onOpen={onOpen} />
        </h3>
        <span className={styles.dot}>
          <UnreadDot unread={unread} />
        </span>
        <span className={styles.compactIcon}>
          <FeedIcon title={source} iconUrl={feed?.iconUrl} size={0.875} />
        </span>
        <span className={styles.compactSource}>
          {source}
          {removed}
        </span>
        <span className={styles.compactTime}>{published}</span>
        <div className={styles.compactActions}>
          <SaveToggle item={item} saved={saved} className={styles.action} size={16} onToggle={onToggleSaved} />
        </div>
      </article>
    );
  }

  return (
    <article className={styles.row} aria-labelledby={titleId} data-read={!unread}>
      <h3 id={titleId} className={styles.title}>
        <ItemTitleLink item={item} unread={unread} highlight={highlight} className={styles.titleLink} onOpen={onOpen} />
      </h3>
      <p className={styles.meta}>
        <FeedIcon title={source} iconUrl={feed?.iconUrl} size={0.875} />
        <span className={styles.source}>
          {source}
          {removed}
        </span>
        <span aria-hidden="true">·</span>
        {published}
        {savedInfo && (
          <>
            <span aria-hidden="true">·</span>
            <time dateTime={savedInfo.savedAt} title={formatFullDate(savedInfo.savedAt)}>
              Saved {formatRelativeTime(savedInfo.savedAt, now)}
            </time>
          </>
        )}
      </p>
      {item.excerpt && (
        <p className={styles.excerpt}>
          <Highlight text={item.excerpt} terms={highlight} />
        </p>
      )}
      {category && (
        <p className={styles.tag}>
          <CategoryTag category={category} />
        </p>
      )}
      <div className={styles.actions}>
        {!archived && <ReadToggle item={item} unread={unread} className={styles.action} onToggle={onToggleRead} />}
        <SaveToggle item={item} saved={saved} className={styles.action} onToggle={onToggleSaved} />
        <OpenOriginal item={item} className={styles.action} onOpen={onOpen} />
      </div>
      <span className={styles.dot}>
        <UnreadDot unread={unread} />
      </span>
    </article>
  );
}
