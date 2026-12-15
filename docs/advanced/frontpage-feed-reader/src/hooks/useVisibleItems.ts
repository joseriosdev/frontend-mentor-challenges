import { useCallback, useMemo, useState } from 'react';
import { visibleItems, type LibraryState } from '@/lib/library.ts';
import type { Item, ListFilter, SortOrder } from '@/lib/types.ts';

export const PAGE_SIZE = 30;

interface VisibleItems {
  /** Every item of the list, sorted (the reader walks these for prev/next) */
  items: Item[];
  /** The rendered slice: PAGE_SIZE × pages */
  shown: Item[];
  hasMore: boolean;
  loadMore: () => void;
  /** Pages shown, to come back to the same depth later */
  pages: number;
}

/**
 * The list behind a FeedView: filter + sort through the pure selector, then a
 * growing slice. Rendering 30 rows at a time keeps Hacker News' 200 items (or
 * All Items' 3,000) from building thousands of DOM nodes up front.
 * Paging resets because the caller keys the component by filter.
 */
export function useVisibleItems(state: LibraryState, filter: ListFilter, sort: SortOrder, initialPages = 1): VisibleItems {
  const [pages, setPages] = useState(initialPages);
  const items = useMemo(() => visibleItems(state, filter, sort), [state, filter, sort]);
  const shown = useMemo(() => items.slice(0, pages * PAGE_SIZE), [items, pages]);
  const loadMore = useCallback(() => setPages((p) => p + 1), []);
  return { items, shown, hasMore: shown.length < items.length, loadMore, pages };
}
