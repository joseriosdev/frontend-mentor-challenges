# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this repo is

A monorepo of solutions to [Frontend Mentor](https://www.frontendmentor.io/challenges) challenges, plus a showcase page that links to all of them.

- Live site: https://josechallenges.netlify.app/ (served from `docs/`)
- Each challenge is an **independent, self-contained static project**. Projects share no code, build or dependencies.
- The owner uses AI as a **mentor, not a shortcut**. When asked to help with a challenge, explain the reasoning, suggest approaches and review code. Do not silently write whole solutions unless explicitly asked.

## Layout

```
docs/                     # Deploy root (Netlify / GitHub Pages)
├── index.html            # Showcase page (tabs per difficulty level)
├── assets/
│   ├── script.js         # Fetches rawProjectsData.json and renders the cards grid
│   ├── tour.js           # Guided tour: only when document.referrer is the CV site, once (localStorage `tour-seen`)
│   ├── rawProjectsData.json  # Source of truth for the showcase cards
│   ├── techInfo.json     # One general description per tech, shown when a report bar is clicked
│   ├── main.min.css      # COMPILED from /scss, do not edit by hand
│   └── bg-tile.gif, favicon.png, site-preview.png
├── newbie/<project>/
├── junior/<project>/         # build-step projects: source here, build output in <project>/dist/
├── intermediate/<project>/
├── advanced/<project>/
└── guru/<project>/
backend/<project>/        # Servers of fullstack projects (outside docs/, so never published)
scss/                     # Sources for the showcase page only
├── main.scss             # imports _variables, _media
├── _variables.scss       # level colors, fonts
└── _media.scss           # breakpoints: 1000px, 768px, 700px, 600px
```

Folders under `docs/<level>/` match the Frontend Mentor difficulty levels: `newbie`, `junior`, `intermediate`, `advanced`, `guru`.

## Tech and conventions

- Most projects are plain HTML/CSS and vanilla JavaScript, with no bundler. New ones have a small dev-only `package.json` for their tests (unit tests with `node --test`, browser tests with Playwright); it adds no build step.
  - **Build-step projects** (React, Vue, Svelte, SolidJS, Angular) keep their source in `docs/<level>/<project-name>/` with their own `package.json`, and build into its `dist/` subfolder. Netlify runs no build, so `dist/` is committed, and the showcase card links to `./<level>/<project-name>/dist/`. `node_modules/` is git-ignored. Delete the `.gitignore` the scaffolder creates (it ignores `dist`).
  - Some showcase entries (e.g. the React FAQ component, Blogr landing page) live in **other repos** and are linked by absolute URL.
- Every new project has a few tests to build the habit: at most 7 unit tests on pure logic and 1-3 Playwright browser tests (Chromium). `/create-spec` plans them and `/feature build` runs them.
- Linting uses **Oxlint** (`npm run lint`, config in `.oxlintrc.json`), never ESLint.
- Each project folder has its own `index.html` and its own CSS/JS files. File names vary per project (`style.css`, `css.css`, `styles.css`...). Keep the existing names; don't rename for consistency unless asked.
- Asset paths inside a project are **relative** to that project's folder.
- Some projects use ES modules (`type="module"`, e.g. `junior/crowdfunding`) or Web Components (`Cmp_*.js` with `customElements.define`). ES modules need an HTTP server; opening `index.html` via `file://` will fail.
- Folder name `newbie/ping-coming-soom` is a known typo. It is referenced by URL in `rawProjectsData.json`, so renaming it means updating that entry too.

## Common tasks

### Run locally
Serve `docs/` with any static server, for example:
```bash
npx serve docs
# or
python -m http.server 8080 -d docs
```
VS Code Live Server also works (open `docs/index.html`).

### Edit the showcase page styles
Edit `scss/*.scss`, then recompile to the minified file:
```bash
npx sass scss/main.scss docs/assets/main.min.css --style=compressed --no-source-map
```
`main.scss` references `./bg-tile.gif` relative to the **output** CSS location (`docs/assets/`).

### Spec a new challenge
Use the `/create-spec` skill ([.claude/skills/create-spec/SKILL.md](skills/create-spec/SKILL.md)):
```
/create-spec <tech> <starter-folder> [extra notes]
```
It writes `.claude/specs/<level>_<project_name>.md` (snake_case), with mandatory mobile-first media queries and a commands section (each command with what it does) for the chosen tech. When a spec exists for a challenge, follow it while building.

### Add a backend to a spec
Use the `/fullstack` skill ([.claude/skills/fullstack/SKILL.md](skills/fullstack/SKILL.md)):
```
/fullstack <spec-name> <backend tech> [architecture] [auth|no-auth] [local|hosted]
```
It edits the spec in place: a **Backend** section (17) plus backend tickets at the end of the plan. It asks for anything missing. Server code goes in `backend/<project>/`, SQLite is the default database, and the Netlify site always works on sample data without the backend. Never propose Supabase or Vercel for new backends.

### Add a new challenge
1. Create `docs/<level>/<project-name>/` with an `index.html` and its CSS/JS.
2. Add an entry at the **start** of the matching `level`'s `projects` array in `docs/assets/rawProjectsData.json` (cards render in array order, newest first):
   ```json
   {
     "url": "./<level>/<project-name>/",
     "img": "<preview image URL from Frontend Mentor>",
     "name": "Project Name",
     "title": "HTML/CSS - JS",
     "tools": ["npm", "Playwright"],
     "subtitle": ""
   }
   ```
   - `title` = tech stack shown on the card; `subtitle` = optional tag such as `Collaborative`. The projects report counts the `Fullstack`, `Collaborative` and `Knowledge Sharing` tags in its tiles.
   - `tools` = optional list of everything else the project uses (npm, Vite, Vitest, Playwright, Oxlint, libraries...), in its usual spelling. It is not shown on the card; the projects report lists it behind "Show all". HTML/CSS and JS are never in the report's first 10 bars, only behind "Show all". A tech that is new to the repo also needs a 1-2 sentence general description (why it exists, not how the project uses it) in `docs/assets/techInfo.json`, keyed by the name shown in the report.
   - External projects use an absolute `url`.
   - **Flow diagram rule:** the explanation of every project that is **fullstack, guru, advanced or API-related** must include a `Flow Diagram` (one Mermaid flowchart of the app's whole flow, format in the explain action of `/feature`). Other projects don't get one unless the user asks (Typing Speed Test and Product List with Cart have one by request).
   - Optional `"explanation": "./explanations/<PREFIX>_<project>.md"` (`NW`, `JR`, `IN`, `AD`, `GU`): the saved `/feature explain` output in `docs/explanations/`. When set, the card shows a `?` button that opens it in a modal (rendered with marked + DOMPurify, loaded from a CDN on first open; links relative to the repo root are rewritten to GitHub; a `Flow Diagram` ` ```mermaid ` block becomes a "View the whole flow" button in the Overview, which opens it in a modal with drag and zoom; Mermaid is only loaded then). A file with several `#` (H1) headings, written for projects built in several tickets, opens as pages with a pill navigation: `# Overview` (hero, ticket cards, summary cards), one `# T<n> · ...` page per ticket, `# Tooling & Commands` and `# Wrap-up` (format in the explain action of `/feature`).
3. Add the project to the table in the root `README.md`.

## Gotchas

- `.gitignore` ignores **all** `*.json` files except `docs/assets/rawProjectsData.json` and `docs/assets/techInfo.json`. Any new JSON file (including `.claude/settings.json`, a project's `package.json`, `package-lock.json`, `tsconfig*.json` and data files) must be explicitly un-ignored with a `!path` rule to be committed. `node_modules/` is ignored at any depth. Check a path with `git check-ignore -v --no-index <path>` and read the printed rule (`!` = committed); the exit code is 0 either way.
- `docs/assets/main.min.css` is generated; changes made only there will be lost on the next SCSS compile.
- The showcase grid is rendered with `innerHTML` from the JSON file; keep JSON values free of unescaped HTML.

### Feature workflow
Use the `/feature` skill ([.claude/skills/feature/SKILL.md](skills/feature/SKILL.md)) to track the current challenge in `.claude/context/current-feature.md`:
```
/feature plan <spec-name>   # write/rewrite the spec's Implementation plan (tickets, steps)
/feature load <spec-name>   # e.g. a file from .claude/specs/
/feature start | build | review | explain | complete
```
Every spec ends with an **Implementation plan** (section 16): usually one ticket, several only for big projects. Each ticket has its own branch (`feature/<project-name>`, or `feature/<project-name>-t<n>-<slug>` with several) and a list of steps; `start` runs all of a ticket's steps with **one commit per step**, and `complete` merges the ticket and moves to the next one. The plan lives in the spec; progress lives in `current-feature.md`.
`build` writes the deployable version to `docs/<level>/<project-name>/` (running the build or SASS compile when the tech needs one), adds or updates the showcase card in `rawProjectsData.json` and the README row, and checks the page loads from its sub-path. `start` runs it at the end.
`explain` gives an educational walkthrough: flow, code, concepts, patterns and principles.

## Git

- Work on `main` (the `/feature` skill uses a short-lived `feature/<name>` branch and merges it back into `main`); commit messages are short and prefixed with the project they touch, e.g.:
  - `todo app: fixing couple of issues`
  - `crowdfunding: added db.js ...`
  - `main app: ...` for the showcase page (`docs/index.html`, `docs/assets/`, `scss/`)

  > **<very-important>Never include as co-author Claude</very-important>**
