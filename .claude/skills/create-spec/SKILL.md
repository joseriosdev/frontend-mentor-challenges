---
name: create-spec
description: Generate an implementation spec for a new Frontend Mentor challenge and save it to .claude/specs/<level>_<project_name>.md. Use when the user wants to plan or spec a new challenge before building it, giving the frontend tech (HTML/CSS/JS, Web Components, SASS, React, Vue, Svelte, SolidJS, Angular...) and the challenge starter folder (design images, style-guide.md, README brief).
argument-hint: <tech> <starter-folder> [extra notes]
---

# Create a challenge spec

Produce a written spec for one Frontend Mentor challenge. The spec is the plan a developer (the user, or Claude in a later session) follows to build the project in this repo. **Do not write any implementation code** in this skill: only the spec file.

Each challenge is an independent project and may use a different tech. The spec must make the chosen tech concrete: where the source lives, how it is built and tested, and **every command needed, each with a one-line explanation of what it does**.

## Inputs

Arguments given: `$ARGUMENTS`

Expect these parameters, in this order:

1. **Frontend tech** (required): e.g. `HTML/CSS JS`, `Web Components`, `SASS`, `React`, `React TS`, `Vue`, `Svelte`, `SolidJS`, `Angular`. Several can be combined (e.g. `React TS SASS`).
2. **Starter folder** (required): local path to the Frontend Mentor starter. The user names it `<PREFIX>_<challenge>-main` (or `-master`), where the prefix is the level (see step 2). The downloaded files are often one level down, in a nested `<challenge>-main/` folder: accept either the outer or the nested path, and use the nested one as the content root. It usually contains:
   - `design/`: design images (`mobile-design.jpg`, `desktop-design.jpg`, `active-states.jpg`, state variants)
   - `images/` or `assets/`: icons, svgs, illustrations used by the page
   - `style-guide.md`: widths, colors, typography
   - `README.md`: the brief with the user stories, plus the preview image link the user adds (see step 1)
   - optional data files (`data.json`) and `preview.jpg`
3. **Extra notes** (optional): anything else the user wants in the spec (constraints, libraries, things to practise).

If the tech or starter folder is missing, the path does not exist, or the folder lacks `style-guide.md` or design images, ask the user with AskUserQuestion. Don't guess paths. If the path points to a `.zip` (or only a `.zip` exists), ask the user to extract it first: they also need to add the preview link to its README. If the tech is ambiguous (e.g. `Svelte`: plain Svelte + Vite or SvelteKit; `React`: JS or TS), pick the simpler option (plain Vite template, TypeScript if the user said TS) and list it under assumptions.

**Never write the starter path into the spec** (or any other committed file): it is a local folder the user deletes once the challenge is done. `/feature load` asks for it when the assets need copying.

## Steps

### 1. Read every input

- **Style guide**: read it fully. Extract: layout widths (mobile/desktop), colors (with names and their HSL/HEX values), typography (font families, weights, body size), and any extra notes. **If no font is named**, default to Roboto (Google Fonts) with Arial as fallback: `font-family: 'Roboto', Arial, sans-serif`.
- **Images**: list the starter folder recursively. **Open every design image** (`*.jpg`, `*.png`) with the Read tool and study it. Note layout, spacing, alignment, component hierarchy, hover/active/focus states and differences between mobile and desktop. Also list the assets (icons, svgs, illustrations, avatars, fonts) that the final page will use.
- **Brief**: read the starter `README.md` (and the extra notes). Extract the user stories ("Users should be able to...") and any data/API requirements. Read any data file (`data.json`) to know its shape.
- **Preview image URL** (for the showcase card): the user adds it to the starter's `README.md` (check the nested folder's README and, if there is one, the outer folder's). Use the first absolute `https://` image URL (usually `res.cloudinary.com/...`). The template's own `![...](preview.jpg)` is a local file and does not count. If there is no such URL, ask the user for it; never invent one.

### 2. Work out level, names and locations

