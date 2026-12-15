// The app's own types. API responses are turned into these by the parsers (adapter pattern),
// so components never see Open-Meteo's field names.

export type Place = {
  id: number
  name: string
  country: string
  admin1?: string
  latitude: number
  longitude: number
}

/** Metric values (°C, km/h, mm). Converting is a formatting concern, done at render time. */
export type CurrentConditions = {
  /** Place's local time, no offset: "2025-08-05T15:30" */
  time: string
  temperature: number
  feelsLike: number
  humidity: number
  windSpeed: number
  precipitation: number
  weatherCode: number
}

/** date: "2025-08-05" */
export type DailyItem = { date: string; max: number; min: number; weatherCode: number }

/** time: "2025-08-05T15:00" */
export type HourlyItem = { time: string; temperature: number; weatherCode: number }

export type Forecast = { current: CurrentConditions; days: DailyItem[]; hourly: HourlyItem[] }

export type Units = {
  temperature: 'celsius' | 'fahrenheit'
  windSpeed: 'kmh' | 'mph'
  precipitation: 'mm' | 'inch'
}

/** What the user asked for last. Kept in every state, so Retry can run it again. */
export type WeatherRequest =
  | { type: 'place'; place: Place }
  | { type: 'search'; query: string }
  | { type: 'start' }

export type WeatherState =
  | { status: 'loading'; request: WeatherRequest; place: Place | null }
  | { status: 'success'; request: WeatherRequest; place: Place; forecast: Forecast }
  | { status: 'no-results'; request: WeatherRequest }
  | { status: 'error'; request: WeatherRequest }
