# intermediate_calculator_app

> Frontend Mentor challenge · Level: **Intermediate** · Tech: **Angular (TypeScript, plain CSS)** · Category: **Build step**

## 1. Overview
A calculator with three color themes. The screen shows the current number, formatted with thousands separators (`399,981`). The keypad has digits, `.`, the four operators, `DEL` (delete the last character), `RESET` (clear everything) and `=`. Expressions follow **operator precedence**: `2 + 3 x 4 =` gives `14`. A three-position switch in the header changes the theme (1 navy, 2 light gray, 3 dark purple). The first theme comes from the system's `prefers-color-scheme`; any change the user makes is saved in `localStorage` and restored on the next visit. The calculator also works from the physical keyboard.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-6): scaffold the Angular app, install the test and lint tools, download Chromium. This happens once; afterwards every command works from a known, reproducible setup.
2. **Develop** (rows 7-8): generate components with the CLI and run `npm start` for live reload. The CLI keeps file names and wiring consistent, so you spend your time on the logic.
3. **Test** (rows 9-10, 12): lint, then unit-test the pure calculator logic while you write it, then run the Playwright tests against the real build once the UI works. Lint and unit tests are fast and catch mistakes early; browser tests show the pieces work together.
4. **Build** (row 11): a production build into `dist/` with a relative base href. It is the only thing Netlify serves, so it gets committed.
5. **Verify** (rows 13-14): serve the whole `docs/` folder and open the card's sub-path, then check that `.gitignore` commits exactly what it should.

### Data flow
`button click / keydown → CalculatorStore.press(key) → press(state, key) (pure) → state signal → computed display signals → Display component`.
`theme radio change → ThemeService.theme signal → effect: <html data-theme="n"> + localStorage → CSS custom properties repaint every component`.
On load: `localStorage['calc-theme'] ?? prefers-color-scheme → ThemeService.theme`.

### Patterns used
- **Reducer (pure state transition)**: `press(state, key)` returns a new state for every key; no DOM, no Angular, so it can be unit tested.
- **Tokenize + evaluate with precedence**: the expression is a token list; `evaluate()` reduces `x` and `/` first, then `+` and `-`.
- **Signal store in a service**: `CalculatorStore` holds one `signal<CalcState>`; components read `computed` values and call `press()`.
- **Presentational vs container components**: `KeyButton` and `Display` only receive inputs and emit outputs; `Keypad` and `App` talk to the store.
- **Data-driven template**: the 18 keys are a `KEYS` constant rendered with `@for`, not 18 hand-written buttons.
- **Theming with CSS custom properties**: one `data-theme` attribute swaps every color; no component knows which theme is active.
- **Adapter for input**: `keyFromKeyboard(event.key)` maps keyboard keys onto the same `Key` type the buttons use, so there is one code path.

### Things to practise
- Angular standalone components with signal `input()` / `output()`, `computed()` and `effect()`.
- Host listeners (`host: { '(document:keydown)': ... }`) instead of `addEventListener`.
- Writing the logic test-first: the 7 unit tests in section 11 describe the behavior before the UI exists.

## 3. User stories
- [ ] Users should be able to see the size of the elements adjust based on their device's screen size (320px up to large screens)
- [ ] Users should be able to perform mathematical operations like addition, subtraction, multiplication and division, with `x` and `/` evaluated before `+` and `-`
- [ ] Users should be able to adjust the color theme based on their preference (themes 1, 2, 3)
- [ ] **Bonus**: Users should have their initial theme picked from `prefers-color-scheme`, and any later change saved in the browser
- [ ] (implied) Users should be able to delete the last character with `DEL` and clear everything with `RESET`
- [ ] (decided) Users should be able to use the physical keyboard: digits, `.`, `+ - * /`, `Enter`/`=`, `Backspace`, `Escape`
- [ ] (implied) Users should see hover, active and focus-visible states for every key and the theme switch
- [ ] (implied) Users should see a clear message when dividing by zero, instead of `Infinity` or `NaN`

## 4. Tech stack & project setup
- **Tech:** Angular (latest CLI, v21+), TypeScript, standalone components, signals (`signal`, `computed`, `effect`, `input`, `output`), zoneless change detection (the CLI default). No UI library, no state library, no RxJS needed. Plain CSS.
- **Decisions:**
  - **Math logic:** operator precedence (`2 + 3 x 4 = 14`), done by a hand-written token evaluator. Never `eval()` or `new Function()`.
  - **Styling:** plain CSS (`--style=css`). Global `src/styles.css` holds the reset, base styles and the three themes as custom properties on `:root[data-theme="1|2|3"]`; each component's own `.css` uses the semantic variables only.
  - **Theme toggle:** a radio group: `<fieldset>` with three visually hidden `<input type="radio" name="theme">` and their labels `1 2 3`; the visible track and thumb are styled, and the thumb moves to the checked position.
  - **Keyboard input:** yes, through a host `keydown` listener on `App`.
