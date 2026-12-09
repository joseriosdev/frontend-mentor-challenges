# Review Action

1. Read current-feature.md to understand the goals, the category and the commands. If a spec exists in `.claude/specs/`, also read its Acceptance criteria.
2. Review all code changes made for this feature: `git diff main` plus untracked files from `git status`.
   - For build-step projects, review the **source** in `docs/<level>/<project-name>/` (excluding `dist/` and `node_modules/`). Do not review the generated build output in `dist/` or lock files line by line: only check they exist and are up to date (step 3).
3. Run the checks for the category, saying in one line what each command does:
   - **Build step**: the lint / type-check commands from `## Commands`. Any error is a ❌.
   - **All**: run the [build action](build.md) (build or compile, showcase entry, sub-path check). Any failure is a ❌.
4. Check for:
   - ✅ Goals met
   - ❌ Goals missing or incomplete, failing commands
   - ⚠️ Code quality issues or bugs (runtime errors, unhandled states, magic numbers, duplicated logic), plus tech-specific ones: TypeScript `any`/unsafe casts, React hook rules, missing list keys, effects without cleanup, Vue/Svelte reactivity pitfalls, Angular subscriptions not cleaned up
   - ♿ Accessibility (semantic HTML, labels, alt text, focus states, keyboard use, contrast)
   - 📱 Responsiveness (mobile-first, breakpoints from the spec)
   - 📁 Repo conventions (relative paths, JSON showcase entry, README entry, no edits only in `main.min.css`; build step: `node_modules/` not tracked, needed JSON files un-ignored, build output committed in `dist/`, no scaffolder `.gitignore` hiding it)
   - 🚫 Scope creep (code beyond goals)
5. For every ⚠️ issue, explain **why** it matters and what principle it touches (e.g. "this mixes DOM rendering with state updates, which breaks separation of concerns and makes the bug harder to find").
6. Final verdict: ready to complete, or needs changes (with the list).
