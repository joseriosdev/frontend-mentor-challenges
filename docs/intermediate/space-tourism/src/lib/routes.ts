import type { Content, PageId, Route, TabbedPage, Tabs } from './types';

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

/** document.title for a route: "Crew: Douglas Hurley | Space tourism". */
export function routeTitle(route: Route, content: Content): string {
  if (route.page === 'home') return 'Space tourism';

  const items: readonly { slug: string; name: string }[] = {
    destination: content.destinations,
    crew: content.crew,
    technology: content.technology,
  }[route.page];
  const item = items.find((entry) => entry.slug === route.tab);
  const label = PAGES.find((page) => page.id === route.page)?.label;
  return `${label}: ${item?.name} | Space tourism`;
}
