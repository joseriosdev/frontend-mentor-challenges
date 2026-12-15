import type { PageId, Route, TabbedPage, Tabs } from './types';

/** Navigation entries, in menu order. */
export const PAGES: readonly { id: PageId; number: string; label: string }[] = [
  { id: 'home', number: '00', label: 'Home' },
  { id: 'destination', number: '01', label: 'Destination' },
  { id: 'crew', number: '02', label: 'Crew' },
  { id: 'technology', number: '03', label: 'Technology' },
];

const TABBED_PAGES: readonly string[] = ['destination', 'crew', 'technology'];

function isTabbedPage(segment: string): segment is TabbedPage {
  return TABBED_PAGES.includes(segment);
}

/**
 * Turns any hash ('', '#/Crew/Pilot/', '#/nonsense') into a valid Route.
 * Unknown or missing page → home; unknown or missing tab → the page's first tab;
 * extra segments are ignored. The rest of the app never sees an invalid route.
 */
export function parseRoute(hash: string, tabs: Tabs): Route {
  const [page, tab] = hash
    .replace(/^#/, '')
    .split('/')
    .filter((segment) => segment !== '')
    .map((segment) => segment.toLowerCase());

  if (page === undefined || !isTabbedPage(page)) return { page: 'home' };

  const pageTabs = tabs[page];
  return { page, tab: tab !== undefined && pageTabs.includes(tab) ? tab : pageTabs[0] };
}

/** The canonical hash of a route: '#/' for home, '#/<page>/<tab>' otherwise. */
export function toHash(route: Route): string {
  return route.page === 'home' ? '#/' : `#/${route.page}/${route.tab}`;
}
