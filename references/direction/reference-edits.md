# Reference-Led Editing & Craft Extraction Protocol (`R01–R10`)

How to extract measurable craft rules from private reference videos (such as "His Edit vs My Edit" comparisons, Vox documentaries, map explainers, and 3D stick-limb toon Shorts) and apply them cleanly across maps, 3D character shots, documentary inserts, and 2D motion graphics — without ever copying characters, assets, or IP.

> **Privacy & IP Rule:** Keep all reference videos, frames, and `scripts/analyze_ref.sh` outputs strictly inside gitignored `cache/`. Never commit or publish reference media.

## 1. Five-Layer Reference Data Extraction Protocol
Run `sh scripts/analyze_ref.sh <ref.mp4>` before upgrading or matching a style, then inspect `sheet.jpg`, `cuts.txt`, `spectrogram.png`, and `ref_metrics.json` across five measurable layers:

1. **Temporal & Cut Rhythm:** Exact cut timestamps (`cuts.txt`), hook cut count in `0–3.0 s` (`hook_cuts_3s`, target `>= 2` beats), average shot length (`1.2–2.2 s` for fast mixed-media Vox Shorts, `2.5–5.0 s` for continuous-camera 3D/map Shorts), `% still` vs `% fast-motion` (`scripts/analyze_pacing.py`), and beat-switch cadence (`full-screen ↔ SplitScreen2D ↔ B-roll`).
2. **Color, Grade & Contrast:** 6-color hex palette (`bg`, `surface/card`, `primaryAccent`, `secondaryAccent`, `text`, `muted`), luminance (`L_mean`, `L_p5`, `L_p95`), saturation (`sat_mean`), border opacity, drop-shadow blur/spread, and vignette strength.
3. **Typography, Stamps & Sticker Geometry:** Font weight/size ratio, `letterSpacing`, `lineHeight` (keep `>= 1.22` for Hindi/Devanagari matras), `textShadow`/stroke width, pill `borderRadius`, padding, stamp `tiltDeg` (`-6°` to `-10°`), and exact vertical `yPct`.
4. **Camera & Spring Motion Curves:** Move archetypes (`SWOOP`, `ZOOM_PUNCH`, `SLOWPUSH`, `RACK`, map fly-to arcs), entrance frame count (`10–18f`), exit frame count (`8–12f`), and spring feel (`smooth`, `snappy`, `bouncy`, `crisp`, `punch`).
5. **Transition & Audio Hit Sync:** Transition type (`hard-cut` vs `slide` vs `wipe` vs `CutawayWipe`), overlap duration (`8–14f`), and SFX transient lead before the visual hit (`-2` to `-3` frames = `-66` to `-100 ms` via `build_audio.py --sfx-lead-frames 2`).

## 2. Measured Reference Craft Benchmarks (`R01–R10`)

Measured quantitatively across 9 real reference Shorts (`v01–v09`) plus the flat-to-globe hybrid composite (`R10`):

