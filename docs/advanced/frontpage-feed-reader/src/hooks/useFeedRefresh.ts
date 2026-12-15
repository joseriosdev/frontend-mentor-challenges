// Fetches feeds through the proxy and stores the results.
//
// On mount (once the library is loaded) it refreshes every feed that is due
// (never fetched, or older than 15 min), 4 at a time: each feed's items show up
// as soon as that feed is done, so a slow feed never blocks the others.
// Backoff timers for failing feeds and the Web Lock across tabs come in T2.5.

import { useCallback, useEffect, useEffectEvent, type Dispatch } from 'react';
import { fetchFeed } from '@/lib/api.ts';
import { runWithConcurrency } from '@/lib/concurrency.ts';
import { putFeed, saveFetchedItems } from '@/lib/db.ts';
import { normalizeItems } from '@/lib/feed/normalize.ts';
import { parseFeed } from '@/lib/feed/parse-feed.ts';
import { applyFetchFailure, applyFetchSuccess, isDueForRefresh } from '@/lib/fetch-status.ts';
import type { LibraryAction } from '@/lib/library.ts';
import type { Feed, FetchErrorKind } from '@/lib/types.ts';
import { useLibrary } from './useLibrary.ts';

const CONCURRENCY = 4;

// Module level, not state: shared by every caller and survives StrictMode's
// double effects, so a feed is never fetched twice at the same time.
const inFlight = new Set<string>();

export function useFeedRefresh() {
  const { state, dispatch } = useLibrary();

  const refresh = useCallback(
    async (feeds: Feed[]) => {
      const tasks = feeds
        .filter((feed) => !inFlight.has(feed.id))
        .map((feed) => () => refreshOne(feed, dispatch));
      await runWithConcurrency(tasks, CONCURRENCY);
    },
    [dispatch],
  );

  // useEffectEvent: reads the latest feeds without making them a dependency,
  // so the effect below runs when the library becomes ready, not on every change
  const refreshDue = useEffectEvent(() => {
    const now = Date.now();
    void refresh(Object.values(state.feeds).filter((feed) => isDueForRefresh(feed, now)));
  });

  useEffect(() => {
    if (state.status === 'ready') refreshDue();
  }, [state.status]);

  const refreshAll = useCallback(() => refresh(Object.values(state.feeds)), [refresh, state.feeds]);
  return { refreshAll };
}

async function refreshOne(feed: Feed, dispatch: Dispatch<LibraryAction>): Promise<void> {
  inFlight.add(feed.id);
  dispatch({ type: 'fetchStarted', feedId: feed.id });
  try {
    const result = await fetchFeed(feed.url);
    if (!result.ok) return await fail(feed, result.kind, result.status, dispatch);

    const parsed = parseFeed(result.xml, result.finalUrl);
    if (!parsed.ok) return await fail(feed, parsed.error, undefined, dispatch);

    const updated = applyFetchSuccess(feed, parsed.feed, result);
    const { items, contents } = normalizeItems(parsed.feed, feed.id, result.fetchedAt);
    const allItems = await saveFetchedItems(updated, items, contents);
    dispatch({ type: 'feedFetched', feed: updated, items: allItems });
  } catch (error) {
    console.error(`Frontpage: refreshing ${feed.url} failed`, error);
    await fail(feed, 'network', undefined, dispatch);
  } finally {
    inFlight.delete(feed.id);
  }
}

async function fail(
  feed: Feed,
  kind: FetchErrorKind,
  status: number | undefined,
  dispatch: Dispatch<LibraryAction>,
): Promise<void> {
  const updated = applyFetchFailure(feed, { kind, status }, Date.now());
  dispatch({ type: 'feedFailed', feed: updated });
  await putFeed(updated).catch(() => {}); // the state already has it; storage is best effort
}
