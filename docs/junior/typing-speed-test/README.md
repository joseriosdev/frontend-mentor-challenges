# Frontend Mentor - Typing Speed Test solution

This is a solution to the [Typing Speed Test challenge on Frontend Mentor](https://www.frontendmentor.io/challenges) (Junior level), built with React and TypeScript.

- **Live site:** https://front-challenges-jdr.netlify.app/junior/typing-speed-test/dist/
- **Source:** this folder (`docs/junior/typing-speed-test/`)

![Preview](https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_475/Challenges/urgzptajdim2zmd4eume.jpg)

## What it does

- Pick a difficulty (Easy, Medium, Hard) and a mode:
  - **Timed (60s):** the clock counts down from `0:60`.
  - **Passage:** the clock counts up from `0:00`, with no limit.
- Start with the "Start Typing Test" button, or click the blurred passage and start typing.
- Every typed character turns green (correct) or red and underlined (wrong). A cursor block marks the next character.
- WPM, accuracy and time update live while you type.
- Backspace fixes mistakes, but the original errors still count against accuracy.
- The results screen shows WPM, accuracy and the correct/incorrect character counts, with one of three headlines:
  - **Baseline Established!** on your first scored test
  - **High Score Smashed!** with confetti when you beat your personal best
  - **Test Complete!** otherwise
- Your personal best is saved in `localStorage` and survives a reload.
- Responsive from 320px up, keyboard operable (including the settings dropdowns), with visible focus states and support for `prefers-reduced-motion`.

## Built with

- [React 19](https://react.dev/) with function components and hooks; `useReducer` for state, no state library
- TypeScript with `strict: true`
- [Vite](https://vite.dev/) for the dev server and the build
- CSS Modules (one per component), plus one global stylesheet for the design tokens (custom properties), the reset and utilities. Written mobile first, with breakpoints at `48rem` and `64rem`.
- [Vitest](https://vitest.dev/) for unit tests
- [oxlint](https://oxc.rs/) for linting
- Self-hosted Sora variable font

## Running it

Every command runs from this folder (`docs/junior/typing-speed-test/`), where `package.json` lives. Node.js 20+.

| Command | What it does |
| --- | --- |
| `npm install` | Installs the dependencies (once, or after `package.json` changes) |
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests in watch mode (re-run on save) |
| `npm run test:run` | Unit tests once, then exit |
| `npx tsc -b` | Type check |
| `npm run lint` | Lint the source |
| `npm run build` | Type check, then production build into `dist/` |
| `npm run preview` | Serves the built `dist/` locally |

### Why `dist/` is committed

The site is hosted on Netlify straight from the repo's `docs/` folder, and Netlify runs no build. So the production build in `dist/` is committed, and the live link points to `.../typing-speed-test/dist/`. Two things make that work:

- `vite.config.ts` sets `base: './'`, so asset URLs are relative and still resolve under that sub-path.
- After changing the source, run `npm run build` again so `dist/` stays up to date.

To check it the way Netlify serves it, run `npx serve docs` from the repo root and open `http://localhost:3000/junior/typing-speed-test/dist/`.

## How the stats are calculated

| Stat | Formula | Notes |
| --- | --- | --- |
| **WPM** | `round((correctChars / 5) / minutesElapsed)` | A "word" is 5 characters, the usual typing-test standard. `correctChars` is the number of typed characters that match the passage at the same position. Shows 0 during the first second, so one lucky keystroke can't read as 200+ WPM. |
| **Accuracy** | `round((keystrokes - errorKeystrokes) / keystrokes * 100)` | 100% before the first keystroke. Backspace is not a keystroke. |
| **Characters** | `correct / incorrect` | **Incorrect counts every wrong keystroke you made, including the ones you later fixed with Backspace.** See below. |

**Why "incorrect" includes corrected errors.** The brief says errors still count after you correct them, and accuracy already works that way. Using the same number for the incorrect count keeps the results card consistent with the accuracy figure. The other option, counting only the errors left in the final text, would reward fixing mistakes, but the card would then disagree with the accuracy figure.

**Tests with no keystrokes don't count.** If you press Start and let the timer run out without typing, the results show "Test Complete!" and nothing is saved. Otherwise a 0 WPM run would become your baseline, and every later run would "smash" it.

## Project structure

```
src/
├── App.tsx               # screen switch (test vs results), event handlers, derived stats
├── types.ts              # Difficulty, Mode, Status, Passage, Stats, Outcome
├── state/testReducer.ts  # pure reducer: every state change of a test
├── lib/stats.ts          # pure helpers: countCorrectChars, calcWpm, calcAccuracy, formatTime
├── lib/passages.ts       # random passage per difficulty (avoids repeating the current one)
├── lib/settings.ts       # difficulty/mode options and defaults
├── hooks/useTimer.ts     # setInterval tick while running
├── hooks/usePersonalBest.ts  # personal best in localStorage
├── components/           # Header, StatsBar, SettingsGroup (pills), SettingsDropdown,
│                         # Passage, StartOverlay, RestartButton, Results, Confetti
├── data/passages.json    # 10 passages per difficulty (bundled into the JS)
└── styles/               # fonts.css, global.css (tokens, reset, utilities)
```

## Design decisions

- **The reducer is pure.** It never calls `Date.now()` or `Math.random()` itself. Timestamps (`now`) and the next passage come in through the action. That keeps every state change easy to predict and easy to test, without fake timers.
- **The timer doesn't drift.** `useTimer` only ticks, every 250 ms. The reducer works out `elapsedMs = now - startedAt` from the real clock on each tick, so a late or throttled interval (for example in a background tab) never adds up to an error. The hook keeps the latest callback in a ref, so the interval isn't recreated on every render.
- **Stats are derived, not stored.** WPM, accuracy and the character counts are calculated from the reducer state on every render, so they can never be out of sync with it.
- **One state, two controls.** Pill radio groups on desktop and listbox dropdowns on mobile/tablet read and write the same state. CSS shows exactly one of them per breakpoint.
- **A hidden input captures typing.** A visually hidden `<input>` takes the keystrokes (it also opens the mobile keyboard), and the passage is drawn as one `<span>` per character. Screen readers get the passage text once, through `aria-describedby`, instead of hundreds of spans.

## Assumptions (where the design was open)

- Timed mode shows the remaining time as `0:SS`, so it starts at `0:60` as in the design, not `1:00`.
- Changing the difficulty or mode during a test resets it with a new passage.
- The Restart button is hidden until a test starts.
- The personal best is global, not per difficulty or mode.
- The tablet layout is a best guess (only mobile and desktop designs were provided).
- "Beat This Score" is used for the first-test and new-PB outcomes, "Go Again" for a normal finish.

## Tests

`src/lib/stats.test.ts` and `src/state/testReducer.test.ts` cover the formulas and every reducer action. That includes the edge cases: Backspace never lowering the error count, typing past the end, the 60 s cutoff, and the reducer never mutating its input. Run them with `npm test`.
