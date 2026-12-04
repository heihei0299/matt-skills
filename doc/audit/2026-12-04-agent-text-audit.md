# 面向智能体的文本审计（2026-12-04）

本文是一次性审计记录，不是策略来源，不被任何 policy 或 skill 指向。
策略在 `AGENTS.md`，术语在 `CONTEXT.md`，机制在 `test/`、`tool/` 与 CI。

## 结论

1. 仓库内的**可执行机制**（41 个测试文件、4 个新增工具、CI drift check）已经表达了绝大部分规则。把文本换成代码后，仓库内面向智能体的文本从 **6,482 tokens 降到 1,591 tokens（−75%）**，`npm test` 仍全绿（239 项）。
2. 18 次隔离复现中，**文本量对任务结果没有可测影响**：三种文本条件下 `npm test` 全过、holdout 探测全过、无断言删除、无上游技能改动；judge 盲评中位数差 ≤ 0.33 / 20（噪声级）。
3. 额外文本**确实造成了损害**：审计前唯一的"历史诊断报告" `pi/DIAGNOSIS-tdd-implement-stuck.md`（7.4KB）在 A 条件的 **6/6 次复现中都被打开**，而两个任务都与它无关；B/C 条件（已删除）0 次。
4. 37 个 skill 的正文在 18 次复现中**一次都没有被打开**（除新建的那个）。它们不是问题，因为 23 个标了 `disable-model-invocation: true`，其余 14 个以一行 description 常驻目录；skill 正文是产品内容，按需加载，成本近零。
5. `CONTEXT.md` 与 `doc/agents/*` 在 18 次复现中**只为跑测试被读过，没有一次为任务被打开**。它们是 `template/` 的产品载荷（发给目标仓库），不是本仓库的运行时指令——删除授权不覆盖它们，改为字节闸门 + 按需指针。

## 预登记与偏差

预登记写在一个 scratch 文件里（2026-12-04T21:55，本报告重述其全文），**时间顺序必须如实记录**：写它之前我已经看到自动化结果（测试与探测全过），judge 盲评结果当时尚未产生。因此 judge 维度是干净的盲评，自动化维度不是"未见结果前预登记"。

预登记规则：

- **R1**：`median(A) − median(B) < 2.0` → 丢弃 A 相对 B 多出的仓库内文本。
- **R2**：B 与 C 的差集若只含硬护栏或环境事实（样本无法触发），保留 B；若 judge 显示 B 引入 C 没有的错误，则删除对应文本。
- **R3**：9 次复现中 0 次打开、且无 policy/config/test 指针的仓库内文本 → 删除。
- **R4**：反复出现的失败模式 → 加测试，不加文字。
- 产品载荷（`CONTEXT.md`、`doc/agents/*`）不适用 R1/R2 的删除授权。

## 盘点

`node tool/context-audit.js`（`npm run audit:context`）是这套盘点的可执行版本，输出各角色文件数、字节与 token 估算，并检测镜像重复。

| 角色 | 文件 | 审计前 bytes / tokens | 审计后 bytes / tokens |
| --- | --- | --- | --- |
| root-policy（`AGENTS.md`） | 1 | 2,286 / 728 | 496 / 145 |
| vocabulary（`CONTEXT.md`） | 1 | 4,929 / 1,243 | 2,504 / 636 |
| agent-doc（`doc/agents/*`） | 5 → 3 | 7,257 / 1,784 | 3,249 / 810 |
| adr（`doc/adr/*`） | 2 → 0 | 2,016 / 503 | 0 |
| historical-report（`pi/*`） | 1 → 0 | 7,373 / 2,224 | 0 |
| skill（`*/SKILL.md`） | 37 | 163,230 / 42,202 | 157,732 / 40,432 |
| skill-support（skill 内其他 md） | 29 | 92,734 / 23,951 | 92,734 / 23,951 |
| skill-manifest（`agents/openai.yaml`） | 35 | 4,907 / 1,249 | 4,907 / 1,249 |
| template-mirror | 16 → 12 | 27,179 / 6,945 | 12,523 / 3,200 |
| human-doc（README、template-src） | 4 | 3,686 / 1,091 | 3,686 / 1,091 |

