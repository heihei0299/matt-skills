import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CLI = fileURLToPath(new URL('../bin/cli.js', import.meta.url));
export const REPO_ROOT = path.resolve(path.dirname(CLI), '..');

export function tempDir(t, prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export function runCli(args, { cwd = REPO_ROOT, env = {}, input, nodeArgs = [], cliPath = CLI } = {}) {
  return spawnSync(process.execPath, [...nodeArgs, cliPath, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    input,
  });
}

export function copyCliFixture(t) {
  const source = tempDir(t, 'matt-skills-fixture-');
  for (const name of ['.agents', 'bin', 'config', 'template']) {
    fs.cpSync(path.join(REPO_ROOT, name), path.join(source, name), { recursive: true });
  }
  fs.cpSync(path.join(REPO_ROOT, 'package.json'), path.join(source, 'package.json'));
  fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(source, 'node_modules'), 'dir');
  return source;
}
