# Build Action

Produces a **deployable, navigable version** of the current feature in `docs/` and registers it on the showcase page, so the user can open it from `docs/index.html` (served locally or on Netlify) right away.

`docs/` is deployed as-is with no build on the server, so whatever this action writes to `docs/` is exactly what goes live after a push.

Safe to run any number of times: every step either regenerates output or updates in place, never duplicates.

## Steps

1. Read current-feature.md: deploy folder, source folder, tech, category and `## Commands`. If `## Project` is empty, error: "Run /feature load first".

2. **Build the project**, depending on the category. Before every command, say in one line what it does and why (see SKILL.md). If a command fails, stop and explain the error; don't touch the showcase.
   - **Static**: nothing to compile. Check that `docs/<level>/<project-name>/index.html` exists.
   - **Static + SASS**: run the final compile command from `## Commands` (`--style=compressed --no-source-map`), from the project folder. Check that `index.html` links the compiled `.css` file, not the `.scss`.
   - **Build step**: from `docs/<level>/<project-name>/`, run `npm install` if `node_modules/` is missing, then the build command from `## Commands` (`npm run build`, or `npx ng build --base-href ./` for Angular). Check that the output landed directly in `dist/` (not in a `dist/<name>/browser/` subfolder) and contains an `index.html`, and that `git check-ignore -v --no-index dist/index.html` prints nothing (so it will be committed).
   - **main app** (showcase page feature): compile the showcase styles with the SASS command from CLAUDE.md (`npx sass scss/main.scss docs/assets/main.min.css --style=compressed --no-source-map`) and skip steps 3 and 4.

3. **Lint and test.** From the project folder, run the lint, unit test and browser test commands from `## Commands`, in that order, saying in one line what each does:
   - Lint: `npm run lint` (Oxlint). Errors stop the build; warnings are listed in the report.
   - Unit tests: the `test` script run once (`node --test`, `npx vitest run` or `npx ng test --watch=false`), never in watch mode.
   - Browser tests: `npx playwright test`. If Playwright says the browser is missing, run `npx playwright install chromium` once and retry.
   - If a test fails, stop: show which test failed and why, explain the likely cause, and don't touch the showcase. Don't change a test just to make it pass; if the test itself looks wrong, say so and let the user decide.
   - Projects made before tests were part of the spec skip what they don't have (no `lint` or `test` script, no `playwright.config`); say so in the report.
   - **Backend** (only when `backend/<project-name>/` exists): also run its lint, tests and build from section 17's commands. The frontend's browser tests run without the backend; run `test:e2e:api` too when the database and server can be started, and say so in the report if it was skipped. Stop the server afterwards. For a `local` backend, check that the frontend build contains no API address.
   - Afterwards check that `test-results/` and `playwright-report/` are git-ignored (`git check-ignore -v --no-index`).

4. **Register the project on the showcase.** The showcase page `docs/index.html` has no project markup of its own: `docs/assets/script.js` renders the cards from `docs/assets/rawProjectsData.json`. So:
   - **Backend ticket that isn't the last ticket of the plan:** leave the card and the README row as they are, because the page doesn't use the backend yet. The last ticket updates them from section 13 of the spec, including the `[Backend](backend/<project-name>/)` link in the row.
   - The project URL is `./<level>/<project-name>/` for static projects and `./<level>/<project-name>/dist/` for build-step projects. Below, `<project-url>` means that value without the leading `./`.
   - In `rawProjectsData.json`, find the object whose `level` matches and look for an entry whose `url` is `./<project-url>`. The card must end up **first** in that level's `projects` array, so the newest challenge shows first in its tab (the grid renders in array order): if the entry exists, update it and move it to the start of the array; otherwise insert it at the start (never append it at the end). Leave the other entries in their current order. Use the entry from the spec's "Showcase entry" section (`url`, `img`, `name`, `title`, `tools`, `subtitle`), with `tools` matching what `package.json` really installs. If a tech or tool is new to the repo, add its general description to `docs/assets/techInfo.json`. If the spec has no preview `img` URL, ask the user for it (Frontend Mentor's preview image URL) instead of inventing one.
   - Keep values free of unescaped HTML (the grid uses `innerHTML`), and check the file still parses as JSON afterwards (e.g. `node -e "JSON.parse(require('fs').readFileSync('docs/assets/rawProjectsData.json','utf8'))"`).
   - Check that `docs/index.html` has a radio tab for the level (`id="<level>"`). All five levels exist today; if one is ever missing, tell the user instead of editing the page.
   - In the root `README.md`, add or update the project's row in its level's table (`[Code](<source folder>/) · [Live](https://josechallenges.netlify.app/<project-url>)`), replacing "Coming soon" for that level if it was there.

5. **Verify it is navigable**, the way Netlify serves it:
   - Check the built `index.html` and its CSS/JS use **relative** asset paths (`./` or no leading slash). An absolute `/assets/...` path works in the dev server but breaks under `/<project-url>`. If you find one, it usually means the relative base config is missing (`base: './'` in Vite, `--base-href ./` in Angular): fix the config and rebuild, explaining why.
   - Serve `docs/` (`npx serve docs`, in the background) and request `/`, `/assets/rawProjectsData.json` and `/<project-url>`, plus one CSS and one JS file referenced by the project's `index.html`. All must return 200. Stop the server afterwards.

6. **Report**:
   - What was built and where (deploy folder), and which files changed in `docs/assets/` and `README.md`.
   - Lint and test results: number of unit and browser tests passed, any lint warnings (or that the project has no tests).
   - How to navigate it: `npx serve docs` (repo root), then open `http://localhost:3000/` → the `<level>` tab → the card, or directly `http://localhost:3000/<project-url>`. Live URL after pushing `main`: `https://josechallenges.netlify.app/<project-url>`.
   - For build-step projects, remind the user that the build output is a snapshot: after changing the source, run `/feature build` again (or `npm run build`) so `dist/` stays in sync.

Do not commit here; `complete` commits the source, the build output and the showcase changes together.
