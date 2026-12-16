#!/usr/bin/env node
/**
 * Unified Map Engine — combines Kaz Map Animation (scripts/kaz_map/),
 * GeoStory Studio Engine (scripts/geo_story/), orthographic globe reveals,
 * and 3D city routes (scripts/map_route/) into one native workflow.
 *
 * Character separation rule:
 *   - GeoStory 2D sprites are used ONLY for on-map animations (over maps).
 *   - Full-screen and split-screen talking/acting uses insta-short-ai Character3D.
 *
 * Usage:
 *   node scripts/map_engine.mjs sprites <chars.json> <outdir>
 *   node scripts/map_engine.mjs kaz <scene.json> <out.mp4> [--fps 24] [--still 2.0] [--no-sfx]
 *   node scripts/map_engine.mjs geostory <script.py> [args...]
 *   node scripts/map_engine.mjs globe <out.mp4|out.png> [--start -155] [--end -63] [--tilt 12] [--size 1080x960] [--duration 3] [--theme deepOcean|earth|monochrome]
 *   node scripts/map_engine.mjs city_route <route_spec.json> [--snap 1.0,3.6] [--size 1080x960] [--keep-captions]
 *   node scripts/map_engine.mjs hybrid <kaz_scene.json|base.mp4> <chars.json> <out.mp4> [--char <id>] [--state point] [--x 460] [--y 820] [--w 160] [--fps 24]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const kazRender = path.join(here, 'kaz_map', 'scripts', 'render.mjs');
const geoSprites = path.join(here, 'geo_story', 'engine', 'characters', 'make_sprites.js');
const globeRender = path.join(here, 'geo_story', 'engine', 'geo', 'render_globe.py');
const pyBin =
  [process.env.PYTHON, path.resolve('.venv/bin/python'), path.join(here, '..', '.venv', 'bin', 'python'), 'python3'].find(
    (p) => p && (p === 'python3' || fs.existsSync(p)),
  );
const chromePath =
  process.env.CHROME_PATH ||
  ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p)) ||
  '';

function run(cmd, args, extraEnv = {}) {
  const r = spawnSync(cmd, args, {
    stdio: 'inherit',
    env: { ...process.env, ...(chromePath ? { CHROME_PATH: chromePath } : {}), ...extraEnv },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function flag(args, name, def) {
  const i = args.indexOf('--' + name);
  return i === -1 ? def : args[i + 1];
}

const [, , mode, ...rest] = process.argv;

if (!mode || mode === '--help' || mode === '-h') {
  console.log('Usage: node scripts/map_engine.mjs <sprites|kaz|geostory|globe|city_route|hybrid> ...');
  process.exit(0);
}

if (mode === 'sprites') {
  const [charsJson, outDir] = rest;
  if (!charsJson || !outDir) {
    console.error('sprites requires <chars.json> <outdir>');
    process.exit(1);
  }
  run('node', [geoSprites, charsJson, outDir]);
} else if (mode === 'kaz') {
  if (rest.length < 2) {
    console.error('kaz requires <scene.json> <out.mp4|out.png>');
    process.exit(1);
  }
  run('node', [kazRender, ...rest]);
} else if (mode === 'geostory') {
  const [pyScript, ...pyArgs] = rest;
  if (!pyScript) {
    console.error('geostory requires <script.py>');
    process.exit(1);
  }
  run(pyBin, [pyScript, ...pyArgs], {
    PYTHONPATH: path.join(here, 'geo_story', 'engine') + (process.env.PYTHONPATH ? ':' + process.env.PYTHONPATH : ''),
  });
} else if (mode === 'globe') {
  if (rest.length < 1) {
    console.error('globe requires <out.mp4|out.png> [--start -155] [--end -63] [--tilt 12] [--size 1080x960] [--duration 3]');
    process.exit(1);
  }
  run(pyBin, [globeRender, ...rest]);
} else if (mode === 'city_route') {
  const [specJson, ...opts] = rest;
  if (!specJson) {
    console.error('city_route requires <route_spec.json> [--snap 1.0,3.6] [--size 1080x960]');
    process.exit(1);
  }
  const buildPy = path.join(here, 'map_route', 'build.py');
  const routeArgs = [buildPy, path.resolve(specJson), ...opts.filter((a) => a !== '--keep-captions')];
  if (!opts.includes('--keep-captions') && !opts.includes('--no-captions')) routeArgs.push('--no-captions');
  run(pyBin, routeArgs);
} else if (mode === 'hybrid') {
  const [source, charsJson, outMp4, ...opts] = rest;
  if (!source || !charsJson || !outMp4) {
    console.error('hybrid requires <kaz_scene.json|base.mp4> <chars.json> <out.mp4>');
    process.exit(1);
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unified-map-'));
  try {
    const spriteDir = path.join(tmpDir, 'sprites');
    run('node', [geoSprites, charsJson, spriteDir]);

    const charSpec = JSON.parse(fs.readFileSync(charsJson, 'utf8'));
    const charId = flag(opts, 'char', charSpec.characters?.[0]?.id);
    const state = flag(opts, 'state', 'point');
    const spritePng = path.join(spriteDir, charId, `${state}.png`);
    if (!fs.existsSync(spritePng)) {
      console.error(`Missing sprite ${spritePng}`);
      process.exit(1);
    }

    let baseMp4 = source;
    if (!source.endsWith('.mp4')) {
      let sceneInput = source;
      const plateJson = flag(opts, 'plate', null);
      if (plateJson) {
        const plateMeta = JSON.parse(fs.readFileSync(plateJson, 'utf8'));
        const platePng = path.resolve(path.dirname(plateJson), `${path.basename(plateJson, '.json')}.png`);
        const kazScene = JSON.parse(fs.readFileSync(source, 'utf8'));
        kazScene.basemap = { ...(kazScene.basemap || {}), style: 'image', image: platePng, bbox: plateMeta.bbox };
        sceneInput = path.join(tmpDir, 'merged_scene.json');
        fs.writeFileSync(sceneInput, JSON.stringify(kazScene, null, 2));
      }
      baseMp4 = path.join(tmpDir, 'kaz_base.mp4');
      const fps = flag(opts, 'fps', '24');
      const kazArgs = [kazRender, sceneInput, baseMp4, '--fps', fps, '--no-sfx'];
      if (!opts.includes('--keep-captions')) kazArgs.push('--no-captions');
      const from = flag(opts, 'from', null);
      const to = flag(opts, 'to', null);
      if (from !== null) kazArgs.push('--from', from);
      if (to !== null) kazArgs.push('--to', to);
      run('node', kazArgs);
    }

    const x = Number(flag(opts, 'x', '220'));
    const y = Number(flag(opts, 'y', '760'));
    const w = Number(flag(opts, 'w', '150'));
    fs.mkdirSync(path.dirname(path.resolve(outMp4)), { recursive: true });
    // Composite GeoStory on-map 2D character with subtle vertical bob onto Kaz Map MP4
    const filter = `[1:v]scale=${w}:-1[sp];[0:v][sp]overlay=x=${x}:y='${y}+6*sin(t*3)':shortest=1[v]`;
    run('ffmpeg', ['-y', '-v', 'error', '-i', baseMp4, '-loop', '1', '-i', spritePng, '-filter_complex', filter, '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', outMp4]);
    console.log('wrote', outMp4);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
} else {
  console.error(`Unknown mode: ${mode}`);
  process.exit(1);
}
