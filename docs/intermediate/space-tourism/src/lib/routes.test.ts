import { expect, test } from 'vitest';
import { parseRoute, toHash } from './routes';
import type { Tabs } from './types';

const tabs: Tabs = {
  destination: ['moon', 'mars', 'europa', 'titan'],
  crew: ['commander', 'mission-specialist', 'pilot', 'flight-engineer'],
  technology: ['launch-vehicle', 'spaceport', 'space-capsule'],
};

test('3. parseRoute sends empty and unknown hashes home', () => {
  for (const hash of ['', '#', '#/', '#/home', '#/mars-base']) {
    expect(parseRoute(hash, tabs)).toEqual({ page: 'home' });
  }
});

test('4. parseRoute reads page and tab, ignoring case and a trailing slash', () => {
  expect(parseRoute('#/destination/europa', tabs)).toEqual({ page: 'destination', tab: 'europa' });
  expect(parseRoute('#/Crew/Pilot/', tabs)).toEqual({ page: 'crew', tab: 'pilot' });
});

test('5. parseRoute falls back to the first tab and ignores extra segments', () => {
  expect(parseRoute('#/crew', tabs)).toEqual({ page: 'crew', tab: 'commander' });
  expect(parseRoute('#/destination/pluto', tabs)).toEqual({ page: 'destination', tab: 'moon' });
  expect(parseRoute('#/technology/spaceport/extra', tabs)).toEqual({ page: 'technology', tab: 'spaceport' });
});

test('6. toHash writes the canonical hash', () => {
  expect(toHash({ page: 'home' })).toBe('#/');
  expect(toHash(parseRoute('#/crew', tabs))).toBe('#/crew/commander');
});