- **Source location:** `docs/intermediate/calculator-app/`
- **Deploy location:** `docs/intermediate/calculator-app/dist/` (committed), live at `/intermediate/calculator-app/dist/`. Opening `/intermediate/calculator-app/` itself shows nothing useful; that is expected.
- **File structure:**
  ```
  docs/intermediate/calculator-app/
  ├── angular.json               # outputPath changed to dist/ (see Config)
  ├── package.json               # scripts: start, build, test, test:e2e, lint
  ├── package-lock.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.spec.json
  ├── .oxlintrc.json             # Oxlint config
  ├── .editorconfig              # kept from the scaffold
  ├── playwright.config.ts       # testDir tests/e2e, chromium, webServer on 4273
  ├── public/
  │   └── favicon-32x32.png      # from the starter (replaces the CLI's favicon.ico)
  ├── src/
  │   ├── index.html             # <title>, favicon link, League Spartan font links
  │   ├── main.ts                # bootstrapApplication(App, appConfig)
  │   ├── styles.css             # reset, theme tokens, base, .visually-hidden, reduced motion
  │   └── app/
  │       ├── app.ts             # shell; host keydown listener → store.press()
  │       ├── app.html           # <main>: header + display + keypad
  │       ├── app.css            # page centering, container width, media queries
  │       ├── app.config.ts      # providers (zoneless, from the CLI)
  │       ├── core/
  │       │   ├── calculator.logic.ts       # PURE: types, KEYS, press(), evaluate(), formatNumber(), keyFromKeyboard()
  │       │   ├── calculator.logic.spec.ts  # the 7 unit tests
  │       │   ├── calculator.store.ts       # @Injectable: state signal, display computeds, press()
  │       │   └── theme.service.ts          # @Injectable: theme signal, initial value, effect to DOM + localStorage
  │       └── components/
  │           ├── theme-toggle/  # theme-toggle.ts/.html/.css: radio group 1-2-3
  │           ├── display/       # display.ts/.html/.css: expression line + main number
  │           ├── keypad/        # keypad.ts/.html/.css: grid, @for over KEYS
  │           └── key-button/    # key-button.ts/.html/.css: one key, inputs + output
  ├── tests/
  │   └── e2e/
  │       └── calculator.spec.ts # the Playwright tests
  └── dist/                      # build output (committed)
  ```
- **Config:**
  - `angular.json` → `projects.calculator-app.architect.build.options.outputPath`: `{ "base": "dist", "browser": "" }`, so the files land directly in `dist/` (not `dist/calculator-app/browser/`).
  - Relative base href: set the build script to `"build": "ng build --base-href ./"` (or `"baseHref": "./"` in the same build options), so the hashed JS/CSS load from `/intermediate/calculator-app/dist/`.
  - The app has no router, so the relative base href has no routing side effects.
  - Unit tests: the CLI's `ng test` only picks up `src/**/*.spec.ts`, so the Playwright files in `tests/e2e/` never run in it (and vice versa: Playwright's `testDir` is `tests/e2e`).
  - `package.json` scripts: `"start": "ng serve"`, `"build": "ng build --base-href ./"`, `"test": "ng test --watch=false"`, `"test:e2e": "playwright test"`, `"lint": "oxlint"`.
  - `.oxlintrc.json`: `"plugins": ["typescript", "import"]`, `"ignorePatterns": ["dist/**", ".angular/**", "test-results/**", "playwright-report/**"]`.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4273'`, `webServer: { command: 'npm run build && npx serve dist -l 4273', url: 'http://localhost:4273', reuseExistingServer: !process.env.CI }`. Port 4273 rather than 4173, because a showcase server (`npx serve docs -l 4173`) may already be running and would be reused by mistake.
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `/dist`); all rules live in the root `.gitignore`.
  - Delete the generated `README.md`, `.vscode/` folder and `public/favicon.ico`.
  - Replace the demo content of `app.html` and `app.css` (the Angular welcome page) with the real shell.
  - Delete `src/app/app.spec.ts` (it tests the demo title and would count against the 7 unit tests).
  - Generate components with `--skip-tests`, so the CLI doesn't create a `.spec.ts` per component.
