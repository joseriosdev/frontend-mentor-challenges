import { describe, expect, test } from 'vitest';
import { formatPopulation } from './format';

describe('formatPopulation', () => {
  // 1
  test('adds thousands separators and keeps zero', () => {
    expect(formatPopulation(11319511)).toBe('11,319,511');
    expect(formatPopulation(0)).toBe('0');
    expect(formatPopulation(1000)).toBe('1,000');
  });
});
