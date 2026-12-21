import { expect, test } from 'vitest';
import { parseAmount } from './money';

test('parseAmount reads typed amounts as cents and rejects everything else', () => {
  expect(parseAmount('1,234.5')).toBe(123450);
  expect(parseAmount(' 20 ')).toBe(2000);

  for (const text of ['', '0', '-5', '12.345', 'abc']) {
    expect(parseAmount(text), `"${text}"`).toBeNull();
  }
});
