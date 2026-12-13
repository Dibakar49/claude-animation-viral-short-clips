#!/usr/bin/env node
/**
 * Unified 3D Anatomy & Cutaway Bridge (scripts/zack_3d/).
 * Renders Zack D. Films-style 3D medical/anatomy cutaways, MakeHuman GLB scenes,
 * and free edge-tts word-synced audio into public/broll/ for Remotion + SplitScreen2D.
 *
 * Usage:
 *   node scripts/anatomy_engine.mjs check
 *   node scripts/anatomy_engine.mjs stills [--stills=auto] [--s=0.5]
 *   node scripts/anatomy_engine.mjs sheet [--sheet=12]
 *   node scripts/anatomy_engine.mjs pencheck
 *   node scripts/anatomy_engine.mjs render [--quality=preview|final] [--out=../../templates/public/broll/anatomy.mp4]
 *   node scripts/anatomy_engine.mjs voice
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const zackDir = path.join(here, 'zack_3d');
const chromePath =
  process.env.CHROME_PATH ||
  ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p)) ||
  '';

function run(cmd, args) {
  const r = spawnSync(cmd, args, {
    cwd: zackDir,
    stdio: 'inherit',
    env: { ...process.env, ...(chromePath ? { CHROME_PATH: chromePath } : {}) },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const [, , cmd, ...rest] = process.argv;

if (!cmd || cmd === '--help' || cmd === '-h') {
  console.log('Usage: node scripts/anatomy_engine.mjs <check|stills|sheet|pencheck|render|voice> [args...]');
  process.exit(0);
}

if (cmd === 'check') {
  run('node', ['check.mjs', ...rest]);
} else if (cmd === 'stills') {
  run('node', ['render.mjs', ...(rest.length ? rest : ['--stills=auto', '--n=4', '--s=0.5'])]);
} else if (cmd === 'sheet') {
  run('node', ['render.mjs', ...(rest.length ? rest : ['--sheet=12', '--n=4'])]);
} else if (cmd === 'pencheck') {
  run('node', ['render.mjs', '--pencheck', ...rest]);
} else if (cmd === 'render') {
  const hasQuality = rest.some((a) => a.startsWith('--quality='));
  const keepCap = rest.includes('--keep-captions');
  const filtered = rest.filter((a) => a !== '--keep-captions');
  if (!keepCap && !filtered.some((a) => a.startsWith('--story='))) {
    const baseStory = JSON.parse(fs.readFileSync(path.join(zackDir, 'story.json'), 'utf8'));
    baseStory.captions = false;
    fs.writeFileSync(path.join(zackDir, '.story.nocap.json'), JSON.stringify(baseStory));
    filtered.push('--story=.story.nocap.json');
  }
  const args = ['render.mjs', '--video', ...(hasQuality ? [] : ['--quality=preview']), ...filtered];
  run('node', args);
} else if (cmd === 'voice') {
  run('node', ['tools/py.mjs', 'voice.py', ...rest]);
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}
