# Raw Footage Assembly, Audio-First Cuts & EDL (`scripts/video_use/`)

Integrates `browser-use/video-use` (MIT) into `insta-short-ai-skill` for cleaning, grading, cutting, and inspecting **raw camera takes, talking-head footage, or B-roll clips** (before or alongside Remotion `<OffthreadVideo>` and `scripts/fx.py`).

## 1. Helpers in `scripts/video_use/`
- `transcribe.py <video>` / `transcribe_batch.py <videos_dir>`: ElevenLabs Scribe word-level verbatim ASR (cached per source; requires `ELEVENLABS_API_KEY` in `.env`). For local offline word timing without an API key, use `scripts/words.py` (`faster-whisper`).
- `pack_transcripts.py --edit-dir <dir>`: Converts raw word JSONs into phrase-level `takes_packed.md` (breaks on silence ≥ 0.5 s or speaker change) for token-efficient cut planning.
- `timeline_view.py <video> <start> <end>`: Renders a filmstrip + audio waveform PNG at any cut boundary (`±1.5 s`) to verify zero visual jump and zero audio pop.
- `grade.py <in> -o <out>`: Auto-corrects exposure/contrast/saturation via `ffmpeg signalstats` (capped ±8%), or applies presets (`subtle`, `neutral_punch`, `warm_cinematic`).
- `render.py <edl.json> -o <out>`: Per-segment extract → 30 ms boundary audio fades → lossless `-c copy` concat → PTS-shifted overlays → subtitles LAST (`--preview` for fast 720p).

## 2. Hard Production Rules (Non-Negotiable)
1. **30 ms audio fades at every cut boundary:** `afade=t=in:st=0:d=0.03,afade=t=out:st={dur-0.03}:d=0.03` prevents audible pops (`render.py` handles this automatically).
2. **Never cut inside a word:** Snap every cut edge to a word boundary and pad `30–200 ms` (50 ms before / 80 ms after is a solid default) to absorb ASR timestamp drift.
3. **Silences ≥ 400 ms** are the cleanest cut targets; `< 150 ms` is unsafe without checking `timeline_view.py`.
4. **Per-segment extract → lossless concat:** Avoid re-encoding every segment when adding overlays; shift overlay timestamps with `setpts=PTS-STARTPTS+T/TB` and burn subtitles **last**.
5. **Inspect every cut boundary:** Run `timeline_view.py` on the rendered output at cut boundaries (`±1.5 s`) and check `ebur128` loudness (`-14 LUFS`) before delivery.

## 3. How It Fits With the Rest of the Skill
- **3D + 2D Remotion Shorts:** Use `video_use/grade.py` and `video_use/render.py` (or `timeline_view.py`) to pre-clean, auto-grade, and trim raw B-roll clips before dropping them into `public/broll/` for `<OffthreadVideo>` / `BRollCard`.
- **Talking-Head / Raw Footage Edits:** Transcribe (`words.py` or `video_use/transcribe.py`) → pack (`pack_transcripts.py`) → cut (`video_use/render.py`) → add viral effects (`scripts/fx.py`) → verify boundaries (`timeline_view.py`).
