#!/usr/bin/env node
/**
 * Smart Dynamic Video & Beat Router for insta-short-ai-skill.
 * Decides whether a request needs a single pure style (e.g. doc-only, pixel-only,
 * anatomy-only, map-only, 3d-toon-only) OR a multi-engine hybrid with SplitScreen2D.
 *
 * Usage:
 *   node scripts/route_video.mjs "1914 Sarajevo evidence board documentary"
 *   node scripts/route_video.mjs --style doc "History of Rome"
 *   node scripts/route_video.mjs "Man drinks water, map shows origin, body reacts, 3D host explains"
 */
const args = process.argv.slice(2);
const styleIdx = args.indexOf('--style');
const forcedStyle = styleIdx !== -1 ? args[styleIdx + 1] : null;
const prompt = args
  .filter((_, i) => i !== styleIdx && (styleIdx === -1 || i !== styleIdx + 1))
  .join(' ')
  .trim();

if (!prompt && !forcedStyle) {
  console.log('Usage: node scripts/route_video.mjs [--style auto|hybrid|toon3d|doc|map|anatomy|pixel|lore|infographic|cartoon|cutout|lowpoly] "<topic or script>"');
  process.exit(0);
}

const text = prompt.toLowerCase();
const has = (re) => re.test(text);

const PURE_STYLES = {
  doc: {
    mode: 'pure-documentary',
    engines: ['story_engine:board', 'story_engine:vintage'],
    remotionOverlays: ['ChapterCard2D', 'CalloutCard2D', 'Stamp2D', 'NeonStatement2D'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'Documentary-only mode: renders evidence board / vintage silent-film directly via story_engine.mjs (no forced 3D toon host).',
  },
  pixel: {
    mode: 'pure-pixel-story',
    engines: ['story_engine:pixel'],
    remotionOverlays: ['Captions'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'Pixel-art story mode: renders 384x216 upscaled pixel side-scroller + chiptune via story_engine.mjs pixel.',
  },
  lore: {
    mode: 'pure-detailed-lore',
    engines: ['story_engine:lore'],
    remotionOverlays: ['ChapterCard2D', 'CalloutCard2D'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'Detailed Animation2 biography/lore mode (chibi childhood -> realistic-toon adult).',
  },
  infographic: {
    mode: 'pure-infographic',
    engines: ['story_engine:infographic'],
    remotionOverlays: ['NeonStatement2D', 'CalloutCard2D', 'BarChart2D', 'LineChart2D', 'ProgressRing2D'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'Infographics by Kaz flat-vector mode + Remotion data-viz.',
  },
  cartoon: {
    mode: 'pure-cartoon-eli5',
    engines: ['story_engine:cartoon'],
    remotionOverlays: ['CalloutCard2D', 'Stamp2D'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'ELI5 hand-drawn business/tech cartoon explainer mode.',
  },
  cutout: {
    mode: 'pure-cutout-tales',
    engines: ['story_engine:cutout'],
    remotionOverlays: ['Stamp2D', 'CalloutCard2D'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'GrowKaz parallax cutout storytelling mode.',
  },
  lowpoly: {
    mode: 'pure-lowpoly-3d',
    engines: ['story_engine:lowpoly'],
    remotionOverlays: ['ProgressRing2D', 'Captions'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'Low-poly 3D Kaz explainer mode.',
  },
  anatomy: {
    mode: 'pure-anatomy-3d',
    engines: ['anatomy_engine:zack_3d'],
    remotionOverlays: ['Captions', 'ProgressRing2D'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'Zack D. Films-style 3D medical/body cutaway mode with MakeHuman GLBs + edge-tts.',
  },
  map: {
    mode: 'pure-map',
    engines: ['map_engine:kaz_map', 'map_engine:geo_story'],
    remotionOverlays: ['Captions', 'ProgressRing2D'],
    uses3DHost: false,
    usesSplitScreen: false,
    note: 'Pure animated map mode combining Kaz Map borders/routes + GeoStory 2.5D relief & on-map 2D characters.',
  },
  toon3d: {
    mode: 'pure-3d-toon',
    engines: ['remotion:Character3D', 'remotion:Place'],
    remotionOverlays: ['WordReveal2D', 'PillBadge2D', 'BarChart2D', 'Captions'],
    uses3DHost: true,
    usesSplitScreen: false,
    note: 'Pure 3D toon cartoon Short/film with Character3D, Place/worldKit/vehicleKit, beat rig, and ink outlines.',
  },
};

function routeAuto() {
  const onlyExplicit = has(/\b(only|sirf|pure)\b/);
  const wants3DHost = has(/\b(3d\s*char|3d\s*host|cartoon\s*host|stickman|character3d|mara\s*3d|explain\s*kart|split)\b/);
  const wantsMap = has(/\b(map|country|border|empire|route|war|island|globe|geo|location|origin)\b/);
  const wantsAnatomy = has(/\b(body|organ|blood|bone|joint|stomach|heart|brain|muscle|drink|anatomy|inside|medical|cell)\b/);
  const wantsDoc = has(/\b(documentary|evidence|archive|1914|vintage|silent\s*film|investigation|case|scandal)\b/);
  const wantsPixel = has(/\b(pixel|8-bit|16-bit|chiptune|retro)\b/);
  const wantsLore = has(/\b(biography|lore|childhood|born\s*in|life\s*story)\b/);
  const wantsInfo = has(/\b(infographic|neon\s*card|isometric)\b/);
  const wantsCutout = has(/\b(western|cutout|cowboy|silas|growkaz)\b/);
  const wantsCartoon = has(/\b(eli5|explained\s*like|corkboard)\b/);
  const wantsLowpoly = has(/\b(low-poly|lowpoly|what\s*if)\b/);
  const wantsRawFootage = has(/\b(talking\s*head|raw\s*footage|edl|b-roll|webcam)\b/);

  // Pure single-engine shortcuts when user asks for one specific style without multi-engine signals
  const hits = [wantsMap, wantsAnatomy, wantsDoc, wantsPixel, wantsLore, wantsInfo, wantsCutout, wantsCartoon, wantsLowpoly].filter(Boolean).length;
  if ((onlyExplicit || hits === 1) && !wants3DHost) {
    if (wantsPixel) return PURE_STYLES.pixel;
    if (wantsLore) return PURE_STYLES.lore;
    if (wantsInfo) return PURE_STYLES.infographic;
    if (wantsCutout) return PURE_STYLES.cutout;
    if (wantsCartoon) return PURE_STYLES.cartoon;
    if (wantsLowpoly) return PURE_STYLES.lowpoly;
    if (wantsDoc) return PURE_STYLES.doc;
    if (wantsAnatomy) return PURE_STYLES.anatomy;
    if (wantsMap) return PURE_STYLES.map;
  }
  if (hits === 0 && !wantsRawFootage) return PURE_STYLES.toon3d;

  // Multi-Engine Dynamic Hybrid Plan
  const engines = ['remotion:Character3D', 'remotion:Place'];
  const overlays = ['WordReveal2D', 'Captions'];
  const flow = ['Phase 1: Full 3D Host Intro (Character3D + Place)'];

  if (wantsMap) {
    engines.push('map_engine:kaz_map', 'map_engine:geo_story');
    overlays.push('ProgressRing2D');
    flow.push('-> Transition -> Map Beat (Kaz Map + GeoStory 2D on-map sprites, full or SplitScreen2D top)');
  }
  if (wantsAnatomy) {
    engines.push('anatomy_engine:zack_3d');
    overlays.push('BarChart2D(compact)');
    flow.push('-> Transition -> Anatomy/Action Beat (zack_3d cutaway, full or SplitScreen2D top)');
  }
  if (wantsDoc) {
    engines.push('story_engine:board', 'story_engine:vintage');
    overlays.push('ChapterCard2D', 'CalloutCard2D', 'Stamp2D', 'NeonStatement2D');
    flow.push('-> Transition -> Documentary Beat (evidence board / vintage film + Stamp2D/CalloutCard2D)');
  }
  if (wantsPixel) {
    engines.push('story_engine:pixel');
    flow.push('-> Transition -> Pixel-Art Story Beat');
  }
  if (wantsLore) {
    engines.push('story_engine:lore');
    overlays.push('ChapterCard2D');
    flow.push('-> Transition -> Cel-Vector Lore Flashback');
  }
  if (wantsInfo) {
    engines.push('story_engine:infographic');
    overlays.push('NeonStatement2D');
  }
  if (wantsRawFootage) {
    engines.push('video_use:edl', 'fx.py');
    flow.push('-> Transition -> EDL Cut / Face-Tracked Post-FX Beat');
  }

  flow.push('-> SplitScreen2D (Top: Visual Engine + SAFE_ZONES_SPLIT.topCorner | Bottom: Character3D + SAFE_ZONES_SPLIT.bottomCorner | Divider Captions yPct=0.49)');
  flow.push('-> fade -> Full 3D Host Payoff (golden mood)');

  return {
    mode: 'multi-engine-hybrid',
    engines,
    remotionOverlays: [...new Set(overlays)],
    uses3DHost: true,
    usesSplitScreen: true,
    flow,
  };
}

const result = forcedStyle && forcedStyle !== 'auto' && PURE_STYLES[forcedStyle] ? PURE_STYLES[forcedStyle] : routeAuto();
console.log(JSON.stringify({ prompt, ...result }, null, 2));
