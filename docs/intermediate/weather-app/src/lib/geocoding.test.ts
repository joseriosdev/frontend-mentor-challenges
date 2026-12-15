import { expect, it } from 'vitest'
import { emptySearchFixture, londonSearchFixture } from '@/test/fixtures'
import { parsePlaces, placeLabel } from './geocoding'

// Test 6
it('reads geocoding results into labelled places, and no results into an empty list', () => {
  const places = parsePlaces(londonSearchFixture)
  expect(places.map(placeLabel)).toEqual(['London, United Kingdom', 'London, Canada'])
  expect(places[0]).toMatchObject({ id: 2643743, admin1: 'England', latitude: 51.50853, longitude: -0.12574 })

  expect(parsePlaces(emptySearchFixture)).toEqual([])
})
