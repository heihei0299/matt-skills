import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAP_DOCS, normalize } from './mirror-utils.js';

// Mechanizes the rules that agent-facing prose used to state:
// frontmatter shape, distribution config closure, template mirror equality and
// path pointers. Wording changes must not require edits here.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => readFileSync(path.join(ROOT, relative), 'utf8');
const SKILLS_DIR = path.join(ROOT, '.agents/skills');
const SKILL_NAMES = readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.endsWith('.bak'))
  .map((entry) => entry.name)
  .sort();
const FRONTMATTER_KEYS = new Set(['name', 'description', 'disable-model-invocation', 'argument-hint', 'metadata']);
const MAX_SKILL_BYTES = 16_384;
// target-repo layouts: these paths describe the project a skill runs in, not this repo
const FOREIGN_PREFIX = /^(\.opencode|\.pi|\.claude|\.scratch|\.out-of-scope|src|docs|\.github\/ISSUE_TEMPLATE)\//;
const REPO_PREFIX = /^(doc|test|tool|config|template|bin|\.agents|\.github)\//;

function frontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(match, 'missing frontmatter');
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (field) fields[field[1]] = field[2].trim().replace(/^"|"$/g, '');
  }
  return { fields, body: text.slice(match[0].length) };
}

function markdownFilesLike(dir, prefix = '') {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const relative = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) out.push(...markdownFilesLike(path.join(dir, entry.name), relative));
    else out.push(relative);
  }
  return out.sort();
}

function markdownFiles(dir, prefix = '') {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...markdownFiles(path.join(dir, entry.name), relative));
    else if (entry.name.endsWith('.md')) out.push(path.join(dir, entry.name));
  }
  return out;
}

test('every skill has a valid manifest and a bounded body', () => {
  const failures = [];
  for (const name of SKILL_NAMES) {
    const file = path.join(SKILLS_DIR, name, 'SKILL.md');
    if (!existsSync(file)) { failures.push(`${name}: missing SKILL.md`); continue; }
    const text = readFileSync(file, 'utf8');
    const { fields, body } = frontmatter(text);
    if (fields.name !== name) failures.push(`${name}: frontmatter name is ${fields.name}`);
    if (!fields.description) failures.push(`${name}: missing description`);
    if ((fields.description || '').length > 600) failures.push(`${name}: description too long`);
    if (fields['disable-model-invocation'] && !/^(true|false)$/.test(fields['disable-model-invocation'])) {
      failures.push(`${name}: disable-model-invocation must be a boolean`);
    }
    for (const key of Object.keys(fields)) {
      if (!FRONTMATTER_KEYS.has(key)) failures.push(`${name}: unknown frontmatter key ${key}`);
    }
    if (Buffer.byteLength(body) > MAX_SKILL_BYTES) {
      failures.push(`${name}: body ${Buffer.byteLength(body)}B exceeds ${MAX_SKILL_BYTES}B`);
    }
  }
  assert.deepEqual(failures, []);
});

test('distribution config names exist and the buckets partition cleanly', () => {
  const proprietary = JSON.parse(read('config/proprietary.json'));
  const known = new Set(SKILL_NAMES);
  const failures = [];
  for (const [bucket, names] of Object.entries(proprietary)) {
    if (!Array.isArray(names)) continue;
    for (const name of names) if (!known.has(name)) failures.push(`${bucket}: unknown skill ${name}`);
  }
  const distributable = new Set(proprietary.distributable);
  const repoLocal = new Set(proprietary.repoLocal);
  for (const name of proprietary.all) {
    if (!distributable.has(name) && !repoLocal.has(name)) failures.push(`all: ${name} has no bucket`);
  }
  for (const name of distributable) if (repoLocal.has(name)) failures.push(`${name} is both distributable and repo-local`);
  for (const name of [...distributable, ...repoLocal, ...proprietary.default]) {
    if (!known.has(name)) failures.push(`bucket: unknown skill ${name}`);
  }
  for (const name of proprietary.default) if (!distributable.has(name)) failures.push(`default: ${name} is not distributable`);
  for (const file of ['config/default.json', 'config/engineering.json', 'config/required.json']) {
    for (const name of JSON.parse(read(file))) if (!known.has(name)) failures.push(`${file}: unknown skill ${name}`);
  }
  assert.deepEqual(failures, []);
});

