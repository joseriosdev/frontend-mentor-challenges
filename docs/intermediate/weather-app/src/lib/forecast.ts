import type { CurrentConditions, DailyItem, Forecast, HourlyItem } from './types'

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

/** Metric is Open-Meteo's default (°C, km/h, mm), so no unit parameters: units are converted in the browser. */
export function buildForecastUrl({ latitude, longitude }: { latitude: number; longitude: number }): string {
  const url = new URL(FORECAST_URL)
  url.searchParams.set('latitude', String(latitude))
  url.searchParams.set('longitude', String(longitude))
  url.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
  )
  url.searchParams.set('hourly', 'temperature_2m,weather_code')
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min')
  url.searchParams.set('timezone', 'auto')
  url.searchParams.set('forecast_days', '7')
  return url.toString()
}

// --- small type guards: the JSON is `unknown` until each field is checked -----------------

type Json = Record<string, unknown>
const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isNumArray = (v: unknown): v is number[] => Array.isArray(v) && v.every(isNum)
const isStrArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')

function parseCurrent(c: unknown): CurrentConditions | null {
  if (!isRecord(c) || typeof c.time !== 'string') return null
  const fields = [
    c.temperature_2m,
    c.apparent_temperature,
    c.relative_humidity_2m,
    c.wind_speed_10m,
    c.precipitation,
    c.weather_code,
  ]
  if (!fields.every(isNum)) return null
  const [temperature, feelsLike, humidity, windSpeed, precipitation, weatherCode] = fields as number[]
  return { time: c.time, temperature, feelsLike, humidity, windSpeed, precipitation, weatherCode }
}

/** Open-Meteo sends parallel arrays (time[], temperature_2m[], …); zip them into one object per hour. */
function parseHourly(h: unknown): HourlyItem[] | null {
  if (!isRecord(h)) return null
  const { time, temperature_2m: temps, weather_code: codes } = h
  if (!isStrArray(time) || !isNumArray(temps) || !isNumArray(codes)) return null
  if (temps.length !== time.length || codes.length !== time.length) return null
  return time.map((t, i) => ({ time: t, temperature: temps[i], weatherCode: codes[i] }))
}

function parseDaily(d: unknown): DailyItem[] | null {
  if (!isRecord(d)) return null
  const { time, temperature_2m_max: max, temperature_2m_min: min, weather_code: codes } = d
  if (!isStrArray(time) || !isNumArray(max) || !isNumArray(min) || !isNumArray(codes)) return null
  if ([max, min, codes].some((a) => a.length !== time.length)) return null
  return time.map((date, i) => ({ date, max: max[i], min: min[i], weatherCode: codes[i] }))
}

/** Adapter: Open-Meteo JSON → Forecast. Anything missing or malformed → null (shown as the error state). */
export function parseForecast(json: unknown): Forecast | null {
  if (!isRecord(json)) return null
  const current = parseCurrent(json.current)
  const hourly = parseHourly(json.hourly)
  const days = parseDaily(json.daily)
  if (!current || !hourly || !days || days.length === 0) return null
  return { current, days, hourly }
}

/**
 * The hours of one day. Today starts at the current hour ("2025-08-05T15:30" → from 15:00);
 * any other day gives all 24 hours. ISO strings compare correctly as plain strings.
 */
export function hoursForDay(hourly: HourlyItem[], date: string, nowTime: string): HourlyItem[] {
  const isToday = date === nowTime.slice(0, 10)
  const fromHour = nowTime.slice(0, 13) // "2025-08-05T15"
  return hourly.filter((h) => h.time.startsWith(date) && (!isToday || h.time >= fromHour))
}
