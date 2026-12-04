import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The gate's mapping and history rules live in tools, so these tests exercise
// the tools rather than the skill's prose.
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const skill = readFileSync(path.join(dir, '.agents/skills/commit-check/SKILL.md'), 'utf8');

const run = (file, args) => {
  try {
    return { status: 0, stdout: execFileSync(process.execPath, [path.join(dir, file), ...args], { cwd: dir, encoding: 'utf8' }) };
  } catch (error) {
    return { status: error.status, stdout: `${error.stdout || ''}${error.stderr || ''}` };
  }
};

test('commit-check is an explicit staged commit gate', () => {
  assert.match(skill, /^name: commit-check$/m);
  assert.match(skill, /^disable-model-invocation: true$/m);
  assert.match(skill, /never stages, unstages, commits/);
  assert.match(skill, /ready to commit/);
});

test('commit-check delegates the path map to tool/affected-tests.js', () => {
  assert.match(skill, /node tool\/affected-tests\.js --staged/);
  const mapped = run('tool/affected-tests.js', ['--paths', '.agents/skills/commit-check/SKILL.md']);
  assert.equal(mapped.status, 0);
  const lines = mapped.stdout.trim().split('\n');
  assert.ok(lines.includes('test/commit-check.test.js'), mapped.stdout);
  assert.ok(lines.includes('test/agent-text-contract.test.js'), mapped.stdout);
});

test('unmapped paths fall back to the full suite instead of guessing', () => {
  const unmapped = run('tool/affected-tests.js', ['--paths', 'LICENSE']);
  assert.equal(unmapped.status, 0);
  assert.match(unmapped.stdout, /fallback: npm test/);
});

test('commit-check delegates history verification to tool/git-guard.js', () => {
  assert.match(skill, /node tool\/git-guard\.js check/);
  // Runs in its own repository: the guard writes state into .git, which must
  // never be the state of the repository under test.
  const sandbox = mkdtempSync(path.join(os.tmpdir(), 'git-guard-'));
  mkdirSync(path.join(sandbox, 'tool'), { recursive: true });
  cpSync(path.join(dir, 'tool/git-guard.js'), path.join(sandbox, 'tool/git-guard.js'));
  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
  const git = (args) => execFileSync('git', args, { cwd: sandbox, env, encoding: 'utf8' }).trim();
  const guard = (args) => spawnSync(process.execPath, [path.join(sandbox, 'tool/git-guard.js'), ...args], { cwd: sandbox, encoding: 'utf8' });
  git(['init', '-q']);
  git(['commit', '-q', '--allow-empty', '-m', 'one']);
  const first = git(['rev-parse', 'HEAD']);
  git(['commit', '-q', '--allow-empty', '-m', 'two']);

  assert.equal(guard(['record']).status, 0);
  assert.equal(guard(['check']).status, 0);
  git(['reset', '-q', '--hard', first]);
  const moved = guard(['check']);
  assert.equal(moved.status, 1);
  assert.match(moved.stderr, /history moved/);
  assert.equal(guard(['clear']).status, 0);
  assert.equal(existsSync(path.join(sandbox, '.git', 'matt-skills-base-head')), false);
});

test('sensitive scan is a script, not hand-written grep', () => {
  assert.match(skill, /scripts\/scan-sensitive\.sh --staged-only/);
  assert.ok(existsSync(path.join(dir, '.agents/skills/commit-check/scripts/scan-sensitive.sh')));
});

test('commit-check remains workspace-only', () => {
  assert.equal(existsSync(path.join(dir, 'template/.agents/skills/commit-check')), false);
  assert.equal(existsSync(path.join(dir, '.agents/skills/commit-check/SKILL.md')), true);
});
