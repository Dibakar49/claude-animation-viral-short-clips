# Post-Render Viral Effects & Talking-Head FX (`scripts/fx.py`)

Adds **56 stackable viral video effects** (face-tracked, behind-head cutout via MediaPipe + YuNet, glass widgets, 3D orbits, spotlights, knockout text, speed ramps, confetti slam, etc.) to **any MP4** — either as an optional **Step 4 post-pass** on a rendered Remotion video or directly on a user's talking-head video.

> **License Note:** `scripts/fx.py` and `scripts/words.py` are from `Vibha-Ramprakash/claude-video-effects` under the **PolyForm Noncommercial License 1.0.0** (personal / non-commercial use; see `THIRD_PARTY_NOTICES.md`).

## 1. Setup (Once, When Using Post-FX)
Install the optional vision dependencies into your Python environment (e.g., `.venv`):
```bash
pip install -r scripts/fx_requirements.txt
# Includes: numpy, opencv-python, pillow, mediapipe
```
For word-level timing extraction (`scripts/words.py`), `faster-whisper` is used (or `mlx-whisper` on Apple Silicon).

## 2. Workflow (Word Timing → Plan → Check Stills → Render)
1. **Optional word timestamps:**
   ```bash
   python3 scripts/words.py input.mp4
   # Outputs input.words.json with {"w", "s", "e"} per word
   ```
2. **Write a `<video>_effects.json` plan** (short 1.5–4 s windows look best; put camera effects like `locked-on`, `lean-in`, `spotlight` first when overlapping):
   ```json
   {
     "effects": [
       {"fx": "spotlight", "start": 1.5, "end": 4.0, "text": "20 SEC"},
       {"fx": "confetti-slam", "start": 17.0, "end": 19.5, "text": "KAMAAL!"}
     ]
   }
   ```
3. **Check stills first (fast):**
   ```bash
   # Add --cartoon for 3D cartoon Remotion renders (fast, deterministic y=38% anchor, no ML face tracker needed):
   python3 scripts/fx.py --cartoon --plan video_effects.json input.mp4 out/fx_check.png --still 2.8,18.2
   # Omit --cartoon for real talking-head MP4s (uses MediaPipe + YuNet face/person tracking):
   python3 scripts/fx.py --plan video_effects.json input.mp4 out/fx_check.png --still 2.8,18.2
   ```
   Inspect the PNGs to verify nothing covers the face or the `70%` `Captions` band.
4. **Render final MP4 (preserves original `-14 LUFS` audio):**
   ```bash
   python3 scripts/fx.py --cartoon --plan video_effects.json input.mp4 out/final_fx.mp4
   ```
   Single-effect shortcut (no JSON needed):
   ```bash
   python3 scripts/fx.py orbit input.mp4 out/orbit.mp4 --start 3 --end 6
   ```
   List all 56 effects & options anytime:
   ```bash
   python3 scripts/fx.py --list
   ```

## 3. Compatibility with `insta-short-ai-skill` (Where It Fits Best)
- **Apply only on key story beats (1.5–3 s windows), not wall-to-wall:** Use 2–3 targeted effects per 20 s Short where they amplify a punchline, reveal, or payoff (e.g. `reject-stamp` / `tape-label` on a problem beat, `speed-ramp` / `lean-in` on a transition, `confetti-slam` / `spotlight` on the payoff).
- **Protect `Captions` (70% height) & Hero Face (30–45%):** When applying `fx.py` onto a Remotion-rendered Short that already has burned-in `Captions`, prefer upper-frame effects (`confetti-slam`, `countdown-flip`, `reject-stamp` with `y: 0.18–0.24`, `speed-ramp`, `locked-on`) so both the face and `70%` captions stay 100% readable.
- **No double-compression:** Render the Remotion source at high quality (`--crf 16` or `17`) before running `fx.py`.

## 4. Effect Categories (56 Effects)
- **Camera & Cutouts:** `locked-on`, `lean-in`, `slow-push`, `speed-ramp`, `over-the-shoulder-zoom`, `orbit`, `carousel-spin`, `logo-pop`, `rabbit-hole`, `dot-reveal`
- **Behind-Head Typography & Worlds:** `backdrop-word`, `spotlight`, `glitter-spotlight`, `red-collage`, `pastel-word`, `huge-strike`, `crayon-write`, `fire-word`, `knockout-text`, `confetti-slam`, `led-sign`, `match-cut`, `cover-star`
- **Glass Widgets, UI & Proof Cards:** `glass-widgets`, `liquid-glass-graph`, `apple-toggles`, `checklist`, `todo`, `messages`, `comment-box`, `tap`, `headline-wall`, `headline-box`, `split-headline`, `profile-wall`, `place-in-grid`, `broll-split`, `phone-fan`, `fan-build`, `tier-list`, `the-bill`, `timeline`, `wave-trim`, `select-resize`, `tape-label`
- **Grades & Graphic Overlays:** `moody`, `swipe`, `pause-point`, `uninstall`, `reel-frame`, `shortcut-rain`, `reject-stamp`, `countdown-flip`, `scribble`, `noise`, `lineup`
