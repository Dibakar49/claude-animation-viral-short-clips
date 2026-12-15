# 3D Places & 84 Props (`kit/`)

Drop-in 3D environments and props natively integrated into `insta-short-ai-skill`:

1. **17 Ready 3D Places & 84 Props (`templates/src/insta-short-ai/kit/`):**
   - Adapted from `foziscribe-clips`: drop-in `Place` (`Beach`, `DeepSea`, `Desert`, `Diner`, `Farm`, `Lab`, `Life`, `LivingRoom`, `Market`, `Museum`, `Office`, `PowerPlant`, `Reservoir`, `Sky`, `Space`, `Street`, `Village`) and `props/` (`NumberObjects` like `LedCounter`, `Everyday`, `Market`, `Farm`, `Power`, `Tools`, `Signals`, `Ideas`, `Dam`, `BuildUp`, `Outdoors`, `Actions`).
   - Re-exported from `../insta-short-ai` (`Place`, `PlaceName`, `LedCounter`), plus `scripts/sheet.mjs` for single-bundle multi-frame contact sheets.

---

## Dynamic Multi-Engine Routing (`DemoTripleHybrid`)
Only invoke an external engine when the story beat actually needs it, and combine them in one Remotion timeline (`src/demo/DemoTripleHybrid.tsx`):
- **3D Toon Story / Host:** `Character3D` + `<Place>` + `LedCounter` (`templates/src/insta-short-ai/`).
- **Geography / Origin / Route Beat:** `scripts/map_engine.mjs` (`kaz_map` + `geo_story` with 2D on-map characters + `city_route`) → `BRollCard` or top half of `SplitScreen2D`.
- **Documentary / Space / Low-Poly Beat:** `scripts/story_engine.mjs` (`board`, `vintage`, `pixel`, `lowpoly`, `kurzgesagt`, `motion_cards`) → `BRollCard` or top half of `SplitScreen2D`.
- **Explainer Commentary:** Bottom half of `SplitScreen2D` stays your 3D `Character3D` (`SAFE_ZONES_SPLIT` HUD + divider `Captions` at `yPct={0.49}`).

## Quick Commands
```bash
# Fast Remotion multi-frame contact sheet from one bundle
node scripts/sheet.mjs DemoMapSplit 15,65,130,195 out/sheet.png
```
