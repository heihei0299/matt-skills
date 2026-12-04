---
name: commit-check
description: "matt-skills staged commit gate: scope, secrets, message, affected tests, history. Explicit invocation only."
disable-model-invocation: true
---

# Commit Check

`/commit-check` only. Checks what is already staged; never stages, unstages, commits, cleans, or requires a clean tree. Caller runs `git add`.

## Gates

1. **Scope** — `git diff --cached --name-status` is non-empty and limited to one logical change. Unstaged work elsewhere is fine.
2. **Secrets** — `bash .agents/skills/commit-check/scripts/scan-sensitive.sh --staged-only`. Structured secret assignment or private-key block fails the gate; bare keywords (`api_key`, `secret`, `token`, `.env`) warn for human confirmation.
3. **Message** — `<type>(<scope>): <subject>`, type from `feat`/`fix`/`docs`/`chore`/`refactor`/`test`; subject states the result, not the process. One logical change per commit.
4. **Affected tests** — `node tool/affected-tests.js --staged`, then run what it prints. Unmapped paths fall back to `npm test`.
5. **History** — `node tool/git-guard.js check` when a base was recorded this session; a failure blocks the commit.

## Exit

Report staged paths, the five gate results, warnings, and either `ready to commit` or the blocking item. Out of scope: code review, implementing fixes, deciding what to stage.
