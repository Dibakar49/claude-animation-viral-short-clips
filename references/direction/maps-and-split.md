# Animated Maps & Dynamic 4-Phase Split-Screen Flow (`scripts/kaz_map/` + `scripts/geo_story/`)

Combines two complementary map engines with Remotion's `<TransitionSeries>` and `SplitScreen2D` (`core/motion2d.tsx`) for geography, history, geopolitics, and location-driven storytelling videos:

1. **Kaz Map Animation (`scripts/kaz_map/`):** Fast Playwright + Natural Earth vector/satellite globe engine (`countries`, `states`, `provinces`, glowing routes, arrows, rulers, pins, `blueprint`/`section` cutaways, georeferenced user map screenshots).
2. **GeoStory Studio Engine (`scripts/geo_story/`):** Python OpenCV/NumPy/Pillow 2.5D tilted relief-plate engine (`build_plate.py`, `mapfx.py`, `scene.py`) with AWS Terrarium DEM / procedural biome terrain, shimmering oceans, cloud shadows, historical polygon clipping, and **2D on-map characters (`engine/characters/make_sprites.js`)**.

> **Character Rule (Strict Separation):**
> - **On-Map Animations (over the map):** Use GeoStory's 2D map-top characters (`kind: "char"` in `scripts/geo_story/engine/characters/`) to walk, point, react, or hold positions **directly on top of maps**.
> - **Full-Screen & Split-Screen Talking/Acting:** Always use `insta-short-ai`'s 3D `Character3D` (`<View>`) — never replace your 3D hero character with 2D sprites in full/split character shots.

> **Rights Notice:** `scripts/kaz_map/` includes `rights/OWNERSHIP_AND_RIGHTS.txt`. Keep `scripts/kaz_map/rights/` intact in every copy.

---

## 1. When to Use Which Map Engine
Use maps whenever the script/story involves **countries, states, borders, historical territories, routes, pins, time zones, or blueprint/section diagrams** — not on every unrelated video.

| Need | Use | Key Script |
|---|---|---|
| Quick satellite/globe zooms, glowing borders, arrows, pins, rulers, `blueprint`/`section` cutaways | **Kaz Map** (`scripts/kaz_map/`) | `node scripts/kaz_map/scripts/render.mjs scene.json public/broll/map.mp4 --no-sfx` |
| Stylized 2.5D tilted terrain plates, historical/schematic borders, or **2D characters acting ON the map** | **GeoStory** (`scripts/geo_story/`) | `python3 scripts/geo_story/engine/geo/build_plate.py ...` + `scripts/geo_story/engine/geostory/build.py` |
| Combining both in one video | Render Kaz Map MP4s and/or GeoStory MP4s into `public/broll/` and sequence them in Remotion `<TransitionSeries>` / `SplitScreen2D` | `src/demo/DemoMapSplit.tsx` |

---

## 2. Dynamic 4-Phase Map + 3D Character Flow (See `src/demo/DemoMapSplit.tsx`)
Combine full 3D acting with animated maps using `<TransitionSeries>` (`slide`, `wipe`, `fade`):
1. **Phase 1 — Full 3D Character:** Intro/hook with `Character3D` + `<View>`.
2. **Transition → Phase 2 — Full Animated Map:** `BRollCard` (`fullBleed kind="video"`) playing the Kaz Map or GeoStory MP4 (`public/broll/kaz_map_demo.mp4`), optionally with GeoStory 2D characters acting on the map.
3. **Transition → Phase 3 — Split-Screen (`SplitScreen2D`):** Top 50% shows the animated map/diagram (`ratio={0.5}`); bottom 50% shows your 3D `Character3D` explaining/reacting.
4. **Transition → Phase 4 — Back to Full 3D Character:** Payoff/reaction in `golden` or `dusk` mood, with `Captions` at 70% height throughout.

---

## 3. Rendering Clips

### A. Kaz Map (`scripts/kaz_map/`)
1. Write a `scene.json` (see `scripts/kaz_map/SKILL.md` and `scripts/kaz_map/references/elements.md`).
2. Check a frame first:
   ```bash
   CHROME_PATH=/usr/bin/google-chrome node scripts/kaz_map/scripts/render.mjs scene.json out/map_check.png --still 2.0 --scale 0.5
   ```
