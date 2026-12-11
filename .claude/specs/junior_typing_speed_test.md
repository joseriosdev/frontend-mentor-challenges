# junior_typing_speed_test

> Frontend Mentor challenge · Level: **Junior** · Tech: **React + TypeScript** · Category: **Build step**

## 1. Overview
A typing speed test. The user picks a difficulty (Easy / Medium / Hard) and a mode (Timed 60s countdown, or Passage with a count-up timer). A random passage from `data.json` is shown blurred behind a "Start Typing Test" button. Once started, every typed character is marked correct (green) or wrong (red, underlined) against the passage, with a cursor on the next character. WPM, accuracy and time update live. When the test ends, a results screen shows WPM, accuracy and correct/incorrect character counts, with one of three headlines: first test ("Baseline Established!"), new personal best ("High Score Smashed!" with confetti) or a normal finish ("Test Complete!"). The personal best is kept in `localStorage`.

## 2. User stories
**Test controls**
- [ ] Start a test by clicking the start button, or by clicking the passage and typing
- [ ] Select a difficulty (Easy, Medium, Hard) for passages of varying complexity
- [ ] Switch between "Timed (60s)" mode and "Passage" mode (timer counts up, no limit)
- [ ] Restart at any time to get a new random passage from the selected difficulty

**Typing experience**
- [ ] See real-time WPM, accuracy and time while typing
- [ ] See correct characters in green, errors in red with underline, and the cursor position
- [ ] Correct mistakes with backspace (the original errors still count against accuracy)

**Results & progress**
- [ ] View results with WPM, accuracy and characters (correct/incorrect) after a test
- [ ] See "Baseline Established!" on the first test, which sets the personal best
- [ ] See "High Score Smashed!" with confetti when beating the personal best
- [ ] Have the personal best persist across sessions via `localStorage`

**UI & responsiveness** (implied)
- [ ] View the optimal layout for their screen size (320px up to large screens)
- [ ] See hover and focus states for all interactive elements
- [ ] Operate everything with the keyboard

## 3. Tech stack & project setup
- **Tech:** React 18+ with TypeScript, built with **Vite** (`react-ts` template). Function components and hooks only. Plain CSS: one global stylesheet with custom properties, plus **CSS Modules** (`Component.module.css`) per component (decided). No UI library, no state library: `useReducer` is enough.
- **Why a build step here:** `docs/` is served as-is (Netlify runs no build), so the built files must be committed. Source and build output can't share a folder (the build would overwrite the dev `index.html`), so the build goes into `dist/`.
- **Source location:** `docs/junior/typing-speed-test/` (decided)
- **Deploy location (build output):** `docs/junior/typing-speed-test/dist/`, live at `/junior/typing-speed-test/dist/`
- **Source file structure:**
  ```
  docs/junior/typing-speed-test/
  ├── index.html
  ├── package.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
  ├── vite.config.ts            # base: './', default build.outDir 'dist'
  ├── dist/                     # build output (committed)
  ├── public/
  │   └── favicon-32x32.png
  └── src/
      ├── main.tsx
      ├── App.tsx               # screen switch: test vs results
      ├── data/passages.json    # copy of starter data.json
      ├── types.ts              # Difficulty, Mode, Status, PassageData, Stats
      ├── state/testReducer.ts  # pure reducer + actions (easy to unit-reason about)
      ├── hooks/
      │   ├── useTimer.ts       # countdown / count-up, 1s tick
      │   └── usePersonalBest.ts# read/write localStorage
      ├── lib/stats.ts          # calcWpm, calcAccuracy, formatTime (pure functions)
      ├── components/
      │   ├── Header.tsx
      │   ├── StatsBar.tsx
      │   ├── SettingsGroup.tsx # desktop pill buttons (radio group)
      │   ├── SettingsDropdown.tsx # mobile dropdown with radio list
      │   ├── Passage.tsx       # character spans + hidden input
      │   ├── StartOverlay.tsx
      │   ├── RestartButton.tsx
      │   ├── Results.tsx
      │   └── Confetti.tsx
      ├── assets/               # svgs from the starter
      └── styles/
          ├── fonts.css         # @font-face for local Sora
          └── global.css        # tokens, reset, base
  ```
