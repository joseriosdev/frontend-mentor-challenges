# Complete Action

1. Run a quick final review (see [review.md](review.md)). If something important is missing, stop and tell the user.
2. Stage the feature's changes and commit with a descriptive message following the repo convention: `<project>: <what changed>` (e.g. `todo app: drag and drop reorder and filters`).
3. Switch to `main` and merge the feature branch (no push yet).
4. Delete the local feature branch.
5. Reset current-feature.md:
   - Change H1 back to `# Current Feature`
   - Set Status to "Not Started"
   - Clear Project, Goals and Notes sections (keep the placeholder comments)
   - Add a one-line feature summary to the END of History, with the date and the main concepts learned (e.g. `- 2026-12-08 todo app: localStorage persistence, event delegation, drag and drop API`)
6. Commit the reset: `chore: reset current-feature.md after completing <project>`
7. Push `main` to origin ONCE (single push with all changes).
8. If the feature branch was previously pushed, delete it from origin.
9. Remind the user that the live site deploys from `docs/` on `main`.
