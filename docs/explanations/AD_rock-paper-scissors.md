## Summary

Rock, Paper, Scissors against the computer ("the house"), built with React 19, TypeScript, Vite and Tailwind CSS v4. A **Bonus** switch changes to the 5-choice game (Lizard, Spock), and each game keeps its own score for the session. A round has four visible steps: you pick, the house's slot sits empty, the house's chip appears, and the result shows with a glow around the winner.

The main things to take away:

- a **reducer used as a finite state machine** (`pick → waiting → revealed → result`), where an action in the wrong phase does nothing
- **data-driven rules**: one `BEATS` table instead of a chain of `if`s, so the bonus game is "more rows", not more code
- a **pure core and a thin shell**: randomness lives in the click handler and timers in an effect, so the reducer stays testable in Node
- a **native `<dialog>`** driven from React state
- **CSS-heavy visuals in Tailwind v4**: one `--chip` custom property sizes everything, plus layered shadows, a glow drawn behind the text, and chips placed on an SVG's corners

### Stack

- React 19 + TypeScript, built with Vite
- Tailwind CSS v4, Barlow Semi Condensed from Google Fonts
- **Tests:** Vitest (unit) and Playwright (browser, Chromium)
- **Linting:** Oxlint

### Flow Diagram

```mermaid
flowchart TD
  load["App: useReducer(gameReducer)"] --> pick["Phase: pick (board)"]
  pick -->|"Bonus switch: setMode"| mode["Original or bonus rules, each with its own score"]
  mode --> pick
  pick -->|"click a chip"| handler["handlePick: pickHouseChoice(mode, Math.random)"]
  handler -->|"dispatch pick"| waiting["Phase: waiting (empty house slot)"]
  waiting -->|"800 ms: reveal"| revealed["Phase: revealed (house chip appears)"]
  revealed -->|"600 ms: finish"| outcome{"getOutcome(player, house)"}
  outcome -->|"win: +1"| result["Phase: result (winner glow, live region)"]
  outcome -->|"lose: -1"| result
  outcome -->|"draw: 0"| result
  result -->|"Play again"| pick
```

## The Flow

```
main.tsx ─ createRoot ─ <StrictMode><App/>
   App ─ useReducer(gameReducer, initialState) + useRoundTimers(phase, dispatch)
      ├─ <Header mode score/>                      logo + score of the current mode
      ├─ <main> phase 'pick' ? <Board/> : <Round/>
      ├─ <Controls/>                               Bonus switch + Rules button
      ├─ <Footer/>                                 attribution + verse tooltip
      ├─ <RulesDialog open mode/>                  native <dialog>
      └─ <p role="status">                         live text for screen readers
```

1. **Page load.** `App` creates the state with `useReducer`: mode `original`, scores `{ original: 0, bonus: 0 }`, phase `pick`. Nothing is read from storage. The board renders the chips listed in `CHOICES.original` on the triangle.
2. **The player clicks a chip.** `handlePick` asks `pickHouseChoice(mode, Math.random)` for the house's choice *right there in the handler*. It then dispatches `{ type: 'pick', player, house }`. The reducer moves to phase `waiting`.
3. **`main` swaps the board for the round.** `Round` mounts and moves focus to itself, because the chip that had focus no longer exists. The house column shows an empty slot. The live region says "You picked Paper. The house is picking…".
4. **Timers move the round on.** `useRoundTimers` watches the phase. In `waiting`, it dispatches `reveal` after 800 ms, and the house's chip appears with a scale-in. In `revealed`, it dispatches `finish` 600 ms later.
5. **`finish` decides the result.** The reducer calls `getOutcome(player, house)` and adds `scoreDelta(outcome)` (+1 / −1 / 0) to `scores[mode]`. The phase becomes `result`.
6. **The result shows.** "YOU WIN / YOU LOSE / DRAW" fades in, the winner's chip gets its rings, and focus moves to **Play again**. The header's score pops, and the live region says "You win. Score 1.". On `lg` screens the columns spread apart to make room for the result between them.
7. **Play again** dispatches `playAgain`. The phase goes back to `pick` with the score kept, the board mounts again, and focus goes to its first chip.
8. **The Bonus switch** dispatches `setMode`. It's only accepted in phase `pick`, and the button is `disabled` mid-round anyway. The logo, the board and the visible score change; the other mode's score waits untouched in `scores`.
9. **Rules** sets `rulesOpen`. An effect calls `showModal()`, and every way of closing it (X, Escape, backdrop) ends in the native `close` event, which sets `rulesOpen` back to `false`.

## Files Changed

