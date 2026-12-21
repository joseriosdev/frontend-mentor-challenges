# Overview

"Weather Now" is a weather dashboard built with React 19, TypeScript, Vite and SCSS Modules. On first load it finds where you are (or falls back to Berlin) and shows current conditions, four metrics, a 7-day forecast and an hourly list for a day you choose, in metric or imperial units. All weather data comes from Open-Meteo, a free API that needs no key. It was built in two tickets: the dashboard for the start place first, then city search on top of it.

## How it fits together

1. **T1 · Weather dashboard**: forecast for your location or Berlin, units menu, day selector, loading and error states
2. **T2 · City search**: debounced suggestions in an accessible combobox, Search, "No search result found!"

## Stack

- React 19 + TypeScript, built with Vite
- SCSS Modules on CSS custom properties, self-hosted fonts
- Open-Meteo (forecast, geocoding) and BigDataCloud (reverse geocoding)
- **Tests:** Vitest (7 unit tests) and Playwright (3 browser tests)
- **Linting:** Oxlint

## What you learn

- Adapters that turn untrusted JSON into the app's own types
- A state machine in `useReducer` that remembers the request, so Retry knows what to run
- Cancelling stale requests with `AbortController`
- Derived state instead of state synced by effects
- Three hand-written WAI-ARIA popups: menu button, select-only combobox, autocomplete combobox

## Flow Diagram

```mermaid
flowchart TD
  load["App: useWeather(), status loading"] --> geo{"Geolocation allowed within 8 s?"}
  geo -->|"yes"| reverse(["BigDataCloud API: city name"])
  geo -->|"no"| berlin["Berlin"]
  reverse --> place["loadPlace(place)"]
  berlin --> place
  typing["Type in the SearchBar"] -->|"300 ms after the last key"| geocode(["Open-Meteo geocoding API"])
  geocode -->|"up to 5 suggestions"| suggestion["Pick a suggestion"]
  suggestion --> place
  search["Press Search: searchCity(text)"] --> places{"searchPlaces()"}
  places -->|"first match"| place
  places -->|"no match"| none["No search result found!"]
  places -->|"request failed"| error["ErrorState"]
  place <-->|"fetch"| forecast(["Open-Meteo forecast API"])
  place --> parse{"parseForecast()"}
  parse -->|"invalid or failed"| error
  error -->|"Retry: runs state.request again"| place
  parse -->|"success"| cards["Current, metrics, daily and hourly cards"]
  ls[("localStorage: weather:units")] <--> units["UnitsProvider: metric or imperial"]
  units -->|"formatting only, no request"| cards
```

# T1 · Weather dashboard for the start place

## Summary

T1 builds the whole dashboard for one place. On first load it asks where you are, names the place with a reverse-geocoding API (or falls back to Berlin) and shows current conditions, four metrics, a 7-day forecast and an hourly list for a day you choose. The Units menu switches between metric and imperial, and the choice is saved. Loading and API errors (with Retry) have their own screens. The main things to take away:

- **Adapters over untrusted JSON:** API responses are typed `unknown` and turned into the app's own types by pure parsers. Components never see Open-Meteo's field names.
- **A state machine in `useReducer`:** `loading → success | no-results | error`, where every state remembers the request that produced it, so **Retry** knows what to run again. The `no-results` state is already part of the type here, ready for T2.
- **Cancelling stale requests** with `AbortController`.
- **Derived state instead of synced state:** the selected day and the converted units are computed during render.
- **Two hand-written accessible popups:** a menu button and a select-only combobox.

## The Flow

```
main.tsx
 └─ <StrictMode><UnitsProvider><App/></UnitsProvider></StrictMode>
        │ UnitsProvider reads localStorage once ("weather:units")
        ▼
App ── useWeather() ──► state = { status: 'loading', request: { type: 'start' } }
        │
        │ effect on mount: loadStartPlace()
        │   getStartPlace(): geolocation (raced against 8 s) ─► reverse geocode (BigDataCloud)
        │                    └─ refused / no answer / no API ─► BERLIN
        │   loadPlace(place): fetch forecast ─► parseForecast ─► dispatch succeed | fail
        ▼
render by status:
  loading    → headline + skeleton cards
  success    → headline + CurrentWeather, WeatherMetrics, DailyForecast, HourlyForecast
  error      → ErrorState only (focus moves to its heading), Retry re-runs state.request
```

Step by step:

1. **Page load.** [main.tsx](docs/intermediate/weather-app/src/main.tsx) mounts the app inside `UnitsProvider`, which reads the saved units from `localStorage` on its first render (lazy initializer).
2. **First state.** `useWeather` starts in `{ status: 'loading', request: { type: 'start' }, place: null }`, so the very first render already shows the loading skeleton: no blank flash.
3. **Start place.** An effect runs `loadStartPlace()`. It asks the browser for the position. If the user allows it, BigDataCloud turns the coordinates into a city name. Otherwise, after a denial, an error or 8 seconds of no answer, the app uses Berlin.
4. **Forecast.** `loadPlace(place)` builds the Open-Meteo URL, fetches it, and runs `parseForecast` on the JSON. A valid result dispatches `succeed`; anything else dispatches `fail`.
5. **Render.** `App` switches on `state.status`. Every card gets its data as props plus a `loading` flag, and reads the units from context to format the numbers.
6. **Changing units.** Only the formatting changes. The data is always stored in metric, so no new request is made. The new choice is written to `localStorage`.
7. **Changing the day.** `HourlyForecast` keeps the chosen date in local state and filters the hourly list from data it already has. No request either.
8. **Errors.** A failed request shows `ErrorState`, which moves focus to its heading. **Retry** runs the request stored in the state again.

## Files Changed

Generated files are left out: `dist/` (generated by `npm run build`) and `package-lock.json` (generated by `npm install`). The images and fonts in `src/assets/` and the favicon in `public/` come from the starter.

**Logic (`src/lib/`): pure functions, plus one effectful edge**

**[types.ts](docs/intermediate/weather-app/src/lib/types.ts)** (new)
The app's own vocabulary: `Place`, `Forecast`, `Units`, `WeatherRequest` and `WeatherState`. Everything after the parsers speaks in these types.

**[forecast.ts](docs/intermediate/weather-app/src/lib/forecast.ts)** (new)
Builds the forecast URL, parses Open-Meteo's JSON into a `Forecast`, and picks the hours of one day (`hoursForDay`).

