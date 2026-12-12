# Video Director Playbook: Intensity, VO Scripts, Reference Analysis & Stock Assets

Distilled from `mattypark/Motion-graphics-skill` and integrated into `insta-short-ai-skill` so every video has structured preflight, VO scripting, reference reverse-engineering, and licensed asset sourcing.

## 1. Preflight & Environment
Run before starting a new project:
```bash
bash scripts/preflight.sh
```
If the project needs optional stock B-roll, SFX, or VO APIs (Pixabay, Pexels, Freesound, Unsplash, ElevenLabs, Firecrawl):
- Create a gitignored `.env` template with `bash scripts/create_env.sh .` (never ask the user to paste keys in chat; never print or commit `.env`).
- If the user already has a key file with non-standard names, normalize it with `python3 scripts/normalize_env.py <source.env> .env`.

## 2. Video Type → Editing Intensity (1–5)
Match motion density to the video's purpose:
- **5 (Hyper — Shorts / Reels Hooks):** Fast 3D camera beats (`56/min`), punch zooms, `WordReveal2D` hooks, `PillBadge2D` callouts, SFX on every major beat. Zero dead air.
- **4 (High — Social Story / UGC):** Kinetic hooks, B-roll `BRollCard` proof cutaways, `Counter2D` stats, clean `Captions`.
- **3 (Medium — Educational / Explainer):** 3D acting + clear `Counter2D` / `Typewriter2D` callouts, calm music bed.
- **2 (Clarity-first — SaaS / Product):** Clean UI cards, smooth easing, subtle clicks/whooshes; no gimmicks.
- **1 (Restrained — 16:9 Film / Corporate):** Calm 3–6 s holds, zero decorative motion, SRT captions only.

## 3. ElevenLabs VO Script & Audio Intake
When writing a paste-ready ElevenLabs script before building scenes:
- **Word budget** (~2.3–2.6 words/s, leaving ~0.7–1.5 s tail): `15s → 30–38 words`, `30s → 65–75 words`, `60s → 135–150 words`.
- **Formatting:** Write numbers/acronyms as spoken (`"three x faster"`, `"A-I"`). Keep sentences ≤ 14 words. On Eleven v3/v4 use punctuation (`…`, `—`) and `[curious]` / `[warmly]` tags sparingly instead of `<break>` SSML.
- **Intake:** Check returned VO with `ffprobe` + `ffmpeg -af volumedetect`, extract word timestamps (forced alignment / `faster-whisper`) into `vo/timings.json`, then run `python plan/plan_src.py vo/timings.json`.
- **Stem cleanup (if needed):** If a reference or raw VO has background music/noise, split stems with Demucs (`python3 -m demucs -n htdemucs --two-stems=vocals ...`) and master final audio with `scripts/build_audio.py` to `-14 LUFS`.

## 4. Reference-Video Reverse Engineering (Private Analysis Only)
If the user provides a reference video (max 15 s analyzed):
```bash
bash scripts/analyze_ref.sh ref.mp4
```
This outputs `info.txt`, a 4 fps contact sheet (`sheet.jpg`), scene-cut timestamps (`cuts.txt`), `spectrogram.png`, and `audio.wav` inside `cache/` (keep outside git and never ship or copy distinctive characters/designs).

## 5. Stock B-Roll & SFX Sourcing + `manifest.json`
- **Zero-download deterministic SFX:** Run `node scripts/gen_sfx.mjs public/sfx` and `node scripts/gen_track.mjs public/sfx` for instant CC0/original `whoosh.wav`, `pop.wav`, `tick.wav`, `bass.wav`, `pad.wav`, and `track.wav`.
- **Stock APIs (when `.env` keys are set):**
  - **Pixabay / Pexels:** Download B-roll clips/stills locally into `public/broll/` (no hotlinking).
  - **Freesound:** Prefer `Creative Commons 0` (`previews["preview-hq-mp3"]`); log `username` + `url` for CC-BY.
- **License rule:** Log every downloaded asset (path, source URL, author, license) in `manifest.json` and never ship `reference-only` assets in a final render.
