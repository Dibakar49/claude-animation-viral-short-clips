# V2 Cross-Engine Quality Systems & Multi-Engine Director

Concrete V2 craft standards shared across all engines (`Character3D`, `map_engine`, `story_engine`, `motion2d`, `video_use`, and `build_audio.py`).

## 1. Rich Color Grading System (11 Profiles)
Choose one coherent profile per act via `moodOf(...)` (`core/moods.ts`) and match 2D overlays (`MOTION_CARD_THEMES`) and map themes (`map_route` / `render_globe.py`):

| Color Profile | `moodOf()` Key / Alias | Primary Application |
|---|---|---|
| Rich vibrant | `vibrant` / `"rich vibrant"` | Cartoon explainers |
| Cinematic warm | `warmStory` / `"cinematic warm"` | Emotional storytelling |
| Cool documentary | `coolDoc` / `"cool documentary"` | Investigative videos |
| Teal and orange | `tealOrange` / `"teal and orange"` | Dramatic sequences |
| Natural daylight | `day` / `"natural daylight"` | Outdoor environments |
| Golden hour | `golden` / `"golden hour"` | Atmospheric payoffs |
| Deep blue night | `night` / `"deep blue night"` | Night sequences |
| Historical faded | `historicalFaded` / `"historical faded"` | Vintage storytelling |
| Scientific clean | `scientificClean` / `"scientific clean"` | Educational visualization |
| Deep space | `night` / `"deep space"` | Space animation |
| Earth natural | `day` / `"earth natural"` | Geographical maps |

**Technical baseline:** controlled saturation, highlight roll-off (emissives ≤ 1.0–1.2), colored shadow separation (never flat gray), consistent skin tones (`LIGHT.skinKeep`), and controlled bloom on practical cores only.

## 2. Professional Lighting System
- **3D Lighting:** Key + fill + rim + bounce (`hemi` sky/ground) + contact shadows + practical lights + per-character `CastLight` + snapped shadow frustum (`core/shadows.ts`).
- **Environment Lighting Aliases (`moodOf`):** `morning sunlight`, `afternoon daylight`, `sunset`, `moonlight`, `rainy atmosphere`, `indoor warm lighting`, `industrial lighting`, `laboratory lighting`, `neon city lighting`, `underwater lighting`.
- **2D Lighting:** Layered drop shadows, directional gradients (`BgMesh2D`, `PaperGridBg2D`), crisp border highlights, and depth separation between card layers.

## 3. Advanced Camera & Cinematography (`core/shots.ts` + `core/rig.ts`)
- **14 Core Movements / Presets:** `dollyIn`, `dollyOut`, `orbitShot`, `lowTrack` (tracking), `craneReveal`, `macroProp` (macro zoom), `RACK` (rack focus), `whipStart` + `WHIP`, `match` continuity, `interiorPOV` (POV), `Parallax2D` / `ARC` drift (parallax), `kaz_map` / `map_engine` fly-through, `overShoulder`, and `topDown`.
- **Camera Intelligence Rules:** Automatic subject framing (`aim` / `aimSplit`), collision/floor clamping (`y >= 0.08` in `rig.ts`), smooth cubic ease-in-out, continuous motion paths, dynamic DOF focus distance (`View.tsx`), foreground framing (`fgSpots`), and subject visibility checks on every contact sheet.

## 4. Professional Editing & Cut Decision System
Before every cut, evaluate:
1. When does the key word arrive in the voice-over?
2. Which object holds the viewer's attention?
3. Has the current shot's purpose completed?
4. Which direction does motion flow in the next shot?
5. Should the camera continue (`continuous`) or cut?
6. Does the viewer have enough reading time (`direction.hold`)?

**Dynamic Story-Section Rhythm (Never Fixed Speed):**
- **Hook (0–3s):** Fast, visually surprising (`1.0–1.5 s` beats, ≥ 2 beats).
- **Setup:** Clear and engaging (`1.8–2.5 s`).
- **Explanation:** Controlled and readable (`2.0–3.2 s`, maps/charts get holds).
- **Curiosity:** Progressive reveal (`WordReveal2D`, `PinnedNote2D`, `BarChart2D`).
- **Suspense:** Deliberate pause + `riser.wav`.
- **Climax:** Strong motion + `zoomPunch`/`whip` + `subdrop.wav` / `bass.wav`.
- **Ending:** Satisfying visual payoff (`golden` mood, `+0.7 s` visual tail).

## 5. Smooth Animation & Environment Detailing (LOD 1–5)
- **Motion Principles:** Clamped cubic bezier / spring physics (`smooth`, `snappy`, `bouncy`, `crisp`, `punch`), anticipation, follow-through, continuous velocity (`SUB=4` motion blur), 100% deterministic frame-rate-independent timing.
- **5-Level Detailing by Distance:** Level 1 (distant background sky/horizon) → Level 2 (environment shells/`Place`) → Level 3 (supporting set props) → Level 4 (main story objects) → Level 5 (close-up hero props with `macroProp` and painted textures).
- **Material Library (`mat/materials.ts` & `mat/paint.ts`):** wood, metal, glass, plastic, fabric, leather, concrete, brick, water/liquid (`core/liquid.tsx`), sand, grass, rock, paper, rubber, skin, ceramic.

## 6. Sound Design & Central Multi-Engine Director
- **Sound Design (`gen_sfx.mjs` + `build_audio.py`):** 10 deterministic WAV primitives (`whoosh`, `pop`, `tick`, `bass`, `pad`, `riser`, `stamp`, `click`, `subdrop`, `ambience_room`), `-2` to `-3` frame pre-cut SFX lead (`--sfx-lead-frames 2`), `--duck-preset shorts|documentary|film`, and two-pass `-14 LUFS` / `-1 dBTP` mastering.
- **Central Director Flow:**
  `User Story → Story Understanding → Reference Selection → Art Direction → Scene Planning (plan_src.py + route_video.mjs --validate) → Engine Dispatch (3D Toon / Maps / Documentary / Lowpoly / Space / Pixel) → Visual Continuity → Camera & Animation → Intelligent Editing → Lighting & Color Grade → Sound Design → Quality Inspection → Final Video`.
