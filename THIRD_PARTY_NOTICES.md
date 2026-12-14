# Third-party notices

This skill's own files are under the MIT license in `LICENSE`. The items below are third-party code or assets included
in `templates/`, each under its own license. Their notices must be kept in copies and derived works.

| Item | Author | License | Used in |
|---|---|---|---|
| Hash without Sine | David Hoskins | MIT | `templates/src/insta-short-ai/post/shaders.ts` (2 copies), `templates/src/insta-short-ai/mat/materials.ts`, `templates/src/insta-short-ai/mat/sky.tsx` |
| three.js shader chunks (modified copies of `gradientmap_pars_fragment`, `map_fragment`, `lights_toon_pars_fragment`, `emissivemap_fragment` in the source, plus runtime string patches) | three.js authors | MIT | `templates/src/insta-short-ai/mat/materials.ts`, `templates/src/insta-short-ai/char/material.ts`, `templates/src/insta-short-ai/core/liquid.tsx`, `templates/src/insta-short-ai/core/shadows.ts` |
| Mulberry32 (JavaScript form as published by bryc) | Tommy Ettinger | CC0 1.0 (credited as a courtesy) | `templates/src/insta-short-ai/mat/paint.ts` |
| FNV-1a string hash | Glenn Fowler, Landon Curt Noll, Kiem-Phong Vo | Public domain (credited as a courtesy) | `templates/src/insta-short-ai/mat/paint.ts`, `templates/src/insta-short-ai/char/Character3D.tsx` |
| Poppins (fonts) | Indian Type Foundry | SIL Open Font License 1.1; see `templates/public/fonts/OFL-Poppins.txt`. Not covered by the MIT license. | `templates/public/fonts/` |

`core/shadows.ts` replaces three.js's interleaved gradient noise with 0.0 at runtime; no noise code is included.

