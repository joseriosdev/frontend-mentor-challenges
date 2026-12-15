import { WeatherIcon } from '@/components/WeatherIcon/WeatherIcon'
import { useUnits } from '@/hooks/useUnits'
import { formatLongDate } from '@/lib/dates'
import { placeLabel } from '@/lib/geocoding'
import type { CurrentConditions, Place } from '@/lib/types'
import { formatTemperature } from '@/lib/units'
import styles from './CurrentWeather.module.scss'

type Props = { place: Place | null; current: CurrentConditions | null; loading: boolean }

export function CurrentWeather({ place, current, loading }: Props) {
  const { units } = useUnits()

  if (loading || !place || !current) {
    return (
      <section aria-labelledby="current-title" className={`${styles.card} ${styles.loading}`}>
        <h2 id="current-title" className="visually-hidden">
          Loading current weather
        </h2>
        <div className={styles.dots} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p className={styles.loadingText}>Loading...</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="current-title" className={`${styles.card} ${styles.today}`}>
      <div className={styles.where}>
        <h2 id="current-title" className={styles.place}>
          {placeLabel(place)}
        </h2>
        <p className={styles.date}>{formatLongDate(current.time)}</p>
      </div>
      <div className={styles.reading}>
        <WeatherIcon code={current.weatherCode} size="lg" />
        <p className={styles.temp}>{formatTemperature(current.temperature, units.temperature)}</p>
      </div>
    </section>
  )
}