- **Commands** (Node.js 20+ LTS assumed):

  | # | Command | Run from | What it does |
  | --- | --- | --- | --- |
  | 1 | `npm create vite@latest typing-speed-test -- --template react-ts` | `docs/junior/` | Scaffolds the React + TS project. Then delete its `.gitignore` (it ignores `dist`) and the demo files (`public/vite.svg`, `src/assets/react.svg`, demo CSS, counter). |
  | 2 | `npm install` | `docs/junior/typing-speed-test/` | Installs dependencies into `node_modules/` (git-ignored). Run it again after every clone. |
  | 3 | `npm install -D vitest @playwright/test oxlint @types/node` | `docs/junior/typing-speed-test/` | Dev-only tools: Vitest (unit tests, reads `vite.config.ts`), Playwright (browser tests), Oxlint (the linter; remove ESLint if the template added it), Node types for the config files. |
  | 4 | `npx playwright install chromium` | `docs/junior/typing-speed-test/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
  | 5 | `npm run dev` | `docs/junior/typing-speed-test/` | Vite dev server with hot reload. |
  | 6 | `npm run lint` / `npx tsc -b` | `docs/junior/typing-speed-test/` | Oxlint (config in `.oxlintrc.json`) / TypeScript type check. |
  | 7 | `npm test` / `npm run test:run` | `docs/junior/typing-speed-test/` | Vitest unit tests (`src/**/*.test.ts`): watch mode / single run. |
  | 8 | `npm run test:e2e` | `docs/junior/typing-speed-test/` | Playwright: builds, serves `dist/` on port 4274 and runs `tests/e2e/` in Chromium. |
  | 9 | `npm run build` | `docs/junior/typing-speed-test/` | `tsc -b && vite build`: production bundle into `dist/`. Commit it. |
  | 10 | `npm run preview` | `docs/junior/typing-speed-test/` | Serves `dist/` locally to check the build. |
  | 11 | `npx serve docs` | repo root | Serves the showcase; open `/junior/typing-speed-test/dist/`. |
  | 12 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path (`!` = committed). |

  `base: './'` is required so asset URLs are relative and work under `/junior/typing-speed-test/dist/` on Netlify.
- **.gitignore** (already added to the root `.gitignore`):
  ```
  !docs/junior/typing-speed-test/package.json
  !docs/junior/typing-speed-test/package-lock.json
  !docs/junior/typing-speed-test/tsconfig*.json
  !docs/junior/typing-speed-test/.oxlintrc.json
  !docs/junior/typing-speed-test/src/data/passages.json
  ```
  `node_modules/` is ignored at any depth.
  If `data.json` is imported in TS (`resolveJsonModule`), it is bundled into the JS output, so no JSON file needs to ship in `dist/`.

## 4. Design tokens (from style-guide.md)
### Colors
| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--neutral-900` | hsl(0, 0%, 7%) | page background |
| `--neutral-800` | hsl(0, 0%, 15%) | Restart button bg, cursor block, dropdown menu bg, dividers |
| `--neutral-500` | hsl(240, 3%, 46%) | pill borders, dividers, card borders |
| `--neutral-400` | hsl(240, 1%, 59%) | labels ("WPM:", "Difficulty:"), untyped passage text, subtitles |
| `--neutral-0` | hsl(0, 0%, 100%) | headings, stat values, "Go Again" button bg |
| `--blue-600` | hsl(214, 100%, 55%) | Start button bg, selected radio dot |
| `--blue-400` | hsl(210, 100%, 65%) | selected pill border+text, hover border, Start button hover bg, focus ring |
| `--red-500` | hsl(354, 63%, 57%) | wrong characters + underline, accuracy < 100%, incorrect count, star 1 |
| `--green-500` | hsl(140, 63%, 57%) | correct characters, 100% accuracy on results, correct count, completed icon |
| `--yellow-400` | hsl(49, 85%, 70%) | running timer value, trophy, star 2, new-PB icon |

