# Review Action

1. Read current-feature.md to understand the goals, the current ticket and its steps, the category and the commands. If a spec exists in `.claude/specs/`, also read its Acceptance criteria.
2. Review all code changes made for this feature: `git diff main` plus untracked files from `git status`.
   - For build-step projects, review the **source** in `docs/<level>/<project-name>/` (excluding `dist/` and `node_modules/`). Do not review the generated build output in `dist/` or lock files line by line: only check they exist and are up to date (step 3).
   - For a backend ticket, review `backend/<project-name>/` too, not only `docs/`.
3. Run the checks for the category, saying in one line what each command does:
   - **Build step**: the type-check command from `## Commands`. Any error is a ❌.
   - **All**: run the [build action](build.md) (build or compile, Oxlint, unit and browser tests, showcase entry, sub-path check). Any failure is a ❌.
4. Check for:
   - ✅ Goals met
   - ❌ Goals missing or incomplete, failing commands
   - ⚠️ Code quality issues or bugs (runtime errors, unhandled states, magic numbers, duplicated logic), plus tech-specific ones: TypeScript `any`/unsafe casts, React hook rules, missing list keys, effects without cleanup, Vue/Svelte reactivity pitfalls, Angular subscriptions not cleaned up
   - ♿ Accessibility (semantic HTML, labels, alt text, focus states, keyboard use, contrast)
   - 📱 Responsiveness (mobile-first, breakpoints from the spec)
   - 🧪 Tests (from the spec's Tests section): at most 7 unit tests, on pure logic and not on rendering; 1-3 browser tests, each walking one user story; tests check behaviour, not implementation details; no skipped (`.skip`) or focused (`.only`) tests left in
   - 📁 Repo conventions (relative paths, JSON showcase entry first in its level, README entry, no edits only in `main.min.css`, Oxlint not ESLint, test reports not tracked; build step: `node_modules/` not tracked, needed JSON files un-ignored, build output committed in `dist/`, no scaffolder `.gitignore` hiding it)
   - 🗄️ Backend (when the spec has section 17): the rules of its Security part, input validated on the server, demo mode works with the backend off, example data as section 17 describes it, its own tests within section 17's limits (they don't count towards the frontend's 7), no secrets, `.env` or database files tracked
   - 🚫 Scope creep (code beyond the ticket's goals, or work that belongs to a later ticket)
   - 🧾 Commits: one commit per step of the ticket, each with the plan's message and no co-author line (`git log --oneline main..HEAD`); every step ticked in `## Steps`
5. For every ⚠️ issue, explain **why** it matters and what principle it touches (e.g. "this mixes DOM rendering with state updates, which breaks separation of concerns and makes the bug harder to find").
6. Final verdict: ready to complete, or needs changes (with the list).
