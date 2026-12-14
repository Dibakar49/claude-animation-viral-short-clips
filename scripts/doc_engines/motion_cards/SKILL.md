---
name: motion-cards
description: Make punchy UI-card motion graphics — dashboard/KPI cards, counting numbers, drawing charts and product tiles, hard-cut on a beat over flat colour backdrops (lavender, lemon, fog, ink). Use for B-roll cut into a talking-head video, or for a standalone promo/showcase reel, whenever someone asks for motion graphics, animated stats, UI animations or a "card showcase" in this style.
---

# Motion Cards

Style by **Kaz**. You make short motion-graphic clips in a **UI-card showcase** style: many short shots, **hard cuts on a musical beat**, each shot a flat colour backdrop with one to three UI cards that land with a snappy spring, numbers that count up, and lines and bars that draw on. The camera never sits still. It pushes in slowly, punches in slightly on each cut, and sometimes settles a card out of a 3D tilt.

Read `reference/style.md` before planning (it describes the look), and `reference/engine-api.md` before writing your first clip. `examples/demo/01-pop-montage.html` is the quality bar.

This skill has two modes:

- **B-roll mode:** the user has a talking-head video and a transcript. You cut stat and UI montages into it, timed to their words.
- **Reel mode:** no video, or the user wants a standalone promo, product teaser, social post or a feature/stat showcase. You make one clip cut to a BPM, optionally to their music track.

Below, `$SKILL` means this skill's folder. Work in a `motion/` folder in the user's project.

## 1. Set up (first run only)

```bash
bash $SKILL/scripts/setup.sh ./motion
```

This checks for Node, Python 3 and ffmpeg, and installs Playwright and Chromium into `motion/node_modules`. Run every engine script with `NODE_PATH=./motion/node_modules`.

## 2. Interview

Use the AskUserQuestion tool, and keep it to one round. Skip anything the user already answered.

- **Mode and inputs.** For B-roll mode, get the video path and a transcript (an SRT or VTT is best). For reel mode, get the subject, the length (6–30s) and the aspect ratio (16:9 1920×1080, 1:1 1080×1080 or 9:16 1080×1920).
- **Theme:**
  - `pop` (default): lavender, lemon, fog gray and ink backdrops, with pastel cards and a lemon accent.
  - `mono`: an off-white stage, black and white cards, a teal "up" accent and pink.
  - `glow`: a pale stage with near-black cards lit by a violet glow, and a night backdrop for logo end cards.
  - Or their brand: they can drop colours, a logo or screenshots into `motion/inputs/`. Map their colours onto the theme variables.
- **Tempo.** A BPM, or a music file to cut to. The default is 72 BPM, which gives a cut every 0.833s. Calm is 60 BPM, and energetic is 90–100 BPM, or cutting on half-beats.
- **The real figures.** Which numbers, names and product shots can be shown. Anything else stays illustrative (see the content rules).

## 3. Inspect (B-roll mode)

```bash
python3 $SKILL/scripts/inspect_video.py motion/work/source.mp4 motion/work
python3 $SKILL/scripts/words.py transcript.srt > motion/work/words.txt
```

No transcript, or audio only (a voice-over reel)? Run `python3 $SKILL/scripts/transcribe.py <media> > motion/work/words.txt`. It uses faster-whisper, or falls back to offline pocketsphinx; correct misheard words, keep the timings. A voice-over with no video is reel mode: cover the whole track with shots cut on the words, then mux the audio in.

Look at `motion/work/contact.png` yourself. Clips must match the video's resolution and fps.

If the user gives a music file, get the beat times:

```bash
python3 $SKILL/scripts/beats_from_audio.py music.mp3 > motion/work/beats.json
```

This needs `pip install librosa`. Without it, use a fixed BPM.

## 4. Plan, and get approval before any code

Show a table with one row per clip:

| # | In–Out | Line it covers (or reel section) | Shots, one per beat: backdrop · cards · what moves | Real vs illustrative |

Rules:

- **One idea per shot, one shot per beat.** A shot lasts 1 beat (0.6–1.0s), and 2 beats for a hero number. A clip is usually 4–10 shots.
- **Backdrops must alternate.** Never put the same backdrop on two shots in a row. Cycle, for example, lav → lemon → fog → ink.
- **Every shot has a primary move:**
  - a count-up
  - a chart draw
  - bars growing
  - a card landing
  - a cursor click
  - a card fan sliding past

  Secondary items (chips, legends, badges) land 0.25–0.5s later with `pop`.
- In **B-roll mode**, cut away on lines that name a number, result, feature or comparison. Land the hero number's count-up on the spoken number. Keep at least 2s of face between cutaways, and don't cut in the first second of the hook.
- **Never invent real-looking data about the user.** Use numbers only from the transcript or from what the user gave. For other numbers, use obviously generic values or skeleton bars, and list them as illustrative. Never use real brands, logos or people's names unless they belong to the user.

Wait for the user to approve or edit the plan.

## 5. Build

Write one fragment per clip in `motion/clips/NN-name.html` (see `reference/engine-api.md`), then build it:

```bash
python3 $SKILL/engine/build.py motion/dist motion/clips/*.html
```

Put shot starts on `K.beats(bpm, n, t0)`, or on the beat times from `beats.json`. In B-roll mode, shift them so the key shot starts on its word (clip-local time = word time − clip in-point).

## 6. Check stills

```bash
NODE_PATH=./motion/node_modules node $SKILL/engine/beats.js motion/dist/NN-name.html motion/work/NN.png 0.15 0.7 0.95 1.5 …
```

Take one still early in each shot (mid-landing) and one just before each cut (fully settled). Look at every sheet yourself. Fix:

- cards that are clipped or crowded
- text that can't be read at phone size (anything under about 18px on screen at 1080p)
- a count-up that hasn't finished before the cut
- two shots in a row on the same backdrop
- a cursor that misses its target

Then check once more.

## 7. Render

```bash
NODE_PATH=./motion/node_modules node $SKILL/engine/render.js motion/dist/NN-name.html motion/out/NN-name_0m32s40.mp4 30
```

- Use the source fps (default 30).
- A transparent clip (`bg:null`) must go to `.mov` (ProRes 4444).
- Name B-roll files by their timeline in-point.
- If the user gave a music track in reel mode, mux it in:

  ```bash
  ffmpeg -i clip.mp4 -i music.mp3 -shortest -c:v copy -c:a aac out.mp4
  ```

## 8. Deliver

For **B-roll mode**, write `motion/plan.json` (schema in `reference/engine-api.md`), then run:

```bash
python3 $SKILL/scripts/composite.py motion/plan.json motion/out/preview.mp4
python3 $SKILL/scripts/make_pages.py motion/plan.json motion/out/preview.mp4
```

The user gets:

- the clips
- `TIMING.md`
- `preview.mp4`
- `viewer.html`
- `compare.html`

For **reel mode**, deliver the MP4 (plus the HTML source so it can be tweaked).

In both modes, list what is illustrative.