### Typography
| Token | Value |
| --- | --- |
| Font family | **Sora**, self-hosted from starter `assets/fonts/Sora` (variable font `Sora-VariableFont_wght.ttf`), fallback `sans-serif`. Alternative: Google Fonts `https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&display=swap` |
| Weights | 400 (labels, body, passage), 600 (pills, buttons, header title), 700 (stat values, results heading) |
| Base size | 16px (labels) |

Estimated type scale:
| Element | Mobile | Desktop |
| --- | --- | --- |
| Header title "Typing Speed Test" | hidden | 1.5rem / 700 |
| Header subtitle | hidden | 0.75rem / 400, neutral-400 |
| Personal best | 1rem ("Best: 92 WPM") | 1.125rem ("Personal best: 92 WPM") |
| Stat label (WPM:, Accuracy:, Time:) | 1rem / 400 | 1.25rem / 400 |
| Stat value | 1.5rem / 700 | 1.5rem / 700 |
| Settings label / pill text | 1rem | 1rem |
| Passage text | 2rem / 400, line-height ~1.35 | 2.5rem / 400, line-height ~1.35 |
| Start button | 1.25rem / 600 | 1.25rem / 600 |
| "Or click the text…" | 1.25rem / 600 | 1.25rem / 600 |
| Results heading | 1.5rem / 700 | 2.5rem / 700 |
| Results message | 1rem / 400 | 1.25rem / 400 |
| Result card label / value | 1.25rem / 400 · 1.5rem / 700 | same |

### Spacing & radius
- Spacing scale: `0.25rem, 0.5rem, 0.75rem, 1rem, 1.5rem, 2rem, 2.5rem, 4rem`.
- Page padding: 1rem (mobile), centered max-width ~76rem / 1216px container on desktop (112px side margins at 1440).
- Radii: pills `0.5rem`; Start / Restart / Go Again buttons `0.75rem`; result cards `0.5rem`; dropdown triggers `0.5rem`; dropdown menu `0.5rem`.
- Borders: 1px `--neutral-500` for pills, dropdown triggers and result cards; 1px `--neutral-800` horizontal dividers above/below the passage.
- Cursor: block behind the current char, `--neutral-800` bg, ~0.25rem radius.
- Completed icon: green circle with two concentric translucent green rings (provided as one SVG).
- No shadows visible.

## 5. Layout & responsive behavior (media queries)
Mobile first.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Single column. Header: small logo left, "Best: N WPM" right. Stats: 3 equal columns, label above value, centered, vertical dividers. Settings: two full-width-half **dropdowns** side by side. Passage 2rem. Result cards stacked full width. |
| Tablet | `@media (min-width: 48rem)` (768px) | Stats switch to inline "Label: Value" rows. Passage grows to 2.5rem. Result cards go to a 3-column row. Settings stay as dropdowns, aligned right of the stats if they fit; otherwise on their own row. |
| Desktop | `@media (min-width: 64rem)` (1024px) | Header shows large logo + title + subtitle; "Personal best: N WPM". Toolbar is one row: stats left, "Difficulty:" pill group + divider + "Mode:" pill group right. Dropdowns hidden, pills shown. Container max-width ~76rem centered, side padding 2rem. Results heading 2.5rem, decorative stars at far left/right. |

Details per breakpoint:
- **Logo swap:** `logo-small.svg` on mobile/tablet; `logo-large.svg` (or icon + text title/subtitle) at desktop. Use `<picture>` with `media` or two `<img>` toggled by CSS.
- **Personal best label:** "Best:" on mobile, "Personal best:" from desktop. Render both spans and hide one, or one visually-hidden word ("Personal") shown at desktop.
- **Settings controls:** the same state drives both `SettingsDropdown` (mobile/tablet) and `SettingsGroup` pills (desktop). Only one is shown per breakpoint (`display: none` on the other), so only one is in the accessibility tree.
- **Passage height (mobile):** the started design clips the passage to about 9 lines with a divider below and the Restart button after it. Keep the cursor line visible by scrolling the passage container as the user types (see section 7).
- **Results decorations:** star 1 at top-left of the heading area, star 2 bottom-right. On mobile they are small (~24px) and near the edges; on desktop ~32px and ~64px, positioned absolutely, `aria-hidden`.
- **Confetti:** full-width strip at the bottom of the viewport on both sizes.
- No horizontal scroll down to 320px; pill labels must not wrap.

