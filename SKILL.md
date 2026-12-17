---
name: insta-short-ai-skill
description: Toon-shaded 3D cartoon videos + 2D motion graphics and B-roll editing in Remotion + React Three Fiber, for vertical Shorts and calm 16:9 films. Covers beat-driven 3D camera work, post-process ink lines, color grading, Remotion timeline/cuts (<Series>/<Sequence>/OffthreadVideo), 2D kinetic hooks/B-roll cards, flicker hunting, deterministic multi-tab rendering, motion blur, captions, sound and QA, with a ready starter project. Use it to create or edit any 3D cartoon or hybrid 3D+2D Remotion video, or when a render flickers, shimmers, shows broken outlines or changes between runs.
---

# insta-short-ai-skill: toon-shaded 3D Shorts and long-form videos in Remotion

A field guide distilled from building 3D cartoon Shorts and long-form films in Remotion + three.js / React Three Fiber
(R3F). Every rule below came from a render that was rejected. Deeper notes live in `references/`:

- **Direction (`references/direction/`):**
  - [camera-and-editing.md](references/direction/camera-and-editing.md): the beat rig, transitions, long-form vs Short grammar,
    vertical reframing
  - [shorts.md](references/direction/shorts.md): Shorts from scratch and Shorts cut from a long form, captions, sound-off
    readability
  - [audio-and-voice.md](references/direction/audio-and-voice.md): voice-over workflow, music, SFX levels, loudness
  - [remotion-editing.md](references/direction/remotion-editing.md): Remotion timeline primitives (`<Series>`, `<Sequence>`), B-roll video clips (`<OffthreadVideo>`), cuts, and `SUB=4` motion-blur sync
  - [motion-and-broll.md](references/direction/motion-and-broll.md): 2D motion graphics & B-roll craft (no linear easing, multi-property spring entrances, Ken Burns, `core/motion2d.tsx`, and conflict rules)
  - [director-and-assets.md](references/direction/director-and-assets.md): preflight, intensity 1–5, ElevenLabs VO scripting, `analyze_ref.sh` reference breakdown, and `.env` stock asset sourcing
  - [post-effects.md](references/direction/post-effects.md): 57 stackable commercial-safe post-render effects (`scripts/fx.py`, `scripts/words.py`, `--cartoon` anchor, `behind: true` occlusion, `broll-split`, glass widgets, stamps, orbits)
  - [footage-and-edl.md](references/direction/footage-and-edl.md): raw footage & B-roll EDL cutting (`scripts/video_use/`: 30 ms boundary fades, auto-grade, packed transcripts, filmstrip+waveform QA)
  - [maps-and-split.md](references/direction/maps-and-split.md): combined animated maps (`scripts/kaz_map/` satellite/borders + `scripts/geo_story/` 2.5D relief plates & on-map 2D characters) + 4-phase Full 3D → Map → `SplitScreen2D` → Full 3D flow (`DemoMapSplit`)
  - [anatomy-and-places.md](references/direction/anatomy-and-places.md): 15 drop-in 3D `Place` environments & 84 props (`kit/`), `LedCounter`, and `scripts/sheet.mjs` contact sheets
  - [reference-edits.md](references/direction/reference-edits.md): 5-layer reference data extraction protocol, R01–R10 craft rules, and R09 phone-size editing review
  - [v2-director-systems.md](references/direction/v2-director-systems.md): V2 cross-engine color/lighting profiles, cinematography, editing decision system, LOD, sound design, and central director flow
  - [documentary-and-story.md](references/direction/documentary-and-story.md): documentary, space & storytelling engines (`scripts/doc_engines/` + `scripts/story_engine.mjs`: `board`, `vintage`, `pixel`, `lowpoly`, `kurzgesagt`, `motion_cards`) + `DemoDocSplit`
