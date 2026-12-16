# Remotion Timeline, Cuts, and B-Roll Assembly

Combines Remotion's core timeline primitives (`<Sequence>`, `<Series>`, `<OffthreadVideo>`) with `insta-short-ai-skill`'s 3D pipeline so every video can mix 3D scenes, B-roll footage, and 2D motion graphics in a single deterministic render.

## 1. Primary Order of Execution
Always build in this order:
1. **3D Core (`insta-short-ai-skill`):** Plan (`plan/plan_src.py`) → 3D characters & sets (`<View>`) → camera beat rig (`poseAt`) → captions (`Captions`) → `-14 LUFS` audio (`scripts/build_audio.py`).
2. **Timeline & Cuts (this guide):** Arrange acts, 3D shots, and B-roll cutaways on the Remotion timeline with `<Series>` and `<Sequence>`.
3. **2D Motion Graphics & B-Roll (`motion-and-broll.md`):** Add kinetic hooks, UI/data cards, Ken Burns stills, and transitions from `core/motion2d.tsx`.

## 2. Choosing the Right Timeline Primitive

- **`<Series>` (adjacent scenes / acts):**
  Use `<Series>` when scenes play back-to-back and shifting one duration should automatically shift later scenes.
  ```tsx
  import { Series, useVideoConfig } from "remotion";

  export const MyVideo: React.FC = () => {
    const { fps } = useVideoConfig();
    return (
      <Series>
        <Series.Sequence durationInFrames={3 * fps}>
          <HookScene />
        </Series.Sequence>
        <Series.Sequence durationInFrames={12 * fps}>
          <Main3DScene />
        </Series.Sequence>
        <Series.Sequence durationInFrames={5 * fps}>
          <PayoffScene />
        </Series.Sequence>
      </Series>
    );
  };
  ```
- **`<TransitionSeries>` (scene transitions via `@remotion/transitions`):**
  `@remotion/transitions` is pre-installed in `templates/`. Use `<TransitionSeries>` with `slide`, `fade`, or `wipe` when transitioning cleanly between a 2D hook/outro and a 3D `<View>` scene (see `src/demo/DemoHybrid.tsx`). Remember that each `<TransitionSeries.Transition durationInFrames={T}>` overlaps adjacent scenes, so total duration = `sum(scenes) - sum(transitions)`.
- **`<Sequence>` (overlays, B-roll cutaways, SFX):**
  Use `<Sequence from={...} durationInFrames={...}>` for B-roll cutaways, UI popups, or 2D callouts layered *over* a continuous 3D scene without interrupting the 3D camera or VO.
  - Pass `layout="none"` when a `<Sequence>` wraps an element that already handles its own positioning, or omit it for full-frame `AbsoluteFill` layers.
- **Derive frame counts from `fps`:**
  Always read `const { fps } = useVideoConfig()` (or `FPS` from `plan.gen.ts`) instead of hardcoding magic frame numbers.

## 3. Embedding B-Roll Video Clips
- Put local clips in `public/` and reference them with `staticFile("broll/clip.mp4")`.
- Use `<OffthreadVideo>` (or `BRollCard` in `core/motion2d.tsx`) for deterministic frame-accurate rendering in headless Chrome.
- **Trimming:** `trimBefore` and `endAt` (or `durationInFrames` on the parent `<Sequence>`) are in frames:
  ```tsx
  import { OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";

  const { fps } = useVideoConfig();
  <Sequence from={4 * fps} durationInFrames={3 * fps}>
    <OffthreadVideo
      src={staticFile("broll/city.mp4")}
      startFrom={2 * fps} // skip first 2 s
      muted // keep VO clean; mix SFX/audio separately
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  </Sequence>
  ```
- **Keep VO intact:** Always mute B-roll (`muted`) when a narrator VO is playing, so background clip audio never fights the `-14 LUFS` voice track.

## 4. V2 Editing Intelligence, Cut Library & SFX Sync
- **Cut Types (`route_video.mjs` `shots[i].direction.cut`):** `hold`, `continuous`, `hard`, `match`, `action`, `J`, `L`, `whip`, `zoomPunch`, `foregroundWipe` (`CutawayWipe` `preset="foregroundWipe"` / `"zoomPunch"`), `splitExpand`, `reaction`, `graphicMatch`, `audioDriven`, `occlusion`, `iris`, `dissolve`.
- **Dynamic Section Rhythm (Never Fixed Speed):**
  - *Hook (0–3s):* Fast, surprising (`1.0–1.5s` beats). *Setup:* Clear (`1.8–2.5s`). *Explanation:* Readable (`2.0–3.2s`). *Suspense:* Deliberate hold/pause. *Climax:* Impact + `zoomPunch`/`whip`. *Ending:* Visual payoff.
- **SFX Lead:** Place transition whoosh/impact SFX **2–3 frames (`~66–100 ms`) before** the visual cut (`scripts/build_audio.py` `--sfx cues.json`) so cuts feel snappy.
- **Check clip metadata first:** Before cutting B-roll, inspect its duration and fps with `ffprobe` so you never extend past the end of the file.

## 4. Compatibility with Sub-Frame Motion Blur (`SUB = 4`)
`insta-short-ai-skill` renders 3D Shorts at `SUB * fps` (120 fps) and averages 4 sub-frames with ffmpeg `tmix`.
- Keep **captions (`Captions`)** keyed to the output frame `n` (`subFrame(g).n`) so text stays razor sharp.
- `core/motion2d.tsx` components accept optional `frame` and `fps` props: pass `frame={n}` and `fps={30}` for sharp UI cards/text, or omit them for motion-blurred 2D motion.

## 5. Shorts vs Long-Form Cut Rules
- **Shorts (9:16):** Keep 3D camera transitions beat-driven (no jarring hard cuts inside a continuous 3D scene). Use `<Sequence>` + `BRollCard` / `CutawayWipe` for intentional 1.5–3 s B-roll proof cutaways, and keep captions visible on top at 70% height.
- **Long Form (16:9):** Use `<Series>` for clean act/scene cuts (3–6 s holds), classic coverage, and zero decorative wipes.
