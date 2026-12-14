# advanced_multi_step_form

> Frontend Mentor challenge · Level: **Advanced** · Tech: **Vue 3 (TypeScript) + SASS** · Category: **Build step**

## 1. Overview
A subscription sign-up form for a gaming service, split into 4 steps. Step 1, "Personal info", asks for name, email and phone. Step 2, "Select your plan", offers 3 plans (Arcade, Advanced, Pro) and a Monthly/Yearly toggle. Yearly prices are 10x the monthly price and add a "2 months free" line. Step 3, "Pick add-ons", has 3 optional add-ons whose prices follow the billing period. Step 4, "Finishing up", summarizes the plan, the add-ons and the total. Its "Change" link goes back to step 2, and "Confirm" shows a "Thank you!" screen. The user can go back to any earlier step without losing what they entered. Step 1 shows validation errors for empty fields and a bad email, and step 2 shows one if no plan is selected. A step indicator shows the current step: a purple sidebar with step names on desktop, and a row of 4 numbered circles over a header image on mobile. On mobile the Back/Next buttons sit in a white bar at the bottom of the screen.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-8): scaffold the Vue + TS app with Vite, install Sass, the test tools and Oxlint, download Chromium, write the config, copy the assets and add the `.gitignore` rules. You do this once, and after that every command runs on a known setup.
2. **Develop** (row 9): `npm run dev` with hot reload. Write the pure pricing and validation functions first, then the shell (sidebar, card, nav), then one step at a time. Style mobile first and add the `mq(md)` / `mq(lg)` rules afterwards.
3. **Test** (rows 10-12): lint and type-check (`vue-tsc` also checks the templates), unit-test the pure functions while you write them, then run the Playwright tests against the production build once the flow works.
4. **Build** (row 13): `npm run build` type-checks and writes the minified site to `dist/`. Vite ships `dist/` as it is, and `base: './'` keeps its URLs working under a sub-path.
5. **Verify** (rows 14-16): preview the build, then serve the whole `docs/` folder and open the page from its real sub-path, as Netlify will. Check that the `.gitignore` rules commit the right files.

### Data flow
`src/data/catalog.ts` (plans, add-ons, steps: fixed data) + user input → **`createSubscriptionForm()`** in `App.vue` (one `reactive` state: `step`, `info`, `planId`, `billing`, `addOnIds`, `errors`, `confirmed`) → `provide(SUBSCRIPTION_FORM_KEY)` → each step component `inject`s it and renders from it. `computed` values (`plan`, `selectedAddOns`, `total`) are derived with the pure functions in `src/lib/`.
User action → `v-model` writes the field (or an action such as `selectPlan()`, `toggleAddOn()`, `next()`, `back()`, `goBackTo(2)` runs) → `next()` validates the current step with a pure function → it stores the errors or advances `step` (or confirms on step 4) → Vue re-renders the step, the sidebar and the nav. If `next()` fails, `App.vue` focuses the first invalid control after `nextTick()`; the composable itself never touches the DOM.

### Patterns used
- **Composable:** `createSubscriptionForm()` owns all the form state and actions; components never change the state any other way.
- **Provide / inject with a typed `InjectionKey`:** `App.vue` provides the form, the steps inject it through `useSubscriptionForm()`, so there is no prop drilling through the shell.
- **Pure functions + thin components:** pricing, formatting and validation live in `src/lib/` with no Vue import, which makes them unit-testable in Node.
- **Derived state (`computed`):** the total, the selected plan and the "per month / per year" labels are computed, never stored.
- **Dynamic component:** `<component :is="currentStepComponent">` renders the active step from a step → component map.
- **Custom `v-model` (`defineModel`):** `FormField` and `BillingToggle` expose `v-model` like native inputs.
- **Finite set of states:** `step` is `1 | 2 | 3 | 4` plus `confirmed`; the UI is a function of that state (no router).
- **Design tokens:** CSS custom properties for colors/fonts; SCSS only for mixins and breakpoints.

### Things to practise
- Vue 3 Composition API with `<script setup lang="ts">`: `ref`, `reactive`, `computed`, `watch`, `defineProps`, `defineEmits`, `defineModel`, `useTemplateRef`.
- `provide` / `inject` typed with `InjectionKey<T>`.
- Single File Components with `<style scoped lang="scss">` that `@use` shared SCSS abstracts (modern Sass module system, no `@import`).
- Accessible custom controls built on native inputs (radio cards, checkbox rows, a switch).

## 3. User stories
- [ ] Users should be able to complete each step of the sequence
- [ ] Users should be able to go back to a previous step to update their selections
- [ ] Users should be able to see a summary of their selections on the final step and confirm their order
- [ ] Users should be able to view the optimal layout for the interface depending on their device's screen size
- [ ] Users should be able to see hover and focus states for all interactive elements on the page
- [ ] Users should receive form validation messages if:
  - [ ] A field has been missed
  - [ ] The email address is not formatted correctly
  - [ ] A step is submitted, but no selection has been made
- [ ] Users should see prices switch between monthly (`/mo`) and yearly (`/yr`) everywhere when the billing toggle changes (implied)
- [ ] Users should be able to jump from the summary back to the plan step with "Change" (implied)
- [ ] Users should be able to complete the whole form with the keyboard alone (implied)