- **Assets:** static files go in `public/` and are copied as-is to the root of `dist/`. Copy the starter's `images/favicon-32x32.png` to `public/favicon-32x32.png` and link it from `src/index.html` with a relative `href="favicon-32x32.png"`. The font comes from Google Fonts (link tags in `src/index.html`). The design has no other images: the keys and switch are CSS only.
- **.gitignore rules** (add to the root `.gitignore`; the Playwright report folders are already there):
  ```gitignore
  # calculator-app (Angular): keep config, build output in dist/ is committed
  !docs/intermediate/calculator-app/package.json
  !docs/intermediate/calculator-app/package-lock.json
  !docs/intermediate/calculator-app/angular.json
  !docs/intermediate/calculator-app/tsconfig*.json
  !docs/intermediate/calculator-app/.oxlintrc.json
  # Angular CLI build cache, at any depth
  .angular/
  ```
  Verify from the repo root (read the printed rule: `!` means the file is committed; the exit code is 0 either way):
  - `git check-ignore -v --no-index docs/intermediate/calculator-app/angular.json` → prints the `!docs/intermediate/calculator-app/angular.json` rule.
  - `git check-ignore -v --no-index docs/intermediate/calculator-app/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/intermediate/calculator-app/dist/index.html` → prints nothing (not ignored, so it is committed).
  - `git check-ignore -v --no-index docs/intermediate/calculator-app/.angular/cache/x` → prints `.angular/` (ignored).

## 5. Commands
Node.js 24 LTS assumed (any version the current Angular CLI supports).

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npx @angular/cli@latest new calculator-app --style=css --ssr=false --skip-git --ai-config=none` | `docs/intermediate/` | Scaffolds the Angular app with plain CSS. `--ssr=false` because Netlify serves static files; `--skip-git` because it lives inside this repo; `--ai-config=none` skips the AI-tools prompt (drop the flag if your CLI version doesn't know it). Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/intermediate/calculator-app/` | Installs the dependencies into `node_modules/` (git-ignored). The CLI usually ran it already; harmless to repeat. |
| 3 | `npm install -D @playwright/test serve oxlint` | `docs/intermediate/calculator-app/` | Installs Playwright (browser tests), `serve` (static server for the built `dist/`) and Oxlint (the linter). |
| 4 | `npx oxlint --init` | `docs/intermediate/calculator-app/` | Creates `.oxlintrc.json`; then add the plugins and `ignorePatterns` from section 4 and the `"lint": "oxlint"` script. |
| 5 | `npx playwright install chromium` | `docs/intermediate/calculator-app/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 6 | Edit `angular.json` and `package.json` scripts | `docs/intermediate/calculator-app/` | Sets `outputPath` to `dist/` and the scripts from section 4 (not a command, but it must happen before the first build). |
| 7 | `npx ng generate component components/theme-toggle --skip-tests` (same for `display`, `keypad`, `key-button`) | `docs/intermediate/calculator-app/` | Creates each component's `.ts`, `.html` and `.css` under `src/app/components/`. Also `npx ng generate service core/calculator.store --skip-tests` and `npx ng generate service core/theme --skip-tests` for the two services (rename the files to match section 4 if the CLI names them differently). |
| 8 | `npm start` | `docs/intermediate/calculator-app/` | Runs `ng serve`: dev server with live reload at `http://localhost:4200`. |
| 9 | `npm run lint` | `docs/intermediate/calculator-app/` | Runs Oxlint over the TypeScript files and reports likely bugs (unused variables, unreachable code). |
| 10 | `npm test` | `docs/intermediate/calculator-app/` | Runs `ng test --watch=false`: the unit tests in `src/**/*.spec.ts`, once, with the runner the CLI set up (Vitest in current Angular). `npx ng test` keeps watching while you code. |
| 11 | `npm run build` | `docs/intermediate/calculator-app/` | Runs `ng build --base-href ./`: production build into `dist/`, minified, hashed file names and a relative base href. This is what gets deployed and committed. |
| 12 | `npm run test:e2e` | `docs/intermediate/calculator-app/` | Runs `playwright test`: builds, serves `dist/` on port 4273 and runs the browser tests in Chromium. |
| 13 | `npx serve docs` | repo root | Serves the whole showcase; open `/intermediate/calculator-app/dist/` (and the card on the Intermediate tab) to check it works from its sub-path, as on Netlify. |
| 14 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path; run it for the four paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Themes are set on `:root` (theme 1, the default) and overridden on `:root[data-theme="2"]` and `:root[data-theme="3"]`. Components use only the semantic names. Hover colors are not in the style guide; they are estimated from `active-states-theme-*.jpg`.

