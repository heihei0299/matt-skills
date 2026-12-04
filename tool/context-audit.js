#!/usr/bin/env node
import { readdir, readFile, stat } from 'node:fs/promises';

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SKIP_DIRS = new Set(['.git', 'node_modules', '.matt-skills-template-']);

// Agent-facing = the harness loads it into a context window, or a pointer in
// AGENTS.md / a SKILL.md directs an agent to read it. Human-only prose is listed
// separately so it is never counted as context cost.
const ROLES = [
  { role: 'root-policy', match: (p) => p === 'AGENTS.md', load: 'every turn' },
  { role: 'vocabulary', match: (p) => p === 'CONTEXT.md', load: 'on pointer' },
  { role: 'adr', match: (p) => /^doc\/adr\/.*\.md$/.test(p), load: 'on pointer' },
  { role: 'agent-doc', match: (p) => /^doc\/.*\.md$/.test(p) && !p.startsWith('doc/audit/'), load: 'on pointer' },
  { role: 'audit-report', match: (p) => /^doc\/audit\//.test(p), load: 'human report' },
  { role: 'historical-report', match: (p) => /^pi\/.*\.md$/.test(p), load: 'never' },
  { role: 'template-mirror', match: (p) => /^template\/.*\.md$/.test(p), load: 'mirror' },
  { role: 'skill', match: (p) => /^\.agents\/skills\/[^/]+\/SKILL\.md$/.test(p), load: 'catalog description' },
  { role: 'skill-support', match: (p) => /^\.agents\/skills\/.*\.md$/.test(p), load: 'on pointer' },
  { role: 'skill-manifest', match: (p) => /^\.agents\/skills\/.*\/agents\/openai\.yaml$/.test(p), load: 'never' },
  { role: 'human-doc', match: (p) => /^README\.md$/.test(p) || /^config\/template-src\/.*\.md$/.test(p), load: 'human' },
];

function tokensOf(text) {
  const cjk = (text.match(/[\u3400-\u9fff\uff00-\uffef\u3000-\u303f]/g) || []).length;
  const rest = text.length - cjk;
  return Math.round(cjk + rest / 4);
}

async function walk(dir, prefix = '') {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...await walk(path.join(dir, entry.name), relative));
    else out.push(relative);
  }
  return out;
}

function roleOf(file) {
  return ROLES.find(({ match }) => match(file)) ?? { role: 'other', load: 'unknown' };
}

async function main() {
  const files = (await walk(ROOT)).sort();
  const entries = [];
  const byContent = new Map();
  for (const file of files) {
    const info = await stat(path.join(ROOT, file));
    const isYaml = file.endsWith('.yaml');
    if (!file.endsWith('.md') && !isYaml) continue;
    const text = await readFile(path.join(ROOT, file), 'utf8');
    const { role, load } = roleOf(file);
    entries.push({ file, role, load, bytes: info.size, tokens: tokensOf(text), lines: text.split('\n').length });
    if (role === 'template-mirror') {
      const key = `${info.size}:${text}`;
      byContent.set(key, [...(byContent.get(key) || []), file]);
    }
  }
  const mirrors = [...byContent.values()].filter((group) => group.length > 1);

  const totals = {};
  for (const entry of entries) {
    totals[entry.role] ??= { files: 0, bytes: 0, tokens: 0 };
    totals[entry.role].files += 1;
    totals[entry.role].bytes += entry.bytes;
    totals[entry.role].tokens += entry.tokens;
  }

  const report = { generatedBy: 'tool/context-audit.js', totals, mirrors, entries };
  if (process.argv.includes('--json')) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    return;
  }
  const pad = (value, width) => String(value).padEnd(width);
  process.stdout.write(`${pad('role', 18)}${pad('files', 7)}${pad('bytes', 9)}${pad('tokens', 8)}\n`);
  for (const [role, value] of Object.entries(totals)) {
    process.stdout.write(`${pad(role, 18)}${pad(value.files, 7)}${pad(value.bytes, 9)}${pad(value.tokens, 8)}\n`);
  }
  const agentFacing = entries.filter((e) => !['human-doc', 'skill-manifest', 'template-mirror', 'audit-report'].includes(e.role));
  process.stdout.write(`\nagent-facing total: ${agentFacing.reduce((sum, e) => sum + e.tokens, 0)} tokens in ${agentFacing.length} files\n`);
  if (mirrors.length) {
    process.stdout.write(`\nduplicate mirrors:\n`);
    for (const group of mirrors) process.stdout.write(`  ${group.join(' == ')}\n`);
  }
}

process.stdout.on('error', (error) => { if (error.code === 'EPIPE') process.exit(0); });
main().catch((error) => { console.error(error); process.exit(1); });
