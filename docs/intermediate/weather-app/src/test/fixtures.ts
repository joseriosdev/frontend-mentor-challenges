// Sample API responses shared by Vitest (src/lib/*.test.ts) and Playwright (tests/e2e).
// No DOM or React code here, so it type-checks in both tsconfig projects.
// Shaped like Open-Meteo's real JSON (checked 2026-12-14), with the values of the metric design:
// Berlin, Tuesday Aug 5 2025 at 15:30 → 20°, feels like 18°, 46%, 14 km/h, 0 mm.

const DAYS = ['2025-08-05', '2025-08-06', '2025-08-07', '2025-08-08', '2025-08-09', '2025-08-10', '2025-08-11']
const pad = (n: number) => String(n).padStart(2, '0')

// 7 days × 24 hours = 168 items: a simple daily curve, coolest at 5 AM, warmest at 3 PM.
const hourlyTime = DAYS.flatMap((day) => Array.from({ length: 24 }, (_, h) => `${day}T${pad(h)}:00`))
const hourlyTemp = hourlyTime.map((_, i) => {
  const h = i % 24
  return Math.round((14 + 6 * Math.max(0, 1 - Math.abs(h - 15) / 10)) * 10) / 10
})
const hourlyCode = hourlyTime.map((_, i) => [2, 3, 0, 61, 45, 1][Math.floor(i / 4) % 6])

export const forecastFixture = {
  latitude: 52.52,
  longitude: 13.419998,
  generationtime_ms: 0.12,
  utc_offset_seconds: 7200,
  timezone: 'Europe/Berlin',
  timezone_abbreviation: 'GMT+2',
  elevation: 38,
  current_units: {
    time: 'iso8601',
    interval: 'seconds',
    temperature_2m: '°C',
    apparent_temperature: '°C',
    relative_humidity_2m: '%',
    precipitation: 'mm',
    weather_code: 'wmo code',
    wind_speed_10m: 'km/h',
  },
  current: {
    time: '2025-08-05T15:30',
    interval: 900,
    temperature_2m: 20.2,
    apparent_temperature: 17.9,
    relative_humidity_2m: 46,
    precipitation: 0,
    weather_code: 0,
    wind_speed_10m: 14.2,
  },
  hourly_units: { time: 'iso8601', temperature_2m: '°C', weather_code: 'wmo code' },
  hourly: { time: hourlyTime, temperature_2m: hourlyTemp, weather_code: hourlyCode },
  daily_units: { time: 'iso8601', weather_code: 'wmo code', temperature_2m_max: '°C', temperature_2m_min: '°C' },
  daily: {
    time: DAYS,
    weather_code: [61, 51, 0, 2, 95, 71, 45],
    temperature_2m_max: [20, 21, 24, 25, 21, 25, 24],
    temperature_2m_min: [14, 15, 14, 13, 15, 16, 15],
  },
}

// Open-Meteo geocoding search for "Lon" (shape checked 2026-12-14; trimmed to the fields we read plus a few).
// The third item has no coordinates: parsePlaces must skip it, not fail the whole list.
export const londonSearchFixture = {
  results: [
    {
      id: 2643743,
      name: 'London',
      latitude: 51.50853,
      longitude: -0.12574,
      elevation: 25,
      feature_code: 'PPLC',
      country_code: 'GB',
      timezone: 'Europe/London',
      country: 'United Kingdom',
      admin1: 'England',
    },
    {
      id: 6058560,
      name: 'London',
      latitude: 42.98339,
      longitude: -81.23304,
      elevation: 252,
      feature_code: 'PPL',
      country_code: 'CA',
      timezone: 'America/Toronto',
      country: 'Canada',
      admin1: 'Ontario',
    },
    { id: 1, name: 'Broken place' },
  ],
  generationtime_ms: 0.6,
}

// No match: Open-Meteo answers 200 with no `results` key at all.
export const emptySearchFixture = { generationtime_ms: 0.1 }
