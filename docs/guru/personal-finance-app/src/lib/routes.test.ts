import { expect, test } from 'vitest';
import { DEFAULT_QUERY, PAGES, parseRoute, toHash } from './routes';

test('parseRoute accepts any hash and toHash writes it back in its canonical form', () => {
  const hash = '#/transactions?category=dining-out&page=2';
  const route = parseRoute(hash);
  expect(route).toEqual({
    page: 'transactions',
    query: { ...DEFAULT_QUERY, category: 'Dining Out', page: 2 },
  });
  expect(toHash(route)).toBe(hash);

  // Unknown values fall back to the defaults, and defaults are left out
  expect(toHash(parseRoute('#/transactions?sort=nope&page=-1'))).toBe('#/transactions');

  // Bills have no category filter or pages
  expect(toHash(parseRoute('#/recurring-bills?category=bills&page=2&sort=highest'))).toBe(
    '#/recurring-bills?sort=highest',
  );

  // An unknown page goes home
  expect(parseRoute('#/nope').page).toBe(PAGES[0].id);
  expect(toHash(parseRoute('#/nope'))).toBe('#/');
});