## 4. Tech stack & project setup
- **Tech:** Vue **3.5+** (latest, Vite `vue-ts` template), TypeScript `strict`, Vite (latest), `vue-tsc` for type-checking templates. Sass (`sass` package, compiled by Vite on import). No router, no store library, no validation library, no UI or icon library.
- **Decisions:**
  - **Language:** TypeScript (`vue-ts` template). "TY" in the request read as TS.
  - **Styling: global SCSS partials + scoped SFC styles.**
    - `src/styles/main.scss` (imported once in `main.ts`) `@use`s `_tokens.scss` (`:root` CSS custom properties: colors, font, radii, shadow), `_fonts.scss` (`@font-face` Ubuntu 400/500/700) and `_base.scss` (reset, `body`, `.visually-hidden`, buttons' base).
    - `src/styles/abstracts/` holds only Sass that emits **no CSS**: `_breakpoints.scss` (`$breakpoints: (md: 48rem, lg: 56.25rem)`), `_mixins.scss` (`mq($bp)`, `focus-ring()`, `visually-hidden()`), and `_index.scss` that `@forward`s both.
    - Each `.vue` file has `<style scoped lang="scss">` starting with `@use '@/styles/abstracts' as *;`. Because the abstracts emit no CSS, `@use` in 15 components duplicates nothing.
    - Colors are always `var(--color-…)`. No color values in Sass variables.
    - Scoped-style gotcha: a parent's scoped styles don't reach into a child component's elements. Style each element in the component that renders it, and use `:deep()` only as a last resort.
  - **State: composable + provide/inject.** `src/composables/useSubscriptionForm.ts` exports:
    - `createSubscriptionForm()` → `{ state, navigated, plan, selectedAddOns, total, next, back, goBackTo, selectPlan, toggleAddOn }`. `state` is a `reactive<FormState>`, the derived values are `computed`, and `navigated` is a `readonly` ref (false until the first step change, so focus isn't moved on page load). `confirm()` and `goTo()` stay internal: `next()` calls them.
    - `SUBSCRIPTION_FORM_KEY: InjectionKey<SubscriptionForm>`.
    - `useSubscriptionForm()` → `inject(SUBSCRIPTION_FORM_KEY)`, and it throws a clear error if nothing was provided.
    `App.vue` calls `createSubscriptionForm()` and `provide`s it. Steps and the nav call `useSubscriptionForm()`.
  - **Navigation: state only, no router.** `state.step` (`1 | 2 | 3 | 4`) picks the component from `STEP_COMPONENTS` and renders it with `<component :is>`. `state.confirmed` swaps step 4 for `ThankYou`. The browser's back button leaves the page, and a reload starts over.
  - **Validation: hand-written pure functions** in `src/lib/validation.ts`, run by `next()`. No library.
  - **No persistence:** a reload starts an empty form.
  - **Fonts:** self-hosted from the starter's static Ubuntu `.ttf` files (no Google Fonts request).
- **Source location:** `docs/advanced/multi-step-form/`
- **Deploy location:** `docs/advanced/multi-step-form/dist/` (committed), live at `/advanced/multi-step-form/dist/`. Opening `/advanced/multi-step-form/` itself shows the dev `index.html` (a blank page). That is expected.
- **File structure:**
  ```
  docs/advanced/multi-step-form/
  ├── index.html                  # <html lang="en">, <title>, favicon, <div id="app">
  ├── package.json                # scripts: dev, build, preview, test, test:run, test:e2e, lint, typecheck
  ├── package-lock.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json   # from the template; strict, "@/*" path
  ├── vite.config.ts              # base './', vue(), '@' alias, Vitest include, preview port
  ├── .oxlintrc.json              # Oxlint config
  ├── playwright.config.ts        # testDir tests/e2e, chromium, webServer on 4277
  ├── public/
  │   └── favicon-32x32.png
  ├── src/
  │   ├── main.ts                 # createApp(App).mount('#app'); imports styles/main.scss
  │   ├── App.vue                 # createSubscriptionForm() + provide; layout: StepSidebar, card <form>, FormNav
  │   ├── types.ts                # PlanId, AddOnId, Billing, StepNumber, Plan, AddOn, PersonalInfo, FormErrors, FormState
  │   ├── data/
  │   │   └── catalog.ts          # PLANS, ADD_ONS, STEPS (number + title): plain typed constants, no imports
  │   ├── lib/
  │   │   ├── pricing.ts          # PURE: priceFor(), calculateTotal(), formatPrice()
  │   │   ├── pricing.test.ts     # unit tests 5-7
  │   │   ├── validation.ts       # PURE: isValidEmail(), isValidPhone(), validatePersonalInfo(), validatePlan()
  │   │   └── validation.test.ts  # unit tests 1-4
  │   ├── composables/
  │   │   └── useSubscriptionForm.ts   # createSubscriptionForm, SUBSCRIPTION_FORM_KEY, useSubscriptionForm
  │   ├── components/
  │   │   ├── StepSidebar.vue     # <nav aria-label="Form progress"><ol> of 4 steps; desktop labels, mobile circles
  │   │   ├── StepHeader.vue      # h1 (tabindex -1, focused on step change) + description; props: title, description
  │   │   ├── FormField.vue       # label + error + input; props: id, label, type, placeholder, autocomplete, error; v-model
  │   │   ├── PlanOption.vue      # radio card; props: plan, billing, checked; emits select
  │   │   ├── BillingToggle.vue   # Monthly [switch] Yearly; v-model: Billing
  │   │   ├── AddOnOption.vue     # checkbox row; props: addOn, billing, checked; emits toggle
  │   │   ├── FormNav.vue         # Go Back (hidden on step 1) + Next Step / Confirm; hidden when confirmed
  │   │   └── steps/
  │   │       ├── StepPersonalInfo.vue
  │   │       ├── StepSelectPlan.vue
  │   │       ├── StepAddOns.vue
  │   │       ├── StepSummary.vue
  │   │       └── ThankYou.vue
  │   ├── assets/
  │   │   ├── fonts/              # Ubuntu-Regular.ttf, Ubuntu-Medium.ttf, Ubuntu-Bold.ttf
  │   │   └── images/             # bg-sidebar-desktop.svg, bg-sidebar-mobile.svg, icon-arcade/advanced/pro.svg,
  │   │                           # icon-checkmark.svg, icon-thank-you.svg
  │   └── styles/
  │       ├── main.scss           # @use tokens, fonts, base
  │       ├── _tokens.scss        # :root custom properties (section 6)
  │       ├── _fonts.scss         # @font-face × 3
  │       ├── _base.scss          # reset, body, .visually-hidden, button reset
  │       └── abstracts/
  │           ├── _index.scss     # @forward 'breakpoints'; @forward 'mixins';
  │           ├── _breakpoints.scss
  │           └── _mixins.scss    # mq($bp), focus-ring(), visually-hidden()
  ├── tests/
  │   └── e2e/
  │       └── multi-step-form.spec.ts
  └── dist/                       # build output (committed)
  ```
- **Config:**
  - `vite.config.ts`:
    ```ts
    /// <reference types="vitest/config" />
    import { fileURLToPath, URL } from 'node:url';
    import { defineConfig } from 'vite';
    import vue from '@vitejs/plugin-vue';

    export default defineConfig({
      base: './',                       // relative URLs, works under /advanced/multi-step-form/dist/
      plugins: [vue()],
      resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
      preview: { port: 4277, strictPort: true },
      test: { include: ['src/**/*.test.ts'], environment: 'node' },
    });
    ```
    Keep the default `build.outDir: 'dist'`. The unit tests only cover pure functions, so `environment: 'node'` is enough (no jsdom, no `@vue/test-utils`). The `@` alias also works inside Sass `@use` and CSS `url()`.
  - `tsconfig.app.json`: keep the template's settings, make sure `"strict": true`, and add `"baseUrl": "."` (if your TS version still needs it) and `"paths": { "@/*": ["./src/*"] }`. `tsconfig.node.json` also includes `playwright.config.ts` and `tests/**/*.ts`.
  - `package.json` scripts: `"dev": "vite"`, `"build": "vue-tsc -b && vite build"` (template default), `"preview": "vite preview"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`, `"lint": "oxlint"`, `"typecheck": "vue-tsc -b"`.
  - `.oxlintrc.json`: `"plugins": ["typescript", "import", "unicorn", "oxc", "vue"]`, `"categories": { "correctness": "error" }`, `"env": { "browser": true, "builtin": true }`, `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`. Oxlint lints the `<script>` blocks of `.vue` files. Template type errors are `vue-tsc`'s job.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4277'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4277', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. It uses port 4277 so it never reuses a server another project left running (4274-4276 are taken).
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`); all rules live in the root `.gitignore`.
  - Delete the template `README.md`, `.vscode/` (it only recommends the Vue extension), `src/components/HelloWorld.vue`, the template images in `src/assets/` and `public/` (`vue.svg`, `vite.svg` or whatever the current template ships) and `src/style.css`. Remove the demo content from `App.vue` and the `style.css` import from `main.ts`.
  - In `index.html`: `<html lang="en">`, `<title>Multi-step form | Frontend Mentor</title>`, `<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">` (relative).
- **Assets:**
  - `public/` is copied as-is to the root of `dist/`. Only the favicon goes there.
  - Fonts and SVGs live in `src/assets/` and are **imported**, so Vite fingerprints them and rewrites their URLs for the relative base:
    - Fonts: `url('@/assets/fonts/Ubuntu-Bold.ttf')` in `_fonts.scss`.
    - Sidebar backgrounds: `background-image: url('@/assets/images/bg-sidebar-mobile.svg')` in `StepSidebar.vue`, switched to the desktop one inside `mq(lg)`. They are decorative, so they belong in CSS, not `<img>`.
    - Plan icons, the checkmark and the thank-you icon: `import arcadeIcon from '@/assets/images/icon-arcade.svg'` in the component, bound with `:src`. `catalog.ts` stays import-free (only ids, names and prices) so the unit tests load it in Node without the Vite asset pipeline. `PlanOption.vue` maps `PlanId → icon URL`.
  - The plans and add-ons are TypeScript constants, so no data JSON ships and none needs un-ignoring.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright report folders are already covered at any depth):
  ```gitignore
  # multi-step-form (Vue + TS + SASS): keep config, build output in dist/ is committed
  !docs/advanced/multi-step-form/package.json
  !docs/advanced/multi-step-form/package-lock.json
  !docs/advanced/multi-step-form/tsconfig*.json
  !docs/advanced/multi-step-form/.oxlintrc.json
  ```
  Verify from the repo root. Read the printed rule (`!` means the file is committed), not the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/advanced/multi-step-form/package.json` → prints the `!…/package.json` rule.
  - `git check-ignore -v --no-index docs/advanced/multi-step-form/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/advanced/multi-step-form/dist/index.html` → prints nothing (not ignored, so it is committed).

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest multi-step-form -- --template vue-ts --no-interactive --no-immediate` | `docs/advanced/` (create the folder first) | Scaffolds the Vue + TypeScript project. `--` passes the flags through npm to the scaffolder; `--no-interactive` stops it asking questions; `--no-immediate` stops it installing and starting the dev server on its own. Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/advanced/multi-step-form/` | Installs the template's dependencies (`vue`, `vite`, `@vitejs/plugin-vue`, `typescript`, `vue-tsc`) into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install -D sass` | `docs/advanced/multi-step-form/` | Lets Vite compile `.scss` files and `<style lang="scss">` blocks. No separate `sass` command is needed. |
| 4 | `npm install -D vitest @playwright/test oxlint` | `docs/advanced/multi-step-form/` | Vitest (unit tests, reads `vite.config.ts`), Playwright (browser tests) and Oxlint (the linter). |
| 5 | `npx oxlint --init` | `docs/advanced/multi-step-form/` | Creates `.oxlintrc.json`; then set the plugins and `ignorePatterns` from section 4 and add the scripts. |
| 6 | `npx playwright install chromium` | `docs/advanced/multi-step-form/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 7 | Edit `vite.config.ts`, `tsconfig.app.json`, `tsconfig.node.json`, `package.json`, write `playwright.config.ts` | `docs/advanced/multi-step-form/` | Applies the config from section 4 (relative base, `@` alias, test include, preview port, scripts). Not a command, but it must happen before the first build. |
| 8 | Copy the starter assets | `docs/advanced/multi-step-form/` | Copies the favicon to `public/` and the 3 Ubuntu `.ttf` files and 7 SVGs to `src/assets/` (section 10). `/feature load` asks for the starter path. |
| 9 | `npm run dev` | `docs/advanced/multi-step-form/` | Vite dev server with hot reload at `http://localhost:5173`. Vue SFCs and SCSS recompile on save. |
| 10 | `npm run lint` / `npm run typecheck` | `docs/advanced/multi-step-form/` | Oxlint reports likely bugs (unused variables, unreachable code) / `vue-tsc -b` checks the types of `.ts` files **and** `.vue` templates without emitting files. |
| 11 | `npm test` / `npm run test:run` | `docs/advanced/multi-step-form/` | Vitest runs the unit tests in `src/**/*.test.ts`: watch mode while coding / a single run. |
| 12 | `npm run test:e2e` | `docs/advanced/multi-step-form/` | Playwright builds, starts `vite preview` on port 4277 and runs `tests/e2e/` in Chromium against the production build. |
| 13 | `npm run build` | `docs/advanced/multi-step-form/` | `vue-tsc -b && vite build`: type check, then the production build into `dist/` (minified, hashed file names, scoped CSS extracted). This is what gets deployed and committed. |
| 14 | `npm run preview` | `docs/advanced/multi-step-form/` | Serves `dist/` at `http://localhost:4277` to check the build before committing. |
| 15 | `npx serve docs` | repo root | Serves the whole showcase. Open `/advanced/multi-step-form/dist/` (and the card on the Advanced tab) to check that the page, fonts and icons work from the sub-path, as on Netlify. |
| 16 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path; run it for the three paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-blue-950` | hsl(213, 96%, 18%) | headings, labels, input text, Next Step button bg, toggle track, selected billing label, active step text |
| `--color-purple-600` | hsl(243, 100%, 62%) | sidebar bg (desktop + mobile header), focus/selected borders, checked checkbox, add-on prices, total price, Confirm button, Change hover |
| `--color-blue-300` | hsl(228, 100%, 84%) | "STEP 1" small labels in the sidebar |
| `--color-blue-200` | hsl(206, 94%, 87%) | active step circle bg |
| `--color-red-500` | hsl(354, 84%, 57%) | error messages and error borders |
| `--color-grey-500` | hsl(231, 11%, 63%) | descriptions, placeholders, plan prices, Go Back, summary add-on names, total label, unselected billing label |
| `--color-purple-200` | hsl(229, 24%, 87%) | input / card / checkbox borders, summary divider |
| `--color-blue-100` | hsl(218, 100%, 97%) | page background |
| `--color-blue-50` | hsl(231, 100%, 99%) | selected plan/add-on bg, billing toggle bar bg, summary box bg |
| `--color-white` | hsl(0, 100%, 100%) | card, mobile nav bar, step numbers, knob |
| `--color-blue-950-hover` | ≈ hsl(213, 70%, 32%) | Next Step hover (read from active-states-step-1.jpg, not in the style guide) |
| `--color-purple-600-hover` | ≈ hsl(243, 100%, 77%) | Confirm hover (read from active-states-step-4.jpg, not in the style guide) |

### Typography
| Token | Value |
| --- | --- |
| Font family | `--font-family: 'Ubuntu', Arial, sans-serif`, self-hosted from the starter's `Ubuntu-Regular/Medium/Bold.ttf`, `font-display: swap` |
| Weights | 400 (body, descriptions), 500 (labels' values, buttons, plan/add-on names, input text), 700 (headings, sidebar step titles, step numbers, error text, total price) |
| Base size | 16px (`1rem`), line-height 1.5 for paragraphs |
| Heading (h1) | mobile 1.5rem (24px) / desktop 2rem (32px), bold, blue-950 |
| Description | 1rem, grey-500, line-height 1.56 (mobile wraps to 2 lines) |
| Labels | mobile 0.75rem / desktop 0.875rem, regular, blue-950 |
| Small text | 0.75rem ("STEP 1", "2 months free", mobile add-on details), 0.875rem (prices, summary rows) |

### Spacing & radius
- Scale: 0.25rem, 0.5rem, 0.75rem, 1rem, 1.5rem, 2rem, 2.5rem, 3rem, 5.5rem.
- Radii: `--radius-sm: 0.25rem` (checkbox, mobile buttons), `--radius-md: 0.5rem` (inputs, cards, toggle bar, summary box, desktop buttons), `--radius-lg: 0.625rem` (mobile card, sidebar on desktop), `--radius-xl: 0.9375rem` (desktop card).
- Shadow: `--shadow-card: 0 1.5625rem 2.5rem -1.25rem hsl(0 0% 0% / 0.095)` (mobile card and desktop card).
- Inputs: height 2.5rem mobile / 3rem desktop, padding-inline 1rem, border 1px.
- Buttons: height 2.5rem / 3rem, padding-inline 1rem / 1.5rem.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries go through the `mq($bp)` mixin and live in **each component's scoped style block** (sidebar, card, nav, plan options, add-ons and summary each own their breakpoints), plus `App.vue` for the page layout. Breakpoints: `md: 48rem`, `lg: 56.25rem`.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Page bg blue-100. Top: `StepSidebar` as a 172px-tall (`10.75rem`) band with `bg-sidebar-mobile.svg` (`background-size: cover`, centered), with 4 circles (2.0625rem / 33px) in a centered row, `gap: 1rem`, 2rem from the top; step labels are hidden (`.visually-hidden`). The white card overlaps the band: `margin: -4.5rem 1rem 0` (it starts at ~99px), padding `2rem 1.5rem`, `--radius-lg`, `--shadow-card`. Plans stack in a column (icon left, text right). `FormNav` is a white bar at the bottom: the page is a `min-height: 100dvh` flex column, the nav has `margin-top: auto` and `position: sticky; bottom: 0`, padding 1rem, Go Back left / Next right, buttons 2.5rem tall, `--radius-sm`, 0.875rem text. |
| Tablet | `@include mq(md)` → `(min-width: 48rem)` | Still the mobile structure (no tablet design). The card and the nav content get `max-width: 33.75rem` (540px) and center; card padding `2.5rem 3rem`; the h1 goes to 2rem; labels go to 0.875rem. Plans become 3 columns (vertical cards) since they fit. |
| Desktop | `@include mq(lg)` → `(min-width: 56.25rem)`, checked against the `1440px` design | Page centers the card vertically and horizontally (`display: grid; place-items: center; padding: 2rem`). The card becomes a 2-column grid, `grid-template-columns: 17.125rem 1fr`, `max-width: 58.75rem` (940px), `min-height: 37.5rem` (600px), padding 1rem, `--radius-xl`. The sidebar fills the left column (`bg-sidebar-desktop.svg`, `background-size: cover`, `--radius-lg`), and the steps become a vertical list (padding `2.5rem 2rem`, gap 2rem) showing "STEP n" + the title. The right column holds the step and `FormNav` in one flex column: content `max-width: 28.125rem` (450px) centered, padding-top 2.5rem, and the nav at the bottom (`margin-top: auto`, padding-bottom 1rem, static instead of sticky, no white bar). Buttons 3rem tall, `--radius-md`, 1rem text. The ThankYou screen centers vertically in the right column. |

Check at 320px (no horizontal scroll: the plan rows and add-on rows must wrap or shrink), at 900-1000px (the 940px card shrinks with the `1fr` column) and at 1920px (the card stays 940px and centered).

## 8. Components
### App (`App.vue`)
- **Purpose:** owns the form (`createSubscriptionForm()` + `provide`), lays out the page, and renders the current step.
- **Structure:** `<div class="layout">` → `<StepSidebar />` + `<main class="card">` → `<form novalidate @submit.prevent="onSubmit">` (calls `next()`, then focuses the first invalid control when it returns `false`) → `<component :is="currentStep" />` + `<FormNav />`. Keeping the nav inside the form makes "Next Step" a real `type="submit"`, so Enter in an input submits the step. When `state.confirmed`, it renders `<ThankYou />` and no nav. Note: the mobile nav sits visually outside the card, but in the DOM it stays inside the form. The card's mobile layout uses `display: contents` or a wrapper so the nav can stick to the viewport bottom (`position: sticky` works because the form spans the page height).
- **States:** none of its own.

### Step indicator (`StepSidebar.vue`)
- **Purpose:** shows which step is active.
- **Structure:** `<nav aria-label="Form progress"><ol>`. Each `<li>` holds a number circle (`<span aria-hidden="true">1</span>`), `<span class="label">Step 1</span>` and `<span class="title">Your info</span>`; the active one gets `aria-current="step"`. Not clickable (assumption 4).
- **Content:** Step 1 Your info, Step 2 Select plan, Step 3 Add-ons, Step 4 Summary (CSS `text-transform: uppercase`; the text in the DOM stays sentence case). Step 4 stays active on the thank-you screen.
- **States:** default circle: 1px white border, white bold 0.875rem number. Active: bg blue-200, blue-950 number, no border. Labels: "STEP 1" 0.75rem blue-300 regular; title 0.875rem bold white, `letter-spacing: 0.0625rem`.
- **Responsive:** mobile = horizontal row of circles over the mobile background, labels visually hidden (still read by screen readers); desktop = vertical list with labels.

### Step header (`StepHeader.vue`)
- **Purpose:** the h1 + description at the top of each step.
- **Structure:** `<h1 ref="heading" tabindex="-1">` + `<p>`. Props: `title`, `description`. It exposes `focus()` (via `defineExpose`), or watches the step itself: when the step changes it focuses the h1 so screen readers announce the new step (`outline: none` on the h1, since it is not interactive).
- **Spacing:** h1 → p 0.5rem (mobile 0.75rem); p → content 2.5rem (mobile 1.5rem).

### Step 1: Personal info (`steps/StepPersonalInfo.vue`)
- **Content:** "Personal info" / "Please provide your name, email address, and phone number." Three `FormField`s:
  - Name: `type="text"`, placeholder "e.g. Stephen King", `autocomplete="name"`
  - Email Address: `type="email"`, placeholder "e.g. stephenking@lorem.com", `autocomplete="email"`
  - Phone Number: `type="tel"`, placeholder "e.g. +1 234 567 890", `autocomplete="tel"`
- Fields are 1.5rem apart (mobile 1rem).

### Form field (`FormField.vue`)
- **Structure:** a header row (`<label :for="id">` left, `<p :id="id + '-error'" class="error">` right, aligned to the baseline) then `<input :id :type :placeholder :autocomplete v-model="model" :aria-invalid="!!error" :aria-describedby="error ? id + '-error' : undefined">`. `const model = defineModel<string>({ required: true })`.
- **States:** default border purple-200; hover border purple-600 (assumption 8); focus border purple-600 + no outline glow beyond the border (`:focus-visible` adds the focus ring); error border red-500 and the message "This field is required" / "Please enter a valid email" / "Please enter a valid phone number" in 0.875rem (mobile 0.75rem) bold red-500. Input text 1rem medium blue-950; placeholder grey-500 medium.

### Step 2: Select plan (`steps/StepSelectPlan.vue`, `PlanOption.vue`, `BillingToggle.vue`)
- **Content:** "Select your plan" / "You have the option of monthly or yearly billing." Plans: Arcade $9/mo · $90/yr, Advanced $12/mo · $120/yr, Pro $15/mo · $150/yr. Yearly cards add "2 months free" (0.75rem, blue-950).
- **Structure:** `<fieldset>` with `<legend class="visually-hidden">Plan</legend>`. Each `PlanOption` is a `<label class="plan">` wrapping a visually hidden `<input type="radio" name="plan" :value="plan.id">`, the icon `<img alt="">` (40px), the name (1rem medium blue-950) and the price (0.875rem grey-500). Under the options, the error `<p>` "Please select a plan" (red-500, bold, 0.875rem) appears when `errors.plan` is set; the fieldset gets `aria-describedby` to it.
- **BillingToggle:** a bar (bg blue-50, `--radius-md`, height 3rem, centered, gap 1.5rem) with the words "Monthly" and "Yearly" (0.875rem medium; active blue-950, inactive grey-500) around `<input type="checkbox" role="switch" aria-label="Yearly billing">`. The words are `<span aria-hidden="true" @click>` mouse shortcuts that set the value: the switch is the only control in the tab order and the accessibility tree, so keyboard and screen-reader users get one control instead of three that do the same thing. Keep `aria-hidden` on the spans: without it they would be clickable elements that the keyboard can't reach. The switch is styled as a 2.375×1.25rem (38×20px) blue-950 track with a 0.75rem white knob that slides on `:checked`. `v-model` on the component takes a `Billing`; checked means `'yearly'`.
- **States:** plan card default border purple-200; hover border purple-600 (active-states-step-2.jpg); checked border purple-600 + bg blue-50; `:has(:focus-visible)` focus ring on the card. Switch: focus ring on the track; knob `transition: translate 0.2s` (disabled under reduced motion).
- **Responsive:** mobile = 3 rows, each `display: flex; gap: 0.875rem; padding: 1rem`, icon left; from md = 3 columns `grid-template-columns: repeat(3, 1fr); gap: 1.125rem`, each card a column with the icon on top and the text at the bottom (`gap: 2.5rem`, min-height 10rem). Toggle bar 1.5rem (mobile) / 2rem below the plans.

### Step 3: Pick add-ons (`steps/StepAddOns.vue`, `AddOnOption.vue`)
- **Content:** "Pick add-ons" / "Add-ons help enhance your gaming experience." Online service, "Access to multiplayer games", +$1/mo · +$10/yr. Larger storage, "Extra 1TB of cloud save", +$2/mo · +$20/yr. Customizable profile, "Custom theme on your profile", +$2/mo · +$20/yr.
- **Structure:** `<fieldset>` + visually hidden `<legend>Add-ons</legend>`. Each `AddOnOption` is a `<label class="addon">` with a native `<input type="checkbox">` styled with `appearance: none` as a 1.25rem box (border purple-200, `--radius-sm`; checked: bg purple-600 + `icon-checkmark.svg` as background), the name (1rem medium blue-950; mobile 0.875rem), the description (0.875rem grey-500; mobile 0.75rem), and the price (0.875rem purple-600; mobile 0.75rem), pushed right with `margin-left: auto`.
- **States:** default border purple-200; hover border purple-600 (active-states-step-3.jpg); checked border purple-600 + bg blue-50; checkbox `:focus-visible` ring.
- **Layout:** rows 1rem apart (mobile 0.75rem); padding `1.125rem 1.5rem` (mobile `0.75rem 1rem`); gap 1.5rem (mobile 1rem).

### Step 4: Finishing up (`steps/StepSummary.vue`)
- **Content:** "Finishing up" / "Double-check everything looks OK before confirming." Box (bg blue-50, `--radius-md`, padding `1rem 1.5rem 1.5rem`): row 1 "Arcade (Monthly)" (1rem medium blue-950) with "Change" below it (`<button type="button" class="link">`, 0.875rem grey-500, underlined), and "$9/mo" right (1rem bold blue-950); a 1px purple-200 divider (1.5rem margin); one row per selected add-on: name (0.875rem grey-500) and "+$1/mo" (0.875rem blue-950), 1rem apart. Below the box, the total row (padding `1.5rem 1.5rem 0`): "Total (per month)" / "Total (per year)" (0.875rem grey-500) and "$12/mo" / "$120/yr" (1.25rem bold purple-600; mobile 1rem). Use a `<dl>` for the rows.
- **States:** "Change" hover/focus: purple-600. With no add-ons, the divider and the list are not rendered.

### Form navigation (`FormNav.vue`)
- **Content:** "Go Back" (`type="button"`, hidden on step 1 with `v-if`; a spacer keeps "Next Step" on the right), "Next Step" (`type="submit"`, steps 1-3), "Confirm" (`type="submit"`, step 4).
- **States:** Go Back: grey-500 medium, hover blue-950. Next Step: bg blue-950, white medium; hover `--color-blue-950-hover`. Confirm: bg purple-600; hover `--color-purple-600-hover`. All: `:focus-visible` ring, `cursor: pointer`.
- **Responsive:** see section 7 (sticky white bar on mobile, inside the card column on desktop).

### Thank you (`steps/ThankYou.vue`)
- **Content:** `icon-thank-you.svg` (`alt=""`, 5rem; mobile 3.5rem), h1 "Thank you!" (via `StepHeader` or its own h1 that gets focus), paragraph "Thanks for confirming your subscription! We hope you have fun using our platform. If you ever need support, please feel free to email us at support@loremgaming.com." (centered, grey-500, line-height 1.56). Make the email a `mailto:` link styled like the text (assumption 7).
- **Layout:** centered column; mobile padding-block 5rem; desktop centered vertically in the right column.

## 9. Behavior & logic
- **Types (`types.ts`):** `type PlanId = 'arcade' | 'advanced' | 'pro'`, `type AddOnId = 'online-service' | 'larger-storage' | 'customizable-profile'`, `type Billing = 'monthly' | 'yearly'`, `type StepNumber = 1 | 2 | 3 | 4`, `interface Plan { id; name; monthly: number; yearly: number }`, `interface AddOn { id; name; description; monthly; yearly }`, `interface PersonalInfo { name; email; phone }`, `type FormErrors = Partial<Record<keyof PersonalInfo | 'plan', string>>`, `interface FormState { step; info; planId: PlanId | null; billing; addOnIds: AddOnId[]; errors: FormErrors; confirmed: boolean }`.
- **Catalog (`data/catalog.ts`):** `PLANS` (9/90, 12/120, 15/150), `ADD_ONS` (1/10, 2/20, 2/20), `STEPS` (`[{ number: 1, title: 'Your info' }, …]`), all `as const satisfies …`.
- **Pure functions (`lib/pricing.ts`):**
  - `priceFor(item: { monthly: number; yearly: number }, billing: Billing): number`.
  - `calculateTotal(plan: Plan, addOns: AddOn[], billing: Billing): number`: the plan price plus the sum of the add-on prices for that billing period.
  - `formatPrice(amount: number, billing: Billing, options?: { sign?: boolean }): string` → `"$9/mo"`, `"$120/yr"`, `"+$1/mo"` with `sign: true`. Whole dollars, no decimals (all prices are integers).
- **Pure functions (`lib/validation.ts`):**
  - `isValidEmail(value)`: trimmed, matches `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
  - `isValidPhone(value)`: only digits, spaces, `+`, `-`, `(`, `)`, with an optional leading `+`, and 7 to 15 digits in total.
  - `validatePersonalInfo(info: PersonalInfo): FormErrors`: for each field, if the trimmed value is empty → `'This field is required'`; else if the email is invalid → `'Please enter a valid email'`; else if the phone is invalid → `'Please enter a valid phone number'`. It returns `{}` when everything is valid.
  - `validatePlan(planId: PlanId | null): FormErrors`: `{ plan: 'Please select a plan' }` when `null`, else `{}`.
- **Composable actions (`createSubscriptionForm`):**
  - `next(): boolean`: step 1 → `errors = validatePersonalInfo(info)`; step 2 → `errors = validatePlan(planId)`; step 3 → no validation (add-ons are optional); step 4 → `confirm()`. If `errors` is empty it advances (`goTo(step + 1)`) and returns `true`; otherwise it stays on the step and returns `false`.
  - Focusing the first invalid control is **not** the composable's job: `App.vue`'s submit handler calls `next()`, and on `false` waits for `nextTick()` and focuses `[aria-invalid="true"], [data-invalid] input` (the field's input, or the first plan radio via `data-invalid` on the plan fieldset). This keeps the composable free of DOM code; the cost is an implicit contract between `App.vue` and the step markup, documented by a comment in `StepSelectPlan.vue`.
  - `back()`: `goTo(step - 1)` (no validation, nothing entered is lost).
  - `goBackTo(step)`: only to a step `<` the current one (used by "Change" → 2), so it can never skip validation.
  - `goTo(step)` (internal): sets `step`, clears `errors`, sets `navigated = true`.
  - `selectPlan(id)`: sets `planId` and clears `errors.plan`.
  - The `v-model` on `BillingToggle` writes `state.billing` directly; the selected plan and add-ons are kept.
  - `toggleAddOn(id)`: adds or removes the id (`selectedAddOns` restores the catalog order).
  - `confirm()` (internal, called by `next()` on step 4): `confirmed = true`. Nothing is sent anywhere; the page is a front-end mock.
  - `computed`: `plan` (catalog lookup or `null`), `selectedAddOns` (in catalog order), `total` (`calculateTotal`, 0 with no plan).
- **When errors show:** errors only appear after "Next Step" is pressed. After that, while the user types, a `watch` on `info` re-runs `validatePersonalInfo` for the fields that already have an error, so a fixed field's message disappears at once and an untouched field doesn't get a new one. Selecting a plan clears `errors.plan`.
- **Focus management:** on every step change, focus the step's h1 (wait for `nextTick()` after `step` changes, then call `heading.focus()`). After "Confirm", focus the "Thank you!" h1.
- **API / persistence:** none.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `favicon-32x32.png` | `public/` | `index.html` | relative `href="./favicon-32x32.png"` |
| `Ubuntu-Regular.ttf`, `Ubuntu-Medium.ttf`, `Ubuntu-Bold.ttf` | `src/assets/fonts/` | `_fonts.scss` | `@font-face` with weights 400/500/700 |
| `bg-sidebar-mobile.svg` | `src/assets/images/` | `StepSidebar.vue` (CSS) | 375×172, `background-size: cover` |
| `bg-sidebar-desktop.svg` | `src/assets/images/` | `StepSidebar.vue` (CSS, `mq(lg)`) | 274×568, `background-size: cover`, anchored bottom |
| `icon-arcade.svg`, `icon-advanced.svg`, `icon-pro.svg` | `src/assets/images/` | `PlanOption.vue` | 40×40, `alt=""` (the name follows) |
| `icon-checkmark.svg` | `src/assets/images/` | `AddOnOption.vue` (CSS background on `:checked`) | 12×9 |
| `icon-thank-you.svg` | `src/assets/images/` | `ThankYou.vue` | 80×80, `alt=""` |

The starter's `design/`, `preview.jpg`, `index.html`, `README*.md`, `AGENTS.md`, `CLAUDE.md` and `.gitignore` are not copied.

## 11. Tests
Runner: Vitest (`src/**/*.test.ts`, Node environment) + Playwright (Chromium, `tests/e2e/`).

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `validatePersonalInfo` | all three fields `''` (and one of `'   '`) | `{ name, email, phone }` all `'This field is required'` |
| 2 | `validatePersonalInfo` | name `'Vanessa Mint'`, email `'vanessamint@'`, phone `'+1 234 567 890'` | only `{ email: 'Please enter a valid email' }` |
| 3 | `validatePersonalInfo` | valid values with surrounding spaces; and phone `'call me'` | `{}` for the first; `{ phone: 'Please enter a valid phone number' }` for the second |
| 4 | `validatePlan` | `null`; `'pro'` | `{ plan: 'Please select a plan' }`; `{}` |
| 5 | `calculateTotal` | Arcade + Online service + Larger storage, `'monthly'` | `12` |
| 6 | `calculateTotal` | same selection `'yearly'`; Pro with no add-ons `'yearly'` | `120`; `150` |
| 7 | `formatPrice` | `(9, 'monthly')`, `(120, 'yearly')`, `(2, 'monthly', { sign: true })` | `"$9/mo"`, `"$120/yr"`, `"+$2/mo"` |

### Browser tests (1-3), `tests/e2e/multi-step-form.spec.ts`
| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Validation messages on step 1 | Click "Next Step" with empty fields; then fill Name "Vanessa Mint", Email "vanessamint@", Phone "+1 234 567 890" and click "Next Step" | First: 3 × "This field is required", the Name input is focused and has `aria-invalid="true"`. Then: only "Please enter a valid email" is shown, the heading is still "Personal info" |
| 2 | Complete the sequence (monthly) | Fill valid info → Next; click "Next Step" with no plan → see "Please select a plan"; choose Arcade → Next; check "Online service" and "Larger storage" → Next; click "Confirm" | Summary shows "Arcade (Monthly)", "$9/mo", "+$1/mo", "+$2/mo", "Total (per month)" and "$12/mo"; after Confirm the heading "Thank you!" is visible and focused, and the nav buttons are gone |
| 3 | Go back and change to yearly | Reach the summary as in test 2; click "Change"; switch "Yearly billing" on; Next; Next | Step 2 shows "$90/yr" and "2 months free"; Arcade is still checked; step 3 still has the 2 add-ons checked and shows "+$10/yr"; the summary shows "Arcade (Yearly)", "Total (per year)" and "$120/yr". Then "Go Back" ×3 → step 1 still has "Vanessa Mint" in the Name field |

Use role-based locators (`getByRole('heading', { name: 'Select your plan' })`, `getByRole('radio', { name: /Arcade/ })`, `getByRole('switch', { name: 'Yearly billing' })`, `getByRole('checkbox', { name: /Online service/ })`), so the tests also check the accessible names. A shared `fillPersonalInfo(page)` helper keeps tests 2 and 3 short.

## 12. Accessibility
- **Landmarks:** `<nav aria-label="Form progress">` for the step indicator, `<main>` for the card, one `<h1>` per step (the step heading). The attribution footer from the starter is dropped (assumption 9).
- **Progress:** `aria-current="step"` on the active `<li>`; the mobile labels are visually hidden, not `display: none`, so "Step 2 Select plan" is still read.
- **Forms:** every input has a `<label for>`; errors are linked with `aria-describedby` and marked with `aria-invalid="true"`; `novalidate` on the form so the browser's own bubbles don't compete with the design's messages; `autocomplete` tokens on the three fields.
- **Custom controls on native inputs:** plans = radios in a `<fieldset>` (arrow keys move between them), add-ons = checkboxes, billing = `<input type="checkbox" role="switch">`. Never `div`s with click handlers. The "Monthly"/"Yearly" words are `aria-hidden` mouse shortcuts that set the value; the switch alone is the keyboard and screen-reader control.
- **Focus:** visible `:focus-visible` ring (2px purple-600 outline, 2px offset) on every interactive element; plan/add-on cards show it with `:has(:focus-visible)`. Focus moves to the new step's h1 on every step change, and to the first invalid control after a failed "Next Step".
- **Announcements:** moving focus to the h1 announces each new step; the errors are read through `aria-describedby` when focus lands on the invalid input. The plan error uses `role="alert"`, so it is announced even though focus goes to a radio.
- **Contrast:** grey-500 on white is about 2.6:1, which fails WCAG AA for body text. It is the design's color for descriptions and Go Back. Keep it to match the design, and list it as a known deviation in the root README, under the Advanced table (assumption 10).
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` removes the switch knob transition and any step fade.
- **Zoom / 320px:** no horizontal scroll; the mobile sticky nav must not cover the focused input (add `scroll-padding-bottom: 5rem` on `html` for mobile).

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `advanced` in `docs/assets/rawProjectsData.json` (it is empty today, so this is the first Advanced card):
```json
{
  "url": "./advanced/multi-step-form/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/v1676299213/Challenges/tn6hip0khjvu4qrhww7r.jpg",
  "name": "Multi-step Form",
  "title": "VUE - TS - SASS",
  "subtitle": ""
}
```
And in the root `README.md`, replace the combined "### 🟧 Advanced · 🟥 Guru / Coming soon 🧰" block with an Advanced table (same columns as the other levels), and keep a "### 🟥 Guru" heading with "Coming soon 🧰":
```
### 🟧 Advanced

| Project | Stack | Links |
| --- | --- | --- |
| Multi-step Form | Vue · TypeScript · SASS | [Code](docs/advanced/multi-step-form/) · [Live](https://josechallenges.netlify.app/advanced/multi-step-form/dist/) |

### 🟥 Guru

Coming soon 🧰
```

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px for all 5 screens, monthly and yearly
- [ ] Layout adapts at `md` (48rem) and `lg` (56.25rem) without horizontal scroll (down to 320px), and holds at 1920px
- [ ] All interactive states implemented: input hover/focus/error, plan card hover/checked, add-on hover/checked, switch, Go Back / Next Step / Confirm / Change hover, focus-visible everywhere, active step circle
- [ ] All user stories in section 3 work, with the mouse and with the keyboard alone
- [ ] Accessible: keyboard operable, visible focus, focus moves to each new step heading, valid semantic HTML, errors linked to their fields
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors; `npm run build` has no type errors; `npm run lint` is clean
- [ ] Works when served with `npx serve docs` from `/advanced/multi-step-form/dist/`, no broken font, icon or background paths
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); the JSON files in section 4 are un-ignored; `dist/` is committed
- [ ] Showcase JSON (first card in Advanced) and README updated

## 15. Assumptions
1. **No plan is preselected.** The designs show Arcade selected, but the brief asks for a message when "a step is submitted, but no selection has been made", which needs an empty starting state. Step 3 (add-ons) is optional, so it has no "no selection" error.
2. **Design inconsistencies, resolved:** the monthly total reads "+$12/mo" but the yearly total reads "$120/yr". The total is not an add-on, so both drop the "+" ("$12/mo"). The mobile yearly summary says "Arcade (Monthly)"; the label follows the billing ("Arcade (Yearly)"). The mobile yearly plan screen bolds "Monthly"; the active label follows the switch. "Customizable profile" vs "Customizable Profile": the lowercase form (used in most designs) wins.
3. **Validation messages** beyond the design's "This field is required": "Please enter a valid email", "Please enter a valid phone number" and "Please select a plan". Phone accepts 7-15 digits with spaces, `+`, `-`, parentheses.
4. **The step indicator is not clickable.** The designs show no hover state for it, and only "Go Back" and "Change" navigate backwards.
5. **Tablet layout** is not in the designs: the mobile structure with a centered 540px card up to 56.25rem, then the desktop card (section 7).
6. **Desktop breakpoint at 56.25rem (900px)**, not 64rem: the 940px card fits from about 900px with a flexible right column.
7. **"support@loremgaming.com"** is rendered as a `mailto:` link styled like the surrounding text, with an underline on hover.
8. **Input hover** (border purple-600) is not in the designs; it is added so inputs have a hover state like the cards.
9. **Attribution footer** from the starter is not included (it doesn't fit the fixed card layout and the mobile sticky nav).
10. **Grey-500 text contrast** stays as designed (it fails AA on white); noted as a known deviation.
11. **Hover colors** `--color-blue-950-hover` and `--color-purple-600-hover` are read from the active-state images; they are not in the style guide.
12. **Changing billing keeps the selection** (plan and add-ons); only their displayed prices change.
13. **After "Confirm"** there is no way to start over except a reload (the design shows no button).

## 16. Implementation plan
Tickets: 1 · single ticket (one page, fixed local data, no API or persistence, 8 steps). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Multi-step form
- **Done when:** every user story in section 3 and every acceptance criterion in section 14 pass.
- **Depends on:** none
- **Branch:** `feature/multi-step-form`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `multi-step form: scaffold vue ts with sass, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts`, `tsconfig.app.json`, `tsconfig.node.json`, `package.json` scripts, `.oxlintrc.json`, `playwright.config.ts`, `index.html`, `public/favicon-32x32.png`, `src/assets/`, root `.gitignore` | `npm run dev` shows an empty shell with no console errors; `npm run build` writes `dist/index.html`; `npm run lint` and `npm run typecheck` run; the three `git check-ignore` checks print the expected rules |
| T1.2 | `multi-step form: types, catalog, pricing and validation with unit tests` | `src/types.ts`, `data/catalog.ts`, `lib/pricing.ts`, `lib/validation.ts`, `lib/*.test.ts` | `npm run test:run`: the 7 unit tests pass; `npm run typecheck` and `npm run lint` clean |
| T1.3 | `multi-step form: scss tokens and fonts, form composable, sidebar, card shell, nav and first build` | `styles/**`, `main.ts`, `composables/useSubscriptionForm.ts`, `App.vue`, `StepSidebar.vue`, `StepHeader.vue`, `FormNav.vue`, placeholder step components, `dist/` | Ubuntu renders on a blue-100 page; mobile shows the header image + circles, the overlapping card and the bottom nav; from 900px the 940px card with the sidebar; Next/Back move between placeholder steps and the active circle follows; `npx serve docs` shows it at `/advanced/multi-step-form/dist/` with fonts and backgrounds loading |
| T1.4 | `multi-step form: personal info step with field validation` | `FormField.vue`, `steps/StepPersonalInfo.vue`, `useSubscriptionForm.ts` | empty Next shows 3 "This field is required" and focuses Name; "vanessamint@" shows the email message; fixing a field clears only its message; valid data moves to step 2 and focuses its h1 |
| T1.5 | `multi-step form: plan cards and billing toggle` | `PlanOption.vue`, `BillingToggle.vue`, `steps/StepSelectPlan.vue` | Next with no plan shows "Please select a plan"; arrow keys move between plans; the switch and the Monthly/Yearly words change prices to `/yr` and show "2 months free"; rows on mobile, 3 columns from 48rem |
| T1.6 | `multi-step form: add-ons, summary with change link, confirm and thank you` | `AddOnOption.vue`, `steps/StepAddOns.vue`, `steps/StepSummary.vue`, `steps/ThankYou.vue`, `FormNav.vue` | the design selection gives "$12/mo" monthly and "$120/yr" yearly in the summary; "Change" goes to step 2 with everything kept; Confirm shows the thank-you screen with no nav and step 4 still active |
| T1.7 | `multi-step form: hover and focus states, focus management, responsive and a11y polish` | components' scoped styles, `_base.scss`, `useSubscriptionForm.ts` | every state in section 8 matches the active-states images; a keyboard-only run through the 5 screens never loses focus; no horizontal scroll at 320px; the sticky nav doesn't cover focused inputs; reduced motion removes the knob transition |
| T1.8 | `multi-step form: e2e tests, build and showcase card` | `tests/e2e/multi-step-form.spec.ts`, `dist/`, `docs/assets/rawProjectsData.json`, root `README.md` | `npm run test:e2e`: the 3 browser tests pass; `npm run build` clean; the card shows first in the Advanced tab of `npx serve docs` and opens the working page |
