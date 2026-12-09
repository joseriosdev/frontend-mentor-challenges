---
name: create-spec
description: Generate an implementation spec for a new Frontend Mentor challenge and save it to .claude/specs/<level>_<project_name>.md. Use when the user wants to plan or spec a new challenge before building it, giving the frontend tech (HTML/CSS/JS, Web Components, SASS, React, Vue, Svelte, SolidJS, Angular...) and the challenge starter folder (design images, style-guide.md, README brief).
argument-hint: <tech> <starter-folder> [extra notes]
---

# Create a challenge spec

Produce a written spec for one Frontend Mentor challenge. The spec is the plan a developer (the user, or Claude in a later session) follows to build the project in this repo. **Do not write any implementation code** in this skill: only the spec file.

Each challenge is an independent project and may use a different tech. The spec must make the chosen tech concrete: where the source lives, how it is built, and **every command needed, each with a one-line explanation of what it does**.

## Inputs

Arguments given: `$ARGUMENTS`

Expect these parameters, in this order:

1. **Frontend tech** (required): e.g. `HTML CSS JS`, `Web Components`, `SASS`, `React`, `React TS`, `Vue`, `Svelte`, `SolidJS`, `Angular`. Several can be combined (e.g. `React TS SASS`).
2. **Starter folder** (required): local path to the Frontend Mentor starter (often named `<challenge>-main`). It usually contains:
   - `design/`: design images (`mobile-design.jpg`, `desktop-design.jpg`, `active-states.jpg`, state variants)
   - `images/` or `assets/`: icons, svgs, illustrations used by the page
   - `style-guide.md`: widths, colors, typography
   - `README.md`: the brief with the user stories
   - optional data files (`data.json`) and `preview.jpg`
3. **Extra notes** (optional): anything else the user wants in the spec (constraints, libraries, things to practise).

If the tech or starter folder is missing, the path does not exist, or the folder lacks `style-guide.md` or design images, ask the user with AskUserQuestion. Don't guess paths. If the tech is ambiguous (e.g. `Svelte`: plain Svelte + Vite or SvelteKit; `React`: JS or TS), pick the simpler option (plain Vite template, TypeScript if the user said TS) and list it under open questions.

## Steps

### 1. Read every input

- **Style guide**: read it fully. Extract: layout widths (mobile/desktop), colors (with names and their HSL/HEX values), typography (font families, weights, body size), and any extra notes.
- **Images**: list the starter folder recursively. **Open every design image** (`*.jpg`, `*.png`) with the Read tool and study it. Note layout, spacing, alignment, component hierarchy, hover/active/focus states and differences between mobile and desktop. Also list the assets (icons, svgs, illustrations, avatars, fonts) that the final page will use.
- **Brief**: read the starter `README.md` (and the extra notes). Extract the user stories ("Users should be able to...") and any data/API requirements. Read any data file (`data.json`) to know its shape.

### 2. Work out level, names and locations

- **Level**: one of `newbie`, `junior`, `intermediate`, `advanced`, `guru`. Infer it if the brief, the path or the arguments say it. If it can't be inferred with confidence, **ask the user**.
- **Project name**: take it from the challenge title in the brief, or the starter folder name with a trailing `-main` dropped. Derive both forms:
  - `snake_case` for the spec file: `interactive_rating_component`
  - `kebab-case` for folders and URLs: `interactive-rating-component`
- **Spec file**: `.claude/specs/<level>_<project_name>.md`. Create `.claude/specs/` if it doesn't exist. If the file already exists, ask before overwriting.
- **Tech category**, which decides source and deploy locations:

| Category | Techs | Source lives in | Deployed folder |
| --- | --- | --- | --- |
| Static | HTML CSS JS, Web Components | `docs/<level>/<project-name>/` | same folder |
| Static + SASS | any static tech with SASS | `.scss` in `docs/<level>/<project-name>/scss/` | compiled `.css` in the same project folder |
| Build step | React, Vue, Svelte, SolidJS, Angular (any with `package.json`) | `docs/<level>/<project-name>/` | build output in `docs/<level>/<project-name>/dist/` |

  `docs/` is served as-is (Netlify runs no build), so for build-step projects the **build output in `dist/` is committed** next to the source. The source and the built `index.html` are different files, which is why they can't share one folder: the build would overwrite the dev entry. Consequences to write into the spec:
  - The live URL and the showcase `url` point to `dist/`: `./<level>/<project-name>/dist/`. Opening `/<level>/<project-name>/` itself shows the dev `index.html` (a blank page); that is expected.
  - `node_modules/` sits inside `docs/` locally; it is git-ignored, so it never deploys.
  - If the user prefers a separate repo (as with some existing showcase entries), the showcase `url` becomes an absolute URL. Only use this when the user asks for it.