**[geocoding.ts](docs/intermediate/weather-app/src/lib/geocoding.ts)** (new)
In T1: the reverse-geocoding URL and parser, and the `BERLIN` fallback. (T2 adds city search.)

**[api.ts](docs/intermediate/weather-app/src/lib/api.ts)** (new)
The only file that calls `fetch`. It glues the URL builders and parsers together, adds a timeout, and turns every failure into `null` except a cancel by the caller.

**[start-place.ts](docs/intermediate/weather-app/src/lib/start-place.ts)** (new)
Geolocation with a timeout race, then reverse geocoding, or Berlin.

**[weather-state.ts](docs/intermediate/weather-app/src/lib/weather-state.ts)** (new)
The pure reducer: which state comes after which action.

**[units.ts](docs/intermediate/weather-app/src/lib/units.ts)**, **[dates.ts](docs/intermediate/weather-app/src/lib/dates.ts)**, **[weather-codes.ts](docs/intermediate/weather-app/src/lib/weather-codes.ts)** (new)
Formatting helpers: unit conversion, the place's local dates and times, and WMO weather code → icon + label.

**`*.test.ts`** (new): 6 of the 7 unit tests, next to the code they test. **[src/test/fixtures.ts](docs/intermediate/weather-app/src/test/fixtures.ts)** (new): sample API responses shared by Vitest and Playwright.

**Hooks (`src/hooks/`): React glue**

**[useWeather.ts](docs/intermediate/weather-app/src/hooks/useWeather.ts)** (new)
Owns the reducer, runs the requests, dispatches their outcome, and exposes `loadPlace` and `retry`.

**[useUnits.ts](docs/intermediate/weather-app/src/hooks/useUnits.ts)** + **[UnitsProvider.tsx](docs/intermediate/weather-app/src/hooks/UnitsProvider.tsx)** (new)
The units context and its provider. They are two files (the spec planned one, `useUnits.tsx`) because React Fast Refresh can only hot-swap a file that exports components alone.

**[useDismiss.ts](docs/intermediate/weather-app/src/hooks/useDismiss.ts)** (new)
Closes a popup on an outside pointer press or on Escape. Shared by the units menu and the day selector.

**Components (`src/components/`)**: one folder per component, each with `Name.tsx` and `Name.module.scss`.

| Component | Responsibility |
| --- | --- |
| [Header](docs/intermediate/weather-app/src/components/Header/Header.tsx) | Logo and `UnitsMenu` |
| [UnitsMenu](docs/intermediate/weather-app/src/components/UnitsMenu/UnitsMenu.tsx) | Menu button: "Switch to …" plus three radio groups |
| [CurrentWeather](docs/intermediate/weather-app/src/components/CurrentWeather/CurrentWeather.tsx) | The blue "today" card, or its loading version |
| [WeatherMetrics](docs/intermediate/weather-app/src/components/WeatherMetrics/WeatherMetrics.tsx) | Feels like, humidity, wind and precipitation as a `<dl>` |
| [DailyForecast](docs/intermediate/weather-app/src/components/DailyForecast/DailyForecast.tsx) | 7 day cards in an `<ol>` |
| [HourlyForecast](docs/intermediate/weather-app/src/components/HourlyForecast/HourlyForecast.tsx) | The hourly panel; owns the selected day |
| [DaySelect](docs/intermediate/weather-app/src/components/DaySelect/DaySelect.tsx) | Select-only combobox with the 7 days |
| [WeatherIcon](docs/intermediate/weather-app/src/components/WeatherIcon/WeatherIcon.tsx) | `<img>` for a weather code, with a meaningful `alt` |
| [ErrorState](docs/intermediate/weather-app/src/components/ErrorState/ErrorState.tsx) | The API error screen with Retry |

**[App.tsx](docs/intermediate/weather-app/src/App.tsx)** (new): page layout. It picks what to render from the weather status and holds the screen-reader status region.

**Styles (`src/styles/`)**: [main.scss](docs/intermediate/weather-app/src/styles/main.scss) loads [_tokens.scss](docs/intermediate/weather-app/src/styles/_tokens.scss) (CSS custom properties), [_fonts.scss](docs/intermediate/weather-app/src/styles/_fonts.scss) (self-hosted `@font-face`) and [_base.scss](docs/intermediate/weather-app/src/styles/_base.scss) (reset, focus ring, `.visually-hidden`). [abstracts/](docs/intermediate/weather-app/src/styles/abstracts/) holds Sass that emits no CSS: the breakpoint map and the mixins.

**Config:** [vite.config.ts](docs/intermediate/weather-app/vite.config.ts), [playwright.config.ts](docs/intermediate/weather-app/playwright.config.ts), [.oxlintrc.json](docs/intermediate/weather-app/.oxlintrc.json), the `tsconfig*.json` files, [index.html](docs/intermediate/weather-app/index.html), and browser tests 1 and 3 in [tests/e2e/weather.spec.ts](docs/intermediate/weather-app/tests/e2e/weather.spec.ts).

## Code Walkthrough

### Parsing untrusted JSON: the adapter layer