| Token (CSS variable) | Theme 1 (navy) | Theme 2 (light) | Theme 3 (purple) | Usage |
| --- | --- | --- | --- | --- |
| `--color-bg-main` | hsl(222, 26%, 31%) | hsl(0, 0%, 90%) | hsl(268, 75%, 9%) | page background |
| `--color-bg-keypad` | hsl(223, 31%, 20%) | hsl(0, 5%, 81%) | hsl(268, 71%, 12%) | keypad panel, toggle track |
| `--color-bg-screen` | hsl(224, 36%, 15%) | hsl(0, 0%, 93%) | hsl(268, 71%, 12%) | screen |
| `--color-text-header` | hsl(0, 0%, 100%) | hsl(60, 10%, 19%) | hsl(52, 100%, 62%) | `calc`, `THEME`, `1 2 3` |
| `--color-text-screen` | hsl(0, 0%, 100%) | hsl(60, 10%, 19%) | hsl(52, 100%, 62%) | numbers on the screen |
| `--color-key-bg` | hsl(0, 0%, 90%) | hsl(0, 0%, 90%) | hsl(268, 47%, 21%) | digit/operator keys |
| `--color-key-shadow` | hsl(28, 16%, 65%) | hsl(35, 11%, 61%) | hsl(290, 70%, 36%) | their bottom edge |
| `--color-key-text` | hsl(221, 14%, 31%) | hsl(60, 10%, 19%) | hsl(52, 100%, 62%) | their label |
| `--color-key-hover` | hsl(0, 0%, 100%) | hsl(0, 0%, 100%) | hsl(268, 55%, 44%) | their hover |
| `--color-accent-bg` | hsl(225, 21%, 49%) | hsl(185, 42%, 37%) | hsl(281, 89%, 26%) | `DEL`, `RESET` |
| `--color-accent-shadow` | hsl(224, 28%, 35%) | hsl(185, 58%, 25%) | hsl(285, 91%, 52%) | their bottom edge |
| `--color-accent-text` | hsl(0, 0%, 100%) | hsl(0, 0%, 100%) | hsl(0, 0%, 100%) | their label |
| `--color-accent-hover` | hsl(224, 51%, 76%) | hsl(185, 41%, 56%) | hsl(281, 61%, 44%) | their hover |
| `--color-primary-bg` | hsl(6, 63%, 50%) | hsl(25, 98%, 40%) | hsl(176, 100%, 44%) | `=` key, toggle thumb |
| `--color-primary-shadow` | hsl(6, 70%, 34%) | hsl(25, 99%, 27%) | hsl(177, 92%, 70%) | `=` bottom edge |
| `--color-primary-text` | hsl(0, 0%, 100%) | hsl(0, 0%, 100%) | hsl(198, 20%, 13%) | `=` label |
| `--color-primary-hover` | hsl(6, 93%, 67%) | hsl(25, 100%, 61%) | hsl(177, 100%, 79%) | `=` and thumb hover |

Also `color-scheme: dark` on themes 1 and 3 and `color-scheme: light` on theme 2, so native form bits and scrollbars match.

### Typography
| Token | Value |
| --- | --- |
| Font family | `'League Spartan', Arial, sans-serif` from Google Fonts: `https://fonts.googleapis.com/css2?family=League+Spartan:wght@700&display=swap` (plus the two `preconnect` links) |
| Weights | 700 only (set `font-weight: 700` on `body`) |
| Key labels (digits, operators) | 32px / `2rem` (style guide body size), all breakpoints |
| `DEL`, `RESET`, `=` labels | 20px mobile, 28px desktop (`=` keeps 20px on mobile, ~28px desktop), uppercase |
| Screen number | 40px mobile, 56px desktop; letter-spacing ~ -0.67px; shrinks for long numbers (section 9) |
| `calc` title | 32px, letter-spacing ~ -0.5px |
| `THEME` label, `1 2 3` | 12px, letter-spacing 1px, uppercase |
| Expression line (screen, above the number) | 16px mobile, 20px desktop, 70% opacity (assumption, section 15) |

