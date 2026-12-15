import { expect, test } from 'vitest';
import { slugify } from './slug';

test('1. slugify turns names into URL slugs', () => {
  expect(slugify('Launch vehicle')).toBe('launch-vehicle');
  expect(slugify('Mission Specialist')).toBe('mission-specialist');
  expect(slugify('  Europa! ')).toBe('europa');
});
