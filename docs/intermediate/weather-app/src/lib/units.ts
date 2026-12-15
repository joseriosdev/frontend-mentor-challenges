import type { Units } from './types'

export const DEFAULT_UNITS: Units = { temperature: 'celsius', windSpeed: 'kmh', precipitation: 'mm' }
export const IMPERIAL_UNITS: Units = { temperature: 'fahrenheit', windSpeed: 'mph', precipitation: 'inch' }

const KM_PER_MILE = 1.609344
const MM_PER_INCH = 25.4

/** 20 → "20°" (celsius) / "68°" (fahrenheit). */
export function formatTemperature(celsius: number, unit: Units['temperature']): string {
  const value = unit === 'fahrenheit' ? (celsius * 9) / 5 + 32 : celsius
  // Math.round(-0.4) is -0; `|| 0` turns it into 0 so Intl or toFixed never print "-0".
  return `${Math.round(value) || 0}°`
}

/** 14 → "14 km/h" / "9 mph". */
export function formatWind(kmh: number, unit: Units['windSpeed']): string {
  return unit === 'mph' ? `${Math.round(kmh / KM_PER_MILE) || 0} mph` : `${Math.round(kmh) || 0} km/h`
}

const mmFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const inchFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

/** 0 → "0 mm", 0.24 → "0.2 mm", 2.54 → "0.1 in" (no trailing zeros). */
export function formatPrecipitation(mm: number, unit: Units['precipitation']): string {
  return unit === 'inch' ? `${inchFormat.format(mm / MM_PER_INCH)} in` : `${mmFormat.format(mm)} mm`
}

export function isImperial(units: Units): boolean {
  return (
    units.temperature === IMPERIAL_UNITS.temperature &&
    units.windSpeed === IMPERIAL_UNITS.windSpeed &&
    units.precipitation === IMPERIAL_UNITS.precipitation
  )
}

/** "Switch to …": all imperial → metric; metric or mixed → all imperial. */
export function switchSystem(units: Units): Units {
  return isImperial(units) ? DEFAULT_UNITS : IMPERIAL_UNITS
}

/** Reads what localStorage holds; anything unknown falls back to the default, field by field. */
export function parseStoredUnits(raw: string | null): Units {
  let data: unknown
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    return DEFAULT_UNITS
  }
  if (typeof data !== 'object' || data === null) return DEFAULT_UNITS
  const d = data as Record<string, unknown>
  return {
    temperature: d.temperature === 'fahrenheit' ? 'fahrenheit' : 'celsius',
    windSpeed: d.windSpeed === 'mph' ? 'mph' : 'kmh',
    precipitation: d.precipitation === 'inch' ? 'inch' : 'mm',
  }
}
