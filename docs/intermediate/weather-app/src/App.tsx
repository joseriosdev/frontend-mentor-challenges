import { CurrentWeather } from '@/components/CurrentWeather/CurrentWeather'
import { DailyForecast } from '@/components/DailyForecast/DailyForecast'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { Header } from '@/components/Header/Header'
import { HourlyForecast } from '@/components/HourlyForecast/HourlyForecast'
import { NoResults } from '@/components/NoResults/NoResults'
import { SearchBar } from '@/components/SearchBar/SearchBar'
import { WeatherMetrics } from '@/components/WeatherMetrics/WeatherMetrics'
import { useWeather } from '@/hooks/useWeather'
import { placeLabel } from '@/lib/geocoding'
import type { WeatherState } from '@/lib/types'
import styles from './App.module.scss'

/** What the polite status region says for each state (the error state moves focus instead). */
function announcement(state: WeatherState): string {
  switch (state.status) {
    case 'loading':
      return 'Loading weather…'
    case 'success':
      return `Showing weather for ${placeLabel(state.place)}`
    case 'no-results':
      return 'No search result found!'
    case 'error':
      return ''
  }
}

export default function App() {
  const { state, loadPlace, searchCity, retry } = useWeather()

  // Components only read the status; they never set loading flags by hand.
  const loading = state.status === 'loading'
  const forecast = state.status === 'success' ? state.forecast : null
  const place = state.status === 'success' || state.status === 'loading' ? state.place : null

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        {state.status === 'error' ? (
          // The design hides the headline (and search) on an API error
          <ErrorState onRetry={retry} />
        ) : (
          <>
            <h1 className={styles.headline}>How’s the sky looking today?</h1>
            <SearchBar onSelect={loadPlace} onSearch={searchCity} />
          </>
        )}

        {(state.status === 'loading' || state.status === 'success') && (
          <div className={styles.results}>
            <div className={styles.overview}>
              <CurrentWeather place={place} current={forecast?.current ?? null} loading={loading} />
              <WeatherMetrics current={forecast?.current ?? null} loading={loading} />
              <DailyForecast days={forecast?.days ?? null} loading={loading} />
            </div>
            {/* A new key remounts the panel, so a new place starts on today again */}
            <HourlyForecast key={place?.id ?? 'start'} forecast={forecast} loading={loading} />
          </div>
        )}

        {state.status === 'no-results' && <NoResults />}

        {/* Always in the DOM: a live region must exist before its text changes to be announced */}
        <p role="status" aria-live="polite" className="visually-hidden">
          {announcement(state)}
        </p>
      </main>
      <footer className={styles.footer}>
        Challenge by{' '}
        <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener noreferrer">
          Frontend Mentor
        </a>
        . Coded by <a href="https://joseriosdev.github.io/">joseriosdev</a> |{' '}
        <a
          className="verse"
          href="https://www.biblegateway.com/passage/?search=Romans%208%3A1&version=ESV"
          target="_blank"
          rel="noopener noreferrer"
        >
          Romans 8:1
          <span className="verse-tip">“There is therefore now no condemnation for those who are in Christ Jesus.”</span>
        </a>
      </footer>
    </div>
  )
}
