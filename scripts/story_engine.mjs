#!/usr/bin/env node
/**
 * Unified Documentary & Storytelling Engine Bridge (scripts/doc_engines/).
 * Routes any documentary/story beat to the matching engine and outputs clean
 * stills or MP4 clips for Remotion <TransitionSeries> / SplitScreen2D.
 *
 * Usage:
 *   node scripts/story_engine.mjs list
 *   node scripts/story_engine.mjs <board|vintage|lore|pixel|infographic|cartoon|cutout|lowpoly> [scriptArgs...]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const docRoot = path.join(here, 'doc_engines');
const py =
  [process.env.PYTHON, path.resolve('.venv/bin/python'), path.join(here, '..', '.venv', 'bin', 'python'), 'python3'].find(
    (p) => p && (p === 'python3' || fs.existsSync(p)),
  );
const chromePath =
  process.env.CHROME_PATH ||
  ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p)) ||
  '';

const ENGINES = {
  board: {
    kind: 'py',
    dir: path.join(docRoot, 'kaz_documentary', 'skills', 'kaz-documentary', 'scripts'),
    entry: 'board_engine.py',
    desc: 'Kaz Documentary evidence-board (archival photos, red strings, circles, stamps, continuous cam)',
  },
  vintage: {
    kind: 'py',
    dir: path.join(docRoot, 'kaz_documentary', 'skills', 'kaz-documentary', 'scripts'),
    entry: 'vintage_engine.py',
    desc: 'Vintage 2D silent-film insert (sepia street scene, boiling lines, scratches, iris wipes)',
  },
  lore: {
    kind: 'py',
    dir: path.join(docRoot, 'detailed_lore', 'scripts'),
    entry: 'render_kit.py',
    desc: 'Detailed Animation2 cel-vector biography (chibi childhood -> realistic-toon adult, dark sets)',
  },
  pixel: {
    kind: 'py',
    dir: path.join(docRoot, 'pixel_story', 'scripts'),
    entry: 'engine.py',
    desc: 'Retro 2D pixel-art side-scroller (grassy tags, outlined captions, chiptune audio)',
  },
  infographic: {
    kind: 'py',
    dir: path.join(docRoot, 'infographics_kaz', 'scripts'),
    entry: 'video_template.py',
    desc: 'Infographics by Kaz (outline-free flat adults, purple neon cards, isometric docs, panels)',
  },
  cartoon: {
    kind: 'py',
    dir: path.join(docRoot, 'cartoon_eli5', 'scripts'),
    entry: 'kit.py',
    desc: 'Cartoon Explainer ELI5 (hand-drawn round heads, corkboards, fake UI, speech bubbles)',
  },
  cutout: {
    kind: 'py',
    dir: path.join(docRoot, 'growkaz_cutout', 'scripts'),
    entry: 'scene.py',
    desc: 'GrowKaz Cutout Tales (layered parallax dusk/western sets, stamps, 5-star ratings)',
  },
  lowpoly: {
    kind: 'node',
    dir: path.join(docRoot, 'lowpoly_3d', 'skills', 'make-3d-video', 'studio'),
    entry: 'render.js',
    desc: '3D Kaz low-poly flat-shaded Three.js explainer (corner HUD counters, map tables, diagrams)',
  },
  kurzgesagt: {
    kind: 'py',
    dir: path.join(docRoot, 'kurzgesagt'),
    entry: 'build.py',
    desc: 'Kurzgesagt-style flat-vector space/planet/science explainer shot (via kaz_studio_kit)',
  },
  motion_cards: {
    kind: 'py',
    dir: path.join(docRoot, 'motion_cards', 'engine'),
    entry: 'build.py',
    desc: 'Motion Cards HTML/KPI montage builder (see also native KpiCard2D + MOTION_CARD_THEMES in core/motion2d.tsx)',
  },
};

const [, , mode, ...rest] = process.argv;

if (!mode || mode === '--help' || mode === '-h' || mode === 'list') {
  console.log('Available Documentary & Storytelling Engines (scripts/doc_engines/):');
  for (const [k, v] of Object.entries(ENGINES)) {
    console.log(`  ${k.padEnd(12)} -> ${v.desc}`);
  }
  console.log('\nUsage:');
  console.log('  node scripts/story_engine.mjs <engine> [script.py|args...]');
  console.log('  node scripts/story_engine.mjs fit <in.mp4> <out.mp4> [--mode 9x16|split]');
  process.exit(0);
}

if (mode === 'fit') {
  const [inMp4, outMp4, ...opts] = rest;
  if (!inMp4 || !outMp4) {
    console.error('fit requires <in.mp4> <out.mp4> [--mode 9x16|split]');
    process.exit(1);
  }
  const idx = opts.indexOf('--mode');
  const fitMode = idx !== -1 ? opts[idx + 1] : '9x16';
  const filter =
    fitMode === 'split'
      ? 'scale=1080:960:force_original_aspect_ratio=increase,crop=1080:960'
      : '[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=28[bg];[0:v]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2';
  fs.mkdirSync(path.dirname(path.resolve(outMp4)), { recursive: true });
  const fr = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', inMp4, '-vf', filter, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'copy', outMp4], {
    stdio: 'inherit',
  });
  if (fr.status === 0) console.log('wrote', outMp4);
  process.exit(fr.status ?? 1);
}

const eng = ENGINES[mode];
if (!eng) {
  console.error(`Unknown engine "${mode}". Run "node scripts/story_engine.mjs list" to see options.`);
  process.exit(1);
}

// If the first arg is an existing custom script path, run that script with PYTHONPATH pointing to the engine dir
const customScript = rest[0] && (rest[0].endsWith('.py') || rest[0].endsWith('.js') || rest[0].endsWith('.mjs')) ? path.resolve(rest[0]) : null;
const cmd = eng.kind === 'py' ? py : 'node';
const scriptToRun = customScript || path.join(eng.dir, eng.entry);
const rawArgs = customScript ? rest.slice(1) : rest;
const keepCap = rawArgs.includes('--keep-captions');
const cmdArgs = rawArgs
  .filter((a) => a !== '--keep-captions')
  .map((a, i) => (i === 0 && !customScript && fs.existsSync(a) ? path.resolve(a) : a));
if (!keepCap && (mode === 'kurzgesagt' || mode === 'lowpoly') && !cmdArgs.includes('--no-captions')) {
  cmdArgs.push('--no-captions');
}

const r = spawnSync(cmd, [scriptToRun, ...cmdArgs], {
  cwd: customScript || (mode === 'kurzgesagt' && cmdArgs[0]?.endsWith('.json')) ? process.cwd() : eng.dir,
  stdio: 'inherit',
  env: {
    ...process.env,
    PYTHONPATH: eng.dir + (process.env.PYTHONPATH ? ':' + process.env.PYTHONPATH : ''),
    ...(chromePath ? { CHROME_PATH: chromePath } : {}),
  },
});
process.exit(r.status ?? 1);
