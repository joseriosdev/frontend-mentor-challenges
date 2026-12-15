import { expect, test } from 'vitest';
import raw from '../data/data.json';
import { buildContent } from './content';

test('2. buildContent adds slugs and tab lists without mutating the data', () => {
  const content = buildContent(raw);

  expect(content.tabs.destination).toEqual(['moon', 'mars', 'europa', 'titan']);
  expect(content.tabs.crew).toEqual(['commander', 'mission-specialist', 'pilot', 'flight-engineer']);
  expect(content.tabs.technology).toEqual(['launch-vehicle', 'spaceport', 'space-capsule']);
  expect(content.crew[2].slug).toBe('pilot');
  expect(raw.crew[2]).not.toHaveProperty('slug');
});
