import { ArrowLeft, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Circle, CircleCheck, ExternalLink, FileX } from 'lucide-react';
import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { EmptyState } from '@/components/EmptyState/EmptyState.tsx';
import { FeedIcon } from '@/components/FeedIcon/FeedIcon.tsx';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import { useLibrary } from '@/hooks/useLibrary.ts';
import type { RestoreState } from '@/hooks/useRouteFocus.ts';
import { getContent } from '@/lib/db.ts';
import { formatFullDate } from '@/lib/format.ts';
import { feedTitle, visibleItems, type LastList, type LibraryState } from '@/lib/library.ts';
import { cleanArticleHtml } from '@/lib/sanitize.ts';
import type { Item } from '@/lib/types.ts';
import type { LibraryActions } from '@/state/library-context.ts';
import styles from './ReaderView.module.scss';

/** The list to walk: the one the item was opened from, else All Items (a direct link). */
function listFor(state: LibraryState, itemId: string): LastList {
  if (state.lastList?.ids.includes(itemId)) return state.lastList;
  return { ids: visibleItems(state, { kind: 'all' }).map((i) => i.id), path: '/app', title: 'All Items' };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'the original site';
  }
}

export function ReaderView() {
  const { itemId = '' } = useParams();
  const { state, actions } = useLibrary();
  const item = state.items[itemId];

  if (state.status !== 'ready') return <ReaderSkeleton />;
  if (!item) {
    return (
      <div className={styles.page}>
        <title>Article not found · Frontpage</title>
        <h1 tabIndex={-1} className="visually-hidden">
          Article not found
        </h1>
        <EmptyState icon={FileX} title="This article isn't here anymore" action={<Link to="/app">Go to All Items</Link>}>
          Feeds keep their 200 newest articles, so older ones are removed. Its feed may also have been deleted.
        </EmptyState>
      </div>
    );
  }
  // Keyed: a new article (Next) starts with fresh content state
  return <Article key={item.id} item={item} state={state} actions={actions} />;
}

interface ArticleProps {
  item: Item;
  state: LibraryState;
  actions: LibraryActions;
}

