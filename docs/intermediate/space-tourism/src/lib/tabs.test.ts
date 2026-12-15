import { expect, test } from 'vitest';
import { nextTabIndex } from './tabs';

test('7. nextTabIndex moves, wraps and ignores other keys', () => {
  expect(nextTabIndex('ArrowRight', 3, 4)).toBe(0);
  expect(nextTabIndex('ArrowLeft', 0, 4)).toBe(3);
  expect(nextTabIndex('ArrowDown', 1, 4)).toBe(2);
  expect(nextTabIndex('Home', 2, 4)).toBe(0);
  expect(nextTabIndex('End', 0, 4)).toBe(3);
  expect(nextTabIndex('Enter', 1, 4)).toBeNull();
});
