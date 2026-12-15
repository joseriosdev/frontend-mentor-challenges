import { describe, expect, it } from 'vitest'
import { forecastFixture } from '@/test/fixtures'
import { hoursForDay, parseForecast } from './forecast'

describe('forecast', () => {
  // Test 4
  it('parses the Open-Meteo response and rejects malformed ones', () => {
    const forecast = parseForecast(forecastFixture)
    expect(forecast?.days).toHaveLength(7)
    expect(forecast?.days[0]).toMatchObject({ date: '2025-08-05', max: 20, min: 14 })
    expect(forecast?.hourly).toHaveLength(168)

    const oneShort = {
      ...forecastFixture,
      hourly: { ...forecastFixture.hourly, temperature_2m: forecastFixture.hourly.temperature_2m.slice(1) },
    }
    expect(parseForecast(oneShort)).toBeNull()
    expect(parseForecast({})).toBeNull()
  })

  // Test 5
  it('lists today from the current hour and other days from midnight', () => {
    const { hourly } = parseForecast(forecastFixture)!
    const today = hoursForDay(hourly, '2025-08-05', '2025-08-05T15:30')
    expect(today).toHaveLength(9)
    expect(today[0].time).toBe('2025-08-05T15:00')

    const tomorrow = hoursForDay(hourly, '2025-08-06', '2025-08-05T15:30')
    expect(tomorrow).toHaveLength(24)
    expect(tomorrow[0].time).toBe('2025-08-06T00:00')
  })
})
