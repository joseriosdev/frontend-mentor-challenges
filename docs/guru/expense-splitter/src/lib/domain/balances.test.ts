import { expect, test } from 'vitest';
import sample from '../../data/sample-groups.json';
import { fromSample } from '../data/sample';
import { directDebts, memberBalances } from './balances';
import { convertLedger } from './groups';
import type { UsdRates } from './rates';
import { simplifyDebts, type Net } from './simplify';

const groups = fromSample(sample);
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

test('memberBalances matches the expected totals of the sample groups and always sums to 0', () => {
  const results = groups.map(({ group, ledger }) => {
    const balances = memberBalances(group.members, ledger);
    expect(sum(balances.map(({ net }) => net))).toBe(0);
    for (const expense of ledger.expenses) {
      expect(sum(expense.splits.map((split) => split.amount))).toBe(expense.amount);
      expect(sum(expense.splits.map((split) => split.baseAmount))).toBe(expense.baseAmount);
    }
    const total = sum(ledger.expenses.map(({ baseAmount }) => baseAmount));
    return [group.name, total, balances[0].net, directDebts(group.members, ledger).length];
  });

  expect(results).toEqual([
    ['Trip to Japan', 275125, 21646, 6],
    ['Apartment 4B', 836798, 226709, 3],
    ['Office Lunch Crew', 36745, 1950, 6],
    ["Sarah's Birthday Present", 35749, 0, 6],
    ['Camping Weekend', 55344, 17779, 10],
  ]);

  const [japan] = groups;
  expect(memberBalances(japan.group.members, japan.ledger)[0]).toMatchObject({ paid: 112304, share: 75658 });

  // Changing a group's currency converts everything again, and nothing stops adding up
  const usd = { USD: 1, EUR: 0.926, GBP: 0.792, JPY: 151.6, CAD: 1.357, AUD: 1.534 } as UsdRates;
  for (const { group, ledger } of groups) {
    const converted = convertLedger(ledger, 'EUR', usd);
    expect(sum(memberBalances(group.members, converted).map(({ net }) => net))).toBe(0);
    for (const expense of converted.expenses) {
      expect(sum(expense.splits.map((split) => split.baseAmount))).toBe(expense.baseAmount);
    }
  }
});

test('simplifyDebts finds the fewest payments, and paying them leaves everyone at 0', () => {
  const nets = (...values: number[]): Net[] => values.map((net, i) => ({ memberId: `m${i}`, net }));
  const paymentsFor = (balances: Net[]) => {
    const payments = simplifyDebts(balances);
    const left = new Map(balances.map(({ memberId, net }) => [memberId, net]));
    for (const { from, to, amount } of payments) {
      left.set(from, left.get(from)! + amount);
      left.set(to, left.get(to)! - amount);
    }
    expect([...left.values()].every((net) => net === 0)).toBe(true);
    return payments;
  };

  const samples = groups.map(({ group, ledger }) => paymentsFor(memberBalances(group.members, ledger)));
  expect(samples.map((payments) => payments.length)).toEqual([3, 2, 3, 1, 4]);
  expect(samples[0]).toEqual([
    { from: 'mem_sam', to: 'mem_taylor', amount: 31509 },
    { from: 'mem_jordan', to: 'mem_alex', amount: 21646 },
    { from: 'mem_jordan', to: 'mem_taylor', amount: 303 },
  ]);

  // A owes B, B owes C, C owes A: every net is 0
  expect(paymentsFor(nets(0, 0, 0))).toEqual([]);
  // Two independent pairs
  expect(paymentsFor(nets(-500, 500, -300, 300))).toHaveLength(2);
  // Greedy alone needs 4 here: it breaks the groups {-6, 4, 2} and {-5, 5}
  expect(paymentsFor(nets(-6, -5, 5, 4, 2))).toHaveLength(3);
});
