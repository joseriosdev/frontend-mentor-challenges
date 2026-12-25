# Start Action

1. Read current-feature.md and verify Goals and Steps are populated. If empty, error: "Run /feature load first". Read the spec named in `## Project` too.
2. Check `git status` and the current branch. If there are uncommitted changes unrelated to this feature, or you are not on `main`, tell the user and ask before continuing.
3. Ask the user how they want to work on this feature (mentor, not shortcut): **Claude implements and explains**, **the user writes and Claude gives hints and reviews**, or a mix per goal. Note the answer under `## Notes`.
4. Set Status to "In Progress".
5. Create and checkout the ticket's branch from `main`, as written in `## Project` (`feature/<project-name>` for a single ticket, `feature/<project-name>-t<n>-<slug>` with several). If it already exists (a ticket resumed after a break), check it out and continue from the first unchecked step.
6. **Setup**, depending on the category in `## Project`:
   - **Static**: create `docs/<level>/<project-name>/`. No commands needed beyond serving `docs/` (`npx serve docs`), which ES modules / Web Components require.
   - **Static + SASS**: create the folder with `scss/`, and start the sass watch command from `## Commands`.
   - **Build step**: run the scaffold and install commands from `## Commands`, from the folder each one names. Delete the scaffolder's own `.gitignore` (it ignores `dist`, which must be committed) and the template's demo files. Then apply the spec's config (relative base, output in the project's `dist/`) and add its rules to the root `.gitignore` (un-ignore `package.json`, `package-lock.json`, `tsconfig*.json` and other needed JSON; `node_modules/` is already ignored at any depth). Check with `git check-ignore -v --no-index <path>` (read the printed rule: `!` means committed) and `git status --short --untracked-files=all <source folder>` that `node_modules/` does not show up and the JSON files do.
   - **Backend ticket**: the frontend is already set up, so skip the scaffold above. Check the toolchain from section 17's commands first. If it, Docker or an online account is missing, give the user the install or sign-up steps and wait: don't install system tools without asking. Then, if they don't exist yet, create `backend/<project-name>/` and its `.gitignore` rules, and check that `.env` and database files are ignored before the first commit.
   - Before every command, say in one line what it does and why (see SKILL.md). If a command fails, stop and explain the error instead of working around it.
7. List the steps, then run **all** of them in order, without stopping between steps. For each step:
   - Before it, say in 1-3 sentences **how** you will approach it and **why** that approach (and, if relevant, the alternative you did not pick).
   - Implement it (setup in step 6 belongs to the first step).
   - Run its **Check**. If it fails, fix it within the step; if it can't be fixed, stop and explain instead of committing a broken step.
   - Commit only that step's files, staged by path (never `git add -A`), with the step's commit message from the plan (no co-author line, see SKILL.md). Check `git status` shows no `node_modules/`, `.angular/` or test reports.
   - Tick the step in `## Steps`.
   - Follow the repo conventions in CLAUDE.md and the spec: the spec's tech and its idioms, relative asset paths, mobile-first media queries, keep existing file names.
   - If the user writes a step themselves, give hints and review their code instead of writing it, then commit it the same way.
   - For build-step projects, the plan's step that first renders something also runs the [build action](build.md) once, so a first navigable version and the showcase card exist early. Do not rebuild after every step.
8. When all steps are done, run the [build action](build.md) (if it changes files, e.g. a fresh `dist/`, commit them as `<project>: build`): it builds the deployable version into the deploy folder (`docs/<level>/<project-name>/`, or its `dist/` for build-step projects), adds or updates the card in `docs/assets/rawProjectsData.json` (which the showcase `docs/index.html` renders) and the `README.md` row, and checks the project loads from its sub-path. `start` is not finished until this succeeds.
9. Tell the user how to navigate it (from the build report) and list the commits made (`git log --oneline main..HEAD`), then suggest running `/feature review`.
