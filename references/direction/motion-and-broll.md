# 2D Motion Graphics & B-Roll Craft

Distilled 2D motion-design rules for hooks, kinetic typography, UI/data cards, and B-roll overlays inside `insta-short-ai-skill` (implemented in `templates/src/insta-short-ai/core/motion2d.tsx`).

## 1. Non-Negotiable Motion Rules
1. **No linear easing:** Every `interpolate()` uses an easing curve (`MOTION_THEME.ease.out` / `inOut` / `in`) and **always** sets `{ extrapolateLeft: "clamp", extrapolateRight: "clamp" }`. Prefer `spring()` for entrances.
2. **Multi-property entrances:** Animate 2–3 properties together (opacity + `translateY` + `scale`). Never do a lone opacity fade. (`Entrance2D` handles this.)
3. **Stagger everything:** Lists, cards, and hook words enter with 3–5 frame offsets, never all on the exact same frame.
4. **Faster exits:** Exits take ~10 frames vs ~20 frames for entrances (`Exit2D`).
5. **Every still B-roll image gets Ken Burns:** Slow zoom (`1 → 1.08`) + pan (`KenBurns2D`), alternating zoom-in / zoom-out on consecutive stills.
6. **Idle breathing:** Elements on screen > 2 s get subtle `Math.sin(frame / 22)` breathing or float so they feel alive.

## 2. Conflict Resolution with `insta-short-ai-skill` (IMPORTANT)
When combining 2D motion graphics with the 3D toon pipeline, **3D rules win** on shared elements:
- **Captions:** Always use `core/captions.tsx` (1–2 lowercase words, all-white, 92 px Poppins ExtraBold, 70% height, no pop/scale). Do **not** apply `WordReveal2D` or bouncy spring pop to dialogue captions — reserve `WordReveal2D` for **0–2 s hook titles** or **2D intro/outro cards**.
- **No grain over 3D:** `moods.ts` sets `grain: 0` because animated grain causes screen-space flicker/crawl on 3D ink lines. Never layer procedural grain over `<View>` 3D scenes.
- **Fonts:** Use the bundled `Poppins` (`useFonts()` from `core/frame.tsx`) so offline/headless renders never fall back to system fonts.
- **Vertical Safe Zone (9:16 & Split):** Never place 2D HUD/stat cards in `y = 30%–75%` when a 3D character is on screen (face = `30–45%`, torso = `45–65%`, captions = `70%`). Always use `SAFE_ZONES_9x16.topHook` (`top: 140`), `SAFE_ZONES_9x16.topHud` (`top: 180`), or `SAFE_ZONES_9x16.bottomHud` (`top: 1480`, below captions), and inside `SplitScreen2D` use `SAFE_ZONES_SPLIT` (`topCorner`, `topBottomBar`, `bottomCorner`, `bottomFooter`) with `compact` cards/charts.

## 3. Ready-to-Use Components (`core/motion2d.tsx`)
- `Entrance2D`: Spring fade + rise + scale entrance with `delay` and `preset` (`"smooth" | "snappy" | "bouncy"`).
- `Exit2D`: Fast clamped exit over the last 10–12 frames of a `<Sequence>`.
- `WordReveal2D`: Staggered kinetic title/hook reveal (for 2D title cards and hooks).
- `Counter2D`: `tabular-nums` spring-animated number counter (great for stats/prices/years).
- `KpiCard2D` & `MOTION_CARD_THEMES`: Spring-driven 3D-tilt KPI showcase card with animated counter + delta badge (`theme="pop" | "mono" | "glow" | "paper" | "vox" | "editorialLight"`, `compact`, `tilt3D`; adapted from `motion-cards` + V2 reference themes).
- `PaperGridBg2D` (`variant="paper" | "voxDark" | "aeLight"`): Warm editorial grid or dark documentary backdrop.
- `PinnedNote2D` (`title`, `body`, `badge`, `tiltDeg`): Tape-mounted documentary photo/note card with realistic drop shadow.
- `OrbitNodes2D` (`radius`, `count`, `color`): Clean orbiting glowing node ring for minimalist AE-style explainers.
- `BarChart2D`, `LineChart2D`, `ProgressRing2D`: Frame-driven SVG data-viz charts (`theme?: MotionCardThemeName`, `compact?: boolean`; zero third-party animation loops so they never flicker).
- `KenBurns2D`: Smooth zoom + horizontal pan for still images in `public/`.
- `BRollCard`: Rounded, shadowed B-roll container (card or full-bleed) supporting both still images (auto Ken Burns) and `<OffthreadVideo>` clips, with optional top-left badge.
- `CutawayWipe`: Crisp 10–12 frame directional slide, `zoomPunch`, or `foregroundWipe` wrapper (`preset?: "slide" | "zoomPunch" | "foregroundWipe"`).

## 4. Hook & Retention Pacing
- **0.0–1.5 s (Hook):** Movement within the first 15 frames — either a 3D `SWOOP`/`heroLow` or a crisp `WordReveal2D` + `BRollCard` hook.
- **Body:** Alternate 3D character acting with 1.5–3 s `BRollCard` proof cutaways or `Counter2D` stat callouts so a new visual beat lands roughly every 1–3 seconds.
- **SFX Sync:** Place whoosh/pop SFX 2–3 frames **before** a 2D card or cutaway lands (`scripts/build_audio.py` `--sfx` JSON).