## 6. Components
### Header
- **Purpose:** branding and personal best.
- **Structure:** `<header>` with logo `<img alt="Typing Speed Test">` (or `<h1>` with logo icon + title + `<p>` subtitle at desktop) and a `<p>` for personal best.
- **Content:** "Typing Speed Test" / "Type as fast as you can in 60 seconds"; trophy `icon-personal-best.svg` + "Personal best: **92 WPM**" (label neutral-400, value neutral-0). Mobile: "Best: 92 WPM". If no PB yet, show "0 WPM" (assumption).
- **States:** static.

### Stats bar
- **Purpose:** live WPM, accuracy, time.
- **Structure:** `<dl>` with three `<div>` groups (`<dt>` label, `<dd>` value), separated by 1px vertical dividers.
- **Content:** "WPM:" `0`, "Accuracy:" `100%`, "Time:" `0:60` (timed) or `0:00` (passage).
- **States:**
  - Not started: all values neutral-0.
  - Running: accuracy turns red-500 when < 100%; time value turns yellow-400.
  - Values use `font-variant-numeric: tabular-nums` so they don't jitter.
- **Responsive:** mobile, label above value, centered; tablet+, inline.

### Settings: pill groups (desktop)
- **Purpose:** choose difficulty and mode.
- **Structure:** two `<fieldset>`s with `<legend>` ("Difficulty:", "Mode:"), each a radio group: visually-hidden `<input type="radio">` + `<label>` styled as a pill. A vertical divider between groups.
- **Content:** Easy / Medium / Hard · Timed (60s) / Passage.
- **States:**
  - Default: 1px neutral-500 border, neutral-0 text, transparent bg.
  - Selected (`:checked`): blue-400 border and text.
  - Hover: blue-400 border + text (same as selected).
  - Focus-visible: double ring, 2px neutral-0 inner gap + blue-400 outer outline (see focus-states.jpg).
- **Behavior:** changing either value loads a new random passage and resets to "not started". Disabled while a test is running? Not shown in designs; recommended: allow changes, which reset the test (assumption).

### Settings: dropdowns (mobile/tablet)
- **Purpose:** same as pills, compact.
- **Structure:** a `<button aria-haspopup="listbox" aria-expanded>` trigger showing current value + `icon-down-arrow.svg`; a popup containing a radio group (`role="radiogroup"` with real radio inputs, or `role="listbox"` with `aria-selected` options).
- **Content:** trigger "Hard ⌄" / "Timed (60s) ⌄". Options listed with a radio circle: Easy, Medium, Hard / Timed (60s), Passage. Selected option has a filled blue-600 dot with white ring.
- **States:** trigger default border neutral-500; hover/focus border blue-400; menu bg neutral-800, rows separated by 1px neutral-500 lines; option hover: slightly lighter bg.
- **Behavior:** opens on click/Enter/Space; arrow keys move between options; Escape and outside click close it and return focus to the trigger; choosing closes it. Only one dropdown open at a time. The menu overlaps the passage (absolute, `z-index`).

### Passage
- **Purpose:** text to type, with per-character feedback.
- **Structure:** a focusable container (`<div>`) wrapping one `<span>` per character, grouped by word (`<span class="word">` with `white-space: nowrap`) so words don't break mid-word. A visually hidden `<input>`/`<textarea>` (autocomplete/autocorrect/autocapitalize/spellcheck off) captures keystrokes; it also opens the mobile keyboard.
- **Content:** random passage text from `data.json` for the chosen difficulty.
- **States per character:**
  - Untyped: neutral-400.
  - Correct: green-500.
  - Incorrect: red-500 with red underline (`text-decoration: underline; text-underline-offset: ~0.2em`). If a space was mistyped, show the underline on the space.
  - Current (cursor): neutral-800 block background behind the char, text neutral-400; subtle blink allowed (off under `prefers-reduced-motion`).
