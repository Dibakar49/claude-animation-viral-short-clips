# claude-animation-viral-short-clips (`insta-short-ai-skill`)

A unified AI agent skill for **viral 3D toon Shorts & calm 16:9 storytelling films** built on **Remotion 4 + Three.js / React Three Fiber**, combining:
- **3D Toon Core:** Expressive `Character3D` (`stick` & `sleeved` builds), beat-driven camera rig (`poseAt`), post-process ink outlines, mood lighting, IK props, `worldKit`, and `vehicleKit`.
- **Remotion Timeline & 2D Motion Graphics:** `<TransitionSeries>` (`slide`, `wipe`, `fade`), `<OffthreadVideo>` B-roll, kinetic hooks (`WordReveal2D`), data-viz (`BarChart2D`, `LineChart2D`, `ProgressRing2D`), and `SplitScreen2D` with `SAFE_ZONES_9x16` & `SAFE_ZONES_SPLIT`.
- **Combined Animated Map Engine (`scripts/map_engine.mjs`):** Integrates **Kaz Map** (`scripts/kaz_map/`) + **GeoStory** (`scripts/geo_story/`) with Natural Earth borders, 2.5D relief plates, routes/pins, on-map 2D characters (strictly on maps), and the **4-phase Full 3D → Map → Split-Screen → Full 3D** flow (`DemoMapSplit`).
- **Audio, Post-FX & EDL Cutting:** Deterministic WAV SFX/music (`gen_sfx.mjs`, `gen_track.mjs`, `-14 LUFS` `build_audio.py`), 56 face-tracked/cartoon post-FX (`scripts/fx.py`, personal/non-commercial), and raw-footage EDL cutting (`scripts/video_use/`).

## Install

Clone into your agent's skills directory (`.claude/skills/` or `.agents/skills/`):

```bash
git clone https://github.com/Dibakar49/claude-animation-viral-short-clips.git .claude/skills/insta-short-ai-skill
```

Then install starter dependencies and verify:

```bash
cd .claude/skills/insta-short-ai-skill/templates
npm install
npm run typecheck
npx remotion still src/index.ts DemoMapSplit out/check.jpg --frame=130 --scale=0.5 --gl=angle --timeout=240000
```

Supported coding agents (Antigravity, Claude Code, Codex, Cursor) pick it up automatically for matching tasks, or you can ask for it by name. See [AGENTS.md](AGENTS.md) for quick agent instructions.

## What's inside
- `SKILL.md`: the short version of every rule, and how to start a project from `templates/`.
- `references/`:
  - `direction/`:
    - `camera-and-editing.md`: the beat rig, transitions, long-form vs Short grammar, lens feel, inserts, retention
      beats;
    - `shorts.md`: Shorts from scratch and cut from a long form, captions, sound-off tags;
    - `audio-and-voice.md`: voice-over workflow, music, SFX levels, loudness;
    - `remotion-editing.md`: Remotion `<Series>`, `<Sequence>`, `<OffthreadVideo>` B-roll cuts, and `SUB=4` sync;
    - `motion-and-broll.md`: 2D motion graphics & B-roll craft (spring entrances, Ken Burns, kinetic hooks, stats);
    - `director-and-assets.md`: preflight, intensity 1–5, ElevenLabs VO scripts, `analyze_ref.sh`, and stock sourcing;
    - `post-effects.md`: 56 stackable post-render & talking-head effects (`scripts/fx.py`, `scripts/words.py`);
    - `footage-and-edl.md`: raw footage & B-roll EDL cutting (`scripts/video_use/`: 30 ms fades, auto-grade, waveform QA);
    - `maps-and-split.md`: combined animated maps (`scripts/kaz_map/` + `scripts/geo_story/` + `scripts/map_route/` `city_route`) + 4-phase Full 3D → Map → `SplitScreen2D` → Full 3D flow;
    - `anatomy-and-places.md`: 17 ready 3D `Place` scenes & 84 props (`kit/`), `sheet.mjs` contact sheets, and 3D anatomy cutaways (`scripts/zack_3d/` + `anatomy_engine.mjs`);
    - `documentary-and-story.md`: 9 documentary, space & storytelling engines (`scripts/doc_engines/` + `story_engine.mjs`: `board`, `vintage`, `lore`, `pixel`, `infographic`, `cartoon`, `cutout`, `lowpoly`, `kurzgesagt`);
  - `visuals/`:
    - `look-and-ink.md`: the ink outline, grade, act-to-light recipes, warm/cool color, shadows, night, blacks, aerial
      perspective, DOF;
    - `characters.md`: one character family, form shading, 3/4 heads, character ink, acting, likeness;
    - `sets-and-materials.md`: painted textures and per-material recipes, set dressing, real scale, sky, sea, weather;
  - `pipeline/`:
    - `production.md`: plan-first workflow, gates, budget, privacy;
    - `flicker-and-determinism.md`: every flicker cause found, its fix, how to hunt the next one;
    - `render-and-qa.md`: render recipe, motion blur, the GPU lock, QA tools and thresholds.
