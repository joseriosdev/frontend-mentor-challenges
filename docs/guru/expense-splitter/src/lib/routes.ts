import { filtersToQuery, NO_FILTERS, parseFilters, type TimelineFilters } from './domain/filters';

export const GROUP_TABS = ['expenses', 'insights', 'activity'] as const;
export type GroupTab = (typeof GROUP_TABS)[number];

export type Route =
  | { page: 'landing' }
  /** Starts guest mode, then goes to the groups: the link to share */
  | { page: 'guest' }
  | { page: 'groups' }
  /** The timeline's filters live in the address, so reload and Back keep them */
  | { page: 'group'; groupId: string; tab: GroupTab; filters: TimelineFilters }
  | { page: 'notFound' };

const GROUP_PATH = /^\/app\/g\/([^/]+)(?:\/([a-z]+))?$/;

export function parseRoute(hash: string): Route {
  const [rawPath, query = ''] = hash.replace(/^#/, '').split('?', 2);
  // "#/app/" and "#/app" are the same page
  const path = rawPath.replace(/\/+$/, '');
  switch (path) {
    case '':
      return { page: 'landing' };
    case '/guest':
      return { page: 'guest' };
    case '/app':
      return { page: 'groups' };
  }

  const group = GROUP_PATH.exec(path);
  if (group) {
    const [, id, tabName = 'expenses'] = group;
    const tab = GROUP_TABS.find((known) => known === tabName);
    // "#/app/g/x/expenses" is not a page: the first tab has no segment of its own
    if (tab && !(tabName === 'expenses' && group[2])) {
      // Only the Expenses tab has a timeline to filter
      const filters = tab === 'expenses' ? parseFilters(new URLSearchParams(query)) : NO_FILTERS;
      return { page: 'group', groupId: decodeURIComponent(id), tab, filters };
    }
  }
  return { page: 'notFound' };
}

type GroupRoute = Extract<Route, { page: 'group' }>;
/** What a link can point to. A link to a group may leave out the filters: none is the default. */
export type LinkableRoute =
  | Exclude<Route, { page: 'notFound' } | GroupRoute>
  | (Omit<GroupRoute, 'filters'> & { filters?: TimelineFilters });

export function toHash(route: LinkableRoute): string {
  switch (route.page) {
    case 'landing':
      return '#/';
    case 'guest':
      return '#/guest';
    case 'groups':
      return '#/app';
    case 'group': {
      const base = `#/app/g/${encodeURIComponent(route.groupId)}`;
      return route.tab === 'expenses' ? base + filtersToQuery(route.filters ?? NO_FILTERS) : `${base}/${route.tab}`;
    }
  }
}

/**
 * Pages that count as a new page for focus and scroll. Tabs of one group are the same page,
 * so changing tabs keeps the scroll position.
 */
export function pageKey(route: Route): string {
  return route.page === 'group' ? `group:${route.groupId}` : route.page;
}
