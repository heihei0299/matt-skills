import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The workflow file is the source of truth for release shape; the skill only
// points at it and at tool/release-check.js, so the tests check those two.
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const skill = readFileSync(path.join(dir, '.agents/skills/ci-guard/SKILL.md'), 'utf8');
const workflow = readFileSync(path.join(dir, '.github/workflows/ci.yml'), 'utf8');

const runRelease = (args) => {
  try {
    return { status: 0, output: execFileSync(process.execPath, [path.join(dir, 'tool/release-check.js'), ...args], { cwd: dir, encoding: 'utf8' }) };
  } catch (error) {
    return { status: error.status, output: `${error.stdout || ''}${error.stderr || ''}` };
  }
};

test('ci-guard is explicit-only and repository-scoped', () => {
  assert.match(skill, /^disable-model-invocation: true$/m);
  assert.match(skill, /@heihei0299\/matt-skills/);
  assert.match(skill, /repo mismatch/);
});

test('ci-guard points at the workflow instead of restating its jobs', () => {
  assert.match(skill, /\.github\/workflows\/ci\.yml` is the source of truth/);
  assert.match(workflow, /needs: \[verify\]/);
  assert.match(workflow, /rollback_tag:/);
  assert.match(workflow, /post_check/);
  assert.match(workflow, /startsWith\(github\.ref, 'refs\/tags\/v'\)/);
});

test('release preconditions are executable and fail closed', () => {
  assert.match(skill, /node tool\/release-check\.js --pre --tag/);
  assert.match(skill, /node tool\/release-check\.js --post/);
  const usage = runRelease([]);
  assert.equal(usage.status, 1);
  assert.match(usage.output, /usage: node tool\/release-check\.js/);
  const missingTag = runRelease(['--pre']);
  assert.equal(missingTag.status, 1);
  assert.match(missingTag.output, /pass --tag vX\.Y\.Z/);
  const existingTag = runRelease(['--pre', '--tag', 'v3.1.5']);
  assert.equal(existingTag.status, 1);
  assert.match(existingTag.output, /already exists/);
});

test('ci-guard does not invent workflow inputs, jobs or tools', () => {
  assert.doesNotMatch(skill, /dry_run/);
  assert.doesNotMatch(skill, /rollback_version/);
  assert.doesNotMatch(skill, /gh release delete/);
  assert.doesNotMatch(skill, /\bbuild job\b/);
  assert.doesNotMatch(skill, /cargo test|clippy|rustfmt/);
});

test('ci-guard remains workspace-only', () => {
  assert.equal(existsSync(path.join(dir, 'template/.agents/skills/ci-guard')), false);
  assert.equal(existsSync(path.join(dir, '.agents/skills/ci-guard/SKILL.md')), true);
});
