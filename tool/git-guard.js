#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Git history is append-only. Record a base before a multi-stage run; check it
// at every stage exit. Replaces the prose "record BASE_HEAD and verify" rule.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (argv) => execFileSync('git', argv, { cwd: ROOT, encoding: 'utf8' }).trim();
// --git-dir resolves correctly inside linked worktrees, where .git is a file.
const STATE = path.resolve(ROOT, git(['rev-parse', '--git-dir']), 'matt-skills-base-head');
const [command] = process.argv.slice(2);

if (command === 'record') {
  const head = git(['rev-parse', 'HEAD']);
  writeFileSync(STATE, `${head}\n`);
  process.stdout.write(`base recorded: ${head}\n`);
} else if (command === 'check') {
  if (!existsSync(STATE)) {
    process.stderr.write('no recorded base: run `node tool/git-guard.js record` at stage entry\n');
    process.exit(1);
  }
  const base = readFileSync(STATE, 'utf8').trim();
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', base, 'HEAD'], { cwd: ROOT, stdio: 'ignore' });
  } catch {
    process.stderr.write(`history moved: ${base} is not an ancestor of HEAD\n`);
    process.stderr.write(`recover with: git reflog, git branch rescue <sha>\n`);
    process.exit(1);
  }
  process.stdout.write(`history intact: ${base} is an ancestor of HEAD\n`);
} else if (command === 'clear') {
  rmSync(STATE, { force: true });
  process.stdout.write('base cleared\n');
} else {
  process.stderr.write('usage: node tool/git-guard.js record|check|clear\n');
  process.exit(2);
}
