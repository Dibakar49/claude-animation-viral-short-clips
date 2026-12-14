# The Motion Cards look

This style was distilled from Kaz's three reference edits: a pastel stat montage, a mono fintech card sequence and a glowing night-UI timeline. When in doubt, match these rules.

## Rhythm

- **Hard cuts on the beat.** At 72 BPM there is one cut every 25 frames (0.833s) at 30 fps. Never cross-dissolve between shots, and never wipe.
- Within a shot, something must still be moving at the moment of the cut. A shot never sits still: the camera push and drift continue until the next cut.
- A shot's primary move lands within the first ~0.35s. Secondary chips land 0.25–0.5s after that. By ~0.7s everything is settled but still drifting.
- A hero number can hold for 2 beats while its value keeps ticking (for example $131.7K → $132.8K).

## Composition

- **Backdrops.** Each shot is a full-bleed flat colour. There are no gradients on backdrops and no textures. Alternate the backdrop every shot.
- **Layout.** Use 1–3 cards per shot, clustered near the centre and overlapping slightly. Cards stack in depth, and a small chip card often overlaps a big card's corner.
- **Hero numbers** are very large (150–230px at 1080p), set tight (letter-spacing −0.05em), with a tiny uppercase label above and a lemon chip hanging off the end.
- **Card anatomy:**
  - a small label (13–22px)
  - a big value (40–90px)
  - a visual (bars, a line, blocks or a ring)
  - a pill button or chip at the bottom
- **Scale.** Keep things legible at phone size, and scale the camera so the cluster fills about 60% of the frame.

## Colour

| Token | `pop` | `mono` | `glow` |
|---|---|---|---|
| backdrops | `--lav` #A89FCF, `--lemon` #F2F264, `--fog` #D9D9D9, `--ink` #141414 | `--bg` #EFEEF3 | `--bg` #E4E4E7, `--night` #05050A |
| cards | cream, mint, lav, lemon, ink, white, orange + peach stripes, grape bars | white and ink | `.card.glow`, near-black with a violet radial glow |
| accent | lemon chips, `--up` green for deltas | teal `--up`, pink for secondary | violet #8B5CF6 |

The rule is **colour contrast between card and backdrop**: a lemon card never sits on a lemon backdrop.

## Motion vocabulary (engine `data-fx`)

| Move | Use |
|---|---|
| `rise` | The default card landing: up from 46px, with blur clearing, on a spring with a light overshoot. |
| `left` / `right` | Side cards and card fans, often combined with a shot `data-drift` so the whole row slides past. |
| `pop` | Chips, badges, avatars and dots. A bouncy scale-up. |
| `flip` | A dark chart card tipping up from rotateX 62°. |
| `zoom` | A big element settling down from 1.25×. |
| count-up | Every number that appears must count, from about 70% of its value (or from 0 for a hero number), easing out hard. |
| draw | Every line chart draws on, left to right, in about 0.6s. Dashed comparison lines fade in instead. |
| grow | Bars grow from the baseline on a spring, staggered 40ms apart. |
| cursor | The arrow cursor glides in on an arc, presses (scale 0.86) and releases. The clicked element changes state on the press (a bar turns ink, a pill fills). |
| camera | Each shot pushes in or out by 4–10%, punches in 3.5% on the cut, and can settle out of a tilt like `cam:{tilt:[10,-14]}` (from `mono`, where cards arrive rotated in 3D). |

## Theme notes

- **mono** (from the fintech reference): one card per shot, centred and small in the frame. The card arrives with a 3D tilt and turns flat while its number counts up. A green "↑ 24% last month" delta chip fades in after the count. Charts are area charts with a soft teal fill and a white tooltip pill that follows the peak dot.
- **glow** (from the travel timeline reference):
  - Pill chips morph into cards: a "Go!" pill fills violet on a click, then the next shot shows the card.
  - Stacked mini-pills peek above and below the main card.
  - Progress arcs and bars are violet with a white knob.
  - The frame has tiny corner captions ("UI Cards", "Timeline").
  - It ends on a night backdrop with a logo mark and wordmark that `pop` in.

## Banned

- Cross-dissolves.
- Slow ease-in-out "corporate" moves.
- Particles and lens flares.
- Stock drop-shadows heavier than the theme's `--shadow`.
- More than 3 cards in a shot.
- Two shots in a row on the same backdrop.
- Text under ~18px on screen.
- Real brands, logos or people that aren't the user's.
- Made-up figures presented as real.
