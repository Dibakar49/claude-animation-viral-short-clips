# 3D Kaz

Make low-poly 3D explainer videos with Claude: blocky characters, flat-shaded
sets, a counter HUD in the corners and italic captions, rendered to MP4. It
suits "What if…" stories, escalating-scale explainers and narrated shorts.

Give Claude a script or an idea. It plans one shot per sentence, builds each
shot from a kit of ready-made sets, props and characters, shows you a contact
sheet for approval, then renders the video.

## What you get

| Part | What it does |
| --- | --- |
| `make-3d-video` skill | The full workflow: script → shot list → stills check → MP4 |
| Studio renderer | Films every frame in a headless browser and encodes with FFmpeg |
| Scene kit | Outdoor, indoor and space sets; houses, trees, roads, cars, furniture, traffic lights, planets, a black hole; posable people with walk, idle and sit |
| Overlay | Corner HUD (value, status, sub-label, alert counter), captions, info cards, title cards |
| Timing helper | Finds the pauses in a voiceover and matches each line of the script to a cut point |
| Examples | Four complete projects to copy from: `luck-demo` (20 s), `dreams`, `road-to-ww2`, `two-moons` |

## Installing

In the Claude app, open the `3d-kaz.plugin` file and accept it. In Claude Code, unzip it and run
`/plugin install` on the folder, or add it to your own marketplace.

## Using it

Install the plugin, then ask in plain words:

- "Make a 3D Kaz video from this script: …"
- "Make a low-poly What If video about never needing sleep, 60 seconds, vertical"
- "Render the 3D Kaz demo"

Options you can ask for: 16:9 or 9:16, 720p up to 4K, your own voiceover
file, your own HUD labels, or no HUD.

## Requirements

- Node.js 18 or newer
- FFmpeg on the PATH
- Playwright with Chromium (`npm install playwright && npx playwright install chromium` if the machine doesn't have it)
- Python 3, for the timing helper (optional: `faster-whisper` for word-level timing)
- Internet access to npm on first setup, to fetch three.js

No graphics card is needed. A 20-second 720p video renders in about two
minutes on two CPU cores.

## Running the studio by hand

```bash
cd skills/make-3d-video/studio
npm install
node render.js examples/luck-demo --stills    # one still per shot + a contact sheet
node render.js examples/luck-demo             # full render -> examples/luck-demo/out/video.mp4
node render.js my-project --size 1080x1920 --audio voice.mp3
node render.js my-project --shots 2,5         # re-render only those shots
python3 tools/timing.py voice.mp3 beats.txt   # cut points for a voiceover, one beat per line
```

A project is a folder holding one `shots.js`. The kit reference is in
`skills/make-3d-video/references/kit-api.md`, and the style guide in
`skills/make-3d-video/references/style-and-planning.md`.

## Limits

- No voice, music or sound effects are generated. Bring your own audio file.
- No bloom, depth of field or motion blur; glow is done with emissive colour.
- Characters are posed by rotating limbs. There is no lip-sync or finger animation.
- Vertical video needs shots framed for it; landscape framings crop tightly.

## License

Free to use, including for monetised and client videos. You may not sell or
repackage the plugin itself. Full terms are in `LICENSE`; third-party tools
are listed in `THIRD-PARTY-NOTICES.md`.

Copyright (c) 2026 GrowKaz.