- **Not started:** text blurred (`filter: blur(~0.5rem)`), with the Start overlay on top.
- **Responsive:** 2rem mobile / 2.5rem tablet+.

### Start overlay
- **Purpose:** invite the user to start.
- **Structure:** centered over the passage: `<button>` "Start Typing Test" + `<p>` "Or click the text and start typing".
- **States:** default blue-600 bg, white text; hover blue-400 bg; focus-visible double ring (white gap + blue-400 outline); active slightly darker.
- **Behavior:** click starts the test and focuses the hidden input. Clicking anywhere on the blurred passage does the same.

### Restart button
- **Purpose:** restart with a new random passage.
- **Structure:** `<button>` "Restart Test" + `icon-restart.svg` (`aria-hidden`), centered below a divider under the passage.
- **States:** bg neutral-800, white text; hover lighter bg (~neutral-500 at low opacity); focus-visible ring.
- **Visibility:** shown while running (designs). Not shown in the not-started state.

### Results
- **Purpose:** show final stats and the outcome.
- **Structure:** `<section aria-labelledby>` replacing the test area (header stays): icon, `<h2>` heading, `<p>` message, a list of three stat cards, a primary button.
- **Content per outcome:**
  | Outcome | Icon | Heading | Message | Button |
  | --- | --- | --- | --- | --- |
  | First test | `icon-completed.svg` | Baseline Established! | You've set the bar. Now the real challenge begins—time to beat it. | Beat This Score |
  | New PB | `icon-new-pb.svg` (+ confetti) | High Score Smashed! | You're getting faster. That was incredible typing. | Beat This Score (desktop) / Go Again (mobile design, see open questions) |
  | Normal | `icon-completed.svg` | Test Complete! | Solid run. Keep pushing to beat your high score. | Go Again |
- **Stat cards:** "WPM:" value neutral-0; "Accuracy:" value green-500 if 100%, else red-500; "Characters" value `<green>120</green><neutral-500>/</neutral-500><red>5</red>` (correct/incorrect).
- **Button states:** bg neutral-0, text neutral-900, icon restart; hover bg ~neutral-400-ish tint; focus-visible ring.
- **Decorations:** `pattern-star-1.svg` and `pattern-star-2.svg` on Baseline and Normal outcomes (not on New PB in designs); `aria-hidden`, `alt=""`.
- **Responsive:** cards stacked full width on mobile, 3 × ~10rem row on tablet+.
- **Focus:** move focus to the `<h2>` (with `tabIndex={-1}`) when results appear.

### Confetti
- **Purpose:** celebrate a new PB.
- **Structure:** `<img src={patternConfetti} alt="" aria-hidden>` fixed to the bottom of the viewport, full width, `pointer-events: none`.
- **Motion:** optional fall/fade-in animation; none under `prefers-reduced-motion`.

### Footer attribution
Keep the starter's attribution footer ("Challenge by Frontend Mentor. Coded by …"), small and centered, neutral-400.

## 7. Behavior & logic
### State model
```ts
type Difficulty = 'easy' | 'medium' | 'hard';
type Mode = 'timed' | 'passage';
type Status = 'idle' | 'running' | 'finished';
```
Reducer state: `difficulty`, `mode`, `passage` (`{ id, text }`), `status`, `typed` (string the user currently has), `totalKeystrokes`, `errorKeystrokes`, `startedAt`, `elapsedMs`.
Actions: `SET_DIFFICULTY`, `SET_MODE`, `START`, `TYPE_CHARS`, `BACKSPACE`, `TICK`, `FINISH`, `RESTART`.

Keep the reducer pure; derive WPM, accuracy and character counts from state with pure helpers in `lib/stats.ts`.

### Passages
- `import passages from './data/passages.json'` (enable `resolveJsonModule`). Check it at runtime with `parsePassages` (returns `Record<Difficulty, PassageData[]>`).
- Random pick per difficulty; on restart avoid repeating the current passage id when possible.
- Default on first load: difficulty `hard`, mode `timed` (matches designs; assumption, could persist last choice too).