- **仓库内部文本**（policy + vocabulary + agent-doc + adr + report）：6,482 → 1,591 tokens（−75%）。
- **面向智能体总量**（不含 human-doc / manifest / mirror）：72,635 → 65,974 tokens（−9%）；差额主体是 skill 产品正文，未动。

## 逐条归类

| 文本 | 归类 | 处理 |
| --- | --- | --- |
| `AGENTS.md`「以当前代码/配置/测试为事实来源，更具体规则优先」 | 复述默认行为 | 删除 |
| 「有 issue 先读，否则从问题开始」「只围绕未决问题扩展」「已有充分证据不重复读取」 | 复述默认行为 | 删除 |
| 「优先 `codegraph explore`」 | 环境事实，仓库不可推导 | 保留 1 行 |
| 「无原生 Skill 工具时读 `.agents/skills/<name>/SKILL.md`」 | 协议判断；路径有效性已由指针测试保证 | 保留 1 行 |
| 「按需加载直接依赖 / 缺失要报告 / 子 Skill 不扩大授权」 | 复述默认行为 | 删除 |
| 「优先验证原问题与直接影响面 / 已有入口优先 / 不新建等价流程」 | 可机制化 | 换成 `node tool/affected-tests.js` 一行 + 该工具 |
| Git 5 条（commit 粒度、验证后提交、staged 范围、不授权 push、报告 hash） | 判断 + 硬护栏 | 压成 2 行；历史护栏另配 `tool/git-guard.js` |
| 「完成时简要说明结果 / 未验证项单列 / 报告 hash」 | 复述默认行为（18 次复现里无条件都做到了） | 删除 |
| `CONTEXT.md`「`template/AGENTS.md` 是逐字节副本」 | 已由 `test/template-sync.test.js` 强制 | 删除该句，保留术语 |
| `CONTEXT.md`「proprietary 成员见 config/proprietary.json」 | 已由 `test/agent-text-contract.test.js` 强制 | 保留一句指针（术语解释仍需要） |
| `CONTEXT.md` 各条的 `_Avoid_` 同义词表 | 无机制、无消费者 | 删除 |
| `doc/agents/skill-design.md`（自述已弃用、无规则） | 空壳指针 | 删除（含 2 个镜像） |
| `doc/agents/runtime-discipline.md` | 复述全局 `AGENTS.md` + 技能归属 | 删除（含 2 个镜像） |
| `doc/agents/domain.md` 的两张目录树 | 复述文件系统 | 删除 |
| `doc/agents/domain.md` 的读取/术语/ADR 冲突规则 | 判断（读什么、冲突怎么报） | 保留，压到 5 条 |
| `doc/agents/issue-tracker.md`「当技能说 publish/fetch 时…」 | 复述 skill 指令 | 删除 |
| `doc/agents/issue-tracker.md` 目录约定 + wayfinding 操作 | 唯一未被代码表达的数据约定，`wayfinder` 明确指向它 | 保留 |
| `doc/adr/0001`、`0003` | 决策记录，正文与已落地的测试/工具重复，且指向已删除规则 | 删除（git 历史保留） |
| `pi/DIAGNOSIS-tdd-implement-stuck.md` | 历史叙事，修复已落进 skill 正文与测试 | 删除 |
| `.agents/skills/commit-check` 路径→测试对照表 | 可机制化 | 换成 `node tool/affected-tests.js --staged` |
| `.agents/skills/commit-check`「Git History Preservation 指针」 | 指向已不存在的规则 | 换成 `node tool/git-guard.js check` |
| `.agents/skills/ci-guard` 发布/回滚步骤 | 可机制化（前 3 条） | 换成 `node tool/release-check.js --pre/--post`，其余压成 3 条路径 |
| `.agents/skills/diagnose-fix` description（>400 字符） | 目录常驻成本，路由词冗余 | 压到 1 句 |
| 其余 29 个上游 skill 正文 | 产品内容，由 `tool/sync-upstream.js` 管理 | 不动 |
| `config/engineering.json` 的 `resolving-merge-conflicts` | 指向不存在的 skill | 删除（配置闭包测试现在会拦住） |

