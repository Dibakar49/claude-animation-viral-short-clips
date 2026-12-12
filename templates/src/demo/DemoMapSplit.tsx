// Dynamic 4-Phase Map + 3D Character Flow:
//   Phase 1: Full 3D Character (intro/story)
//   -> slide() transition
//   Phase 2: Full Animated Map (Kaz Map Animation)
//   -> wipe() transition
//   Phase 3: Split-Screen (Top: Animated Map, Bottom: 3D Character explaining)
//   -> fade() transition
//   Phase 4: Back to Full 3D Character (payoff/reaction)
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  BRollCard,
  CAST,
  Captions,
  CastLight,
  Character3D,
  PillBadge2D,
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
import { Street } from "./Street";

const P1 = 50;
const P2 = 60;
const P3 = 75;
const P4 = 55;
const TR = 10;
export const MAP_SPLIT_FRAMES = P1 + P2 + P3 + P4 - 3 * TR;

const HERO: V3 = [0.2, 0.16, -2.6];
const ADULT = CAST.adult;
const HEAD: V3 = headOf(HERO, ADULT.height, ADULT.build);

const WORDS: Word[] = [
  ["Look", 0.2, 0.6],
  ["at", 0.65, 0.9],
  ["this", 0.95, 1.25],
  ["map:", 1.3, 1.7],
  ["here", 1.9, 2.3],
  ["is", 2.35, 2.6],
  ["why", 2.65, 3.0],
  ["location", 3.1, 3.7],
  ["changes", 3.8, 4.4],
  ["everything!", 4.5, 5.4],
];
const CHUNKS = makeChunks(WORDS, MAP_SPLIT_FRAMES / 30);

const CharacterScene: React.FC<{ moodId: string; beats: Beat[]; close?: boolean; split?: boolean; tOffset?: number }> = ({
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
    ? aim([2.5, 1.75, 3.4], HEAD, 48, 0.22)
    : aim([2.4, 1.7, 3.2], HEAD, close ? 42 : 52, close ? 0.42 : 0.36);
  const p = poseAt(base, beats, tOffset, t);
  const cam = withShake(p, p.shake);

  return (
    <View mood={m} cam={cam} t={t} focus={HEAD} blur={1.2}>
      <Street lamp={moodId === "dusk" || moodId === "golden" ? 1 : 0.3} />
      <Character3D
        {...ADULT}
        position={HERO}
        yaw={0.42 + Math.sin(t * 1.4) * 0.08}
        t={t}
        face={{ eyes: close ? "wide" : "open", mouth: close ? "grin" : "smile", brows: "raised" }}
        pose={{ armL: [12, 12], armR: [44 + Math.sin(t * 3.5) * 10, 62], armRFwd: 34, headTilt: -3, bob: Math.sin(t * 4) * 2.5 }}
        faceCamera={cam.pos}
      />
      <CastLight at={HEAD} cam={cam.pos} mood={m} />
    </View>
  );
};

export const DemoMapSplit: React.FC = () => {
  const ready = useFonts();
  const f = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#120c18" }} />;

  const splitStart = P1 + P2 - 2 * TR;
  const splitEnd = splitStart + P3 - TR;
  const inSplit = f >= splitStart && f < splitEnd;

  return (
    <AbsoluteFill style={{ background: "#120c18" }}>
      <TransitionSeries>
        {/* Phase 1: Full 3D Character */}
        <TransitionSeries.Sequence durationInFrames={P1}>
          <CharacterScene moodId="day" beats={[{ t: 0.2, move: "PUSH", dur: 0.63 }]} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 2: Full Animated Map (Kaz Map + GeoStory on-map 2D character) */}
        <TransitionSeries.Sequence durationInFrames={P2}>
          <AbsoluteFill>
            <BRollCard src="broll/kaz_map_demo.mp4" kind="video" fullBleed label="ANIMATED MAP" />
            <div style={{ ...SAFE_ZONES_9x16.topHud, display: "flex", justifyContent: "flex-end" }}>
              <ProgressRing2D percent={72} label="COVERAGE" size={126} />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 3: Split-Screen (Top: Map + 2D explorer, Bottom: 3D Character explaining) */}
        <TransitionSeries.Sequence durationInFrames={P3}>
          <SplitScreen2D
            ratio={0.5}
            label="MAP + 3D EXPLAINER"
            top={<BRollCard src="broll/kaz_map_demo.mp4" kind="video" fullBleed />}
            topHud={
              <div style={SAFE_ZONES_SPLIT.topCorner}>
                <ProgressRing2D percent={84} label="STRATEGIC" size={96} strokeWidth={10} />
              </div>
            }
            bottom={<CharacterScene moodId="dusk" beats={[{ t: 0.3, move: "ORBIT_R", dur: 0.72 }]} split tOffset={3.0} />}
            bottomHud={
              <div style={SAFE_ZONES_SPLIT.bottomCorner}>
                <PillBadge2D text="3D EXPLAINER" />
              </div>
            }
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 4: Back to Full 3D Character (Payoff) */}
        <TransitionSeries.Sequence durationInFrames={P4}>
          <CharacterScene moodId="golden" beats={[{ t: 0.15, move: "PUNCH", dur: 0.2 }]} close tOffset={5.5} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Captions chunks={CHUNKS} t={f / 30} yPct={inSplit ? 0.49 : 0.7} fontScale={inSplit ? 0.88 : 1} />
    </AbsoluteFill>
  );
};
