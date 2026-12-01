import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PROJECT_SKILLS_DIR } from '../project/skills.js';
import { syncProject } from '../project/sync.js';
import { compareDryRunTrees, copyDryRunInputs, formatTargetComparison } from '../project/template.js';

export function parseSyncArgs(args) {
  let dest;
  let all = false;
  let dryRun = false;
  let json = false;
  let refreshAgents = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--dest') {
      if (i + 1 >= args.length || args[i + 1].startsWith('-')) throw new Error(`unknown option '--dest' requires a value`);
      dest = args[++i];
    } else if (arg.startsWith('--dest=')) dest = arg.slice('--dest='.length);
    else if (arg === '--all') all = true;
    else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--json') json = true;
    else if (arg === '--refresh-agents') refreshAgents = true;
    else if (arg === '--help' || arg === '-h') {}
    else if (arg === '--apply') {}
    else if (arg.startsWith('-')) throw new Error(`unknown option '${arg}' for command 'sync'`);
    else throw new Error(`unknown argument '${arg}' for command 'sync'`);
  }
  return { dest, all, dryRun, json, refreshAgents };
}

function writeTemplateResult(template, output) {
  if (template.initialized) {
    output('未检测到现有项目（AGENTS.md 不存在），将执行全新初始化\n');
    output(`模板：已复制（AGENTS.md、skills：${PROJECT_SKILLS_DIR}）\n`);
    return;
  }
  output('同步：检测到现有项目，将增量更新\n');
  if (template.agentsRefreshed && template.agentsRefreshMode === 'managed') {
    output(`模板：已同步（AGENTS.md 受管区块已刷新、skills：${PROJECT_SKILLS_DIR}，项目自定义内容已保留）\n`);
  } else if (template.agentsRefreshed) {
    output(`模板：已同步（AGENTS.md 已刷新，旧文件备份为 AGENTS.md.bak、skills：${PROJECT_SKILLS_DIR}）\n`);
  } else if (template.agentsManaged) {
    output(`模板：已同步（AGENTS.md 受管区块已更新、skills：${PROJECT_SKILLS_DIR}，项目自定义内容已保留）\n`);
  } else {
    output(`模板：已同步（AGENTS.md 未受管、skills：${PROJECT_SKILLS_DIR}，已原样保留）\n`);
  }
}

async function dryRunSync({ target, all, json, refreshAgents }, output) {
  const stage = await mkdtemp(path.join(os.tmpdir(), 'matt-skills-sync-dry-run-'));
  try {
    await copyDryRunInputs(target, stage);
    await syncProject({ target: stage, all, refreshAgents });
    const result = await compareDryRunTrees(target, stage);
    const payload = { target, result, onlyProgramming: !all, refreshAgents };
    if (json) output(`${JSON.stringify(payload, null, 2)}\n`);
    else output(`${formatTargetComparison(payload)}\n`);
    const totalDiff = result.added.length + result.updated.length + result.removed.length;
    if (totalDiff > 0) process.exitCode = 1;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

export async function runSync(args) {
  const { dest, all, dryRun, json, refreshAgents } = parseSyncArgs(args);
  if (!dryRun && json) throw new Error('--json 仅支持 sync --dry-run');
  const target = dest ? path.resolve(process.cwd(), dest) : process.cwd();
  const output = (text) => process.stdout.write(text);
  if (dryRun) {
    await dryRunSync({ target, all, json, refreshAgents }, output);
    return;
  }

  const { onlyProgramming, skillNames, template, skills, settingsWarning } = await syncProject({ target, all, refreshAgents });
  writeTemplateResult(template, output);
  if (settingsWarning) process.stderr.write(`${settingsWarning}\n`);
  if (skills.cleanedLegacy.length) {
    output(`迁移清理：${skills.cleanedLegacy.join(', ')} 旧共享副本已移除\n`);
  }
  if (skills.preservedRepoLocal.length) {
    output(`迁移提示：${skills.preservedRepoLocal.join(', ')} 已不再分发，现有副本已保留\n`);
  }
  const modeLabel = onlyProgramming ? '默认 workflow' : '全部可分发';
  output(`技能：新增 ${skills.installed}、更新 ${skills.updated}（${modeLabel} ${skillNames.length}）\n`);
  output(`目标路径：${target}\n`);
}
