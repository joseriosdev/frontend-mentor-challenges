import { expect, test } from 'vitest';
import { toBase } from './rates';
import { computeSplits, convertSplit, splitErrorText, withBaseAmounts } from './splits';
import type { Result } from './types';

function unwrap<T, E>(result: Result<T, E>): T {
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
}
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

test('computeSplits gives the leftover units to the payer first, then in member order', () => {
  const three = unwrap(computeSplits(10000, { type: 'equal', memberIds: ['a', 'b', 'c'] }, 'b'));
  expect(three.map((part) => part.amount)).toEqual([3333, 3334, 3333]);

  const yen = unwrap(computeSplits(4850, { type: 'equal', memberIds: ['a', 'b', 'c', 'd'] }, 'a'));
  expect(yen.map((part) => part.amount)).toEqual([1213, 1213, 1212, 1212]);

  // Switching type starts from that result, rounded the same way: nothing is typed twice
  const percent = convertSplit({ type: 'equal', memberIds: ['a', 'b', 'c'] }, 'percent', 10000, ['a', 'b', 'c', 'd'], 'b');
  expect(percent).toEqual({
    type: 'percent',
    values: [{ memberId: 'a', value: 3333 }, { memberId: 'b', value: 3334 }, { memberId: 'c', value: 3333 }, { memberId: 'd', value: 0 }],
  });
});

test('computeSplits refuses parts that do not add up and says by how much', () => {
  const percent = computeSplits(
    10000,
    { type: 'percent', values: [{ memberId: 'a', value: 5000 }, { memberId: 'b', value: 4500 }] },
    'a',
  );
  expect(percent).toEqual({ ok: false, error: { kind: 'percentMismatch', current: 9500 } });
  if (!percent.ok) expect(splitErrorText(percent.error, 'USD')).toContain('Currently: 95%');

  const exact = computeSplits(
    10000,
    { type: 'exact', values: [{ memberId: 'a', value: 5000 }, { memberId: 'b', value: 4500 }] },
    'a',
  );
  expect(exact).toEqual({ ok: false, error: { kind: 'exactMismatch', missing: 500 } });
});

test('a converted expense adds up in both currencies', () => {
  const baseAmount = toBase(42600, 0.0067, 'JPY', 'USD');
  expect(baseAmount).toBe(28542);

  const values = [2, 2, 1, 1].map((value, i) => ({ memberId: `m${i}`, value }));
  const parts = withBaseAmounts(unwrap(computeSplits(42600, { type: 'shares', values }, 'm0')), baseAmount, 'm0');
  expect(sum(parts.map((part) => part.amount))).toBe(42600);
  expect(sum(parts.map((part) => part.baseAmount))).toBe(28542);
});
