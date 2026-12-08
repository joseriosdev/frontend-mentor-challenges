# Review Action

1. Read current-feature.md to understand the goals.
2. Review all code changes made for this feature (`git diff main` plus untracked files from `git status`).
3. Check for:
   - ✅ Goals met
   - ❌ Goals missing or incomplete
   - ⚠️ Code quality issues or bugs (JS errors, unhandled states, magic numbers, duplicated logic)
   - ♿ Accessibility (semantic HTML, labels, alt text, focus states, keyboard use, contrast)
   - 📱 Responsiveness (mobile-first, breakpoints from the spec)
   - 📁 Repo conventions (relative paths, JSON showcase entry, README entry, no edits only in `main.min.css`)
   - 🚫 Scope creep (code beyond goals)
4. For every ⚠️ issue, explain **why** it matters and what principle it touches (e.g. "this mixes DOM rendering with state updates, which breaks separation of concerns and makes the bug harder to find").
5. Final verdict: ready to complete, or needs changes (with the list).