- **Settle blocking decisions now.** Before writing, ask the user (AskUserQuestion, one call, up to 4 questions) every choice that changes the file structure or the setup commands and that the arguments don't already answer. Typical ones:
  - Styling approach for frameworks: CSS Modules, plain global CSS with BEM, SASS, the framework's scoped styles.
  - Framework variant when ambiguous (React JS vs TS, Svelte vs SvelteKit).
  - Anything the designs force (e.g. a routing library for multi-page challenges).
  Put a recommended option first. Write the answers into the spec as decisions, not open questions. Section 13 should then only hold assumptions that don't block the setup (copy, edge cases, missing tablet design).

### 3. Write the spec

Use the template below. Fill every section from the inputs; write `N/A` only when a section truly doesn't apply. Be concrete: real color values, font sizes, measured spacing estimates, exact text seen in the designs, exact file paths and commands.

**Commands are mandatory in every spec** (section 4). Rules:
- List every command needed from an empty folder to a deployed build, in the order they are run: scaffold, install, extra dependencies, dev server, SASS compile/watch, lint/type-check, build, preview the build, serve `docs/` to check the showcase.
- Each command gets a **"Run from"** folder and a **one-line explanation** of what it does and why it is needed.
- Use cross-platform commands (`npm`/`npx`, no shell-specific syntax). Pin scaffolders to `@latest` and state the Node.js version assumed (current LTS).
- Use the "Commands by tech" reference below as the starting point and adapt names and paths to the project.

**Build-step projects must also state** (section 3):
- The config that makes the build work under a sub-path of the showcase site: relative base (`base: './'` in Vite, `--base-href ./` in Angular) and the output folder `dist/` inside the project folder (Vite's default; Angular needs `outputPath` changed, see below).
- The `.gitignore` rules needed. The root `.gitignore` ignores every `*.json` (except the showcase data) and `node_modules/` at any depth. So list the un-ignore lines for the project's JSON files: `!docs/<level>/<project-name>/package.json`, `!docs/<level>/<project-name>/package-lock.json`, `!docs/<level>/<project-name>/tsconfig*.json`, plus any other JSON the source needs (`angular.json`, data files such as `src/data/<name>.json`).
- **The scaffolder's own `.gitignore`**: Vite and Angular templates add a `.gitignore` inside the project that ignores `dist`. Since `dist/` must be committed, the spec says to delete that file (all rules live in the root `.gitignore`).
- How to verify the rules: `git check-ignore -v --no-index <path>` for a JSON file, a `node_modules/` file and a `dist/` file. Read the printed rule, not the exit code: with `-v` it exits 0 even when the matching rule is a `!` un-ignore.
- The scaffold clean-up: remove the template's demo files (e.g. Vite's `public/vite.svg`, `src/assets/react.svg`, demo CSS and counter in `App`, the template `README.md`).
- How static assets are referenced in that tech (`public/` folder vs imported from `src/assets/`).

**Media queries are mandatory in every spec**, even when the design looks the same at all sizes. Always:
- Build **mobile first**, with the style guide's mobile width (usually `375px`) as the base.
- Use `min-width` queries in `rem`/`em`. The style-guide widths (375px, 1440px) are **design canvas sizes, not breakpoints**: put the desktop breakpoint where the desktop layout starts to fit (usually `64rem` / 1024px, sometimes `56.25rem`/900px), and check the layout still holds at 1440px and above (max-width container).
- Add a tablet breakpoint (around `48rem` / 768px) when the layout needs one in between.
- State, per breakpoint, what changes (grid/flex direction, column count, image swap, font sizes, spacing, hidden/shown elements).
- Say where the media queries live for the tech: one stylesheet for static projects; global stylesheet plus each component's own styles for frameworks (Vue/Svelte `<style>` blocks, Angular component styles, CSS Modules in React).

### 4. Finish

