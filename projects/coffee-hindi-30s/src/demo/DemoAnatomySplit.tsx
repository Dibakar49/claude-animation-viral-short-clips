// Combined 3D Places/Props (foziscribe) + 3D Anatomy Cutaway (zack_3d) + 3D Toon Character (insta-short-ai):
//   Phase 1: Full 3D Character inside Place ("lab") + LedCounter
//   -> slide() -> Phase 2: Full 3D Anatomy Cutaway (zack_anatomy_demo.mp4)
//   -> wipe()  -> Phase 3: SplitScreen2D (Top: Anatomy Cutaway, Bottom: 3D Character + compact BarChart2D)
//   -> fade()  -> Phase 4: Back to Full 3D Character Payoff
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  BRollCard,
  BarChart2D,
  CAST,
  Captions,
  CastLight,
  Character3D,
  LedCounter,
  PillBadge2D,
  Place,
  ProgressRing2D,
  SAFE_ZONES_9x16,
  SAFE_ZONES_SPLIT,
  SplitScreen2D,
  TransitionSeries,
  View,
  aim,
  fade,
  headOf,
  linearTiming,
  makeChunks,
  moodOf,
  poseAt,
  slide,
  useFonts,
  wipe,
  withShake,
} from "../insta-short-ai";
import type { Beat, V3, Word } from "../insta-short-ai";

const P1 = 50;
const P2 = 60;
const P3 = 75;
const P4 = 55;
const TR = 10;
export const ANATOMY_SPLIT_FRAMES = P1 + P2 + P3 + P4 - 3 * TR;

const HERO: V3 = [0.0, 0.0, -0.4];
const ADULT = CAST.adult;
const HEAD: V3 = headOf(HERO, ADULT.height, ADULT.build);

const WORDS: Word[] = [
  ["Watch", 0.2, 0.6],
  ["what", 0.65, 0.95],
  ["happens", 1.0, 1.5],
  ["inside:", 1.6, 2.1],
  ["your", 2.2, 2.55],
  ["body", 2.6, 3.05],
  ["reacts", 3.1, 3.65],
  ["in", 3.7, 3.95],
  ["seconds!", 4.0, 5.2],
];
const CHUNKS = makeChunks(WORDS, ANATOMY_SPLIT_FRAMES / 30);

const LabCharacterScene: React.FC<{ moodId: string; beats: Beat[]; close?: boolean; split?: boolean; tOffset?: number }> = ({
  moodId,
  beats,
  close = false,
  split = false,
  tOffset = 0,
}) => {
  const f = useCurrentFrame();
  const t = f / 30 + tOffset;
  const m = moodOf(moodId);
  const base = split
    ? aim([1.8, 1.55, 2.4], HEAD, 48, 0.22)
    : aim([1.8, 1.5, 2.2], HEAD, close ? 42 : 52, close ? 0.42 : 0.36);
  const p = poseAt(base, beats, tOffset, t);
  const cam = withShake(p, p.shake);

  return (
    <View mood={m} cam={cam} t={t} focus={HEAD} blur={1.2}>
      <Place name="lab" />
      <group position={[-1.1, 1.45, -1.4]} scale={0.38}>
        <LedCounter value={98} at={10} />
      </group>
      <Character3D
        {...ADULT}
        position={HERO}
        yaw={0.42 + Math.sin(t * 1.4) * 0.08}
        t={t}
        face={{ eyes: close ? "wide" : "open", mouth: close ? "grin" : "smile", brows: "raised" }}
        pose={{ armL: [12, 14], armR: [42 + Math.sin(t * 3.4) * 10, 62], armRFwd: 34, headTilt: -3, bob: Math.sin(t * 4) * 2.5 }}
        faceCamera={cam.pos}
      />
      <CastLight at={HEAD} cam={cam.pos} mood={m} />
    </View>
  );
};

export const DemoAnatomySplit: React.FC = () => {
  const ready = useFonts();
  const f = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#120c18" }} />;

  const splitStart = P1 + P2 - 2 * TR;
  const splitEnd = splitStart + P3 - TR;
  const inSplit = f >= splitStart && f < splitEnd;

  return (
    <AbsoluteFill style={{ background: "#120c18" }}>
      <TransitionSeries>
        {/* Phase 1: Full 3D Character in foziscribe Lab Place + LedCounter */}
        <TransitionSeries.Sequence durationInFrames={P1}>
          <LabCharacterScene moodId="day" beats={[{ t: 0.2, move: "PUSH", dur: 0.63 }]} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 2: Full 3D Anatomy Cutaway (zack_3d) */}
        <TransitionSeries.Sequence durationInFrames={P2}>
          <AbsoluteFill>
            <BRollCard src="broll/zack_anatomy_demo.mp4" kind="video" fullBleed label="3D ANATOMY" />
            <div style={{ ...SAFE_ZONES_9x16.topHud, display: "flex", justifyContent: "flex-end" }}>
              <ProgressRing2D percent={92} label="ABSORPTION" size={126} />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 3: Split-Screen (Top: zack_3d Cutaway, Bottom: 3D Character + compact BarChart2D) */}
        <TransitionSeries.Sequence durationInFrames={P3}>
          <SplitScreen2D
            ratio={0.5}
            label="CUTAWAY + 3D EXPLAINER"
            top={<BRollCard src="broll/zack_anatomy_demo.mp4" kind="video" fullBleed />}
            topHud={
              <div style={SAFE_ZONES_SPLIT.topCorner}>
                <ProgressRing2D percent={92} label="HYDRATION" size={96} strokeWidth={10} />
              </div>
            }
            bottom={<LabCharacterScene moodId="dusk" beats={[{ t: 0.3, move: "ORBIT_R", dur: 0.72 }]} split tOffset={3.0} />}
            bottomHud={
              <div style={{ ...SAFE_ZONES_SPLIT.bottomCorner, width: 300 }}>
                <BarChart2D
                  compact
                  title="BODY RESPONSE"
                  data={[
                    { label: "Flow", value: 92, displayValue: "92%" },
                    { label: "Rate", value: 78, displayValue: "78%" },
                  ]}
                />
              </div>
            }
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 4: Full 3D Character Payoff */}
        <TransitionSeries.Sequence durationInFrames={P4}>
          <AbsoluteFill>
            <LabCharacterScene moodId="golden" beats={[{ t: 0.15, move: "PUNCH", dur: 0.2 }]} close tOffset={5.5} />
            <div style={SAFE_ZONES_9x16.topHud}>
              <PillBadge2D text="LAB VERIFIED" />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Captions chunks={CHUNKS} t={f / 30} yPct={inSplit ? 0.49 : 0.7} fontScale={inSplit ? 0.88 : 1} />
    </AbsoluteFill>
  );
};