- **Visuals (`references/visuals/`):**
  - [look-and-ink.md](references/visuals/look-and-ink.md): grade, lights, the post-process ink outline, materials, numbers that
    worked
  - [characters.md](references/visuals/characters.md): one character family, form shading, 3/4 heads, character ink, acting
  - [sets-and-materials.md](references/visuals/sets-and-materials.md): painted textures, per-material recipes, set dressing,
    real scale, sky, sea and weather
- **Pipeline (`references/pipeline/`):**
  - [production.md](references/pipeline/production.md): plan-first workflow, gates, contracts, working with sub-agents and
    budgets, privacy
  - [flicker-and-determinism.md](references/pipeline/flicker-and-determinism.md): every flicker cause found, its fix, how to hunt
    the next one
  - [render-and-qa.md](references/pipeline/render-and-qa.md): render recipe, motion blur, the GPU lock, QA tools and thresholds

`scripts/` (Python 3 + numpy + ffmpeg, plus Node.js SFX generators): `flicker.py` (one-frame spikes + broken-tab stride test),
`analyze_pacing.py` (beats/min, % still, % fast, hard cuts, mean L*), `gpu_lock.py` (one render on the GPU at a time),
`build_audio.py` (join VO turns, tighten gaps, sidechain music ducking, SFX mix, two-pass `-14 LUFS` loudnorm),
`gen_sfx.mjs` & `gen_track.mjs` (deterministic 16-bit WAV SFX kit `whoosh/pop/tick/bass/pad` and 120-BPM `track.wav` — zero external downloads),
`preflight.sh`, `analyze_ref.sh`, `create_env.sh`, `normalize_env.py` (environment check, full-length reference breakdown, safe `.env` setup),
`fx.py` & `words.py` (57 commercial-safe deterministic post-render effects + Whisper word/WPM/pause timestamps with `--format turns`, `--srt`, `--vtt`),
`video_use/` (`render.py`, `grade.py`, `pack_transcripts.py`, `timeline_view.py`, `transcribe.py`, `transcribe_batch.py` — audio-first EDL cutting, 30 ms fades, auto-grade, waveform+filmstrip QA),
`kaz_map/` (Kaz Map Animation engine + Natural Earth borders + `render.mjs`, `georef.mjs`, `autoalign.py` — satellite maps, borders, pins, routes, blueprint/section cutaways),
`geo_story/` (GeoStory 2.5D relief map plates `engine/geo/`, `mapfx.py`/`scene.py` `engine/geostory/`, and on-map 2D character sprites `engine/characters/make_sprites.js` — use 2D sprites strictly ON maps while keeping `Character3D` for full/split character shots),
`map_engine.mjs` (unified CLI combining `kaz_map` + `geo_story` + `map_route` 3D city routes into `hybrid` / `city_route` MP4s),
`doc_engines/` + `story_engine.mjs` (documentary, space & storytelling engines: `board`, `vintage`, `pixel`, `lowpoly`, `kurzgesagt`, `motion_cards` + 3 master prompt PDFs),
`route_video.mjs` (AI capability catalog `--catalog` & plan validator `--validate`: AI reads the story semantically, never keyword-matched),
`sheet.mjs` (single-bundle multi-still contact sheet generator).

