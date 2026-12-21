import { filtersToQuery, NO_FILTERS, parseFilters, type TimelineFilters } from './domain/filters';

export const GROUP_TABS = ['expenses', 'insights', 'activity'] as const;
export type GroupTab = (typeof GROUP_TABS)[number];

/** The expense form opens over the Expenses tab, with an address of its own, so Back closes it */
export type ExpenseFormRoute = { mode: 'add' } | { mode: 'edit'; expenseId: string };

export type Route =
  | { page: 'landing' }
  /** Starts guest mode, then goes to the groups: the link to share */
  | { page: 'guest' }
  | { page: 'groups' }
  | { page: 'newGroup' }
  | { page: 'groupSettings'; groupId: string }
  /** The timeline's filters live in the address, so reload and Back keep them */
  | { page: 'group'; groupId: string; tab: GroupTab; filters: TimelineFilters; form?: ExpenseFormRoute }
  | { page: 'notFound' };

const GROUP_PATH = /^\/app\/g\/([^/]+)(?:\/([a-z]+)(?:\/([^/]+))?)?$/;

/** A broken escape such as "%E0" throws: it is a wrong address, not a crash */
function decode(text: string): string | null {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}

function parseGroupPath(path: string, query: string): Route | null {
  const match = GROUP_PATH.exec(path);
  const groupId = match && decode(match[1]);
  if (!match || groupId === null) return null;
  const [, , segment, extra] = match;
  const filters = () => parseFilters(new URLSearchParams(query));

  // "#/app/g/x/expenses" is not a page: the first tab has no segment of its own
  if (segment === undefined) return { page: 'group', groupId, tab: 'expenses', filters: filters() };
  if (segment === 'add' && extra === undefined) {
    return { page: 'group', groupId, tab: 'expenses', filters: filters(), form: { mode: 'add' } };
  }
  const expenseId = segment === 'edit' && extra !== undefined ? decode(extra) : null;
  if (expenseId !== null) {
    return { page: 'group', groupId, tab: 'expenses', filters: filters(), form: { mode: 'edit', expenseId } };
  }
  if (segment === 'settings' && extra === undefined) return { page: 'groupSettings', groupId };
  const tab = GROUP_TABS.find((known) => known === segment && known !== 'expenses');
  // Only the Expenses tab has a timeline to filter
  if (tab && extra === undefined) return { page: 'group', groupId, tab, filters: NO_FILTERS };
  return null;
}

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
    case '/app/new':
      return { page: 'newGroup' };
  }
  return parseGroupPath(path, query) ?? { page: 'notFound' };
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
    case 'newGroup':
      return '#/app/new';
    case 'groupSettings':
      return `#/app/g/${encodeURIComponent(route.groupId)}/settings`;
    case 'group': {
      const base = `#/app/g/${encodeURIComponent(route.groupId)}`;
      if (route.tab !== 'expenses') return `${base}/${route.tab}`;
      const form = !route.form
        ? ''
        : route.form.mode === 'add'
          ? '/add'
          : `/edit/${encodeURIComponent(route.form.expenseId)}`;
      // The form keeps the filters, so closing it shows the same list
      return base + form + filtersToQuery(route.filters ?? NO_FILTERS);
    }
  }
}

/**
 * Pages that count as a new page for focus and scroll. Tabs of one group are the same page,
 * and so is the expense form over it: changing tabs keeps the scroll position.
 */
export function pageKey(route: Route): string {
  if (route.page === 'group') return `group:${route.groupId}`;
  if (route.page === 'groupSettings') return `settings:${route.groupId}`;
  return route.page;
}
