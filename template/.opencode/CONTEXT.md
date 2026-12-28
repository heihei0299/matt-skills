# matt-skills

Repository vocabulary for this project. This file defines domain terms only; execution policy belongs to the active `AGENTS.md`, and skill-specific behavior belongs to each live `SKILL.md` and its references.

## Repository

**Template Repository** (模板仓库):
This repository's identity: the source of the canonical shared Skills, the Template Snapshot, the CLI, and the repository conventions. It distributes the project skeleton and the explicitly distributable Skills, while retaining repo-local maintenance Skills that are never distributed.
_Avoid_: skill distribution repo

**Upstream Repository** (上游仓库):
mattpocock/skills — the source of upstream Skill bodies mirrored into this repository's Workspace and then distributed from it. `tool/sync-upstream.js` and `matt-skills check` compare against this repository.
_Avoid_: source repo, skill origin

**Proprietary Skill** (独有技能):
A Skill maintained by this repository rather than mirrored from the Upstream Repository; an upstream name collision does not transfer ownership. `config/proprietary.json` classifies the current set as distributable or repo-local. Repo-local Skills serve matt-skills maintenance and are never distributed. Before adding a new proprietary Skill, check the Upstream Repository first.
_Avoid_: private skill, local skill

**Workspace** (工作区):
This repository's canonical working area: `.agents/skills/` for shared Skills, `config/` for selection and ownership data, `doc/` for conventions and ADRs, and `template/` for the generated Template Snapshot. Harness-specific `.pi/` and `.opencode/` skeletons belong to the Template Snapshot, not the Workspace root.
_Avoid_: working copy, source repo

**Template Snapshot** (模板快照):
The generated contents of `template/` used to initialize a Target Repository. `template/AGENTS.md` is a byte-for-byte copy of the Workspace root `AGENTS.md`, and `CONTEXT.md` plus `doc/agents/` are projected into the harness templates; static skeleton wording lives in `config/template-src/` and is mapped by `tool/build-template.js`. The snapshot owns the project skeleton and configuration, while shared Skills are assembled by the CLI from the Workspace canonical source. Synchronization is one-way: Workspace → Template Snapshot.
_Avoid_: release snapshot, published snapshot

**Target Repository** (目标仓库):
A repository initialized from the Template Snapshot and selected distributable shared Skills. Its root `AGENTS.md` is the project-level execution policy. Shared Skills live in `.agents/skills/`; project-local custom Skills may use any harness-owned location.
_Avoid_: inheriting repo, child repo

**Default Workflow** (默认工作流):
The curated distributable Skill set defined by `config/default.json`, including its explicitly required child Skills even when their use is conditional. It is distinct from the Upstream Repository's engineering bucket and from the full distributable set.
_Avoid_: engineering skills, fixed nine-skill bundle

**Managed Skill** (受管技能):
A selected distributable shared Skill in a Target Repository whose canonical content belongs to the Template Repository. `init` and `sync` rewrite selected Managed Skills from the canonical source; a project edit does not make one project-local.
_Avoid_: all installed skills, managed project

**Project-owned Content** (项目自有内容):
Project-local Skills, custom files, and configuration outside explicitly managed content, owned by the Target Repository. Sharing a harness directory with Managed Skills does not transfer that ownership.
_Avoid_: extra files, disposable configuration

**Legacy Mirror** (旧版副本):
A copy of a shared Skill left in the former harness-specific directories `.pi/skills`, `.opencode/skills`, or `.claude/skills`. `sync` removes a Legacy Mirror only when it is identical to the canonical source; a modified copy remains Project-owned Content.
_Avoid_: duplicate skill, obsolete install

**Ownership Conflict** (归属冲突):
A name claimed both by a Proprietary Skill and by a Skill in the Upstream Repository. Matching names alone do not make them the same managed content; comparisons and upstream writes stop until the conflict is resolved explicitly.
_Avoid_: ordinary addition, automatic adoption

**Initialize** (初始化):
The setup or repair of a Target Repository using the Template Snapshot and selected distributable Skills. Existing `AGENTS.md`, `PROJECT.md`, and project-local Skills remain project-owned; selected Managed Skills are written from the canonical source; repo-local Skills are excluded. An interrupted initialization can be retried.
_Avoid_: inherit, bootstrap

**Sync** (同步):
The operation that reconciles a Target Repository with the current Template Snapshot and selected distributable Skills. Default scope updates the Default Workflow plus managed project files; `--all` widens it to all distributable Skills and the harness skeleton. It overwrites selected Managed Skills, preserves Project-owned Content, and removes only identical Legacy Mirrors. An unmanaged `AGENTS.md` is preserved unless `--refresh-agents` is requested.
_Avoid_: update, force sync