Tell the user the path of the spec, the level, names and tech category you picked, the decisions they made in step 2, and the remaining assumptions (things the designs leave unclear). There should be no blocking question left: if one came up while writing, ask it now and update the spec.

## Commands by tech

Reference for section 4 of the spec. Replace `<project-name>` and `<level>`.

**Static (HTML CSS JS, Web Components)**: no install, no build.

| Command | Run from | What it does |
| --- | --- | --- |
| `npx serve docs` | repo root | Serves `docs/` on a local HTTP server. Needed for ES modules / Web Components, which fail when `index.html` is opened via `file://`. |
| `python -m http.server 8080 -d docs` | repo root | Same as above without Node, on port 8080. |

**SASS (added to a static project)**

| Command | Run from | What it does |
| --- | --- | --- |
| `npx sass --watch scss/main.scss css/style.css` | project folder | Recompiles the CSS every time a `.scss` file is saved, while developing. |
| `npx sass scss/main.scss css/style.css --style=compressed --no-source-map` | project folder | Final minified compile; the `.css` is what `index.html` links to and what gets committed. |

**Vite-based (React, Vue, Svelte, SolidJS)**

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest <project-name> -- --template <template>` | `docs/<level>/` | Scaffolds the project. Templates: `react`, `react-ts`, `vue`, `vue-ts`, `svelte`, `svelte-ts`, `solid`, `solid-ts`. The `--` passes the flag through npm to the scaffolder. Then delete the generated `.gitignore` (it ignores `dist`). |
| `npm install` | `docs/<level>/<project-name>/` | Installs the dependencies listed in `package.json` into `node_modules/` (git-ignored). |
| `npm install -D sass` | `docs/<level>/<project-name>/` | (Only with SASS) lets Vite compile `.scss` imports; no separate sass command needed. |
| `npm run dev` | `docs/<level>/<project-name>/` | Starts the Vite dev server with hot reload, for development. |
| `npm run lint` / `npx tsc --noEmit` | `docs/<level>/<project-name>/` | Checks code style (if the template added ESLint) / checks TypeScript types without emitting files. |
| `npm run build` | `docs/<level>/<project-name>/` | Production build into `dist/`, minified and with hashed file names. This is what gets deployed. |
| `npm run preview` | `docs/<level>/<project-name>/` | Serves the production build locally to check it before committing. |

Required `vite.config` options: `base: './'` (relative asset URLs, so it works under `/<level>/<project-name>/dist/`). Keep the default `build.outDir: 'dist'`; Vite empties it on each build, which is safe because it only holds build output.

**Angular**

| Command | Run from | What it does |
| --- | --- | --- |
| `npx @angular/cli@latest new <project-name> --style=css --ssr=false --skip-git` | `docs/<level>/` | Scaffolds the app (use `--style=scss` for SASS). `--ssr=false` because the showcase is static hosting; `--skip-git` because it lives inside this repo. Then delete the generated `.gitignore` (it ignores `/dist`). |
| `npm install` | `docs/<level>/<project-name>/` | Installs dependencies (the CLI usually does this already). |
| `npx ng generate component <name>` | `docs/<level>/<project-name>/` | Creates a component folder with its `.ts`, `.html` and `.css` files. |
| `npm start` | `docs/<level>/<project-name>/` | Runs `ng serve`: dev server with live reload on port 4200. |
| `npx ng build --base-href ./` | `docs/<level>/<project-name>/` | Production build with a relative base href so it works under a sub-path. |

Required `angular.json` change: `"outputPath": { "base": "dist", "browser": "" }`, so the files land directly in `dist/` instead of `dist/<project-name>/browser`.

**Always, for every tech** (final check of the showcase):

| Command | Run from | What it does |
| --- | --- | --- |
| `npx serve docs` | repo root | Serves the whole showcase so you can open the card and check the deployed project works from its sub-path (`/<level>/<project-name>/`, or `.../dist/` for build-step projects), as on Netlify. |
| `git check-ignore -v --no-index <path>` | repo root | (Build step) Shows which `.gitignore` rule decides a path; a rule starting with `!` means the file will be committed. Check a JSON file, a `node_modules/` file and a `dist/` file. |

## Spec template

````markdown
# <level>_<project_name>

> Frontend Mentor challenge · Level: **<Level>** · Tech: **<tech>** · Category: **<Static | Static + SASS | Build step>**
> Starter: `<absolute path to the starter folder>`

## 1. Overview
One paragraph: what the app is and what it does.

## 2. User stories
- [ ] Users should be able to ...
(Copy from the brief; add implied ones such as "see hover states for all interactive elements" and "view the optimal layout depending on their device's screen size".)

## 3. Tech stack & project setup
- **Tech:** <tech>, versions, and how it is used here (state management, styling approach, libraries; prefer none unless needed).
- **Decisions** (from step 2): styling approach, framework variant, anything else the user chose.
- **Source location:** `docs/<level>/<project-name>/`
- **Deploy location:** `docs/<level>/<project-name>/` (static) or `docs/<level>/<project-name>/dist/` (build step, committed)
- **File structure** (source), with a short comment per important file:
  ```
  <source folder>/
  ├── ...
  ```
- **Config** (build step only): relative base and output folder (see the skill reference), and any other config the tech needs.
- **Scaffold clean-up** (build step only): template files to delete, including the scaffolder's `.gitignore`.
- **Assets:** where static files go for this tech (`images/` next to `index.html`, Vite `public/`, imported from `src/assets/`, Angular `public/`), and which starter files are copied where.
- **.gitignore rules** (build step only): the exact lines to add to the root `.gitignore`, and the `git check-ignore` check.

## 4. Commands
Node.js <version> (LTS) assumed. In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `...` | `...` | ... |

## 5. Design tokens (from style-guide.md)
### Colors
| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-primary` | hsl(...) | buttons, links |