- Where: [forecast.ts:23-69](docs/intermediate/weather-app/src/lib/forecast.ts#L23-L69)
- What it does: turns whatever the API sent into a `Forecast`, or into `null` when the data can't be trusted.

```ts
const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function parseHourly(h: unknown): HourlyItem[] | null {
  if (!isRecord(h)) return null
  const { time, temperature_2m: temps, weather_code: codes } = h
  if (!isStrArray(time) || !isNumArray(temps) || !isNumArray(codes)) return null
  if (temps.length !== time.length || codes.length !== time.length) return null
  return time.map((t, i) => ({ time: t, temperature: temps[i], weatherCode: codes[i] }))
}
```

- How it works: the JSON comes in typed as `unknown`, so TypeScript won't let you read a field until you have checked it. The small **type guards** (`v is number`) do those checks, and each passing check narrows the type. Open-Meteo sends **parallel arrays** (`time[]`, `temperature_2m[]`, …); the parser checks they have the same length, then **zips** them into one object per hour, which is much easier to render.
- Why: `res.json()` returns `any` in TypeScript. Casting it (`as Forecast`) would only silence the compiler: a renamed field would crash a component far from the cause. Checking once at the edge means every later line can trust the types. That's the **adapter pattern** (also called an anti-corruption layer): the API's shape stays in one file.
- `parseForecast` rejects the **whole** forecast if anything is missing, because half a forecast is worse than an error. (T2's `parsePlaces` makes the opposite choice, for a good reason.)

### The network edge: never throw, except on a cancel

- Where: [api.ts:17-44](docs/intermediate/weather-app/src/lib/api.ts#L17-L44)
- What it does: every request goes through `getJson`, which adds a 10 s timeout and returns `null` for any failure.

```ts
async function getJson(url: string, fetchFn: FetchFn, signal?: AbortSignal): Promise<unknown> {
  try {
    const res = await fetchFn(url, { signal: withTimeout(signal) })
    if (!res.ok) return null
    return await res.json()
  } catch (error) {
    if (signal?.aborted) throw error // cancelled by the caller: let it bubble up
    return null // network down, timeout, bad JSON
  }
}
```

- How it works:
  - `fetch` only rejects on network errors. A 500 still resolves, which is why `res.ok` is checked by hand.
  - `AbortSignal.any([signal, AbortSignal.timeout(10_000)])` combines two reasons to stop: the caller cancelling, or the timer running out.
  - The `catch` tells those two apart by asking whether **the caller's** signal was aborted. A timeout is a failure (`null` → error page). A cancel is not a failure at all: it means a newer request replaced this one, so the error is re-thrown and the hook ignores it.
- `fetchFn` is a parameter that defaults to the real `fetch`. That's **dependency injection** in its simplest form: a test can pass a fake without mocking globals.

### The weather state machine

- Where: [types.ts:40-49](docs/intermediate/weather-app/src/lib/types.ts#L40-L49), [weather-state.ts:16-27](docs/intermediate/weather-app/src/lib/weather-state.ts#L16-L27)
- What it does: describes every screen the app can be in, and which action leads where.

```ts
export type WeatherState =
  | { status: 'loading'; request: WeatherRequest; place: Place | null }
  | { status: 'success'; request: WeatherRequest; place: Place; forecast: Forecast }
  | { status: 'no-results'; request: WeatherRequest }
  | { status: 'error'; request: WeatherRequest }
```

- How it works: this is a **discriminated union** (also called a tagged union). `status` is the tag. When code checks `state.status === 'success'`, TypeScript knows `state.forecast` exists. In any other state it doesn't, so you can't read a forecast that isn't there.
- Why not separate `useState`s (`isLoading`, `error`, `data`)? Because they allow impossible mixes: loading **and** an error **and** old data at the same time. With a union, only the four valid states can be written. This idea is often summed up as **"make impossible states impossible"**.
- Every state carries `request`: what the user asked for last (`start`, a `place`, or a `search` text). That's the whole trick behind **Retry**: the error state still knows what failed.
- The reducer is **pure** (no fetch, no timers), so the test in [weather-state.test.ts](docs/intermediate/weather-app/src/lib/weather-state.test.ts) can walk it through `loading → error → loading → success` with plain function calls.

### `useWeather`: effects around the pure reducer

- Where: [useWeather.ts:18-97](docs/intermediate/weather-app/src/hooks/useWeather.ts#L18-L97)
- What it does: runs the requests and dispatches their outcome. The reducer decides; the hook only does the side effects.

```ts
const nextSignal = useCallback(() => {
  controllerRef.current?.abort()
  const controller = new AbortController()
  controllerRef.current = controller
  return controller.signal
}, [])
```

- **One `AbortController` per request.** Every new request first aborts the previous one. Without this you get a **race condition**: if an old answer arrives last, it overwrites the newer one. With the abort, the old `fetch` rejects with an `AbortError`, `getJson` re-throws it, and the hook's `catch` ignores it (`if (!isAbortError(error))`). T2's search relies on this.
- The controller lives in a `useRef`, not in state: changing it must not cause a re-render. It's a mutable box that survives renders.
- **Retry with an exhaustive switch.** `retry` switches on `request.type`. The `default` branch assigns the value to a `never` variable:

  ```ts
  default: {
    const unhandled: never = request
    throw new Error(`Unknown request: ${JSON.stringify(unhandled)}`)
  }
  ```

  If someone adds a request type and forgets it here, `request` is no longer `never` in that branch, and **TypeScript refuses to compile**. This is called **exhaustiveness checking**. In T1 the `search` case was only a placeholder; T2 filled it in.
- **First load and StrictMode.** In development, `<StrictMode>` mounts, unmounts and remounts every component, so the mount effect runs twice. The cleanup `() => controllerRef.current?.abort()` cancels the first run, so only one result is ever applied. Making effects safe to run twice is exactly what StrictMode is there to check.

### The start place: racing geolocation against a timer

- Where: [start-place.ts:12-33](docs/intermediate/weather-app/src/lib/start-place.ts#L12-L33)
- What it does: resolves to the user's coordinates, or `null` after 8 seconds.

```ts
return new Promise((resolve) => {
  const timer = setTimeout(() => resolve(null), WAIT_MS)
  const done = (coords: GeolocationCoordinates | null) => {
    clearTimeout(timer)
    resolve(coords) // a promise settles once: a late answer after the timer is ignored
  }
  navigator.geolocation.getCurrentPosition((p) => done(p.coords), () => done(null), { timeout: WAIT_MS, maximumAge: 600_000 })
})
```

- Why the extra timer: `getCurrentPosition`'s own `timeout` only starts counting **after** the user answers the permission prompt. A user who ignores the prompt would leave the app loading forever. The `setTimeout` races it, and because **a promise can only settle once**, whichever comes first wins and the other is ignored.
- `getCurrentPosition` is a **callback API**. Wrapping it in `new Promise` ("promisifying") lets the rest of the code use `await`.
- Open-Meteo has no reverse geocoding, so the city name comes from BigDataCloud. Its parser never fails: with unusable data it still returns a `Place` with the coordinates and the name "Your location", so the weather loads anyway.

### Dates in the place's time zone

- Where: [dates.ts:5-38](docs/intermediate/weather-app/src/lib/dates.ts#L5-L38)
- The request sends `timezone=auto`, so Open-Meteo returns the **place's** local time as a string with no offset: `"2025-08-05T15:30"`. `new Date(thatString)` would read it in the **browser's** time zone. Showing Tokyo from Madrid would then give the wrong hour, or even the wrong day.
- The fix is a neat trick: build the date with `Date.UTC(...)` from the string's parts, and format it with `timeZone: 'UTC'`. Both steps use UTC, so the numbers pass through untouched, whatever the browser's zone is.
- `formatHour` builds `"3 PM"` by hand. Recent ICU versions put a narrow no-break space (U+202F) before "PM", which breaks exact text checks in the tests.
- `hoursForDay` ([forecast.ts:75-79](docs/intermediate/weather-app/src/lib/forecast.ts#L75-L79)) compares ISO strings with `>=`. That works because ISO 8601 strings of the same shape **sort alphabetically in time order**.

### Units: store metric, convert at render

- Where: [units.ts](docs/intermediate/weather-app/src/lib/units.ts), [UnitsProvider.tsx:26-39](docs/intermediate/weather-app/src/hooks/UnitsProvider.tsx#L26-L39), [WeatherMetrics.tsx:13-18](docs/intermediate/weather-app/src/components/WeatherMetrics/WeatherMetrics.tsx#L13-L18)
- The forecast is fetched once, in metric. Each card formats the values with the current units on every render. Switching units is therefore instant and offline: **conversion is a formatting concern, not data**.
- The provider shares `units` through **Context**, so cards don't need units passed through every component in between ("prop drilling").

```ts
const [units, setUnitsState] = useState(() => parseStoredUnits(readStored()))

const setUnits = useCallback((next: Units) => {
  setUnitsState(next)
  writeStored(next)
}, [])

const value = useMemo(() => ({ units, setUnits }), [units, setUnits])
```

- `useState(() => …)` is a **lazy initializer**: `localStorage` is read on the first render only.
- Saving happens **in the setter**, which runs from a click, not in a `useEffect` watching `units`. The effect version would also write on mount and run one render late. The rule of thumb: if something happens *because the user did X*, do it in X's handler.
- `useMemo` keeps the context value the same object between renders, so components that use the context only re-render when the units really change.
- `parseStoredUnits` validates each field on its own and falls back to the default for anything unknown, and `localStorage` access is wrapped in `try/catch` (it can throw in private modes or with storage blocked). Never trust stored data either.
- A small detail with a test: `Math.round(-0.4)` is `-0`, which prints as `"-0°"`. `|| 0` turns `-0` into `0`, because `-0` is falsy.

### Two popups, two ARIA patterns

The units menu and the day selector both look like dropdowns, but the WAI-ARIA Authoring Practices Guide (APG) has a different pattern for each:

| Popup | APG pattern | Where real focus is | How the "current" item is told to screen readers |
| --- | --- | --- | --- |
| [UnitsMenu](docs/intermediate/weather-app/src/components/UnitsMenu/UnitsMenu.tsx) | Menu button (`menu`, `menuitem`, `menuitemradio`) | Moves **into** the menu, item by item (**roving focus**) | Focus itself |
| [DaySelect](docs/intermediate/weather-app/src/components/DaySelect/DaySelect.tsx) | Select-only combobox (`combobox` + `listbox`) | Stays on the button | `aria-activedescendant` |

Key details:

- **Roving focus** in UnitsMenu: items have `tabIndex={-1}` (focusable from script, not in the Tab order), the `active` index lives in state, and an effect moves real focus ([UnitsMenu.tsx:63-65](docs/intermediate/weather-app/src/components/UnitsMenu/UnitsMenu.tsx#L63-L65)). This is one of the few correct uses of an effect here: syncing React state to a DOM fact React doesn't manage (focus).
- **Keyboard clicks vs mouse clicks** in DaySelect ([DaySelect.tsx:46-50](docs/intermediate/weather-app/src/components/DaySelect/DaySelect.tsx#L46-L50)). Enter and Space are left to the native `<button>`, which turns them into a `click`. `event.detail` is `0` for a keyboard click and the click count for a mouse one, so the same handler can choose the highlighted day (keyboard) or just close (mouse), like a native `<select>`.
- **`useDismiss` with `useEffectEvent`** ([useDismiss.ts:10-29](docs/intermediate/weather-app/src/hooks/useDismiss.ts#L10-L29)). The document listeners must call the **latest** `onClose`, but re-adding listeners on every render would be wasteful. `useEffectEvent` (stable in React 19.2) gives a function that always sees the latest props but isn't a dependency of the effect. It also passes a `reason`, so the units menu can return focus to its button on Escape (and not on an outside click, where the user has already put focus somewhere else).

### Resetting state with a `key`

- Where: [App.tsx:58](docs/intermediate/weather-app/src/App.tsx#L58), [HourlyForecast.tsx:21-27](docs/intermediate/weather-app/src/components/HourlyForecast/HourlyForecast.tsx#L21-L27)

```tsx
<HourlyForecast key={place?.id ?? 'start'} forecast={forecast} loading={loading} />
```

- When the place changes, the hourly panel should jump back to today. Instead of an effect that watches the place and calls `setSelectedDate(null)`, the component gets `key={place.id}`. A different key makes React throw the old instance away and mount a new one, with fresh state. **A key is identity**, not only for lists.
- Inside, the shown day is also **derived**: `picked ?? data.days[0]`. If the stored date doesn't exist in the current forecast, the panel falls back to today by itself.

### Accessibility around loading and errors

- **A live region that always exists** ([App.tsx:65-67](docs/intermediate/weather-app/src/App.tsx#L65-L67)). `<p role="status" aria-live="polite">` is rendered on every screen; only its text changes ("Loading weather…", "Showing weather for Berlin, Germany"). Screen readers only announce changes to a region they already know about, so mounting it together with its text often says nothing.
- **Focus on error** ([ErrorState.tsx:13-15](docs/intermediate/weather-app/src/components/ErrorState/ErrorState.tsx#L13-L15)). The error page replaces the rest of the page. If the user had focus on a button that disappears, focus would drop to `<body>`. Moving focus to the heading (`tabIndex={-1}`) puts keyboard and screen-reader users on the message.
- **Meaningful `alt`** in WeatherIcon: the icon *is* the condition ("Partly cloudy"), so it isn't decorative. Pure decoration (chevrons) gets `alt=""`.
- **Semantic structure:** metrics as a `<dl>` (term + value pairs), days as an `<ol>` (they have an order), `<abbr title="Tuesday">Tue</abbr>`, and hidden "High"/"Low" words for the two temperatures.

### Layout: SCSS Modules, mobile first, two grid tricks

- **SCSS Modules:** each `Name.module.scss` is compiled by Vite with class names made unique (`.card` becomes something like `_card_x1y2z`), so components can't clash. `import styles from './X.module.scss'` gives an object: `styles.card`.
- **Abstracts that emit no CSS** ([abstracts/_index.scss](docs/intermediate/weather-app/src/styles/abstracts/_index.scss)): every module starts with `@use '@/styles/abstracts' as *;`. Because those files only hold variables and mixins, importing them in twelve modules adds no CSS twelve times. Tokens are CSS custom properties instead (runtime values), while breakpoints stay a Sass map, because **media queries can't read custom properties**.
- **`mq()` mixin** ([_mixins.scss:5-12](docs/intermediate/weather-app/src/styles/abstracts/_mixins.scss#L5-L12)): styles written outside it are the mobile ones; `@include mq(md)` adds `min-width` overrides. It fails the build with `@error` if you misspell a breakpoint.
- **`minmax(0, 1fr)` instead of `1fr`** ([App.module.scss:48](docs/intermediate/weather-app/src/App.module.scss#L48)): a `1fr` track has an automatic minimum of its content's min-content width, so a long word can make the column wider than the screen. `minmax(0, 1fr)` allows it to shrink.
- **The `height: 0` + `flex-grow: 1` trick** ([HourlyForecast.module.scss:40-45](docs/intermediate/weather-app/src/components/HourlyForecast/HourlyForecast.module.scss#L40-L45)): on large screens the hourly panel sits beside the left column and must be exactly as tall, with its list scrolling. Giving the list a height of 0 means it adds nothing to the grid row's height; `flex-grow: 1` then makes it fill whatever space the stretched panel has.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| Discriminated union | `types.ts` | One `status` tag decides which fields exist; impossible state mixes can't be written |
| `useReducer` | `useWeather.ts` | Next state from (state, action) in a pure function, testable without React |
| `never` exhaustiveness check | `useWeather.ts` `retry` | The compiler flags a request type the switch forgot |
| Type guards (`v is T`) | `forecast.ts`, `geocoding.ts` | Narrow `unknown` JSON to real types, field by field |
| `AbortController`, `AbortSignal.any`, `AbortSignal.timeout` | `api.ts`, `useWeather.ts` | Cancel stale requests; combine "caller cancelled" with "took too long" |
| Geolocation API | `start-place.ts` | The user's position for the first load |
| Promisifying a callback API | `start-place.ts` | Wraps `getCurrentPosition` so it can be awaited and raced |
| `Intl.DateTimeFormat` / `Intl.NumberFormat` | `dates.ts`, `units.ts` | Locale formatting of dates and numbers without a library |
| `URL` + `searchParams.set` | `forecast.ts` | Builds query strings with correct encoding |
| Context + Provider | `UnitsProvider.tsx` | Shares the units with every card without prop drilling |
| Lazy `useState` initializer | `UnitsProvider.tsx` | Reads `localStorage` once |
| `localStorage` with `try/catch` | `UnitsProvider.tsx` | Remembers the units; still works when storage is blocked |
| `useEffectEvent` | `useDismiss.ts` | Latest callback inside listeners without re-subscribing |
| Effect cleanup | `useWeather.ts` | Safe double-run under StrictMode |
| `key` to reset state | `App.tsx` | New place = new `HourlyForecast` instance |
| `useId` | `DaySelect.tsx`, `UnitsMenu.tsx` | Unique ids for ARIA references, stable across renders |
| ARIA listbox / menu | the two popups | Screen readers understand custom dropdowns |
| `role="status"` live region | `App.tsx` | Announces loading and results |
| CSS Modules | `*.module.scss` | Locally scoped class names per component |
| Sass `@use` / `@forward`, maps, mixins, `@error` | `styles/abstracts/` | Shared breakpoints and helpers that emit no CSS |
| CSS custom properties | `_tokens.scss` | Design tokens at runtime |
| CSS Grid `minmax(0, 1fr)` | `App.module.scss` | Columns that may shrink below their content's width |
| `clamp()` | `App.module.scss`, `CurrentWeather.module.scss` | Fluid font sizes between a minimum and a maximum |
| `prefers-reduced-motion` | `reduced-motion` mixin | Turns off the decorative animations for users who ask |
| `100dvh` with a `100vh` fallback | `_base.scss`, `App.module.scss` | Full height that respects mobile browser toolbars |
| Self-hosted `@font-face` | `_fonts.scss` | No request to Google Fonts; fonts hashed by Vite |
| Vitest, Playwright `page.route` | `*.test.ts`, `tests/e2e/` | Unit tests on pure code; browser tests with mocked APIs |

## Patterns & Principles

### Functional core, imperative shell

- **What it is:** keep decisions in pure functions (same input → same output, no side effects) and push effects (network, timers, storage, DOM) to a thin outer layer.
- **Where it shows up here:** `src/lib/` is almost all pure: parsers, URL builders, formatters, the reducer. Only `api.ts` and `start-place.ts` touch the outside world, and the hooks connect them to React.
- **Why it helps:** the unit tests need no React, no DOM and no network. The tricky logic (time zones, `-0`, parallel arrays, the state transitions) is exactly what's tested.
- **Trade-off / alternative:** more files and more passing of values around. In a tiny app you might fetch inside the component, but you'd lose the easy tests.

### Adapter (anti-corruption layer)

- **What it is:** a translator between an outside system's shape and your own model.
- **Where it shows up here:** `parseForecast`, `parseReverseGeocode`.
- **Why it helps:** if Open-Meteo renames a field, one parser changes and no component does. It also made switching the reverse geocoder easy: BigDataCloud's JSON just becomes a `Place`.
- **Trade-off / alternative:** hand-written guards are verbose. A schema library (Zod, Valibot) writes the same checks declaratively and infers the types from them, at the cost of a dependency.

### State machine and "make impossible states impossible"

- **What it is:** model the app as a fixed set of states and the transitions between them, instead of loose boolean flags.
- **Where it shows up here:** `WeatherState` and `weatherReducer`; `App` switches on `status` to pick what to show.
- **Why it helps:** no "loading and error at once" bugs; Retry is trivial because the request travels with every state.
- **Trade-off / alternative:** the reducer here accepts any action in any state (see Possible Improvements). A stricter machine, or a library like XState, would reject invalid transitions, but that's heavy for four states.

### Derived state (single source of truth)

- **What it is:** if a value can be computed from existing state or props, compute it during render instead of storing a copy.
- **Where it shows up here:** the shown day in HourlyForecast, formatted units in every card, `loading` in `App`.
- **Why it helps:** a copy can go out of date; a computed value can't. It also removes "sync" effects, which are a common source of extra renders and bugs.
- **Trade-off / alternative:** an expensive computation might need `useMemo`. None here is expensive.

### Separation of concerns and single responsibility

- **What it is:** each module does one job, and changes for one reason.
- **Where it shows up here:** `api.ts` fetches, `forecast.ts` parses, `useWeather` orchestrates, components render; each component has its own styles in its own module.
- **Why it helps:** you can find and change a piece of behaviour without reading the rest.
- **Trade-off / alternative:** a lot of small files. For a one-screen widget that would be too much; for an app with three APIs and four screens it pays off.

### Dependency injection (lightweight)

- **What it is:** pass a function's collaborators in, instead of reaching for globals.
- **Where it shows up here:** `fetchFn: FetchFn = fetch` in every API function.
- **Why it helps:** a test can pass a fake `fetch`.
- **Trade-off / alternative:** the hooks always pass the real `fetch`, and the browser tests mock at the network level with `page.route`, so this seam isn't used by a test yet. It's cheap to keep, though.

### Accessibility first, with native elements as the base

- **What it is:** start from semantic HTML and add ARIA only where no native element fits.
- **Where it shows up here:** native `<button>`s for every trigger and menu item (keyboard and focus for free), `<dl>`/`<ol>`/`<abbr>`; ARIA only for the listbox and menu roles.
- **Why it helps:** fewer things to rebuild by hand, and behaviour users already know.
- **Trade-off / alternative:** a native `<select>` would replace DaySelect entirely, with no code, but it can't be styled to the design. A headless library (Headless UI, React Aria) gives tested patterns, but the point here was to learn them.

### Mobile first

- **What it is:** write the small-screen styles as the default and add larger-screen overrides with `min-width` queries.
- **Where it shows up here:** every `.module.scss`, through `mq(md)` and `mq(lg)`.
- **Why it helps:** the simplest layout (one column) needs the least CSS; larger screens only add.
- **Trade-off / alternative:** container queries would let a card adapt to its own width instead of the viewport's, which fits a component library better.

# T2 · City search

## Summary

T2 adds city search on top of the T1 dashboard: a search bar that suggests up to 5 places while you type, a **Search** button that loads the first match, and a "No search result found!" screen. Almost nothing in T1 had to change: the state machine already had a `no-results` state and a `search` request type, and every new request reuses T1's `loadPlace` and its cancelling. The new ideas are a debounce built from effect cleanup, loading state derived from data instead of stored, and the third ARIA popup pattern: an autocomplete combobox.

## The Flow

```
SearchBar (combobox)
  typing ─► useCitySearch(q): 300 ms after the last key ─► searchPlaces(q) ─► up to 5 suggestions
  pick a suggestion ─► loadPlace(place)                          (T1 path)
  press Search ─► searchCity(text)
                    searchPlaces(text) ─► null  → dispatch fail      → ErrorState (Retry re-runs the search)
                                       ─► []    → dispatch notFound  → "No search result found!"
                                       ─► [p…]  → loadPlace(p[0])    → success
```

1. **Typing.** `useCitySearch` waits 300 ms after the last keystroke, then asks the geocoding API for up to 5 places. Each new keystroke cancels the pending timer and any request in flight.
2. **Picking a suggestion.** Calls T1's `loadPlace` directly; its label is written into the input.
3. **Pressing Search.** `searchCity` dispatches a `search` request and maps the three outcomes of `searchPlaces` onto three actions.
4. **No results.** The `no-results` state renders `NoResults` under the search bar; the live region says so.
5. **Errors.** `retry` now re-runs `searchCity` for a failed search, thanks to the request stored in the state.

## Files Changed

**[geocoding.ts](docs/intermediate/weather-app/src/lib/geocoding.ts)** (modified)
Adds the city search: `buildSearchUrl`, `parsePlaces` and `placeLabel()` ("London, United Kingdom").

**[api.ts](docs/intermediate/weather-app/src/lib/api.ts)** (modified)
Adds `searchPlaces`, which keeps "the request failed" (`null`) apart from "no city matches" (`[]`).

**[geocoding.test.ts](docs/intermediate/weather-app/src/lib/geocoding.test.ts)** (new), **[fixtures.ts](docs/intermediate/weather-app/src/test/fixtures.ts)** (modified)
Unit test 7 and the geocoding sample responses.

**[useCitySearch.ts](docs/intermediate/weather-app/src/hooks/useCitySearch.ts)** (new)
Debounced, cancellable suggestions for the search bar.

**[useWeather.ts](docs/intermediate/weather-app/src/hooks/useWeather.ts)** (modified)
Adds `searchCity`, and fills in the `search` case of `retry`.

**[SearchBar](docs/intermediate/weather-app/src/components/SearchBar/SearchBar.tsx)**, **[NoResults](docs/intermediate/weather-app/src/components/NoResults/NoResults.tsx)** (new), **[App.tsx](docs/intermediate/weather-app/src/App.tsx)** (modified)
The autocomplete combobox with its Search button, the "No search result found!" screen, and their place in the layout.

**[tests/e2e/weather.spec.ts](docs/intermediate/weather-app/tests/e2e/weather.spec.ts)** (modified)
Browser test 2: search a city, change the day, and an unknown place shows no results.

## Code Walkthrough

### Parsing search results: skip the bad, keep the rest

- Where: [geocoding.ts:41-60](docs/intermediate/weather-app/src/lib/geocoding.ts#L41-L60)
- Same adapter idea as T1's `parseForecast`, with the opposite failure choice: `parsePlaces` uses `flatMap` to **skip** a bad item and keep the others. One odd city shouldn't empty the suggestion list, while half a forecast (T1) is worse than an error.
- A response with no `results` field at all is Open-Meteo's way of saying "no match", so it becomes `[]`, not a failure.

### Two kinds of "nothing"

- Where: [api.ts:17-44](docs/intermediate/weather-app/src/lib/api.ts#L17-L44)
- `searchPlaces` keeps them apart: `null` means the request failed, `[]` means no city matches. They lead to different screens (error page vs "No search result found!"), so they must not be merged into one empty value.

### `searchCity`: a composed request

- Where: [useWeather.ts:55-69](docs/intermediate/weather-app/src/hooks/useWeather.ts#L55-L69)

```ts
const places = await searchPlaces(query, fetch, signal)
if (places === null) dispatch({ type: 'fail' })
else if (places.length === 0) dispatch({ type: 'notFound' })
else await loadPlace(places[0])
```

- It starts with T1's `nextSignal()`, so a search cancels whatever was loading, and ends with T1's `loadPlace`. The **race condition** T1 prepared for is now real: search "London", then quickly "Paris". London's request is aborted, its `fetch` rejects with an `AbortError`, and the hook ignores it, so London can never overwrite Paris.
- Because the state stores `{ type: 'search', query }`, `retry` can re-run the search ([line 84](docs/intermediate/weather-app/src/hooks/useWeather.ts#L84)). T1's exhaustive `never` switch is what made sure this case got handled.

### Debounced suggestions with derived loading

- Where: [useCitySearch.ts:18-42](docs/intermediate/weather-app/src/hooks/useCitySearch.ts#L18-L42)

```ts
useEffect(() => {
  if (q.length < MIN_QUERY_LENGTH) return
  const controller = new AbortController()
  const timer = setTimeout(async () => { /* fetch, then setAnswer({ query: q, suggestions }) */ }, DEBOUNCE_MS)
  return () => {
    clearTimeout(timer)
    controller.abort()
  }
}, [q])

if (q.length < MIN_QUERY_LENGTH) return { status: 'idle', suggestions: [] }
if (answer?.query !== q) return { status: 'loading', suggestions: [] }
return { status: 'done', suggestions: answer.suggestions }
```

- **Debounce through effect cleanup.** Every keystroke changes `q`, so React runs the previous effect's cleanup before the new effect. The cleanup clears the pending timer **and** aborts any request in flight. Only a pause of 300 ms lets a request start, and only the latest one can ever answer. No debounce library needed: the effect lifecycle is the debounce.
- **Loading is derived, not stored.** The state holds the last answer **together with the query it answers**. If that query isn't the current one, we are loading. This avoids calling `setLoading(true)` inside the effect (an extra render, and the "sync state in an effect" habit React's docs warn against) and makes it impossible to show London's suggestions under the text "Pa".
- A failed suggestion request just gives an empty list. Errors only matter when the user presses **Search**.

### The third popup: an autocomplete combobox

| Popup | APG pattern | Where real focus is | How the "current" item is told to screen readers |
| --- | --- | --- | --- |
| [SearchBar](docs/intermediate/weather-app/src/components/SearchBar/SearchBar.tsx) | Combobox with list autocomplete | Stays in the input (you keep typing) | `aria-activedescendant` |

Compare it with T1's two popups: the menu moves real focus, the day selector keeps it on a button, and this one keeps it in a text field.

- **`aria-activedescendant`** ([SearchBar.tsx:104](docs/intermediate/weather-app/src/components/SearchBar/SearchBar.tsx#L104)) names the id of the highlighted option. Screen readers announce it as if it were focused, while real focus stays in the input, so typing keeps working.
- **`onPointerDown={(e) => e.preventDefault()}`** on each option ([SearchBar.tsx:133](docs/intermediate/weather-app/src/components/SearchBar/SearchBar.tsx#L133)). Pressing on an option would normally move focus out of the input, firing its `blur`, which closes the list **before** the `click` arrives, so the click would land on nothing. Preventing the default of `pointerdown` stops the focus change.
- **Blur as the single close point.** The list only opens while the input has focus, so `onBlur={close}` covers every way of leaving (a click elsewhere, Tab). That's why the search bar doesn't need T1's `useDismiss`.
- **Suggestions only while open.** `useCitySearch(open ? query : '')` ([SearchBar.tsx:27](docs/intermediate/weather-app/src/components/SearchBar/SearchBar.tsx#L27)). After you pick "London, United Kingdom", that label is written into the input. Since the list is closed, no request is made for that text.
- **Derived `activeIndex`:** the highlighted option is clamped to the current list during render, so a shorter list can never point past its end.
- **Native form behaviour:** a `<form onSubmit>` so Enter submits, wrapped in the `<search>` element, which is a search landmark without `role="search"`.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| `flatMap` to skip invalid items | `geocoding.ts` | Keep the good results, drop the broken ones |
| `null` vs `[]` | `api.ts` `searchPlaces` | Two different "nothing" outcomes, two different screens |
| Effect cleanup as debounce | `useCitySearch.ts` | Clear the timer and abort the request on every keystroke |
| Derived loading state | `useCitySearch.ts` | Loading = "the answer isn't for the current query" |
| ARIA combobox with list autocomplete | `SearchBar.tsx` | The APG pattern for a text field with suggestions |
| `aria-activedescendant` | `SearchBar.tsx` | Points at the highlighted option while focus stays in the input |
| `preventDefault` on `pointerdown` | `SearchBar.tsx` | Keeps focus in the input so the option's click lands |
| `<search>` element | `SearchBar.tsx` | A search landmark |
| `URL` + `searchParams.set` | `geocoding.ts` | Correct encoding for "São Paulo" or "a&b" |

## Patterns & Principles

### Open for extension

- **What it is:** design a module so new behaviour can be added without rewriting what exists.
- **Where it shows up here:** T1's union already had `no-results` and a `search` request, and `retry` was an exhaustive switch. T2 added a function and a case, not a redesign.
- **Why it helps:** the second ticket was small and safe.
- **Trade-off / alternative:** planning ahead can mean building things that are never used. Here the spec already said search was coming.

### Composition of requests and hooks

- **What it is:** build bigger operations from small ones.
- **Where it shows up here:** `searchCity` = `searchPlaces` + T1's `loadPlace`; the search bar = `useCitySearch` + its own popup state.
- **Why it helps:** one place loads the weather, whatever started it.

### Derived state (see T1)

`status` in `useCitySearch` and `activeIndex` in SearchBar are computed from data, the same principle T1 used for the shown day and the units.

# Tooling & Commands

## Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest weather-app -- --template react-ts --no-eslint --no-interactive --no-immediate` | `docs/intermediate/` | Scaffolds React + TypeScript. `--` passes the flags through npm to the scaffolder; `--no-eslint` gives Oxlint instead of ESLint (repo rule); `--no-interactive` asks no questions; `--no-immediate` doesn't install and start the dev server on its own. |
| delete `.gitignore`, `README.md`, the template's favicon SVG, `src/assets/react.svg`, `src/App.css`, `src/index.css` | `docs/intermediate/weather-app/` | The scaffolder's `.gitignore` ignores `dist`, which must be committed here; the rest is demo content. |
| `npm install` | `docs/intermediate/weather-app/` | Installs the template's packages. Runtime: `react`, `react-dom`. Dev: `vite`, `@vitejs/plugin-react` (JSX + Fast Refresh), `typescript`, `oxlint`, `@types/react`, `@types/react-dom`. |
| `npm install -D sass` | `docs/intermediate/weather-app/` | The SCSS compiler. Vite calls it on every `.scss` import, so there's no separate `sass` command. |
| `npm install -D vitest @playwright/test` | `docs/intermediate/weather-app/` | `vitest`: unit test runner that reuses `vite.config.ts`. `@playwright/test`: browser tests. |
| `npm install -D @types/node` | `docs/intermediate/weather-app/` | Types for `node:url`, used in `vite.config.ts` to build the `@` alias. |
| `npx playwright install chromium` | `docs/intermediate/weather-app/` | Downloads the Chromium build Playwright drives. Once per machine, stored outside the repo. |

Then the config edits: `base: './'`, the `@` alias, the Vitest `include` and preview port 4279 in `vite.config.ts`; the `"@/*"` path in `tsconfig.app.json`; the scripts in `package.json`; `playwright.config.ts`; the title, description and relative favicon in `index.html`. The root `.gitignore` needed these rules, because the repo ignores every `*.json` by default:

```gitignore
!docs/intermediate/weather-app/package.json
!docs/intermediate/weather-app/package-lock.json
!docs/intermediate/weather-app/tsconfig*.json
!docs/intermediate/weather-app/.oxlintrc.json
```

Check a path with `git check-ignore -v --no-index docs/intermediate/weather-app/package.json` from the repo root: it should print the `!` rule.

## Everyday commands (run the project)

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | `docs/intermediate/weather-app/` | Recreates `node_modules/` (git-ignored) after a clone. |
| `npm run dev` | `docs/intermediate/weather-app/` | Vite dev server with hot reload at `http://localhost:5173`, calling the real APIs. |
| `npm run lint` | `docs/intermediate/weather-app/` | Oxlint: catches likely bugs, including broken hook rules and missing effect dependencies. |
| `npm run typecheck` | `docs/intermediate/weather-app/` | `tsc -b`: type-checks the app, config and test files without emitting anything. Vite itself only strips types, it never checks them. |
| `npm run build` | `docs/intermediate/weather-app/` | `tsc -b && vite build`: type check first, then the production build into `dist/`. A type error stops the build. |
| `npm run preview` | `docs/intermediate/weather-app/` | Serves `dist/` at `http://localhost:4279`, to check the real build before committing. |
| `npx serve docs` | repo root | Serves the whole showcase. Open `http://localhost:3000/intermediate/weather-app/dist/` to check the page works from its sub-path, as on Netlify. |

## Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | `docs/intermediate/weather-app/` | Vitest in watch mode: re-runs the tests when a file changes. |
| `npm run test:run` | `docs/intermediate/weather-app/` | One run of the 7 unit tests, for a final check. |
| `npx vitest run src/lib/units.test.ts` | `docs/intermediate/weather-app/` | One test file. Add `-t "never as"` to filter by test name. |
| `npm run test:e2e` | `docs/intermediate/weather-app/` | Playwright: builds, starts `vite preview` on 4279, then runs the 3 browser tests in Chromium. |
| `npx playwright test -g "Retry"` | `docs/intermediate/weather-app/` | Only the browser tests whose name matches. `--headed` shows the browser, `--ui` opens the interactive runner. |

Unit tests live next to the code (`src/lib/*.test.ts`); browser tests are in `tests/e2e/`. Both use the same sample data from `src/test/fixtures.ts` (Berlin, Tuesday 5 August 2025), so the numbers in the two kinds of test match.

## What each tool does here

- **Vite**: in dev, it serves the source files as native ES modules and swaps changed modules in place (hot reload, with React state kept by Fast Refresh). In build, it bundles, minifies and puts a content hash in each file name (`index-a1b2c3.js`) so browsers can cache them forever. It also compiles the SCSS and makes Module class names unique. Imported images and fonts are hashed too, and their URLs rewritten.
- **`base: './'`**: makes every URL in the build relative. Without it, the build would load `/assets/…` from the domain root and break under `/intermediate/weather-app/dist/`.
- **Why `dist/` is committed**: Netlify serves `docs/` as it is and runs no build, so the built files must be in the repo.
- **Vitest** reads `vite.config.ts`, so it understands the `@` alias with no extra config. Only the pure `src/lib` code is unit-tested, so it runs in Node (`environment: 'node'`), with no fake DOM.
- **Playwright's `webServer`** starts the build and preview before the tests and waits for the URL to answer. `reuseExistingServer` reuses a preview you already have running locally. The tests replace the APIs with `page.route(...)`, which answers from the fixtures, so they never touch the network and always see the same weather. Contexts get no geolocation permission, so the app always starts on Berlin.
- **Oxlint** is a fast linter written in Rust. Its React plugin enforces the rules of hooks (`error`) and effect dependencies (`warn`).

# Wrap-up

## Possible Improvements

Optional learning exercises, not requirements.

- **Ignore invalid transitions in the reducer.** `weatherReducer` accepts `succeed` even when the state isn't `loading`. Today the aborts prevent that from happening, but the reducer could protect itself: `if (state.status !== 'loading') return state` for `succeed`, `notFound` and `fail`. *Principle: make each module correct on its own (defensive design), not only correct because of how it is called.*
- **Let the geolocation wait be cancelled.** `currentCoords()` ignores the abort signal, so if the user searches during the 8 s wait, the timer keeps running and the geolocation request isn't dropped. It does no harm (the `signal.aborted` check stops the result being used), but passing the signal in and resolving on its `abort` event would end the work at once. *Principle: cancellation should reach every async step.*
- **Unique heading ids.** `CurrentWeather`, `DailyForecast` and `HourlyForecast` use fixed ids (`"current-title"`, `"daily-title"`) for `aria-labelledby`. That's fine while each is rendered once, but two instances would produce duplicate ids. `useId()`, already used by the popups, would make them safe. *Principle: components should not assume they're unique on the page.*
- **Test a hook, or use the `fetchFn` seam.** Every unit test covers `src/lib`. The trickiest React logic, the debounce and the derived loading in `useCitySearch`, is only covered indirectly by Playwright. A test with fake timers and a fake `fetchFn` (Vitest's `vi.useFakeTimers()` plus `renderHook` from Testing Library) would pin it down. *Principle: test where the risk is.* (It would also mean adding jsdom, so weigh it against the "max 7 unit tests" rule.)
- **Show a short message when suggestions fail.** A network error while typing just shows nothing, which looks the same as "no city matches". A small "Couldn't load suggestions" line would tell the user the difference, using the same `null` vs `[]` split that `searchPlaces` already makes. *Principle: different failures deserve different feedback.*
