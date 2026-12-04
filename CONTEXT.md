# matt-skills

Repository vocabulary. Terms only; policy lives in `AGENTS.md`, skill behavior in each `SKILL.md`.

## Repository

**Template Repository** (模板仓库): this repo. It owns project-level config (AGENTS.md routing, `doc/agents/` discipline files, `CONTEXT.md`) and the distributable Skills; it also keeps repo-local maintenance Skills that never distribute.

**Upstream Repository** (上游仓库): mattpocock/skills, mirrored into the Workspace by `tool/sync-upstream.js` and `matt-skills sync`. Upstream-owned skill bodies are only edited by sync.

**Proprietary Skill** (独有技能): a skill this repo maintains rather than mirrors; an upstream name collision does not move that ownership. Membership lives in `config/proprietary.json` — not in this file.

**Workspace** (工作区): the root canonical area — `.agents/skills/` for shared Skills, `.opencode/` and `.pi/` for harness config, plus repo docs and config. Shared Skills are authored here.

**Template Snapshot** (模板快照): everything under `template/`, projected from Workspace sources by `tool/build-template.js`. Skeleton sync is one-way: Workspace → snapshot.

**Target Repository** (目标仓库): a repo initialized from the snapshot plus selected distributable Skills. Its `AGENTS.md` is its own policy; its skills live in `.agents/skills/`.

**Default Workflow** (默认工作流): the curated distributable set, including conditional child Skills. Distinct from the Upstream engineering bucket.

**Managed Skill** (受管技能): a distributable Skill installed into a Target Repository whose canonical content stays with the Template Repository. A project edit to that copy does not make it project-local.

**Project-owned Content** (项目自有内容): project-local Skills and config outside managed content. Sharing a harness directory with Managed Skills does not transfer ownership.

**Ownership Conflict** (归属冲突): one name claimed by both a Proprietary Skill and an Upstream Skill. Matching names alone do not make them the same managed content.

**Initialize** (初始化): setup of a Target Repository from the snapshot skeleton plus selected distributable Skills, including completion of an interrupted run. Repo-local Skills are excluded.

**Sync** (同步): `matt-skills sync` updates skeleton/config and selected distributable Skills. Default sync preserves identifiable project customization; `--all` widens the distributable scope. Repo-local Skills are never newly distributed.
