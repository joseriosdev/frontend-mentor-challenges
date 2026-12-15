import { useCallback, useEffect, useReducer, useRef } from 'react'
import { fetchForecast, isAbortError, searchPlaces } from '@/lib/api'
import { getStartPlace } from '@/lib/start-place'
import type { Place } from '@/lib/types'
import { initialWeatherState, weatherReducer } from '@/lib/weather-state'

/**
 * The weather state machine plus its effects. The reducer decides the next state;
 * this hook only fetches and dispatches the outcome.
 *
 * One AbortController per request: starting a new one cancels the previous, so a slow
 * old response can never overwrite a newer place.
 */
export function useWeather() {
  const [state, dispatch] = useReducer(weatherReducer, initialWeatherState)
  const controllerRef = useRef<AbortController | null>(null)

  const nextSignal = useCallback(() => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    return controller.signal
  }, [])

  const loadPlace = useCallback(
    async (place: Place) => {
      const signal = nextSignal()
      dispatch({ type: 'start', request: { type: 'place', place }, place })
      try {
        const forecast = await fetchForecast(place, fetch, signal)
        dispatch(forecast ? { type: 'succeed', place, forecast } : { type: 'fail' })
      } catch (error) {
        if (!isAbortError(error)) dispatch({ type: 'fail' })
      }
    },
    [nextSignal],
  )

  /** First load: the user's location, or Berlin. Then it is an ordinary place request. */
  const loadStartPlace = useCallback(async () => {
    const signal = nextSignal()
    dispatch({ type: 'start', request: { type: 'start' } })
    try {
      const place = await getStartPlace(signal)
      if (!signal.aborted) await loadPlace(place)
    } catch (error) {
      if (!isAbortError(error)) dispatch({ type: 'fail' })
    }
  }, [nextSignal, loadPlace])

  /**
   * The Search button: the first geocoding match, then an ordinary place request.
   * searchPlaces has three outcomes, one action each: null → fail, [] → notFound, places → load.
   */
  const searchCity = useCallback(
    async (query: string) => {
      const signal = nextSignal()
      dispatch({ type: 'start', request: { type: 'search', query } })
      try {
        const places = await searchPlaces(query, fetch, signal)
        if (places === null) dispatch({ type: 'fail' })
        else if (places.length === 0) dispatch({ type: 'notFound' })
        else await loadPlace(places[0])
      } catch (error) {
        if (!isAbortError(error)) dispatch({ type: 'fail' })
      }
    },
    [nextSignal, loadPlace],
  )

  /** Runs the last request again: the reason every state keeps `request`. */
  const retry = useCallback(() => {
    const { request } = state
    // A switch over every request type, not an if/else: if a new type is added, TypeScript
    // flags the missing case here instead of it silently running the wrong request.
    switch (request.type) {
      case 'place':
        void loadPlace(request.place)
        return
      case 'start':
        void loadStartPlace()
        return
      case 'search':
        void searchCity(request.query)
        return
      default: {
        const unhandled: never = request
        throw new Error(`Unknown request: ${JSON.stringify(unhandled)}`)
      }
    }
  }, [state, loadPlace, loadStartPlace, searchCity])

  useEffect(() => {
    void loadStartPlace()
    // StrictMode runs this effect twice in dev: the cleanup aborts the first run.
    return () => controllerRef.current?.abort()
  }, [loadStartPlace])

  return { state, loadPlace, searchCity, retry }
}