### Logic (`src/lib/`, pure TypeScript, no React)

**[rules.ts](docs/advanced/rock-paper-scissors/src/lib/rules.ts)** (new)
The game's rules as data: the `Mode`, `Choice` and `Outcome` types, the `BEATS` table, `CHOICES` per board (in board order), `getOutcome()` and `scoreDelta()`.

**[game.ts](docs/advanced/rock-paper-scissors/src/lib/game.ts)** (new)
The round as a state machine: `GameState`, the `GameAction` union, `initialState`, `pickHouseChoice()` with an injected `random`, and `gameReducer()`.

### Hook

**[useRoundTimers.ts](docs/advanced/rock-paper-scissors/src/hooks/useRoundTimers.ts)** (new)
The game's pacing: the `reveal` and `finish` timers, with cleanup. It's a separate hook so `App` reads as layout, and so the delays have names (`REVEAL_DELAY`, `RESULT_DELAY`).

### Components

**[App.tsx](docs/advanced/rock-paper-scissors/src/App.tsx)** (new)
Owns the state: the reducer plus three small `useState`s (the mode announcement, whether a new board should take focus, whether the rules dialog is open). It holds the impure handlers, derives the live-region text and lays out the page.

**[Header.tsx](docs/advanced/rock-paper-scissors/src/components/Header.tsx)** (new)
The logo as the `<h1>` (its alt text is the game's name) and the score box. "Score" and the number are one paragraph, so screen readers read "Score 0" together.

**[chipStyles.ts](docs/advanced/rock-paper-scissors/src/components/chipStyles.ts)** (new)
`CHIP_STYLES` (each choice's label, icon and **full** Tailwind class strings) and `CHIP_SIZE` (the `--chip` diameter for each size and breakpoint).

**[Chip.tsx](docs/advanced/rock-paper-scissors/src/components/Chip.tsx)** (new)
One choice: a `<button>` on the board, or a `role="img"` figure in the round, with the optional `winner-glow`.

**[Board.tsx](docs/advanced/rock-paper-scissors/src/components/Board.tsx)** (new)
Step 1. The triangle or pentagon SVG, with the chips placed on its corners by percentage.

**[Round.tsx](docs/advanced/rock-paper-scissors/src/components/Round.tsx)** (new)
Steps 2-4. The two columns, the empty slot, the result and Play again, plus the focus moves.

**[resultText.ts](docs/advanced/rock-paper-scissors/src/components/resultText.ts)** (new)
`RESULT_TEXT`, shared by `Round` (visible text) and `App` (spoken text). It has its own file so `Round.tsx` exports only a component, which Fast Refresh needs.

**[Controls.tsx](docs/advanced/rock-paper-scissors/src/components/Controls.tsx)** (new)
The Bonus switch (`role="switch"`) and the Rules button.

**[RulesDialog.tsx](docs/advanced/rock-paper-scissors/src/components/RulesDialog.tsx)** (new)
The native `<dialog>`, kept in step with React's `open` prop.

**[Footer.tsx](docs/advanced/rock-paper-scissors/src/components/Footer.tsx)** (new)
The attribution footer with the Ecclesiastes 5:1 tooltip.

### Styles

**[index.css](docs/advanced/rock-paper-scissors/src/index.css)** (new)
- `@import "tailwindcss"` and `@source not "../dist"`
- the `@theme` tokens (with Tailwind's own palette removed) and three keyframe animations
- a short `@layer base` (body background, focus ring)
- two custom utilities, `chip-ring` and `winner-glow`
- the shared verse-tooltip CSS

### Tests

**[rules.test.ts](docs/advanced/rock-paper-scissors/src/lib/rules.test.ts)**, **[game.test.ts](docs/advanced/rock-paper-scissors/src/lib/game.test.ts)** (new)
The 7 unit tests: outcomes, the ten bonus rules, the table's consistency, the house pick, and the reducer's transitions.

**[game.spec.ts](docs/advanced/rock-paper-scissors/tests/e2e/game.spec.ts)** (new)
The 3 Playwright tests, run against the production build.

### Config

`vite.config.ts`, `playwright.config.ts`, `.oxlintrc.json`, `tsconfig*.json`, `package.json`, `index.html` (fonts, meta, favicon). They're covered in Tooling & Commands below.

### Showcase

`docs/assets/rawProjectsData.json` (the card, first in Advanced), `README.md` (the table row), and the root `.gitignore` (`!` rules for this project's JSON files).

### Binaries and generated files

- The starter SVGs in `src/assets/images/` and `public/favicon-32x32.png`. The starter's `icon-close.svg` was removed; its X is drawn inline instead.
- `dist/` is generated by `npm run build`, and `package-lock.json` by `npm install`.

## Code Walkthrough

### 1. Rules as data

- Where: [rules.ts:8-25](docs/advanced/rock-paper-scissors/src/lib/rules.ts#L8-L25)

```ts
export const BEATS: Record<Choice, readonly Choice[]> = {
  scissors: ['paper', 'lizard'],
  paper: ['rock', 'spock'],
  // …
};
export function getOutcome(player: Choice, house: Choice): Outcome {
  if (player === house) return 'draw';
  return BEATS[player].includes(house) ? 'win' : 'lose';
}
```

The winner is a **lookup**. With ten bonus rules, a chain of `if`s would be about twenty conditions, and an easy place for a typo. A table is easy to read and easy to **test**: [rules.test.ts:33](docs/advanced/rock-paper-scissors/src/lib/rules.test.ts#L33) checks that, for every pair on each board, *exactly one* of the two beats the other, so the table can't have a gap or a contradiction.

`Record<Choice, …>` makes TypeScript require a row for every choice. Add `'well'` to `Choice` and the compiler points straight at the missing row.

### 2. The reducer as a state machine

- Where: [game.ts:44-76](docs/advanced/rock-paper-scissors/src/lib/game.ts#L44-L76)

```ts
case 'reveal':
  return state.phase === 'waiting' ? { ...state, phase: 'revealed' } : state;
case 'finish': {
  if (state.phase !== 'revealed' || !state.player || !state.house) return state;
  const outcome = getOutcome(state.player, state.house);
  return { ...state, phase: 'result', outcome,
    scores: { ...state.scores, [state.mode]: state.scores[state.mode] + scoreDelta(outcome) } };
}
```

Each action is valid in **one** phase. Anywhere else, the reducer returns **the same object**. That has two effects:

1. **Nothing can break a round.** A double click on a chip, a timer that fires late, or a mode switch mid-round are all ignored.
2. **React skips the re-render.** Returning the same reference tells React nothing changed. The tests check this with `toBe` ([game.test.ts:42](docs/advanced/rock-paper-scissors/src/lib/game.test.ts#L42)).

`pick` also checks that both choices belong to the current board. That stops a stray `'lizard'` getting into the original game. The `default` branch assigns `action` to `never`, so adding a new action type without handling it is a **compile error**.

Note what the reducer does *not* do: no `Math.random`, no `setTimeout`. A reducer must be **pure**, meaning the same input always gives the same output. React StrictMode calls reducers twice in development precisely to expose impure ones.

### 3. Randomness injected from outside

- Where: [game.ts:32-37](docs/advanced/rock-paper-scissors/src/lib/game.ts#L32-L37) and [App.tsx:37-40](docs/advanced/rock-paper-scissors/src/App.tsx#L37-L40)

```ts
export function pickHouseChoice(mode: Mode, random: () => number = Math.random): Choice {
  const choices = CHOICES[mode];
  const index = Math.min(Math.floor(random() * choices.length), choices.length - 1);
  return choices[index];
}
```

The random function is a **parameter**. A unit test passes `() => 0` or `() => 0.99` and knows exactly what comes back. The clamp protects against a stub that returns exactly `1`; the real `Math.random` never does. In `App`, the call happens **in the click handler**, and the result travels inside the action (`{ type: 'pick', player, house }`). The reducer only *records* the choice, so it stays pure.

The browser tests use the same idea at another level. `page.addInitScript(() => { Math.random = () => 0.99 })` makes the house always pick the **last** choice of each board (Rock, or Spock), so every test knows the outcome in advance.

### 4. Timers in an effect, with cleanup

- Where: [useRoundTimers.ts:13-24](docs/advanced/rock-paper-scissors/src/hooks/useRoundTimers.ts#L13-L24)

```ts
useEffect(() => {
  if (phase === 'waiting') {
    const id = setTimeout(() => dispatch({ type: 'reveal' }), REVEAL_DELAY);
    return () => clearTimeout(id);
  }
  // 'revealed' → finish after RESULT_DELAY, the same way
}, [phase, dispatch]);
```

The effect depends on `phase`. Each time the phase changes, React runs the **cleanup** first (clearing the old timer), then the effect for the new phase. So a timer can never fire for a phase that's already over.

React StrictMode mounts, unmounts and mounts again in development. Thanks to the cleanup, the first timer is cancelled and only one remains. Without the cleanup you'd get two `reveal`s, and the reducer would ignore the second anyway (walkthrough 2). That's two layers of protection.

These delays are **game pacing**, not decoration, so they also run with `prefers-reduced-motion`. Only the animations are removed.

### 5. Derived state: the live region

- Where: [App.tsx:19-25](docs/advanced/rock-paper-scissors/src/App.tsx#L19-L25) and [App.tsx:53](docs/advanced/rock-paper-scissors/src/App.tsx#L53)

```ts
function roundMessage({ phase, player, house, outcome, mode, scores }: GameState): string {
  if (phase === 'waiting' && player) return `You picked ${CHIP_STYLES[player].label}. The house is picking…`;
  if (phase === 'revealed' && house) return `The house picked ${CHIP_STYLES[house].label}.`;
  if (phase === 'result' && outcome) return `${RESULT_TEXT[outcome]}. Score ${scores[mode]}.`;
  return '';
}
```

The text a screen reader hears isn't stored anywhere. It's **computed during render** from the game state. `<p role="status">` is a polite live region, so screen readers announce it whenever its text changes.

Only one piece of state exists just for announcements: `modeMessage`, set by the Bonus switch. That event isn't part of the game state. It's cleared on the next pick, so it isn't announced again when the round ends and the phase returns to `pick`.

The labels come from `CHIP_STYLES` and the result words from `RESULT_TEXT`, the same sources the visible UI uses, so what you hear can't drift from what you see.

### 6. Focus management across remounts

- Where: [Round.tsx:27-34](docs/advanced/rock-paper-scissors/src/components/Round.tsx#L27-L34) and [Board.tsx:45-48](docs/advanced/rock-paper-scissors/src/components/Board.tsx#L45-L48)

When you press Enter on a chip, that button is **removed** from the page, and focus would fall back to `<body>`. So:

1. `Round` focuses its own container (`tabIndex={-1}`, no outline) when it mounts.
2. When `showResult` turns true, focus moves to **Play again**, the next useful action.
3. After Play again, a new `Board` mounts. If `focusOnMount` is true, it focuses its first chip. `App` only sets that flag once a round has been played, so the first page load doesn't steal focus.

The `Board` effect runs **on mount only** (`[]`). A mode switch re-renders the same board without remounting it, and focus must stay on the switch then. That's why the effect has an `exhaustive-deps` disable comment explaining the choice.

### 7. A native `<dialog>` from React

- Where: [RulesDialog.tsx:22-38](docs/advanced/rock-paper-scissors/src/components/RulesDialog.tsx#L22-L38)

```ts
useEffect(() => {
  const dialog = dialogRef.current;
  if (!dialog) return;
  if (open && !dialog.open) dialog.showModal();
  if (!open && dialog.open) dialog.close();
}, [open]);
```

React state says *whether* the dialog should be open, and the effect makes the DOM match it. `showModal()` gives you, for free:

- the focus trap, and focus on the first focusable element (the close button)
- Escape to close
- the `::backdrop`
- an **inert** page behind
- focus returned to the Rules button on close

All three ways of closing (X, Escape, backdrop) end in the native `close` event, wired to `onClose`. That's **one exit path**, so React's `rulesOpen` never gets out of step with the DOM.

**The backdrop click.** A click on the backdrop reports the `<dialog>` element itself as its target. But so would a click on the dialog's own padding. The fix: the dialog has `p-0`, and an inner `<div>` carries the padding. Then `event.target === event.currentTarget` can only mean the backdrop.

**A CSS trap found while building.** The browser centres a modal dialog with `inset: 0` plus `height: fit-content`. Writing `md:h-auto` replaced that, and a fixed box with `top: 0; bottom: 0; height: auto` **stretches** to fill the viewport. `md:h-fit` restores the browser's behaviour.

### 8. One custom property sizes the whole chip

- Where: [chipStyles.ts:42-46](docs/advanced/rock-paper-scissors/src/components/chipStyles.ts#L42-L46), [Chip.tsx:13-21](docs/advanced/rock-paper-scissors/src/components/Chip.tsx#L13-L21), [index.css:67-71](docs/advanced/rock-paper-scissors/src/index.css#L67-L71)

```ts
round: '[--chip:min(8.125rem,38vw)] md:[--chip:13.125rem] lg:[--chip:18.3125rem]',
```

Each size sets **only** `--chip`, per breakpoint. Everything else is a fraction of it:

| Part | Size |
| --- | --- |
| The chip (ring included) | `size-(--chip)` |
| The white face | `size-[76%]` |
| The icon | `h-[calc(var(--chip)*0.3)]` |
| The bottom shade | `calc(var(--chip) * -0.04)` |
| The face's top edge | `calc(var(--chip) * 0.045)` |
| The glow rings | `0.22` / `0.45` / `0.7` × `--chip` |

The chip scales from 96 px on the mobile bonus board to 293 px in a desktop round, and the proportions never change. Custom properties **inherit**, so `Board` and `Round` can set the same `--chip` on their wrappers and use it for their own spacing too: `p-[calc(var(--chip)/2)]` keeps the chips inside the board's max width.

**The hover halo.** `chip-ring` is one `box-shadow` list: the inset shade, plus an outer ring sized by `var(--halo, 0px)`. Hover only changes the variable (`hover:[--halo:…]`). A plain `hover:shadow-[…]` would have *replaced* the whole list and erased the 3D shade.

**Full class strings.** `CHIP_STYLES` writes every color class out in full (`from-[hsl(230_89%_65%)] to-blue-500 [--shade:var(--color-blue-700)]`). Tailwind finds classes by **scanning the source text**. A class built at runtime, like `` `to-${color}-500` ``, would never be generated.

### 9. Chips on the corners of an SVG

- Where: [Board.tsx:17-37](docs/advanced/rock-paper-scissors/src/components/Board.tsx#L17-L37)

The triangle SVG is 313×278, but its line runs through (13, 8), (300, 8) and (156.5, 262). The stroke needs margin, so the corners aren't at the image's edges. The board makes a box the size of the **corner-to-corner area** (`aspect-[287/254]`). It then offsets and scales the `<img>` so the corners land on that box's edges:

```ts
original: { src: bgTriangle, box: 'aspect-[287/254]', img: '-left-[4.53%] -top-[3.15%] w-[109.06%]' },
```

Now every chip is simply `absolute` at a percentage (`left: 0%; top: 0%` for paper), centred with `-translate-1/2`. The pentagon works the same way: its corners at 38.2%, 19% and 81% are those same proportions of its own 310 × 295 corner box. The positions are **layout data** in `Board.tsx`, not in `rules.ts`. The rules don't care where a chip is drawn.

The image and the list are siblings inside a relative box, because a `<ul>` may only contain `<li>`s.

### 10. The round's layout and the glow

- Where: [Round.tsx:36-76](docs/advanced/rock-paper-scissors/src/components/Round.tsx#L36-L76) and [index.css:77-97](docs/advanced/rock-paper-scissors/src/index.css#L77-L97)

**One grid, two layouts.**
- On mobile, `grid-template-areas` is `'you house' 'result result'`: the result sits under both columns.
- From `lg` it's `'you result house'`: the result sits between them.

The DOM order is always *you, house, result*, so screen readers meet the result after both picks, whatever the visual order. The labels use `order-last md:order-first`, which puts them under the chips on mobile and above from `md`.

**The spread.** On `lg` the grid always has three columns. Before the result, the middle one is empty (0 px wide) and each gap is `2.25rem`, so the chips sit 4.5rem apart, as in steps 2-3. When the result arrives, the gaps become `4rem`, and `transition-[column-gap]` animates the spread.

**The glow.** `winner-glow` draws three spread `box-shadow`s on a `::before` with `z-index: -1`. The round has `isolate`, which makes it a **stacking context**. So "−1" means *behind everything inside the round*, the labels and result included, but still in front of the page background.

`box-shadow` is **ink overflow**: it can paint past the viewport edge without ever creating a scrollbar. That's why no `overflow-x-clip` was needed. Clipping would have cut the rings at the container's padding. Browser test 3 measures `scrollWidth` on the result screen to prove there's no scroll.

### 11. Tailwind v4 config in CSS

- Where: [index.css:1-63](docs/advanced/rock-paper-scissors/src/index.css#L1-L63)

- **`--color-*: initial;`** removes Tailwind's whole default palette, so only the project's colors exist. `bg-red-500` generates nothing; that was checked with a throwaway probe file.
- **`@source not "../dist";`** Tailwind skips git-ignored files when it scans. `dist/` is *committed* here, so without this line Tailwind would scan the old build's CSS and JS.
- **`--animate-*` with `@keyframes` inside `@theme`** defines `animate-pop`, `animate-enter` and `animate-fade-in`. They're used as `motion-safe:animate-…`, so reduced motion removes them.
- **`@utility`** defines `chip-ring` and `winner-glow` as real utilities that work with variants. They use plain CSS where a class string would be unreadable: multi-layer shadows and a pseudo-element.

### 12. Small accessibility details

- **The switch** ([Controls.tsx:17-28](docs/advanced/rock-paper-scissors/src/components/Controls.tsx#L17-L28)): `role="switch"` with `aria-checked`, and a dot styled by `group-aria-checked:bg-current`. The **ARIA attribute** drives the look, so what you see and what's announced can't disagree. Mid-round it's natively `disabled`, which also takes it out of the Tab order.
- **The score** ([Header.tsx:29-40](docs/advanced/rock-paper-scissors/src/components/Header.tsx#L29-L40)): one paragraph, read as "Score 0". The first version used `aria-labelledby` on a `<p>`, which browsers ignore because ARIA doesn't allow naming generic elements. The review caught it in Chrome's accessibility tree.
- **The static chip** is `role="img"` with `aria-label` around a ring, a face and an icon whose own `alt=""` is empty. It's one named picture made of several parts, which no single `<img>` could be.
- **The close icon** is an inline SVG with `fill="currentColor"`. The starter file had `opacity=".25"` baked in, and CSS can only lower opacity further, never undo it, so the hover could never darken an `<img>` of that file.

## Tooling & Commands

### Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest rock-paper-scissors -- --template react-ts --no-interactive --no-immediate --no-eslint` | `docs/advanced/` | Scaffolds React + TypeScript without asking questions, without installing or starting the dev server, and without ESLint (this repo lints with Oxlint). |
| delete `.gitignore`, `README.md`, `public/*`, `src/assets/*`, `src/App.css` | `docs/advanced/rock-paper-scissors/` | The scaffolder's `.gitignore` ignores `dist/`, which must be committed for Netlify. The rest is template demo content. |
| `npm install` | `docs/advanced/rock-paper-scissors/` | Installs the template's packages: `react`, `react-dom` (runtime), and `vite`, `@vitejs/plugin-react`, `typescript`, `oxlint`, `@types/*` (dev). |
| `npm install -D tailwindcss @tailwindcss/vite` | `docs/advanced/rock-paper-scissors/` | Tailwind v4 and its Vite plugin, which scans the source and generates only the classes used. |
| `npm install -D vitest @playwright/test` | `docs/advanced/rock-paper-scissors/` | Vitest (unit tests, reads `vite.config.ts`) and Playwright (browser tests). |
| `npx playwright install chromium` | `docs/advanced/rock-paper-scissors/` | Downloads the Chromium build Playwright drives. Once per machine, stored outside the repo. |
| copy the starter's `images/*.svg` to `src/assets/images/` and `favicon-32x32.png` to `public/` | | SVGs are **imported**, so Vite hashes them (or inlines the small ones). The favicon is copied as-is. |
| add `!docs/advanced/rock-paper-scissors/package.json`, `…/package-lock.json`, `…/tsconfig*.json`, `…/.oxlintrc.json` to the root `.gitignore` | repo root | The repo ignores every `*.json` file by default. Check with `git check-ignore -v --no-index <path>`, where a `!` rule means the file is committed. |

### Everyday commands (run the project)

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | `docs/advanced/rock-paper-scissors/` | Restores `node_modules/` after a clone (it's git-ignored). |
| `npm run dev` | same | Vite dev server with hot reload at `http://localhost:5173`. |
| `npm run lint` | same | Oxlint: likely bugs, hook rules and JSX accessibility mistakes, in milliseconds. |
| `npm run typecheck` | same | `tsc -b`: type-checks the app, the config files and the tests without writing files. |
| `npm run build` | same | `tsc -b && vite build`: type check, then the production build into `dist/`. **Commit `dist/`**, because Netlify runs no build. |
| `npm run preview` | same | Serves `dist/` at `http://localhost:4283`, to check the real build. |
| `npx serve docs` | repo root | Serves the whole showcase. Open `http://localhost:3000/`, then the Advanced tab and the first card, or go straight to `/advanced/rock-paper-scissors/dist/`. |

### Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | `docs/advanced/rock-paper-scissors/` | Vitest in watch mode: re-runs the unit tests on every save. |
| `npm run test:run` | same | Runs the unit tests once (`src/**/*.test.ts`, in Node, no browser). |
| `npx vitest run src/lib/game.test.ts -t "Play again"` | same | Runs one file, or only the tests whose name matches. |
| `npm run test:e2e` | same | Playwright builds, starts `vite preview` on 4283 and runs `tests/e2e/` in Chromium. |
| `npx playwright test -g "bonus"` / `--headed` / `--ui` | same | One test by name / with a visible browser / in Playwright's interactive runner. |

### What each tool does here

- **Vite** serves the source in development with instant hot reload. For the build, it bundles and minifies, gives file names a content hash (`index-B1jr9JNf.js`) so browsers can cache them forever, and inlines SVGs under 4 KB as data URLs.
- **`base: './'`** makes every built URL relative (`./assets/…`). The app is served from `/advanced/rock-paper-scissors/dist/`, not from `/`, and an absolute `/assets/…` path would 404 there.
- **`@tailwindcss/vite`** reads `@theme` and `@utility` from `index.css`, scans the `.tsx` files, and emits only the classes it finds. The final CSS is about 27 KB.
- **Vitest** reuses Vite's config and TypeScript handling. `environment: 'node'` is enough, because the tests only cover the pure `lib/` files.
- **Playwright's `webServer`** builds and starts the preview server before the tests run, so they check the **production** build, the one that gets deployed. `reuseExistingServer` skips that step when a preview is already running locally.
- **Oxlint** is a fast Rust linter. The `jsx-a11y` plugin catches accessibility slips in JSX; one rule is turned off in `.oxlintrc.json`, with a comment saying why.
- **`tsconfig.node.json`** includes `"DOM"` in its `lib`, because code inside `page.evaluate()` runs in the browser and uses `document` and `window`.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| `useReducer` | App.tsx, game.ts | All game changes go through one pure function, testable without React |
| Discriminated union + `never` | game.ts | Each action's type field selects its shape; an unhandled action is a compile error |
| `Record<K, V>` | rules.ts, chipStyles.ts | Forces an entry for every key: every choice has a rule row, a style and a label |
| `useEffect` cleanup | useRoundTimers.ts | Clears the timer when the phase changes or the component unmounts |
| `useRef` + `.focus()` | Round.tsx, Board.tsx | Moves keyboard focus when the focused element disappears |
| `key` to remount | Header.tsx | A new score means a new `<span>`, so the pop animation replays |
| Native `<dialog>` + `showModal()` | RulesDialog.tsx | Focus trap, Escape, backdrop, inert page and focus return without a library |
| `role="status"` live region | App.tsx | Announces the house's pick and the result to screen readers |
| `role="switch"` + `aria-checked` | Controls.tsx | An on/off toggle that screen readers announce as such |
| CSS custom properties | chipStyles.ts, index.css | One `--chip` value sizes the chip, the board padding and the glow |
| `calc()` / `min()` / `clamp()` | chipStyles.ts, Round.tsx | Sizes that scale with the chip or the viewport (`min(8.125rem, 38vw)` at 320 px) |
| `grid-template-areas` | Round.tsx | The visual order changes per breakpoint while the DOM order stays logical |
| Stacking context (`isolate`) + `z-index: -1` | Round.tsx, index.css | The glow paints behind the text but above the background |
| Ink overflow vs scrollable overflow | index.css | `box-shadow` paints past the edge without causing horizontal scroll |
| `aspect-ratio` + percentage positioning | Board.tsx | Chips land on the SVG's corners at any width |
| `@starting-style` (`starting:`) | RulesDialog.tsx | An entry animation for an element that appears in the top layer |
| `prefers-reduced-motion` (`motion-safe:`) | everywhere animated | Animations only for those who haven't asked for less motion |
| Tailwind v4 `@theme`, `@utility`, `@source not` | index.css | Config in CSS: tokens, custom utilities, scan exclusions |
| Arbitrary values / properties (`[--halo:…]`, `size-(--chip)`) | Chip.tsx | One-off values and custom properties without leaving the markup |
| Vite asset imports | Header, Board, chipStyles, RulesDialog | Hashed or inlined image URLs that work under any sub-path |

## Patterns & Principles

### Finite state machine

- **What it is:** a system that is in exactly one of a fixed set of states, and moves between them only through allowed transitions.
- **Where it shows up here:** `Phase` and `gameReducer`. Each action is accepted in one phase and ignored in the others.
- **Why it helps:** impossible situations (a result with no house choice, a mode switch mid-round, a double `finish`) simply can't happen. You never write the defensive checks scattered across components that they'd otherwise need.
- **Trade-off / alternative:** for a bigger flow, a library like XState adds diagrams and guards. Several `useState` booleans (`isRevealing`, `showResult`…) are the usual alternative, and the usual source of "both flags true at once" bugs.

### Functional core, imperative shell

- **What it is:** keep decisions in pure functions, and push side effects (randomness, time, DOM, I/O) to a thin outer layer.
- **Where it shows up here:** the core is `lib/`. The shell is the click handler (`Math.random`), `useRoundTimers` (`setTimeout`) and the focus effects (DOM).
- **Why it helps:** the 7 unit tests run in Node in milliseconds, with no browser and no fake timers.
- **Trade-off / alternative:** a few values are passed around explicitly (the house choice travels inside the action). Calling `Math.random()` inside the reducer would be shorter, but it would be impure and untestable.

### Data-driven design (table over conditionals)

- **What it is:** express rules as data, and write one small function that reads the data.
- **Where it shows up here:** `BEATS`, `CHOICES`, `POSITIONS`, `SHAPE`, `CHIP_STYLES`, `CHIP_SIZE`, `RESULT_TEXT`.
- **Why it helps:** the bonus game added rows, not branches. A consistency test can check the whole table at once.
- **Trade-off / alternative:** a table hides behaviour if it grows clever. Keep it to plain values.

### Dependency injection (lightweight)

- **What it is:** a function receives what it depends on instead of reaching out for it.
- **Where it shows up here:** `pickHouseChoice(mode, random = Math.random)`.
- **Why it helps:** tests choose the "random" number. The default parameter keeps normal calls short.
- **Trade-off / alternative:** mocking `Math.random` globally (`vi.spyOn`) works too, but it's easier to forget to restore.

### Single source of truth / derived state

- **What it is:** store each fact once, and compute everything that follows from it.
- **Where it shows up here:**
  - The header shows `scores[mode]`, not a separate "current score".
  - The live text is computed from the state.
  - The Bonus switch's `disabled` is `phase !== 'pick'`.
  - The visible and spoken result words share `RESULT_TEXT`.
- **Why it helps:** nothing to keep in sync, so nothing can drift apart.
- **Trade-off / alternative:** computing on every render costs a little. That's negligible here, and `useMemo` exists for when it isn't.

### Lifting state up / one-way data flow

- **What it is:** state lives in the closest common parent. Children get values as props and report events through callbacks.
- **Where it shows up here:** `App` owns everything. `Board`, `Round`, `Controls` and `RulesDialog` are presentational and receive `onPick`, `onPlayAgain`, `onToggleMode` and `onClose`.
- **Why it helps:** you know where every change comes from. Components are reusable (`Chip` serves the board and the round).
- **Trade-off / alternative:** with a deeper tree, context or a store avoids passing props through many layers. This tree is one level deep.

### Synchronising React with an imperative API

- **What it is:** React state is the truth, and an effect makes an imperative object (here the `<dialog>`) match it, while the object's own events report back.
- **Where it shows up here:** `showModal()` / `close()` in an effect, and `onClose` back to `rulesOpen`.
- **Why it helps:** you keep the browser's built-in behaviour (focus trap, Escape, top layer) and React's declarative model.
- **Trade-off / alternative:** a custom modal `<div>` means rebuilding focus trapping, inertness and Escape by hand, and it's easy to get wrong.

### Mobile-first, accessibility-first

- **What it is:** base styles for the smallest screen, enhanced with `md:` and `lg:`. Semantics and keyboard use designed in, not added at the end.
- **Where it shows up here:**
  - Every component's classes start with the mobile values.
  - Real buttons, a list for the board, and an `<h1>` from the logo's alt text.
  - Focus moves, a live region, and motion only with `motion-safe:`.
- **Why it helps:** the layout holds from 320 px to 1920 px without horizontal scroll, and a keyboard-only game works in both modes (checked in T1.7).
- **Trade-off / alternative:** desktop-first with `max-width` queries works, but it usually ends with more overrides on the smallest screens.

## Possible Improvements

Optional learning exercises:

- **Rules mid-round.** While the dialog is open, the page behind is inert. If the round finishes then, focus can't reach Play again, and the result may not be announced, because the live region is inert too. Disabling Rules during a round, or moving the live region into the top layer, would fix both. *(Principle: every state combination needs a defined behaviour.)*
- **A test for the draw path in the browser.** Draws are covered by unit tests only. A fourth Playwright test with `Math.random = () => 0.5` (the house picks Scissors in the original game, so Scissors vs Scissors) would check that "Draw" shows, that no chip glows, and that the score stays. *(Principle: test the paths users can actually reach, not only the happy one.)*
- **Fake timers in a hook test.** `useRoundTimers` is only tested end to end. A test with `vi.useFakeTimers()` and a tiny render harness could check that changing the phase early cancels the old timer. *(Principle: test the cleanup, not just the happy path.)*
- **Persist the score.** The brief's other bonus: keep `scores` in `localStorage`, reading it once with a lazy `useReducer` initializer and validating the parsed JSON. *(Principle: never trust stored data; parse, don't validate.)*
- **Closing animation for the dialog.** Only the opening animates. Animating `display` and `overlay` with `transition-behavior: allow-discrete` would fade it out too. *(Progressive enhancement: browsers without support just close instantly.)*
