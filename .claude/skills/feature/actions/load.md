# Load Action

1. Check $ARGUMENTS (after "load"):
   - If it looks like a spec name (single word, no spaces): look for `.claude/specs/{name}.md` (specs are written by `/create-spec` as `<level>_<project_name>.md`; also try a partial match on `*{name}*.md`)
   - If it's multiple words: use it as an inline feature description and generate goals
   - If empty: error - "load requires a spec name or a feature description"

2. If current-feature.md already has an active feature (Status is "In Progress"), warn the user and ask before overwriting it.

3. Update current-feature.md:
   - Update H1 heading to include the feature name (e.g. `# Current Feature: Todo App`)
   - Fill `## Project` with the target folder (`docs/<level>/<project-folder>/`) or `main app`
   - Write goals as bullet points under `## Goals` (take them from the spec's requirements; keep them testable: "the form shows an error when the email is empty", not "nice validation")
   - Write constraints, tech choices and breakpoints from the spec under `## Notes`
   - Set Status to "Not Started"

4. Confirm the spec is loaded and show the feature summary. Add a short **"What you will practise"** list: the 3-5 concepts this feature will exercise (e.g. CSS Grid, form validation, ES modules, custom elements, localStorage), so the user knows what to pay attention to.
