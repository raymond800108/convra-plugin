# Trigger evals

Each case is a typical client request and the plugin skill that must fire for it
(`graders/skill.md`), with no other Convra skill firing (`graders/no-other-skill.md`).
Both graders are deterministic (`tool_used` on the Skill tool), so grading is free.
Only the Skill tool is allowed and the Convra MCP server is not started, so nothing
runs and no Convra credits are used; each run costs a little Claude usage.

Needs a signed-in `claude` CLI (run `claude` once and `/login`). From the repo root:

    claude plugin eval plugin/convra --runs 3 --ablation none --mocks record --no-publish --max-cost-usd 5

Every case should score 1.0. A miss means that skill's `description` needs the
missing phrasing — fix the description, not the case.
