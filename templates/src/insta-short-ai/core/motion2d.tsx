// Native 2D motion graphics, kinetic hooks, counters, Ken Burns, and B-roll cutaway components.
// Built for Remotion 4 + insta-short-ai: deterministic, clamped easings, optional `frame`/`fps` overrides
// so overlays stay razor-sharp during SUB=4 sub-frame motion blur renders (pass `frame={n} fps={30}`).
import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const MOTION_THEME = {
  colors: {
    bg: "#211e1b",
    surface: "rgba(45, 39, 33, 0.94)",
    border: "rgba(255, 255, 255, 0.14)",
    text: "#ffffff",
    muted: "#c9baaa",
    accent: "#dec094",
  },
  font: "Poppins, 'Noto Sans Devanagari', sans-serif",
  spring: {
    smooth: { damping: 22, stiffness: 120, mass: 1 },
    snappy: { damping: 18, stiffness: 200, mass: 0.8 },
    bouncy: { damping: 12, stiffness: 160, mass: 0.9 },
    crisp: { damping: 24, stiffness: 260, mass: 0.7 },
    punch: { damping: 14, stiffness: 280, mass: 0.75 },
  },
  ease: {
    out: Easing.bezier(0.22, 1, 0.36, 1),
    inOut: Easing.bezier(0.42, 0, 0.58, 1),
    in: Easing.bezier(0.55, 0, 1, 0.45),
  },
} as const;

/** Safe-zone layout presets for 1080x1920 vertical Shorts so 2D HUD cards never cover the 3D hero (30-65%) or captions (70%). */
export const SAFE_ZONES_9x16 = {
  topHook: { position: "absolute" as const, top: 140, left: 64, right: 64 },
  topHud: { position: "absolute" as const, top: 180, left: 72, right: 72 },
  bottomHud: { position: "absolute" as const, top: 1480, left: 72, right: 72 },
} as const;

/** Safe-zone layout presets inside each 50% pane of SplitScreen2D so HUD cards & charts never overlap the divider or 3D hero face. */
export const SAFE_ZONES_SPLIT = {
  topCorner: { position: "absolute" as const, top: 44, right: 36, maxWidth: 420 },
  topBottomBar: { position: "absolute" as const, bottom: 44, left: 48, right: 48 },
  bottomCorner: { position: "absolute" as const, top: 44, right: 36, maxWidth: 400 },
  bottomFooter: { position: "absolute" as const, bottom: 36, left: 48, right: 48 },
} as const;

type SpringPreset = keyof typeof MOTION_THEME.spring;
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useTiming = (frameOverride?: number, fpsOverride?: number) => {
  const cur = useCurrentFrame();
  const cfg = useVideoConfig();
  return { frame: frameOverride ?? cur, fps: fpsOverride ?? cfg.fps, durationInFrames: cfg.durationInFrames };
};

/** Multi-property spring entrance (opacity + rise + scale). Never a lone opacity fade. */
export const Entrance2D: React.FC<{
  delay?: number;
  risePx?: number;
  fromScale?: number;
  preset?: SpringPreset;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay = 0, risePx = 36, fromScale = 0.94, preset = "smooth", frame: frameIn, fps: fpsIn, style, children }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring[preset] });
  const op = frame < delay ? 0 : p;
  return (
    <div
      style={{
        opacity: op,
        transform: `translateY(${interpolate(p, [0, 1], [risePx, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [fromScale, 1], CLAMP)})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Fast clamped exit over the final `exitFrames` (default 10 frames) of a Sequence/Composition. */
export const Exit2D: React.FC<{
  durationFrames?: number;
  exitFrames?: number;
  risePx?: number;
  frame?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ durationFrames, exitFrames = 10, risePx = -32, frame: frameIn, style, children }) => {
  const { frame, durationInFrames } = useTiming(frameIn);
  const total = durationFrames ?? durationInFrames;
  const start = Math.max(0, total - exitFrames - 1);
  const end = Math.max(start + 1, total - 1);
  const y = interpolate(frame, [start, end], [0, risePx], { easing: MOTION_THEME.ease.in, ...CLAMP });
  const opacity = interpolate(frame, [start, end], [1, 0], CLAMP);
  return <div style={{ opacity, transform: `translateY(${y}px)`, ...style }}>{children}</div>;
};

/** Staggered kinetic title/hook reveal. Use for 0-2s hooks or title cards (keep dialogue on Captions). */
export const WordReveal2D: React.FC<{
  text: string;
  delay?: number;
  staggerFrames?: number;
  highlightWord?: string;
  highlightColor?: string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, staggerFrames = 3, highlightWord, highlightColor = MOTION_THEME.colors.accent, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const target = highlightWord?.toLowerCase();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 18, fontFamily: MOTION_THEME.font, fontWeight: 800, ...style }}>
      {text.split(" ").map((word, i) => {
        const f = Math.max(0, frame - delay - i * staggerFrames);
        const p = spring({ frame: f, fps, config: MOTION_THEME.spring.snappy });
        const active = frame >= delay + i * staggerFrames;
        const isHi = target && word.toLowerCase().replace(/[^a-z0-9]/g, "") === target;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: active ? p : 0,
              color: isHi ? highlightColor : MOTION_THEME.colors.text,
              WebkitTextStroke: "12px #100814",
              paintOrder: "stroke fill",
              textShadow: "0 6px 24px rgba(0,0,0,0.9)",
              transform: `translateY(${interpolate(p, [0, 1], [28, 0], CLAMP)}px)`,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

/** Animated tabular-nums counter for stats, years, and prices. */
export const Counter2D: React.FC<{
  target: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ target, decimals = 0, prefix = "", suffix = "", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 28, stiffness: 65, mass: 1 } });
  const val = interpolate(p, [0, 1], [0, target], CLAMP);
  return (
    <span style={{ fontFamily: MOTION_THEME.font, fontVariantNumeric: "tabular-nums", ...style }}>
      {prefix}
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
};

/** Deterministic Ken Burns motion for still B-roll images in `public/`. */
export const KenBurns2D: React.FC<{
  src: string;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: number;
  durationFrames?: number;
  frame?: number;
  style?: React.CSSProperties;
}> = ({ src, zoomFrom = 1, zoomTo = 1.09, panX = -24, durationFrames, frame: frameIn, style }) => {
  const { frame, durationInFrames } = useTiming(frameIn);
  const end = Math.max(1, durationFrames ?? durationInFrames);
  const scale = interpolate(frame, [0, end], [zoomFrom, zoomTo], { easing: MOTION_THEME.ease.inOut, ...CLAMP });
  const x = interpolate(frame, [0, end], [0, panX], { easing: MOTION_THEME.ease.inOut, ...CLAMP });
  return (
    <Img
      src={staticFile(src)}
      style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale}) translateX(${x}px)`, ...style }}
    />
  );
};

