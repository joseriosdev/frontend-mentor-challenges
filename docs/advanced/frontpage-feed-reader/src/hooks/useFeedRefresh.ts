// Fetches feeds through the proxy and stores the results.
//
// - On mount (once the library is loaded): every feed that is due (never
//   fetched, or older than 15 min), 4 at a time. Each feed's items show up as
//   soon as that feed is done, so a slow feed never blocks the others.
// - Backoff: a feed that failed with a temporary error (timeout, 5xx…) gets a
//   timer to its nextRetryAt (30 s, 1 min, 2 min… see retryDelay).
// - Refresh (all) and Retry now (one) fetch regardless of age.
// - Several tabs: each feed is fetched under a Web Lock named after it, and
//   re-read from IndexedDB inside the lock, so two tabs never fetch the same
//   feed and a tab skips a feed another tab has just refreshed.

import { useCallback, useEffect, useEffectEvent, useRef, type Dispatch } from 'react';
import { fetchFeed } from '@/lib/api.ts';
import { runWithConcurrency } from '@/lib/concurrency.ts';
import { getFeed, saveFetchFailure, saveFetchedItems } from '@/lib/db.ts';
import { normalizeItems } from '@/lib/feed/normalize.ts';
import { parseFeed } from '@/lib/feed/parse-feed.ts';
import { applyFetchFailure, applyFetchSuccess, isDueForRefresh } from '@/lib/fetch-status.ts';
import { feedTitle, type LibraryAction } from '@/lib/library.ts';
import type { Feed, FetchErrorKind } from '@/lib/types.ts';
import { useAnnounce } from './useAnnounce.ts';
import { useLibrary } from './useLibrary.ts';

const CONCURRENCY = 4;

/**
 * due:   the 15-minute rule (opening the dashboard)
 * retry: a backoff timer fired; only if the feed is still failing temporarily
 * force: the user asked (Refresh, Retry now)
 */
type Mode = 'due' | 'retry' | 'force';

type Outcome = { status: 'ok'; added: number } | { status: 'failed'; feed: Feed } | { status: 'skipped' };

/** What the list toolbar and the feed views use (through the outlet context). */
export interface FeedRefresh {
  refreshAll: () => Promise<void>;
  retryFeed: (id: string) => Promise<void>;
}

// Module level, not state: shared by every caller and survives StrictMode's
// double effects. Same-tab guard; the Web Lock is the cross-tab one.
const inFlight = new Set<string>();

