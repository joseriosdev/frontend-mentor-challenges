# Current Feature

## Status

Not Started

## Project

<!-- Spec: .claude/specs/<level>_<project_name>.md -->
<!-- Ticket: T<n> of <total> · Branch: feature/<project-name>[-t<n>-<slug>] -->
<!-- Source folder: docs/<level>/<project-name>/ (or "main app" for the showcase page) -->
<!-- Deploy folder: same as source for static projects, docs/<level>/<project-name>/dist/ for build-step projects -->
<!-- Starter: absolute path to the Frontend Mentor starter folder (local only, never commit it) -->
<!-- Tech: <tech> · Category: Static | Static + SASS | Build step -->

## Goals

<!-- Bullet points of what success looks like for the current ticket -->

## Steps

<!-- The current ticket's steps from the spec's Implementation plan, one commit each: - [ ] T1.1 <commit message> -->

## Commands

<!-- From the spec's Commands section: command, folder to run it from, what it does -->

## Notes

<!-- Additional context, constraints, or details from the spec -->

## History

<!-- Completed features, append only -->
- 2026-12-10 typing speed test (React · TypeScript · Vite, build step): pure useReducer with impure values passed in actions, drift-free timer (Date.now() reference + latest-ref hook), derived state, CSS Modules mobile first, accessible listbox dropdown and radio pills, localStorage with validation, Vitest unit tests, committed dist/ build with relative base
- 2026-12-10 calculator app (Angular 22 · TypeScript · signals, build step): pure reducer + two-pass precedence evaluator (no eval), signal store in a root service with computed display values, presentational vs container components with input()/output(), attribute-selector component (button[appKey]), themes as CSS custom properties on data-theme with prefers-color-scheme + localStorage and a no-flash inline script, radio-group theme switch, host keydown listener with a keyboard adapter, live region for screen readers, Vitest unit tests + Playwright e2e on the dist/ build, first ticket-based workflow (7 step commits)
- 2026-12-10 sunnyside agency landing page (Angular 22 · TypeScript · SASS, build step): SASS module system (@use, partials that output CSS loaded once vs mixin-only partials safe in every component, includePaths), tokens in two layers (CSS custom properties at runtime, Sass breakpoint map + mq() mixin), mobile-first grid with grid-template-areas, minmax(0, 1fr) vs 1fr min-content trap, aspect-ratio vs stretch (row-driven height), art direction with <picture>/<source media>, custom properties crossing Angular's emulated encapsulation, pure menuReducer + signal store with matchMedia cleanup via DestroyRef, accessible disclosure menu (aria-expanded, Escape returns focus), hover inside @media (hover: hover), WCAG contrast fixes for small text, content as typed data, Vitest + Playwright on the dist/ build
- 2026-12-11 product list with cart (SolidJS 2 · TypeScript · Tailwind v4 · SCSS, build step): fine-grained reactivity (components run once, lazy prop reads), createStore + reconcile by id, createMemo derived state, store + context provider exposing reads and actions, pure cart functions with cents math, normalized { id, quantity } lines, split createEffect syncing a native <dialog> (cancel/close events), flush() before focusing swapped elements, polite live region outside the inert page, <picture> art direction, Tailwind @theme tokens shared with SCSS through custom properties, cascade layers so utilities still win, Vitest + Playwright on the dist/ build
- 2026-12-14 multi-step form (Vue 3 · TypeScript · SASS, build step): Composition API with <script setup>, one composable owning reactive state + actions shared via provide/inject with a typed InjectionKey, computed derived pricing, pure validation/pricing functions unit-tested in Node, dynamic <component :is> step switching without a router, defineModel custom v-model, focus management (step h1 on mount, first invalid control after nextTick), accessible custom controls on native inputs (radio cards with :has(:focus-visible), appearance:none checkboxes, role=switch), Sass module system (@use/@forward abstracts emitting no CSS) with scoped SFC styles and CSS custom property tokens, sticky mobile nav, Vitest + Playwright on the dist/ build
- 2026-12-14 url shortening api (Svelte 5 · TypeScript · Tailwind v4, build step): runes ($state, $props, $effect cleanup) and a shared $state class in a .svelte.ts module, callback props instead of dispatch, pure core (URL validation with URL.canParse, is.gd adapter mapping HTTP-200 errors, defensive localStorage parsing with type guards) behind a thin shell, Result types instead of throwing, fetch with AbortSignal.timeout and CORS simple requests (no proxy), graceful degradation when storage is blocked, one copiedId as derived state for Copied!, clipboard API with a polite live region, accessible disclosure menu, Tailwind v4 CSS-first config (@theme tokens, @utility, aria-/data-/before: variants), flow-root and isolate layout tricks, Vitest + Playwright with page.route mocking on the dist/ build
- 2026-12-14 weather app T1 dashboard (React 19 · TypeScript · SCSS Modules, build step): pure parsers as adapters over Open-Meteo JSON (type guards from unknown), useReducer state machine whose states keep the request for Retry, exhaustive switch with never, AbortController per request with AbortError rethrown, geolocation raced against a timer with Berlin fallback, local times formatted via Date.UTC + timeZone UTC, units converted at render time from metric data, context provider with lazy localStorage init, useEffectEvent dismiss hook, menu button (roving focus) vs select-only combobox (aria-activedescendant, native Enter/Space click), key-based remount to reset state, Sass abstracts that emit no CSS with a mq() mixin, minmax(0, 1fr) and height-0 flex tricks, Vitest + Playwright on the dist/ build
- 2026-12-14 weather app T2 city search, challenge complete (React 19 · TypeScript · SCSS Modules, build step): pure geocoding adapter that keeps "failed" (null) apart from "no match" ([]), debounced suggestions in an effect whose cleanup clears the timer and aborts the request, derived loading status (answer for another query) instead of setState in the effect, combobox with list autocomplete (focus stays in the input, aria-activedescendant, onPointerDown preventDefault so blur does not win), blur as the single close point, submit mapped to fail / notFound / load actions, Retry completing the exhaustive switch, Playwright route mocks that answer by query and role-based locators for duplicated live-region text, real-API check from the sub-path