test('template mirrors every workspace document that the build projects', () => {
  const projections = [['AGENTS.md', (text) => text, ['template/AGENTS.md']]];
  if (existsSync(path.join(ROOT, 'CONTEXT.md'))) {
    projections.push(['CONTEXT.md', (text) => text, ['template/.opencode/CONTEXT.md', 'template/.pi/CONTEXT.md']]);
  }
  const docDirs = existsSync(path.join(ROOT, 'doc/agents')) ? readdirSync(path.join(ROOT, 'doc/agents')) : [];
  for (const file of docDirs) {
    if (!file.endsWith('.md')) continue;
    projections.push([
      `doc/agents/${file}`,
      (text) => normalize(text, MAP_DOCS),
      [`template/.opencode/docs/agents/${file}`, `template/.pi/docs/agents/${file}`],
    ]);
  }
  const failures = [];
  for (const [source, transform, targets] of projections) {
    const expected = transform(read(source));
    for (const target of targets) {
      if (!existsSync(path.join(ROOT, target))) failures.push(`${target}: missing mirror of ${source}`);
      else if (readFileSync(path.join(ROOT, target), 'utf8') !== expected) failures.push(`${target}: stale mirror of ${source}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('every repo path cited by agent-facing text exists', () => {
  const agentText = [
    ['AGENTS.md', 'CONTEXT.md'].filter((file) => existsSync(path.join(ROOT, file))),
    ...(existsSync(path.join(ROOT, 'doc'))
      ? markdownFiles(path.join(ROOT, 'doc'), 'doc').filter((file) => !file.includes('/audit/'))
      : []),
    ...markdownFiles(SKILLS_DIR, '.agents/skills'),
  ].flat();
  const cite = /`([^`\n]+)`/g;
  const missing = [];
  for (const source of agentText) {
    const file = path.isAbsolute(source) ? path.relative(ROOT, source) : source;
    const skillDir = file.startsWith('.agents/skills/') ? path.join(ROOT, file.split('/').slice(0, 3).join('/')) : null;
    const shipsReferences = skillDir ? existsSync(path.join(skillDir, 'references')) : false;
    for (const match of readFileSync(path.join(ROOT, file), 'utf8').matchAll(cite)) {
      const raw = match[1].trim();
      if (!raw || /[\s*<>{}]/.test(raw)) continue;
      if (/^[a-z]+:\/\//i.test(raw) || raw.startsWith('#') || raw.endsWith('/')) continue;
      if (shipsReferences && /^references\//.test(raw)) {
        if (!existsSync(path.resolve(path.dirname(path.join(ROOT, file)), raw))) missing.push(`${file}: ${raw}`);
        continue;
      }
      if (FOREIGN_PREFIX.test(raw) || !REPO_PREFIX.test(raw)) continue;
      if (!existsSync(path.join(ROOT, raw))) missing.push(`${file}: ${raw}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('every file the template ships is tracked by git', () => {
  // .gitignore once excluded template docs, so a projection could exist on disk
  // yet never be committed. Unstaged deletions are fine; unshipped files are not.
  const shipped = markdownFilesLike(path.join(ROOT, 'template'), 'template');
  const tracked = new Set(execFileSync('git', ['ls-files', '--', 'template'], { cwd: ROOT, encoding: 'utf8' })
    .trim().split('\n').filter(Boolean));
  const unshipped = shipped.filter((file) => !tracked.has(file));
  assert.deepEqual(unshipped, [], `not in the git index: ${unshipped.join(', ')}`);
});

test('agent-facing root text stays inside its approved budget', () => {
  const budgets = {
    'AGENTS.md': 800,
    'CONTEXT.md': 2700,
    'doc/agents': 3600,
  };
  const failures = [];
  for (const [target, budget] of Object.entries(budgets)) {
    const full = path.join(ROOT, target);
    if (!existsSync(full)) continue;
    const bytes = statSync(full).isDirectory()
      ? markdownFiles(full).reduce((sum, file) => sum + statSync(file).size, 0)
      : statSync(full).size;
    if (bytes > budget) failures.push(`${target}: ${bytes}B exceeds ${budget}B`);
  }
  assert.deepEqual(failures, []);
});