- `templates/`: a Remotion 4 starter with the post chain (ink, grade, bloom, DOF), toon and painted materials, moods,
  cast lights, the shadow PCF patch, the beat camera rig and shot presets, arm IK, captions, a thick-liquid material,
  motion blur, the word-anchored planner `plan/plan_src.py`, demo compositions (including `DemoHybrid`), `@remotion/transitions`,
  native 2D motion graphics/B-roll (`core/motion2d.tsx`), unified barrel (`src/insta-short-ai/index.ts`), and a character system with one family
  and three example characters (adult, kid, elder) to adapt.
- `scripts/` (Python 3 + numpy + ffmpeg, Node.js, Bash):
  - `flicker.py VIDEO`: one-frame spikes and the broken-render-tab stride test (exit code 3 on a stride pattern);
  - `analyze_pacing.py VIDEO`: beats/min, % still, % fast, hard cuts, mean L\*;
  - `gpu_lock.py -- <render command>`: one render on the GPU at a time;
  - `build_audio.py --vo ... --out ...`: automated VO joining, gap tightening, music sidechain ducking, SFX mixing, and two-pass `-14 LUFS` mastering;
  - `gen_sfx.mjs` & `gen_track.mjs`: deterministic 16-bit WAV SFX kit (`whoosh`, `pop`, `tick`, `bass`, `pad`) and 120-BPM `track.wav`;
  - `preflight.sh`, `analyze_ref.sh`, `create_env.sh`, `normalize_env.py`: environment check, 15 s reference breakdown, and safe gitignored `.env` key setup;
  - `fx.py` & `words.py` (+ `fx_requirements.txt`, `models/`, `fonts/`): 56 face-tracked/behind-head post-render & talking-head effects + Whisper word timestamps (PolyForm Noncommercial 1.0.0 — see `THIRD_PARTY_NOTICES.md`);
  - `video_use/` (`render.py`, `grade.py`, `pack_transcripts.py`, `timeline_view.py`, `transcribe.py`, `transcribe_batch.py`): audio-first EDL cutting, 30 ms fades, auto-grade, and filmstrip+waveform boundary QA (MIT);
  - `kaz_map/` (`scripts/render.mjs`, `georef.mjs`, `autoalign.py`, `engine/`, `rights/`): animated satellite/border maps, pins, routes, and blueprint/section cutaways (see `scripts/kaz_map/rights/OWNERSHIP_AND_RIGHTS.txt`);
  - `geo_story/` (`engine/geo/`, `engine/geostory/`, `engine/characters/`): 2.5D tilted relief plates, historical polygon clipping, and on-map 2D character sprites (strictly for on-map animations, while `Character3D` handles full/split shots);
  - `map_engine.mjs`: unified CLI combining `kaz_map` + `geo_story` + `map_route` (`city_route` 3D white-city routes) into MP4s;
  - `zack_3d/` + `anatomy_engine.mjs`: 3D anatomy & medical cutaway engine (`anatomy.js`, CC0 MakeHuman GLBs, `edge-tts` word sync, `/usr/bin/google-chrome` fallback);
  - `doc_engines/` + `story_engine.mjs`: 9 documentary, space & storytelling engines (`board`, `vintage`, `lore`, `pixel`, `infographic`, `cartoon`, `cutout`, `lowpoly`, `kurzgesagt` + master prompts);
  - `route_video.mjs`: smart dynamic router (automatically selects pure single-style mode vs multi-engine hybrid);
  - `sheet.mjs`: single-bundle Remotion contact sheet generator;
  - `requirements.txt`: Python dependencies (`numpy`).

## Unified 7-in-1 Execution Order (Stage 1 → Stage 7)
Every video follows this exact sequence so all 7 integrated skills feed into each other cleanly:

