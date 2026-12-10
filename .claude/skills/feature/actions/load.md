# Load Action

1. Check $ARGUMENTS (after "load"):
   - If it looks like a spec name (single word, no spaces): look for `.claude/specs/{name}.md` (specs are written by `/create-spec` as `<level>_<project_name>.md`; also try a partial match on `*{name}*.md`)
   - If it's multiple words: use it as an inline feature description and generate goals. Ask for the tech if the description doesn't say it, and suggest running `/create-spec` first for a new challenge.
   - If empty: error - "load requires a spec name or a feature description"

2. If current-feature.md already has an active feature (Status is "In Progress"), warn the user and ask before overwriting it.

3. Update current-feature.md:
   - Update H1 heading to include the feature name (e.g. `# Current Feature: Todo App`)
   - Fill `## Project` with the deploy folder (`docs/<level>/<project-name>/`) or `main app`, the source folder, the tech and the category (from the spec header and its "Tech stack & project setup" section)
   - Specs don't record the starter folder (it is a local folder the user deletes when done). For a challenge, ask the user for its path (it starts with the level prefix, e.g. `JR_`) and write it in `## Project`; `start` copies the assets from there. This path is local only: `complete` clears `## Project` before committing current-feature.md, and it must never be written into a spec or any other committed file
   - Write goals as bullet points under `## Goals`, taken from the spec's **User stories** and **Acceptance criteria**. Keep them testable: "the form shows an error when the email is empty", not "nice validation". Add one goal for the unit tests and one for the browser tests from the spec's Tests section (e.g. "5 unit tests on `calcWpm` and `accuracy` pass"). For build-step projects add setup goals first (scaffold, config, `.gitignore` rules) and "production build works from its `docs/` sub-path" last.
   - Copy the spec's **Commands** table under `## Commands` (command, folder, what it does)
   - Write constraints, tech choices, breakpoints and open questions from the spec under `## Notes`
   - Set Status to "Not Started"

4. Confirm the spec is loaded and show the feature summary. Add a short **"What you will practise"** list, based on the spec's "Learning goals" section when it has one: the 3-5 concepts this feature will exercise (e.g. CSS Grid, form validation, ES modules, custom elements, localStorage, React hooks, Vite builds), so the user knows what to pay attention to.

5. If the spec has open questions that block the setup (e.g. where the source lives), list them and ask the user to answer them before `/feature start`.
