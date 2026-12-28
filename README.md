# matt-skills

为项目仓库分发 Agent Skills 与项目配置骨架的命令行工具。CLI 从本仓库的 `.agents/skills/` 选取可分发技能，写入目标项目的 `.agents/skills/`；模板快照提供 `AGENTS.md`、`PROJECT.md`，并在 `--all` 时提供 `.pi/` 与 `.opencode/` 基础骨架。

## 环境要求

Node.js 18+ 和 npm。Git 用于 `check` 与上游技能同步。

## 快速开始

新项目初始化：

~~~sh
npx @heihei0299/matt-skills init
npx @heihei0299/matt-skills init --all
~~~

已有项目同步：

~~~sh
npx @heihei0299/matt-skills sync
npx @heihei0299/matt-skills sync --dry-run --json
~~~

`init` 默认写入默认 workflow 技能，不写 `.pi/` 和 `.opencode/`；`--all` 写入全部可分发技能以及这两个 harness 骨架。已有 `AGENTS.md`、`PROJECT.md` 和项目自有技能会保留，所选受管技能会从 canonical source 重新写入；初始化中断后可以重试。

## 命令

### `init [options]`

在目标目录建立模板骨架并安装共享技能。

- `--dest <path>`：目标目录，默认为当前目录。
- `--all`：安装全部可分发技能，并写入 `.pi/` 与 `.opencode/` 骨架；默认只安装默认 workflow 技能。
- `--help` / `-h`：显示该命令帮助。

### `sync [--all|--dry-run|--refresh-agents] [--dest <path>]`

同步已有项目。目标缺少 `AGENTS.md` 时先建立模板骨架；已有项目按其受管状态增量更新。

- `--all`：把技能范围扩大到全部可分发技能，并写入 `.pi/` 与 `.opencode/` 骨架；不改变 `AGENTS.md` 的默认刷新策略。
- `--refresh-agents`：显式刷新 `AGENTS.md`。目标与模板都包含唯一的 `<!-- matt-skills:managed:start -->` / `<!-- matt-skills:managed:end -->` 区块时只替换该区块；否则先备份为 `AGENTS.md.bak`，再用模板整体替换。
- `--dry-run`：在临时副本中模拟同步，只比较目标差异，不写盘，也不访问上游。存在差异时退出码为 1。
- `--json`：仅与 `--dry-run` 组合使用，输出包含 `target`、`result`、`onlyProgramming`、`refreshAgents` 的 JSON。
- `--dest <path>`：目标目录，默认为当前目录。

默认同步不会删除项目自有文件或技能；旧版 `.pi/skills`、`.opencode/skills`、`.claude/skills` 中与 canonical source 完全一致的共享技能副本会被清理，经过修改的副本会保留。`.pi/settings.json` 中指向 `.opencode/skills` 的旧 `skills` 条目会被移除；JSON 无效或结构不符时保留原文件并输出警告。

### `list [--all] [--json]`

列出技能名称与 `SKILL.md` frontmatter 中的描述。默认只列出默认 workflow 技能；`--all` 列出全部可分发技能。`--json` 输出 `{ name, description }` 对象数组。仓库内部技能不在任一列表中。

### `install [options]`

交互式选择工具和技能并复制到目标技能目录。

- `--tools <a,b>`：直接从 `codex`、`pi`、`opencode`、`claude` 中选择，跳过工具选择提示。
- `--all`：安装全部可分发技能，跳过技能选择提示；未指定时交互式选择默认 workflow 技能。
- `--force`：覆盖已存在的技能目录；默认跳过已存在的技能。
- `--global`：安装到用户全局技能目录；默认为项目级。
- `--project`：安装到项目技能目录（默认）。
- `--dest <path>`：把所选技能安装到一个自定义目录，并覆盖 `--tools`。

项目级技能目录均为 `.agents/skills/`。用户全局目录分别为 `~/.codex/skills`、`~/.pi/agent/skills`、`~/.config/opencode/skills` 和 `~/.claude/skills`。

