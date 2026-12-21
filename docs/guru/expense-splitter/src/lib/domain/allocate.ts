import type { Minor } from './types';

/**
 * Shares an integer total by weights. The result always sums to the total.
 *
 * Everyone gets their part rounded down, then the units left over go one by one to the
 * largest remainders. Ties go to `first` (the payer), then follow the order of the list.
 *
 * BigInt because total × weight can pass 2^53, where normal numbers lose digits.
 */
export function allocate(total: Minor, weights: readonly number[], first = -1): Minor[] {
  const sum = weights.reduce((a, b) => a + BigInt(b), 0n);
  if (sum <= 0n) throw new RangeError('allocate needs at least one weight above 0');

  const parts = weights.map((weight, index) => {
    const product = BigInt(total) * BigInt(weight);
    return { index, amount: Number(product / sum), remainder: product % sum };
  });

  const assigned = parts.reduce((a, part) => a + part.amount, 0);
  const rank = (index: number) => (index === first ? -1 : index);
  const byRemainder = parts.toSorted((a, b) =>
    a.remainder === b.remainder ? rank(a.index) - rank(b.index) : a.remainder > b.remainder ? -1 : 1,
  );
  for (const part of byRemainder.slice(0, total - assigned)) part.amount += 1;

  return parts.map((part) => part.amount);
}
