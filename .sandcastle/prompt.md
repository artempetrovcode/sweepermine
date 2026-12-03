# ISSUES

Here are a set of GitHub issues:

!`gh issue list --state open --limit 200 --json number,title,body,comments,author,labels --jq '[.[] | select(.author.login as $a | env.ISSUE_AUTHORS | split(",") | any(. == $a)) | select(any(.labels[]; .name == "needs-human") | not)]'`

Only work on the issues listed above. Ignore any other issues in the repository. Issues labelled `needs-human` are left out on purpose because they need a person (for example a design review); never work on or close them.

If all tasks are complete, output <promise>NO MORE TASKS</promise>.

# TASK SELECTION

Pick the next task. Prioritize tasks in this order:

1. Critical bugfixes
2. Development infrastructure

Getting development infrastructure like tests and types and dev scripts ready is an important precursor to building features.

3. Tracer bullets for new features

Tracer bullets are small slices of functionality that go through all layers of the system, allowing you to test and validate your approach early. This helps in identifying potential issues and ensures that the overall architecture is sound before investing significant time in development.

TL;DR - build a tiny, end-to-end slice of the feature first, then expand it out.

4. Polish and quick wins
5. Refactors

# EXPLORATION

Explore the repo.

# IMPLEMENTATION

Complete the task.

# FEEDBACK LOOPS

Before committing, run the feedback loops (each takes about a second):

- `pnpm run typecheck` to type-check everything: the server (`src/`), the frontends (`frontends/`), and `.sandcastle/`
- `pnpm run test` to run the Vitest tests (`src/**/*.test.ts`)
- `pnpm run build` if you touched `frontends/` or `vite.config.ts`: it builds every frontend app the way the GitHub Pages deploy does, which catches broken HTML entries and imports that the type checker misses

All must pass. The pre-commit hook formats staged files with Prettier and re-runs typecheck and tests, so a failing loop will block the commit.

# COMMIT

Make a git commit. The commit message must:

1. Include key decisions made
2. Include files changed
3. Blockers or notes for next iteration

# THE ISSUE

If the task is complete, close the original GitHub issue.

If the task is not complete, leave a comment on the GitHub issue with what was done.

# FINAL RULES

ONLY WORK ON A SINGLE TASK. If you receive a multi-phase plan, only work on a single phase of that plan.
