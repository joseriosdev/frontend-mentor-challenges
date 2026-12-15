import { Circle, CircleCheck, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { CategoryTag } from '@/components/CategoryTag/CategoryTag.tsx';
import { FeedIcon } from '@/components/FeedIcon/FeedIcon.tsx';
import { UnreadDot } from '@/components/UnreadDot/UnreadDot.tsx';
import { formatFullDate, formatRelativeTime } from '@/lib/format.ts';
import { feedTitle } from '@/lib/library.ts';
import type { Category, Feed, Item } from '@/lib/types.ts';
import styles from './ItemRow.module.scss';

export interface ItemRowProps {
  item: Item;
  feed: Feed | undefined;
  /** Shown as a tag in mixed lists (All Items); omitted when filtered by category */
  category?: Category;
  unread: boolean;
  now: number;
  /** The item was opened (title or "Open original"): it becomes read */
  onOpen: (item: Item) => void;
  onToggleRead: (item: Item, unread: boolean) => void;
}

/**
 * One item in the Comfortable layout (the preview's). An <article> labelled by
 * its title. In the DOM the h3 comes first, so heading navigation lands on the
 * title; CSS grid areas put the meta line visually above it.
 */
export function ItemRow({ item, feed, category, unread, now, onOpen, onToggleRead }: ItemRowProps) {
  const titleId = `item-title-${item.id}`;
  const source = feed ? feedTitle(feed) : 'Unknown source';

  return (
    <article className={styles.row} aria-labelledby={titleId} data-read={!unread}>
      <h3 id={titleId} className={styles.title}>
        {/* Full articles open in the reader; summaries open the original site */}
        {item.hasFullContent ? (
          <Link to={`/app/read/${encodeURIComponent(item.id)}`} className={styles.titleLink} onClick={() => onOpen(item)}>
            {unread && <span className="visually-hidden">Unread, </span>}
            {item.title || 'Untitled'}
          </Link>
        ) : (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.titleLink}
            onClick={() => onOpen(item)}
          >
            {unread && <span className="visually-hidden">Unread, </span>}
            {item.title || 'Untitled'}
            <span className="visually-hidden"> (opens in new tab)</span>
          </a>
        )}
      </h3>
      <p className={styles.meta}>
        <FeedIcon title={source} iconUrl={feed?.iconUrl} size={0.875} />
        <span className={styles.source}>{source}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={item.sortDate} title={item.publishedAt ? formatFullDate(item.sortDate) : 'Date unknown'}>
          {formatRelativeTime(item.sortDate, now)}
        </time>
      </p>
      {item.excerpt && <p className={styles.excerpt}>{item.excerpt}</p>}
      {category && (
        <p className={styles.tag}>
          <CategoryTag category={category} />
        </p>
      )}
      <div className={styles.actions}>
        {/* The name says what the button does next; it changes with the state,
            so no aria-pressed (a pressed state plus a changing name confuses) */}
        <button
          type="button"
          className={styles.action}
          aria-label={unread ? 'Mark as read' : 'Mark as unread'}
          title={unread ? 'Mark as read' : 'Mark as unread'}
          onClick={() => onToggleRead(item, unread)}
        >
          {unread ? <CircleCheck size={18} aria-hidden="true" /> : <Circle size={18} aria-hidden="true" />}
        </button>
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.action}
          aria-label="Open original (opens in new tab)"
          title="Open original"
          onClick={() => onOpen(item)}
        >
          <ExternalLink size={18} aria-hidden="true" />
        </a>
      </div>
      <span className={styles.dot}>
        <UnreadDot unread={unread} />
      </span>
    </article>
  );
}
