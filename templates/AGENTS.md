# AGENTS.md — Remotion Project Starter

This project was created from `insta-short-ai-skill/templates/`.

## Quick Reference
- **Unified import:** Import 3D, transitions, captions, and 2D motion/B-roll components from `./insta-short-ai` (`src/insta-short-ai/index.ts`).
- **Live examples:** See `src/demo/Demo.tsx` (3D stills/moods), `src/demo/DemoMove.tsx` (3D beat rig + `SUB=4` motion blur), `src/demo/DemoViral.tsx` (hybrid stick-limb + `worldKit` + `vehicleKit`), and `src/demo/DemoHybrid.tsx` (2D hook + `<TransitionSeries>` + 3D scene + 2D stat card + `Captions`).
- **Word-anchored planner:** Edit `plan/plan_src.py` and run `python3 plan/plan_src.py vo/timings.json` to generate `src/plan.gen.ts`.
- **Commands:**
  - `npm run typecheck` — run `tsc --noEmit` before every bundle/render
  - `npm run studio` — open Remotion Studio
  - `npm run still` — render baseline `Demo` still (`--gl=angle --timeout=240000`)
- **Rules:** Keep every frame a pure function of `frame`/`t` (zero `Math.random`, `Date.now`, `performance.now`), keep dialogue captions on `Captions` (all-white, 70% height), and never add procedural grain over 3D `<View>` scenes.
