# motion-cards

A Claude skill by **Kaz** for making UI-card showcase motion graphics.

Each clip is built from many short shots, hard-cut on a musical beat. Each shot sits on a flat colour backdrop (lavender, lemon, fog or ink). Cards land with a snappy spring, numbers count up, charts draw on, and a cursor clicks. The camera keeps pushing, punches in on each cut and settles out of 3D tilts.

It works in two modes:

- **B-roll mode:** give it a talking-head video and its transcript, and it cuts stat montages in on your words.
- **Reel mode:** give it a subject and a BPM (or a music track), and it makes a standalone promo or showcase reel.

It has three themes:

- `pop`: pastel and acid colours.
- `mono`: black and white fintech cards.
- `glow`: night UI with violet light.

You can also swap in your own brand colours.

## Install

Copy `skills/motion-cards` into `~/.claude/skills/` (or your project's `.claude/skills/`), or upload the zip as a skill in the Claude app.

It needs Node 18+, Python 3 and ffmpeg. On first run it installs Playwright and Chromium into a local `motion/` folder.

## Use

Ask Claude for "motion cards" or "UI card motion graphics", or run `/motion-cards`.

## Credits

The rendering pipeline (renderer, contact sheets, compositing, viewer and compare pages) is adapted from [motion-broll](https://github.com/Barty-Bart/motion-graphics) by Bart, under the MIT licence (see `LICENSE`). The Geist fonts are under the OFL.