Techniques that are implemented from a published description, with no code copied:
- the 13-tap downsample and the tent upsample in the bloom chain (J. Jimenez, 2014 presentation);
- the soft-knee bloom threshold (as in K. Takahashi's Kino Bloom; the code is original);
- the background-spread clamp in the depth-of-field gather (an idea from D. Gustafsson, "Bokeh depth of field in a
  single pass", 2018; the code is original);
- Remotion timeline/sequencing/video-embedding patterns (`references/direction/remotion-editing.md`) distilled from
  `remotion-dev/skills` (MIT);
- 2D motion-design rules, component patterns, and deterministic SFX/track synthesis (`references/direction/motion-and-broll.md`,
  `templates/src/insta-short-ai/core/motion2d.tsx`, `scripts/gen_sfx.mjs`, `scripts/gen_track.mjs`) adapted from
  `haidrrrry/claude-remotion-skill` (MIT);
- Director preflight, reference-analysis, and `.env` tooling (`references/direction/director-and-assets.md`,
  `scripts/preflight.sh`, `scripts/analyze_ref.sh`, `scripts/create_env.sh`, `scripts/normalize_env.py`) adapted from
  `mattypark/Motion-graphics-skill` (MIT);
- 56 post-render & talking-head video effects (`scripts/fx.py`, `scripts/words.py`, `scripts/fx_requirements.txt`,
  `models/`, `fonts/`, `references/direction/post-effects.md`) from `Vibha-Ramprakash/claude-video-effects`:
  - **Required Notice:** Copyright (c) 2026 Vibha Ramprakash (`https://github.com/Vibha-Ramprakash/claude-video-effects`), licensed under **PolyForm Noncommercial License 1.0.0** (`https://polyformproject.org/licenses/noncommercial/1.0.0`) — strictly personal/non-commercial use only.
  - `models/yunet.onnx` (`face_detection_yunet_2023mar`, OpenCV Zoo): MIT License.
  - `models/selfie_segmenter.tflite` (MediaPipe Selfie Segmenter): Apache License 2.0.
  - `fonts/` (`Anton`, `ArchivoBlack`, `InstrumentSerif`, `Inter`, `Montserrat`, `PermanentMarker`, `PlayfairDisplay`, `SpaceMono`): SIL Open Font License 1.1 (see `fonts/OFL-*.txt` and `fonts/LICENSE-PermanentMarker.txt`).
- Raw footage EDL cutting, auto-grading, transcript packing, and filmstrip+waveform QA (`scripts/video_use/`,
  `references/direction/footage-and-edl.md`) from `browser-use/video-use` (Copyright (c) 2026 Browser Use, MIT License);
- Frame-driven SVG data-viz chart patterns (`BarChart2D`, `LineChart2D`, `ProgressRing2D` in `core/motion2d.tsx`)
  adapted from `iart-ai/data-animation-skills` (Copyright (c) 2026 iart.ai, MIT License);
- Animated map engine (`scripts/kaz_map/`, `references/direction/maps-and-split.md`) from Kaz Map Animation
  (proprietary — see `scripts/kaz_map/rights/OWNERSHIP_AND_RIGHTS.txt`; Natural Earth public-domain borders via
  world-atlas/us-atlas/topojson-client under ISC License);
- GeoStory 2.5D map plate & on-map character sprite engine (`scripts/geo_story/`, `references/direction/maps-and-split.md`)
  from GeoStory Studio Pack v2.2 (Natural Earth borders via world-atlas/topojson-client under ISC License; Three.js &
  Playwright under MIT/Apache-2.0);
- 17 ready 3D Places & 84 3D Props (`templates/src/insta-short-ai/kit/`, `scripts/sheet.mjs`, `references/direction/anatomy-and-places.md`)
  adapted from `foziscribe-clips`;
- 3D Anatomy & Medical Cutaway Engine (`scripts/zack_3d/`, `scripts/anatomy_engine.mjs`, `references/direction/anatomy-and-places.md`)
  from `zack-d-films-style` (MakeHuman GLBs `manA.glb`/`manB.glb` & procedural textures under CC0 1.0, Three.js under MIT,
  Fredoka font under SIL OFL 1.1; see `scripts/zack_3d/CREDITS.md`);
- Documentary & Storytelling Engines (`scripts/doc_engines/`, `scripts/story_engine.mjs`, `references/direction/documentary-and-story.md`):
  `kaz-documentary` (evidence board + vintage 2D silent film), `detailed-animation2` (cel-vector biography),
  `pixel-story-video` (retro pixel-art side-scroller), `infographics-by-kaz`, `cartoon-explainer-by-kaz`,
  `growkaz-cutout-tales`, and `3d-kaz` (Three.js under MIT; `scripts/kaz_studio_kit/licenses/3d-kaz-LICENSE`);
- Kaz Studio Free (`scripts/map_route/`, `scripts/kaz_studio_kit/`, `scripts/doc_engines/{kurzgesagt,motion_cards}/`,
  `KpiCard2D` / `MOTION_CARD_THEMES` in `core/motion2d.tsx`): MIT (`motion-cards` Copyright (c) 2026 Bart,
  `scripts/kaz_studio_kit/licenses/motion-cards-LICENSE`), GSAP (`vendor/gsap.min.js`), SIL OFL 1.1 fonts (`Inter`,
  `Inter Tight`, `JetBrains Mono`, `Pixelify Sans`, `Poppins`), and Lucide icons (ISC).

---

## Hash without Sine

```
Copyright (c) 2014 David Hoskins.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## three.js

```
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## Mulberry32

Mulberry32 is by Tommy Ettinger and is dedicated to the public domain under CC0 1.0
(https://creativecommons.org/publicdomain/zero/1.0/). No notice is required; it is credited here as a courtesy.

## FNV-1a

The FNV hash by Glenn Fowler, Landon Curt Noll and Kiem-Phong Vo is in the public domain. No notice is required; it
is credited here as a courtesy.

## Poppins

Poppins is copyright The Poppins Project Authors (Indian Type Foundry) and is licensed under the SIL Open Font
License, Version 1.1. The full license is in `templates/public/fonts/OFL-Poppins.txt`. It is not covered by this
skill's MIT license.
