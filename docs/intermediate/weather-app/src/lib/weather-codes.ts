export type WeatherIconKey =
  | 'sunny'
  | 'partly-cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm'

type WeatherInfo = { icon: WeatherIconKey; label: string }

// WMO weather interpretation codes, as documented by Open-Meteo.
// A lookup table instead of a long switch: data, not control flow.
const CODES: Record<number, WeatherInfo> = {
  0: { icon: 'sunny', label: 'Clear sky' },
  1: { icon: 'partly-cloudy', label: 'Mainly clear' },
  2: { icon: 'partly-cloudy', label: 'Partly cloudy' },
  3: { icon: 'overcast', label: 'Overcast' },
  45: { icon: 'fog', label: 'Fog' },
  48: { icon: 'fog', label: 'Fog' },
  51: { icon: 'drizzle', label: 'Drizzle' },
  53: { icon: 'drizzle', label: 'Drizzle' },
  55: { icon: 'drizzle', label: 'Drizzle' },
  56: { icon: 'drizzle', label: 'Drizzle' },
  57: { icon: 'drizzle', label: 'Drizzle' },
  61: { icon: 'rain', label: 'Rain' },
  63: { icon: 'rain', label: 'Rain' },
  65: { icon: 'rain', label: 'Rain' },
  66: { icon: 'rain', label: 'Rain' },
  67: { icon: 'rain', label: 'Rain' },
  80: { icon: 'rain', label: 'Rain showers' },
  81: { icon: 'rain', label: 'Rain showers' },
  82: { icon: 'rain', label: 'Rain showers' },
  71: { icon: 'snow', label: 'Snow' },
  73: { icon: 'snow', label: 'Snow' },
  75: { icon: 'snow', label: 'Snow' },
  77: { icon: 'snow', label: 'Snow' },
  85: { icon: 'snow', label: 'Snow' },
  86: { icon: 'snow', label: 'Snow' },
  95: { icon: 'storm', label: 'Thunderstorm' },
  96: { icon: 'storm', label: 'Thunderstorm' },
  99: { icon: 'storm', label: 'Thunderstorm' },
}

const UNKNOWN: WeatherInfo = { icon: 'overcast', label: 'Unknown conditions' }

export function weatherIconFor(code: number): WeatherInfo {
  return CODES[code] ?? UNKNOWN
}