- **Level**: from the starter folder's prefix (check the outer folder name when given the nested path):

  | Prefix | Level |
  | --- | --- |
  | `NW_` | `newbie` |
  | `JR_` | `junior` |
  | `IM_` | `intermediate` |
  | `AD_` | `advanced` |
  | `GU_` | `guru` |

  If there is no prefix, infer it from the brief or the arguments; if it still can't be inferred with confidence, **ask the user**.
- **Project name**: take it from the challenge title in the brief, or the starter folder name with the level prefix and a trailing `-main`/`-master` dropped. Derive both forms:
  - `snake_case` for the spec file: `interactive_rating_component`
  - `kebab-case` for folders and URLs: `interactive-rating-component`
- **Spec file**: `.claude/specs/<level>_<project_name>.md`. Create `.claude/specs/` if it doesn't exist. If the file already exists, ask before overwriting.
- **Tech category**, which decides source and deploy locations:

| Category | Techs | Source lives in | Deployed folder |
| --- | --- | --- | --- |
| Static | HTML/CSS JS, Web Components | `docs/<level>/<project-name>/` | same folder |
| Static + SASS | any static tech with SASS | `.scss` in `docs/<level>/<project-name>/scss/` | compiled `.css` in the same project folder |
| Build step | React, Vue, Svelte, SolidJS, Angular | `docs/<level>/<project-name>/` | build output in `docs/<level>/<project-name>/dist/` |

  Static projects have no build, but they do get a small dev-only `package.json` for the tests (see "Testing" below). It never adds a build step: the page still runs from its plain files.

  `docs/` is served as-is (Netlify runs no build), so for build-step projects the **build output in `dist/` is committed** next to the source. The source and the built `index.html` are different files, which is why they can't share one folder: the build would overwrite the dev entry. Consequences to write into the spec:
  - The live URL and the showcase `url` point to `dist/`: `./<level>/<project-name>/dist/`. Opening `/<level>/<project-name>/` itself shows the dev `index.html` (a blank page); that is expected.
  - `node_modules/` sits inside `docs/` locally; it is git-ignored, so it never deploys.
  - If the user prefers a separate repo (as with some existing showcase entries), the showcase `url` becomes an absolute URL. Only use this when the user asks for it.

- **Settle blocking decisions now.** Before writing, ask the user (AskUserQuestion, up to 4 questions per call) every choice that changes the file structure or the setup commands and that the arguments don't already answer. If there are more than 4, ask the most structural ones first and the rest in a second call. Typical ones:
  - Styling approach for frameworks: CSS Modules, plain global CSS with BEM, SASS, the framework's scoped styles.
  - Framework variant when ambiguous (React JS vs TS, Svelte vs SvelteKit).
  - Anything the designs force (e.g. a routing library for multi-page challenges).
  Put a recommended option first. Write the answers into the spec as decisions, not open questions. The "Assumptions" section should then only hold things that don't block the setup (copy, edge cases, missing tablet design).

### 3. Write the spec

Use the template below. Fill every section from the inputs; write `N/A` only when a section truly doesn't apply. Be concrete: real color values, font sizes, measured spacing estimates, exact text seen in the designs, exact file paths and commands.

**Commands are mandatory in every spec** (section 5). Rules:
- List every command needed from an empty folder to a deployed build, in the order they are run: scaffold, install, extra dependencies, dev server, SASS compile/watch, lint/type-check, unit tests, browser tests, build, preview the build, serve `docs/` to check the showcase.
- Each command gets a **"Run from"** folder and a **one-line explanation** of what it does and why it is needed.
- Use cross-platform commands (`npm`/`npx`, no shell-specific syntax). Pin scaffolders to `@latest`, run them non-interactively, and state the Node.js version assumed (current LTS).
- Use the "Commands by tech" reference below as the starting point and adapt names and paths to the project.

