import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// README's distribution claims are derived from config/proprietary.json, so the
// test states the mapping instead of freezing the current counts in prose.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const README = readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const config = JSON.parse(readFileSync(path.join(ROOT, 'config/proprietary.json'), 'utf8'));

function section(heading) {
  const match = README.match(new RegExp(`^${heading}([\\s\\S]*?)(?=^### |^## |(?![\\s\\S]))`, 'm'));
  
  return match[1];
}

test('README states the proprietary counts that config defines', () => {
  assert.match(README, new RegExp(`共维护 ${config.all.length} 个独有 Skills|${config.all.length} 个独有`));
  assert.match(README, new RegExp(`### 可分发的 ${config.distributable.length} 个`));
  assert.match(README, new RegExp(`### 仓库内部的 ${config.repoLocal.length} 个`));
});

test('README lists every proprietary skill under the bucket config assigns', () => {
  const distributable = section(`### 可分发的 ${config.distributable.length} 个`);
  const repoLocal = section(`### 仓库内部的 ${config.repoLocal.length} 个`);
  for (const name of config.distributable) {
    assert.match(distributable, new RegExp(`\`${name}\`|\\b${name}\\b`), `${name} missing from distributable list`);
    assert.doesNotMatch(repoLocal, new RegExp(`\\b${name}\\b`), `${name} wrongly listed as repo-local`);
  }
  for (const name of config.repoLocal) {
    assert.match(repoLocal, new RegExp(`\`${name}\`|\\b${name}\\b`), `${name} missing from repo-local list`);
    assert.doesNotMatch(distributable, new RegExp(`\\b${name}\\b`), `${name} wrongly listed as distributable`);
  }
});

test('README states the default proprietary set from config', () => {
  assert.match(README, /默认独有 skills 是/);
  const line = README.match(/默认独有 skills 是[^\n]*/)[0];
  for (const name of config.default) assert.match(line, new RegExp(`\`${name}\``), `${name} missing from default set`);
});
