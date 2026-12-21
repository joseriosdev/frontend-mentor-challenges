import { expect, test } from 'vitest';
import { PAGE_SIZE } from './constants';
import { transactions } from './seed';
import { paginate, queryTransactions } from './transactions';
import type { ListQuery } from './types';

const defaults: ListQuery = { search: '', sort: 'latest', category: null, page: 1 };

test('queryTransactions and paginate filter, sort and page the real data', () => {
  const latest = queryTransactions(transactions, defaults);

  const first = paginate(latest, 1, PAGE_SIZE);
  // Same day, so the data order decides, not the time (14:23 comes before 20:23)
  expect(first.items.slice(0, 2).map(({ name }) => name)).toEqual([
    'Emma Richardson',
    'Savory Bites Bistro',
  ]);

  const last = paginate(latest, 99, PAGE_SIZE);
  expect(last).toMatchObject({ page: 5, pageCount: 5 });
  expect(last.items).toHaveLength(9);

  const highest = queryTransactions(transactions, { ...defaults, sort: 'highest' });
  expect(highest[0].name).toBe('Buzz Marketing Group');

  const diningOut = queryTransactions(transactions, { ...defaults, category: 'Dining Out' });
  expect(diningOut).toHaveLength(8);
});
