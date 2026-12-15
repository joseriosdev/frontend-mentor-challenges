import { useUnits } from '@/hooks/useUnits'
import type { CurrentConditions } from '@/lib/types'
import { formatPrecipitation, formatTemperature, formatWind } from '@/lib/units'
import styles from './WeatherMetrics.module.scss'

type Props = { current: CurrentConditions | null; loading: boolean }

export function WeatherMetrics({ current, loading }: Props) {
  const { units } = useUnits()
  const data = loading ? null : current

  // Derived at render time from metric values: changing units never needs a new request.
  const metrics = [
    { label: 'Feels Like', value: data && formatTemperature(data.feelsLike, units.temperature) },
    { label: 'Humidity', value: data && `${Math.round(data.humidity)}%` },
    { label: 'Wind', value: data && formatWind(data.windSpeed, units.windSpeed) },
    { label: 'Precipitation', value: data && formatPrecipitation(data.precipitation, units.precipitation) },
  ]

  return (
    // A <div> around each dt/dd pair is valid inside a <dl>, and gives us a box to style.
    <dl className={styles.grid}>
      {metrics.map(({ label, value }) => (
        <div key={label} className={styles.card}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.value}>
            {value ?? (
              <>
                <span aria-hidden="true">–</span>
                <span className="visually-hidden">Loading</span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
