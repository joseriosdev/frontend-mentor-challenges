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
 * (A fresh page load keeps the browser's own start: the skip link first.)
 * A link with `state: { restoreScroll: true }` (Back to list) opts out: that
 * view restores its own scroll position and focus. So does a URL fragment
 * (#/app/feeds#add): it names a target inside the page, which focuses it.
 * (A parent's effects run after its children's, so if we didn't step aside
 * we would undo the page's focus.)
 */
export function useRouteFocus() {
  const location = useLocation();
  const restore = !!(location.state as RestoreState | null)?.restoreScroll;
  // What makes a "new page": the path, the fragment and the restore flag.
  // Not location.key: the search page replaces the URL on every keystroke
  // (?q=…), and that must not pull focus out of the field.
  const route = `${location.pathname}#${location.hash}|${restore}`;
  // Compared with the route seen last time instead of a "first render" flag:
  // React StrictMode runs effects twice in development, and a flag would
  // treat the second run as a navigation and steal focus on page load.
  const lastRoute = useRef(route);

  useEffect(() => {
    if (route === lastRoute.current) return;
    lastRoute.current = route;
    if (restore || location.hash) return;
    window.scrollTo(0, 0);
    const heading = document.querySelector<HTMLElement>('#main h1');
    if (heading && !heading.hasAttribute('tabindex')) heading.tabIndex = -1;
    (heading ?? document.getElementById('main'))?.focus({ preventScroll: true });
  }, [route, restore, location.hash]);
}