**Build-step projects must also state** (section 4):
- The config that makes the build work under a sub-path of the showcase site: relative base (`base: './'` in Vite, `--base-href ./` in Angular) and the output folder `dist/` inside the project folder (Vite's default; Angular needs `outputPath` changed, see below).
- **The scaffolder's own `.gitignore`**: Vite and Angular templates add a `.gitignore` inside the project that ignores `dist`. Since `dist/` must be committed, the spec says to delete that file (all rules live in the root `.gitignore`).
- The scaffold clean-up: remove the template's demo files (e.g. Vite's `public/vite.svg`, `src/assets/react.svg`, demo CSS and counter in `App`, the template `README.md`).
- How static assets are referenced in that tech (`public/` folder vs imported from `src/assets/`).

**`.gitignore` rules, every project** (section 4): the root `.gitignore` ignores every `*.json` (except the showcase data) and `node_modules/` at any depth. List the exact lines to add:
- Un-ignore the project's JSON files: `!docs/<level>/<project-name>/package.json`, `!docs/<level>/<project-name>/package-lock.json`, `!docs/<level>/<project-name>/.oxlintrc.json`, and for build-step projects `!docs/<level>/<project-name>/tsconfig*.json`, `angular.json`, and data files the source needs (e.g. `src/data/<name>.json`).
- Ignore the browser-test output, if the root `.gitignore` doesn't already: `test-results/`, `playwright-report/`, `blob-report/`.
- How to verify: `git check-ignore -v --no-index <path>` for a JSON file, a `node_modules/` file and (build step) a `dist/` file. Read the printed rule, not the exit code: with `-v` it exits 0 even when the matching rule is a `!` un-ignore.

**Testing is mandatory in every spec, and kept small** (section 11). The goal is the habit of testing, not coverage:
- **Unit tests: at most 7 per project.** Test pure logic only (calculations, validation, formatting, reducers, data transforms), never rendering or styling. Pick the cases that would catch real bugs: the main path, one or two edge cases, one invalid input. This means the spec's logic must live in plain functions that can be imported without a DOM (for static projects: an ES module such as `js/logic.js`).
- **Browser tests: 1 to 3, with Playwright, Chromium only.** Each one walks one user story end to end in a real browser (e.g. "fill the form with an invalid email and see the error"). They run against the deployable version: the static folder, or the production build for build-step projects.
- Runners by tech:

  | Category | Unit tests | Browser tests |
  | --- | --- | --- |
  | Static (+ SASS) | Node's built-in runner, `node --test` (no library). Files `tests/unit/*.test.js`. The dev-only `package.json` sets `"type": "module"` so Node loads the ES modules. | Playwright. Files `tests/e2e/*.spec.js`; `webServer` runs `npx serve . -l 4173`. |
  | Vite (React, Vue, Svelte, SolidJS) | Vitest. Files next to the code, `src/**/*.test.{js,ts}`; set Vitest's `include` to that pattern so it doesn't pick up the Playwright files. | Playwright. Files `tests/e2e/*.spec.{js,ts}`; `webServer` runs `npm run build && npm run preview`. |
  | Angular | The runner the Angular CLI sets up (`npx ng test`). | Playwright. Files `tests/e2e/*.spec.ts`; `webServer` runs `npx serve dist -l 4173` after a build. |

  Playwright config (`playwright.config.{js,ts}` in the project folder): `testDir: 'tests/e2e'`, one `chromium` project, `use.baseURL` = the `webServer` URL (port 4173).

**Linting: Oxlint in every project** (sections 4 and 5), never ESLint. A linter reads the code without running it and flags likely bugs (unused variables, broken hook rules, unreachable code); Oxlint is the fast one, and the Vite React template's default.
- Dependency `oxlint` (dev), config `.oxlintrc.json` in the project folder (created by `npx oxlint --init`; the Vite React template ships one), script `"lint": "oxlint"`.
- In the config, enable the plugins that match the tech (e.g. `react`, `typescript`, `import`) and set `ignorePatterns` to the build output and test reports (`dist/**`, `test-results/**`, `playwright-report/**`).
- If a template installs ESLint, remove it (its packages, config file and script) and use Oxlint instead.

