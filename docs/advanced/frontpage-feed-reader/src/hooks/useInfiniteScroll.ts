import { useEffect, useEffectEvent, useState } from 'react';

/**
 * Calls `onLoadMore` when a sentinel element (placed after the list) comes
 * within 600px of the viewport. IntersectionObserver only fires on crossings,
 * unlike a scroll listener that runs on every pixel scrolled.
 *
 * Returns a callback ref for the sentinel. The node goes into state, so the
 * effect re-runs when the sentinel mounts or unmounts; the effect owns the
 * observer and disconnects it in its cleanup.
 */
export function useInfiniteScroll(onLoadMore: () => void, enabled: boolean, shownCount: number) {
  const [sentinel, setSentinel] = useState<HTMLElement | null>(null);
  // An Effect Event: always calls the latest onLoadMore without making it a
  // dependency (it is a new function on every render)
  const load = useEffectEvent(onLoadMore);

  useEffect(() => {
    if (!sentinel || !enabled || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) load();
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
    // shownCount: a fresh observer after each page reports the sentinel's
    // current state once, so a screen tall enough to still show it keeps loading
  }, [sentinel, enabled, shownCount]);

  return setSentinel;
}
