# Documentary & Storytelling Engines (`scripts/doc_engines/` + `scripts/story_engine.mjs`)

Combines **4 complete documentary & storytelling packs** (8 specialized visual engines + 3 master prompt PDFs) natively into `insta-short-ai-skill`, so every documentary or story beat can run **full-screen** OR **half-and-half (`SplitScreen2D`)** alongside your 3D `Character3D` host.

## 1. Engine Roster (`node scripts/story_engine.mjs list`)

| Engine Key | Source | Best For | Renderer |
|---|---|---|---|
| `board` | `kaz_documentary` | Evidence-board documentaries (pinned photos, red strings/circles, stamps, continuous camera) | Python + OpenCV/PIL |
| `vintage` | `kaz_documentary` | Vintage 2D silent-film flashbacks (sepia streets, boiling lines on twos, scratches, iris wipes) | Python + PIL |
| `lore` | `detailed_lore` | "Born in lore" biography/backstory (cel-vector outlines, chibi childhood → realistic-toon adult) | Python + Pillow (2× SSAA) |
| `pixel` | `pixel_story` | Retro 2D pixel-art side-scroller stories (grassy tags, outlined captions, chiptune audio) | Python + PIL + NumPy |
| `infographic` | `infographics_kaz` | Flat-vector explainers (outline-free adults, purple neon cards, isometric docs, panels) | Python + pycairo |
| `cartoon` | `cartoon_eli5` | "Explained Like You're 5" tech/business scandals (wobbly outlines, corkboards, fake UI, bubbles) | Python + Pillow |
| `cutout` | `growkaz_cutout` | GrowKaz cutout/puppet tales (multi-layer parallax dusk/western sets, stamps, 5-star ratings) | Python + pycairo |
| `lowpoly` | `lowpoly_3d` | Low-poly 3D Kaz explainers (flat-shaded Three.js, corner HUD counters, map tables) | Node + Three.js + Playwright |
| `kurzgesagt` | `kurzgesagt` | Kurzgesagt flat-vector space/planet-scale explainers (glowing halos, rounded tags) | Python + `kaz_studio_kit` (Chrome) |
| `KpiCard2D` | `core/motion2d.tsx` | `pop`/`mono`/`glow` KPI showcase cards with 3D tilt, count-up & delta pills (`compact` supported) | Native Remotion 2D |

> Reference master prompts live in `scripts/doc_engines/master_prompts/` (`Documentary master prompt.pdf`, `2D animations styles Master Prompt.pdf`, `3D poly style.pdf`).

## 2. Dynamic Documentary + 3D Character Flow (`DemoDocSplit`)
Use `<TransitionSeries>` + `SplitScreen2D` whenever combining documentary visuals with your 3D `Character3D` host:
1. **Phase 1 — Full 3D Host Intro:** `Character3D` inside a fitting `Place` (`Office`, `Museum`, `LivingRoom`) introducing the mystery/topic.
2. **Transition (`slide` / `wipe`) → Phase 2 — Full Documentary Visual:** `BRollCard` (`fullBleed kind="video"`) playing a `board`, `vintage`, `lore`, `pixel`, or `infographic` MP4 rendered into `public/broll/`.
3. **Transition → Phase 3 — Half-and-Half Split-Screen (`SplitScreen2D`):**
   - **Top 50%:** Documentary evidence board / vintage clip / pixel story / infographic card (`SAFE_ZONES_SPLIT.topCorner`).
   - **Bottom 50%:** Your 3D `Character3D` explaining/reacting (`offsetY: 0.22`) + `SAFE_ZONES_SPLIT.bottomCorner` HUD + divider `Captions` (`yPct={0.49}`, `fontScale={0.88}`).
4. **Transition (`fade`) → Phase 4 — Full 3D Host Payoff:** Reaction/conclusion in `golden` or `dusk` mood.

## 3. Quick Commands
```bash
# List all 8 documentary & storytelling engines
node scripts/story_engine.mjs list

# Render stills from Kaz Documentary evidence board
node scripts/story_engine.mjs board stills 2,9,18

# Auto-fit any 16:9 documentary/story MP4 for 9:16 full-screen or SplitScreen2D top half
node scripts/story_engine.mjs fit out_16x9.mp4 public/broll/doc_clip.mp4 --mode 9x16
node scripts/story_engine.mjs fit out_16x9.mp4 public/broll/doc_split.mp4 --mode split
```

## 4. Native Documentary Remotion Overlays (`core/motion2d.tsx`)
Use these deterministic Remotion components directly over 3D `<View>` scenes, maps, or documentary B-roll (`SAFE_ZONES_9x16` & `SAFE_ZONES_SPLIT` compatible):
- `CalloutCard2D` (`title`, `subtitle`, `compact`): pinned person/location callout (`infographics_kaz` + `detailed_lore`).
- `Stamp2D` (`text`, `color`, `tiltDeg`, `compact`): spring double-border stamp slam (`kaz_documentary` + `growkaz_cutout`).
- `NeonStatement2D` (`text`, `accentColor`, `compact`): purple neon twist/statement card (`infographics_kaz`).
- `ChapterCard2D` (`chapter`, `title`): atmospheric chapter divider (`detailed_lore`).