**Media queries are mandatory in every spec**, even when the design looks the same at all sizes. Always:
- Build **mobile first**, with the style guide's mobile width (usually `375px`) as the base.
- Use `min-width` queries in `rem`/`em`. The style-guide widths (375px, 1440px) are **design canvas sizes, not breakpoints**: put the desktop breakpoint where the desktop layout starts to fit (usually `64rem` / 1024px, sometimes `56.25rem`/900px), and check the layout still holds at 1440px and above (max-width container).
- Add a tablet breakpoint (around `48rem` / 768px) when the layout needs one in between.
- State, per breakpoint, what changes (grid/flex direction, column count, image swap, font sizes, spacing, hidden/shown elements).
- Say where the media queries live for the tech: one stylesheet for static projects; global stylesheet plus each component's own styles for frameworks (Vue/Svelte `<style>` blocks, Angular component styles, CSS Modules in React).

**The attribution footer is mandatory in every spec** (section 8, as the last component). Every project in the repo ends its page with the same one-line footer:

> Challenge by [Frontend Mentor](https://www.frontendmentor.io?ref=challenge). Coded by [joseriosdev](https://joseriosdev.github.io/) | [John 3:36](https://www.biblegateway.com/passage/?search=John%203%3A36&version=ESV)

- **Pick one verse at random** from the table below (e.g. `node -e "console.log(Math.floor(Math.random()*7)+1)"`) and write the chosen reference and text into the spec, so the build uses that one.
- The reference is a link to the passage on Bible Gateway in the ESV (`https://www.biblegateway.com/passage/?search=<reference, URL-encoded>&version=ESV`), opened in a new tab. Hovering or keyboard-focusing it shows the verse text in a **styled tooltip** (not the native `title`): the link gets `class="verse"` and holds a `<span class="verse-tip">` with the text in quotes. Screen readers read it as part of the link. The tooltip CSS below goes in the project's **global** stylesheet (framework component styles are scoped or hashed, so they would miss the class); it needs no JavaScript.
- The three links keep `target="_blank" rel="noopener"`. Markup is a `<footer class="attribution">` (or the framework's equivalent: a JSX/Vue/Svelte/Angular template with the same markup), small centered text, styled with the project's colors so it is readable on its background, and placed in the page flow after `<main>` so it never covers content.

  | # | Reference | Text (the tooltip) |
  | --- | --- | --- |
  | 1 | Ecclesiastes 5:1 | Guard your steps when you go to the house of God. To draw near to listen is better than to offer the sacrifice of fools, for they do not know that they do evil. |
  | 2 | Romans 5:8 | but God shows his love for us in that while we were still sinners, Christ died for us. |
  | 3 | John 3:36 | Whoever believes in the Son has eternal life; whoever does not obey the Son shall not see life, but the wrath of God remains on him. |
  | 4 | Matthew 10:38 | And whoever does not take his cross and follow me is not worthy of me. |
  | 5 | Revelation 20:15 | And if anyone's name was not found written in the book of life, he was thrown into the lake of fire. |
  | 6 | Luke 22:42 | Father, if you are willing, remove this cup from me. Nevertheless, not my will, but yours, be done. |
  | 7 | Romans 8:1 | There is therefore now no condemnation for those who are in Christ Jesus. |

  Example markup (John 3:36):
  ```html
  <footer class="attribution">
    Challenge by <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener">Frontend Mentor</a>.
    Coded by <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener">joseriosdev</a> |
    <a class="verse" href="https://www.biblegateway.com/passage/?search=John%203%3A36&amp;version=ESV" target="_blank" rel="noopener">John 3:36<span class="verse-tip">“Whoever believes in the Son has eternal life; whoever does not obey the Son shall not see life, but the wrath of God remains on him.”</span></a>
  </footer>
  ```

  Tooltip CSS (same in every project; it centres the tooltip above the footer line, so it never runs off a narrow screen):
  ```css
  /* Verse tooltip: the verse text shows above the footer on hover and keyboard focus */
  :where(:has(> .verse)) {
    position: relative;
  }

  .verse-tip {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 50%;
    z-index: 1100;
    width: max-content;
    max-width: min(320px, calc(100vw - 32px));
    padding: 10px 14px;
    border: 1px solid hsl(0 0% 100% / 0.15);
    border-radius: 8px;
    background-color: hsl(222 24% 14%);
    box-shadow: 0 8px 24px hsl(0 0% 0% / 0.25);
    color: hsl(0 0% 100%);
    font-size: 13px;
    font-style: italic;
    font-weight: 400;
    line-height: 1.5;
    letter-spacing: normal;
    text-align: center;
    text-transform: none;
    white-space: normal;
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    transform: translate(-50%, 4px);
    transition: opacity 0.15s, transform 0.15s, visibility 0.15s;
  }

  .verse:hover .verse-tip,
  .verse:focus-visible .verse-tip {
    opacity: 1;
    visibility: visible;
    transform: translate(-50%, 0);
  }

  @media (prefers-reduced-motion: reduce) {
    .verse-tip {
      transition: none;
    }
  }
  ```

**Learning goals are mandatory in every spec** (section 2). The user is learning to think like the architect of a product, so this section gives the big picture, not a code walkthrough:
- **Development workflow**: the order in which the section 5 commands are used, grouped by stage (set up the environment, develop, test, build, verify), one line each on why that stage exists. Refer to section 5 instead of repeating the table.
- **Data flow**: 3 to 6 lines, or one arrow chain, from where the data comes from (data file, API, user input, `localStorage`) through where state lives to what the UI shows, and how a user action changes it.
- **Patterns used**: name each pattern with one line on where it appears (e.g. "Reducer: all test state changes go through one function"). No full explanation; `/feature explain` covers that later.
- **Things to practise**: anything from the extra notes.

**The implementation plan is mandatory in every spec** (section 16). It turns the spec into tickets and steps that `/feature` follows, one commit per step. The plan lives only here, in the spec: progress is tracked in `.claude/context/current-feature.md`, never by editing the spec. `/feature plan <spec>` writes or rewrites this section for an existing spec; the rules are the same.
- **How many tickets.** **One ticket by default**: most challenges are a single page. Split into several tickets only for a clear reason, and write the reason in the section's first line:
  - several screens or routes that each work on their own;
  - an API or data layer plus the UI that uses it;
  - persistence, auth or another feature that is a project in itself;
  - one ticket would need more than about 8 steps.
  Each ticket must leave `main` working and deployable: no ticket ends with a half-built page.
- **Ticket.** ID `T1`, `T2`...; a short name; a **Done when** line (the user stories / acceptance criteria it closes); a **Depends on** line when it needs an earlier ticket; its branch name. A single ticket uses `feature/<project-name>`; with several, each ticket gets its own branch from `main`: `feature/<project-name>-t<n>-<slug>` (e.g. `feature/blog-t2-comments`).
- **Step.** ID `T1.1`, `T1.2`...; each step is **one commit**, so it must be a small, working change. Give it the commit message (repo convention: `<project>: <what changed>`, lowercase project words; with several tickets, add the ticket: `<project> (T2): <what changed>`), the main files it touches, and a **Check**: the command or the thing to see in the browser that proves it works before committing (e.g. "`npm test` passes", "theme 3 applies after clicking 3").
- **Order of steps.** Setup first (scaffold, config, `.gitignore` rules, tools), then pure logic with its unit tests, then the UI from the top of the page down, then states, responsive and accessibility polish, then browser tests. The last step of the **last** ticket runs the build and adds the showcase card and README row; for build-step projects, the first ticket that renders something also commits a first build so `main` stays deployable.

### 4. Finish

Tell the user the path of the spec, the level, names and tech category you picked, the preview image URL you found, the decisions they made in step 2, the number of tickets in the plan (and why, if more than one), and the remaining assumptions (things the designs leave unclear). There should be no blocking question left: if one came up while writing, ask it now and update the spec.

## Commands by tech

Reference for section 5 of the spec. Replace `<project-name>` and `<level>`.

**Static (HTML/CSS JS, Web Components)**: no build. `npm` is only used for the tests.

| Command | Run from | What it does |
| --- | --- | --- |
| `npm init -y` | project folder | Creates the dev-only `package.json` that holds the test tools and scripts; then add `"type": "module"`. |
| `npm install -D @playwright/test serve oxlint` | project folder | Installs Playwright (browser tests), `serve` (the static server Playwright starts) and Oxlint (the linter) into `node_modules/` (git-ignored). |
| `npx oxlint --init` | project folder | Creates `.oxlintrc.json`, the linter's config. Add `"lint": "oxlint"` to the scripts. |
| `npx playwright install chromium` | project folder | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| `npx serve docs` | repo root | Serves `docs/` on a local HTTP server. Needed for ES modules / Web Components, which fail when `index.html` is opened via `file://`. |
| `python -m http.server 8080 -d docs` | repo root | Same as above without Node, on port 8080. |
| `npm run lint` | project folder | Runs Oxlint over the JS files and reports likely bugs. |
| `node --test` | project folder | Runs the unit tests (`*.test.js` files) with Node's built-in test runner. Add it as the `test` script. |
| `npx playwright test` | project folder | Runs the browser tests in Chromium; starts the static server itself. Add it as the `test:e2e` script. |

**SASS (added to a static project)**

| Command | Run from | What it does |
| --- | --- | --- |
| `npx sass --watch scss/main.scss css/style.css` | project folder | Recompiles the CSS every time a `.scss` file is saved, while developing. |
| `npx sass scss/main.scss css/style.css --style=compressed --no-source-map` | project folder | Final minified compile; the `.css` is what `index.html` links to and what gets committed. |

**Vite-based (React, Vue, Svelte, SolidJS)**

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest <project-name> -- --template <template> --no-interactive --no-immediate` | `docs/<level>/` | Scaffolds the project. Templates: `react`, `react-ts`, `vue`, `vue-ts`, `svelte`, `svelte-ts`, `solid`, `solid-ts`. The `--` passes the flags through npm to the scaffolder; `--no-interactive` stops it asking questions and `--no-immediate` stops it installing and starting the dev server on its own. For React templates also pass `--no-eslint`, so it sets up Oxlint (the default today; the flag makes it explicit). Then delete the generated `.gitignore` (it ignores `dist`). |
| `npm install` | `docs/<level>/<project-name>/` | Installs the dependencies listed in `package.json` into `node_modules/` (git-ignored). |
| `npm install -D sass` | `docs/<level>/<project-name>/` | (Only with SASS) lets Vite compile `.scss` imports; no separate sass command needed. |
| `npm install -D vitest @playwright/test oxlint` | `docs/<level>/<project-name>/` | Installs Vitest (unit tests), Playwright (browser tests) and Oxlint (the linter; already there in React templates). |
| `npx oxlint --init` | `docs/<level>/<project-name>/` | (Only if the template has no `.oxlintrc.json`) creates the linter's config. Add `"lint": "oxlint"` to the scripts if missing. |
| `npx playwright install chromium` | `docs/<level>/<project-name>/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| `npm run dev` | `docs/<level>/<project-name>/` | Starts the Vite dev server with hot reload, for development. |
| `npm run lint` / `npx tsc --noEmit` | `docs/<level>/<project-name>/` | Runs Oxlint and reports likely bugs / checks TypeScript types without emitting files. |
| `npx vitest run` | `docs/<level>/<project-name>/` | Runs the unit tests once (`npx vitest` keeps watching while you code). Add it as the `test` script. |
| `npx playwright test` | `docs/<level>/<project-name>/` | Builds, starts `vite preview` and runs the browser tests against the production build. Add it as the `test:e2e` script. |
| `npm run build` | `docs/<level>/<project-name>/` | Production build into `dist/`, minified and with hashed file names. This is what gets deployed. |
| `npm run preview` | `docs/<level>/<project-name>/` | Serves the production build locally to check it before committing. |

Required `vite.config` options: `base: './'` (relative asset URLs, so it works under `/<level>/<project-name>/dist/`) and `test.include: ['src/**/*.test.{js,ts,jsx,tsx}']`. Keep the default `build.outDir: 'dist'`; Vite empties it on each build, which is safe because it only holds build output.

**Angular**

| Command | Run from | What it does |
| --- | --- | --- |
| `npx @angular/cli@latest new <project-name> --style=css --ssr=false --skip-git` | `docs/<level>/` | Scaffolds the app (use `--style=scss` for SASS). `--ssr=false` because the showcase is static hosting; `--skip-git` because it lives inside this repo. Then delete the generated `.gitignore` (it ignores `/dist`). |
| `npm install` | `docs/<level>/<project-name>/` | Installs dependencies (the CLI usually does this already). |
| `npm install -D @playwright/test serve oxlint` | `docs/<level>/<project-name>/` | Installs Playwright (browser tests), `serve` (to serve the build for them) and Oxlint (the linter). |
| `npx oxlint --init` | `docs/<level>/<project-name>/` | Creates `.oxlintrc.json`, the linter's config. Add `"lint": "oxlint"` to the scripts. |
| `npx playwright install chromium` | `docs/<level>/<project-name>/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| `npx ng generate component <name>` | `docs/<level>/<project-name>/` | Creates a component folder with its `.ts`, `.html` and `.css` files. |
| `npm start` | `docs/<level>/<project-name>/` | Runs `ng serve`: dev server with live reload on port 4200. |
| `npm run lint` | `docs/<level>/<project-name>/` | Runs Oxlint and reports likely bugs. |
| `npx ng test` | `docs/<level>/<project-name>/` | Runs the unit tests with the runner the CLI set up. |
| `npx ng build --base-href ./` | `docs/<level>/<project-name>/` | Production build with a relative base href so it works under a sub-path. |
| `npx playwright test` | `docs/<level>/<project-name>/` | Runs the browser tests against the build in `dist/` (build first). |

Required `angular.json` change: `"outputPath": { "base": "dist", "browser": "" }`, so the files land directly in `dist/` instead of `dist/<project-name>/browser`.

**Always, for every tech** (final check of the showcase):

| Command | Run from | What it does |
| --- | --- | --- |
| `npx serve docs` | repo root | Serves the whole showcase so you can open the card and check the deployed project works from its sub-path (`/<level>/<project-name>/`, or `.../dist/` for build-step projects), as on Netlify. |
| `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path; a rule starting with `!` means the file will be committed. Check a JSON file, a `node_modules/` file and (build step) a `dist/` file. |

## Spec template

````markdown
# <level>_<project_name>

> Frontend Mentor challenge · Level: **<Level>** · Tech: **<tech>** · Category: **<Static | Static + SASS | Build step>**

## 1. Overview
One paragraph: what the app is and what it does.

## 2. Learning goals
### Development workflow
1. **Set up the environment:** ... (section 5, rows 1-n), why.
2. **Develop:** ...
3. **Test:** ...
4. **Build:** ...
5. **Verify:** ...

### Data flow
`<source> → <where state lives> → <what the UI shows>`; a user action → ... → UI updates.

### Patterns used
- **<Pattern>**: where it appears, one line.

### Things to practise
- ... (from the extra notes; `N/A` if none)

## 3. User stories
- [ ] Users should be able to ...
(Copy from the brief; add implied ones such as "see hover states for all interactive elements" and "view the optimal layout depending on their device's screen size".)

## 4. Tech stack & project setup
- **Tech:** <tech>, versions, and how it is used here (state management, styling approach, libraries; prefer none unless needed).
- **Decisions** (from step 2): styling approach, framework variant, anything else the user chose.
- **Source location:** `docs/<level>/<project-name>/`
- **Deploy location:** `docs/<level>/<project-name>/` (static) or `docs/<level>/<project-name>/dist/` (build step, committed)
- **File structure** (source, tests included), with a short comment per important file:
  ```
  <source folder>/
  ├── ...
  ```
- **Config** (build step only): relative base and output folder (see the skill reference), test include pattern, and any other config the tech needs.
- **Scaffold clean-up** (build step only): template files to delete, including the scaffolder's `.gitignore`.
- **Assets:** where static files go for this tech (`images/` next to `index.html`, Vite `public/`, imported from `src/assets/`, Angular `public/`), and which starter files are copied where.
- **.gitignore rules:** the exact lines to add to the root `.gitignore`, and the `git check-ignore` check.

## 5. Commands
Node.js <version> (LTS) assumed. In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `...` | `...` | ... |

## 6. Design tokens (from style-guide.md)
### Colors
| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-primary` | hsl(...) | buttons, links |

### Typography
| Token | Value |
| --- | --- |
| Font family | ... (Google Fonts link or local font files; Roboto with Arial fallback if the style guide names none) |
| Weights | ... |
| Base size | ... |

### Spacing & radius
Estimated scale taken from the designs (e.g. 0.5rem, 1rem, 1.5rem, 2rem), border radii and shadows.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries live in: <global stylesheet / component styles>.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | ... |
| Tablet | `@media (min-width: 48rem)` | ... |
| Desktop | `@media (min-width: 64rem)` (or chosen value), checked against the `1440px` design | ... |

Detail what changes at each breakpoint: direction, columns, image swaps (`<picture>`/`srcset`), typography scale, spacing, visibility, max-width of the main container.

## 8. Components
For each component (top to bottom of the page):
### <Component name>
- **Purpose**
- **Structure**: semantic HTML elements; for frameworks also the component file, its props/inputs, events/outputs and local state
- **Content**: exact text, images/icons used
- **States**: default / hover / focus-visible / active / disabled / error / success
- **Responsive notes**

### Attribution footer
- **Verse (picked at random):** <Reference>, "<verse text>"
- **Structure**: `<footer class="attribution">` after `<main>`: "Challenge by Frontend Mentor. Coded by joseriosdev | <Reference>". Three links: Frontend Mentor, joseriosdev, and the reference linking to Bible Gateway (ESV) with the verse text in a styled tooltip (`.verse` / `.verse-tip`, CSS in the global stylesheet).
- **Styles**: small centered text in the project's colors; where it lives (global stylesheet or the footer component's styles).

## 9. Behavior & logic
Interactivity, form validation rules and messages, state handling (in the idiom of the tech: DOM + module state, React hooks/reducer, Vue refs, Svelte runes/stores, Angular signals/services), data flow, API endpoints (URL, method, response shape, loading and error handling), persistence (localStorage etc.). Name the pure functions that hold the logic (they are what the unit tests cover).

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |

## 11. Tests
Runner: <unit runner> + Playwright (Chromium). Files: <unit test path>, `tests/e2e/`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `...` | ... | ... |

### Browser tests (1-3)
| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | ... | ... | ... |

## 12. Accessibility
Landmarks, heading order, alt text, labels for inputs, keyboard navigation, focus styles, color contrast, `aria-*` where needed, reduced motion.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `<level>` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab (build-step projects: `url` is `./<level>/<project-name>/dist/`):
```json
{
  "url": "./<level>/<project-name>/",
  "img": "<preview image URL from the starter README>",
  "name": "<Project Name>",
  "title": "<TECH - STACK>",
  "tools": ["<npm, build tool, test tools, linter, libraries>"],
  "subtitle": ""
}
```
And a matching row in the root `README.md` project table.

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented
- [ ] Attribution footer shows the chosen verse, its three links work and hovering the verse shows its text
- [ ] All user stories in section 3 work
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (build step: build has no errors or type errors)
- [ ] Works when served with `npx serve docs` from its sub-path `/<level>/<project-name>/` (build step: `/<level>/<project-name>/dist/`), no broken asset paths
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); needed JSON files are un-ignored; build step: `dist/` is committed
- [ ] Showcase JSON (card first in its level) and README updated

## 15. Assumptions
Things the designs or brief leave unclear that don't block the setup (copy, edge cases, missing tablet design), each with the default chosen. Blocking choices were asked in step 2 and live in section 4 as decisions.

## 16. Implementation plan
Tickets: <n> · <"single ticket" | the reason for splitting>. Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · <ticket name>
- **Done when:** <user stories / acceptance criteria this ticket closes>
- **Depends on:** <earlier ticket, or none>
- **Branch:** `feature/<project-name>` (single ticket) or `feature/<project-name>-t1-<slug>`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `<project>: <what changed>` | `...` | ... |
````
