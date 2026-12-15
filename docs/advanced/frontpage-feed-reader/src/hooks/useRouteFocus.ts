import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/** Navigation state a link can pass to keep the reader where they were. */
export interface RestoreState {
  restoreScroll?: boolean;
}

/**
 * After a client-side navigation nothing tells a screen reader the page
 * changed, and focus stays on a link that may no longer exist. So, on every
 * route change (not the first render), scroll to the top and move focus to the
 * new page's h1: the reader then announces the new title, like a page load.
 * A link with `state: { restoreScroll: true }` (Back to list) opts out: that
 * view restores its own scroll position and focus. So does a URL fragment
 * (#/app/feeds#add): it names a target inside the page, which focuses it.
 * (A parent's effects run after its children's, so if we didn't step aside
 * we would undo the page's focus.)
 */
export function useRouteFocus() {
  const location = useLocation();
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if ((location.state as RestoreState | null)?.restoreScroll || location.hash) return;
    window.scrollTo(0, 0);
    const heading = document.querySelector<HTMLElement>('#main h1');
    if (heading && !heading.hasAttribute('tabindex')) heading.tabIndex = -1;
    (heading ?? document.getElementById('main'))?.focus({ preventScroll: true });
  }, [location.pathname, location.state, location.hash]);
}
