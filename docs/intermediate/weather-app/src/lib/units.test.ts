import { describe, expect, it } from 'vitest'
import { formatPrecipitation, formatTemperature, formatWind } from './units'

describe('units', () => {
  // Test 1
  it('formats temperatures in °C and °F, never as "-0°"', () => {
    expect(formatTemperature(20, 'celsius')).toBe('20°')
    expect(formatTemperature(20, 'fahrenheit')).toBe('68°')
    expect(formatTemperature(-0.4, 'celsius')).toBe('0°')
  })

  // Test 2
  it('formats wind speed and precipitation in both systems', () => {
    expect(formatWind(14, 'mph')).toBe('9 mph')
    expect(formatWind(14, 'kmh')).toBe('14 km/h')
    expect(formatPrecipitation(0, 'mm')).toBe('0 mm')
    expect(formatPrecipitation(2.54, 'inch')).toBe('0.1 in')
  })
})
