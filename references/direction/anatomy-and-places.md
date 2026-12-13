# 3D Places, 84 Props & 3D Anatomy Cutaways (`kit/` + `scripts/zack_3d/`)

Combines two complementary 3D libraries natively into `insta-short-ai-skill`:

1. **17 Ready 3D Places & 84 Props (`templates/src/insta-short-ai/kit/`):**
   - Adapted from `foziscribe-clips`: drop-in `Place` (`Beach`, `DeepSea`, `Desert`, `Diner`, `Farm`, `Lab`, `Life`, `LivingRoom`, `Market`, `Museum`, `Office`, `PowerPlant`, `Reservoir`, `Sky`, `Space`, `Street`, `Village`) and `props/` (`NumberObjects` like `LedCounter`, `Everyday`, `Market`, `Farm`, `Power`, `Tools`, `Signals`, `Ideas`, `Dam`, `BuildUp`, `Outdoors`, `Actions`).
   - Re-exported from `../insta-short-ai` (`Place`, `PlaceName`, `LedCounter`), plus `scripts/sheet.mjs` for single-bundle multi-frame contact sheets.

2. **3D Anatomy & Medical Cutaway Engine (`scripts/zack_3d/` + `scripts/anatomy_engine.mjs`):**
   - Adapted from `zack-d-films-style`: realistic CC0 MakeHuman GLBs (`manA.glb`, `manB.glb`), 3D anatomy cutaways (`anatomy.js`: skin block, joint/gas bubble, bone, cut bone, muscle, organ blob, blood vessel with flowing cells, stomach cutaway, tubes, arrows), `flip`/`reveal` cross-section moves, `pencheck` contact gate, and optional free `edge-tts` word-sync (`voice.py`).
   - Uses `/usr/bin/google-chrome` automatically on Linux when Puppeteer's own Chrome is absent.

---

## Dynamic 4-Phase Anatomy + 3D Toon Character Flow
Whenever a script explains *"what happens inside your body"* or needs macro 3D anatomy cross-sections alongside your 3D toon host:
1. **Phase 1 — Full 3D Toon Character (`Character3D`):** Intro/hook inside a `Place` (`LivingRoom`, `Lab`, etc.).
2. **Transition (`slide` / `wipe`) → Phase 2 — Full 3D Anatomy Cutaway (`BRollCard`):** Render `public/broll/anatomy.mp4` via `node scripts/anatomy_engine.mjs render --out=../../templates/public/broll/anatomy.mp4` (set `"captions": false` in `zack_3d/story.json` so Remotion `Captions` stays the single caption layer).
3. **Transition → Phase 3 — Split-Screen (`SplitScreen2D`):** Top 50% shows the 3D Anatomy Cutaway; bottom 50% shows your 3D `Character3D` explaining (`SAFE_ZONES_SPLIT` HUD + `Captions` at `yPct={0.49}`).
4. **Transition (`fade`) → Phase 4 — Back to Full 3D Toon Character:** Payoff/reaction.

## Dynamic Multi-Engine Routing (`DemoTripleHybrid`)
Only invoke an external engine when the story beat actually needs it, and combine them in one Remotion timeline (`src/demo/DemoTripleHybrid.tsx`):
- **3D Toon Story / Host:** `Character3D` + `<Place>` + `LedCounter` (`templates/src/insta-short-ai/`).
- **Geography / Origin / Route Beat:** `scripts/map_engine.mjs` (`kaz_map` + `geo_story` with 2D on-map characters) → `BRollCard` or top half of `SplitScreen2D`.
- **Realistic Action / Internal Body / Cutaway Beat:** `scripts/anatomy_engine.mjs` (`zack_3d`) → `BRollCard` or top half of `SplitScreen2D`.
- **Explainer Commentary:** Bottom half of `SplitScreen2D` stays your 3D `Character3D` (`SAFE_ZONES_SPLIT` HUD + divider `Captions` at `yPct={0.49}`).

## Quick Commands
```bash
# 1. Anatomy engine check & cutaway stills (uses /usr/bin/google-chrome fallback)
node scripts/anatomy_engine.mjs check
node scripts/anatomy_engine.mjs stills --stills=0.5,2.0 --n=2 --s=0.5

# 2. Fast Remotion multi-frame contact sheet from one bundle
node scripts/sheet.mjs DemoMapSplit 15,65,130,195 out/sheet.png
```
