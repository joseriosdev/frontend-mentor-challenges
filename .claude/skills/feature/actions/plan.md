# Plan Action

Writes or rewrites the **Implementation plan** (section 16) of an existing spec: tickets, steps, one commit per step. Use it for specs written before the plan section existed, or to re-plan one.

1. Check $ARGUMENTS (after "plan") for a spec name and find `.claude/specs/{name}.md` (also try a partial match on `*{name}*.md`). If it is empty, use the spec named in `current-feature.md`; if there is none, error: "plan requires a spec name".
2. If `current-feature.md` has this spec **In Progress**, warn that re-planning changes the steps being worked on, and ask before continuing.
3. Read the whole spec: file structure, commands, components, behavior, tests, showcase entry and acceptance criteria. Don't re-read the starter or the designs: the spec is the input.
4. Write section 16 following the rules and template in [create-spec/SKILL.md](../../create-spec/SKILL.md) ("The implementation plan is mandatory" and section 16 of the template): one ticket unless a listed reason applies, branch per ticket, steps in the stated order, each with commit message, main files and check.
   - If the section exists, replace it whole. If it doesn't, append it after section 15. Change nothing else in the spec. If the spec has a **Backend** section (17), keep its backend tickets at the end of the plan, following the ticket rules in [fullstack/SKILL.md](../../fullstack/SKILL.md).
   - Steps already done for this spec (in `git log`) stay in the plan as they were committed, so the history and the plan match.
5. Show the plan to the user: number of tickets (and why), and per ticket its branch and step list. Suggest `/feature load <spec>` next.
