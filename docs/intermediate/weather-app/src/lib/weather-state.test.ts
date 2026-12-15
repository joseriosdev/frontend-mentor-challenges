import { expect, it } from 'vitest'
import { forecastFixture } from '@/test/fixtures'
import { parseForecast } from './forecast'
import type { Place } from './types'
import { initialWeatherState, weatherReducer } from './weather-state'

const berlin: Place = { id: 2950159, name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.41 }

// Test 7
it('moves loading → error → loading → success and keeps the request for Retry', () => {
  const request = { type: 'place', place: berlin } as const
  const forecast = parseForecast(forecastFixture)!

  const loading = weatherReducer(initialWeatherState, { type: 'start', request, place: berlin })
  expect(loading.status).toBe('loading')

  const failed = weatherReducer(loading, { type: 'fail' })
  expect(failed).toEqual({ status: 'error', request })

  const retrying = weatherReducer(failed, { type: 'start', request: failed.request, place: berlin })
  expect(retrying.status).toBe('loading')

  const done = weatherReducer(retrying, { type: 'succeed', place: berlin, forecast })
  expect(done).toEqual({ status: 'success', request, place: berlin, forecast })
})
