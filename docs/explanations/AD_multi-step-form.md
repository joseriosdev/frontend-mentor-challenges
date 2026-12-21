# Multi-step Form: how it works

## Summary

A 4-step subscription form for a gaming service, built with **Vue 3** (Composition API, `<script setup lang="ts">`), **TypeScript** and **SASS**, bundled by **Vite**. Step 1 asks for personal info, step 2 for a plan and monthly or yearly billing, step 3 for optional add-ons, and step 4 shows a summary and a "Confirm" button that leads to a thank-you screen. The main things to take away:

- **One composable owns the whole form.** `createSubscriptionForm()` holds a single `reactive` state and the only functions allowed to change it. It is shared with `provide` / `inject` through a typed `InjectionKey`, so no props are passed through the layout.
- **Pure core, thin components:** pricing and validation are plain TypeScript functions with no Vue import, so Vitest tests them in Node. The components only display what the state says.
- **Derived state with `computed`:** the selected plan, the add-ons and the total are calculated from the state, never stored next to it.
- **A finite set of states instead of a router:** `step` (1 to 4) plus `confirmed` decide which screen shows, through `<component :is>`.
- **Accessible custom controls built on native inputs:** the plan cards are radios, the add-ons are checkboxes and the billing toggle is `role="switch"`. Focus moves to each new step's heading, and to the first invalid field after a failed "Next Step".

### Stack

- Vue 3 (Composition API) + TypeScript, built with Vite
- SASS (partials, mixins, design tokens), self-hosted Ubuntu font
- **Tests:** Vitest (unit) and Playwright (browser, Chromium)
- **Linting:** Oxlint, with `vue-tsc` for type checking

### Flow Diagram

```mermaid
flowchart TD
  load["main.ts mounts App.vue"] --> create["createSubscriptionForm(): one reactive state"]
  create -->|"provide / inject"| step{"state.step"}
  step -->|"1"| info["Personal info"]
  step -->|"2"| plan["Plan and billing"]
  step -->|"3"| addons["Add-ons"]
  step -->|"4"| summary["Summary: computed plan, add-ons, total"]
  info --> next["Next Step: form.next()"]
  plan --> next
  addons --> next
  next --> valid{"Step valid?"}
  valid -->|"no"| errors["Show errors, focus the first invalid field"]
  errors -->|"user fixes the field"| next
  valid -->|"yes: step + 1, focus the new heading"| step
  summary -->|"Change: goBackTo(2)"| step
  summary -->|"Confirm"| thanks["Thank you! (confirmed = true)"]
```

## The Flow

```
index.html ─ <div id="app"> ─ src/main.ts: import styles/main.scss; createApp(App).mount('#app')
App.vue
 ├─ form = createSubscriptionForm()   reactive state + computed + actions
 ├─ provide(SUBSCRIPTION_FORM_KEY, form)
 └─ <div class="page"><div class="card">
     ├─ <StepSidebar :current="state.step">      <nav><ol> 4 steps, aria-current="step"
     └─ <main><form novalidate @submit.prevent="onSubmit">
         ├─ <ThankYou v-if="state.confirmed">
         ├─ <component :is="STEP_COMPONENTS[state.step]" v-else>
         │     StepPersonalInfo · StepSelectPlan · StepAddOns · StepSummary
         │     each one: useSubscriptionForm() → reads state, calls actions
         └─ <FormNav v-if="!state.confirmed">     Go Back (type=button) · Next Step / Confirm (type=submit)
```

