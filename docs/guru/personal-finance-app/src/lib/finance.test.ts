import { expect, test } from 'vitest';
import { MAX_AMOUNT } from './constants';
import { financeReducer, parseStored } from './finance';
import { initialState } from './seed';
import type { FinanceState } from './types';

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
  expect(withBudget({ maximum: MAX_AMOUNT })).not.toBeNull();
  expect(withBudget({ maximum: MAX_AMOUNT + 1 })).toBeNull();
  expect(withBudget({ category: 'Holidays' })).toBeNull();
  expect(withBudget({ theme: '#277C78' })).toBeNull();
  expect(withBudget({ category: 'Bills' })).toBeNull(); // two budgets for one category

  const [pot, ...otherPots] = initialState.pots;
  const withPot = (changes: object) => parse({ ...initialState, pots: [{ ...pot, ...changes }, ...otherPots] });
  expect(withPot({ total: pot.target + 1 })).toBeNull();
  expect(withPot({ name: ' gift' })).toBeNull(); // two pots with one name
});

test('money only moves between the balance and the pots', () => {
  const [savings] = initialState.pots;
  const { id } = savings;
  const everything = ({ balance, pots }: FinanceState) =>
    pots.reduce((sum, { total }) => sum + total, balance);

  const deposited = financeReducer(initialState, { type: 'pot/deposit', id, amount: 40000 });
  expect(deposited.balance).toBe(443600);
  expect(deposited.pots[0].total).toBe(55900);
  expect(everything(deposited)).toBe(everything(initialState));

  const withdrawn = financeReducer(deposited, { type: 'pot/withdraw', id, amount: 40000 });
  expect(withdrawn).toEqual(initialState);

  // The 159.00 of the seed goes back to the balance too
  const deleted = financeReducer(deposited, { type: 'pot/delete', id });
  expect(deleted.balance).toBe(499500);
  expect(deleted.pots).toHaveLength(initialState.pots.length - 1);

  expect(financeReducer(deleted, { type: 'reset' })).toEqual(initialState);

  // Impossible actions return the very same object
  const unchanged = (action: Parameters<typeof financeReducer>[1]) =>
    expect(financeReducer(initialState, action)).toBe(initialState);
  unchanged({ type: 'pot/deposit', id, amount: initialState.balance + 1 });
  unchanged({ type: 'pot/deposit', id, amount: savings.target - savings.total + 1 });
  unchanged({ type: 'pot/withdraw', id, amount: savings.total + 1 });
  for (const amount of [0, -100, 0.5, NaN]) {
    unchanged({ type: 'pot/deposit', id, amount });
    unchanged({ type: 'pot/withdraw', id, amount });
  }
  unchanged({ type: 'pot/delete', id: 'no-such-pot' });
  unchanged({ type: 'pot/edit', ...savings, target: savings.total - 1 });
  unchanged({ type: 'pot/add', pot: { ...savings, id: 'new', name: 'New', theme: 'gold' } }); // not empty
});