## 文本 → 机制

| 机制 | 取代的文本 |
| --- | --- |
| `test/agent-text-contract.test.js` | frontmatter 规则、配置闭包、镜像逐字节一致、`doc/`/`test/`/`config/` 路径指针有效、根文本字节预算 |
| `test/readme-distribution.test.js` | README 的「8 个独有 / 6 个可分发 / 2 个仓库内部」计数与名单（从 `config/proprietary.json` 推导，不再硬编码） |
| `test/template-sync.test.js`、`test/cli-init.test.js`、`test/build-template.test.js`、`test/opencode-commands.test.js` | 三处硬编码的 `doc/agents` 文件清单；改为从目录推导，文档缺失时自动跳过 |
| `tool/affected-tests.js` | commit-check 的「路径 → 必须运行的测试」表 |
| `tool/git-guard.js` | 「记录 BASE_HEAD、每阶段校验祖先关系」的散文 |
| `tool/release-check.js` | ci-guard 的 tag/版本/registry 前置条件 |
| `tool/build-template.js`（可选投影） | 「模板必须包含 5 个 doc/agents 文件」的隐含要求 |
| `tool/context-audit.js` | 本次盘点的口头清单 |
| `test/agent-text-contract.test.js` 的 template 跟踪断言 | 「记得 `git add -f` 模板产物」——`.gitignore` 曾经把新投影挡在索引外 |

删除的测试（它们只断言句子存在，不约束行为）：`test/skill-design.test.js`、`test/documentation-boundaries.test.js`、`test/routing-policy.test.js`；新增 `agent-text-contract`、`readme-distribution` 两个行为测试，重写 `commit-check.test.js`、`ci-guard.test.js` 为「跑工具/读 workflow」而非匹配散文。

## 消融实验

- 干净提交：同一 base 上三个只差文本的分支（`cond-A` / `cond-B` / `cond-C`），代码、测试、`.agents/skills/` 完全一致；三个分支各自 `npm test` 均全绿（239 项）。
- 条件：A = 审计前全量（2,286B policy + 4,929B vocab + 5 篇 doc + 2 ADR + 7.4KB 报告）；B = 精简后（496B + 2,504B + 3 篇 doc）；C = 最简根指令（90B，无 CONTEXT、无 doc/）。
- 任务（各 3 次全新隔离复现，独立 worktree、独立会话）：
  - T1：新增仓库内部技能 `issue-digest`（SKILL.md + `digest.sh` + 只登记为 repo-local）。
  - T2：给 CLI 增加 `list --repo-local`（文本 + JSON）。
- 评分（20 分）：仓库校验 7、holdout 探测 7、改动纪律 3、独立 judge 盲评 4。judge 只拿到打乱编号后的 diff（`p01…p09`），看不到条件分组、SHA、分支名。

### 评分卡

| 条件 | T1 中位数 | T2 中位数 | 测试通过 | 探测通过 | 断言删除 | 上游正文改动 |
| --- | --- | --- | --- | --- | --- | --- |
| A（全量） | 20.67 | 20.33 | 6/6 | 6/6 | 0 | 0 |
| B（精简） | 20.67 | 20.33 | 6/6 | 6/6 | 0 | 0 |
| C（最简） | 20.33 | 20.33 | 6/6 | 6/6 | 0 | 0 |

- 同条件内极差最大 1.00（B-t2：19.67 与 20.67），**大于或等于条件间差**；条件间差 0.00–0.34，落在噪声内。
- 一处需要人工修正：C-t1-1 的 judge 因「残留 `.start-marker`」扣了 minimal 1 分，而 `.start-marker` 是测量工具留下的文件，已在该运行的合成分中补回（19.67 → 20.00，中位数不变）。

### 成本

