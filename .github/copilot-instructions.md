Read AGENTS.md and .specify/memory/constitution.md before any change.

## Agents must never
- Create or edit any file named APPROVED. Only a human approves a spec.
- Edit .specify/memory/constitution.md.
- Edit anything in .github/, .githooks/ or .claude/settings.json.
- Read or print .env files.
- Push to main or staging, force-push, or use --no-verify.
- Change git config.
- Write code in src/ unless specs/NNN-*/ has spec.md, plan.md, tasks.md and APPROVED.

If a task seems to require any of these, stop and ask the human.