### Spacing & radius
- Spacing scale: `0.5rem`, `0.75rem`, `1rem`, `1.5rem`, `2rem`.
- Radius: screen and keypad panel `10px`; keys `5px` mobile, `10px` desktop; toggle track `13px` (pill); thumb `50%`.
- Key 3D edge: `box-shadow: inset 0 -4px 0 var(--color-key-shadow)` (the shadow sits inside the key's height, so the grid rows stay equal). Same with the accent and primary shadow tokens.
- Toggle: track `71 x 26px`, thumb `16px` with `5px` inset; the `1 2 3` labels sit above the track, each centered over one thumb position.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries live in: `src/styles.css` (root font sizes for the screen number if shared) and each component's own `.css` (Angular component styles are scoped, so each component keeps its own breakpoint rules). One breakpoint is enough: the desktop design is the same column, just bigger.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Container full width with `24px` side padding (`327px` wide at 375px). Header: `calc` left, `THEME` + switch right, `~32px` from the top. Screen `88px` tall, `24px` padding, number `40px` right-aligned. Keypad panel `24px` padding; 4-column grid, column gap `13px`, row gap `17px`; keys `64px` tall (`~60px` wide at 375px, they stretch with `1fr`). `RESET` and `=` span 2 columns each. Gaps between header, screen and keypad `24px`. |
| Desktop | `@media (min-width: 48rem)` (768px), checked against the `1440px` design | Container `max-width: 540px` (`33.75rem`), centered horizontally, and vertically when the viewport is tall enough (`min-height: 100dvh; display: grid; place-content: center` on the page, with `~5.5rem` top/bottom padding as a floor). Screen `128px` tall, `32px` padding, number `56px`. Keypad panel `32px` padding; column gap `25px`, row gap `24px`; keys `64px` tall (`~101px` wide); `DEL`/`RESET`/`=` labels `28px`; key radius `10px`. Gaps between header, screen and keypad `24px` and `32px`. |

- At 320px the mobile layout must still fit: the grid uses `1fr` columns, so keys shrink to ~50px wide; the screen number shrinks for long values (section 9) so nothing overflows horizontally.
- Above 1440px nothing changes: the 540px card stays centered.
- Hover styles go inside `@media (hover: hover)`, so touch devices don't get stuck hover colors.

## 8. Components
### App (`app.ts/.html/.css`)
- **Purpose:** page shell; owns the keyboard listener.
- **Structure:** `<main class="calculator">` containing `<header>` (`<h1>calc</h1>` + `<app-theme-toggle>`), `<app-display>` and `<app-keypad>`. Metadata: `host: { '(document:keydown)': 'onKeydown($event)' }`. `onKeydown` calls `keyFromKeyboard(event.key)`; if it returns a key, `event.preventDefault()` (so `/` doesn't open Firefox quick-find and `Backspace` doesn't navigate) and `store.press(key)`. Ignore the event when `event.ctrlKey || event.metaKey || event.altKey`, and when the target is one of the theme radios (arrow/space belong to them). Let `Enter` on a focused key button work natively, and don't also handle it from the listener (check `event.target` is not a `button`), so `=` isn't pressed twice.
- **Content:** `calc`.
- **States:** none.
- **Responsive notes:** container widths and vertical centering (section 7).

### ThemeToggle (`components/theme-toggle/`)
- **Purpose:** choose theme 1, 2 or 3.
- **Structure:** `<fieldset class="theme-toggle">` with `<legend>THEME</legend>` placed visually to the left of the track (legends are awkward to position: use `display: contents` on the fieldset with a grid wrapper, or a `<span aria-hidden="true">THEME</span>` plus a visually hidden legend). Inside the track, three `<label>` elements, each wrapping a visually hidden `<input type="radio" name="theme" [value]="n">` and the number `n` shown above its position. The thumb is a single `<span class="thumb" aria-hidden="true">` positioned with `transform: translateX(calc((var(--pos) - 1) * 100%))`-style math from the active theme. Inject `ThemeService`; `[checked]="theme.theme() === n"`, `(change)="theme.set(n)"`. Labels get `aria-label` / visually hidden text "Theme 1" etc. if the plain numbers are too terse.
- **Content:** `THEME`, `1`, `2`, `3`.
- **States:** default; hover (thumb uses `--color-primary-hover`, cursor pointer on the track); focus-visible (outline around the track when any radio has `:focus-visible`, using `:has()`); checked moves the thumb with a `transform` transition (`150ms`, removed under `prefers-reduced-motion`).
- **Responsive notes:** same size at every breakpoint.

### Display (`components/display/`)
- **Purpose:** show the current input or result.
- **Structure:** `<section class="screen" aria-label="Calculator display">` with a small `<p class="expression">` (the pending expression, e.g. `12 + 3 x`) and `<output class="value" aria-live="polite" aria-atomic="true">` for the main number. Inputs: `expression = input.required<string>()`, `value = input.required<string>()`. Presentational only; `App` passes `store.expressionText()` and `store.displayValue()`.
- **Content:** e.g. `399,981`; empty expression line when there is nothing pending.
- **States:** normal; long value (class `screen--long` when `value().length > 12`, smaller font); error (`Can't divide by 0`, smaller font so it fits).
- **Responsive notes:** height, padding and number size per section 7. `overflow-wrap: anywhere` as a last safety net.

### Keypad (`components/keypad/`)
- **Purpose:** the 18 keys.
- **Structure:** `<section class="keypad" aria-label="Keypad">` with a CSS grid (`grid-template-columns: repeat(4, 1fr)`). `@for (key of KEYS; track key.value)` renders `<app-key-button>` with `[label]`, `[ariaLabel]`, `[variant]`, `[wide]` and `(pressed)="store.press(key.value)"`. `KEYS` (from `calculator.logic.ts`) in order: `7 8 9 DEL / 4 5 6 + / 1 2 3 - / . 0 / x / RESET =`.
- **States:** none (the keys have them).
- **Responsive notes:** grid gaps and padding per section 7.

### KeyButton (`components/key-button/`)
- **Purpose:** one key; reusable and dumb.
- **Structure:** `<button type="button">` as the component template (or use `host` bindings so the host element itself is the button, via selector `button[appKey]`; either way, one real `<button>`). Inputs: `label = input.required<string>()`, `ariaLabel = input<string | undefined>()`, `variant = input<'default' | 'accent' | 'primary'>('default')`, `wide = input(false)`. Output: `pressed = output<void>()`. Host class bindings `key--accent`, `key--primary`, `key--wide` (`grid-column: span 2`).
- **Content:** `7`, `+`, `-`, `x`, `/`, `.`, `DEL`, `RESET`, `=`. `aria-label`s: `x` → "multiply", `/` → "divide", `-` → "minus", `+` → "plus", `.` → "decimal point", `=` → "equals", `DEL` → "delete", `RESET` → "reset".
- **States:** default (bg + inset bottom shadow); hover (`--color-*-hover` bg); active (`transform: translateY(2px)` and a 2px shadow, so it looks pressed); focus-visible (`outline: 3px solid var(--color-primary-bg); outline-offset: 3px`; for the `=` key use `--color-text-header` so the outline contrasts with its own fill).
- **Responsive notes:** height `64px`; radius and accent font size per section 7.

## 9. Behavior & logic
All logic lives in **`core/calculator.logic.ts`** as plain exported functions and types, with no Angular imports, so the unit tests import it directly.

**Types**
```ts
type Operator = '+' | '-' | 'x' | '/';
type Key = `${0|1|2|3|4|5|6|7|8|9}` | '.' | Operator | 'DEL' | 'RESET' | '=';
type Token = string | Operator;            // numbers kept as strings while typing
interface CalcState {
  tokens: Token[];       // completed part of the expression, e.g. ['12', '+', '3', 'x']
  current: string;       // the number being typed, '0' at start
  justEvaluated: boolean;// true right after '='
  error: string | null;  // e.g. "Can't divide by 0"
}
const INITIAL_STATE: CalcState = { tokens: [], current: '0', justEvaluated: false, error: null };
```

**`press(state, key): CalcState`** (the reducer)
- **Digit:** if `error` or `justEvaluated`, start fresh with `current = digit`. Replace a lone `'0'` (no leading zeros: `0` `0` `5` → `5`). Ignore beyond 15 digits.
- **`.`:** add only if `current` has no `.`; on a fresh entry it becomes `'0.'`.
- **Operator:** if `current` is empty (an operator was just pressed), replace the last operator in `tokens`. Otherwise push `current` (trailing `.` dropped, `'5.'` → `'5'`) and the operator, and set `current = ''`. After `=`, the result continues the new expression (`result +`). After an error, start from `0`.
- **`=`:** push `current` (if not empty, else drop the dangling operator), call `evaluate(tokens)`; on success `tokens = []`, `current = formatResult(n)`, `justEvaluated = true`; on division by zero set `error` and reset the rest. Pressing `=` again with nothing new does nothing (no repeat-last-operation).
- **`DEL`:** remove the last character of `current`; an empty or `'-'` result becomes `'0'`. If `current` is empty (right after an operator), remove that operator and move the previous number back into `current`. After an error, same as `RESET`.
- **`RESET`:** return `INITIAL_STATE`.

**`evaluate(tokens: Token[]): number`** — two passes over the tokens, no `eval`: first fold every `x` and `/` into its left operand, then fold `+` and `-` left to right. Throws a `DivisionByZeroError` (or returns a result object; pick one and keep it consistent) on `/ 0`. Round the final value with `Number(n.toPrecision(12))` to hide float noise (`0.1 + 0.2` → `0.3`).

**`formatNumber(raw: string): string`** — thousands separators on the integer part only, keep the sign, the decimal part and a trailing `.` as typed: `'399981'` → `'399,981'`, `'-1234.5'` → `'-1,234.5'`, `'1234.'` → `'1,234.'`. Do the integer part with a regex or `Intl.NumberFormat('en-US')` on the integer digits only (formatting the whole number would lose a typed trailing `.` or `0`).

**`keyFromKeyboard(key: string): Key | null`** — `0-9` → digit, `.` and `,` → `.`, `+ -` → same, `*` and `x` → `x`, `/` → `/`, `Enter` and `=` → `=`, `Backspace` → `DEL`, `Escape` and `Delete` → `RESET`, anything else → `null`.

**`CalculatorStore`** (`core/calculator.store.ts`, `providedIn: 'root'`)
- `private state = signal(INITIAL_STATE)`; `press(key: Key) { this.state.update(s => press(s, key)); }`.
- `displayValue = computed(() => error ?? formatNumber(current || lastNumberInTokens || '0'))` (right after an operator, keep showing the previous number, like a real calculator).
- `expressionText = computed(() => tokens formatted with spaces, numbers via formatNumber)`.

**`ThemeService`** (`core/theme.service.ts`, `providedIn: 'root'`)
- `theme = signal<1 | 2 | 3>(this.initialTheme())`; `set(n)` updates it.
- `initialTheme()`: read `localStorage.getItem('calc-theme')`; if it is `'1' | '2' | '3'` use it; otherwise `matchMedia('(prefers-color-scheme: light)').matches ? 2 : 1`. Wrap storage access in `try/catch` (private mode can throw).
- In the constructor, `effect(() => { document.documentElement.dataset['theme'] = String(this.theme()); })`. Save to `localStorage` only inside `set()`, so a user who never touched the switch keeps following the system preference on later visits.
- To avoid a flash of theme 1 on load for users with a saved theme, add a tiny inline script in `src/index.html` `<head>` that sets `data-theme` from `localStorage` before Angular boots (optional polish).

No API, no data file.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `favicon-32x32.png` | `public/favicon-32x32.png` | `src/index.html` `<link rel="icon" type="image/png" sizes="32x32" href="favicon-32x32.png">` | from the starter's `images/`; delete the CLI's `favicon.ico` |
| League Spartan 700 | Google Fonts (remote) | `src/index.html` `<link>` tags | no local font files |
| Design images | not copied | reference only | `design/*.jpg` stay in the starter |

## 11. Tests
Runner: Angular CLI's `ng test` (Vitest in current Angular) + Playwright (Chromium). Files: `src/app/core/calculator.logic.spec.ts`, `tests/e2e/calculator.spec.ts`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `evaluate` | `['2', '+', '3', 'x', '4']` | `14` (precedence) |
| 2 | `evaluate` | `['10', '-', '4', '-', '3']` and `['8', '/', '4', '/', '2']` | `3` and `1` (left to right within the same precedence) |
| 3 | `evaluate` | `['0.1', '+', '0.2']` | `0.3` (float noise rounded) |
| 4 | `press` → `=` | keys `8 / 0 =` from `INITIAL_STATE` | `error` is `"Can't divide by 0"`; the next digit starts fresh |
| 5 | `press` | keys `0 0 5 . . 2` | `current === '5.2'` (no leading zeros, one decimal point) |
| 6 | `press` | keys `5 + x 2 =` then `3` | after `=`: `current === '10'` (second operator replaced the first); after `3`: `current === '3'`, `tokens` empty (new number after a result) |
| 7 | `formatNumber` | `'399981'`, `'-1234.5'`, `'1234.'` | `'399,981'`, `'-1,234.5'`, `'1,234.'` |

### Browser tests (1-3)
| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Perform operations with precedence | Open `/`; click `1`, `2`, `plus`, `3`, `multiply`, `4`, `equals` (by role `button` and accessible name) | The `output` shows `24` |
| 2 | Change and keep the theme | Open `/` with `colorScheme: 'light'`; check `<html data-theme>` is `2`; click the label for theme 3; reload | `data-theme` is `3` after the click and still `3` after the reload |
| 3 | Use the physical keyboard | Open `/`; `page.keyboard.type('9*9')`, press `Enter`; press `Backspace`; press `Escape` | Output shows `81`, then `8`, then `0` |

## 12. Accessibility
- Landmarks: one `<main>`; `<header>` inside it; the screen and keypad are `<section>`s with `aria-label`.
- Headings: a single `<h1>calc</h1>`.
- The result is an `<output aria-live="polite" aria-atomic="true">`, so screen readers announce the new value after each key.
- Keys are real `<button type="button">` elements; symbol keys have `aria-label`s (section 8). Tab order follows the visual order (DOM order matches the grid).
- Theme switch: native radios in a `<fieldset>` with a legend ("Theme"), so arrow keys move between themes and the checked one is announced.
- Focus: visible `:focus-visible` outline on every key and on the switch track (via `:has(:focus-visible)`); never `outline: none` without a replacement.
- Contrast: check the text on keys in all three themes, in particular theme 3's yellow on purple and the white `DEL`/`RESET` labels on theme 1's `hsl(225, 21%, 49%)` (large bold text, needs 3:1).
- Reduced motion: no thumb transition and no key press transform under `@media (prefers-reduced-motion: reduce)`.
- `<html lang="en">`; `<title>Frontend Mentor | Calculator app</title>`.

## 13. Showcase entry
Insert at the **start** of the `projects` array for level `intermediate` in `docs/assets/rawProjectsData.json` (before the Todo App):
```json
{
  "url": "./intermediate/calculator-app/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/kbiajeinu576ltgcclbt.jpg",
  "name": "Calculator App",
  "title": "ANGULAR - TS",
  "subtitle": ""
}
```
And a row in the Intermediate table of the root `README.md`:
```
| Calculator App | Angular · TypeScript | [Code](docs/intermediate/calculator-app/) · [Live](https://front-challenges-jdr.netlify.app/intermediate/calculator-app/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px, in all three themes
- [ ] Layout adapts at the breakpoint in section 7 without horizontal scroll (down to 320px), also with a 15-digit number on screen
- [ ] All interactive states implemented: key hover/active/focus-visible for the three variants, switch hover/focus/checked
- [ ] All user stories in section 3 work, including precedence, division by zero, `DEL` after an operator, keyboard input
- [ ] Theme follows `prefers-color-scheme` on first visit and the saved choice afterwards
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML, result announced
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors; `npm run build` has no errors or type errors; `npm run lint` is clean
- [ ] Works when served with `npx serve docs` from its sub-path `/intermediate/calculator-app/dist/`, no broken asset paths (check the favicon and the hashed JS/CSS in the Network tab)
- [ ] Only source and deploy files are committed (no `node_modules/`, `.angular/`, test reports); the JSON files in section 4 are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in Intermediate) and README updated

## 15. Assumptions
- **Key background:** the style guide's gray `hsl(0, 0%, 90%)` is used for the light keys in themes 1 and 2, although the JPGs look slightly warmer.
- **Hover colors:** not in the style guide; estimated from `active-states-theme-*.jpg` (section 6).
- **Default theme from the system:** `light` → theme 2, otherwise (dark or no preference) → theme 1. Theme 3 is only reachable by choice.
- **Expression line:** the designs show only the number; a small, dimmer line above it shows the pending expression (`12 + 3 x`), because with precedence the user needs to see what will be evaluated. Drop it if it looks wrong next to the design.
- **Number format:** `en-US` style (`,` for thousands, `.` for decimals), as in the design's `399,981`. Results are rounded to 12 significant digits; very large or small results may show in exponent form (`1.23e+21`), which `formatNumber` leaves untouched.
- **Input limit:** 15 digits per number; further digits are ignored. Long values shrink the screen font instead of scrolling.
- **Negative input:** there is no `+/-` key and a leading `-` doesn't start a negative number (`-` at the start applies to `0`). Negative results display normally and can be used in the next operation.
- **Division by zero:** shows `Can't divide by 0`; any digit starts fresh, an operator continues from `0`, `DEL` acts as `RESET`.
- **Repeated `=`:** does nothing (no repeat-last-operation).
- **Tablet:** no separate design; the desktop layout from 768px is used.
- **Attribution footer:** kept, as in `intermediate/to-do-app`: a small `<footer class="attribution">` below `<main>` in `app.html`, colored with `--color-text-header`, with your name filled in.

## 16. Implementation plan
Tickets: 1 · single ticket (one page, no API, 7 steps). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Calculator app
- **Done when:** every user story in section 3 and every acceptance criterion in section 14 pass.
- **Depends on:** none
- **Branch:** `feature/calculator-app`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `calculator app: scaffold angular, dist output, oxlint, playwright, gitignore` | scaffold, `angular.json`, `package.json` scripts, `.oxlintrc.json`, `playwright.config.ts`, `public/favicon-32x32.png`, `src/index.html`, root `.gitignore` | `npm start` serves the empty shell; `npm run build` writes `dist/index.html`; the four `git check-ignore` checks in section 4 print the expected rules |
| T1.2 | `calculator app: pure calculator logic with unit tests` | `src/app/core/calculator.logic.ts`, `calculator.logic.spec.ts` (demo `app.spec.ts` deleted) | `npm test`: the 7 unit tests in section 11 pass; `npm run lint` clean |
| T1.3 | `calculator app: theme tokens, theme service and toggle` | `src/styles.css`, `core/theme.service.ts`, `components/theme-toggle/*`, `app.html` header | clicking 1, 2, 3 repaints the page; the choice survives a reload; with no saved choice, the system light/dark setting picks theme 2 or 1 |
| T1.4 | `calculator app: display, keypad and key button wired to the store` | `core/calculator.store.ts`, `components/display/*`, `components/keypad/*`, `components/key-button/*`, `app.html`; then the first build | clicking `12 + 3 x 4 =` shows `24`; `DEL`, `RESET` and divide by zero behave as in section 9; `npx serve docs` shows it at `/intermediate/calculator-app/dist/` |
| T1.5 | `calculator app: physical keyboard input` | `app.ts` host listener | typing `9*9` + `Enter` shows `81`, `Backspace` → `8`, `Escape` → `0`; `Enter` on a focused key presses it once |
| T1.6 | `calculator app: hover, active, focus states, responsive and a11y polish` | component `.css` files, `app.css`, `styles.css` | matches the designs at 375px and 1440px in all three themes; no horizontal scroll at 320px with 15 digits; Tab reaches every key with a visible outline; reduced motion removes transitions |
| T1.7 | `calculator app: e2e tests, build and showcase card` | `tests/e2e/calculator.spec.ts`, `dist/`, `docs/assets/rawProjectsData.json`, root `README.md` | `npm run test:e2e`: the 3 browser tests pass; the card shows first in Intermediate and opens the app |
