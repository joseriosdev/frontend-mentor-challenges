import { useState } from 'react'
import { DaySelect } from '@/components/DaySelect/DaySelect'
import { WeatherIcon } from '@/components/WeatherIcon/WeatherIcon'
import { useUnits } from '@/hooks/useUnits'
import { formatHour } from '@/lib/dates'
import { hoursForDay } from '@/lib/forecast'
import type { Forecast } from '@/lib/types'
import { formatTemperature } from '@/lib/units'
import styles from './HourlyForecast.module.scss'

type Props = { forecast: Forecast | null; loading: boolean }

const PLACEHOLDER_ROWS = Array.from({ length: 8 }, (_, i) => i)

/**
 * Rendered with key={place.id} by App: a new place remounts it, so the selected day
 * goes back to today without an effect that resets state.
 */
export function HourlyForecast({ forecast, loading }: Props) {
  const { units } = useUnits()
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const data = loading ? null : forecast
  // Derived, not stored: today unless the user picked a day that this forecast has.
  const picked = data?.days.find((d) => d.date === selectedDate)
  const date = data ? (picked ?? data.days[0]).date : null
  const hours = data && date ? hoursForDay(data.hourly, date, data.current.time) : null

  return (
    <section aria-labelledby="hourly-title" className={styles.panel}>
      <div className={styles.head}>
        <h2 id="hourly-title" className={styles.title}>
          Hourly forecast
        </h2>
        <DaySelect days={data?.days ?? []} value={date} onChange={setSelectedDate} disabled={!data} />
      </div>

      {/* Focusable, so keyboard users can scroll the list */}
      <ol className={styles.list} tabIndex={0} aria-label="Hours" aria-busy={!hours}>
        {hours
          ? hours.map((h) => (
              <li key={h.time} className={styles.row}>
                <WeatherIcon code={h.weatherCode} size="sm" />
                <span className={styles.time}>{formatHour(h.time)}</span>
                <span className={styles.temp}>{formatTemperature(h.temperature, units.temperature)}</span>
              </li>
            ))
          : PLACEHOLDER_ROWS.map((i) => <li key={i} className={styles.row} />)}
      </ol>
    </section>
  )
}
