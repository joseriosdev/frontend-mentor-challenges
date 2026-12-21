export const GROUP_TABS = ['expenses', 'insights', 'activity'] as const;
export type GroupTab = (typeof GROUP_TABS)[number];

export type Route =
  | { page: 'landing' }
  /** Starts guest mode, then goes to the groups: the link to share */
  | { page: 'guest' }
  | { page: 'groups' }
  | { page: 'group'; groupId: string; tab: GroupTab }
  | { page: 'notFound' };

const GROUP_PATH = /^\/app\/g\/([^/]+)(?:\/([a-z]+))?$/;

export function parseRoute(hash: string): Route {
  // "#/app/" and "#/app" are the same page
  const path = hash.replace(/^#/, '').replace(/\/+$/, '');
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
      return { page: 'group', groupId: decodeURIComponent(id), tab };
    }
  }
  return { page: 'notFound' };
}

export type LinkableRoute = Exclude<Route, { page: 'notFound' }>;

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
      return route.tab === 'expenses' ? base : `${base}/${route.tab}`;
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
