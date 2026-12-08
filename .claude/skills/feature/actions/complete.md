# Complete Action

1. Run a quick final review (see [review.md](review.md)), which runs the [build action](build.md), so the files in `docs/` and the showcase entry are up to date. If something important is missing or a command fails, stop and tell the user.
2. Stage the feature's files by path (source folder, deploy folder, `docs/assets/rawProjectsData.json`, `README.md`, `.gitignore` if changed), not with `git add -A`. Check `git status` shows no `node_modules/` and that the needed JSON files are staged.
3. Commit with a descriptive message following the repo convention: `<project>: <what changed>` (e.g. `todo app: drag and drop reorder and filters`).
4. Switch to `main` and merge the feature branch (no push yet).
5. Delete the local feature branch.
6. Reset current-feature.md:
   - Change H1 back to `# Current Feature`
   - Set Status to "Not Started"
   - Clear Project, Goals, Commands and Notes sections (keep the placeholder comments)
   - Add a one-line feature summary to the END of History, with the date, the tech and the main concepts learned (e.g. `- 2026-12-08 todo app (HTML CSS JS): localStorage persistence, event delegation, drag and drop API`)
7. Commit the reset: `chore: reset current-feature.md after completing <project>`
8. Push `main` to origin ONCE (single push with all changes).
9. If the feature branch was previously pushed, delete it from origin.
10. Remind the user that the live site deploys `docs/` from `main` as-is, with no build step: for build-step projects, the committed build output is what goes live, so after every later source change run `/feature build` (or the build command) and commit the output.