function Article({ item, state, actions }: ArticleProps) {
  const { markRead, markUnread } = actions;
  const announce = useAnnounce();
  const feed = state.feeds[item.feedId];
  const source = feed ? feedTitle(feed) : 'Unknown source';
  const unread = !state.readIds.has(item.id);
  const list = useMemo(() => listFor(state, item.id), [state, item.id]);
  const index = list.ids.indexOf(item.id);
  const prev = index > 0 ? state.items[list.ids[index - 1]] : undefined;
  const next = index >= 0 && index < list.ids.length - 1 ? state.items[list.ids[index + 1]] : undefined;
  const host = hostOf(item.link);

  // Content lives in its own store (the list never loads HTML): fetch it here.
  // undefined = loading, null = none stored
  const [html, setHtml] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    getContent(item.id)
      .then((content) => active && setHtml(content?.html ?? null))
      .catch(() => active && setHtml(null));
    return () => {
      active = false;
    };
  }, [item.id]);
  // Depends on the values it reads, not on `item`: a feed refresh replaces the
  // item object, and re-sanitizing unchanged HTML would be wasted work
  const { link, hasFullContent } = item;
  const clean = useMemo(() => (html && hasFullContent ? cleanArticleHtml(html, link) : null), [html, link, hasFullContent]);

  // Opening an article marks it read, once per article (not again after "Mark unread")
  const markOpened = useEffectEvent(() => {
    if (!state.readIds.has(item.id)) markRead([item.id]);
  });
  useEffect(() => markOpened(), [item.id]);

  function toggleRead() {
    if (unread) markRead([item.id]);
    else markUnread([item.id]);
    announce(unread ? 'Marked as read' : 'Marked as unread');
  }

  const saved = item.id in state.bookmarks;
  function toggleSaved() {
    announce(actions.toggleBookmark(item) ? 'Saved' : 'Removed from Saved');
  }

  const backState: RestoreState = { restoreScroll: true };

  return (
    <div className={styles.page}>
      <title>{`${item.title} · Frontpage`}</title>
      <article className={styles.article} lang={feed?.language || undefined} aria-labelledby="reader-title">
        <Link to={list.path} state={backState} className={styles.back}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to {list.title}
        </Link>

        <header className={styles.header}>
          <p className={styles.source}>
            <FeedIcon title={source} iconUrl={feed?.iconUrl} />
            {feed ? <Link to={`/app/feed/${feed.id}`}>{source}</Link> : source}
          </p>
          <h1 id="reader-title" tabIndex={-1} className={styles.title}>
            {item.title}
          </h1>
          <p className={styles.byline}>
            {item.author && <>By {item.author} · </>}
            {item.publishedAt ? (
              <time dateTime={item.publishedAt}>{formatFullDate(item.publishedAt)}</time>
            ) : (
              'Date unknown'
            )}
          </p>
          <div className={styles.actions}>
            {/* A true toggle: the name stays "Save", aria-pressed and the filled icon say it is */}
            <button type="button" className={styles.action} aria-pressed={saved} onClick={toggleSaved}>
              {saved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
              Save
            </button>
            <button type="button" className={styles.action} onClick={toggleRead}>
              {unread ? <CircleCheck size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
              {unread ? 'Mark as read' : 'Mark as unread'}
            </button>
            <a href={item.link} target="_blank" rel="noopener noreferrer" className={styles.action}>
              <ExternalLink size={16} aria-hidden="true" />
              Open original<span className="visually-hidden"> (opens in new tab)</span>
            </a>
          </div>
        </header>

        {html === undefined ? (
          <ContentSkeleton />
        ) : clean ? (
          // Sanitized by cleanArticleHtml (DOMPurify allow-list) just above
          // oxlint-disable-next-line react/no-danger
          <div className="readerContent" dangerouslySetInnerHTML={{ __html: clean }} />
        ) : (
          <div className="readerContent">
            {item.excerpt && <p>{item.excerpt}</p>}
            <p className={styles.summaryNote}>
              This feed only shares a summary.{' '}
              <a href={item.link} target="_blank" rel="noopener noreferrer">
                Read the full article on {host}
                <span className="visually-hidden"> (opens in new tab)</span>
              </a>
            </p>
          </div>
        )}

        <footer className={styles.footer}>
          <p>
            <a href={item.link} target="_blank" rel="noopener noreferrer">
              Read the original on {host}
              <span className="visually-hidden"> (opens in new tab)</span>
            </a>
          </p>
          <nav aria-label="Article" className={styles.pager}>
            <NeighborLink item={prev} direction="previous" />
            <NeighborLink item={next} direction="next" />
          </nav>
        </footer>
      </article>
    </div>
  );
}

/** Previous / Next with the neighbor's title; a disabled-looking text at the ends. */
function NeighborLink({ item, direction }: { item: Item | undefined; direction: 'previous' | 'next' }) {
  const label = direction === 'previous' ? 'Previous' : 'Next';
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight;
  if (!item) {
    return (
      <span className={styles.neighbor} data-direction={direction} aria-disabled="true">
        <span className={styles.neighborLabel}>{label}</span>
        <span className={styles.neighborTitle}>{direction === 'previous' ? 'This is the first article' : 'This is the last article'}</span>
      </span>
    );
  }
  return (
    <Link to={`/app/read/${encodeURIComponent(item.id)}`} className={styles.neighbor} data-direction={direction} rel={direction === 'previous' ? 'prev' : 'next'}>
      <span className={styles.neighborLabel}>
        {direction === 'previous' && <Icon size={16} aria-hidden="true" />}
        {label}
        {direction === 'next' && <Icon size={16} aria-hidden="true" />}
      </span>
      <span className={styles.neighborTitle}>{item.title}</span>
    </Link>
  );
}

function ContentSkeleton() {
  return (
    <div className={styles.contentSkeleton} aria-busy="true">
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} style={{ width: i % 4 === 3 ? '60%' : '100%' }} />
      ))}
    </div>
  );
}

function ReaderSkeleton() {
  return (
    <div className={styles.page} aria-busy="true">
      <div className={styles.article}>
        <span className={styles.titleSkeleton} />
        <ContentSkeleton />
      </div>
    </div>
  );
}
