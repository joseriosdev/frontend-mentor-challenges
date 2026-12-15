# Current Feature: Weather App · T2 City search

## Status

Not Started

## Project

- Spec: `.claude/specs/intermediate_weather_app.md`
- Ticket: T2 of 2 · Branch: `feature/weather-app-t2-search`
- Source folder: `docs/intermediate/weather-app/`
- Deploy folder: `docs/intermediate/weather-app/dist/` (committed; showcase links there)
- Tech: React 19 · TypeScript · SASS (SCSS Modules) · Vite 8 · Category: Build step

## Goals

- Typing 2+ characters opens the suggestions list: "Search in progress" (spinning icon, stops with reduced motion) while the debounced (300 ms) request runs, then up to 5 places as "City, Country" plus the region
- One geocoding request per pause in typing; the previous one is aborted
- Search bar is a combobox: ArrowDown/ArrowUp move the active option (aria-activedescendant), Enter or a click loads it, Escape closes (a second Escape clears), blur closes; options use onPointerDown + preventDefault
- Submitting (Search button or Enter, no active option) loads the first match; no match → "No search result found!" (results grid hidden, announced in the status region); an empty input does nothing
- A failed submit shows the error page and Retry repeats the search (`searchCity(request.query)` in the `search` case of `retry`); a failed suggestions request just closes the list
- Stacked input and button on mobile, one row (max-width 41rem, centered) from `md`; hover and focus states as in the designs
- 7 unit tests pass (adds `parsePlaces` + `placeLabel`)
- Browser tests 1-3 pass against the production build (adds test 2: search London, pick the 3rd day → "12 AM", "zzqx" → no results)
- Every acceptance criterion in spec section 14 met; showcase card (already added at the end of T1) and README row checked; `dist/` rebuilt and committed

## Steps

- [ ] T2.1 `weather app (T2): geocoding search parsing and api call with unit test` · check: `npm run test:run` passes all 7 unit tests
- [ ] T2.2 `weather app (T2): search bar combobox with debounced suggestions` · check: typing "Ber" shows "Search in progress" then up to 5 places; one request per pause in typing (Network tab); arrows + Enter or a click loads the place; Escape closes; stacked on mobile, one row from `md`
- [ ] T2.3 `weather app (T2): search submit and no results state` · check: "Search" with "Paris" loads Paris; "zzqx" shows "No search result found!"; an empty input does nothing; `npm run test:e2e` passes all 3 tests

## Commands

Node.js 24 LTS assumed. "Project" = `docs/intermediate/weather-app/`.

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest weather-app -- --template react-ts --no-eslint --no-interactive --no-immediate` | `docs/intermediate/` | Scaffolds React + TS with Oxlint, without prompts, install or dev server. Then the scaffold clean-up. |
| 2 | `npm install` | project | Installs the template's dependencies into `node_modules/` (git-ignored). |
| 3 | `npm install -D sass` | project | Lets Vite compile `.scss` / `.module.scss`. |
| 4 | `npm install -D vitest @playwright/test` | project | Unit test runner and browser test runner. |
| 5 | `npx oxlint --init` | project | Only if the template has no `.oxlintrc.json`. |
| 6 | `npm install -D @types/node` | project | Types for `node:url` in `vite.config.ts` (skip if present). |
| 7 | `npx playwright install chromium` | project | Downloads Chromium for Playwright, once per machine. |
| 8 | Edit config files + root `.gitignore` | project | Relative base, `@` alias, test include, preview port, scripts, title. |
| 9 | Copy starter assets | project | Favicon → `public/`, images → `src/assets/images/`, renamed fonts → `src/assets/fonts/`. |
| 10 | `npm run dev` | project | Vite dev server with hot reload at `http://localhost:5173`. |
| 11 | `npm run lint` / `npm run typecheck` | project | Oxlint / `tsc -b` type check without emitting. |
| 12 | `npm test` / `npm run test:run` | project | Vitest in watch mode / single run. |
| 13 | `npm run test:e2e` | project | Builds, starts `vite preview` on 4279, runs Playwright with mocked APIs. |
| 14 | `npm run build` | project | Type check + production build into `dist/` (committed). |
| 15 | `npm run preview` | project | Serves `dist/` at `http://localhost:4279`. |
| 16 | `npx serve docs` | repo root | Serves the showcase; open `/intermediate/weather-app/dist/`. |
| 17 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path. |

## Notes

