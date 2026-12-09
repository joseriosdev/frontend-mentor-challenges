# Start Action

1. Read current-feature.md and verify Goals are populated. If empty, error: "Run /feature load first".
2. Check `git status` and the current branch. If there are uncommitted changes unrelated to this feature, or you are not on `main`, tell the user and ask before continuing.
3. Ask the user how they want to work on this feature (mentor, not shortcut): **Claude implements and explains**, **the user writes and Claude gives hints and reviews**, or a mix per goal. Note the answer under `## Notes`.
4. Set Status to "In Progress".
5. Create and checkout the feature branch from `main`, derived from the H1 heading in kebab-case (e.g. `feature/todo-app`).
6. **Setup**, depending on the category in `## Project`:
   - **Static**: create `docs/<level>/<project-name>/`. No commands needed beyond serving `docs/` (`npx serve docs`), which ES modules / Web Components require.
   - **Static + SASS**: create the folder with `scss/`, and start the sass watch command from `## Commands`.
   - **Build step**: run the scaffold and install commands from `## Commands`, from the folder each one names. Delete the scaffolder's own `.gitignore` (it ignores `dist`, which must be committed) and the template's demo files. Then apply the spec's config (relative base, output in the project's `dist/`) and add its rules to the root `.gitignore` (un-ignore `package.json`, `package-lock.json`, `tsconfig*.json` and other needed JSON; `node_modules/` is already ignored at any depth). Check with `git check-ignore -v --no-index <path>` (read the printed rule: `!` means committed) and `git status --short --untracked-files=all <source folder>` that `node_modules/` does not show up and the JSON files do.
   - Before every command, say in one line what it does and why (see SKILL.md). If a command fails, stop and explain the error instead of working around it.
7. List the goals, then work through them one by one:
   - Before each goal, say in 1-3 sentences **how** you will approach it and **why** that approach (and, if relevant, the alternative you did not pick).
   - Follow the repo conventions in CLAUDE.md and the spec: the spec's tech and its idioms, relative asset paths, mobile-first media queries, keep existing file names.
   - If the user writes a goal themselves, give hints and review their code instead of writing it.
   - For build-step projects, as soon as the project renders something (after the setup goals), run the [build action](build.md) once, so a first navigable version and the showcase card exist early. Do not rebuild after every goal.
8. When all goals are done, run the [build action](build.md): it builds the deployable version into the deploy folder (`docs/<level>/<project-name>/`, or its `dist/` for build-step projects), adds or updates the card in `docs/assets/rawProjectsData.json` (which the showcase `docs/index.html` renders) and the `README.md` row, and checks the project loads from its sub-path. `start` is not finished until this succeeds.
9. Tell the user how to navigate it (from the build report), then suggest running `/feature review`.
