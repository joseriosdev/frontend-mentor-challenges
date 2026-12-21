import { CATEGORIES, SORTS } from './constants';
import type { Category, ListPageId, ListQuery, PageId, Route } from './types';

/**
 * The pages, in menu order.
 * The first one is the home page: an empty or unknown hash goes there.
 */
export const PAGES: readonly { id: PageId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'pots', label: 'Pots' },
  { id: 'recurring-bills', label: 'Recurring Bills' },
];

export const DEFAULT_QUERY: ListQuery = {
  search: '',
  sort: SORTS[0].id,
  category: null,
  page: 1,
};

function isListPage(page: PageId): page is ListPageId {
  return page === 'transactions' || page === 'recurring-bills';
}

/** 'Dining Out' → 'dining-out' */
function categorySlug(category: Category): string {
  return category.toLowerCase().replaceAll(' ', '-');
}

/** The route of a page with nothing filtered: what the nav links point to. */
export function routeTo(page: PageId): Route {
  return isListPage(page) ? { page, query: DEFAULT_QUERY } : { page };
}

function parseQuery(listPage: ListPageId, text: string): ListQuery {
  const params = new URLSearchParams(text);
  const sort = params.get('sort');
  const category = params.get('category');
  const page = params.get('page') ?? '';

  const shared = {
    ...DEFAULT_QUERY,
    search: params.get('search') ?? DEFAULT_QUERY.search,
    sort: SORTS.find(({ id }) => id === sort)?.id ?? DEFAULT_QUERY.sort,
  };
  // Bills have no category filter or pages, so those parameters are dropped from the URL
  if (listPage === 'recurring-bills') return shared;

  return {
    ...shared,
    category: CATEGORIES.find((name) => categorySlug(name) === category) ?? DEFAULT_QUERY.category,
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : DEFAULT_QUERY.page,
  };
}

/**
 * Turns any hash into a valid Route. An unknown page goes home, and unknown
 * parameters or values fall back to their defaults, so no component ever sees a bad route.
 */
export function parseRoute(hash: string): Route {
  const [path, ...rest] = hash.replace(/^#\/?/, '').split('?');
  const page = PAGES.find(({ id }) => id === path.toLowerCase())?.id ?? PAGES[0].id;
  return isListPage(page) ? { page, query: parseQuery(page, rest.join('?')) } : { page };
}

/** The one canonical hash of a route. Defaults are left out: '#/transactions'. */
export function toHash(route: Route): string {
  if (!('query' in route)) return route.page === 'overview' ? '#/' : `#/${route.page}`;

  const { search, sort, category, page } = route.query;
  const params = new URLSearchParams();
  if (search !== DEFAULT_QUERY.search) params.set('search', search);
  if (sort !== DEFAULT_QUERY.sort) params.set('sort', sort);
  if (category !== null) params.set('category', categorySlug(category));
  if (page !== DEFAULT_QUERY.page) params.set('page', String(page));

  const query = params.toString();
  return `#/${route.page}${query && `?${query}`}`;
}

/** document.title for a route: 'Transactions | Personal finance app'. */
export function routeTitle(route: Route): string {
  const label = PAGES.find(({ id }) => id === route.page)?.label;
  return label ? `${label} | Personal finance app` : 'Personal finance app';
}