/** B-roll container supporting both still images (auto Ken Burns) and muted <OffthreadVideo> clips. */
export const BRollCard: React.FC<{
  src: string;
  kind?: "image" | "video";
  startFrom?: number;
  volume?: number;
  muted?: boolean;
  label?: string;
  fullBleed?: boolean;
  breathe?: boolean;
  /** Keep maps, documents and charts intact in a pane with a different aspect ratio. */
  fit?: "cover" | "contain";
  focalPoint?: readonly [number, number];
  durationFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({
  src,
  kind = "image",
  startFrom = 0,
  volume = 0,
  muted = true,
  label,
  fullBleed = false,
  breathe = true,
  fit = "cover",
  focalPoint = [0.5,0.5],
  durationFrames,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const floatY = breathe && !fullBleed ? Math.sin(frame / 26) * 4 : 0;
  const media =
    kind === "video" ? (
      <OffthreadVideo
        src={staticFile(src)}
        startFrom={startFrom}
        muted={muted}
        volume={volume}
        style={{ width: "100%", height: "100%", objectFit: fit, backgroundColor:"#0c1827", objectPosition: `${focalPoint[0]*100}% ${focalPoint[1]*100}%` }}
      />
    ) : (
      <KenBurns2D src={src} durationFrames={durationFrames} frame={frame}
        zoomTo={fit === "contain" ? 1 : undefined} panX={fit === "contain" ? 0 : undefined}
        style={{objectFit:fit,objectPosition:`${focalPoint[0]*100}% ${focalPoint[1]*100}%`}} />
    );

  if (fullBleed) {
    return (
      <AbsoluteFill style={style}>
        {media}
        {label ? <Badge2D text={label} frame={frame} fps={fps} /> : null}
      </AbsoluteFill>
    );
  }

  return (
    <Entrance2D frame={frame} fps={fps} style={style}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: 28,
          overflow: "hidden",
          border: `2px solid ${MOTION_THEME.colors.border}`,
          boxShadow: "0 32px 64px -16px rgba(0, 0, 0, 0.65)",
          background: MOTION_THEME.colors.surface,
          transform: floatY ? `translateY(${floatY}px)` : undefined,
        }}
      >
        {media}
        {label ? <Badge2D text={label} frame={frame} fps={fps} /> : null}
      </div>
    </Entrance2D>
  );
};

const Badge2D: React.FC<{ text: string; frame: number; fps: number }> = ({ text, frame, fps }) => (
  <Entrance2D
    delay={4}
    risePx={14}
    preset="snappy"
    frame={frame}
    fps={fps}
    style={{ position: "absolute", top: 20, left: 20 }}
  >
    <div
      style={{
        padding: "8px 16px",
        borderRadius: 999,
        background: "rgba(18, 12, 24, 0.85)",
        border: `1px solid ${MOTION_THEME.colors.border}`,
        color: MOTION_THEME.colors.text,
        fontFamily: MOTION_THEME.font,
        fontWeight: 700,
        fontSize: 22,
        letterSpacing: 0.4,
      }}
    >
      {text}
    </div>
  </Entrance2D>
);

/** Crisp directional slide/zoomPunch/foregroundWipe cutaway wrapper (10-12 frames in, fast exit out). */
export const CutawayWipe: React.FC<{
  direction?: "from-right" | "from-left" | "from-bottom";
  preset?: "slide" | "zoomPunch" | "foregroundWipe" | "whip";
  wipeFrames?: number;
  durationFrames?: number;
  frame?: number;
  children: React.ReactNode;
}> = ({ direction = "from-right", preset = "slide", wipeFrames = 12, durationFrames, frame: frameIn, children }) => {
  const { frame, durationInFrames } = useTiming(frameIn);
  const total = durationFrames ?? durationInFrames;
  const enter = interpolate(frame, [0, wipeFrames], [1, 0], { easing: MOTION_THEME.ease.out, ...CLAMP });
  const exit = interpolate(frame, [Math.max(wipeFrames, total - 10), Math.max(wipeFrames + 1, total)], [0, 1], {
    easing: MOTION_THEME.ease.in,
    ...CLAMP,
  });
  const offset = (enter - exit) * 100;
  const slideTf =
    direction === "from-left"
      ? `translateX(${-offset}%)`
      : direction === "from-bottom"
        ? `translateY(${Math.abs(enter + exit) * 100}%)`
        : `translateX(${offset}%)`;
  const sc = preset === "zoomPunch" ? interpolate(enter, [1, 0], [1.14, 1], CLAMP) : 1;
  const whipTf = preset === "whip" ? `translateX(${offset * 1.15}%) skewX(${-offset * 0.14}deg)` : slideTf;
  const fgX = preset === "foregroundWipe" ? interpolate(frame, [0, wipeFrames], [-25, 115], { easing: MOTION_THEME.ease.out, ...CLAMP }) : 0;

  return (
    <AbsoluteFill style={{ transform: preset === "zoomPunch" ? `scale(${sc})` : whipTf, opacity: preset === "zoomPunch" ? 1 - enter * 0.6 : 1, overflow: "hidden" }}>
      {children}
      {preset === "foregroundWipe" && frame < wipeFrames ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${fgX}%`,
            width: "28%",
            background: "linear-gradient(90deg, rgba(14,12,18,0) 0%, rgba(14,12,18,0.96) 28%, rgba(14,12,18,0.96) 72%, rgba(14,12,18,0) 100%)",
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/** 2D animated gradient mesh background for standalone 2D hook/outro scenes (never a flat solid). */
export const BgMesh2D: React.FC<{
  bg?: string;
  primary?: string;
  accent?: string;
  frame?: number;
}> = ({ bg = MOTION_THEME.colors.bg, primary = "#735b49", accent = MOTION_THEME.colors.accent, frame: frameIn }) => {
  const { frame } = useTiming(frameIn);
  const d1 = Math.sin(frame / 55) * 50;
  const d2 = Math.cos(frame / 70) * 40;
  return (
    <AbsoluteFill style={{ background: bg }}>
      <div
        style={{
          position: "absolute",
          width: 1200,
          height: 1200,
          borderRadius: "50%",
          top: -450,
          left: -300 + d1,
          filter: "blur(60px)",
          background: `radial-gradient(circle, ${primary}38, transparent 62%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          borderRadius: "50%",
          bottom: -400,
          right: -250 - d2,
          filter: "blur(75px)",
          background: `radial-gradient(circle, ${accent}28, transparent 65%)`,
        }}
      />
    </AbsoluteFill>
  );
};