1. **Stage 1 — Prep & Plan (`mattypark` + `insta-short-ai`):** `scripts/preflight.sh` → optional `scripts/analyze_ref.sh` → VO timings → `plan/plan_src.py` generates `src/plan.gen.ts` & `PLAN.md`.
2. **Stage 2 — Raw Footage, Maps & B-Roll (`video-use` + `kaz_map` + `geo_story`):** `scripts/video_use/{pack_transcripts,grade,render}.py` cleans/trims clips, and `scripts/kaz_map/scripts/render.mjs` or `scripts/geo_story/engine/` renders animated satellite/relief/border maps (and on-map 2D characters) when the story uses geography → `public/broll/`.
3. **Stage 3 — Audio & Deterministic SFX (`claude-remotion` + `insta-short-ai`):** `scripts/gen_sfx.mjs` & `gen_track.mjs` → `scripts/build_audio.py` outputs `-14 LUFS` `public/audio/master.wav`.
4. **Stage 4 — Remotion Timeline & 3D Core (`remotion-dev` + `insta-short-ai`):** `<TransitionSeries>`/`<Series>`/`<Sequence>` + `<View>`, `Character3D`, `worldKit`, `vehicleKit`, per-shot `poseAt`, and all-white `Captions` (`70%` height).
5. **Stage 5 — 2D Motion Graphics & Data-Viz (`claude-remotion` + `iart-ai`):** `core/motion2d.tsx` (`WordReveal2D`, `Counter2D`, `BarChart2D`, `LineChart2D`, `ProgressRing2D`, `PillBadge2D`, `BRollCard`) inside `SAFE_ZONES_9x16` → `npm run typecheck` → Remotion render (`--gl=angle`) → `out/base.mp4`.
6. **Stage 6 — Key-Beat Post-FX (`claude-video-effects`):** `scripts/fx.py` (`--cartoon` for 3D renders, face-tracking for talking-head MP4s) + `words.py` (`--still` check first, non-commercial license) → `out/final_fx.mp4`.
7. **Stage 7 — Multi-Tool QA (`insta-short-ai` + `video-use`):** `scripts/flicker.py`, `scripts/analyze_pacing.py`, 2 fps contact sheet, and `scripts/video_use/timeline_view.py` (cut-boundary filmstrip + waveform check).

## What you need
- Node.js for the Remotion starter (`npm install` inside the copied `templates/`). WebGL renders need `--gl=angle` (pass `--browser-executable=/usr/bin/google-chrome` on Linux if Chrome Headless Shell lacks WebGL).
- ffmpeg + ffprobe on PATH (motion blur averaging, muxing, loudness, contact sheets, EDL cutting).
- Python 3 with `numpy` (`scripts/requirements.txt`) for QA/audio, plus `scripts/fx_requirements.txt` (`opencv-python`, `pillow`, `mediapipe`) and `faster-whisper` when using `fx.py` / `words.py`.
- A text-to-speech service with word timings if you want narrated videos (any provider; the workflow is generic).
- Music you hold a license for.

**Licenses:** Remotion is not MIT: it is free for individuals and companies of up to 3 people; larger companies need a
Remotion Company License (remotion.dev/license). This MIT license covers only this skill's own files. Fonts in
templates/public/fonts/ are under the SIL OFL 1.1. Third-party code: see THIRD_PARTY_NOTICES.md.

## A first prompt
```
Using the insta-short-ai-skill skill, start a new Short from templates/, render the demo, then plan a 30 s Short from my
VO in vo/. Show me the plan, then a look-dev sheet, then build and render it with motion blur and run the QA.
Stop after each step.
```

For a target look, provide 5-10 frames from videos you like, for private analysis only: measure light, color and
pacing, but don't copy their characters, designs, sets or other distinctive elements. Keep the frames outside the
project and its git repo, and never ship or publish them.

## Honest note
This is a starting point, not a finished pipeline. Your taste, your characters and your channel will need their own
rules: add them on top as you review renders, the same way these were written. Design your own character family by
changing the overrides in `templates/src/insta-short-ai/char/`.

## License
MIT, see [LICENSE](LICENSE). Remotion is not MIT: it is free for individuals and companies of up to 3 people; larger
companies need a Remotion Company License (remotion.dev/license). This MIT license covers only this skill's own files.
Fonts in templates/public/fonts/ are under the SIL OFL 1.1. Third-party code: see THIRD_PARTY_NOTICES.md.
