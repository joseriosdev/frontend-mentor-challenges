import { expect, test } from 'vitest';
import sample from '../../data/sample-groups.json';
import { fromSample } from '../data/sample';
import { filterTimeline, filtersToQuery, parseFilters } from './filters';

test('filterTimeline combines category, date range and member, and filters survive the URL', () => {
  const japan = fromSample(sample).find(({ group }) => group.name === 'Trip to Japan')!;
  const filters = parseFilters(
    new URLSearchParams('category=Food+%26+Drink&from=2024-03-01&to=2024-03-31&member=mem_jordan&role=paid'),
  );

  const result = filterTimeline(japan.ledger, filters);
  expect(result.expenses.map(({ description }) => description)).toEqual([
    'Sushi Dai at Tsukiji',
    'Fushimi Inari snacks & drinks',
  ]);
  // Payments have no category, so a category filter leaves none of them
  expect(result.settlements).toEqual([]);

  // Written back, the same filters give the same address, and that address the same filters
  expect(parseFilters(new URLSearchParams(filtersToQuery(filters)))).toEqual(filters);
});