/** 2D color grade + vignette overlays for standalone 2D scenes/B-roll (do not layer grain over 3D <View>). */
export const Grade2D: React.FC<{ tint?: string; opacity?: number }> = ({ tint = "#735b49", opacity = 0.16 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ backgroundColor: tint, mixBlendMode: "soft-light", opacity }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.12), transparent 28%, transparent 72%, rgba(0,0,0,0.24))" }} />
  </AbsoluteFill>
);

export const Vignette2D: React.FC<{ strength?: number }> = ({ strength = 0.24 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,${strength}) 100%)`,
    }}
  />
);

/** Staggered radial spark accent / logo mark. */
export const Spark2D: React.FC<{
  size?: number;
  delay?: number;
  color?: string;
  rays?: number;
  frame?: number;
  fps?: number;
}> = ({ size = 140, delay = 0, color = MOTION_THEME.colors.accent, rays = 12, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const f = Math.max(0, frame - delay);
  const scale = spring({ frame: f, fps, config: MOTION_THEME.spring.bouncy });
  const rot = spring({ frame: f, fps, config: MOTION_THEME.spring.smooth });
  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        opacity: frame < delay ? 0 : 1,
        transform: `scale(${scale}) rotate(${interpolate(rot, [0, 1], [-120, 0], CLAMP)}deg)`,
        filter: `drop-shadow(0 0 ${size * 0.22}px ${color}66)`,
      }}
    >
      {Array.from({ length: rays }).map((_, i) => {
        const p = spring({ frame: Math.max(0, frame - delay - i * 1.2), fps, config: MOTION_THEME.spring.snappy });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: size * 0.085,
              height: size * 0.46 * p,
              background: color,
              borderRadius: size,
              transformOrigin: "50% 0%",
              transform: `translateX(-50%) rotate(${(360 / rays) * i}deg) translateY(${size * 0.07}px)`,
            }}
          />
        );
      })}
    </div>
  );
};

/** 3-layer horizontal parallax wrapper for 2D B-roll/card stacks. */
export const Parallax2D: React.FC<{
  travelPx?: number;
  durationFrames?: number;
  frame?: number;
  bg?: React.ReactNode;
  mid?: React.ReactNode;
  fg?: React.ReactNode;
}> = ({ travelPx = -100, durationFrames, frame: frameIn, bg, mid, fg }) => {
  const { frame, durationInFrames } = useTiming(frameIn);
  const end = Math.max(1, durationFrames ?? durationInFrames);
  const x = interpolate(frame, [0, end], [0, travelPx], { easing: MOTION_THEME.ease.inOut, ...CLAMP });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {bg ? <AbsoluteFill style={{ transform: `translateX(${x * 0.3}px)` }}>{bg}</AbsoluteFill> : null}
      {mid ? <AbsoluteFill style={{ transform: `translateX(${x * 0.6}px)` }}>{mid}</AbsoluteFill> : null}
      {fg ? <AbsoluteFill style={{ transform: `translateX(${x}px)` }}>{fg}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/** Deterministic character-by-character typewriter reveal with optional cursor. */
export const Typewriter2D: React.FC<{
  text: string;
  delay?: number;
  charsPerFrame?: number;
  cursor?: boolean;
  frame?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, charsPerFrame = 0.6, cursor = true, frame: frameIn, style }) => {
  const { frame } = useTiming(frameIn);
  const f = Math.max(0, frame - delay);
  const shown = Math.min(text.length, Math.floor(f * charsPerFrame));
  const blink = cursor && shown < text.length ? (Math.floor(frame / 8) % 2 === 0 ? "|" : " ") : "";
  return (
    <span style={{ fontFamily: MOTION_THEME.font, ...style }}>
      {text.slice(0, shown)}
      {blink}
    </span>
  );
};

/** Animated dot -> pill callout badge for proof tags and UI highlights. */
export const PillBadge2D: React.FC<{
  text: string;
  delay?: number;
  accentColor?: string;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, accentColor = MOTION_THEME.colors.accent, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 22px",
        borderRadius: 999,
        background: "rgba(14, 10, 18, 0.9)",
        border: `2px solid ${accentColor}`,
        boxShadow: `0 0 28px ${accentColor}44`,
        opacity: frame < delay ? 0 : p,
        transform: `scale(${interpolate(p, [0, 1], [0.72, 1], CLAMP)})`,
        fontFamily: MOTION_THEME.font,
        fontWeight: 700,
        fontSize: 24,
        color: MOTION_THEME.colors.text,
        ...style,
      }}
    >
      <span style={{ width: 10, height: 10, borderRadius: "50%", background: accentColor }} />
      {text}
    </div>
  );
};

export type BarDatum = { label: string; value: number; displayValue?: string; color?: string };

/** Deterministic animated comparison bar chart (adapted from iart-ai/data-animation-skills + motion-cards themes). */
export const BarChart2D: React.FC<{
  data: BarDatum[];
  title?: string;
  theme?: MotionCardThemeName;
  compact?: boolean;
  delay?: number;
  staggerFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ data, title, theme, compact = false, delay = 0, staggerFrames = 5, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const max = Math.max(1e-6, ...data.map((d) => d.value));
  const pal = theme ? MOTION_CARD_THEMES[theme] : null;
  const bg = pal ? pal.card : MOTION_THEME.colors.surface;
  const border = pal ? pal.border : MOTION_THEME.colors.border;
  const textCol = pal ? pal.text : MOTION_THEME.colors.text;
  const mutedCol = pal ? pal.muted : MOTION_THEME.colors.muted;
  const accentCol = pal ? pal.accent : MOTION_THEME.colors.accent;
  const trackBg = theme && theme !== "glow" ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.10)";
  return (
    <Entrance2D
      delay={delay}
      preset="snappy"
      frame={frame}
      fps={fps}
      style={{
        padding: compact ? "12px 16px" : "20px 26px",
        borderRadius: compact ? 16 : 24,
        background: bg,
        border: `2px solid ${border}`,
        boxShadow: "0 28px 56px rgba(0,0,0,0.45)",
        display: "flex",
        flexDirection: "column",
        gap: compact ? 8 : 12,
        ...style,
      }}
    >
      {title ? (
        <div style={{ fontFamily: MOTION_THEME.font, fontWeight: 700, fontSize: compact ? 16 : 22, color: mutedCol, letterSpacing: 0.6 }}>
          {title}
        </div>
      ) : null}
      {data.map((d, i) => {
        const f = Math.max(0, frame - delay - i * staggerFrames);
        const p = spring({ frame: f, fps, config: MOTION_THEME.spring.smooth });
        const pct = Math.min(100, Math.max(4, (d.value / max) * 100 * p));
        const shown = d.displayValue ?? `${Math.round(d.value * p)}`;
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: compact ? 4 : 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MOTION_THEME.font, fontSize: compact ? 18 : 24, fontWeight: 700, gap: 12 }}>
              <span style={{ color: textCol }}>{d.label}</span>
              <span style={{ color: d.color ?? accentCol, fontVariantNumeric: "tabular-nums" }}>{shown}</span>
            </div>
            <div style={{ height: compact ? 10 : 14, borderRadius: 999, background: trackBg, overflow: "hidden" }}>
              <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: d.color ?? accentCol }} />
            </div>
          </div>
        );
      })}
    </Entrance2D>
  );
};

/** Deterministic SVG draw-on line chart with peak marker (useCurrentFrame-driven, zero flicker). */
export const LineChart2D: React.FC<{
  values: number[];
  title?: string;
  theme?: MotionCardThemeName;
  compact?: boolean;
  width?: number;
  height?: number;
  color?: string;
  delay?: number;
  drawFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({
  values,
  title,
  theme,
  compact = false,
  width = compact ? 380 : 860,
  height = compact ? 88 : 140,
  color,
  delay = 0,
  drawFrames = 30,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const pal = theme ? MOTION_CARD_THEMES[theme] : null;
  const lineCol = color ?? (pal ? pal.accent : MOTION_THEME.colors.accent);
  const bg = pal ? pal.card : MOTION_THEME.colors.surface;
  const border = pal ? pal.border : MOTION_THEME.colors.border;
  const mutedCol = pal ? pal.muted : MOTION_THEME.colors.muted;
  const trackStroke = theme && theme !== "glow" ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.10)";
  const min = Math.min(...values);
  const max = Math.max(min + 1e-6, ...values);
  const pad = compact ? 8 : 12;
  const pts = values.map((v, i) => {
    const x = pad + (i / Math.max(1, values.length - 1)) * (width - 2 * pad);
    const y = height - pad - ((v - min) / (max - min)) * (height - 2 * pad);
    return [x, y] as const;
  });
  const dAttr = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) totalLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const prog = interpolate(frame, [delay, delay + drawFrames], [0, 1], { easing: MOTION_THEME.ease.out, ...CLAMP });
  const last = pts[pts.length - 1];

  return (
    <Entrance2D
      delay={delay}
      preset="smooth"
      frame={frame}
      fps={fps}
      style={{
        padding: compact ? "12px 16px" : "18px 24px",
        borderRadius: compact ? 16 : 24,
        background: bg,
        border: `2px solid ${border}`,
        boxShadow: "0 28px 56px rgba(0,0,0,0.45)",
        ...style,
      }}
    >
      {title ? (
        <div style={{ fontFamily: MOTION_THEME.font, fontWeight: 700, fontSize: compact ? 16 : 22, color: mutedCol, marginBottom: compact ? 4 : 8 }}>
          {title}
        </div>
      ) : null}
      <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: "block", overflow: "visible" }}>
        <path d={dAttr} fill="none" stroke={trackStroke} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        <path
          d={dAttr}
          fill="none"
          stroke={lineCol}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={totalLen}
          strokeDashoffset={totalLen * (1 - prog)}
        />
        {prog > 0.92 ? <circle cx={last[0]} cy={last[1]} r={9} fill={lineCol} stroke="#ffffff" strokeWidth={3} /> : null}
      </svg>
    </Entrance2D>
  );
};

/** Deterministic circular progress / donut ring gauge. */
export const ProgressRing2D: React.FC<{
  percent: number;
  label?: string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  delay?: number;
  frame?: number;
  fps?: number;
}> = ({ percent, label, size = 140, strokeWidth = 14, color = MOTION_THEME.colors.accent, delay = 0, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.smooth });
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const frac = Math.min(1, Math.max(0, (percent / 100) * p));
  return (
    <div style={{ position: "relative", width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - frac)}
        />
      </svg>
      <div style={{ position: "absolute", textAlign: "center", fontFamily: MOTION_THEME.font, lineHeight: 1.05 }}>
        <div style={{ fontWeight: 800, fontSize: Math.round(size * 0.24), color: MOTION_THEME.colors.text, fontVariantNumeric: "tabular-nums" }}>
          {Math.round(percent * p)}%
        </div>
        {label ? <div style={{ fontWeight: 700, fontSize: Math.round(size * 0.11), color: MOTION_THEME.colors.muted }}>{label}</div> : null}
      </div>
    </div>
  );
};

/** Half-and-half split-screen layout (e.g. top: animated Kaz/GeoStory map; bottom: 3D Character <View>), with dedicated HUD slots. */
/**
 * 50/50 vertical SplitScreen2D.
 * IMPORTANT: When placing a 3D Character3D <View> in `bottom`, ALWAYS pass `offsetY = 0.22`
 * (e.g. `aim([2.5, 1.75, 3.4], HEAD, 48, 0.22)`) so the head & torso sit centered in the lower half!
 * Using full-screen `offsetY <= 0` pushes the head above the divider and leaves only legs visible.
 */
export const SplitScreen2D: React.FC<{
  top: React.ReactNode;
  bottom: React.ReactNode;
  topHud?: React.ReactNode;
  bottomHud?: React.ReactNode;
  ratio?: number;
  dividerPx?: number;
  dividerColor?: string;
  dividerStyle?: "glow" | "crisp" | "minimal";
  label?: string;
  frame?: number;
  fps?: number;
}> = ({
  top,
  bottom,
  topHud,
  bottomHud,
  ratio = 0.5,
  dividerPx = 4,
  dividerColor = MOTION_THEME.colors.accent,
  dividerStyle = "glow",
  label,
  frame: frameIn,
  fps: fpsIn,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const topPct = `${(ratio * 100).toFixed(2)}%`;
  const botPct = `${((1 - ratio) * 100).toFixed(2)}%`;
  return (
    <AbsoluteFill style={{ background: MOTION_THEME.colors.bg }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: topPct, overflow: "hidden" }}>
        {top}
        {label ? <Badge2D text={label} frame={frame} fps={fps} /> : null}
        {topHud}
      </div>
      <div style={{ position: "absolute", top: topPct, left: 0, right: 0, bottom: 0, height: botPct, overflow: "hidden" }}>
        {bottom}
        {bottomHud}
      </div>
      <div
        style={{
          position: "absolute",
          top: `calc(${topPct} - ${Math.round(dividerPx / 2)}px)`,
          left: 0,
          right: 0,
          height: dividerPx,
          background: dividerColor,
          boxShadow: dividerStyle === "glow" ? `0 0 18px ${dividerColor}88` : dividerStyle === "crisp" ? "0 2px 10px rgba(0,0,0,0.45)" : "none",
          opacity: dividerStyle === "minimal" ? 0.55 : 1,
        }}
      />
    </AbsoluteFill>
  );
};

/** Documentary double-border stamp slam. */
export const Stamp2D: React.FC<{
  text: string;
  color?: string;
  variant?: "ink" | "tape" | "badge";
  tiltDeg?: number;
  delay?: number;
  compact?: boolean;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, color = "#e0483e", variant = "ink", tiltDeg = -8, delay = 4, compact = false, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.punch });
  const scale = interpolate(p, [0, 1], [variant === "tape" ? 1.18 : 1.85, 1], CLAMP);
  const op = frame < delay ? 0 : Math.min(1, p * 1.4);
  const isTape = variant === "tape";
  const isBadge = variant === "badge";
  return (
    <div
      style={{
        display: "inline-block",
        padding: compact ? "6px 14px" : "10px 22px",
        borderRadius: isTape ? 3 : isBadge ? 999 : 10,
        border: isTape ? "1px solid rgba(43,38,34,0.22)" : isBadge ? "none" : `${compact ? 3 : 4}px solid ${color}`,
        outline: isTape || isBadge ? "none" : `2px solid ${color}88`,
        outlineOffset: compact ? 3 : 5,
        background: isTape ? "rgba(235, 222, 185, 0.92)" : isBadge ? color : "rgba(18, 12, 24, 0.86)",
        color: isTape ? "#2b2622" : isBadge ? "#ffffff" : color,
        fontFamily: MOTION_THEME.font,
        fontWeight: 800,
        fontSize: compact ? 22 : 34,
        lineHeight: 1.25,
        letterSpacing: 2,
        textTransform: "uppercase",
        opacity: op,
        transform: `rotate(${tiltDeg}deg) scale(${scale})`,
        boxShadow: isTape ? "0 8px 18px rgba(0,0,0,0.22)" : "0 14px 32px rgba(0,0,0,0.5)",
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/** Documentary name/location callout card. */
export const CalloutCard2D: React.FC<{
  title: string;
  subtitle?: string;
  accentColor?: string;
  variant?: "card" | "sticker" | "tag";
  compact?: boolean;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ title, subtitle, accentColor = MOTION_THEME.colors.accent, variant = "card", compact = false, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const isSticker = variant === "sticker";
  const isTag = variant === "tag";
  return (
    <Entrance2D
      delay={delay}
      preset="crisp"
      frame={frame}
      fps={fps}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: compact ? 10 : 14,
        padding: isTag ? (compact ? "7px 12px" : "9px 16px") : compact ? "10px 14px" : "14px 20px",
        borderRadius: isTag ? 999 : isSticker ? 16 : compact ? 14 : 18,
        background: isSticker ? "#fffdf8" : MOTION_THEME.colors.surface,
        border: isSticker ? "4px solid #ffffff" : `2px solid ${MOTION_THEME.colors.border}`,
        borderLeft: isTag || isSticker ? undefined : `${compact ? 5 : 7}px solid ${accentColor}`,
        boxShadow: isSticker ? "0 16px 34px rgba(0,0,0,0.34), 0 0 0 2px rgba(20,18,27,0.16)" : "0 18px 40px rgba(0,0,0,0.5)",
        fontFamily: MOTION_THEME.font,
        transform: isSticker ? "rotate(-2deg)" : undefined,
        ...style,
      }}
    >
      <div>
        {subtitle ? (
          <div style={{ fontSize: compact ? 13 : 16, fontWeight: 700, color: isSticker ? "#6c635a" : MOTION_THEME.colors.muted, letterSpacing: 1, textTransform: "uppercase" }}>
            {subtitle}
          </div>
        ) : null}
        <div style={{ fontSize: compact ? 20 : 28, fontWeight: 800, color: isSticker ? "#1d1916" : MOTION_THEME.colors.text, lineHeight: 1.24 }}>{title}</div>
      </div>
    </Entrance2D>
  );
};

/** Statement card with a solid accent border. */
export const NeonStatement2D: React.FC<{
  text: string;
  accentColor?: string;
  compact?: boolean;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, accentColor = "#9b7958", compact = false, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  return (
    <Entrance2D
      delay={delay}
      preset="bouncy"
      frame={frame}
      fps={fps}
      style={{
        padding: compact ? "14px 18px" : "22px 28px",
        borderRadius: compact ? 16 : 22,
        background: "linear-gradient(135deg, #3b3028, #221e1b)",
        border: `2px solid ${accentColor}`,
        boxShadow: `0 20px 44px rgba(0,0,0,0.55)`,
        fontFamily: MOTION_THEME.font,
        fontWeight: 800,
        fontSize: compact ? 22 : 34,
        color: "#ffffff",
        textTransform: "uppercase",
        textAlign: "center",
        letterSpacing: 1,
        ...style,
      }}
    >
      {text}
    </Entrance2D>
  );
};

/** Atmospheric chapter title card. */
export const ChapterCard2D: React.FC<{
  chapter: string;
  title: string;
  accentColor?: string;
  frame?: number;
  fps?: number;
}> = ({ chapter, title, accentColor = MOTION_THEME.colors.accent, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame, fps, config: MOTION_THEME.spring.smooth });
  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 45%, #231635 0%, #0b0711 100%)",
        justifyContent: "center",
        alignItems: "center",
        padding: 72,
        fontFamily: MOTION_THEME.font,
        opacity: p,
      }}
    >
      <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 6, color: accentColor, textTransform: "uppercase", marginBottom: 14 }}>
        {chapter}
      </div>
      <div style={{ fontSize: 64, fontWeight: 800, color: "#ffffff", textAlign: "center", lineHeight: 1.08 }}>{title}</div>
    </AbsoluteFill>
  );
};

/** Motion Cards & V2 Editorial color presets (`pop`, `mono`, `glow`, `paper`, `vox`, `editorialLight`). */
export const MOTION_CARD_THEMES = {
  pop: { bg: "#eee7dd", card: "#ffffff", text: "#14121b", muted: "#655f78", accent: "#735b49", pillBg: "#eee2cd", pillText: "#14121b", border: "rgba(20,18,27,0.12)" },
  mono: { bg: "#f4f4f5", card: "#ffffff", text: "#09090b", muted: "#71717a", accent: "#57705f", pillBg: "#e7eae2", pillText: "#43594b", border: "rgba(9,9,11,0.12)" },
  glow: { bg: "#211e1b", card: "#302a24", text: "#ffffff", muted: "#c9baaa", accent: "#dec094", pillBg: "rgba(222,192,148,0.15)", pillText: "#dec094", border: "rgba(255,255,255,0.14)" },
  paper: { bg: "#f5e9d7", card: "#fffdf8", text: "#2b2622", muted: "#6c635a", accent: "#c88d2c", pillBg: "#efe1c6", pillText: "#3a2e1c", border: "rgba(43,38,34,0.14)" },
  vox: { bg: "#1c1816", card: "#29221e", text: "#f5efe6", muted: "#bca796", accent: "#d94a38", pillBg: "rgba(217,74,56,0.18)", pillText: "#ff8c7a", border: "rgba(245,239,230,0.16)" },
  editorialLight: { bg: "#f1f1f1", card: "#ffffff", text: "#111315", muted: "#6b7280", accent: "#16a34a", pillBg: "rgba(22,163,74,0.14)", pillText: "#15803d", border: "rgba(17,19,21,0.10)" },
  darkDoc: { bg: "#12161f", card: "#1b2230", text: "#f2f6fc", muted: "#9aa9bf", accent: "#38bdf8", pillBg: "rgba(56,189,248,0.16)", pillText: "#7dd3fc", border: "rgba(242,246,252,0.14)" },
  midnight: { bg: "#0c0a18", card: "#19142e", text: "#ffffff", muted: "#b4a8d1", accent: "#a855f7", pillBg: "rgba(168,85,247,0.18)", pillText: "#d8b4fe", border: "rgba(255,255,255,0.14)" },
  studioBlue: { bg: "#0c4cb8", card: "#ffffff", text: "#0f2247", muted: "#4b6289", accent: "#1b74e4", pillBg: "rgba(27,116,228,0.14)", pillText: "#0c4cb8", border: "rgba(255,255,255,0.28)" },
  warmCream: { bg: "#f8f1d7", card: "#fffdf6", text: "#26231f", muted: "#5f5c56", accent: "#f4c430", pillBg: "rgba(244,196,48,0.34)", pillText: "#26231f", border: "rgba(38,35,31,0.14)" },
} as const;

export type MotionCardThemeName = keyof typeof MOTION_CARD_THEMES;

/** Spring-driven 3D-tilt KPI showcase card (adapted natively from motion-cards; compatible with SAFE_ZONES_9x16 & SAFE_ZONES_SPLIT). */
export const KpiCard2D: React.FC<{
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  delta?: string;
  theme?: MotionCardThemeName;
  compact?: boolean;
  delay?: number;
  tilt3D?: boolean;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({
  label,
  value,
  prefix = "",
  suffix = "",
  delta,
  theme = "mono",
  compact = false,
  delay = 0,
  tilt3D = true,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const pal = MOTION_CARD_THEMES[theme];
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  const op = frame < delay ? 0 : Math.min(1, p * 1.3);
  const rx = tilt3D ? interpolate(p, [0, 1], [18, 0], CLAMP) : 0;
  const ry = tilt3D ? interpolate(p, [0, 1], [-10, 0], CLAMP) : 0;
  const shown = Math.round(value * p).toLocaleString("en-US");

  return (
    <div
      style={{
        padding: compact ? "14px 18px" : "22px 28px",
        borderRadius: compact ? 16 : 24,
        background: pal.card,
        border: `2px solid ${pal.border}`,
        boxShadow: theme === "glow" || theme === "vox" || theme === "darkDoc" || theme === "midnight" ? `0 24px 48px rgba(0,0,0,0.44)` : "0 20px 44px rgba(0,0,0,0.16)",
        fontFamily: MOTION_THEME.font,
        opacity: op,
        transform: `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(${interpolate(p, [0, 1], [28, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.92, 1], CLAMP)})`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: compact ? 4 : 8 }}>
        <span style={{ fontSize: compact ? 15 : 20, fontWeight: 700, color: pal.muted, letterSpacing: 0.5 }}>{label}</span>
        {delta ? (
          <span style={{ padding: compact ? "3px 9px" : "4px 12px", borderRadius: 999, background: pal.pillBg, color: pal.pillText, fontSize: compact ? 14 : 18, fontWeight: 800 }}>
            {delta}
          </span>
        ) : null}
      </div>
      <div style={{ fontSize: compact ? 38 : 60, fontWeight: 800, color: pal.text, lineHeight: 1.02, fontVariantNumeric: "tabular-nums" }}>
        {prefix}
        {shown}
        {suffix}
      </div>
    </div>
  );
};

/** Warm editorial paper-grid or dark documentary cork/grid backdrop (adapted from v02/v10 references). */
export const PaperGridBg2D: React.FC<{
  variant?: "paper" | "voxDark" | "aeLight";
  gridSize?: number;
}> = ({ variant = "paper", gridSize = 48 }) => {
  const bg = variant === "voxDark" ? "#1c1816" : variant === "aeLight" ? "#f1f1f1" : "#f5e9d7";
  const line = variant === "voxDark" ? "rgba(255,255,255,0.05)" : "rgba(35,28,22,0.06)";
  const vig = variant === "voxDark" ? "rgba(0,0,0,0.45)" : "rgba(60,45,25,0.08)";
  return (
    <AbsoluteFill
      style={{
        backgroundColor: bg,
        backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px), radial-gradient(circle at 50% 45%, transparent 55%, ${vig} 100%)`,
        backgroundSize: `${gridSize}px ${gridSize}px, ${gridSize}px ${gridSize}px, 100% 100%`,
      }}
    />
  );
};

