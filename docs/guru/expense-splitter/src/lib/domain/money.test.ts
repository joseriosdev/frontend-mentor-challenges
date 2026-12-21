import { expect, test } from 'vitest';
import { parseAmount } from './money';

test('parseAmount reads the number format of the user and refuses anything unclear', () => {
  expect(parseAmount('1,234.56', 'USD', 'en-US')).toEqual({ ok: true, value: 123456 });
  expect(parseAmount('1.234,56', 'EUR', 'de-DE')).toEqual({ ok: true, value: 123456 });

  expect(parseAmount('12.50', 'JPY')).toEqual({ ok: false, error: 'tooManyDecimals' });
  expect(parseAmount('-5', 'USD')).toEqual({ ok: false, error: 'notPositive' });
  expect(parseAmount('abc', 'USD')).toEqual({ ok: false, error: 'notANumber' });
});
