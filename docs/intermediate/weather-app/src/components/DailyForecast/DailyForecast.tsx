import { WeatherIcon } from '@/components/WeatherIcon/WeatherIcon'
import { useUnits } from '@/hooks/useUnits'
import { formatWeekday } from '@/lib/dates'
import type { DailyItem } from '@/lib/types'
import { formatTemperature } from '@/lib/units'
import styles from './DailyForecast.module.scss'

type Props = { days: DailyItem[] | null; loading: boolean }

const PLACEHOLDERS = Array.from({ length: 7 }, (_, i) => i)

export function DailyForecast({ days, loading }: Props) {
  const { units } = useUnits()

  return (
    <section aria-labelledby="daily-title" className={styles.daily}>
      <h2 id="daily-title" className={styles.title}>
        Daily forecast
      </h2>
      <ol className={styles.grid} aria-busy={loading}>
        {loading || !days
          ? PLACEHOLDERS.map((i) => <li key={i} className={styles.card} />)
          : days.map((day) => (
              <li key={day.date} className={styles.card}>
                <p>
                  <abbr title={formatWeekday(day.date, 'long')} className={styles.day}>
                    {formatWeekday(day.date, 'short')}
                  </abbr>
                </p>
                <WeatherIcon code={day.weatherCode} size="md" />
                <p className={styles.temps}>
                  <span>
                    <span className="visually-hidden">High </span>
                    {formatTemperature(day.max, units.temperature)}
                  </span>
                  <span>
                    <span className="visually-hidden">Low </span>
                    {formatTemperature(day.min, units.temperature)}
                  </span>
                </p>
              </li>
            ))}
      </ol>
    </section>
  )
}
