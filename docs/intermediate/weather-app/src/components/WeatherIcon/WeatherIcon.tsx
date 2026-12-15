import drizzle from '@/assets/images/icon-drizzle.webp'
import fog from '@/assets/images/icon-fog.webp'
import overcast from '@/assets/images/icon-overcast.webp'
import partlyCloudy from '@/assets/images/icon-partly-cloudy.webp'
import rain from '@/assets/images/icon-rain.webp'
import snow from '@/assets/images/icon-snow.webp'
import storm from '@/assets/images/icon-storm.webp'
import sunny from '@/assets/images/icon-sunny.webp'
import { weatherIconFor, type WeatherIconKey } from '@/lib/weather-codes'
import styles from './WeatherIcon.module.scss'

// Imported, so Vite fingerprints each file and rewrites its URL for the relative base.
const ICONS: Record<WeatherIconKey, string> = {
  sunny,
  'partly-cloudy': partlyCloudy,
  overcast,
  fog,
  drizzle,
  rain,
  snow,
  storm,
}

const SIZES = { sm: 40, md: 60, lg: 120 } as const

type Props = { code: number; size: keyof typeof SIZES }

/** The condition is information, not decoration, so it goes in alt ("Partly cloudy"). */
export function WeatherIcon({ code, size }: Props) {
  const { icon, label } = weatherIconFor(code)
  const px = SIZES[size]
  return (
    <img
      src={ICONS[icon]}
      alt={label}
      width={px}
      height={px}
      className={styles[size]}
      // The big one is above the fold: load it at once
      loading={size === 'lg' ? 'eager' : 'lazy'}
    />
  )
}
