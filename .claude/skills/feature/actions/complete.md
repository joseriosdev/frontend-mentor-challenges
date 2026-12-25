# Complete Action

1. Run a quick final review (see [review.md](review.md)), which runs the [build action](build.md), so the files in `docs/` and the showcase entry are up to date. If something important is missing or a command fails, stop and tell the user.
2. The steps were already committed by `start`, one commit each. If review or build left changes (fixes, a fresh `dist/`), stage them by path (source folder, deploy folder, `backend/<project-name>/` if there is one, `docs/assets/rawProjectsData.json`, `README.md`, `.gitignore` if changed), not with `git add -A`, and commit them as `<project>: review fixes` (with several tickets, `<project> (T<n>): review fixes`). Check `git status` shows no `node_modules/` and that the needed JSON files are tracked. No co-author line (see SKILL.md).
3. Switch to `main` and merge the ticket's branch with `--no-ff`, so the ticket's step commits stay grouped under one merge commit (no push yet).
4. Delete the local branch.
5. **If the spec's plan has a next ticket**, move to it instead of resetting:
   - Append a History line for the finished ticket (e.g. `- 2026-12-12 blog T1 posts list (Vue): ...`).
   - Load the next ticket into current-feature.md as `load` does (H1, `Ticket: T<n+1> of <total>`, branch, Goals, Steps); keep `## Project` and `## Commands`, but remove the starter path line (it is local only and must never be committed; T1 already copied the assets). Set Status to "Not Started".
   - Commit current-feature.md: `chore: <project> T<n> done, next T<n+1>`. Then skip to step 8.
6. **After the last (or only) ticket**, reset current-feature.md:
   - Change H1 back to `# Current Feature`
   - Set Status to "Not Started"
   - Clear Project, Goals, Steps, Commands and Notes sections (keep the placeholder comments)
   - Add a one-line feature summary to the END of History, with the date, the tech and the main concepts learned (e.g. `- 2026-12-08 todo app (HTML/CSS JS): localStorage persistence, event delegation, drag and drop API`)
7. Commit the reset: `chore: reset current-feature.md after completing <project>`
8. Push `main` to origin ONCE (single push with all changes).
9. If the branch was previously pushed, delete it from origin.
10. If there is a next ticket, tell the user to run `/feature start` for it. After the last ticket of a plan with several tickets, if `docs/explanations/` has no up-to-date file for the project, suggest `/feature explain <project>`: only then is the whole-project explanation (a page per ticket) written.
11. Remind the user that the live site deploys `docs/` from `main` as-is, with no build step: for build-step projects, the committed build output is what goes live, so after every later source change run `/feature build` (or the build command) and commit the output.
