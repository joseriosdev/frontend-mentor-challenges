# Start Action

1. Read current-feature.md and verify Goals are populated. If empty, error: "Run /feature load first".
2. Check `git status`. If there are uncommitted changes unrelated to this feature, tell the user and ask before continuing.
3. Set Status to "In Progress".
4. Create and checkout the feature branch from `main`, derived from the H1 heading in kebab-case (e.g. `feature/todo-app`).
5. List the goals, then implement them one by one:
   - Before each goal, say in 1-3 sentences **how** you will approach it and **why** that approach (and, if relevant, the alternative you did not pick).
   - Follow the repo conventions in CLAUDE.md: plain HTML/CSS/vanilla JS unless the spec says otherwise, relative asset paths, mobile-first media queries, keep existing file names.
   - If the user wants to write a goal themselves, give hints and review their code instead of writing it.
6. For a new challenge, also do the "Add a new challenge" steps from CLAUDE.md (entry in `docs/assets/rawProjectsData.json` and the root `README.md` table).
7. When all goals are done, suggest running `/feature review`.