3. Render the MP4 into `public/broll/` (muted with `--no-sfx` when Remotion/VO owns the audio mix):
   ```bash
   CHROME_PATH=/usr/bin/google-chrome node scripts/kaz_map/scripts/render.mjs scene.json public/broll/map.mp4 --fps 24 --no-sfx
   ```

### B. GeoStory Map + On-Map 2D Characters (`scripts/geo_story/`)
1. Find region bbox & build a relief plate:
   ```bash
   python3 scripts/geo_story/engine/geo/find_region.py "Anatolia"
   python3 scripts/geo_story/engine/geo/build_plate.py --name anatolia --bbox 25 35 45 43 --biome mixed --water temperate --relief 0.9 --width 3600 --out workspace/plates
   ```
2. (Optional) Generate on-map 2D character sprites (only for map-top actors):
   ```bash
   node scripts/geo_story/engine/characters/make_sprites.js characters.json workspace/characters
   ```
### C. Unified Combined Engine + 3D City Route (`scripts/map_engine.mjs`)
Run Kaz Map + GeoStory + `map-route` (`city_route` 3D white city + route draw + pin drop + ETA card) from one CLI:
```bash
# World/terrain hybrid map with GeoStory 2D on-map character
node scripts/map_engine.mjs hybrid scene.json chars.json public/broll/map.mp4 --state point --x 150 --y 820 --w 165

# Local 3D white-city route draw + pin drop + ETA card (supports --size 1080x960 for SplitScreen2D)
node scripts/map_engine.mjs city_route route_spec.json --snap 1.0,3.6
```

### V2 Map Visual & Color Presets (Measured from R06 & R07)
- **`monochromeSatellite` (`R06`):** Desaturated satellite basemap (`#10130f`, midtones `#5c5f57`/`#767774`) + glowing white/neon country borders + curved white shipping lanes + translucent crimson blockade/danger polygon (`#dc2626` at `35%`).
- **`deepOceanRoute` (`R07`):** Deep teal ocean (`#0b3c48` / `#053342`) + red-white drop pins + glowing golden-yellow curved great-circle route (`#ffd447`) + pulsing red danger ring (`#ef4444`) + flat-to-globe pullout (`map_engine:globe`).

## 4. Split-Screen Optimization (`SAFE_ZONES_SPLIT` + `Captions`)
When `SplitScreen2D` (`ratio={0.5}`) is active, keep **all** 2D HUD cards, data-viz, and captions clear of the 3D character's face:
- **Captions:** Pass `yPct={0.49} fontScale={0.88}` during the split-screen phase (places captions cleanly along the divider seam; keep `yPct={0.7}` in full-screen shots).
- **2D HUD / Charts:** Use `topHud` / `bottomHud` on `SplitScreen2D` with `SAFE_ZONES_SPLIT` (`topCorner`, `topBottomBar`, `bottomCorner`, `bottomFooter`) instead of full-screen `SAFE_ZONES_9x16`.
- **Split-Screen 3D Camera:** Always use `aimSplit(from, HEAD)` (defaults `fov = 48, face = 0.22`) for the bottom `<View>` in `SplitScreen2D` so the 3D character's full head and torso sit centered instead of clipping above the divider.

## Globe reveal

Use `map_engine:globe` for a spatial reset between regions or a flat-to-globe cut (with optional glowing great-circle `--route-arc`, pulsing `--danger-ring`, and `--pins`). From the repository root with the Python environment active, run:

```bash
node scripts/map_engine.mjs globe out/earth.mp4 \
  --start -155 --end -63 --tilt -10 --size 1080x960 --duration 3 \
  --theme deepOcean \
  --route-arc="66.9,24.8;18.4,-33.9;-67.2,-55.9;-166.5,53.9" \
  --danger-ring="-65,-58,9" --pins="66.9,24.8;-166.5,53.9"
```

The renderer uses local GeoStory Natural Earth land polygons. Its colors are illustrative. Longitude increases eastward, tilt is the latitude at screen center, radius is in fractions of the shorter edge. Use unwrapped longitudes for the desired direction across 180°. The CLI refuses to overwrite a file. Use `BRollCard` with `fit="contain"` in the top pane. Keep projected tracks on their own matching projection. See [R07 & R10](reference-edits.md).
