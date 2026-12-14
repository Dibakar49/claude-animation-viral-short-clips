#!/usr/bin/env node
/**
 * AI-Driven Semantic Routing Catalog & Plan Validator for insta-short-ai-skill.
 *
 * IMPORTANT: Engine selection is NEVER done by brittle keyword matching.
 * The AI model reads the full story/script semantically, decides whether the
 * video should be a pure single style OR a multi-engine hybrid (full + SplitScreen2D),
 * and optionally validates its beat-by-beat plan with `--validate`.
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
    role: '17 drop-in 3D sets (Beach, DeepSea, Desert, Diner, Farm, Lab, LivingRoom, Market, Museum, Office, PowerPlant, Reservoir, Sky, Space, Street, Village) + 84 props',
  },
  'map_engine:kaz_map': {
    category: 'maps',
    role: 'Satellite/globe camera zooms, Natural Earth country/state borders, glowing routes, pins, blueprint/section cutaways',
  },
  'map_engine:geo_story': {
    category: 'maps',
    role: '2.5D tilted relief plates, historical polygon clipping, and 2D on-map characters (strictly ON maps)',
  },
  'map_engine:city_route': {
    category: 'maps',
    role: '3D white-city local commute/street route draw + pin drop + ETA card (via map_engine.mjs city_route)',
  },
  'anatomy_engine:zack_3d': {
    category: 'anatomy',
    role: 'Realistic CC0 MakeHuman 3D humans, hand grips, internal body/organ/vessel cutaways, cross-sections, free edge-tts word sync',
  },
  'story_engine:board': {
    category: 'documentary',
    role: 'Evidence-board documentary with continuous camera, archival photos, red strings/circles, stamps',
  },
  'story_engine:vintage': {
    category: 'documentary',
    role: 'Vintage 2D silent-film flashbacks (sepia streets, boiling lines, film grain/scratches, iris wipes)',
  },
  'story_engine:lore': {
    category: 'story',
    role: 'Cel-vector biography/lore (chibi childhood -> realistic-toon adult, moody sets, chapter cards)',
  },
  'story_engine:pixel': {
    category: 'story',
    role: 'Retro 2D pixel-art side-scroller story with grassy tags, outlined captions, chiptune soundtrack',
  },
  'story_engine:infographic': {
    category: 'explainer',
    role: 'Flat-vector outline-free adults, purple neon statement cards, isometric documents, infographic panels',
  },
  'story_engine:cartoon': {
    category: 'explainer',
    role: 'ELI5 hand-drawn cartoon explainers with corkboards, fake UI screens, speech bubbles',
  },
  'story_engine:cutout': {
    category: 'story',
    role: 'GrowKaz parallax cutout/puppet tales with western/dusk palettes, stamps, 5-star ratings',
  },
  'story_engine:lowpoly': {
    category: '3d-explainer',
    role: 'Low-poly flat-shaded Three.js explainer with corner HUD counters, extruded map tables, diagrams (3d-kaz upgraded)',
  },
  'story_engine:kurzgesagt': {
    category: 'science-space',
    role: 'Kurzgesagt-style flat-vector space/planet-scale explainer shots with glowing halos and bright label tags',
  },
  'remotion:motion2d': {
    category: '2d-overlays',
    role: 'WordReveal2D, BarChart2D, LineChart2D, ProgressRing2D, Counter2D, KpiCard2D (pop/mono/glow themes + 3D tilt), ChapterCard2D, CalloutCard2D, Stamp2D, NeonStatement2D, SplitScreen2D',
  },
  'video_use:edl': {
    category: 'footage',
    role: 'Audio-first raw footage EDL cutting, 30ms fades, auto-grade, filmstrip+waveform QA',
  },
  'fx.py': {
    category: 'post-fx',
    role: '56 face-tracked/cartoon post-render effects (personal/non-commercial use only)',
  },
};

const VALID_LAYOUTS = new Set(['full', 'split']);

function validatePlan(plan) {
  const errors = [];
  if (!plan || typeof plan !== 'object') {
    return ['Plan must be a JSON object with { mode, beats: [...] }'];
  }
  if (!plan.mode || typeof plan.mode !== 'string') {
    errors.push('Missing string field "mode" (e.g. "pure-documentary", "pure-3d-toon", "multi-engine-hybrid").');
  }
  if (!Array.isArray(plan.beats) || plan.beats.length === 0) {
    errors.push('Missing non-empty array "beats".');
    return errors;
  }
  plan.beats.forEach((b, idx) => {
    const label = `beats[${idx}]`;
    if (!b.engine || !ENGINE_CATALOG[b.engine]) {
      errors.push(`${label}.engine "${b.engine}" is not in ENGINE_CATALOG.`);
    }
    if (!b.layout || !VALID_LAYOUTS.has(b.layout)) {
      errors.push(`${label}.layout must be "full" or "split".`);
    }
    if (b.layout === 'split' && b.captionYPct !== undefined && Math.abs(b.captionYPct - 0.49) > 0.05) {
      errors.push(`${label}.captionYPct should be ~0.49 (on the SplitScreen2D divider) to avoid covering the 3D host face.`);
    }
    if (b.engine === 'map_engine:geo_story' && b.onMapOnly === false) {
      errors.push(`${label}: GeoStory 2D characters must only be used ON maps (never as full/split host replacements).`);
    }
  });
  return errors;
}

const args = process.argv.slice(2);
if (args.includes('--catalog') || args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log(JSON.stringify({ rules: 'AI reads the full story semantically and selects engines by meaning (no keyword matching).', catalog: ENGINE_CATALOG }, null, 2));
  process.exit(0);
}

const valIdx = args.indexOf('--validate');
if (valIdx !== -1) {
  const file = args[valIdx + 1];
  const raw = file && file !== '-' ? fs.readFileSync(file, 'utf8') : fs.readFileSync(0, 'utf8');
  const plan = JSON.parse(raw);
  const errors = validatePlan(plan);
  if (errors.length) {
    console.error(JSON.stringify({ valid: false, errors }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify({ valid: true, mode: plan.mode, beats: plan.beats.length }, null, 2));
  process.exit(0);
}

console.error('Use --catalog to inspect engines or --validate <plan.json> to validate an AI-authored routing plan.');
process.exit(1);
