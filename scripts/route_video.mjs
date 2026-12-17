#!/usr/bin/env node
/**
 * AI-Driven Semantic Routing Catalog & Plan Validator for insta-short-ai-skill.
 *
 * IMPORTANT: Engine selection is NEVER done by brittle keyword matching.
 * The AI model reads the full story/script semantically, decides whether the
 * video should be a pure single style OR a multi-engine hybrid (full + SplitScreen2D),
 * and validates its beat-by-beat plan with `--validate`.
 *
 * Usage:
 *   node scripts/route_video.mjs --catalog
 *   node scripts/route_video.mjs --validate plan.json
 */
import fs from 'node:fs';

export const ENGINE_CATALOG = {
  'remotion:Character3D': {
    category: '3d-toon',
    role: 'Expressive 3D toon host/characters, acting, dialogue, reactions (full-screen or SplitScreen2D bottom)',
  },
  'remotion:Place': {
    category: '3d-toon',
    role: '15 drop-in 3D sets (Beach, DeepSea, Desert, Diner, Farm, Lab, LivingRoom, Market, Museum, Office, PowerPlant, Reservoir, Space, Street, Village) + 84 props',
  },
  'map_engine:kaz_map': {
    category: 'maps',
    role: 'Satellite/globe camera zooms, Natural Earth country/state borders, glowing routes, pins, blueprint/section cutaways',
  },
  'map_engine:geo_story': {
    category: 'maps',
    role: '2.5D tilted relief plates, historical polygon clipping, and 2D on-map characters (strictly ON maps)',
  },
  'map_engine:globe': {
    category: 'maps',
    role: 'Orthographic ocean and land reveal from local polygons with animated longitude, tilt and limb lighting',
  },
  'map_engine:city_route': {
    category: 'maps',
    role: '3D white/night/editorial city local commute/street route draw + pin drop + ETA card (via map_engine.mjs city_route)',
  },
  'story_engine:board': {
    category: 'documentary',
    role: 'Evidence-board documentary with continuous camera, archival photos, red strings/circles, stamps',
  },
  'story_engine:vintage': {
    category: 'documentary',
    role: 'Vintage 2D silent-film flashbacks (sepia streets, boiling lines, film grain/scratches, iris wipes)',
  },
  'story_engine:pixel': {
    category: 'story',
    role: 'Retro 2D pixel-art side-scroller story with grassy tags, outlined captions, chiptune soundtrack',
  },
  'story_engine:lowpoly': {
    category: '3d-explainer',
    role: 'Low-poly flat-shaded Three.js explainer with corner HUD counters, extruded map tables, diagrams (3d-kaz upgraded)',
  },
  'story_engine:kurzgesagt': {
    category: 'science-space',
    role: 'Kurzgesagt-style flat-vector space/planet-scale explainer shots with glowing halos and bright label tags',
  },
  'story_engine:motion_cards': {
    category: '2d-overlays',
    role: 'HTML motion cards and KPI montage clips',
  },
  'remotion:motion2d': {
    category: '2d-overlays',
    role: 'WordReveal2D, BarChart2D, LineChart2D, ProgressRing2D, Counter2D, KpiCard2D (pop/mono/glow/paper/vox/darkDoc/midnight themes + 3D tilt), ChapterCard2D, CalloutCard2D, Stamp2D, NeonStatement2D, PaperGridBg2D, PinnedNote2D, OrbitNodes2D, SplitScreen2D',
  },
  'video_use:edl': {
    category: 'footage',
    role: 'Audio-first raw footage EDL cutting, 30ms fades, auto-grade, filmstrip+waveform QA',
  },
  'fx.py': {
    category: 'post-fx',
    role: '57 commercial-safe deterministic post-render effects (--cartoon upper-frame anchor, behind-character mask, bespoke UI/stamp/card overlays)',
  },
};

const VALID_LAYOUTS = new Set(['full', 'split']);
const VALID_CUTS = new Set([
  'hold', 'continuous', 'hard', 'match', 'occlusion', 'iris', 'J', 'L', 'dissolve',
  'whip', 'zoomPunch', 'foregroundWipe', 'splitExpand', 'reaction', 'graphicMatch',
  'audioDriven', 'action', 'morph', 'objectTransition', 'cutaway',
]);

const aliases = { maps: 'map', '2d-overlays': 'motion', 'science-space': 'space', footage: 'video' };
const modesByEngine = new Map();
const MODES = new Set(['multi-engine-hybrid']);
for (const [engine, { category }] of Object.entries(ENGINE_CATALOG)) {
  const modes = new Set(['pure-' + category]);
  if (aliases[category]) modes.add('pure-' + aliases[category]);
  if (engine.startsWith('story_engine:')) modes.add('pure-' + engine.split(':')[1]);
  modesByEngine.set(engine, modes);
  for (const mode of modes) MODES.add(mode);
}

