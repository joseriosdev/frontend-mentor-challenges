import { expect, it } from 'vitest'
import { weatherIconFor } from './weather-codes'

// Test 3
it('maps WMO weather codes to icons, with a fallback for unknown codes', () => {
  const icons = [0, 2, 45, 63, 81, 95, 1234].map((code) => weatherIconFor(code).icon)
  expect(icons).toEqual(['sunny', 'partly-cloudy', 'fog', 'rain', 'rain', 'storm', 'overcast'])
})