1. **Load:** the build in `dist/` has one hashed JS file, one CSS file (global styles plus every component's scoped styles), the three Ubuntu fonts and the SVGs. `main.ts` imports the global SCSS once and mounts `App`.
2. **State:** `App.vue` calls `createSubscriptionForm()` once. It returns a `reactive` object (`step: 1`, empty `info`, `planId: null`, `billing: 'monthly'`, no add-ons, no errors, `confirmed: false`) plus the `computed` values and the actions. `provide` makes that object available to every component below `App`.
3. **Render:** `STEP_COMPONENTS[state.step]` picks `StepPersonalInfo`. Each step component calls `useSubscriptionForm()` (an `inject`), reads what it needs and binds its inputs with `v-model`.
4. **Typing:** `v-model="state.info.name"` writes directly into the reactive state. A `watch` re-validates only the fields that already show an error, so a message disappears as soon as the user fixes the field.
5. **"Next Step" (or Enter in a field):** the button is `type="submit"`, so the form's `submit` event runs `onSubmit()` → `form.next()`. `next()` validates the current step with a pure function:
   - **Errors:** they are stored in `state.errors`, `next()` returns `false`, and `App.vue` waits for `nextTick()` and focuses the first invalid control.
   - **Valid:** `goTo(step + 1)` updates `step`, Vue swaps the step component, the new `StepHeader` mounts and focuses its `<h1>`, and the sidebar circle follows.
6. **Step 2:** choosing a radio calls `selectPlan(id)`. The billing switch writes `state.billing` through `v-model`, and every price on screen is recalculated because they all derive from `billing`.
7. **Step 4:** the summary reads only the `computed` values `plan`, `selectedAddOns` and `total`. "Change" calls `goBackTo(2)`; nothing is lost because the state lives in the composable, not in the step components that get unmounted.
8. **"Confirm":** `next()` on step 4 sets `confirmed = true`. `ThankYou` replaces the step, the nav disappears, and focus moves to "Thank you!". Nothing is sent anywhere and nothing is saved: a reload starts over.

## Files Changed

**docs/advanced/multi-step-form/src/types.ts** (new)
Every type of the domain: the id unions (`PlanId`, `AddOnId`), `Billing`, `StepNumber = 1 | 2 | 3 | 4`, the catalog shapes and `FormState`. Putting them first means the rest of the code is checked against one description of the data.

**src/data/catalog.ts** (new)
The plans, add-ons and step titles as `as const satisfies readonly Plan[]` constants. It has **no asset imports** on purpose, so the unit tests can import it in Node without Vite's asset pipeline.

**src/lib/pricing.ts**, **src/lib/validation.ts** (new) and their `*.test.ts`
Pure functions: `priceFor`, `calculateTotal`, `formatPrice`, `isValidEmail`, `isValidPhone`, `validatePersonalInfo`, `validatePlan`. They are the business rules, kept apart from Vue so they are easy to test and reuse.

**src/composables/useSubscriptionForm.ts** (new)
The heart of the app: the state, the derived values, the actions, the live re-validation `watch`, the typed injection key and the `useSubscriptionForm()` helper.

**src/App.vue** (new)
Creates and provides the form, maps step numbers to components, owns the `<form>` and its submit handler (including "focus the first invalid control"), and lays out the page for mobile and desktop.

**src/components/** (new)
- `StepSidebar.vue`: the progress indicator (circles on mobile, labelled list on desktop).
- `StepHeader.vue`: the `<h1>` + description of each step, and the "focus the heading on mount" logic.
- `FormField.vue`: label + error + input, with its own `v-model` through `defineModel`.
- `PlanOption.vue`, `BillingToggle.vue`, `AddOnOption.vue`: the custom-looking controls built on native inputs.
- `FormNav.vue`: Go Back / Next Step / Confirm, a sticky bar on mobile.
- `steps/*.vue`: one component per screen, thin: they read state and call actions.

**src/styles/** (new)
`main.scss` loads `_tokens` (CSS custom properties), `_fonts` (`@font-face`) and `_base` (reset, `.visually-hidden`, reduced motion) once. `abstracts/` holds only Sass that emits no CSS (breakpoints and mixins), so every component can `@use` it without duplicating CSS.

**tests/e2e/multi-step-form.spec.ts** (new)
Three Playwright tests, each one a user story: validation on step 1, the whole monthly flow, and going back to switch to yearly.

**Config:** `vite.config.ts`, `playwright.config.ts`, `.oxlintrc.json`, `tsconfig*.json`, `package.json`, `index.html` (new).
**Assets:** `public/favicon-32x32.png`, `src/assets/fonts/*.ttf`, `src/assets/images/*.svg` (copied from the starter, binary or not worth reading).
**Repo files:** root `.gitignore` (4 `!` rules), `README.md` (Advanced table + contrast note), `docs/assets/rawProjectsData.json` (first Advanced card).
**Generated:** `dist/` by `npm run build`; `package-lock.json` by `npm install`.

## Code Walkthrough

### 1. The pure rules: pricing and validation

- Where: [pricing.ts:6-22](docs/advanced/multi-step-form/src/lib/pricing.ts#L6-L22), [validation.ts:25-41](docs/advanced/multi-step-form/src/lib/validation.ts#L25-L41)
- Prices are whole dollars stored once per period (`monthly: 9, yearly: 90`), so a price is just a property lookup:

```ts
export function priceFor(item: Priced, billing: Billing): number {
  return item[billing]
}
export function calculateTotal(plan: Plan, addOns: readonly AddOn[], billing: Billing): number {
  return addOns.reduce((sum, addOn) => sum + priceFor(addOn, billing), priceFor(plan, billing))
}
```

- `item[billing]` works because the `Billing` type (`'monthly' | 'yearly'`) has exactly the names of the price fields. TypeScript checks it: a typo in either place is a compile error.
- `validatePersonalInfo` returns an object with **one message per invalid field**, and `{}` when everything is valid. "Valid" therefore means "no keys", which makes `next()` simple. Order matters: an empty field gets "This field is required" before the format checks run.
- **Why pure:** no Vue, no DOM, same input → same output. That is what lets [validation.test.ts](docs/advanced/multi-step-form/src/lib/validation.test.ts) run in Node in milliseconds.

### 2. The composable: one owner for the state

- Where: [useSubscriptionForm.ts:22-124](docs/advanced/multi-step-form/src/composables/useSubscriptionForm.ts#L22-L124)
- `reactive<FormState>({...})` makes a deeply reactive object. Vue tracks every property read during rendering and re-renders only what depends on a property when it changes.
- The derived values are `computed`:

```ts
const plan = computed<Plan | null>(() => PLANS.find((p) => p.id === state.planId) ?? null)
const selectedAddOns = computed<AddOn[]>(() =>
  ADD_ONS.filter((addOn) => state.addOnIds.includes(addOn.id)),
)
const total = computed(() =>
  plan.value ? calculateTotal(plan.value, selectedAddOns.value, state.billing) : 0,
)
```

- The state stores only **ids** (`planId`, `addOnIds`), never copies of plan objects. `selectedAddOns` filters the catalog, so the add-ons always come back in catalog order, whatever order the user clicked them in.
- The actions are the only way to change the state: `next`, `back`, `goBackTo`, `selectPlan`, `toggleAddOn` (plus `v-model` on the inputs). `goTo` and `confirm` stay internal, called by `next()` and `back()`.
- `goBackTo(step)` only goes **backwards** (`if (step < state.step)`), so "Change" can never skip a step's validation.
- `navigated` is a `ref(false)` returned as `readonly(...)`: components can read it but not change it. It stays `false` until the first step change, so the page doesn't steal focus on load.

### 3. Sharing the state: `provide` / `inject` with a typed key

- Where: [useSubscriptionForm.ts:126-135](docs/advanced/multi-step-form/src/composables/useSubscriptionForm.ts#L126-L135), [App.vue:14-16](docs/advanced/multi-step-form/src/App.vue#L14-L16)

```ts
export type SubscriptionForm = ReturnType<typeof createSubscriptionForm>
export const SUBSCRIPTION_FORM_KEY: InjectionKey<SubscriptionForm> = Symbol('subscription-form')

export function useSubscriptionForm(): SubscriptionForm {
  const form = inject(SUBSCRIPTION_FORM_KEY)
  if (!form) throw new Error('useSubscriptionForm() needs createSubscriptionForm() provided by an ancestor')
  return form
}
```

- `ReturnType<typeof ...>` derives the type from the function, so the type can never fall out of sync with what the function returns.
- An `InjectionKey<T>` is a `Symbol` that carries a type. `inject(KEY)` therefore returns `SubscriptionForm | undefined` instead of `unknown`.
- The `throw` turns a silent `undefined` (a component used outside `App`) into a clear error message.
- **Why not props:** `FormNav` and the 4 steps all need the form. Passing it through `App` → `main` → `form` → each child is "prop drilling". Provide/inject skips the middle layers.

### 4. Step switching without a router

- Where: [App.vue:19-24](docs/advanced/multi-step-form/src/App.vue#L19-L24), [App.vue:43-44](docs/advanced/multi-step-form/src/App.vue#L43-L44)

```ts
const STEP_COMPONENTS: Record<StepNumber, Component> = {
  1: StepPersonalInfo, 2: StepSelectPlan, 3: StepAddOns, 4: StepSummary,
}
```
```html
<ThankYou v-if="state.confirmed" />
<component :is="STEP_COMPONENTS[state.step]" v-else />
```

- `<component :is>` is Vue's **dynamic component**: it renders whatever component the expression gives. Changing `state.step` unmounts the old step and mounts the new one.
- `Record<StepNumber, Component>` makes TypeScript require all 4 keys: forget one and the build fails.
- **Trade-off:** with no router there are no URLs per step, the browser's Back button leaves the page, and a reload starts over. That's fine for a short form with no persistence; a router plus saved state would be the next step for a real product.

### 5. Submitting, validating and moving focus

- Where: [useSubscriptionForm.ts:78-85](docs/advanced/multi-step-form/src/composables/useSubscriptionForm.ts#L78-L85), [App.vue:28-33](docs/advanced/multi-step-form/src/App.vue#L28-L33)

```ts
async function onSubmit() {
  if (form.next()) return
  // Invalid: wait for Vue to render the errors, then take the user to the first one.
  await nextTick()
  formEl.value?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] input')?.focus()
}
```

- The `<form>` has `novalidate` (the browser's own error bubbles would clash with the design) and `@submit.prevent` (no page reload). Because "Next Step" is a real `type="submit"`, pressing Enter in any field submits too, for free.
- `next()` returns `true` or `false` and never touches the DOM. Finding and focusing the invalid control is the job of `App.vue`, the component that owns the `<form>`.
- `nextTick()` matters: right after `next()` the errors are in the state but **not yet in the DOM**. Vue batches DOM updates, and `nextTick()` waits for that update so the `aria-invalid` attributes exist when we query them.
- **Weak spot:** the selector `[data-invalid] input` is an implicit contract with `StepSelectPlan.vue`, which sets `data-invalid` on its fieldset. Rename the attribute there and focus silently stops moving. A comment in that file points this out.

### 6. Errors that appear late and disappear early

- Where: [useSubscriptionForm.ts:48-58](docs/advanced/multi-step-form/src/composables/useSubscriptionForm.ts#L48-L58)

```ts
watch(
  () => [state.info.name, state.info.email, state.info.phone],
  () => {
    const fresh = validatePersonalInfo(state.info)
    for (const field of INFO_FIELDS) {
      if (!state.errors[field]) continue
      if (fresh[field]) state.errors[field] = fresh[field]
      else delete state.errors[field]
    }
  },
)
```

- Showing errors while someone types their first character is hostile. Here errors appear only after "Next Step". After that, the `watch` re-validates on every keystroke, but it **only updates fields that already have an error**. Fixing a field clears its message at once, and a field the user hasn't reached yet never gets a new one.
- The watch source is a getter returning the 3 values, so it fires only when one of them changes.
- `delete state.errors[field]` is reactive in Vue 3 (it uses Proxies; Vue 2 needed `Vue.delete`).

### 7. A custom `v-model`: `defineModel`

- Where: [FormField.vue:14](docs/advanced/multi-step-form/src/components/FormField.vue#L14), [BillingToggle.vue:5-9](docs/advanced/multi-step-form/src/components/BillingToggle.vue#L5-L9)

```ts
const model = defineModel<string>({ required: true })   // FormField
const model = defineModel<Billing>({ required: true })  // BillingToggle
```

- `defineModel` (Vue 3.4+) declares a `modelValue` prop plus an `update:modelValue` event and gives you a ref: reading it reads the prop, writing it emits the event. The parent just writes `<FormField v-model="state.info.name">`, like on a native input.
- `BillingToggle` turns a checkbox (`true`/`false`) into the domain type `'monthly' | 'yearly'`. The parent never deals with booleans.

### 8. Accessible controls on native inputs

- Where: [PlanOption.vue:20-35](docs/advanced/multi-step-form/src/components/PlanOption.vue#L20-L35), [AddOnOption.vue:61-84](docs/advanced/multi-step-form/src/components/AddOnOption.vue#L61-L84), [BillingToggle.vue:13-37](docs/advanced/multi-step-form/src/components/BillingToggle.vue#L13-L37)
- **Plan cards:** each card is a `<label>` wrapping an invisible `<input type="radio" name="plan">`, all inside a `<fieldset>`. Native radios give arrow-key navigation, "one of many" behaviour and the `radio` role for free. Since the input is invisible, the card draws the focus ring:

```scss
&:has(:focus-visible) {
  @include focus-ring;
}
```

- **Add-ons:** real checkboxes restyled with `appearance: none`. The browser stops drawing the box, but the checkbox keeps its keyboard support, its role and its label. When checked, the checkmark SVG is the background.
- **Billing:** `<input type="checkbox" role="switch" aria-label="Yearly billing">`. A switch is announced as "on/off", which fits an immediate setting better than "checked". The words "Monthly" and "Yearly" are `aria-hidden` spans with a click handler: mouse shortcuts only, so keyboard and screen-reader users have one control instead of three.
- The rule here: **never a `div` with a click handler as the real control.** Native elements bring focus, keyboard support and semantics with them.

### 9. Focus on every new step

- Where: [StepHeader.vue:12-14](docs/advanced/multi-step-form/src/components/StepHeader.vue#L12-L14), [ThankYou.vue:8](docs/advanced/multi-step-form/src/components/steps/ThankYou.vue#L8)

```ts
onMounted(() => {
  if (navigated.value) heading.value?.focus()
})
```

- In a single-page app, changing the step doesn't load a new page, so screen readers announce nothing. Moving focus to the new `<h1>` makes them read the step's title. Without it, a keyboard user would also be left on a button that no longer exists.
- `tabindex="-1"` lets a script focus the heading without adding it to the Tab order. `outline: none` on it is fine because it isn't interactive.
- Each step is a **new component instance**, so `onMounted` runs on every step change; no `watch` on `step` is needed.
- `useTemplateRef('heading')` (Vue 3.5) gets the element matching `ref="heading"` in the template.

### 10. One DOM, two layouts

- Where: [App.vue:58-132](docs/advanced/multi-step-form/src/App.vue#L58-L132), [FormNav.vue:29-41](docs/advanced/multi-step-form/src/components/FormNav.vue#L29-L41), [StepSidebar.vue:31-97](docs/advanced/multi-step-form/src/components/StepSidebar.vue#L31-L97)
- **Mobile (base styles):** `.page` is a `min-height: 100dvh` flex column, and every wrapper down to the `<form>` uses `flex: 1` so the form fills the screen. The sidebar is a 172px band; the white step box pulls itself up over it with `margin-top: -4.5rem`. `FormNav` uses `margin-top: auto` (pushed to the bottom) and `position: sticky; bottom: 0`, so it stays at the bottom of the viewport while the content scrolls.
- **Desktop (`mq(lg)`, 900px+):** `.card` becomes a 2-column grid (`17.125rem 1fr`) with the sidebar on the left, and the nav becomes `position: static` at the bottom of the right column.
- The sidebar labels use `visually-hidden` on mobile, not `display: none`, so "Step 2 Select plan" is still read by screen readers. `visually-hidden-undo` brings them back on desktop.
- `scroll-padding-bottom: 5rem` on `html` ([_base.scss:13-20](docs/advanced/multi-step-form/src/styles/_base.scss#L13-L20)) stops the sticky nav from covering the field that is focused.

### 11. Sass modules and scoped styles

- Where: [abstracts/_mixins.scss](docs/advanced/multi-step-form/src/styles/abstracts/_mixins.scss), every `<style scoped lang="scss">`

```scss
@mixin mq($name) {
  @if not map.has-key($breakpoints, $name) {
    @error 'Unknown breakpoint `#{$name}`. Use one of: #{map.keys($breakpoints)}.';
  }
  @media (min-width: map.get($breakpoints, $name)) { @content; }
}
```

- Each component starts with `@use '@/styles/abstracts' as *;`. Those files only contain variables and mixins, which produce **no CSS until used**, so loading them in 15 components doesn't duplicate anything. The tokens, fonts and reset, which do produce CSS, are loaded once from `main.ts`.
- `@error` makes a typo like `mq(desktop)` fail the build with a helpful message instead of creating a broken media query.
- The `hover` mixin wraps `:hover` in `@media (hover: hover)`, so touch screens (which keep `:hover` after a tap) don't leave a button stuck in its hover colour.
- `scoped` makes Vue add a `data-v-xxxx` attribute to the component's elements and to its selectors, so `.plan` in `PlanOption.vue` can't leak into other components. The flip side: a parent's scoped styles don't reach into a child's elements, which is why every component styles its own markup.
- Colours are CSS custom properties (`var(--color-purple-600)`), not Sass variables: they exist at runtime, and every component can read them without importing anything.

## Tooling & Commands

### Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest multi-step-form -- --template vue-ts --no-interactive --no-immediate` | `docs/advanced/` | Scaffolds Vue + TypeScript. `--` passes the flags through npm; `--no-interactive` stops the questions; `--no-immediate` stops it from installing and starting the dev server on its own. |
| delete `.gitignore`, `README.md`, `.vscode/`, `HelloWorld.vue`, `style.css`, the template images | `docs/advanced/multi-step-form/` | The scaffolder's `.gitignore` ignores `dist/`, which must be committed here; the rest is demo content. |
| `npm install` | `docs/advanced/multi-step-form/` | Installs the template's packages: `vue` (runtime), and dev-only `vite`, `@vitejs/plugin-vue` (compiles `.vue` files), `typescript`, `vue-tsc` (type-checks templates). |
| `npm install -D sass` | same | The SCSS compiler that Vite calls for `.scss` files and `<style lang="scss">`. |
| `npm install -D vitest @playwright/test oxlint` | same | `vitest`: unit test runner that reuses `vite.config.ts`; `@playwright/test`: browser tests; `oxlint`: the linter (this repo never uses ESLint). |
| `npx oxlint --init` | same | Creates `.oxlintrc.json`; then set the `typescript`, `import`, `unicorn`, `oxc`, `vue` plugins and ignore `dist/` and the test reports. |
| `npx playwright install chromium` | same | Downloads the Chromium build Playwright drives (once per machine, stored outside the repo). |
| add 4 `!` rules to the root `.gitignore` | repo root | The repo ignores every `*.json`, so `package.json`, `package-lock.json`, `tsconfig*.json` and `.oxlintrc.json` must be un-ignored to be committed. |
| `git check-ignore -v --no-index docs/advanced/multi-step-form/package.json` | repo root | Shows which rule decides a path: a `!` rule means committed. Run it also for `node_modules/x.js` (ignored) and `dist/index.html` (no output: committed). |

### Everyday commands

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | `docs/advanced/multi-step-form/` | After every clone: recreates `node_modules/` from `package-lock.json`. |
| `npm run dev` | same | Vite dev server at `http://localhost:5173` with hot reload: saving a `.vue` or `.scss` file updates the page without losing the form state. |
| `npm run lint` | same | Oxlint on the `.ts` files and the `<script>` blocks of the `.vue` files: unused variables, likely bugs. |
| `npm run typecheck` | same | `vue-tsc -b`: TypeScript over the `.ts` files **and** the templates (a wrong prop or a typo in `{{ }}` is an error). |
| `npm run build` | same | `vue-tsc -b && vite build`: type-checks first, then writes the minified, hashed production files to `dist/`. This is what is committed and deployed. |
| `npm run preview` | same | Serves `dist/` at `http://localhost:4277` to check the real build. |
| `npx serve docs` | repo root | Serves the whole showcase like Netlify. Open `http://localhost:3000/advanced/multi-step-form/dist/`, or the Advanced tab → the card. |

### Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | `docs/advanced/multi-step-form/` | Vitest in watch mode: re-runs the unit tests on every save. |
| `npm run test:run` | same | One run of the 7 unit tests in `src/lib/*.test.ts`, in Node (no browser, no jsdom). |
| `npx vitest run src/lib/pricing.test.ts` | same | Runs a single test file; add `-t "formatPrice"` to run one test by name. |
| `npm run test:e2e` | same | Playwright: builds, starts `vite preview` on 4277 and runs the 3 tests in `tests/e2e/` in Chromium. |
| `npx playwright test -g "yearly"` | same | Runs only the browser tests whose name matches. Add `--headed` to watch the browser, or `--ui` for the step-by-step runner. |

**What each tool does here:**
- **Vite:** in dev, it serves the source files as native ES modules and compiles `.vue` and `.scss` on request, which is why it starts instantly. In build mode it bundles, minifies, extracts the scoped CSS into one file and adds a hash to every file name, so browsers can cache them forever.
- **`base: './'`** in [vite.config.ts](docs/advanced/multi-step-form/vite.config.ts) makes every URL in the build relative. The site lives at `/advanced/multi-step-form/dist/`, not at `/`; with the default `base: '/'` the page would ask for `/assets/index-xxxx.js` at the domain root and get 404s.
- **The `@` alias** points at `src/`, in TypeScript imports and also in Sass `@use` and CSS `url('@/assets/...')`. Vite fingerprints the fonts and SVGs it finds that way and rewrites their URLs.
- **Why `dist/` is committed:** Netlify serves `docs/` as it is, with no build step. The committed build is what goes live, so after any source change, rebuild and commit `dist/`.
- **Playwright's `webServer`** runs `npm run build && npm run preview` before the tests and waits for port 4277. The tests therefore check the production build, the same files the site serves. The project uses its own port so it never reuses a server another project left running.
- **`vue-tsc`** exists because plain `tsc` doesn't understand `.vue` files.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| `<script setup lang="ts">` | every `.vue` | Compile-time sugar for the Composition API: top-level variables and imports are available in the template, with less boilerplate. |
| `reactive` / `ref` / `readonly` | composable | `reactive` for the form object, `ref` for the single `navigated` flag, `readonly` to expose it without allowing writes. |
| `computed` | composable, `StepSummary` | Cached derived values that recalculate only when their inputs change. |
| `watch` with a getter | composable | Re-validates only the fields already in error while the user types. |
| `provide` / `inject` + `InjectionKey<T>` | `App.vue`, composable | Dependency injection down the component tree, with types. |
| `defineProps` / `defineEmits` | `PlanOption`, `AddOnOption`, `StepHeader` | Typed props and events for the presentational components. |
| `defineModel` | `FormField`, `BillingToggle` | Custom `v-model` in one line. |
| `useTemplateRef` + `onMounted` | `App.vue`, `StepHeader`, `ThankYou` | Access to DOM elements for focus management. |
| `nextTick()` | `App.vue` | Waits for Vue's batched DOM update before querying the new error attributes. |
| `<component :is>` | `App.vue` | Dynamic component: renders the active step. |
| `as const satisfies` | `catalog.ts` | Keeps the literal types of the data while still checking it against `Plan[]`. |
| `Record<StepNumber, Component>` | `App.vue` | Forces a component for every step number. |
| `<form novalidate>` + `type="submit"` | `App.vue`, `FormNav` | Enter submits each step; the design's messages replace the browser's bubbles. |
| `aria-invalid`, `aria-describedby` | `FormField` | Screen readers say "invalid" and read the error when the field gets focus. |
| `role="alert"` | `StepSelectPlan` | The plan error is announced even though focus goes to a radio. |
| `aria-current="step"` | `StepSidebar` | Marks the active step for screen readers. |
| `role="switch"` | `BillingToggle` | Announced as an on/off setting instead of a checkbox. |
| `:has(:focus-visible)` | `PlanOption` | Shows the keyboard focus of an invisible radio on its card. |
| `appearance: none` | `AddOnOption`, `BillingToggle` | Restyles native checkboxes and keeps their behaviour. |
| `position: sticky` + `margin-top: auto` | `FormNav` | Bottom bar on mobile that scrolls with the page but stays in view. |
| `100dvh` | `App.vue`, `_base.scss` | "Dynamic" viewport height that follows mobile browsers' collapsing toolbars. |
| `scroll-padding-bottom` | `_base.scss` | Keeps focused inputs above the sticky nav. |
| `@media (hover: hover)` | `hover` mixin | Hover styles only on devices that can really hover. |
| `prefers-reduced-motion` | `_base.scss` | Turns off transitions for people who asked their OS for less motion. |
| Sass `@use` / `@forward`, maps, `@error` | `styles/abstracts/` | Sass modules: namespaced, loaded once, no global `@import`. |
| CSS custom properties | `_tokens.scss` | Design tokens available at runtime in every scoped style. |
| `@font-face` + `font-display: swap` | `_fonts.scss` | Self-hosted fonts; text shows in the fallback font while Ubuntu loads. |

## Patterns & Principles

### Composable as a store (encapsulation)

- **What it is:** a function that bundles reactive state with the operations on it, like a small store without a library.
- **Where it shows up here:** `createSubscriptionForm()`; components never assign to `state.step` or `state.errors` themselves.
- **Why it helps:** the rules ("you can't go forward without validating", "going back clears the errors") live in one place, and every screen follows them automatically.
- **Trade-off / alternative:** `v-model` on `state.info` and `state.billing` still writes the state directly, a pragmatic exception for plain field values. For a bigger app, Pinia gives the same idea with devtools and plugins.

### Dependency injection (provide / inject)

- **What it is:** a component receives what it needs from its context instead of building it or getting it through every layer of props.
- **Where it shows up here:** `App.vue` provides the form; the steps and `FormNav` inject it.
- **Why it helps:** no prop drilling, and the steps don't care where the form comes from. A test could provide a fake form.
- **Trade-off / alternative:** the dependency is less visible than a prop. The small presentational components (`PlanOption`, `AddOnOption`, `FormField`) deliberately use props and events instead, which keeps them reusable.

### Functional core, imperative shell

- **What it is:** decisions in pure functions, side effects (DOM, focus, rendering) at the edges.
- **Where it shows up here:** `lib/pricing.ts` and `lib/validation.ts` vs the composable and the components; `next()` decides, `App.vue` moves focus.
- **Why it helps:** the rules are testable in Node in milliseconds, and the code that touches the DOM is small and easy to find.
- **Trade-off / alternative:** a little more plumbing (`next()` returns a boolean so `App.vue` knows whether to move focus).

### Single source of truth and derived state

- **What it is:** store each fact once, and calculate everything else from it.
- **Where it shows up here:** only `planId`, `addOnIds` and `billing` are stored; `plan`, `selectedAddOns`, `total` and every "/mo" or "/yr" label are `computed`.
- **Why it helps:** the summary can't disagree with the selection, and switching to yearly updates every price at once with no extra code.
- **Trade-off / alternative:** storing the total would mean updating it in every action, and forgetting one would be a bug.

### Finite states instead of routes

- **What it is:** the UI is a function of a small, closed set of states.
- **Where it shows up here:** `StepNumber = 1 | 2 | 3 | 4` plus `confirmed`, mapped to components.
- **Why it helps:** impossible states (step 7, step 0) can't be typed, and there is no router to configure.
- **Trade-off / alternative:** no deep links and no browser Back between steps. A router (or the History API) would add both.

### Presentational vs container components

- **What it is:** some components know about the app's state ("containers"), others only receive props and emit events ("presentational").
- **Where it shows up here:** the `steps/*.vue` inject the form; `PlanOption`, `AddOnOption`, `FormField` and `BillingToggle` know nothing about it.
- **Why it helps:** the presentational ones are easy to reuse and reason about; the state logic stays in a few places.

### Accessibility first: native elements before ARIA

- **What it is:** use the HTML element that already has the behaviour, add ARIA only to fill gaps.
- **Where it shows up here:** radios, checkboxes, a real `<form>` and submit button, `<fieldset>` + `<legend>`, `<nav>` + `<ol>`, `<dl>` in the summary; ARIA only for `aria-current`, `aria-invalid`, `aria-describedby`, `role="switch"` and `role="alert"`.
- **Why it helps:** keyboard support, focus and screen-reader roles come from the browser and can't be forgotten.
- **Trade-off / alternative:** native inputs take more CSS to look custom (`appearance: none`, invisible radio covering the card).

### Mobile first and design tokens

- **What it is:** base styles for small screens, `min-width` queries to add the larger layouts; design values in one named place.
- **Where it shows up here:** the `mq()` mixin with `md` and `lg`; colours, radii and the shadow in `_tokens.scss`.
- **Why it helps:** one DOM serves every layout, and changing a colour is a one-line edit.

## Possible Improvements

*Optional learning exercises, not requirements.*

- **Remove the hidden contract in focus handling.** Instead of `querySelector('[data-invalid] input')`, each step could expose a `focusFirstInvalid()` method with `defineExpose`, and `App.vue` would call it through a template ref on `<component :is>`. Principle: explicit interfaces over implicit coupling.
- **Remove the type casts on the step number.** `(state.step + 1) as StepNumber` is safe today only because of the checks around it. A lookup table `const NEXT: Record<StepNumber, StepNumber | null> = { 1: 2, 2: 3, 3: 4, 4: null }` lets TypeScript prove it. Principle: make illegal states unrepresentable.
- **Persist the form in `sessionStorage`.** A `watch(state, save, { deep: true })` plus validated loading on start would survive a reload. Principle: don't lose user input; and validate anything read from storage.
- **Unit-test the composable.** `createSubscriptionForm()` is plain TypeScript with Vue's reactivity, so Vitest could test "`next()` on step 2 with no plan returns false and sets `errors.plan`" without mounting a component. Principle: test the rules where they live.
- **Fix the contrast.** The design's grey text is about 2.6:1 on white (WCAG AA asks for 4.5:1). A slightly darker grey would pass while looking almost the same. Principle: accessibility over pixel-perfect matching.