- **Work mode:** Claude implements and explains every step (chosen at `start`).
- **Decisions:** SCSS Modules (camelCase class names, `@use '@/styles/abstracts' as *;` in each module, abstracts emit no CSS); plain `fetch` + custom hooks + `useReducer` (no TanStack Query); hand-written dropdowns (no Headless UI); geolocation start with Berlin fallback; fetch metric once, convert in the browser; self-hosted fonts.
- **APIs (all keyless, CORS `*`):** Open-Meteo forecast (`timezone=auto`, `forecast_days=7`, metric defaults), Open-Meteo geocoding (T2 search; no results = no `results` key), BigDataCloud reverse geocoding (first load only; failure → "Your location").
- **Times are the place's local time** (strings without offset): never `new Date(str)`; `dates.ts` formats with `Date.UTC(...)` + `timeZone: 'UTC'`.
- **Breakpoints:** `md: 48rem`, `lg: 75rem` (not 64rem: day cards would be ~64px wide at 1024px).
- **Cancellation:** `AbortController` per request, `AbortError` rethrown so a cancelled request never shows the error page; StrictMode double effects are harmless.
- `<HourlyForecast key={place.id}>` resets the selected day on a new place.
- Fonts renamed on copy (starter names contain commas).
- Port 4279 (4273-4278 taken).
- T1 is merged. The showcase card and README row were added at the end of T1 (at the user's request), so T2 only checks them.
- `useWeather.retry()` already has an exhaustive switch; its `search` case is a placeholder for `searchCity(request.query)`.
- Assumptions in spec section 15 (today's hours from the current hour, today-first day list, menu stays open after a choice, no tablet design).

## History

<!-- Completed features, append only -->
- 2026-12-10 typing speed test (React · TypeScript · Vite, build step): pure useReducer with impure values passed in actions, drift-free timer (Date.now() reference + latest-ref hook), derived state, CSS Modules mobile first, accessible listbox dropdown and radio pills, localStorage with validation, Vitest unit tests, committed dist/ build with relative base
- 2026-12-10 calculator app (Angular 22 · TypeScript · signals, build step): pure reducer + two-pass precedence evaluator (no eval), signal store in a root service with computed display values, presentational vs container components with input()/output(), attribute-selector component (button[appKey]), themes as CSS custom properties on data-theme with prefers-color-scheme + localStorage and a no-flash inline script, radio-group theme switch, host keydown listener with a keyboard adapter, live region for screen readers, Vitest unit tests + Playwright e2e on the dist/ build, first ticket-based workflow (7 step commits)
- 2026-12-10 sunnyside agency landing page (Angular 22 · TypeScript · SASS, build step): SASS module system (@use, partials that output CSS loaded once vs mixin-only partials safe in every component, includePaths), tokens in two layers (CSS custom properties at runtime, Sass breakpoint map + mq() mixin), mobile-first grid with grid-template-areas, minmax(0, 1fr) vs 1fr min-content trap, aspect-ratio vs stretch (row-driven height), art direction with <picture>/<source media>, custom properties crossing Angular's emulated encapsulation, pure menuReducer + signal store with matchMedia cleanup via DestroyRef, accessible disclosure menu (aria-expanded, Escape returns focus), hover inside @media (hover: hover), WCAG contrast fixes for small text, content as typed data, Vitest + Playwright on the dist/ build
- 2026-12-11 product list with cart (SolidJS 2 · TypeScript · Tailwind v4 · SCSS, build step): fine-grained reactivity (components run once, lazy prop reads), createStore + reconcile by id, createMemo derived state, store + context provider exposing reads and actions, pure cart functions with cents math, normalized { id, quantity } lines, split createEffect syncing a native <dialog> (cancel/close events), flush() before focusing swapped elements, polite live region outside the inert page, <picture> art direction, Tailwind @theme tokens shared with SCSS through custom properties, cascade layers so utilities still win, Vitest + Playwright on the dist/ build
- 2026-12-14 multi-step form (Vue 3 · TypeScript · SASS, build step): Composition API with <script setup>, one composable owning reactive state + actions shared via provide/inject with a typed InjectionKey, computed derived pricing, pure validation/pricing functions unit-tested in Node, dynamic <component :is> step switching without a router, defineModel custom v-model, focus management (step h1 on mount, first invalid control after nextTick), accessible custom controls on native inputs (radio cards with :has(:focus-visible), appearance:none checkboxes, role=switch), Sass module system (@use/@forward abstracts emitting no CSS) with scoped SFC styles and CSS custom property tokens, sticky mobile nav, Vitest + Playwright on the dist/ build
- 2026-12-14 url shortening api (Svelte 5 · TypeScript · Tailwind v4, build step): runes ($state, $props, $effect cleanup) and a shared $state class in a .svelte.ts module, callback props instead of dispatch, pure core (URL validation with URL.canParse, is.gd adapter mapping HTTP-200 errors, defensive localStorage parsing with type guards) behind a thin shell, Result types instead of throwing, fetch with AbortSignal.timeout and CORS simple requests (no proxy), graceful degradation when storage is blocked, one copiedId as derived state for Copied!, clipboard API with a polite live region, accessible disclosure menu, Tailwind v4 CSS-first config (@theme tokens, @utility, aria-/data-/before: variants), flow-root and isolate layout tricks, Vitest + Playwright with page.route mocking on the dist/ build
- 2026-12-14 weather app T1 dashboard (React 19 · TypeScript · SCSS Modules, build step): pure parsers as adapters over Open-Meteo JSON (type guards from unknown), useReducer state machine whose states keep the request for Retry, exhaustive switch with never, AbortController per request with AbortError rethrown, geolocation raced against a timer with Berlin fallback, local times formatted via Date.UTC + timeZone UTC, units converted at render time from metric data, context provider with lazy localStorage init, useEffectEvent dismiss hook, menu button (roving focus) vs select-only combobox (aria-activedescendant, native Enter/Space click), key-based remount to reset state, Sass abstracts that emit no CSS with a mq() mixin, minmax(0, 1fr) and height-0 flex tricks, Vitest + Playwright on the dist/ build
