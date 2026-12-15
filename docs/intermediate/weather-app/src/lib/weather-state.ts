import type { Forecast, Place, WeatherRequest, WeatherState } from './types'

export type WeatherAction =
  | { type: 'start'; request: WeatherRequest; place?: Place | null }
  | { type: 'succeed'; place: Place; forecast: Forecast }
  | { type: 'notFound' }
  | { type: 'fail' }

export const initialWeatherState: WeatherState = { status: 'loading', request: { type: 'start' }, place: null }

/**
 * A small state machine: loading → success | no-results | error, and back to loading on a new request.
 * Every state keeps `request`, so Retry always knows what to run again.
 * Pure: no fetch, no timers. The hook does the effects and dispatches the outcome.
 */
export function weatherReducer(state: WeatherState, action: WeatherAction): WeatherState {
  switch (action.type) {
    case 'start':
      return { status: 'loading', request: action.request, place: action.place ?? null }
    case 'succeed':
      return { status: 'success', request: state.request, place: action.place, forecast: action.forecast }
    case 'notFound':
      return { status: 'no-results', request: state.request }
    case 'fail':
      return { status: 'error', request: state.request }
  }
}
