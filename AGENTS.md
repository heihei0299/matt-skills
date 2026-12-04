## 本仓库约定

- 代码理解优先用 `codegraph explore`（本机已安装）。
- 没有原生 Skill 工具时，直接读取 `.agents/skills/<name>/SKILL.md`。
- 验证入口：`node tool/affected-tests.js` 给出受影响测试，`npm test` 给出全量。
- 一个 issue / spec 一个交付 commit，不混入无关改动；commit 不授权 push。
- 历史只追加：禁止 `reset --hard`、`checkout .`、`clean -fd`、`push --force`、`rebase -i`、`stash --include-untracked`。
