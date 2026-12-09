# Current Feature: Typing Speed Test

## Status

Not Started

## Project

- **Source folder:** `docs/junior/typing-speed-test/` (decided)
- **Deploy folder:** `docs/junior/typing-speed-test/dist/` (Vite build output, committed). Live URL: `/junior/typing-speed-test/dist/`
- **Starter:** `C:\Users\Jose.Rios\Documents\OWN\mentor_io_challenges\JR_typing-speed-test-main\typing-speed-test-main\` (`assets/`, `data.json`, `design/`, `style-guide.md`)
- **Tech:** React 18+ · TypeScript · Vite (`react-ts` template) · CSS Modules + one global stylesheet
- **Category:** Build step
- **Spec:** `.claude/specs/junior_typing_speed_test.md`

## Goals

**Setup**
- [ ] Vite `react-ts` project scaffolded in `docs/junior/typing-speed-test/` with the spec's `src/` structure
- [ ] `vite.config.ts` has `base: './'` and the default `build.outDir: 'dist'` (`emptyOutDir` is safe: it only wipes `dist/`)
- [ ] `tsconfig` has `strict: true` and `resolveJsonModule`; starter `data.json` copied to `src/data/passages.json`; starter images to `src/assets/`, favicon to `public/`, Sora to `src/assets/fonts/`
- [ ] `.gitignore` un-ignores `package.json`, `package-lock.json`, `tsconfig*.json`, `src/data/passages.json` under `docs/junior/typing-speed-test/`, and ignores its `node_modules/`; `dist/` stays committed
- [ ] Styles: `styles/global.css` (tokens, reset, base, `@font-face`) + one `*.module.css` per component, camelCase class names

**Test controls**
- [ ] Clicking "Start Typing Test", or clicking the blurred passage and typing, starts the test
- [ ] Choosing Easy / Medium / Hard loads a random passage of that difficulty and resets to idle
- [ ] Choosing Timed (60s) counts down from `0:60`; choosing Passage counts up from `0:00` with no limit
- [ ] "Restart Test" (visible only while running) loads a new random passage (not the same id when possible) and resets everything

**Typing experience**
- [ ] WPM, accuracy and time update live (WPM recalculated on every tick, not only on keystrokes)
- [ ] Correct chars are green, wrong chars red + underlined (including mistyped spaces), the next char has the cursor block
- [ ] Backspace removes the last char but errors still count in accuracy
- [ ] Typing past the end of the passage is ignored; modifier combos, Tab, Enter and arrows are ignored
- [ ] Accuracy value turns red below 100%; time value turns yellow while running; numbers use tabular figures

**Results & progress**
- [ ] Timed test ends at 0 or when the passage is fully typed; Passage test ends when fully typed
- [ ] Results show WPM, accuracy (green at 100%, red otherwise) and characters `correct/incorrect`
- [ ] First test shows "Baseline Established!" and saves the PB
- [ ] Beating the PB shows "High Score Smashed!" with confetti and saves the new PB
- [ ] Otherwise shows "Test Complete!" with "Go Again"
- [ ] PB persists after reload (`localStorage` key `typing-speed-test:pb`, wrapped in try/catch and validated); header PB updates immediately

**UI, responsiveness & accessibility**
- [ ] Matches the 375px mobile and 1440px desktop designs; adapts at 48rem and 64rem; no horizontal scroll down to 320px; pill labels never wrap
- [ ] Mobile/tablet use dropdowns (Enter/Space open, arrows move, Escape/outside click close and return focus); desktop uses radio pill groups in `<fieldset>`s
- [ ] Every control has hover and a `:focus-visible` double ring (white gap + blue-400)
- [ ] Focus moves to the hidden input on start and to the results `<h2>` on finish; back to Start on restart
- [ ] One polite live region announces only test start and finish
- [ ] `prefers-reduced-motion` disables cursor blink and confetti animation
- [ ] `tsc` passes with `strict: true` and no `any`

**Deploy**
- [ ] Showcase card added to `docs/assets/rawProjectsData.json` (junior) with `url: "./junior/typing-speed-test/dist/"`, and README row with Code → `docs/junior/typing-speed-test/`, Live → `.../junior/typing-speed-test/dist/`
- [ ] `.claude/CLAUDE.md` notes that build-step projects keep source in `docs/<level>/<project>/` and build into its `dist/`
- [ ] Production build works when served from `docs/` at `/junior/typing-speed-test/dist/` (relative asset paths)

## Commands

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest typing-speed-test -- --template react-ts` | `docs/junior/` | Scaffolds the React + TypeScript Vite project (one-time) |
| `npm install` | `docs/junior/typing-speed-test/` | Installs dependencies into the local `node_modules/` (not committed) |
| `npm run dev` | `docs/junior/typing-speed-test/` | Starts the Vite dev server with hot reload for development |
| `npm run build` | `docs/junior/typing-speed-test/` | Runs `tsc -b` (type check) then `vite build`, writing the production bundle to `dist/` |
| `npx serve docs` | repo root | Serves `docs/` to check the built app loads at `/junior/typing-speed-test/dist/` |

