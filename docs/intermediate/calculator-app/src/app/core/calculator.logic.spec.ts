import { describe, expect, it } from 'vitest';
import {
  CalcState,
  DIVIDE_BY_ZERO_MESSAGE,
  INITIAL_STATE,
  Key,
  evaluate,
  formatNumber,
  press,
} from './calculator.logic';

/** Presses keys one after another, starting from a given state */
const pressAll = (keys: Key[], from: CalcState = INITIAL_STATE): CalcState =>
  keys.reduce(press, from);

describe('evaluate', () => {
  it('evaluates x and / before + and -', () => {
    expect(evaluate(['2', '+', '3', 'x', '4'])).toBe(14);
  });

  it('evaluates operators of the same precedence left to right', () => {
    expect(evaluate(['10', '-', '4', '-', '3'])).toBe(3);
    expect(evaluate(['8', '/', '4', '/', '2'])).toBe(1);
  });

  it('rounds away floating point noise', () => {
    expect(evaluate(['0.1', '+', '0.2'])).toBe(0.3);
  });
});

describe('press', () => {
  it('shows an error on division by zero, and the next digit starts fresh', () => {
    const afterError = pressAll(['8', '/', '0', '=']);
    expect(afterError.error).toBe(DIVIDE_BY_ZERO_MESSAGE);

    const afterDigit = press(afterError, '7');
    expect(afterDigit).toEqual({ ...INITIAL_STATE, current: '7' });
  });

  it('ignores leading zeros and a second decimal point', () => {
    expect(pressAll(['0', '0', '5', '.', '.', '2']).current).toBe('5.2');
  });

  it('replaces a repeated operator, and a digit after = starts a new number', () => {
    const afterEquals = pressAll(['5', '+', 'x', '2', '=']);
    expect(afterEquals.current).toBe('10');

    const afterDigit = press(afterEquals, '3');
    expect(afterDigit.current).toBe('3');
    expect(afterDigit.tokens).toEqual([]);
  });
});

describe('formatNumber', () => {
  it('adds thousands separators and keeps sign, decimals and a trailing point', () => {
    expect(formatNumber('399981')).toBe('399,981');
    expect(formatNumber('-1234.5')).toBe('-1,234.5');
    expect(formatNumber('1234.')).toBe('1,234.');
  });
});
