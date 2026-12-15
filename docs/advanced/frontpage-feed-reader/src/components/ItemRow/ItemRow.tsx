import { Bookmark, BookmarkCheck, Circle, CircleCheck, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { CategoryTag } from '@/components/CategoryTag/CategoryTag.tsx';
import { FeedIcon } from '@/components/FeedIcon/FeedIcon.tsx';
import { Highlight } from '@/components/Highlight/Highlight.tsx';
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

export interface SavedInfo {
  savedAt: string;
  /** The feed title at save time, shown when the feed is gone */
  sourceTitle: string;
  /** Only the snapshot is left: no read state to show or change */
  archived: boolean;
  sourceRemoved: boolean;
}

/**
 * One item in the Comfortable layout (the preview's). An <article> labelled by
 * its title. In the DOM the h3 comes first, so heading navigation lands on the
 * title; CSS grid areas put the meta line visually above it.
 */
export function ItemRow(props: ItemRowProps) {
  const { item, feed, category, saved, savedInfo, highlight, now, onOpen, onToggleRead, onToggleSaved } = props;
  const title = <Highlight text={item.title || 'Untitled'} terms={highlight} />;
  const archived = savedInfo?.archived ?? false;
  const unread = props.unread && !archived;
  const titleId = `item-title-${item.id}`;
  const source = feed ? feedTitle(feed) : savedInfo?.sourceTitle || 'Unknown source';

  return (
    <article className={styles.row} aria-labelledby={titleId} data-read={!unread}>
      <h3 id={titleId} className={styles.title}>
        {/* Full articles open in the reader; summaries open the original site */}
        {item.hasFullContent ? (
          <Link to={`/app/read/${encodeURIComponent(item.id)}`} className={styles.titleLink} onClick={() => onOpen(item)}>
            {unread && <span className="visually-hidden">Unread, </span>}
            {title}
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
            {title}
            <span className="visually-hidden"> (opens in new tab)</span>
          </a>
        )}
      </h3>
      <p className={styles.meta}>
        <FeedIcon title={source} iconUrl={feed?.iconUrl} size={0.875} />
        <span className={styles.source}>
          {source}
          {savedInfo?.sourceRemoved && <span className={styles.removed}> (source removed)</span>}
        </span>
        <span aria-hidden="true">·</span>
        <time dateTime={item.sortDate} title={item.publishedAt ? formatFullDate(item.sortDate) : 'Date unknown'}>
          {formatRelativeTime(item.sortDate, now)}
        </time>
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
        {/* The name says what the button does next; it changes with the state,
            so no aria-pressed (a pressed state plus a changing name confuses) */}
        {!archived && (
          <button
            type="button"
            className={styles.action}
            aria-label={unread ? 'Mark as read' : 'Mark as unread'}
            title={unread ? 'Mark as read' : 'Mark as unread'}
            onClick={() => onToggleRead(item, unread)}
          >
            {unread ? <CircleCheck size={18} aria-hidden="true" /> : <Circle size={18} aria-hidden="true" />}
          </button>
        )}
        {/* A true toggle: the name stays "Save", aria-pressed says whether it is */}
        <button
          type="button"
          className={styles.action}
          aria-label="Save"
          aria-pressed={saved}
          title={saved ? 'Saved' : 'Save'}
          onClick={() => onToggleSaved(item)}
        >
          {saved ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}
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
