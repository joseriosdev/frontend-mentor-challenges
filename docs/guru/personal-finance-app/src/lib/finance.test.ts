import { expect, test } from 'vitest';
import { parseStored } from './finance';
import { initialState } from './seed';

test('stored state: a valid one is used, anything else is refused', () => {
  const parse = (value: unknown) => parseStored(JSON.stringify(value));
  const [budget, ...otherBudgets] = initialState.budgets;

  expect(parse(initialState)).toEqual(initialState);
  expect(parse({ ...initialState, budgets: [], pots: [] })).toEqual({ ...initialState, budgets: [], pots: [] });

  expect(parseStored('')).toBeNull();
  expect(parseStored('{"balance":')).toBeNull();
  expect(parse(null)).toBeNull();
  expect(parse({ ...initialState, pots: undefined })).toBeNull();

  const withBudget = (changes: object) =>
    parse({ ...initialState, budgets: [{ ...budget, ...changes }, ...otherBudgets] });
  expect(withBudget({ maximum: 49.99 })).toBeNull(); // cents are integers
  expect(withBudget({ category: 'Holidays' })).toBeNull();
  expect(withBudget({ theme: '#277C78' })).toBeNull();
  expect(withBudget({ category: 'Bills' })).toBeNull(); // two budgets for one category
});
