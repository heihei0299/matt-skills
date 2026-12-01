import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { REPO_ROOT, copyCliFixture, runCli, tempDir } from './cli-helpers.js';

test('list fails when default config is missing', (t) => {
  const source = copyCliFixture(t);
  fs.rmSync(path.join(source, 'config/default.json'));
  const result = runCli(['list'], { cwd: source, cliPath: path.join(source, 'bin/cli.js') });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /unable to read default skill config/);
});

test('list fails when default config is invalid JSON', (t) => {
  const source = copyCliFixture(t);
  fs.writeFileSync(path.join(source, 'config/default.json'), '{');
  const result = runCli(['list'], { cwd: source, cliPath: path.join(source, 'bin/cli.js') });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /invalid default skill config/);
});

test('list fails when default config is not a string array', (t) => {
  const source = copyCliFixture(t);
  fs.writeFileSync(path.join(source, 'config/default.json'), JSON.stringify(['tdd', 1]));
  const result = runCli(['list'], { cwd: source, cliPath: path.join(source, 'bin/cli.js') });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /invalid default skill config/);
});

test('published package includes required skill config', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  assert.ok(packageJson.files.includes('config/default.json'));
  assert.ok(packageJson.files.includes('config/required.json'));
});


for (const command of ['init', 'sync']) {
  test(`${command} validates configuration before writing and can retry`, (t) => {
    const source = copyCliFixture(t);
    const dest = tempDir(t, 'matt-skills-config-dest-');
    const configFile = path.join(source, 'config/default.json');
    const validConfig = fs.readFileSync(configFile, 'utf8');
    const run = () => runCli([command, '--dest', dest], { cwd: source, cliPath: path.join(source, 'bin/cli.js') });
    fs.writeFileSync(configFile, '{');
    const failed = run();
    assert.notEqual(failed.status, 0);
    assert.match(failed.stderr, /invalid default skill config/);
    assert.deepEqual(fs.readdirSync(dest), [], 'configuration failure must not leave an initialized marker');
    fs.writeFileSync(configFile, validConfig);
    const retried = run();
    assert.equal(retried.status, 0, retried.stderr);
    assert.ok(fs.existsSync(path.join(dest, '.agents/skills/tdd/SKILL.md')));
  });
}
