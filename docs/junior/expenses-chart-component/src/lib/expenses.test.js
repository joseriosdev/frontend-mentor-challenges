import { describe, expect, it } from 'vitest';
import expenses from '../../public/data.json';
import { formatMoney, getBarHeight, getDayKey, parseExpenses, toBars } from './expenses.js';

describe('getDayKey', () => {
  it('maps a date to its weekday, with Sunday first', () => {
    // new Date(y, m, d) is local time, so the result is the same in every time zone
    expect(getDayKey(new Date(2026, 11, 20))).toBe('sun');
    expect(getDayKey(new Date(2026, 11, 21))).toBe('mon');
  });
});

describe('formatMoney', () => {
  it('shows dollars with two decimals', () => {
    expect(formatMoney(31.07)).toBe('$31.07');
    expect(formatMoney(5)).toBe('$5.00');
  });
});

describe('getBarHeight', () => {
  it('is a percentage of the largest amount', () => {
    expect(getBarHeight(26.18, 52.36)).toBeCloseTo(50);
    expect(getBarHeight(52.36, 52.36)).toBeCloseTo(100);
  });

  it('is 0, not NaN, when every amount is 0', () => {
    expect(getBarHeight(0, 0)).toBe(0);
  });
});

describe('toBars', () => {
  it('keeps the order of the data and marks only today', () => {
    const wednesday = new Date(2026, 11, 23);
    const bars = toBars(expenses, wednesday);

    expect(bars.map(({ day }) => day)).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
    expect(bars.filter(({ isToday }) => isToday)).toEqual([
      { day: 'wed', dayName: 'Wednesday', amount: '$52.36', height: 100, isToday: true },
    ]);
  });
});

describe('parseExpenses', () => {
  it('throws on data that is not a list of expenses', () => {
    expect(() => parseExpenses({})).toThrow();
    expect(() => parseExpenses([])).toThrow();
    expect(() => parseExpenses([{ day: 'someday', amount: 1 }])).toThrow();
    expect(() => parseExpenses([{ day: 'mon', amount: '17' }])).toThrow();
  });
});
