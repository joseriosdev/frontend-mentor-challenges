import { describe, expect, test } from 'vitest';
import { nextOptionIndex } from './listbox';

describe('nextOptionIndex', () => {
  // 5
  test('moves with arrows without wrapping, jumps with Home/End, ignores other keys', () => {
    expect(nextOptionIndex('ArrowDown', 0, 6)).toBe(1);
    expect(nextOptionIndex('ArrowDown', 5, 6)).toBe(5);
    expect(nextOptionIndex('ArrowUp', 0, 6)).toBe(0);
    expect(nextOptionIndex('Home', 3, 6)).toBe(0);
    expect(nextOptionIndex('End', 1, 6)).toBe(5);
    expect(nextOptionIndex('a', 2, 6)).toBeNull();
  });
});
