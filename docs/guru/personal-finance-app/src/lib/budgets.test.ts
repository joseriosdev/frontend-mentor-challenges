import { expect, test } from 'vitest';
import { donutSegments, latestFor, spentByCategory } from './budgets';
import { financeReducer } from './finance';
import { initialState, transactions } from './seed';
import type { Category } from './types';

test('budgets: spending of the month, latest transactions, donut arcs and actions', () => {
  const spent = (category: Category) => spentByCategory(transactions, category, '2024-08');
  expect(spent('Dining Out')).toBe(13300);
  expect(spent('Groceries')).toBe(7850); // +$65.75 from Liam Hughes is ignored
  expect(spent('Shopping')).toBe(0); // toBe tells 0 from -0

  const { budgets } = initialState;
  expect(budgets.reduce((sum, { category }) => sum + spent(category), 0)).toBe(33800);

  // Goes back to July when August has fewer than three
  expect(latestFor(transactions, 'Entertainment').map(({ name }) => name)).toEqual([
    'James Thompson',
    'Pixel Playground',
    'Rina Sato',
  ]);

  const [first, second] = donutSegments(budgets);
  expect(first).toMatchObject({ category: 'Entertainment', start: 0, length: 5000 / 97500 });
  expect(second.start).toBe(first.length);
  expect(donutSegments([budgets[0]])[0]).toMatchObject({ start: 0, length: 1 });
  expect(donutSegments([])).toEqual([]);

  // An edit keeps its place in the list, and may keep its own category and theme
  const edited = { ...budgets[1], maximum: 80000 };
  const next = financeReducer(initialState, { type: 'budget/edit', category: 'Bills', budget: edited });
  expect(next.budgets[1]).toEqual(edited);

  // A category or theme that another budget uses is refused: the same state comes back
  const taken = { category: 'Groceries', maximum: 20000, theme: budgets[0].theme } as const;
  expect(financeReducer(initialState, { type: 'budget/add', budget: taken })).toBe(initialState);
});
