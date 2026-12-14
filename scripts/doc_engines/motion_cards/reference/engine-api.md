# Writing a clip

A clip is an HTML fragment in `motion/clips/NN-name.html`. `engine/build.py` wraps it with the engine (`cards.js`), `base.css` (themes and components), fonts and a cursor into one self-contained page. In that page, `seek(t)` draws the frame at time `t`.

Every style is a pure function of `t`: there are no CSS transitions, no timers and no `@keyframes`. That is what lets the renderer take motion-blur subframes.

Opening a built page in a browser loops it as a preview.

## Fragment skeleton

```html
<title>03 Launch stats</title>
<style>/* clip-specific CSS */</style>

<div data-slot="film">
  <section class="shot" id="s1">
    <div class="a lbl" style="left:300px;top:330px" data-in="0" data-fx="fade">Total sales</div>
    <div class="a huge" style="left:290px;top:390px" data-in="0" data-count="0>132.8" data-dec="1" data-pre="$" data-suf="K"></div>
    <div class="a" style="left:1100px;top:420px" data-in="0.42" data-fx="pop"><span class="chip">+434%</span></div>
  </section>
  <section class="shot" id="s2"> … </section>
</div><!--/film-->
<div data-slot="over"> <!-- optional: persistent overlay across all shots (corner captions, logo bug) --> </div><!--/over-->

<script>
const B = K.beats(72, 9);          // shot start times, one per beat
K.film({
  W:1920, H:1080, T:B[8], theme:'pop',   // theme: pop | mono | glow ; bg:null → transparent (.mov)
  shots:[
    {el:'s1', t:B[0], bg:'lav', cam:{from:1.0, to:1.05}},
    {el:'s2', t:B[1], bg:'lemon', cam:{tilt:[10,-14]}},
  ],
  cursor:{size:40, show:[[B[1],B[2]]], clicks:[B[1]+0.5], keys:[[B[1],1400,860],[B[1]+0.45,1045,405]]},
  update:(t)=>{},                   // optional per-frame hook
});
</script>
```

A shot runs from its `t` to the next shot's `t`, and the cut between them is hard. The last shot runs to `T`.

## Shot options

| Key | Meaning |
|---|---|
| `bg` | A theme token (`lav`, `lemon`, `fog`, `ink`, `night`, `cream`, `mint`, `orange`, `grape`, `white`, `bg`) or a `#hex` value. |
| `cam.from` / `cam.to` | Scale at the start and end of the shot (slow push). The default is 1.05 → 1. Use 1.15–1.3 when the cards are small. |
| `cam.tilt:[rx,ry]` | Degrees of 3D tilt that settle to flat on a soft spring. |
| `cam.spin` | Degrees of z-rotation that settle to 0. |
| `cam.tx` / `cam.ty` | Pixels of pan across the shot. |
| `cam.punch` | Punch-in on the cut. The default is 0.035; use 0 for none. |
| `update(lt,t,node)` | A per-frame hook with shot-local time, for custom behaviour (a tooltip following a dot, a pill changing colour on a click). |

## Element attributes (times are shot-local seconds)

| Attribute | Effect |
|---|---|
| `data-in="0.1"` + `data-fx` | Enter. The effects are `rise` (default), `drop`, `left`, `right`, `pop`, `zoom`, `flip`, `fade`, `wipe` and `none`. |
| `data-out="0.7"` | Quick blur-fade exit. |
| `data-count="0>54.3"` | Count-up. The options are `data-at`, `data-dur` (0.7), `data-dec`, `data-pre`, `data-suf`, `data-comma` (decimal comma, e.g. 50,57%) and `data-sep=","` (thousands separator). |
| `data-draw` | On an SVG `<path>`, draws the stroke from `data-at` over `data-dur` (0.8). |
| `data-grow="y"` or `"x"` | A bar grows from its base on a spring at `data-at`. |
| `data-drift="-160,0"` | Pixels travelled over the whole shot (parallax / fan slide). |
| `data-type` | A typewriter effect on the element's text. |

The engine owns `transform`, `opacity` and `filter` on any element that has these attributes. Position animated elements with `left`/`top`, and put any extra CSS transform on a wrapper or child element.

## Helpers (`window.K`)

| Helper | Purpose |
|---|---|
| `K.beats(bpm, n, t0)` | Beat times. |
| `K.line(points)` / `K.area(points, baseY)` | Smooth SVG path data. |
| `K.pts(values, w, h, lo?, hi?)` | Values → points in a w×h box. |
| `K.wave(n, seed)` | A deterministic lively series for illustrative charts. |
| `K.track(v0, [[t, v, spring?]…])` | A spring-driven value over time. Presets are `K.SNAP`, `K.LAND`, `K.POP`, `K.SOFT`, `K.CAM`, `K.INSTANT`. |
| `K.step(v0, [[t, v]…])` | A value that jumps (e.g. a colour on a click). |
| `K.path(keys)` | An eased point path. |
| `K.eo`, `K.eo5`, `K.eio`, `K.clamp`, `K.lerp`, `K.setText` | Easing and small utilities. |

If you inject elements with JS (bar groups, for example), do it **before** `K.film(...)` so their data attributes are picked up. See the `bars()` helper in the example.

## Components (`base.css`)

| Component | Classes |
|---|---|
| Cards | `.card` plus `ink`, `lav`, `lemon`, `cream`, `mint`, `orange`, `grape`, `white`, `glow`. Add `.flat` for no shadow. |
| Type | `.lbl` (small uppercase), `.sub` (muted), `.mid` (44px), `.big` (88px), `.huge` (150px) |
| Chips | `.chip` plus `ink`, `up`, `lav`, `glow`, `ghost` |
| Other | `.pill` / `.pill.glow` (floating pills), `.avatar`, `.bar`, `.grid-line`, `.skel` (skeleton text line), `.dot`, `.caption` |

Layout helpers are `.a` (absolute), `.row` and `.col`.

## plan.json (B-roll mode)

```json
{
  "title": "My video",
  "video": "work/source.mp4",
  "fps": "30",
  "clips": [
    {"id":"01","title":"Launch stats","line":"“we did 132K in sales…”","in":12.4,"out":19.1,"kind":"full","file":"out/01-launch-stats_0m12s40.mp4"}
  ],
  "notes": ["All chart shapes are illustrative; only $132.8K is real."]
}
```