export function useFeedRefresh(): FeedRefresh {
  const { state, dispatch } = useLibrary();
  const announce = useAnnounce();

  const run = useCallback(
    (feeds: Feed[], mode: Mode) => runWithConcurrency(feeds.map((feed) => () => refreshOne(feed, mode, dispatch)), CONCURRENCY),
    [dispatch],
  );

  // Opening the dashboard: refresh what is due. useEffectEvent reads the latest
  // feeds without making them a dependency: this runs when the library becomes
  // ready, not on every change.
  // Feed ids already handed to a 'due' run, so each one is queued once (see below)
  const scheduled = useRef(new Set<string>());
  const refreshDue = useEffectEvent(() => {
    const now = Date.now();
    const due = Object.values(state.feeds).filter((feed) => isDueForRefresh(feed, now));
    for (const feed of due) scheduled.current.add(feed.id);
    void run(due, 'due');
  });
  useEffect(() => {
    if (state.status === 'ready') refreshDue();
  }, [state.status]);

  // Feeds that show up never fetched (the restored sample feeds, or seeded in
  // another tab) are fetched right away. Keyed on their ids, not on every
  // change to the feeds, so this is no timed auto-refresh. Each id is queued
  // once: running again for every change would stack runs of 4 workers each
  // and break the concurrency limit. (A failed first fetch still sets
  // lastFetchedAt, so a broken feed drops out of the key.)
  const unfetched = Object.values(state.feeds)
    .filter((feed) => !feed.lastFetchedAt)
    .map((feed) => feed.id)
    .join(' ');
  const fetchUnfetched = useEffectEvent(() => {
    const fresh = Object.values(state.feeds).filter((f) => !f.lastFetchedAt && !scheduled.current.has(f.id));
    for (const feed of fresh) scheduled.current.add(feed.id);
    if (fresh.length) void run(fresh, 'due');
  });
  useEffect(() => {
    if (state.status === 'ready' && unfetched) fetchUnfetched();
  }, [state.status, unfetched]);

  // Backoff timers: one per temporarily failing feed. Re-planned whenever the
  // feeds change; the cleanup cancels the old timers first.
  useEffect(() => {
    const timers: number[] = [];
    for (const feed of Object.values(state.feeds)) {
      if (!feed.nextRetryAt || !feed.lastError?.temporary || state.fetching[feed.id]) continue;
      const delay = Math.max(0, Date.parse(feed.nextRetryAt) - Date.now());
      timers.push(window.setTimeout(() => void run([feed], 'retry'), delay));
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [state.feeds, state.fetching, run]);

  const feeds = state.feeds;

  const refreshAll = useCallback(async () => {
    const list = Object.values(feeds);
    announce(`Refreshing ${list.length} feeds…`);
    const results = await run(list, 'force');
    const outcomes = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const added = outcomes.reduce((sum, o) => sum + (o.status === 'ok' ? o.added : 0), 0);
    const failed = outcomes.filter((o) => o.status === 'failed').length;
    const news = added === 0 ? 'no new items' : `${added} new ${added === 1 ? 'item' : 'items'}`;
    announce(`Feeds updated, ${news}${failed ? `. ${failed} ${failed === 1 ? 'feed' : 'feeds'} failed` : ''}`);
  }, [feeds, run, announce]);

  const retryFeed = useCallback(
    async (id: string) => {
      const feed = feeds[id];
      if (!feed) return;
      announce(`Retrying ${feedTitle(feed)}…`);
      const [result] = await run([feed], 'force');
      const outcome = result?.status === 'fulfilled' ? result.value : null;
      if (outcome?.status === 'ok') announce(`${feedTitle(feed)} updated`);
      else if (outcome?.status === 'failed') announce(`${feedTitle(feed)} still failing: ${outcome.feed.lastError?.message ?? ''}`);
    },
    [feeds, run, announce],
  );

  return { refreshAll, retryFeed };
}

/** Runs `task` under a lock named after the feed, or returns 'busy' if another tab (or task) holds it. */
async function withFeedLock<T>(feedId: string, task: () => Promise<T>): Promise<T | 'busy'> {
  if (!('locks' in navigator)) return task();
  return navigator.locks.request(`frontpage-feed:${feedId}`, { ifAvailable: true }, (lock) => (lock ? task() : 'busy'));
}

function wanted(feed: Feed, mode: Mode, now: number): boolean {
  if (mode === 'force') return true;
  if (mode === 'retry') return !!feed.lastError?.temporary && !!feed.nextRetryAt && Date.parse(feed.nextRetryAt) <= now;
  return isDueForRefresh(feed, now);
}

async function refreshOne(known: Feed, mode: Mode, dispatch: Dispatch<LibraryAction>): Promise<Outcome> {
  if (inFlight.has(known.id)) return { status: 'skipped' };
  inFlight.add(known.id);
  try {
    const outcome = await withFeedLock(known.id, async (): Promise<Outcome> => {
      // The stored copy is the truth: another tab may have refreshed it meanwhile
      const feed = (await getFeed(known.id).catch(() => undefined)) ?? known;
      if (!wanted(feed, mode, Date.now())) return { status: 'skipped' };
      return fetchAndStore(feed, dispatch);
    });
    return outcome === 'busy' ? { status: 'skipped' } : outcome;
  } finally {
    inFlight.delete(known.id);
  }
}

async function fetchAndStore(feed: Feed, dispatch: Dispatch<LibraryAction>): Promise<Outcome> {
  dispatch({ type: 'fetchStarted', feedId: feed.id });
  try {
    const result = await fetchFeed(feed.url);
    if (!result.ok) return await fail(feed, result.kind, result.status, dispatch);

    const parsed = parseFeed(result.xml, result.finalUrl);
    if (!parsed.ok) return await fail(feed, parsed.error, undefined, dispatch);

    // movedTo (a 301/308 chain) updates feed.url: next time we go straight there
    const updated = applyFetchSuccess(feed, parsed.feed, result);
    const { items, contents } = normalizeItems(parsed.feed, feed.id, result.fetchedAt);
    const saved = await saveFetchedItems(updated, items, contents);
    // null: the feed was removed while it was fetching. The reducer ignores a
    // result for a missing feed, so this only clears its spinner.
    dispatch({ type: 'feedFetched', feed: saved?.feed ?? updated, items: saved?.items ?? [] });
    return saved ? { status: 'ok', added: saved.added } : { status: 'skipped' };
  } catch (error) {
    console.error(`Frontpage: refreshing ${feed.url} failed`, error);
    return fail(feed, 'network', undefined, dispatch);
  }
}

async function fail(
  feed: Feed,
  kind: FetchErrorKind,
  status: number | undefined,
  dispatch: Dispatch<LibraryAction>,
): Promise<Outcome> {
  const updated = applyFetchFailure(feed, { kind, status }, Date.now());
  dispatch({ type: 'feedFailed', feed: updated });
  // Storage is best effort here: the state already has the error
  const saved = await saveFetchFailure(updated).catch(() => updated);
  return saved ? { status: 'failed', feed: saved } : { status: 'skipped' };
}