### Typography
| Token | Value |
| --- | --- |
| Font family | ... (Google Fonts link or local font files) |
| Weights | ... |
| Base size | ... |

### Spacing & radius
Estimated scale taken from the designs (e.g. 0.5rem, 1rem, 1.5rem, 2rem), border radii and shadows.

## 6. Layout & responsive behavior (media queries)
Mobile first. Media queries live in: <global stylesheet / component styles>.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | ... |
| Tablet | `@media (min-width: 48rem)` | ... |
| Desktop | `@media (min-width: 64rem)` (or chosen value), checked against the `1440px` design | ... |

Detail what changes at each breakpoint: direction, columns, image swaps (`<picture>`/`srcset`), typography scale, spacing, visibility, max-width of the main container.

## 7. Components
For each component (top to bottom of the page):
### <Component name>
- **Purpose**
- **Structure**: semantic HTML elements; for frameworks also the component file, its props/inputs, events/outputs and local state
- **Content**: exact text, images/icons used
- **States**: default / hover / focus-visible / active / disabled / error / success
- **Responsive notes**

## 8. Behavior & logic
Interactivity, form validation rules and messages, state handling (in the idiom of the tech: DOM + module state, React hooks/reducer, Vue refs, Svelte runes/stores, Angular signals/services), data flow, API endpoints (URL, method, response shape, loading and error handling), persistence (localStorage etc.).

## 9. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |

## 10. Accessibility
Landmarks, heading order, alt text, labels for inputs, keyboard navigation, focus styles, color contrast, `aria-*` where needed, reduced motion.

## 11. Showcase entry
Entry to add to `docs/assets/rawProjectsData.json` under level `<level>` (build-step projects: `url` is `./<level>/<project-name>/dist/`):
```json
{
  "url": "./<level>/<project-name>/",
  "img": "<preview image URL>",
  "name": "<Project Name>",
  "title": "<TECH - STACK>",
  "subtitle": ""
}
```
And a matching row in the root `README.md` project table.

## 12. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px
- [ ] Layout adapts at every breakpoint in section 6 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented
- [ ] All user stories in section 2 work
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML
- [ ] Every command in section 4 runs without errors (build step: build has no errors or type errors)
- [ ] Works when served with `npx serve docs` from its sub-path `/<level>/<project-name>/` (build step: `/<level>/<project-name>/dist/`), no broken asset paths
- [ ] Only source and deploy files are committed (no `node_modules/`); needed JSON files are un-ignored; build step: `dist/` is committed
- [ ] Showcase JSON and README updated

## 13. Assumptions
Things the designs or brief leave unclear that don't block the setup (copy, edge cases, missing tablet design), each with the default chosen. Blocking choices were asked in step 2 and live in section 3 as decisions.
````
