#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Release preconditions as code: the workflow file and the registry are the
// sources of truth, so the skill does not restate them.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = 'package.json';
const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const value = (flag) => args[args.indexOf(flag) + 1];

function git(argv) {
  return execFileSync('git', argv, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function fail(message) {
  process.stderr.write(`FAIL ${message}\n`);
  process.exit(1);
}

function packageVersion() {
  return JSON.parse(readFileSync(path.join(ROOT, PACKAGE), 'utf8')).version;
}

function pre() {
  const tag = value('--tag');
  if (!tag || !/^v\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(tag)) fail('pass --tag vX.Y.Z');
  if (git(['tag', '--list', tag])) fail(`tag ${tag} already exists`);
  const head = git(['rev-parse', 'HEAD']);
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', head, 'origin/main'], { cwd: ROOT, stdio: 'ignore' });
    process.stdout.write(`OK HEAD ${head.slice(0, 8)} is on origin/main\n`);
  } catch {
    process.stdout.write(`WARN HEAD ${head.slice(0, 8)} is not an ancestor of origin/main (prerelease only)\n`);
  }
  const version = packageVersion();
  if (`v${version}` !== tag) process.stdout.write(`WARN package.json ${version} != ${tag}; the tag workflow overwrites it\n`);
  process.stdout.write(`OK preflight for ${tag}; tests and pack still required\n`);
}

async function post() {
  const version = value('--version') || packageVersion();
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const seen = execFileSync('npm', ['view', `@heihei0299/matt-skills@${version}`, 'version'], { cwd: ROOT, encoding: 'utf8' }).trim();
      if (seen === version) {
        process.stdout.write(`OK registry has ${version}\n`);
        return;
      }
    } catch {
      process.stdout.write(`retry ${attempt}/5: ${version} not visible yet\n`);
    }
  }
  fail(`registry does not show ${version} after 5 attempts`);
}

if (has('--pre')) pre();
else if (has('--post')) await post();
else fail('usage: node tool/release-check.js --pre --tag vX.Y.Z | --post [--version X.Y.Z]');
