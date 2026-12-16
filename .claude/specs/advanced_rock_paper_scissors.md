# advanced_rock_paper_scissors

> Frontend Mentor challenge · Level: **Advanced** · Tech: **React 19 (TypeScript) + Tailwind CSS v4** · Category: **Build step**

## 1. Overview
A Rock, Paper, Scissors game against the computer ("the house"). The page shows a header with the game's logo and a **score** box, a board of round choice "chips" (a triangle for the original game, a pentagon for the bonus game with Lizard and Spock), and a **Rules** button that opens a modal with the rules diagram. Picking a chip starts a round in four steps that follow the designs: (1) the board; (2) "You picked" shows the player's chip next to an empty slot for "The house picked"; (3) after a short pause the house's chip appears; (4) the result, **YOU WIN** / **YOU LOSE** (or **DRAW**), appears between the two chips with a **Play again** button, the winner's chip gets a glow of concentric rings, and the score goes up or down by one point. A **Bonus** switch (not in the designs, decided for this project) changes between the 3-choice and the 5-choice game; each game keeps its own score for the session. The score is not persisted: a reload starts at 0.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-7): scaffold the React + TS app with Vite, add Tailwind, the test tools and Oxlint, download Chromium, write the config, copy the starter images and add the `.gitignore` rules. After this, every later command runs on a known setup.
2. **Develop** (row 8): `npm run dev` with hot reload. Write the game rules and the reducer first (pure TypeScript), then the page shell (tokens, header, footer), then the board and the chip, then the round flow, then the rules modal.
3. **Test** (rows 9-11): lint and type-check, unit-test the rules and the reducer while writing them, then run Playwright against the production build with a fixed `Math.random`.
4. **Build** (row 12): `npm run build` type-checks and writes the deployable files to `dist/`, committed because Netlify runs no build.
5. **Verify** (rows 13-15): preview the build, then serve the whole `docs/` folder and open the project from its showcase sub-path, as Netlify serves it.

### Data flow
`BEATS table + CHOICES list (src/lib/rules.ts) → gameReducer state { mode, scores, phase, player, house, outcome } in <App> (useReducer) → Header (score of the current mode), Board (phase 'pick') or Round (other phases), live region`

`click a chip → pickHouseChoice(mode, Math.random) in the handler → dispatch { type: 'pick', player, house } → phase 'waiting' (house slot empty)`

`useEffect on phase: 'waiting' → after 800 ms dispatch 'reveal' → phase 'revealed' (house chip shows) → after 600 ms dispatch 'finish' → reducer calls getOutcome() and adds scoreDelta() to scores[mode] → phase 'result' → result text, glow, new score`

`click Play again → dispatch 'playAgain' → phase 'pick' (score kept) · toggle Bonus → dispatch 'setMode' (only in phase 'pick') → board and logo switch, the other mode's score shows`

### Patterns used
- **Reducer as a state machine:** the round moves through the phases `pick → waiting → revealed → result → pick` only through `gameReducer`. Each action is valid in one phase and ignored in the others, so a stray timer or double click can't break a round.
- **Data-driven rules:** one `BEATS` table says who beats whom. `getOutcome()` reads it instead of a chain of `if`s, and the bonus game is "more rows", not more code.
- **Pure core, thin shell:** rules, outcome, score delta, house pick and the reducer live in `src/lib/` with no React and no DOM, so Vitest runs them in Node.
- **Dependency injection for randomness:** `pickHouseChoice(mode, random)` takes the random function as a parameter, so a unit test passes a fixed number; Playwright fixes `Math.random` with an init script.
- **Impure work outside the reducer:** the random pick happens in the click handler and the timers in an effect (with cleanup), so the reducer stays pure and testable.
- **Effect with cleanup for timers:** each phase's timer is cleared when the phase changes or the component unmounts (also makes React's StrictMode double effects harmless).
- **Static class maps for Tailwind:** each choice's colors are full class strings in one map (`CHIP_STYLES`), because Tailwind only generates classes it can find written out in the source.
- **Native `<dialog>`:** the rules modal uses `showModal()`, which brings focus trapping, Escape to close, the backdrop and focus return for free.
- **Live region:** a visually hidden `role="status"` announces the house's pick and the result.

### Things to practise
- No extra notes were given. Compared with the previous React + Tailwind project (`rest-countries-api`), this one practises **`useReducer` as a finite state machine**, **timers in effects with cleanup**, **a native `<dialog>` from React**, **injecting randomness for tests**, and **CSS-heavy visuals in Tailwind** (radial gradient, layered inset shadows, concentric ring glow, absolute positioning over an SVG).

## 3. User stories
- [ ] Users should be able to view the optimal layout for the game depending on their device's screen size
- [ ] Users should be able to play Rock, Paper, Scissors against the computer
- [ ] Users should be able to play Rock, Paper, Scissors, Lizard, Spock against the computer (bonus), switching between the two games with the Bonus switch
- [ ] Users should be able to see the score go up 1 point on a win and down 1 point on a loss (unchanged on a draw)
- [ ] Users should be able to open and close the rules modal (button, close icon, Escape, click outside)
- [ ] Users should be able to start a new round with "Play again" and keep their score
- [ ] Users should be able to see hover and focus states for all interactive elements (implied)
- [ ] Users should be able to play with the keyboard only, and hear the house's pick and the result with a screen reader (implied)

