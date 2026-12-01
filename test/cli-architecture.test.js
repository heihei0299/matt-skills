import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECT_DIRS, PROJECT_SKILLS_DIR } from '../bin/project/skills.js';

test('project skill targets have one canonical workspace directory', () => {
  assert.equal(PROJECT_SKILLS_DIR, '.agents/skills');
  assert.deepEqual(new Set(Object.values(PROJECT_DIRS)), new Set([PROJECT_SKILLS_DIR]));
});