### Starting
- Status `idle`. Start via the Start button, a click on the passage, or the first printable key while the passage area is focused. Focus the hidden input.
- Timer starts on `START` (button) or on the first keystroke, whichever comes first.

### Typing
- Handle input through the hidden input's `onChange` / `onBeforeInput` (works on mobile keyboards) and `onKeyDown` for Backspace. Ignore modifier combos, Tab, Enter, arrows.
- Each input event dispatches one `TYPE_CHARS` (usually one char, several after a mobile burst). Each char: compare with `passage.text[typed.length]`. Increment `totalKeystrokes`; if wrong, increment `errorKeystrokes`. Append to `typed`.
- Backspace: remove last char from `typed`. Do **not** decrement `errorKeystrokes` (errors still count). Don't allow going below 0. Ctrl+Backspace (delete word) is optional.
- Character state for index `i`: `i < typed.length` → correct if `typed[i] === text[i]` else incorrect; `i === typed.length` → cursor; else untyped.
- Typing beyond passage length is ignored.

### Timer
- Timed: shows remaining seconds (`60 - elapsed`) as `0:SS`, so it starts at `0:60` as in the design (see open question 2). Ends at 0.
- Passage: counts up from `0:00`, no limit.
- Use `setInterval` (250ms or 1s) storing a `Date.now()` start reference, not a counter, so drift doesn't add up. Clear on finish/restart/unmount.

### Ending
- Timed: when time hits 0 **or** the passage is fully typed.
- Passage: when `typed.length === text.length`.
- On finish: freeze stats, compute outcome, update PB, show Results.

### Formulas
- **WPM** = `(correctChars / 5) / minutesElapsed`, rounded. `correctChars` = chars in `typed` that match the passage. Guard division by zero (show 0 for the first second).
- **Accuracy** = `round((totalKeystrokes - errorKeystrokes) / totalKeystrokes * 100)`; 100% when no keystrokes.
- **Characters** = `correct / incorrect`, where incorrect = `errorKeystrokes` (all errors made, including corrected ones; matches "errors still count"). Note: alternative is counting only currently-wrong chars; pick one and document it in the README.

### Results outcome & personal best
- `localStorage` key: `typing-speed-test:pb` storing `{ wpm: number }` (or a number).
- No stored PB → outcome **first** ("Baseline Established!"), save WPM.
- WPM > stored PB → outcome **newPb** ("High Score Smashed!" + confetti), save WPM.
- Else → **normal** ("Test Complete!").
- Header PB updates right away.
- Wrap `localStorage` access in try/catch (private mode / disabled storage) and validate the parsed value.

### Restart / Go again
- Restart (during test) and Go Again / Beat This Score (on results): new random passage with the current settings, status `idle`, all counters reset, timer reset. Return focus to the Start button.

### Live stats updates
Recalculate WPM on each tick (not only on keystrokes) so it reflects idle time.

## 8. Assets
| File | Used in | Notes |
| --- | --- | --- |
| `assets/images/logo-small.svg` | Header (mobile/tablet) | keyboard icon |
| `assets/images/logo-large.svg` | Header (desktop) | icon + "Typing Speed Test" + subtitle |
| `assets/images/icon-personal-best.svg` | Header PB | trophy, decorative |
| `assets/images/icon-down-arrow.svg` | Dropdown triggers | decorative |
| `assets/images/icon-restart.svg` | Restart / Go Again / Beat This Score | decorative |
| `assets/images/icon-completed.svg` | Results (first test, normal) | green check with rings |
| `assets/images/icon-new-pb.svg` | Results (new PB) | yellow party popper |
| `assets/images/pattern-star-1.svg` | Results decoration | red asterisk |
| `assets/images/pattern-star-2.svg` | Results decoration | yellow sparkle |
| `assets/images/pattern-confetti.svg` | New PB confetti | bottom of viewport |
| `assets/images/favicon-32x32.png` | `<link rel="icon">` | put in `public/` |
| `assets/fonts/Sora/Sora-VariableFont_wght.ttf` | `@font-face` | or the 3 static files; convert to woff2 if desired |
| `data.json` | `src/data/passages.json` | 10 passages per difficulty |

