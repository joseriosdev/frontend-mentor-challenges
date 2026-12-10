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