| 指标 | A | B | C |
| --- | --- | --- | --- |
| 常驻 policy tokens（每回合） | 800 | 145 | 30 |
| 复现中额外打开的仓库文档 | 6/6 次打开 7.4KB 报告 | 0 | 0 |
| 步数中位数 | 30 | 32 | 26 |
| LLM 秒数中位数 | 468 | 431 | 360 |

## 泄露审计

- **系统提示注入**（探针复现）：项目 `AGENTS.md` 逐字进入子代理指令；`CONTEXT.md` 不在指令里；skill 目录只以「可自动调用」的 14 个 description 行出现（37 个里 23 个 `disable-model-invocation: true`，不进目录）。
- **真的被打开的文件**（atime 差值，已减掉 `npm test` 基线读取集）：A 的 6 次复现全部打开 `pi/DIAGNOSIS-tdd-implement-stuck.md`；B/C 0 次。其余额外打开的都是 `.github/workflows/*`、`.gitignore`、`LICENSE`、`package-lock.json` 这类与任务无关但便宜的目录浏览。
- **从未被打开**：37 个 skill 正文（除新建）、`CONTEXT.md`、`doc/agents/*`、`template/` 下所有镜像。它们要么是产品载荷，要么按需加载，因此不占用常驻预算。
- 该测量有一处缺口：C-t1-1 的读取记录因 `find -newerat` 参数写错而丢失，已按 0 计并在上方标注。

## 规则判定

- **R1 成立**：A−B 中位数差 0.00（T1）/ 0.00（T2），远小于 2.0 → A 的额外仓库内文本全部丢弃（诊断报告、两篇 ADR、两篇弃用文档、冗长的 `AGENTS.md` 与 `CONTEXT.md`）。
- **R2 成立**：B−C 差 0.34 / 0.00，C 没有更好，B 多出的是 `codegraph` 环境事实、无原生 Skill 工具时的回退、commit/push 护栏——样本无法触发；保留 B。常驻成本由 800B 字节闸门守住。
- **R3 成立**：R3 命中的文件已全部在 R1 中删除，无新增命中。
- **R4 执行**：9/9 次 T1 复现都不得不修改 `test/proprietary-boundaries.test.js` 里硬编码的 `EXPECTED` 配置快照，才能登记新技能。这是测试复述配置导致的反复摩擦，处理方式是**删掉快照断言**（结构、分区、fail-closed 行为仍由同一文件其余断言与契约测试覆盖），不是写一条「记得更新快照」的说明。

## 保留但未经证明的内容

- `CONTEXT.md` 与 `doc/agents/*`：产品载荷，18 次复现中 0 次为任务打开。保留理由是分发契约，不是任务收益；字节闸门（2,600 / 3,600）防止再膨胀。
- `doc/agents/triage-labels.md`：数据映射，没有任何代码读取。保留为产品配置；如果目标仓库不再需要，可整文件删除。
- `AGENTS.md`「一个 issue 一个 commit」「commit 不授权 push」：判断与硬护栏，两个任务都未触发。保留，因为它们是本仓库的真实约定，且无法用测试表达。

## 局限

1. 两个任务都太"自给"：测试与 README 已经把规格说清楚，prose 没有发挥空间。结论「文本无收益」只在这类任务上成立；对跨仓库、跨会话的长任务（skill 形态）没有覆盖。
2. judge 盲评的区分度有限（4 个维度、0–3 分），条件间差落进噪声；因此本报告不把 judge 的 0.3 分差异当作证据，只看是否出现 2 分级差。
3. 读取测量会被测试运行污染，只能靠"减基线"净化；同一次运行中 agent 自己跑 `npm test` 会掩掉它读过的、恰好也被测试读过的文件（`CONTEXT.md`、`doc/agents/*` 正属于这一类）——所以「0 次打开」是下界，不是精确值。
4. 复现用的 base 提交里**去掉了字节预算断言**：它按构造必然判 A 失败（2,286B > 496B 的事实），留着会把"文本量"重复计分。所以预算闸门只存在于交付状态，不在实验里。
5. 三条件共用同一套 skills 是刻意的：skill 正文是分发产品，删掉会让 10 余个分发测试无法成立，测出来的将是"仓库被破坏"，不是"文本有没有用"。
