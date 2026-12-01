import { chmod, lstat, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { REPO_LOCAL_SKILLS } from '../skills/boundaries.js';
import { listSkillNames, SKILLS_DIR } from '../skills/discovery.js';
import { isSafeRealPath } from './filesystem.js';
import { PROJECT_SKILLS_DIR, syncProjectSkills } from './skills.js';
import { syncTemplate } from './template.js';

async function migrateLegacyPiSettings(target) {
  const file = path.join(target, '.pi/settings.json');
  try {
    const info = await lstat(file);
    if (!await isSafeRealPath(file)) throw new Error('symbolic-link paths are not migrated');
    const text = await readFile(file, 'utf8');
    let settings;
    try {
      settings = JSON.parse(text);
    } catch {
      throw new Error('invalid JSON; original file preserved');
    }
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error('expected a settings object');
    if (settings.skills === undefined) return null;
    if (!Array.isArray(settings.skills)) throw new Error('expected skills to be an array');
    const skills = settings.skills.filter((value) => value !== '.opencode/skills' && value !== '../.opencode/skills');
    if (skills.length === settings.skills.length) return null;
    settings.skills = skills;
    const stage = await mkdtemp(path.join(path.dirname(file), '.matt-skills-settings-'));
    try {
      const replacement = path.join(stage, 'settings.json');
      await writeFile(replacement, `${JSON.stringify(settings, null, 2)}\n`, { mode: info.mode & 0o777 });
      await chmod(replacement, info.mode & 0o777);
      await rename(replacement, file);
    } finally {
      await rm(stage, { recursive: true, force: true });
    }
  } catch (error) {
    if (error.code !== 'ENOENT') return `警告：未迁移 ${file}: ${error.message}`;
  }
  return null;
}

export async function syncProject({ target, all = false, refreshAgents = false }) {
  const onlyProgramming = !all;
  const skillNames = await listSkillNames({ onlyProgramming });
  const distributableSkillNames = await listSkillNames({ onlyProgramming: false });
  const template = await syncTemplate({ target, refreshAgents, includeHarness: all });
  const skills = await syncProjectSkills({
    target,
    sourceDir: SKILLS_DIR,
    skillNames,
    distributableSkillNames,
    repoLocalSkills: REPO_LOCAL_SKILLS,
  });
  const settingsWarning = await migrateLegacyPiSettings(target);
  return { onlyProgramming, skillNames, template, skills, settingsWarning };
}
