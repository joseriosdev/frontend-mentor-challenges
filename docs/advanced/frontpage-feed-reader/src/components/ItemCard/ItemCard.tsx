import { useState } from 'react';
import { CategoryTag } from '@/components/CategoryTag/CategoryTag.tsx';
import { FeedIcon } from '@/components/FeedIcon/FeedIcon.tsx';
import { Highlight } from '@/components/Highlight/Highlight.tsx';
import { itemDisplay } from '@/components/ItemParts/item-display.ts';
import { ItemTitleLink, OpenOriginal, ReadToggle, SaveToggle } from '@/components/ItemParts/ItemParts.tsx';
import type { ItemRowProps } from '@/components/ItemRow/ItemRow.tsx';
import { UnreadDot } from '@/components/UnreadDot/UnreadDot.tsx';
import { formatFullDate, formatRelativeTime, letterFor, sourceColor } from '@/lib/format.ts';
import styles from './ItemCard.module.scss';

/**
 * One item as a card: image on top (16:9), or, when the feed has none or it
 * fails to load, a block in the source's color with its letter and name, so
 * a card never shows an empty gap. The title comes first in the DOM (heading
 * navigation lands on it); CSS order puts the media above it.
 */
export function ItemCard(props: ItemRowProps) {
  const { item, feed, category, saved, highlight, now, onOpen, onToggleRead, onToggleSaved, savedInfo } = props;
  const { archived, unread, titleId, source } = itemDisplay(props);
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = item.imageUrl && !imageFailed;

  return (
    <article className={styles.card} aria-labelledby={titleId} data-read={!unread}>
      <h3 id={titleId} className={styles.title}>
        <ItemTitleLink item={item} unread={unread} highlight={highlight} className={styles.titleLink} onOpen={onOpen} />
      </h3>
      {/* Decorative: the title and the source name say what it is */}
      <div className={styles.media} aria-hidden="true">
        {showImage ? (
          <img
            src={item.imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className={styles.sourceBlock} style={{ background: sourceColor(source) }}>
            <span className={styles.letter}>{letterFor(source)}</span>
            <span className={styles.sourceName}>{source}</span>
          </div>
        )}
      </div>
      <p className={styles.meta}>
        <UnreadDot unread={unread} />
        <FeedIcon title={source} iconUrl={feed?.iconUrl} size={0.875} />
        <span className={styles.source}>
          {source}
          {savedInfo?.sourceRemoved && <span className={styles.removed}> (source removed)</span>}
        </span>
        <span aria-hidden="true">·</span>
        <time dateTime={item.sortDate} title={item.publishedAt ? formatFullDate(item.sortDate) : 'Date unknown'}>
          {formatRelativeTime(item.sortDate, now)}
        </time>
      </p>
      {item.excerpt && (
        <p className={styles.excerpt}>
          <Highlight text={item.excerpt} terms={highlight} />
        </p>
      )}
      <div className={styles.footer}>
        {category && <CategoryTag category={category} />}
        <div className={styles.actions}>
          {!archived && <ReadToggle item={item} unread={unread} className={styles.action} onToggle={onToggleRead} />}
          <SaveToggle item={item} saved={saved} className={styles.action} onToggle={onToggleSaved} />
          <OpenOriginal item={item} className={styles.action} onOpen={onOpen} />
        </div>
      </div>
    </article>
  );
}