/** Tape/pin-mounted documentary photo or note card with realistic drop shadow (adapted from v03/v10). */
export const PinnedNote2D: React.FC<{
  title: string;
  body?: string;
  badge?: string;
  tiltDeg?: number;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ title, body, badge, tiltDeg = -2.5, accentColor = "#d94a38", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  const op = frame < delay ? 0 : Math.min(1, p * 1.4);
  return (
    <div
      style={{
        position: "relative",
        padding: "24px 28px",
        background: "#fffdf8",
        border: "1px solid rgba(43,38,34,0.16)",
        borderRadius: 8,
        boxShadow: "0 22px 44px rgba(0,0,0,0.28), 0 4px 10px rgba(0,0,0,0.12)",
        fontFamily: MOTION_THEME.font,
        opacity: op,
        transform: `rotate(${tiltDeg}deg) translateY(${interpolate(p, [0, 1], [32, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.92, 1], CLAMP)})`,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -12,
          left: "50%",
          transform: "translateX(-50%) rotate(-3deg)",
          width: 72,
          height: 22,
          background: "rgba(235, 222, 185, 0.85)",
          boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
        }}
      />
      {badge ? (
        <div style={{ display: "inline-block", padding: "3px 10px", marginBottom: 8, borderRadius: 4, background: accentColor, color: "#fff", fontSize: 15, fontWeight: 800, letterSpacing: 1 }}>
          {badge}
        </div>
      ) : null}
      <div style={{ fontSize: 28, fontWeight: 800, color: "#1d1916", lineHeight: 1.15 }}>{title}</div>
      {body ? <div style={{ marginTop: 6, fontSize: 19, fontWeight: 600, color: "#5e554d", lineHeight: 1.3 }}>{body}</div> : null}
    </div>
  );
};