## Notes

**Tech choices**
- Function components + hooks only. State with `useReducer` (pure reducer in `state/testReducer.ts`); no UI or state library.
- CSS Modules (decided): `Component.module.css` next to each component, imported as `styles` (`className={styles.pill}`). Tokens stay global as custom properties in `global.css`. Breakpoints written as plain `@media (min-width: 48rem)` / `64rem` inside each module.
- Layout (decided): source at `docs/junior/typing-speed-test/`, build in its `dist/`. Opening `/junior/typing-speed-test/` directly shows the dev `index.html` (blank page); the live link is `dist/`. Netlify publishes `node_modules/` only if committed, so the ignore rule matters.
- Pure helpers in `lib/stats.ts`: `calcWpm`, `calcAccuracy`, `formatTime`.
- Timer: `setInterval` with a `Date.now()` start reference (no drift); cleared on finish/restart/unmount.
- Passages imported as JSON (bundled into JS, so no JSON ships in `docs/`). Typed `Record<Difficulty, Passage[]>`.
- Defaults on first load: difficulty `hard`, mode `timed`.

**Formulas**
- WPM = `round((correctChars / 5) / minutesElapsed)`, 0 while elapsed is ~0.
- Accuracy = `round((total - errors) / total * 100)`, 100 with no keystrokes.
- Characters incorrect = all `errorKeystrokes` (including corrected ones). Document the choice in the README.

**Breakpoints (mobile first)**
- Base (375 design): stacked stats (label above value), dropdowns, passage 2rem, result cards stacked.
- `min-width: 48rem`: inline stats, passage 2.5rem, result cards in a 3-column row.
- `min-width: 64rem`: large logo + title/subtitle, "Personal best:" label, pills instead of dropdowns, one-row toolbar, container ~76rem, results heading 2.5rem.

**Gotchas**
- Repo `.gitignore` ignores all `*.json`: un-ignore rules are required.
- `base: './'` is required for the Netlify sub-path.
- `emptyOutDir` wipes `dist/` on each build: never hand-edit files there.

**Open questions / assumptions (from spec §12)**
1. ~~Source location~~ **Resolved:** source in `docs/junior/typing-speed-test/`, build in `dist/`.
2. Timed format shows `0:60` → `0:00` (remaining seconds), not `1:00`.
3. Tablet layout is a best guess (no design).
4. Mobile New PB button: "Beat This Score" for first + new PB, "Go Again" for normal.
5. Incorrect count = total errors made, not only remaining ones.
6. Changing settings mid-test resets with a new passage.
7. Restart hidden while idle.
8. Header subtitle stays "in 60 seconds" in Passage mode.
9. Personal best is global, not per difficulty/mode.
10. Showcase preview image URL must be copied from the Frontend Mentor page.

## History

<!-- Completed features, append only -->
