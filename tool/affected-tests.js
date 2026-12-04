#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Path → test mapping as code. Prose tables rot; this runs.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const RULES = [
  { pattern: /^(AGENTS\.md|CONTEXT\.md|doc\/|pi\/|\.agents\/skills\/(?!ci-guard\/|commit-check\/|tdd-implement\/))/, tests: ['test/agent-text-contract.test.js', 'test/template-sync.test.js', 'test/build-template.test.js'] },
  { pattern: /^(config\/|template\/|tool\/build-template\.js|\.gitignore$)/, tests: ['test/build-template.test.js', 'test/template-sync.test.js', 'test/template-distribution-boundaries.test.js', 'test/cli-init.test.js'] },
  { pattern: /^\.agents\/skills\/ci-guard\//, tests: ['test/ci-guard.test.js', 'test/agent-text-contract.test.js'] },
  { pattern: /^\.agents\/skills\/commit-check\//, tests: ['test/commit-check.test.js', 'test/commit-check-scan.test.js', 'test/agent-text-contract.test.js'] },
  { pattern: /^\.agents\/skills\/tdd-implement\//, tests: ['test/tdd-implement-stages.test.js', 'test/tdd-implement-references.test.js', 'test/tdd-implement-dependencies.test.js', 'test/tdd-implement-no-review.test.js', 'test/tdd-implement-context-scope.test.js', 'test/tdd-implement-context-routing.test.js', 'test/agent-text-contract.test.js'] },
  { pattern: /^(bin\/|package\.json$)/, tests: ['test/cli.test.js', 'test/cli-architecture.test.js', 'test/cli-config-loading.test.js', 'test/skill-selection.test.js', 'test/distribution-boundaries.test.js', 'test/default-distribution.test.js'] },
  { pattern: /^tool\/sync-upstream\.js$|^bin\/project\/sync\.js$/, tests: ['test/sync-upstream-boundaries.test.js', 'test/sync-upstream-review-fixes.test.js', 'test/sync-required.test.js', 'test/sync-config-loading.test.js'] },
  { pattern: /^tool\//, tests: ['test/agent-text-contract.test.js', 'test/commit-check.test.js', 'test/ci-guard.test.js'] },
  { pattern: /^test\//, tests: [] },
];

function changedPaths(args) {
  const run = (argv) => execFileSync('git', argv, { cwd: ROOT, encoding: 'utf8' }).trim();
  if (args.includes('--staged')) return run(['diff', '--cached', '--name-only']).split('\n').filter(Boolean);
  if (args.includes('--paths')) {
    const index = args.indexOf('--paths');
    return args.slice(index + 1).filter(Boolean);
  }
  const unstaged = run(['diff', '--name-only']).split('\n').filter(Boolean);
  const staged = run(['diff', '--cached', '--name-only']).split('\n').filter(Boolean);
  return [...new Set([...staged, ...unstaged])];
}

const args = process.argv.slice(2);
const paths = changedPaths(args);
if (!paths.length) {
  process.stdout.write('no changed paths: nothing mapped\n');
  process.exit(0);
}
const selected = new Set();
const unmapped = [];
for (const file of paths) {
  const rule = RULES.find(({ pattern }) => pattern.test(file));
  if (!rule) unmapped.push(file);
  else for (const test of rule.tests) selected.add(test);
}
if (unmapped.length) {
  process.stdout.write(`unmapped: ${unmapped.join(', ')}\nfallback: npm test\n`);
  process.exit(0);
}
if (!selected.size) {
  process.stdout.write('only test files changed: npm test\n');
  process.exit(0);
}
process.stdout.write(`${[...selected].sort().join('\n')}\n`);