/** Clean orbiting node ring for minimalist AE-style explainers (adapted from v04). */
export const OrbitNodes2D: React.FC<{
  radius?: number;
  count?: number;
  color?: string;
  frame?: number;
}> = ({ radius = 190, count = 6, color = "#4ade80", frame: frameIn }) => {
  const { frame } = useTiming(frameIn);
  const angle0 = (frame / 90) * Math.PI * 2;
  const pts = Array.from({ length: count }, (_, i) => {
    const a = angle0 + (i / count) * Math.PI * 2;
    return { x: Math.cos(a) * radius, y: Math.sin(a) * radius * 0.42 };
  });
  return (
    <div style={{ position: "relative", width: radius * 2 + 40, height: radius + 40, pointerEvents: "none" }}>
      {pts.map((pt, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: radius + 20 + pt.x - 10,
            top: radius * 0.5 + 20 + pt.y - 10,
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: color,
            boxShadow: `0 0 18px ${color}`,
          }}
        />
      ))}
    </div>
  );
};
/** Radial studio gradient backdrop for crisp product/business documentary frames (adapted from R01). */
export const StudioBackdrop2D: React.FC<{
  centerColor?: string;
  edgeColor?: string;
  frameBorder?: boolean;
  frame?: number;
}> = ({ centerColor = "#1b74e4", edgeColor = "#0a398a", frameBorder = false, frame: frameIn }) => {
  const { frame } = useTiming(frameIn);
  const drift = Math.sin(frame / 45) * 4;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% ${42 + drift}%, ${centerColor} 0%, ${edgeColor} 88%)`,
      }}
    >
      {frameBorder ? (
        <div
          style={{
            position: "absolute",
            inset: 34,
            borderRadius: 36,
            border: "4px solid rgba(255,255,255,0.32)",
            boxShadow: "inset 0 0 48px rgba(255,255,255,0.14)",
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/** Animated yellow/red marker highlighter sweep behind key editorial text (adapted from R02/R09). */
export const Highlighter2D: React.FC<{
  text: string;
  color?: string;
  textColor?: string;
  delay?: number;
  drawFrames?: number;
  frame?: number;
  style?: React.CSSProperties;
}> = ({ text, color = "#fde047", textColor = "#1d1916", delay = 0, drawFrames = 14, frame: frameIn, style }) => {
  const { frame } = useTiming(frameIn);
  const prog = interpolate(frame, [delay, delay + drawFrames], [0, 100], { easing: MOTION_THEME.ease.out, ...CLAMP });
  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        padding: "2px 10px",
        fontFamily: MOTION_THEME.font,
        fontWeight: 800,
        color: textColor,
        lineHeight: 1.26,
        ...style,
      }}
    >
      <span
        style={{
          position: "absolute",
          left: 0,
          top: "10%",
          bottom: "8%",
          width: `${prog}%`,
          background: color,
          borderRadius: 6,
          zIndex: 0,
        }}
      />
      <span style={{ position: "relative", zIndex: 1 }}>{text}</span>
    </span>
  );
};

/** Animated hand-drawn SVG red ink circle around key evidence, dates, or figures (adapted from R03/R09). */
export const RedCircle2D: React.FC<{
  width?: number;
  height?: number;
  color?: string;
  strokeWidth?: number;
  delay?: number;
  drawFrames?: number;
  frame?: number;
  style?: React.CSSProperties;
}> = ({ width = 260, height = 100, color = "#dc2626", strokeWidth = 6, delay = 0, drawFrames = 18, frame: frameIn, style }) => {
  const { frame } = useTiming(frameIn);
  const prog = interpolate(frame, [delay, delay + drawFrames], [0, 1], { easing: MOTION_THEME.ease.out, ...CLAMP });
  const rx = width * 0.45;
  const ry = height * 0.40;
  const cx = width * 0.5;
  const cy = height * 0.5;
  // Slightly organic closed loop (two-arc hand-drawn ellipse path)
  const d = `M ${(cx - rx * 0.92).toFixed(1)},${(cy - ry * 0.25).toFixed(1)} C ${(cx - rx * 0.85).toFixed(1)},${(cy - ry * 1.15).toFixed(1)} ${(cx + rx * 0.95).toFixed(1)},${(cy - ry * 1.05).toFixed(1)} ${(cx + rx * 0.96).toFixed(1)},${(cy + ry * 0.05).toFixed(1)} C ${(cx + rx * 0.92).toFixed(1)},${(cy + ry * 1.12).toFixed(1)} ${(cx - rx * 0.98).toFixed(1)},${(cy + ry * 1.04).toFixed(1)} ${(cx - rx * 0.94).toFixed(1)},${(cy - ry * 0.12).toFixed(1)}`;
  const pathLen = Math.round(2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2) * 1.15);
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ overflow: "visible", pointerEvents: "none", ...style }}
    >
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={pathLen}
        strokeDashoffset={pathLen * (1 - prog)}
        style={{ filter: `drop-shadow(0 2px 6px ${color}55)` }}
      />
    </svg>
  );
};

/** Bold documentary title styled to layer behind a foreground cutout/subject (adapted from R03/R09). */
export const BehindTitle2D: React.FC<{
  text: string;
  color?: string;
  size?: number;
  yPct?: number;
  serif?: boolean;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, color = "#d93829", size = 128, yPct = 0.24, serif = true, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.crisp });
  return (
    <div
      style={{
        position: "absolute",
        top: `${(yPct * 100).toFixed(1)}%`,
        left: 36,
        right: 36,
        textAlign: "center",
        fontFamily: serif ? "Georgia, 'Times New Roman', serif" : MOTION_THEME.font,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.05,
        letterSpacing: serif ? 2 : 4,
        textTransform: "uppercase",
        color,
        opacity: frame < delay ? 0 : p,
        transform: `translateY(${interpolate(p, [0, 1], [34, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.94, 1], CLAMP)})`,
        textShadow: "0 14px 36px rgba(0,0,0,0.45)",
        pointerEvents: "none",
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/** 3D Y-axis spinning circular disc/coin card for minimalist explainers (adapted from R04). */
export const CoinFlipCard2D: React.FC<{
  label: string;
  sublabel?: string;
  size?: number;
  bgColor?: string;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ label, sublabel, size = 160, bgColor = "#111315", accentColor = "#4ade80", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  const rotY = interpolate(p, [0, 1], [95, 0], CLAMP);
  const op = frame < delay ? 0 : Math.min(1, p * 1.4);
  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        opacity: op,
        ...style,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: bgColor,
          border: `4px solid ${accentColor}`,
          boxShadow: `0 18px 36px rgba(0,0,0,0.22), 0 0 24px ${accentColor}33`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: 16,
          color: "#ffffff",
          fontFamily: MOTION_THEME.font,
          fontWeight: 800,
          fontSize: Math.round(size * 0.2),
          lineHeight: 1.18,
          transform: `perspective(800px) rotateY(${rotY}deg) scale(${interpolate(p, [0, 1], [0.82, 1], CLAMP)})`,
        }}
      >
        {label}
      </div>
      {sublabel ? (
        <div style={{ fontFamily: MOTION_THEME.font, fontWeight: 700, fontSize: 22, color: "#111315", letterSpacing: 0.4 }}>
          {sublabel}
        </div>
      ) : null}
    </div>
  );
};

/** Stitched editorial fabric patch badge for memorable Vox-style endings (adapted from R09). */
export const PatchBadge2D: React.FC<{
  text: string;
  bgColor?: string;
  borderColor?: string;
  tiltDeg?: number;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ text, bgColor = "#1f6f4a", borderColor = "#f5efe6", tiltDeg = -3, delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.punch });
  const op = frame < delay ? 0 : Math.min(1, p * 1.4);
  return (
    <div
      style={{
        display: "inline-block",
        padding: "14px 28px",
        borderRadius: 18,
        background: bgColor,
        border: `3px dashed ${borderColor}`,
        outline: `6px solid ${bgColor}`,
        boxShadow: "0 20px 42px rgba(0,0,0,0.42)",
        color: "#ffffff",
        fontFamily: MOTION_THEME.font,
        fontWeight: 800,
        fontSize: 32,
        lineHeight: 1.24,
        letterSpacing: 1.5,
        textTransform: "uppercase",
        opacity: op,
        transform: `rotate(${tiltDeg}deg) scale(${interpolate(p, [0, 1], [1.35, 1], CLAMP)})`,
        ...style,
      }}
    >
      {text}
    </div>
  );
};
