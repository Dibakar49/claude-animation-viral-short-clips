// Unified 3-skill showcase:
// 1. 2D Hook Scene (claude-remotion-skill patterns: BgMesh2D, Spark2D, WordReveal2D, Grade2D, Vignette2D)
// 2. <TransitionSeries> slide transition (@remotion/transitions)
// 3. 3D Toon Scene (insta-short-ai-skill: <View> + <Street> + <Character3D> + beat rig + <Captions>)
// 4. <Sequence> 2D animated stat callout card (Entrance2D + Counter2D + Exit2D)
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import {
  BgMesh2D,
  CAST,
  Captions,
  CastLight,
  Character3D,
  Counter2D,
  Entrance2D,
  Exit2D,
  Grade2D,
  MOTION_THEME,
  SAFE_ZONES_9x16,
  Spark2D,
  TransitionSeries,
  View,
  Vignette2D,
  WordReveal2D,
  aim,
  headOf,
  linearTiming,
  makeChunks,
  moodOf,
  poseAt,
  slide,
  useFonts,
  withShake,
} from "../insta-short-ai";
import type { Beat, V3, Word } from "../insta-short-ai";
import { Street } from "./Street";

const HOOK_FRAMES = 45;
const TRANS_FRAMES = 10;
const MAIN_FRAMES = 90;
export const HYBRID_FRAMES = HOOK_FRAMES + MAIN_FRAMES - TRANS_FRAMES;

const HERO: V3 = [0.2, 0.16, -2.6];
const ADULT = CAST.adult;
const HEAD: V3 = headOf(HERO, ADULT.height, ADULT.build);

const WORDS: Word[] = [
  ["Wait", 1.35, 1.65],
  ["until", 1.7, 2.05],
  ["you", 2.1, 2.35],
  ["see", 2.4, 2.75],
  ["the", 2.8, 3.0],
  ["numbers.", 3.05, 3.85],
];
const BEATS: Beat[] = [
  { t: 0.2, move: "PUSH", dur: 0.63, word: "until" },
  { t: 1.2, move: "ORBIT_R", dur: 0.72, word: "see" },
  { t: 2.1, move: "PUNCH", dur: 0.2, word: "numbers" },
];
const CHUNKS = makeChunks(WORDS, HYBRID_FRAMES / 30);

const Hook2DScene: React.FC = () => (
  <AbsoluteFill>
    <BgMesh2D />
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 72px", gap: 36 }}>
      <Spark2D size={150} delay={0} />
      <WordReveal2D
        text="WAIT FOR THE NUMBERS"
        delay={4}
        highlightWord="NUMBERS"
        style={{ fontSize: 68, lineHeight: 1.06, textAlign: "center" }}
      />
    </AbsoluteFill>
    <Grade2D />
    <Vignette2D />
  </AbsoluteFill>
);

const Main3DScene: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const base = aim([2.6, 1.7, 3.4], HEAD, 50, 0.38);
  const p = poseAt(base, BEATS, 0, t, [{ frac: 0.18 }, { deg: 16 }, { frac: 0.12 }]);
  const cam = withShake(p, p.shake);
  const m = moodOf("dusk");
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <View mood={m} cam={cam} t={t} focus={HEAD} blur={1.3}>
        <Street lamp={1} />
        <Character3D
          {...ADULT}
          position={HERO}
          yaw={0.42 + Math.sin(t * 1.4) * 0.08}
          t={t}
          face={{ eyes: t > 1.8 ? "wide" : "open", mouth: t > 1.8 ? "o" : "smile", brows: "raised" }}
          pose={{ armL: [12, 10], armR: [44 + Math.sin(t * 3) * 8, 62], armRFwd: 32, headTilt: -4, bob: Math.sin(t * 4) * 2.5 }}
          faceCamera={cam.pos}
        />
        <CastLight at={HEAD} cam={cam.pos} mood={m} />
      </View>

      <Sequence from={18} durationInFrames={64}>
        <Exit2D durationFrames={64} style={SAFE_ZONES_9x16.bottomHud}>
          <Entrance2D preset="snappy">
            <div
              style={{
                padding: "24px 32px",
                borderRadius: 24,
                background: MOTION_THEME.colors.surface,
                border: `2px solid ${MOTION_THEME.colors.border}`,
                boxShadow: "0 28px 56px rgba(0,0,0,0.55)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontFamily: MOTION_THEME.font, fontWeight: 700, fontSize: 28, color: MOTION_THEME.colors.muted }}>
                RETENTION LIFT
              </span>
              <Counter2D
                target={42.5}
                decimals={1}
                prefix="+"
                suffix="%"
                delay={4}
                style={{ fontWeight: 800, fontSize: 52, color: MOTION_THEME.colors.accent }}
              />
            </div>
          </Entrance2D>
        </Exit2D>
      </Sequence>
    </AbsoluteFill>
  );
};

export const DemoHybrid: React.FC = () => {
  const ready = useFonts();
  const f = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={HOOK_FRAMES}>
          <Hook2DScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={linearTiming({ durationInFrames: TRANS_FRAMES })} />
        <TransitionSeries.Sequence durationInFrames={MAIN_FRAMES}>
          <Main3DScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Captions chunks={CHUNKS} t={f / 30} />
    </AbsoluteFill>
  );
};