### `check [--all] [--json] [--upstream <url>] [--ref <ref>]`

只读比较本地非独有技能与上游仓库。默认范围是 `config/engineering.json` 对应的 engineering 技能加上 `config/required.json` 中的必需技能；`--all` 扩大到上游全部技能（含 productivity），均排除独有技能。存在差异时退出码为 1。

- `--json`：输出 `head`、`counts`、`result` 与 `onlyProgramming`。
- `--upstream <url>`：上游仓库 URL，默认为 `https://github.com/mattpocock/skills.git`。
- `--ref <ref>`：上游 ref，默认为 `HEAD`。

已移除的 `matt-skills update` 会在 stderr 提示已合并到 `sync`，并以退出码 2 结束。全局支持 `--help` / `-h` 与 `--version` / `-v`。

## 模板与 Skills

共享 Skills 的 canonical source 是 `.agents/skills/`。模板快照不放共享技能镜像；harness 技能目录只保留占位文件，CLI 在 `init`、`sync` 或 `install` 时按选择复制。

默认 workflow 由 `config/default.json` 定义，包含 10 个技能：`codebase-design`、`diagnosing-bugs`、`domain-modeling`、`grill-with-docs`、`grilling`、`initialize-project`、`setup-matt-pocock-skills`、`tdd`、`to-spec`、`to-tickets`。

本仓库共维护 8 个独有 Skills，分为以下两类。默认独有 skills 是 `initialize-project`。

### 可分发的 6 个

`tdd-implement`、`diagnose-fix`、`grill-to-spec`、`scaffold-functional-test`、`show-me`、`initialize-project`。

### 仓库内部的 2 个

`ci-guard` 和 `commit-check` 仅用于维护本仓库，不会通过 `init`、`install` 或 `sync` 分发到用户项目。

## 归属与分发边界

- **受管技能**：被选中的可分发技能由本仓库的 canonical source 管理；`init` 与 `sync` 会重新写入所选技能，项目内的同目录修改不会转为项目自有技能。
- **项目自有内容**：其他技能、自定义文件以及无法识别的项目配置不会被删除或覆盖。仓库内部技能即使出现在目标项目中也会保留。
- **归属冲突**：上游仓库出现与独有技能同名的技能时，`check` 与上游同步都会报告归属冲突并停止写入，需要维护者明确解决。

## Codex CLI 支持

Codex 的项目级 skills 位于 `.agents/skills/`；全局 skills 位于 `~/.codex/skills`。`init`、普通 `sync` 和项目级 `install` 共用 `.agents/skills/`，避免同一共享技能在多个项目目录产生镜像。

~~~sh
npm run codex:smoke
CODEX_E2E=1 npm run codex:smoke
~~~

未设置 `CODEX_E2E=1` 时 smoke 脚本只输出 `SKIP`；启用后会检查本地 Codex CLI，并在新建项目和已有自定义 `AGENTS.md` 的项目中验证项目规则、项目内技能发现，以及默认 `grill-with-docs → grilling/domain-modeling` 与 `tdd → codebase-design` 调用链。其他 harness 的真实执行需另行验证。

本项目不包含 Codex Cloud、Codex 专用 commands、plugins 或 MCP 配置。

## 开发与发布

模板快照是生成产物，不要手工编辑。`npm run build:template` 从 `AGENTS.md`、`CONTEXT.md`、`doc/agents/` 和 `config/template-src/` 重建 `template/`；CI 会检查生成结果是否有漂移。

~~~sh
npm test
npm run build:template
~~~

上游 Skills 来自 [mattpocock/skills](https://github.com/mattpocock/skills)，由 `tool/sync-upstream.js` 比较和应用；GitHub Actions 每周运行上游同步，也支持手动触发。上游与 proprietary 技能同名时，检查和写入前都会停止并报告归属冲突。

推送 `v*` 标签会触发 CI 验证与 npm 发布，需要配置 `NPM_TOKEN`；带后缀的标签使用 `test` dist-tag，其余使用 `latest`。

许可证：MIT。