## Reference-led direction
Choose the palette from the shot and its reference. Start with warm paper or charcoal, natural surface colors and one restrained accent for the focal point. Use value contrast, spacing and directional light to separate layers. Keep electric cyan, lime and saturated violet for subjects that call for them. Check chart labels, archive inserts and 3D skin tones together before rendering.
Read [the ten reference studies](references/direction/reference-edits.md) before planning shots. For a new clip run `bash scripts/analyze_ref.sh video.mp4` and inspect every page, with denser sampling around transitions. Compare the old and new edits at equal size. Record what changed, when, and how to verify it. Apply the R09 [editing review](references/direction/reference-edits.md#apply-the-lesson-to-any-shot) across maps, character shots, footage and graphics. Compare the same moment at phone size and carry the stronger edit into the finished timeline. Treat the 3D pacing numbers below as a starting point for moving toon shots only. Maps and evidence need holds. Footage montages can use motivated hard cuts.

## 0. Start every new project from `templates/`
`templates/` is a Remotion 4 starter with the whole look already wired. **NEVER edit `templates/`, `scripts/`, `references/`, `fonts/`, `models/`, or `SKILL.md` when making a video** — always copy `templates/` into a dedicated `projects/<video-name>/` folder first and work strictly inside that project folder (`plan/plan_src.py`, `src/Root.tsx` + scene TSX, `public/broll/`, `public/audio/`, `out/`). For a new project:
1. Copy the contents of `templates/` into the new project folder and run `npm install` (the one install this skill
   asks for; on the first render Remotion itself also downloads its Chrome Headless Shell, ~130 MB).
2. Render the demo still first: `npx remotion still src/index.ts Demo out/demo.jpg --scale=0.5 --gl=angle
   --timeout=240000`. Look at the `DemoHero`, `DemoWide` and `Demo-<mood>` compositions before building a set, so you
   know the baseline.
3. Build on it; don't rebuild what is there:
   - the post chain (ink, grade, bloom, DOF), toon and painted materials, moods (`day`, `dusk`, `night`, `cold`, `lamp`, `golden`, plus V2 profiles `vibrant`, `warmStory`, `coolDoc`, `tealOrange`, `historicalFaded`, `scientificClean`, `neonCity`, `rainyDay` via `moodOf()`), per-character cast lights and the shadow PCF patch;
   - the beat camera rig (`aim`, `poseAt` with `SWOOP`/`ZOOM_PUNCH`/`SLOWPUSH`/`RACK`/curved `to` paths, shot presets in `core/shots.ts`: `heroLow`, `medium`, `closeUp`, `wide`, `interiorPOV`, `overShoulder`, `twoShot`, `highOverview`, `birdEye`, `lowTrack`, `dutchHero`, `whipStart`, `macroProp`, `dollyIn`, `dollyOut`, `orbitShot`, `craneReveal`, `topDown`);
   - universal dynamic builders (`core/worldKit.tsx`: `BuildingFacade`, `RoomShell`, `RoadSegment`, `RailTrack`, `TrafficSign`, `FlipCounter`, `CrowdGroup`, `ContactShadow`; `core/vehicleKit.tsx`: `Vehicle`, `VehicleInterior`; `core/fx.tsx`: `SteamPuffs`, `SmokePlume`, `DustMotes`);
   - IK (`solveArm`, `handWorld`, `holdInFront`) for props held in the hand;
   - all-white captions; a thick-liquid material (`core/liquid.tsx`);
   - native 2D motion graphics, data-viz charts & B-roll (`core/motion2d.tsx`: `Entrance2D`, `Exit2D`, `WordReveal2D`, `Counter2D`, `BarChart2D`, `LineChart2D`, `ProgressRing2D`, `SplitScreen2D`, `KenBurns2D`, `BRollCard`, `CutawayWipe`, `BgMesh2D`, `Grade2D`, `Vignette2D`, `Spark2D`, `Parallax2D`, `Typewriter2D`, `PillBadge2D`) and `@remotion/transitions` (`TransitionSeries`, `slide`, `fade`, `wipe`), all re-exported from `src/insta-short-ai/index.ts`;
   - motion blur (`DemoMoveSub` + ffmpeg `tmix`, render-and-qa.md); the word-anchored planner `plan/plan_src.py` (generates `SHOTS`, `BEATS`, `WORDS`, `PLAN.md`);
   - a finished character system, `src/insta-short-ai/char/Character3D.tsx`, defaulting to the viral hybrid `"stick"` limb mode (`char/family.ts`: thin dark curved limbs, bigger expressive head, detailed torso outfits, `angry` purple tint + `SteamPuffs`, `sunglasses`, `seatbelt`) with `"sleeved"` 3D limbs available via `build.limbStyle = "sleeved"`. `DemoCast` shows the cast; `DemoViral` and `DemoViralPOV` showcase the viral hybrid + `worldKit` + `vehicleKit` pipeline.

For a target look, provide 5-10 frames from videos you like, for private analysis only: measure light, color and
pacing, but don't copy their characters, designs, sets or other distinctive elements. Keep the frames outside the
project and its git repo, and never ship or publish them.

## 0B. Chronological Execution Order (Stage 1 → Stage 7, 16 Capabilities)
Run every video in this exact order so each stage feeds the next cleanly with zero conflicts:

| Stage | Skill Source | What Runs | Output → Next Stage |
|---|---|---|---|
| **1. Prep & Plan** | `mattypark` + `insta-short-ai` | `preflight.sh`, AI semantic routing (`route_video.mjs --catalog` / `--validate`), optional `analyze_ref.sh`, VO word timings → `plan/plan_src.py` | `src/plan.gen.ts`, `PLAN.md` |
| **2. Footage, Maps & Doc** | `video-use` + `map_engine` + `story_engine` | `video_use/` EDL clips + `map_engine.mjs` (`kaz_map`, `geo_story`, `city_route`) + `story_engine.mjs` (`board`, `vintage`, `pixel`, `lowpoly`, `kurzgesagt`, `motion_cards`, `fit`) only for beats that need them | Clean clips in `public/broll/` |
| **3. Audio & SFX** | `claude-remotion` + `insta-short-ai` | `gen_sfx.mjs` / `gen_track.mjs` → `build_audio.py` | `public/audio/master.wav` (`-14 LUFS`) |
| **4. 3D + Timeline** | `remotion-dev` + `insta-short-ai` | `<TransitionSeries>`/`<Sequence>` + `<View>`, `Character3D`, per-shot `poseAt`, `Captions` | Base 3D+timeline TSX |
| **5. 2D & Data-Viz** | `claude-remotion` + `iart-ai` | `motion2d.tsx` (`WordReveal2D`, `BarChart2D`, `LineChart2D`, `ProgressRing2D`, `BRollCard`) in `SAFE_ZONES_9x16` → `typecheck` → Remotion render (`--gl=angle`) | `out/base.mp4` |
| **6. Key-Beat Post-FX** | `fx.py` + `words.py` | `scripts/fx.py` (`--cartoon` for 3D, `behind: true` occlusion) + `words.py`, `--still` check first | `out/final_fx.mp4` |
| **7. Final QA** | `insta-short-ai` + `video-use` | `flicker.py`, `analyze_pacing.py`, 2 fps contact sheet, `timeline_view.py` | Verified final MP4 |

Always keep dialogue on `Captions` (all-white, 70% height in full-screen, `yPct={0.49}` on the divider in `SplitScreen2D`, no pop/scale) and never layer procedural grain over 3D `<View>` scenes.

## 0C. AI Semantic Beat-to-Engine Router (Never Hardcode or Keyword-Match)
Never copy demo subjects (`DemoMapSplit`, `DemoDocSplit`, `DemoTripleHybrid` are layout patterns only) and **never route by brittle keywords**. As the AI director, read the user's full story/script semantically (run `node scripts/route_video.mjs --catalog` if needed, and validate your plan with `--validate`), then choose **by meaning and exact count needed** (1 engine if 1 fits, 2 if 2 fit, 3+ or all if the story genuinely needs them):
- **Pure Single-Style Mode:** When the user wants *only* documentary (`board`/`vintage`), *only* pixel art (`pixel`), *only* space/lowpoly (`kurzgesagt`/`lowpoly`), *only* maps, or *only* 3D toon, run that chosen engine directly without forcing unrelated engines.
- **Multi-Engine Hybrid Mode:** When the story's meaning spans multiple visual worlds, combine only the needed engines per beat via `<TransitionSeries>` + `SplitScreen2D`:

| What the Script Beat Explains | Engine / Kit Selected | Layout & Rules |
|---|---|---|
| Host intro, story, dialogue, reaction, everyday/sci-fi/industrial scene | `Character3D` + 15 `Place` scenes (`Lab`, `LivingRoom`, `Market`, `Farm`, `PowerPlant`, `DeepSea`, `Space`, etc.) + 84 `props/` + `worldKit` / `vehicleKit` | Full-screen `<View>` (or bottom 50% of `SplitScreen2D` using `aimSplit(from, HEAD)` so the head & torso stay centered) |
| Country, border, empire, route, trade origin, pin, or city street route | `scripts/map_engine.mjs` (`kaz_map` + `geo_story` relief plates + `city_route` 3D white city) | Full-screen `BRollCard` or top 50% of `SplitScreen2D`; keep GeoStory 2D sprites strictly ON maps |
| Stats, percentages, trends, KPI card montages, kinetic hooks | `motion2d.tsx` (`WordReveal2D`, `BarChart2D`, `LineChart2D`, `ProgressRing2D`, `Counter2D`, `KpiCard2D` in `pop`/`mono`/`glow` themes) | `SAFE_ZONES_9x16` in full-screen; `compact` + `SAFE_ZONES_SPLIT` in `SplitScreen2D` |
| Real talking-head / stock footage / key-beat effects | `scripts/video_use/` EDL cutter + `scripts/fx.py` (commercial-safe) | `BRollCard` / `TransitionSeries` (`slide`, `wipe`, `fade`) |
| Documentary evidence board, vintage flashback, pixel art, space/planet scale, low-poly 3D | `scripts/story_engine.mjs` (`board`, `vintage`, `pixel`, `lowpoly`, `kurzgesagt`, `motion_cards`) | Full-screen `BRollCard` or top 50% of `SplitScreen2D` (`DemoDocSplit`) |

### Generate and validate the same plan
- Activate the project Python environment before preflight (`source .venv/bin/activate` when installed here). Missing required tools return a nonzero status. A missing optional `.env` is informational.
- In the project copy of `plan/plan_src.py`, set the word anchors, `MODE`, `DEFAULT_ROUTE` and any `SHOT_ROUTES` overrides after reading the story. Use the mode and engine IDs from `node scripts/route_video.mjs --catalog`. The starter defaults to full-screen 3D. Use `multi-engine-hybrid` for mixed styles.
- Run `python3 plan/plan_src.py vo/timings.json` in the project. Flat `*.words.json` transcripts also work. They default to turn 1. Beat routes follow the spoken anchor before the camera lead. Use explicit `BEATS` for required transitions.
- From the skill root run `node scripts/route_video.mjs --validate /path/to/project/plan.json`. Use the validated routes when composing the timeline.

### Execution Order by Engine Count (What Runs When)
Every video runs the **Always-On Core** (Stage 1 Plan → Stage 3 `-14 LUFS` Audio → Stage 4 Timeline & `Captions` → Stage 5 `typecheck` & `--gl=angle` Render → Stage 7 QA):
- **1 Engine (Pure Mode):** Stage 1 → run that 1 engine (`Character3D`+`Place`, OR `story_engine`, OR `map_engine`, OR `video_use`) → Stage 3 Audio → Stage 5 `typecheck` & Render → Stage 7 QA.
- **2 Engines (e.g. `Character3D` + Map / Doc):** Stage 1 Plan → Stage 2 render the external clip into `public/broll/` → Stage 3 Audio → Stage 4 `<TransitionSeries>` + `SplitScreen2D` (`Character3D` + `BRollCard`) → Stage 5 `SAFE_ZONES_SPLIT` HUD + `typecheck` & Render → Stage 7 QA.
- **3+ or All Engines (Full Hybrid):** Stage 1 Plan (`route_video.mjs --validate`) → Stage 2 generate needed `public/broll/` clips (`video_use` → `map_engine` → `story_engine` + `fit`) → Stage 3 `-14 LUFS` Audio → Stage 4 Remotion `<TransitionSeries>` + `SplitScreen2D` → Stage 5 `motion2d` Overlays (`WordReveal2D`, `BarChart2D`, `Stamp2D`, `CalloutCard2D`, `NeonStatement2D`) + `typecheck` & Render → Stage 6 optional `fx.py` → Stage 7 QA (`sheet.mjs`, `flicker.py`, `analyze_pacing.py`).

## 1. Two grammars: pick the right one
**Shorts (vertical), the viral 3D cartoon cadence** (measured on a sample of popular 3D cartoon Shorts):
- **There are no cuts, there are camera beats.** About **56 beats/min** (range 45–66), a new framing every ~0.86 s,
  hard cuts ≈ 0 per video. The move *is* the transition: dolly, orbit, crane, whip, push-through, dissolve for time
  jumps.
- **The camera is never still:** ~5% still frames, ~34% fast-motion frames. Between moves the camera keeps drifting at
  about a third of peak speed. Moves last ~19 frames with a symmetric ease-in-out and start ~6 frames before their
  word.
- Pushes in outnumber pulls out about 2:1. Small rolls inside orbits. Shake only on a comic impact.
- The key object is on screen in the first 2 s. The pace is fastest in the first 40% and ~25% calmer for the payoff;
  the explanation gets the longest, calmest holds.
- **Sentence starts land on a beat** (~68%). Moves follow clauses, not every word.

**Long form (16:9), a calm film:** the Shorts cadence on a long film reads as cheap and tiring.
- **Hold each framing ~3–6 s** (inserts such as a clock, phone or calendar ≥ 2 s), cut with classic coverage (master →
  medium → close, reverses, keep the 180° line). No orbits, swings, whips, hand-held drift, decorative moves, or
  inserts that cut away and straight back.
- **A few zooms:** a slow eased push across a whole hold on about 1 framing in 3, 0.06–0.14 of the lens-to-subject
  distance.
- **No burned-in captions** in long form (ship an SRT). Held frames are perfectly still (drift 0): see section 5.

## 2. Plan first, never type a time
- Get word timings for the final voice-over (TTS alignment or forced alignment). Write a small `plan_src.py` that
  anchors every setup and beat to `(turn, "phrase", occurrence)` and generates `plan.json` + the TS module your
  composition imports (the starter `plan/plan_src.py` does this for shots, captions and tags; add beats and a readable
  `PLAN.md` as you grow it). To move a beat, edit the source and re-run.
- Print the stats every run: beats/min, longest holds and where, hard cuts, sentence starts on a beat, an estimate of
  fast-motion share. **Targets for Shorts: 56 ± 4 beats/min, ≤ 35% fast frames, ≈ 0 hard cuts.** Planning ~10% more
  beats than the target helps: small moves on flat frames don't register on the analyzer.
- Light follows the acts: give every act its own light and palette (dusk, night, a cold interior, or a golden payoff).
- Put sound-off tags in the plan (section 7). Work in gates: plan → STOP → look-dev stills → STOP → pilot/Short →
  STOP.

## 3. Look: crisp, not milky
Haze, wide bloom, heavy depth of field, grain and lifted blacks read as cheap. Target:
- a clear key light with definite shadows; heads with a lit and a shadow side (never flat white);
- a clean palette per act with controlled saturation; bloom only on practical light cores; mild DOF; **no grain**;
- bright day frames, **mean L\* ≈ 50–54**; slightly lifted, tinted blacks are fine for a Short, true black ink on top;
- **premium pass**: stronger key and rim, less ambient, a fresnel rim term in the toon material, soft halation on
  highlights; outdoors, aerial haze and sun rays **in the distance only** (haze on the subject washed the opening
  out). Eye-check the first second after every light change.
- Unlit colors > 1.0 burn to cream in the grade: keep emissive cores ≤ 1.0–1.2 and saturated.
- **Ink outlines in post**, not inverted hulls on everything: depth + normal + object-id edges; ink ≥ 2.5% of the
  frame, colored per mood, never neutral black. Characters get heavier ink than the set. Settings in look-and-ink.md.
- Warm against cool in every frame, no monochrome washes, no stacked shade tints; shadows colored, never gray; night
  is luminous ultramarine, not murky (numbers in look-and-ink.md).
- Painted textures (texture energy ≥ 0.45, but flat surfaces quiet so they don't read as dirt), ≥ 12 props in every
  framing, real scale, toy-like props (sets-and-materials.md).
- Characters: one written-down character family, lit and shadow side, 3/4 heads, always acting, never a real person's
  likeness (characters.md).

## 4. Physical plausibility (check every framing)
- Hands and arms vs blankets, tables, laptops, books, mugs; doors vs heads; bodies vs beds, walls, chairs; walks go
  through open doorways. If a pose can't avoid it, change the pose, blocking, prop size or framing.
- Props at real scale (a book ≈ 0.6 × head width), held IN the hand with two-bone IK to a world target, never
  floating.
- A floating UI panel is anchored to something (a desk, a wall, a prop); never alone in the air.
- Named actions are shown and readable: if the voice says someone lifts, opens or climbs something, show the whole
  action.
- The camera is never inside geometry (check the whole move, not only the keys), never above a missing ceiling, never
  beyond a set edge (an interior must never show sky). Nothing sits where a character's head overhangs its shoulders.
- Moves between distant framings must stay framed the whole way (no empty sky mid-move): pan from one position or
  route the move past something.

## 5. Flicker: the causes found, and the rule behind each fix
1. **Per-tab state.** Remotion renders with several browser tabs; any three.js state initialized once per tab differs
   between tabs. **Every frame must be a pure function of the frame number**: no `Math.random`, `Date`,
   `performance.now`, no one-time-initialized objects whose state changes later, no caches keyed by `Object3D.id`,
   nothing mutated only on some frames. Example: a shadow camera whose projection was computed once → recompute and
   call `updateProjectionMatrix()` every render.
2. **GPU overload.** Three renders in parallel × concurrency 8 lost GL state: every 8th frame went dark. **One render
   on the GPU at a time** (a lock, see render-and-qa.md); concurrency ≤ 8 for finals, ≤ 3 for tests.
3. **Camera drift** makes screen-space ink and bloom crawl on fine detail → long-form held frames are perfectly still;
   Shorts move but use motion blur.
4. **Dotted ink**: double-sided wavy planes (curtains) → one flat normal per double-sided mesh in the normal pass;
   object boundaries → object-id edges; sub-pixel sticks → skip ink below a projected thickness; grazing planes → turn
   off the one-sided depth-jump test; animated grain or ink wobble → 0.
5. **Z-fighting**: coplanar overlapping boxes (wall corners from two boxes sharing a face, ground slabs whose tops
   meet) → offset ≥ 1 cm, start the second wall behind the first; decals ≥ 3–4 mm proud; live mirrors off when unused.
   Bars and frames must only touch, never overlap (overlaps inked a flickering black blob).
6. **Shadow crawl**: snap the shadow box to whole shadow texels and quantize its size; patch three's screen-locked PCF
   dither (it crawls under any camera move).
7. **Memory**: a per-object material cache grew every shot → the browser ran out of memory. Bound every cache.
8. **Strobing**: fast periodic motion (anything cycling at ~4 Hz) and very fast lens moves read as flicker even with
   motion blur: cycles ≤ ~2 Hz, big moves ≥ ~0.85 s.
Hunt the next one with `scripts/flicker.py`, then crop the region over 3 frames (flicker-and-determinism.md).

## 6. Render and QA (summary; recipe in render-and-qa.md)
- WebGL in headless Chrome: `--gl=angle`, a long `--timeout` (240 s), one render process, one bundle per project
  (bundles copy `public/`: clean up old ones you created, watch the disk).
- **Motion blur on every Short:** render 4 sub-frames per frame across a 180° shutter at 4× fps, average with ffmpeg
  `tmix`, keep every 4th frame. Captions are keyed to the output frame, so they stay sharp.
- QA on every render: `flicker.py` (spikes from whips or lightning are fine; trace the rest), `analyze_pacing.py`
  (beats/min, % still, % fast, cuts, L\*), a 2 fps contact sheet eye-checked for interpenetration and empty frames,
  loudness, and a **muted** read of the sheet: does the story read without sound?

## 7. Shorts specifics (more in shorts.md)
- **Captions:** 1–2 lowercase words, swapped exactly on word onsets (2 frames early), no pop or scale, centered at
  **70% height**, a heavy geometric sans, **≥ 90 px at 1080 wide**, a heavy dark outline, every word white (an accent
  color is optional). Spoken punctuation kept.
- **Sound-off readability:** viewers scroll muted. Put the story in the picture with 1–3 word tags painted on the key
  objects (a year, a price, a label), bold, large, high contrast, **unlit** so the light can't wash them out.
- **Vertical framing:** subject in the upper part (faces at 30–45% height) so captions at 70% never cover faces.
- **Per-shot rig & no HUD overlap:** scope `poseAt(shot.cam, shotBeats, shot.t, t)` per shot (never accumulate beats across shots) and place 2D HUD/stat cards only in `SAFE_ZONES_9x16.topHud` (`top: 180`) or `SAFE_ZONES_9x16.bottomHud` (`top: 1480`, below captions) — never over the hero (`30–65%`) or 3D `<Label>` signs.
- **Zoom levels:** the push inside a hold ~3%/s, on a set change ~12% (7% or 30% read as too busy).
- The picture ends ~0.7 s after the last word.

## 8. Audio (more in audio-and-voice.md)
- Music bed ~14 dB under the speech (long-form edits ~20+ dB), a −3 dB duck under the voice, faded at the end.
- Story SFX on the exact word, 6–8 per 20 s, **each leveled against the voice** (peak ~8 dB under the voice peak, the
  loudest 100 ms ≥ 6 dB under the speech RMS); one global SFX gain lets transients and sustained tones jump out.
- Two-pass loudnorm to −14 LUFS, −1 dBTP. Never overlap-crossfade cut VO segments (it shortens audio, captions drift).
- Check licenses of every music track you ship; a library track can still draw a content claim.

## 9. Production habits that saved the most time
- A contract file + plan JSON per sequence + one owner per area (core, sets, cast, sequences, UI, audio).
- A pilot (~80 s or the first 15 s of a Short) under the new rules, shown before rolling out.
- Shared sets change only additively: a new variant flag that defaults to the old behavior.
- A typecheck gate before every bundle (one syntax error in an auto-loaded module breaks everyone's bundle).
- Sub-agents burn budget fast (many in parallel can use up a usage window in well under an hour): default to none, at
  most 2–3; at most 3 images per step.
- If asked to work autonomously, don't stop for gates. Confirm a defect still exists before fixing it.
- Nothing from the maker's computer or identity in anything published (paths, user names, emails, dates); no real
  brands or logos (production.md).

### Shot direction in the starter planner

Set `DIRECTION` alongside `SHOT_ROUTES` for the actual script. A value such as `{"reference":"R09 13–18", "focus":"retain both units", "cut":"match", "hold":0.8}` records an editorial decision. Choose hold, continuous, hard, match, occlusion, iris, J, L or dissolve. The validator checks the reading time against shot length. Implement the direction in the composition and audio timeline. A plan entry alone does not apply an effect. Use `map_engine:globe` for an illuminated globe reveal and read [maps and split](references/direction/maps-and-split.md) for the renderer.