function validatePlan(plan) {
  const errors = [];
  const warnings = [];
  if (!plan || typeof plan !== 'object') {
    return { errors: ['Plan must be a JSON object with { mode, beats: [...] }'], warnings };
  }
  if (!MODES.has(plan.mode)) {
    errors.push('Missing or unsupported "mode" (e.g. "pure-documentary", "pure-3d-toon", "multi-engine-hybrid").');
  }
  if (!Array.isArray(plan.beats) || plan.beats.length === 0) {
    errors.push('Missing non-empty array "beats".');
    return { errors, warnings };
  }
  function checkRoute(b, label) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) {
      errors.push(label + ' must be an object.');
      return;
    }
    if (typeof b.engine !== 'string' || !Object.hasOwn(ENGINE_CATALOG, b.engine)) {
      errors.push(`${label}.engine ${JSON.stringify(b.engine)} is not in ENGINE_CATALOG.`);
    } else if (MODES.has(plan.mode) && plan.mode !== 'multi-engine-hybrid' && !modesByEngine.get(b.engine).has(plan.mode)) {
      errors.push(`${label}.engine ${b.engine} does not match ${plan.mode}.`);
    }
    if (!b.layout || !VALID_LAYOUTS.has(b.layout)) {
      errors.push(`${label}.layout must be "full" or "split".`);
    }
    const expected = b.layout === 'split' ? 0.49 : 0.7;
    if (b.captionYPct !== undefined && b.captionYPct !== expected) {
      errors.push(label + '.captionYPct must be ' + expected + ' for this layout.');
    }
    if (b.engine === 'map_engine:geo_story' && b.onMapOnly !== undefined && b.onMapOnly !== true) {
      errors.push(label + ': GeoStory characters must stay on maps.');
    }
    if (b.colorProfile !== undefined && typeof b.colorProfile !== 'string') {
      errors.push(label + '.colorProfile must be a string.');
    }
  }
  plan.beats.forEach((beat, i) => checkRoute(beat, `beats[${i}]`));

  // V2 Pillar 4: pacing density & layout alternation checks (advisory warnings)
  const durS = Number(plan.duration_s);
  if (Number.isFinite(durS) && durS > 0) {
    const bpm = (plan.beats.length / durS) * 60;
    if (bpm < 30) {
      warnings.push(`Low beat density (${bpm.toFixed(1)} beats/min). For 3D toon Shorts target 48-64 beats/min (ignore for calm 16:9 or maps).`);
    } else if (bpm > 75) {
      warnings.push(`Very high beat density (${bpm.toFixed(1)} beats/min) may feel chaotic or strobe.`);
    }
    if (durS >= 3.0 && plan.beats.every((b) => typeof b.t === 'number')) {
      const hookBeats = plan.beats.filter((b) => b.t <= 3.0).length;
      if (hookBeats < 2) {
        warnings.push(`Only ${hookBeats} beat(s) in 0-3.0s hook; Shorts hooks perform best with >= 2 visual beats.`);
      }
    }
  }
  if (plan.mode === 'multi-engine-hybrid' && plan.beats.length >= 4) {
    const uniqueEngines = new Set(plan.beats.map((b) => b.engine).filter(Boolean));
    if (uniqueEngines.size < 2) {
      warnings.push('mode is "multi-engine-hybrid" but only 1 engine is used across all beats; consider pure-* mode.');
    }
    let maxRun = 1;
    let curRun = 1;
    for (let i = 1; i < plan.beats.length; i++) {
      if (plan.beats[i].layout === plan.beats[i - 1].layout && plan.beats[i].engine === plan.beats[i - 1].engine) {
        curRun += 1;
        if (curRun > maxRun) maxRun = curRun;
      } else {
        curRun = 1;
      }
    }
    if (maxRun >= 8) {
      warnings.push(`Static run of ${maxRun} consecutive beats with identical engine+layout; consider alternating full-screen and SplitScreen2D.`);
    }
  }

  if (plan.shots !== undefined && !Array.isArray(plan.shots)) errors.push('shots must be an array');
  if (Array.isArray(plan.shots)) {
    const ids = new Set();
    plan.shots.forEach((shot, i) => {
      const label = `shots[${i}]`;
      if (!shot || typeof shot !== 'object') return errors.push(label + ' must be an object');
      if ('engine' in shot || 'layout' in shot) checkRoute(shot, label);
      if (shot.id && ids.has(shot.id)) errors.push(label + ' duplicate ID');
      ids.add(shot.id);
      if (shot.direction === undefined) return;
      const d = shot.direction;
      if (!d || typeof d !== 'object' || Array.isArray(d)) return errors.push(label + ' invalid direction');
      if (d.cut !== undefined && !VALID_CUTS.has(d.cut)) {
        errors.push(label + ' unknown cut ' + JSON.stringify(d.cut));
      }
      for (const key of ['focus', 'reference']) {
        if (d[key] !== undefined && (typeof d[key] !== 'string' || !d[key].trim())) errors.push(label + ' invalid ' + key);
      }
      if (d.hold !== undefined && !(Number.isFinite(d.hold) && d.hold >= 0 && d.hold <= shot.end - shot.t + 1e-6)) {
        errors.push(label + ' hold must fit inside shot');
      }
    });
  }
  return { errors, warnings };
}

const args = process.argv.slice(2);
if (args.includes('--catalog') || args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log(JSON.stringify({ rules: 'AI reads the full story semantically and selects engines by meaning (no keyword matching).', modes: [...MODES], catalog: ENGINE_CATALOG }, null, 2));
  process.exit(0);
}

const valIdx = args.indexOf('--validate');
if (valIdx !== -1) {
  const file = args[valIdx + 1];
  let plan;
  try {
    plan = JSON.parse(fs.readFileSync(file && file !== '-' ? file : 0, 'utf8'));
  } catch (error) {
    console.error(JSON.stringify({ valid: false, errors: [error.message] }));
    process.exit(1);
  }
  const { errors, warnings } = validatePlan(plan);
  if (errors.length) {
    console.error(JSON.stringify({ valid: false, errors, warnings }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify({ valid: true, mode: plan.mode, beats: plan.beats.length, warnings }, null, 2));
  process.exit(0);
}

console.error('Use --catalog to inspect engines or --validate <plan.json> to validate an AI-authored routing plan.');
process.exit(1);