| Ref | Archetype & Measured Rhythm | Measured Grade (`L_mean` / Palette) | Weak Edit ("Before") | Polished Edit ("After") | Skill Preset / Component |
|---|---|---|---|---|---|
| **R01** | Studio Business Doc (`26.1s`, split before/after) | `L_mean=33.8` outer; inner studio cobalt `#1b74e4 → #0c4cb8`, `#d2c4ac` | Cramped dark/mustard flat slides, small product, webcam talking head | Full-bleed radial studio backdrop, 2x larger drop-shadowed cutout, bold white/blue pill banners, red X slashes, 2-row comparison split | `StudioBackdrop2D` + `MOTION_CARD_THEMES.studioBlue` + `PillBadge2D` |
| **R02** | Warm Paper-Grid Essay (`16.6s`, `frac_still=0.754`) | `L_mean=78.3`, `sat=31.5`, `#f8f1d7`, `#f5ead9`, `#5f5c56` | Flat solid background behind plain text | Warm cream grid paper, monochrome cutout + floor shadow, animated yellow marker sweep, serif+sans mixed scale, rapid `0.4–0.6s` archival montage | `PaperGridBg2D("paper")` + `MOTION_CARD_THEMES.warmCream` + `Highlighter2D` |
| **R03** | Dark Warm Vox Doc (`31.9s`, `36.2 bpm`, `5 hard cuts`, `frac_still=0.13`) | `L_mean=38.3`, `sat=72.9`, `#231c19`, `#352c2a`, `#836553`, `#4d3730` | Flat top-layer title + static evidence card | Behind-subject red serif title masked behind silhouette, warm spotlight, corkboard camera push, red ink stamp, animated hand-drawn red circle | `BehindTitle2D` + `Stamp2D("ink")` + `RedCircle2D` + `moodOf("warmStory")` |
| **R04** | Minimalist Light AE Explainer (`9.5s`, `12.7 bpm`) | `L_mean=89.6`, `sat=0.3`, `#efefef`, `#e4e4e4`, `#0b0b0b` | Static bullet list on plain white | Clean off-white radial backdrop, monochrome silhouette + flat skyline, glowing `#4ade80` orbiting node ring, 3D Y-axis spinning coin/disc reveal | `PaperGridBg2D("aeLight")` + `OrbitNodes2D` + `CoinFlipCard2D` |
| **R05** | Viral 3D Hybrid Toon — Tension/Night (`59.5s`, `49.5 bpm`, `frac_fast=0.341`, `7 hard cuts`) | `L_mean=45.7`, `sat=66.6`, `#242624`, `#87897f`, `#6d5352`, `#dbd4ca` | Flat daylight shot with static camera | `49.5 bpm` motion, `LedCounter` prop, glowing eyes + impact shake, rainy night shift (`rainyDay`), cockpit POV + animated windshield wipers, 1–2 word white captions at `yPct=0.70` | `Character3D` + `moodOf("rainyDay")` + `LedCounter` + `Captions(yPct=0.70)` |
| **R06** | Geopolitical Satellite Map (`26.3s`, `22.8 bpm`, `0 hard cuts`, `frac_still=0.265`) | `L_mean=31.9`, `sat=60.0`, `#10130f`, `#767774`, `#662716` | Busy colorful basemap where borders vanish | Desaturated monochrome satellite basemap (`#10130f`), high-contrast fills + glowing white/neon borders, curved shipping lanes, translucent red blockade polygon | `kaz_map` (`monochromeSatellite` preset) + `MOTION_CARD_THEMES.darkDoc` |
| **R07** | Deep-Ocean Global Route (`60.0s`, `23.0 bpm`, `0 hard cuts`, `frac_still=0.046`) | `L_mean=37.9`, `sat=158.3`, `#0b3c48`, `#053342`, `#3c5f63`, `#e1e6df` | Plain flat line on default map | Deep teal ocean (`#0b3c48`), red-white drop pins, bright `#ffd447` glowing great-circle route, pulsing `#ef4444` danger ring, flat-to-3D-globe reveal at climax | `map_engine.mjs globe --theme deepOcean --route-arc ... --danger-ring ...` |
| **R08** | Viral 3D Hybrid Toon — High Energy (`65.2s`, `58.9 bpm`, `frac_still=0.015`, `frac_fast=0.429`) | `L_mean=48.6`, `sat=123.0`, `#392b4c`, `#965551`, `#97aacd`, `#e9c3a6` | Static wide shot with dead holds (`frac_still > 0.25`) | `58.9 bpm` continuous camera (`56 ± 4` target), macro prop close-up (caliper/coin/gap), thermal color-heat shift, golden-hour canyon lighting, explosive climax | `Character3D` + `SWOOP`/`ZOOM_PUNCH` + `moodOf("golden")` |
| **R09** | Fast Mixed-Media Vox Short (`27.8s`, `45.3 cuts/min`, `21 cuts`, `hook_cuts_3s=4`, `avg_shot=1.26s`, `47.5 bpm`) | `L_mean=51.6`, `sat=60.2`, `#4d2c28`, `#959186`, `#b0ada5`, `#d3cdc8` | Slow 4 s static opener + generic text slide | 4 cuts in first 3 s, corkboard/clothespin notes, 3D-pop headline, red highlighter text, `0.33s` archival CRT montage, newspaper headline + red ink circle, stitched fabric closing badge | `PinnedNote2D` + `Highlighter2D` + `RedCircle2D` + `PatchBadge2D` |
| **R10** | Maps + Globe + Split-Screen Hybrid | Matches R06/R07 top pane + R05/R08 3D bottom pane | Flat map jump-cut with clipped 3D head in split | Orthographic globe reveal (`1080x960`) in top pane (`BRollCard fit="contain"`) + `Character3D` with `aimSplit(from, HEAD)` (`offsetY=0.22`) in bottom pane + `Captions(yPct=0.49)` | `SplitScreen2D` + `aimSplit` + `map_engine.mjs globe --size 1080x960` |

## 3. Target Pacing Bands by Format (Measured)
- **Viral 3D Hybrid Toon Short (R05, R08):** `48–60 beats/min` (`frac_still <= 0.13`, `frac_fast >= 0.30`), continuous camera motion, hard cuts reserved for location/POV shifts.
- **Fast Mixed-Media Vox Short (R03, R09):** `35–48 beats/min`, `hook_cuts_3s >= 2` (up to `4` in rapid openers), `avg_shot_s` `1.2–4.5 s`, archival montages at `0.33–0.60 s` per frame.
- **Continuous Map / Geopolitical Explainer (R06, R07):** `20–26 beats/min`, `0` hard cuts (carried by smooth camera fly-to, route draw, glow pulses, and flat-to-globe pullout), `frac_still <= 0.25`.
- **Editorial Paper / Minimalist Explainer (R02, R04):** `7–15 beats/min`, clean breathing room (`L_mean 78–90`), carried by crisp spring reveals (`crisp`/`snappy`), highlighters, and spinning/orbiting focal objects.

## Apply the Lesson to Any Shot (`#apply-the-lesson-to-any-shot`)
Before locking any shot (3D, map, documentary, or footage), run this 6-point phone-size check:
1. **Framing & Unit Retention:** Keep both the hero/subject and the key reference prop or comparison unit visible together when the script compares them.
2. **Spacing & Safe Zones:** Verify faces sit at `30–45%` height in full-screen (`offsetY: 0.22` via `aimSplit` in `SplitScreen2D`), captions sit cleanly at `70%` (full) or `49%` (split), and zero HUD cards touch faces or 3D `<Label>` signs.
3. **Color & Value Separation:** Separate foreground from background with warm-vs-cool contrast and directional rim light rather than cranking global saturation.
4. **Lighting & Contrast:** Confirm a clear lit side and colored shadow side (never flat white or muddy gray).
5. **Timing & Hold Readability:** Give maps, charts, and evidence boards enough hold time (`direction.hold`) to read comfortably at phone size; use motivated cuts (`match`, `action`, `J`, `L`, `whip`, `zoomPunch`, `foregroundWipe`) rather than random transitions.
6. **Audio-Visual Lead:** Fire transition whooshes, stamps, and impacts `2–3 frames` before the visual cut (`--sfx-lead-frames 2`).