Not included (decided in step 2): keeping the score after a refresh (the brief's other bonus).

## 4. Tech stack & project setup
- **Tech:** React **19** with TypeScript (Vite `react-ts` template, `strict`), Vite (current), **Tailwind CSS v4** through `@tailwindcss/vite`. No state library, no animation library, no UI library, no router (one screen).
- **Decisions:**
  - **Game modes: both, with a switch.** `mode: 'original' | 'bonus'`. One `BEATS` table covers both; `CHOICES[mode]` lists the chips of each board. The switch is a `role="switch"` button labelled **Bonus**, in the controls bar next to Rules (section 8). It only works in phase `pick` (disabled during a round). The default mode is `original`.
  - **Score: in memory only, one per mode.** `scores: { original: 0, bonus: 0 }` in the reducer. No `localStorage`; a reload starts both at 0.
  - **State: `useReducer`** with `gameReducer` in `src/lib/game.ts` (section 9). The timers live in a `useRoundTimers(phase, dispatch)` hook.
  - **Styling: Tailwind CSS v4 only.** Utility classes in the `.tsx` markup. `src/index.css` holds `@import "tailwindcss";`, the `@theme` tokens, a short `@layer base`, two `@utility` helpers (`chip-ring`, `winner-glow`) and the footer tooltip CSS. No CSS Modules, no SASS. Media queries are the `md:` / `lg:` variants.
  - **Rules modal: native `<dialog>`** opened with `showModal()`.
  - **Fonts:** Barlow Semi Condensed 600 / 700 from Google Fonts (`<link>` with `preconnect` in `index.html`).
- **Source location:** `docs/advanced/rock-paper-scissors/`
- **Deploy location:** `docs/advanced/rock-paper-scissors/dist/` (committed), live at `/advanced/rock-paper-scissors/dist/`. Opening `/advanced/rock-paper-scissors/` itself shows the dev `index.html` (a blank page), which is expected.
- **File structure:**
  ```
  docs/advanced/rock-paper-scissors/
  ├── index.html                  # <html lang="en">, <title>, favicon, meta description, fonts, <div id="root">
  ├── package.json                # scripts: dev, build, preview, lint, typecheck, test, test:run, test:e2e
  ├── package-lock.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json   # from the template
  ├── vite.config.ts              # base './', react() + tailwindcss(), Vitest include, preview port 4283
  ├── .oxlintrc.json              # Oxlint config (from the template, adjusted)
  ├── playwright.config.ts        # testDir tests/e2e, chromium, webServer on 4283
  ├── public/
  │   └── favicon-32x32.png       # starter favicon, served as ./favicon-32x32.png
  ├── src/
  │   ├── main.tsx                # createRoot(...).render(<StrictMode><App/></StrictMode>); imports index.css
  │   ├── index.css               # @import "tailwindcss"; @theme; @layer base; @utility chip-ring / winner-glow; verse tooltip
  │   ├── App.tsx                 # useReducer(gameReducer), useRoundTimers, page layout: Header, main (Board | Round), Controls, Footer, RulesDialog, live region
  │   ├── lib/
  │   │   ├── rules.ts            # PURE: Choice, Mode, CHOICES, BEATS, getOutcome(), scoreDelta()
  │   │   ├── game.ts             # PURE: GameState, GameAction, initialState, pickHouseChoice(), gameReducer()
  │   │   ├── rules.test.ts       # unit tests 1-3
  │   │   └── game.test.ts        # unit tests 4-7
  │   ├── hooks/
  │   │   └── useRoundTimers.ts   # 'waiting' → reveal after 800 ms, 'revealed' → finish after 600 ms, with cleanup
  │   ├── assets/
  │   │   └── images/             # starter SVGs (section 10), imported so Vite hashes them
  │   └── components/
  │       ├── Header.tsx          # logo (original/bonus) + score box; props: mode, score
  │       ├── Chip.tsx            # one round choice; props: choice, size ('board-3' | 'board-5' | 'round'), as button or static, winner?
  │       ├── chipStyles.ts       # CHIP_STYLES: Choice → full Tailwind class strings + icon + label
  │       ├── Board.tsx           # step 1: triangle or pentagon background + positioned Chip buttons; props: mode, onPick
  │       ├── Round.tsx           # steps 2-4: "You picked" / "The house picked" columns, empty slot, result + Play again
  │       ├── Controls.tsx        # Bonus switch + Rules button
  │       ├── RulesDialog.tsx     # <dialog> with title, close button and the rules image of the current mode
  │       └── Footer.tsx          # attribution footer with the verse tooltip
  ├── tests/
  │   └── e2e/
  │       └── game.spec.ts
  └── dist/                       # build output (committed)
  ```
- **Config:**
  - `vite.config.ts`:
    ```ts
    /// <reference types="vitest/config" />
    import { defineConfig } from 'vite';
    import react from '@vitejs/plugin-react';
    import tailwindcss from '@tailwindcss/vite';

    export default defineConfig({
      base: './',                                // relative URLs, works under /advanced/rock-paper-scissors/dist/
      plugins: [react(), tailwindcss()],
      preview: { port: 4283, strictPort: true }, // 4275-4282 are other projects' previews
      test: { include: ['src/**/*.test.ts'], environment: 'node' },
    });
    ```
    Keep the default `build.outDir: 'dist'`. The unit tests only cover pure `.ts` files, so `environment: 'node'` is enough (no jsdom, no Testing Library).
  - `tsconfig.app.json`: keep the template settings (`strict`, `jsx: react-jsx`). `tsconfig.node.json`: add `playwright.config.ts` and `tests/**/*.ts` to `include`.
  - `package.json` scripts: `"dev": "vite"`, `"build": "tsc -b && vite build"` (template), `"preview": "vite preview"`, `"lint": "oxlint"`, `"typecheck": "tsc -b"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`.
  - `.oxlintrc.json` (the template's, adjusted): `"plugins": ["react", "typescript", "oxc", "import", "jsx-a11y"]`, `"rules": { "react/rules-of-hooks": "error", "react/exhaustive-deps": "warn", "react/only-export-components": ["warn", { "allowConstantExport": true }] }`, `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4283'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4283', reuseExistingServer: !process.env.CI, timeout: 120_000 }`.
  - `src/index.css` starts with `@import "tailwindcss";` and `@source not "../dist";` (`dist/` is committed, so Tailwind's git-ignore-based detection would otherwise scan the old build).
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`); all rules live in the root `.gitignore`.
  - Delete the template `README.md`, everything in `public/` (`vite.svg`, any other icon), `src/assets/react.svg` (and the rest of the template's `src/assets/`), `src/App.css`. Empty `src/App.tsx` and `src/index.css` and refill them.
  - If ESLint was installed anyway (`eslint.config.js`, `eslint*` / `typescript-eslint` packages, a `lint` script calling eslint), remove all of it.
  - `index.html` head: `<meta name="description" content="Rock, Paper, Scissors (and Lizard, Spock) against the computer.">`, `<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">`, the Google Fonts `preconnect` pair and `https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@600;700&display=swap`, `<title>Rock, Paper, Scissors | Frontend Mentor</title>`.
- **Assets:**
  - SVGs go in `src/assets/images/` and are **imported** (`import paperIcon from './assets/images/icon-paper.svg'`), so Vite hashes them and the relative base keeps working under the sub-path.
  - The favicon goes in `public/` (copied as-is to `dist/`, referenced from `index.html` with `./`).
  - Starter files to copy are listed in section 10. `/feature load` asks for the starter path.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright report folders are already covered at any depth):
  ```gitignore
  # rock-paper-scissors (React + TS + Tailwind): keep config, build output in dist/ is committed
  !docs/advanced/rock-paper-scissors/package.json
  !docs/advanced/rock-paper-scissors/package-lock.json
  !docs/advanced/rock-paper-scissors/tsconfig*.json
  !docs/advanced/rock-paper-scissors/.oxlintrc.json
  ```
  Verify from the repo root, reading the printed rule (`!` means committed) rather than the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/advanced/rock-paper-scissors/package.json` → prints the `!…/package.json` rule.
  - `git check-ignore -v --no-index docs/advanced/rock-paper-scissors/tsconfig.app.json` → prints the `!…/tsconfig*.json` rule.
  - `git check-ignore -v --no-index docs/advanced/rock-paper-scissors/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/advanced/rock-paper-scissors/dist/index.html` → prints nothing (not ignored, so it is committed).

## 5. Commands
Node.js 26 LTS assumed (any version the current Vite supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest rock-paper-scissors -- --template react-ts --no-interactive --no-immediate --no-eslint` | `docs/advanced/` | Scaffolds the React + TypeScript project. `--` passes the flags through npm to the scaffolder, `--no-interactive` stops it asking questions, `--no-immediate` stops it installing and starting the dev server on its own, and `--no-eslint` keeps Oxlint as the linter. Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/advanced/rock-paper-scissors/` | Installs the template's dependencies (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `typescript`, `oxlint`) into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install -D tailwindcss @tailwindcss/vite` | `docs/advanced/rock-paper-scissors/` | Installs Tailwind v4 and its Vite plugin, which scans the `.tsx` files and generates only the utility classes they use. |
| 4 | `npm install -D vitest @playwright/test` | `docs/advanced/rock-paper-scissors/` | Installs Vitest (unit tests, reads `vite.config.ts`) and Playwright (browser tests). Oxlint already came with the template; if it didn't, add `oxlint` here and run `npx oxlint --init`. |
| 5 | `npx playwright install chromium` | `docs/advanced/rock-paper-scissors/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 6 | Edit `vite.config.ts`, `tsconfig.node.json`, `package.json`, `.oxlintrc.json`, `index.html`, write `playwright.config.ts` | `docs/advanced/rock-paper-scissors/` | Applies the config from section 4 (relative base, Tailwind plugin, test include, preview port, scripts, fonts). Not a command, but it must happen before the first build. Also add the root `.gitignore` rules. |
| 7 | Copy the starter images (section 10) | `docs/advanced/rock-paper-scissors/` | SVGs to `src/assets/images/`, the favicon to `public/`. `/feature load` asks for the starter path. |
| 8 | `npm run dev` | `docs/advanced/rock-paper-scissors/` | Starts the Vite dev server with hot reload at `http://localhost:5173`. |
| 9 | `npm run lint` / `npm run typecheck` | `docs/advanced/rock-paper-scissors/` | Oxlint reports likely bugs (unused variables, broken hook rules, a11y mistakes in JSX). `tsc -b` checks the types of the app, config and test files without emitting files. |
| 10 | `npm test` / `npm run test:run` | `docs/advanced/rock-paper-scissors/` | Vitest runs the unit tests in `src/**/*.test.ts`, in watch mode while coding or as a single run. |
| 11 | `npm run test:e2e` | `docs/advanced/rock-paper-scissors/` | Playwright builds, starts `vite preview` on port 4283 and runs `tests/e2e/` in Chromium against the production build. |
| 12 | `npm run build` | `docs/advanced/rock-paper-scissors/` | Runs `tsc -b && vite build`: a type check, then the production build into `dist/` (minified, hashed file names, Tailwind trimmed to the used classes). This is what gets deployed and committed. |
| 13 | `npm run preview` | `docs/advanced/rock-paper-scissors/` | Serves `dist/` at `http://localhost:4283` to check the build before committing. |
| 14 | `npx serve docs` | repo root | Serves the whole showcase. Open the card on the Advanced tab (`/advanced/rock-paper-scissors/dist/`) and play a round, to check the images, fonts and logic work from the sub-path, as on Netlify. |
| 15 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path. Run it for the four paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Defined once in `src/index.css`. `--color-*: initial;` removes Tailwind's default palette, so only these colors exist (plus `white`, `black` and `transparent`, added back because the chips, score box, modal and overlay need them).

```css
@theme {
  --color-*: initial;
  --color-white: hsl(0 0% 100%);
  --color-black: hsl(0 0% 0%);
  --color-transparent: transparent;

  --color-gold-500: hsl(39 89% 49%);       /* scissors */
  --color-gold-600: hsl(28 76% 44%);
  --color-blue-500: hsl(230 89% 62%);      /* paper */
  --color-blue-700: hsl(229 64% 46%);      /* paper shade, "SCORE" label */
  --color-red-600: hsl(349 71% 52%);       /* rock */
  --color-red-800: hsl(347 75% 35%);
  --color-purple-600: hsl(261 73% 60%);    /* lizard */
  --color-purple-700: hsl(261 51% 44%);
  --color-cyan-400: hsl(189 59% 53%);      /* spock ("Light blue 400") */
  --color-cyan-500: hsl(194 58% 42%);      /* ("Light blue 500") */
  --color-navy-900: hsl(229 25% 31%);      /* dark text: score number, Play again, modal title */
  --color-gray-600: hsl(246 11% 37%);      /* header outline */
  --color-bg-from: hsl(214 47% 23%);       /* background gradient, top center */
  --color-bg-to: hsl(237 48% 15%);         /* background gradient, edges */

  --font-sans: 'Barlow Semi Condensed', sans-serif;
}
```

| Token (Tailwind class) | Value | Usage |
| --- | --- | --- |
| `gold-500` / `gold-600` | `hsl(39 89% 49%)` / `hsl(28 76% 44%)` | scissors chip face / shade |
| `blue-500` / `blue-700` | `hsl(230 89% 62%)` / `hsl(229 64% 46%)` | paper chip face / shade; `text-blue-700` for "SCORE" |
| `red-600` / `red-800` | `hsl(349 71% 52%)` / `hsl(347 75% 35%)` | rock chip face / shade; Play again hover text |
| `purple-600` / `purple-700` | `hsl(261 73% 60%)` / `hsl(261 51% 44%)` | lizard chip face / shade |
| `cyan-400` / `cyan-500` | `hsl(189 59% 53%)` / `hsl(194 58% 42%)` | spock chip face / shade |
| `navy-900` | `hsl(229 25% 31%)` | score number, Play again text, "RULES" modal title, chip icons are already this color in the SVGs |
| `gray-600` | `hsl(246 11% 37%)` | header border (3px) |
| `bg-from` → `bg-to` | radial gradient | page background: `bg-radial-[at_50%_0%] from-bg-from to-bg-to` on `body`, `min-h-dvh` |
| `white` | | title text, labels, result text, Rules outline, chip inner circle, score box, modal |
| `black/50` | | dialog backdrop (`backdrop:bg-black/50`) |

### Typography
| Token | Value |
| --- | --- |
| Font family | Barlow Semi Condensed (Google Fonts), fallback `sans-serif` |
| Weights | 600 `font-semibold` (labels, buttons, "SCORE"), 700 `font-bold` (score number, result, modal title) |
| Base size | 16px; all labels are uppercase with wide tracking |
| "SCORE" | 10px mobile → 16px `md`, semibold, `tracking-[0.16em]`, `text-blue-700` |
| Score number | 40px mobile → 64px `md`, bold, `leading-none`, `text-navy-900` |
| "YOU PICKED" / "THE HOUSE PICKED" | 15px mobile → 24px `md`, bold, `tracking-[0.12em]` (≈1.9px / 3px), white |
| Result ("YOU WIN" / "YOU LOSE" / "DRAW") | 56px, bold, white, `leading-none` |
| Play again / Rules / Bonus | 16px, semibold, `tracking-[0.16em]` (≈2.5px) |
| Modal "RULES" | 32px, bold, `text-navy-900` |

The game title is the starter's `logo.svg` / `logo-bonus.svg` (text drawn in the SVG), not live text.

### Spacing & radius
- Page: `px-8` (32px) mobile → `md:px-12`; header 32px from the top on mobile, 48px from `md`.
- Header: `max-w-[43.75rem]` (700px) × ≈150px desktop, ≈311 × 99px mobile; 3px `gray-600` border; radius 15px desktop / 6px mobile; padding ≈12px 12px 12px 24px mobile, 18px 24px 18px 32px `md`. Logo ≈83px wide mobile, 162px (original) / 115px (bonus) `md`.
- Score box: 80 × 72px mobile, 150 × 114px `md`; radius 4px / 8px; `bg-linear-to-b from-white to-[hsl(0_0%_95%)]`, `shadow-[0_3px_3px_hsl(0_0%_0%/0.2)]`.
- Chip sizes (outer diameter, `--chip` custom property on the Chip): board original 130px mobile / 198px `md`; board bonus 96px mobile / 145px `md`; round 130px mobile / 210px `md` / 293px `lg`. The ring is ≈12% of the diameter, the inner white circle ≈76%, the icon ≈40% of the inner circle; all derived from `--chip` with `calc()`, so one size value scales everything.
- Chip shading (`@utility chip-ring`): outer `box-shadow: inset 0 calc(var(--chip) * -0.04) 0 <shade color>`; inner circle `bg-linear-to-b from-[hsl(0_0%_88%)] to-[hsl(0_0%_95%)]` with `inset 0 calc(var(--chip) * 0.04) 0 hsl(229 25% 81%)` (the lighter top edge).
- Winner glow (`@utility winner-glow`): three rings with `box-shadow: 0 0 0 calc(var(--chip) * 0.22) hsl(0 0% 100% / 0.03), 0 0 0 calc(var(--chip) * 0.45) hsl(0 0% 100% / 0.025), 0 0 0 calc(var(--chip) * 0.7) hsl(0 0% 100% / 0.02)`, drawn behind the chip (`isolate` + `-z-10` on a pseudo element) so it never covers text.
- Empty house slot (step 2): a circle ≈ the inner-circle size (98px mobile / 225px `lg`), `bg-black/10`.
- Buttons: Rules 128 × 40px, `border border-white/80`, radius 8px. Play again 220 × 48px, white, radius 8px. Bonus same size and style as Rules.
- Rules dialog: 400 × ≈415px desktop, radius 8px, padding 32px; full screen on mobile.

## 7. Layout & responsive behavior (media queries)
Mobile first. The media queries are the Tailwind `md:` (48rem / 768px) and `lg:` (64rem / 1024px) variants, written in each component's classes. The style guide widths (375px, 1366px) are design canvases, not breakpoints. The page is `flex min-h-dvh flex-col` with the header, `<main className="flex-1">`, the controls bar and the footer, so nothing overlaps at any height.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Header full width (≤ 311px content at 375). Board: original triangle ≈ 312px wide with 130px chips, bonus pentagon ≈ 312px with 96px chips. Round: two columns side by side, each a chip **above** its label ("YOU PICKED" under the left chip); the result block ("YOU LOSE" + Play again) sits **below** both columns, centered. Controls bar centered at the bottom: Bonus and Rules side by side. Rules dialog is full screen, title centered at the top, close icon centered at the bottom. |
| Tablet | `@media (min-width: 48rem)` (`md:`) | Header at its desktop size (700px max, larger logo, score box and type). Board chips at desktop sizes (198 / 145px), board ≈ 476px wide. Round: labels move **above** the chips, chips 210px; the result block still sits below the columns. Rules dialog becomes a centered 400px card with the close icon top-right of the title. |
| Desktop | `@media (min-width: 64rem)` (`lg:`), checked against the `1366px` design | Round: a three-column grid `[you] [result] [house]` when the result shows (the columns spread apart and the result appears between them, as in step 4); before the result the two columns sit closer (steps 2-3, gap ≈ 4.5rem). Chips 293px. Controls bar: Bonus bottom-left, Rules bottom-right (`justify-between`, 32px from the edges). |
| Wide | above 1366px | Everything stays centered in a `max-w-[75rem]` container; the background gradient fills the viewport. |

Details:
- **Board positioning:** the board is a `relative` box with a fixed aspect ratio; the background SVG (`bg-triangle.svg` 305 × 277, `bg-pentagon.svg` 329 × 313) is an `<img alt="">` inset inside it, and each chip is `absolute` and centered on a vertex with `-translate-1/2` and percentage `left` / `top`. Original: paper (≈0%, 0%) top-left, scissors (100%, 0%) top-right, rock (50%, 100%) bottom. Bonus: scissors (50%, 0%), paper (100%, 38%), rock (81%, 100%), lizard (19%, 100%), spock (0%, 38%). Keep these as data in `Board.tsx` (`POSITIONS[mode][choice]`), not in the rules.
- **Round spread (step 4 on `lg`):** animate `gap` / column width with a short `motion-safe:transition-all`. The glow rings may extend past the viewport: the round wrapper gets `overflow-x-clip` (not `hidden`, so the vertical glow stays) to avoid horizontal scroll.
- **Small screens:** at 320px the round columns shrink (chips `--chip: min(130px, 38vw)`), and the board scales with `w-full max-w-[19.5rem]`. No horizontal scroll from 320px up.
- **Short screens:** the main area has `py-12`; on short landscape phones the page scrolls rather than overlapping.

## 8. Components
### App
- **Purpose:** owns the game state and lays out the page.
- **Structure:** `<div className="mx-auto flex min-h-dvh max-w-[75rem] flex-col px-8 md:px-12">` → `<Header>` → `<main>` with `<h2 className="sr-only">` ("Pick your move" in phase `pick`, "Round" otherwise) and either `<Board>` (phase `pick`) or `<Round>` → `<Controls>` → `<Footer>` → `<RulesDialog>` → `<p role="status" className="sr-only">` (live text, section 9).
- **State:** `const [state, dispatch] = useReducer(gameReducer, initialState)`; `useRoundTimers(state.phase, dispatch)`; `rulesOpen` with `useState`.
- **Handlers:** `handlePick(choice) = dispatch({ type: 'pick', player: choice, house: pickHouseChoice(state.mode, Math.random) })`.

### Header
- **Structure:** `<header className="… border-[3px] border-gray-600 rounded-[6px] md:rounded-[15px] flex items-center justify-between">` → `<h1><img src={mode === 'bonus' ? logoBonus : logo} alt={mode === 'bonus' ? 'Rock, Paper, Scissors, Lizard, Spock' : 'Rock, Paper, Scissors'} /></h1>` → score box `<div className="… rounded bg-white …"><p id="score-label">Score</p><p aria-labelledby="score-label" className="text-[2.5rem] md:text-[4rem] font-bold text-navy-900">{score}</p></div>`.
- **Props:** `mode: Mode`, `score: number`.
- **Content:** "SCORE" (uppercase via `uppercase`), the number (negative numbers show with a minus sign).
- **States:** none interactive. The score number gets a short `motion-safe` pop (`scale` 1.15 → 1) when it changes (key the element on the score).
- **Responsive:** see section 6 sizes.

### Chip
- **Purpose:** one round choice, used on the board (as a button) and in the round (as a static figure).
- **Structure:** button variant: `<button type="button" aria-label={label} onClick={…}>`; static variant: `<div role="img" aria-label={label}>`. Inside: the colored ring (`chip-ring`, `bg-linear-to-b` from the face color to a slightly darker face, inset bottom shade from `CHIP_STYLES`) → inner white circle → `<img src={icon} alt="" />`.
- **Props:** `choice: Choice`, `size: 'board-3' | 'board-5' | 'round'` (sets `--chip` per breakpoint), `onClick?: () => void` (button when given), `winner?: boolean` (adds `winner-glow`).
- **`chipStyles.ts`:** `CHIP_STYLES: Record<Choice, { label: string; icon: string; ring: string }>`, e.g. `scissors: { label: 'Scissors', icon: scissorsIcon, ring: 'from-gold-500 to-gold-500 [--shade:var(--color-gold-600)]' }`. Every class string is written out in full so Tailwind finds it.
- **States:** hover (button): the ring gets a white halo `hover:shadow-[0_0_0_0.75rem_hsl(0_0%_100%/0.08)]` and a slight lift `motion-safe:hover:-translate-y-0.5`; `focus-visible`: 3px white outline with 4px offset; active: `scale-95`. Static chip: no states. Winner: the glow rings.

### Board (step 1)
- **Structure:** `<ul className="relative mx-auto aspect-[…] w-full max-w-[19.5rem] md:max-w-[29.75rem]">` → `<img src={bgTriangle | bgPentagon} alt="" className="absolute inset-[…]">` → one `<li className="absolute -translate-1/2" style={{ left, top }}>` per `CHOICES[mode]` with `<Chip choice onClick={() => onPick(choice)} size={mode === 'original' ? 'board-3' : 'board-5'} />`.
- **Props:** `mode: Mode`, `onPick(choice: Choice): void`.
- **Content:** original: Paper, Scissors, Rock. Bonus: Scissors, Paper, Rock, Lizard, Spock.
- **Responsive:** section 7.

### Round (steps 2-4)
- **Structure:** `<div ref={roundRef} tabIndex={-1} className="grid …">` with:
  - "You" column: `<p>You picked</p>` + `<Chip choice={player} size="round" winner={outcome === 'win'} />`
  - "House" column: `<p>The house picked</p>` + either the empty slot `<div aria-hidden className="rounded-full bg-black/10 …">` (phase `waiting`) or `<Chip choice={house} size="round" winner={outcome === 'lose'} />` (phases `revealed` / `result`), the chip entering with a `motion-safe` fade + scale (0.6 → 1, 300ms).
  - Result block (phase `result` only): `<p className="text-[3.5rem] font-bold">{RESULT_TEXT[outcome]}</p>` ("YOU WIN" / "YOU LOSE" / "DRAW") + `<button ref={playAgainRef} type="button">Play again</button>`, fading in.
- **Props:** `phase`, `player: Choice`, `house: Choice`, `outcome: Outcome | null`, `onPlayAgain(): void`.
- **Order in the DOM:** you, house, result. The `lg:` grid uses `grid-template-areas: "you result house"` so the result is visually in the middle while screen readers meet it after both picks.
- **Labels:** `md:order-first` on the labels moves them above the chips from 48rem.
- **Focus:** when the round mounts, focus moves to the round container (`tabIndex={-1}`, no visible outline on programmatic focus); when the result shows, focus moves to **Play again**. After Play again, focus returns to the first chip of the board.
- **States:** Play again: hover `text-red-600`; `focus-visible` outline white; active `scale-95`.

### Controls
- **Structure:** `<div className="flex justify-center gap-4 py-8 lg:justify-between">` →
  - Bonus switch: `<button type="button" role="switch" aria-checked={mode === 'bonus'} disabled={phase !== 'pick'} onClick={toggleMode}>Bonus</button>`, styled like Rules, with a small dot that fills white when on (`aria-checked` drives it via `aria-checked:` variant).
  - Rules: `<button type="button" aria-haspopup="dialog" onClick={() => setRulesOpen(true)}>Rules</button>`.
- **States:** hover: `bg-white text-navy-900`; `focus-visible` outline white with offset; disabled (Bonus mid-round): `opacity-50 cursor-not-allowed`, and a `title` is not needed since the round lasts ~1.5s plus the result screen; the visible text stays "BONUS".

### RulesDialog
- **Structure:** `<dialog ref={dialogRef} aria-labelledby="rules-title" onClose={onClose} onClick={closeOnBackdrop}>` → `<h2 id="rules-title">Rules</h2>` → `<img src={mode === 'bonus' ? rulesBonus : rules} alt={RULES_ALT[mode]} />` → `<button type="button" aria-label="Close rules" onClick={() => dialogRef.current?.close()}><img src={iconClose} alt="" /></button>`.
- **Props:** `open: boolean`, `mode: Mode`, `onClose(): void`. An effect calls `showModal()` when `open` becomes true and `close()` when it becomes false.
- **Behavior:** Escape closes (native, fires `close`); clicking the backdrop closes (`e.target === dialogRef.current`); focus goes to the close button on open and back to Rules on close (native).
- **Content:** title "RULES"; the rules image of the current mode; `RULES_ALT.original = 'Paper beats rock, rock beats scissors, scissors beats paper.'`, `RULES_ALT.bonus` lists the brief's ten rules.
- **Look:** `backdrop:bg-black/50`; mobile `m-0 h-dvh max-h-none w-full max-w-none` with the title at the top and the close icon at the bottom (flex column, `justify-between`); `md:` `m-auto h-auto w-[25rem] rounded-lg p-8` with the title and close icon on one row (`md:grid md:grid-cols-[1fr_auto]`, image spanning both columns). Close icon hover: `opacity-100` from `opacity-25` (the design's grey X).
- **Motion:** a `motion-safe` fade/scale-in using `@starting-style` (optional).

### Attribution footer
- **Verse (picked at random):** Ecclesiastes 5:1, "Guard your steps when you go to the house of God. To draw near to listen is better than to offer the sacrifice of fools, for they do not know that they do evil."
- **Structure:** `Footer.tsx` renders `<footer className="attribution">` after `<main>` and the controls bar: "Challenge by Frontend Mentor. Coded by joseriosdev | Ecclesiastes 5:1". Three links, all `target="_blank" rel="noopener"`: `https://www.frontendmentor.io?ref=challenge`, `https://joseriosdev.github.io/`, and `https://www.biblegateway.com/passage/?search=Ecclesiastes%205%3A1&version=ESV` with `className="verse"` holding `<span className="verse-tip">“Guard your steps when you go to the house of God. To draw near to listen is better than to offer the sacrifice of fools, for they do not know that they do evil.”</span>`.
- **Styles:** `pb-4 text-center text-[0.6875rem] text-white/70`, links `text-white underline underline-offset-2 hover:text-gold-500`, `focus-visible` outline white. The tooltip CSS from the create-spec skill goes in `src/index.css` (global, after the Tailwind import, unlayered), unchanged.

## 9. Behavior & logic
- **Types (`rules.ts`):**
  ```ts
  export type Mode = 'original' | 'bonus';
  export type Choice = 'rock' | 'paper' | 'scissors' | 'lizard' | 'spock';
  export type Outcome = 'win' | 'lose' | 'draw';
  ```
- **Rules table (`rules.ts`):** one source of truth for both games:
  ```ts
  export const BEATS: Record<Choice, readonly Choice[]> = {
    scissors: ['paper', 'lizard'],
    paper: ['rock', 'spock'],
    rock: ['lizard', 'scissors'],
    lizard: ['spock', 'paper'],
    spock: ['scissors', 'rock'],
  };
  export const CHOICES: Record<Mode, readonly Choice[]> = {
    original: ['paper', 'scissors', 'rock'],                  // board order: top-left, top-right, bottom
    bonus: ['scissors', 'paper', 'rock', 'lizard', 'spock'],  // clockwise from the top
  };
  ```
  In the original game only rock/paper/scissors can be picked, so the extra rows never apply.
- **Pure functions** (what the unit tests cover):
  - `getOutcome(player: Choice, house: Choice): Outcome`: `'draw'` if equal, `'win'` if `BEATS[player]` includes `house`, else `'lose'`.
  - `scoreDelta(outcome: Outcome): number`: `win` → `1`, `lose` → `-1`, `draw` → `0`.
  - `pickHouseChoice(mode: Mode, random: () => number = Math.random): Choice`: `CHOICES[mode][Math.floor(random() * CHOICES[mode].length)]`, with the index clamped to the last item (guards a `random()` of exactly 1 from a test stub).
  - `gameReducer(state: GameState, action: GameAction): GameState`.
- **State (`game.ts`):**
  ```ts
  export type Phase = 'pick' | 'waiting' | 'revealed' | 'result';
  export interface GameState {
    mode: Mode;
    scores: Record<Mode, number>;
    phase: Phase;
    player: Choice | null;
    house: Choice | null;
    outcome: Outcome | null;
  }
  export type GameAction =
    | { type: 'pick'; player: Choice; house: Choice }
    | { type: 'reveal' }
    | { type: 'finish' }
    | { type: 'playAgain' }
    | { type: 'setMode'; mode: Mode };
  export const initialState: GameState = { mode: 'original', scores: { original: 0, bonus: 0 }, phase: 'pick', player: null, house: null, outcome: null };
  ```
- **Reducer transitions** (any action in another phase returns the same `state` object, unchanged):

  | Action | Valid in phase | New state |
  | --- | --- | --- |
  | `pick` | `pick` (and `player` / `house` must be in `CHOICES[mode]`) | phase `waiting`, `player`, `house` set |
  | `reveal` | `waiting` | phase `revealed` |
  | `finish` | `revealed` | phase `result`, `outcome = getOutcome(player, house)`, `scores[mode] += scoreDelta(outcome)` |
  | `playAgain` | `result` | phase `pick`, `player` / `house` / `outcome` back to `null`, scores kept |
  | `setMode` | `pick` | `mode` changed (scores untouched; the header shows `scores[mode]`) |

- **Timers (`useRoundTimers.ts`):**
  ```ts
  useEffect(() => {
    if (phase === 'waiting') { const id = setTimeout(() => dispatch({ type: 'reveal' }), 800); return () => clearTimeout(id); }
    if (phase === 'revealed') { const id = setTimeout(() => dispatch({ type: 'finish' }), 600); return () => clearTimeout(id); }
  }, [phase, dispatch]);
  ```
  The delays are game pacing, not decoration, so they stay with reduced motion; only the animations are removed.
- **Live region text** (`App`): phase `waiting` → "You picked Paper. The house is picking…"; `revealed` → "The house picked Rock."; `result` → "You win. Score 13." / "You lose. Score 11." / "Draw. Score 12."; `pick` → empty. `setMode` → "Bonus mode on: rock, paper, scissors, lizard, Spock." / "Bonus mode off."
- **Score display:** `Header` receives `state.scores[state.mode]`.
- **No persistence:** nothing is read from or written to storage.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `logo.svg` | `src/assets/images/` | `Header` (original) | imported |
| `logo-bonus.svg` | `src/assets/images/` | `Header` (bonus) | imported |
| `icon-rock.svg`, `icon-paper.svg`, `icon-scissors.svg`, `icon-lizard.svg`, `icon-spock.svg` | `src/assets/images/` | `chipStyles.ts` → `Chip` | `alt=""`, the chip has the label |
| `bg-triangle.svg` | `src/assets/images/` | `Board` (original) | decorative, `alt=""` |
| `bg-pentagon.svg` | `src/assets/images/` | `Board` (bonus) | decorative, `alt=""` |
| `image-rules.svg` | `src/assets/images/` | `RulesDialog` (original) | alt text lists the rules |
| `image-rules-bonus.svg` | `src/assets/images/` | `RulesDialog` (bonus) | alt text lists the ten rules |
| `icon-close.svg` | `src/assets/images/` | `RulesDialog` | `alt=""`, the button has `aria-label` |
| `favicon-32x32.png` | `public/` | `index.html` | `./favicon-32x32.png` |
| Barlow Semi Condensed 600/700 | Google Fonts CDN | `index.html` | not self-hosted |
| `design/**`, `preview.jpg`, `index.html`, `README*.md`, `style-guide.md`, `AGENTS.md`, `CLAUDE.md`, starter `.gitignore` | not copied | n/a | reference only |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Files: `src/lib/*.test.ts`, `tests/e2e/game.spec.ts`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `getOutcome` | original game: `('paper','rock')`, `('rock','paper')`, `('scissors','paper')`, `('rock','rock')` | `'win'`, `'lose'`, `'win'`, `'draw'` |
| 2 | `getOutcome` | the brief's ten bonus rules as a table (`test.each`): each `[winner, loser]` pair, both ways | `getOutcome(winner, loser) === 'win'` and `getOutcome(loser, winner) === 'lose'` for all ten |
| 3 | `BEATS` / `CHOICES` | for each mode, every pair of distinct choices in `CHOICES[mode]` | exactly one of the two beats the other (no gaps or contradictions in the table) |
| 4 | `pickHouseChoice` | `('original', () => 0)`, `('original', () => 0.99)`, `('bonus', () => 0.5)`, `('original', () => 1)`; 100 calls with `Math.random` in original | `'paper'`, `'rock'`, `'rock'`, `'rock'` (clamped); never `'lizard'` or `'spock'` |
| 5 | `gameReducer` | from `initialState`: `pick` paper vs rock → `reveal` → `finish` | phase `result`, outcome `'win'`, `scores.original === 1`, `scores.bonus === 0` |
| 6 | `gameReducer` | `pick` rock vs paper → `reveal` → `finish` → `playAgain`; then a draw round | after the loss `scores.original === -1`; after `playAgain` phase `pick`, `player`/`house`/`outcome` null, score kept; the draw leaves it at `-1` |
| 7 | `gameReducer` | `setMode('bonus')` in phase `waiting`; `finish` in phase `pick`; `pick` with `'lizard'` in original mode; `setMode('bonus')` in phase `pick` | the first three return the same state object (`toBe`); the last switches mode with both scores unchanged |

### Browser tests (1-3)
Every test fixes the house's pick with `page.addInitScript(() => { Math.random = () => 0.99; })`, so the house picks the **last** choice: Rock in the original game, Spock in the bonus game.

| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Play and win an original round | `goto('/')`; click the "Paper" button; wait; click "Play again" | Score shows `0` before. After the click: "You picked" and "The house picked" are visible and the house slot is empty; then the house chip "Rock" appears; then "YOU WIN" and the score `1`; "Play again" is focused. After Play again: the three choice buttons are back and the score is still `1` |
| 2 | Bonus game, separate scores and the rules modal | `goto('/')`; click the "Bonus" switch; play "Lizard" (beats Spock); "Play again"; click "Rules"; press `Escape`; click the "Bonus" switch again | After the switch: `aria-checked="true"`, five choice buttons, the logo's alt is "Rock, Paper, Scissors, Lizard, Spock". Round: "YOU WIN", score `1`. Rules: the dialog is open and shows the image whose alt mentions "Lizard"; after Escape it is closed and focus is on "Rules". Switch off: three buttons, score `0` (the original game's own score) |
| 3 | Lose on mobile, no horizontal scroll, no persistence | `page.setViewportSize({ width: 375, height: 812 })`; `goto('/')`; click "Scissors"; wait for the result; `page.reload()` | "YOU LOSE" and the score `-1`; the "Bonus" switch is disabled during the round; `document.documentElement.scrollWidth <= 375` on the board and on the result screen (the glow rings don't cause scroll); after reload the score is `0` |

## 12. Accessibility
- **Landmarks:** `<header>`, `<main>`, `<footer>`; the dialog is labelled by its title.
- **Headings:** `<h1>` is the logo image with the game name as alt; `<h2 className="sr-only">` in main ("Pick your move" / "Round"); `<h2>` "Rules" in the dialog.
- **Images:** logo alt = game name; chip icons `alt=""` (the button or `role="img"` wrapper carries the label); board backgrounds `alt=""`; rules image alt lists the rules in words; close icon `alt=""` with `aria-label="Close rules"` on its button.
- **Choices:** real `<button>`s with `aria-label` "Paper" / "Scissors" / "Rock" / "Lizard" / "Spock", reachable with Tab in board order; the board is a `<ul>` so screen readers announce "list, 3 items".
- **Round:** focus moves to the round container on pick and to Play again on the result (section 8); the `role="status"` live region announces the house's pick and the result with the new score. The visible result text is not the only signal (the glow is decorative).
- **Bonus switch:** `role="switch"` with `aria-checked`, visible text "Bonus"; disabled (native `disabled`) during a round, so it's skipped by Tab then.
- **Dialog:** native `<dialog>` + `showModal()`: focus is trapped inside, Escape closes, focus returns to Rules, the page behind is inert.
- **Focus:** `@layer base { :focus-visible { outline: 3px solid var(--color-white); outline-offset: 4px; } }`; inside the white dialog the close button uses `focus-visible:outline-navy-900`. Programmatic focus on the round container shows no outline (`focus:outline-none` with `tabIndex={-1}`).
- **Contrast:** white on the dark gradient ≈ 13:1; navy-900 on white ≈ 9:1; blue-700 "SCORE" on white ≈ 6.6:1; Play again hover red-600 on white ≈ 4.7:1. Footer text `white/70` on the gradient stays above 4.5:1.
- **Motion:** the house chip entrance, result fade, round spread, score pop, chip hover lift and dialog animation are all `motion-safe:`; the round's pacing timers are kept.
- **Zoom / reflow:** works at 320px wide and at 200% zoom without horizontal scroll.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `advanced` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab:
```json
{
  "url": "./advanced/rock-paper-scissors/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/fnzuxyyl1wwyscqgaiyc.jpg",
  "name": "Rock, Paper, Scissors",
  "title": "REACT - TS - TAILWIND",
  "subtitle": ""
}
```
And a matching row at the top of the Advanced table in the root `README.md`:
```markdown
| Rock, Paper, Scissors | React · TypeScript · Tailwind | [Code](docs/advanced/rock-paper-scissors/) · [Live](https://josechallenges.netlify.app/advanced/rock-paper-scissors/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches the mobile designs at 375px and the desktop designs at 1366px (board, steps 2-4 win and lose, rules modal) in both the original and the bonus game
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px), including the result screen with the glow
- [ ] All interactive states implemented (chip hover/focus/active, Play again hover, Rules and Bonus hover/focus, Bonus disabled mid-round, close icon hover)
- [ ] Attribution footer shows Ecclesiastes 5:1, its three links work and hovering or focusing the verse shows its text
- [ ] All user stories in section 3 work: win +1, lose -1, draw 0, separate score per mode, Play again keeps the score, rules modal opens and closes four ways
- [ ] Accessible: keyboard operable, visible focus, focus moves on pick and result, the live region announces the house's pick and the result, valid semantic HTML
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (lint and type check clean, the build has no errors)
- [ ] Works when served with `npx serve docs` from its sub-path `/advanced/rock-paper-scissors/dist/`, no broken asset paths (logos, icons, backgrounds, rules images, favicon)
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); the JSON config files are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in the Advanced tab) and README updated

## 15. Assumptions
1. **Bonus switch placement and look:** not in the designs. An outlined button like Rules, with the text "BONUS" and a small on/off dot; bottom-left on desktop (mirroring Rules), next to Rules on mobile.
2. **Switching mid-round:** not allowed; the switch is disabled until the round ends with Play again.
3. **Default mode:** original.
4. **Draw:** the designs show no draw. The text is "DRAW", no glow on either chip, score unchanged.
5. **Negative score:** allowed (the brief says a loss removes a point; no floor at 0).
6. **Timing:** house reveal after 800ms, result 600ms later (the designs show steps 2 and 3 but no durations).
7. **Hover states:** the starter has no active-states design. Chips get a faint white halo and slight lift, Play again turns its text red, Rules and Bonus fill white with navy text, the close icon darkens.
8. **Tablet:** no tablet design; at 768px the header and board use the desktop sizes, while the round keeps the result below the chips until 1024px (section 7).
9. **Winner glow size:** three rings estimated from the step-4 designs and scaled from the chip size.
10. **Rules dialog on mobile:** full screen as in the design; the page behind doesn't show.
11. **Score animation:** a small pop when it changes, not in the designs, motion-safe only.

## 16. Implementation plan
Tickets: 1 · single ticket (one screen; the round flow, modal and modes all live on it and fit in 8 steps). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Rock, Paper, Scissors (original and bonus) with rules modal
- **Done when:** every user story in section 3 works; all 7 unit tests and 3 browser tests pass; every acceptance criterion in section 14 is checked; the showcase card and README row are added.
- **Depends on:** none
- **Branch:** `feature/rock-paper-scissors`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `rock paper scissors: scaffold react ts with tailwind, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts`, `tsconfig.node.json`, `package.json`, `.oxlintrc.json`, `playwright.config.ts`, `index.html` (fonts, meta, favicon), `public/favicon-32x32.png`, `src/assets/images/*.svg`, root `.gitignore` | `npm run dev` shows an empty page with no console errors and the favicon; `npm run build` writes `dist/index.html`; `npm run lint` and `npm run typecheck` clean; the four `git check-ignore` checks print the expected rules |
| T1.2 | `rock paper scissors: rules table, outcome, house pick and game reducer with unit tests` | `src/lib/rules.ts`, `game.ts`, `rules.test.ts`, `game.test.ts` | `npm run test:run` passes unit tests 1-7; `npm run typecheck` clean |
| T1.3 | `rock paper scissors: theme tokens, page layout, header with score and attribution footer` | `src/index.css` (`@theme`, base, tooltip), `App.tsx` (reducer wired, layout), `Header.tsx`, `Footer.tsx` | the radial background, header and score box match the designs at 375 and 1366px; the logo has the right alt; hovering or focusing "Ecclesiastes 5:1" shows the verse tooltip; `bg-red-500` from Tailwind's default palette generates nothing (custom palette only) |
| T1.4 | `rock paper scissors: choice chip, triangle and pentagon boards and bonus switch` | `chipStyles.ts`, `Chip.tsx`, `Board.tsx`, `Controls.tsx` (Bonus switch + Rules button, Rules not wired yet), `index.css` (`chip-ring`) | both boards match the step-1 designs at 375 and 1366px; the Bonus switch swaps board, logo and score; chip hover/focus/active states work; Tab walks the chips in board order |
| T1.5 | `rock paper scissors: round flow with house reveal, result, score and play again` | `Round.tsx`, `useRoundTimers.ts`, `App.tsx` (live region, focus), `index.css` (`winner-glow`) | a round shows steps 2, 3 and 4 as in the designs (win and lose, mobile and desktop), the score changes by ±1 (0 on a draw), the winner glows, Play again keeps the score, focus lands on Play again, the Bonus switch is disabled mid-round, a screen reader (or the Accessibility pane) reads the live text |
| T1.6 | `rock paper scissors: rules dialog for both games` | `RulesDialog.tsx`, `Controls.tsx`, `App.tsx` | Rules opens the dialog with the current mode's image; it closes with the X, Escape and a backdrop click; focus returns to Rules; full screen at 375px, centered card at 768px+ |
| T1.7 | `rock paper scissors: responsive, motion and accessibility polish, playwright tests` | components touched for fixes, `tests/e2e/game.spec.ts` | 320 / 375 / 768 / 1024 / 1366 / 1920px without horizontal scroll (including the glow); keyboard-only game in both modes; reduced motion removes the animations but keeps the pacing; `npm run test:e2e` passes tests 1-3 |
| T1.8 | `rock paper scissors: build, showcase card and readme row` | `dist/`, `docs/assets/rawProjectsData.json`, `README.md` | `npm run build` clean; `npx serve docs` → the card is first in the Advanced tab and opens `/advanced/rock-paper-scissors/dist/`, where a full round in both modes works with every image loading |
