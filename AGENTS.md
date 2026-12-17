# AGENTS.md — insta-short-ai-skill

This repository is a unified Remotion 4 + React Three Fiber video production skill combining:
1. **3D Toon Core (`insta-short-ai-skill`):** `SKILL.md` + `references/visuals/*` + `references/pipeline/*`
2. **Remotion Timeline & Transitions:** `references/direction/remotion-editing.md` (`<Series>`, `<Sequence>`, `<TransitionSeries>`, `<OffthreadVideo>`)
3. **2D Motion Graphics, Data-Viz & B-Roll:** `references/direction/motion-and-broll.md` + `templates/src/insta-short-ai/core/motion2d.tsx` (`BarChart2D`, `LineChart2D`, `ProgressRing2D`, `KpiCard2D`, `MOTION_CARD_THEMES`, `BRollCard`, `SAFE_ZONES_9x16`)
4. **Director, VO & Reference Tooling:** `references/direction/director-and-assets.md` + `scripts/`
5. **Post-Render & Cartoon/Talking-Head Effects:** `references/direction/post-effects.md` + `scripts/fx.py` & `scripts/words.py` (57 commercial-safe deterministic effects + Whisper word/WPM timestamps)
6. **Raw Footage & B-Roll EDL Cutting:** `references/direction/footage-and-edl.md` + `scripts/video_use/` (`render.py`, `grade.py`, `pack_transcripts.py`, `timeline_view.py`)
7. **Animated Maps & 4-Phase Split-Screen Flow:** `references/direction/maps-and-split.md` + `scripts/kaz_map/` + `scripts/geo_story/` + `scripts/map_route/` (`SplitScreen2D`, `DemoMapSplit`; keep GeoStory 2D characters strictly on maps and `Character3D` for full/split character shots)
8. **3D Places & 84 Props:** `references/direction/anatomy-and-places.md` + `templates/src/insta-short-ai/kit/` (`Place`, `LedCounter`) + `scripts/sheet.mjs`
9. **Documentary, Space & Storytelling Engines:** `references/direction/documentary-and-story.md` + `scripts/doc_engines/` + `scripts/story_engine.mjs` (`board`, `vintage`, `pixel`, `lowpoly`, `kurzgesagt`, `motion_cards`, `DemoDocSplit`)

## Non-Negotiable Agent Rules
- **Read `SKILL.md` first** before writing or modifying compositions.
- **Skill Lock & Project Isolation (CRITICAL):** When generating a video, **NEVER** edit the skill itself (`SKILL.md`, `AGENTS.md`, `README.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `references/`, `scripts/`, `templates/`, `fonts/`, `models/`, `tests/`) unless the user explicitly asks to upgrade the skill. Always copy `templates/` into a separate project folder (`projects/<video-name>/`) first, and **ONLY** edit/write inside `projects/<video-name>/` (`plan/plan_src.py`, `src/Root.tsx` + scene TSX, `public/broll/`, `public/audio/`, `out/`). Never write B-roll into `templates/public/broll/` or edit `templates/src/` directly, and leave `projects/<video-name>/src/insta-short-ai/` untouched (import `from "../insta-short-ai"`).
- **Start every new project from `templates/`** (single unified import: `from "../insta-short-ai"`).
- **100% Determinism:** Never use `Math.random()`, `Date.now()`, or `performance.now()` in `templates/src/` or render-time code.
- **No Conflicts:** Dialogue captions always use `Captions` (all-white, 70% height in full-screen, `yPct={0.49}` on the divider in `SplitScreen2D`, no pop/scale). Use `SAFE_ZONES_SPLIT` inside `SplitScreen2D` (`topHud`/`bottomHud`) and `SAFE_ZONES_9x16` in full-screen. Inside `SplitScreen2D` `bottom`, ALWAYS frame the 3D host with `offsetY: 0.22` (`aim([2.5, 1.75, 3.4], HEAD, 48, 0.22)`) so the head and torso sit centered in the lower half (never use full-screen `offsetY <= 0`, which cuts off the face and shows only legs). Never layer procedural grain over 3D `<View>` scenes.
- **AI Semantic Routing:** Never hardcode demo topics or use keyword matching; read the full story semantically to pick either a pure single style (e.g. `doc`, `pixel`, `map`, `toon3d`) or a multi-engine hybrid (`Character3D` + `Place`, `map_engine.mjs`, `story_engine.mjs`, `SplitScreen2D`), and validate with `scripts/route_video.mjs --validate`.
- **WebGL & Verification:** Always pass `--gl=angle --timeout=240000` to Remotion renders, run `npm run typecheck` before bundling, and never commit `.env` or reference frames.
