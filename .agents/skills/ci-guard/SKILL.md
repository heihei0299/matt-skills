---
name: ci-guard
description: "matt-skills GitHub Actions / npm release gate. Executes only after `package.json` confirms this is @heihei0299/matt-skills. Explicit invocation only."
disable-model-invocation: true
---

# CI Guard

First read `package.json`. Unless `name` is exactly `@heihei0299/matt-skills`, report `repo mismatch` and stop.

`.github/workflows/ci.yml` is the source of truth for jobs, inputs, conditions and permissions. Read it; never assume a job or input it does not declare.

## Paths

- **Release** — `node tool/release-check.js --pre --tag vX.Y.Z` → tests and `npm pack --dry-run` → push the tag from `main` → `verify` green before `publish` → `node tool/release-check.js --post`. Report the run URL, job outcomes and the registry read-back.
- **Workflow maintenance** — check triggers, `publish.needs`, job `if`, permissions, concurrency against the file. Run `actionlint`/`yamllint` when installed, else record `unavailable`. Use only declared inputs for a dispatch.
- **Post-release failure** — read the run, the registry and the tag before classifying: unpublished, delayed, duplicate version, auth failure, or failed post-check. Only the manual rollback steps the workflow declares; never delete a tag or release silently.

## Exit

Report the commands actually run and their results; list unverified items separately.