## 9. Accessibility
- Landmarks: `<header>`, `<main>`, `<footer>`. One `<h1>` (visually hidden on mobile if the title text is only in the logo image), results heading `<h2>`.
- Stats in a `<dl>`. Add one polite live region that announces only at key moments (test started, test finished with summary), **not** on every tick or keystroke.
- Settings: native radios inside `<fieldset>`/`<legend>` for pills; the dropdown follows the listbox or menu-radio pattern with `aria-expanded`, `aria-controls`, arrow-key support and Escape to close.
- Passage: container has `aria-label="Typing passage"` and the hidden input has a label ("Type the passage here"). Mark the full passage text for screen readers once (`aria-describedby` on the input) rather than reading every span; character spans can be `aria-hidden`. Errors must not rely on color alone: red text **plus** underline (as designed).
- Focus: visible focus ring on every control (white 2px gap + blue-400 outline, per focus-states.jpg) via `:focus-visible`. Move focus to the input on start and to the results heading on finish.
- Contrast: neutral-400 on neutral-900 is about 6:1, ok. Check blue-600 button text (white on hsl(214,100%,55%) is about 3.6:1, acceptable for the 20px semibold button text as large text; verify).
- `prefers-reduced-motion`: no cursor blink, no confetti animation.
- Decorative images `alt=""`.

## 10. Showcase entry
Entry to add to `docs/assets/rawProjectsData.json` under level `junior`:
```json
{
  "url": "./junior/typing-speed-test/dist/",
  "img": "<preview image URL from the Frontend Mentor challenge page>",
  "name": "Typing Speed Test",
  "title": "REACT - TS",
  "subtitle": ""
}
```
And a matching row in the root `README.md` Junior table:
```
| Typing Speed Test | React · TypeScript | [Code](docs/junior/typing-speed-test/) · [Live](https://josechallenges.netlify.app/junior/typing-speed-test/dist/) |
```

## 11. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px
- [ ] Layout adapts at 48rem and 64rem without horizontal scroll (down to 320px)
- [ ] All interactive states implemented (hover, focus-visible, selected, dropdown open)
- [ ] All user stories in section 2 work in both modes and all difficulties
- [ ] Backspace corrections keep counting original errors in accuracy
- [ ] The three result outcomes appear in the right cases; PB persists after reload
- [ ] Accessible: keyboard operable (including dropdowns), visible focus, valid semantic HTML
- [ ] `tsc` passes with `strict: true`, no `any`
- [ ] Build output in `docs/junior/typing-speed-test/dist/` works when served from `docs/` (relative asset paths)
- [ ] `.gitignore` un-ignores the needed JSON files; `node_modules` not committed; `dist/` committed
- [ ] Showcase JSON and README updated

## 12. Open questions / assumptions
1. **Where the React source lives.** Decided: `docs/junior/typing-speed-test/`, building into its `dist/`.
2. **Timer format in Timed mode:** the design shows `0:60` at start and `0:46` while running. Assumed it shows remaining seconds as `0:SS` with `0:60` at the start (match the design), rather than `1:00`.
3. **Tablet layout:** not provided (it's in the Pro Figma file). Section 5's 48rem behavior is a best guess.
4. **Mobile New PB button text:** mobile design says "Go Again", desktop says "Beat This Score". Assumed "Beat This Score" for both first-test and new-PB outcomes, "Go Again" for normal.
5. **"Characters" incorrect count:** assumed total errors made (including corrected ones). Could also be the errors left in the final text.
6. **Changing settings during a test:** assumed it resets the test with a new passage.
7. **Restart in idle state:** not shown in the designs; assumed hidden until the test starts.
8. **Header subtitle** says "in 60 seconds" even in Passage mode; kept as static text.
9. **Personal best is global**, not per difficulty/mode (the brief mentions one value). Could be extended later.
10. **Preview image URL** for the showcase card must be copied from the Frontend Mentor challenge page.
