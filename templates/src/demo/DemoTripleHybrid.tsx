// Triple-Hybrid Flow: combines ALL 3 visual engines seamlessly in one story:
//   Phase 1 (Full 3D Toon + foziscribe Place): 3D Character in LivingRoom introduces the story
//   -> slide() -> Phase 2 (Full zack_3d): Realistic man drinking glass of water
//   -> wipe()  -> Phase 3 (SplitScreen2D): Top = Kaz-Map + GeoStory 2D explorer (where it came from), Bottom = 3D Character explaining
//   -> slide() -> Phase 4 (SplitScreen2D): Top = zack_3d body response, Bottom = 3D Character + compact BarChart2D
//   -> fade()  -> Phase 5 (Full 3D Toon Payoff): 3D Character reaction in golden mood
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  BRollCard,
  BarChart2D,
  CAST,
  Captions,
  CastLight,
  Character3D,
  PillBadge2D,
  Place,
  ProgressRing2D,
  SAFE_ZONES_9x16,
  SAFE_ZONES_SPLIT,
  SplitScreen2D,
  TransitionSeries,
  View,
  WordReveal2D,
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
const P2 = 55;
const P3 = 65;
const P4 = 65;
const P5 = 50;
const TR = 10;
export const TRIPLE_HYBRID_FRAMES = P1 + P2 + P3 + P4 + P5 - 4 * TR; // 245 frames

const HERO: V3 = [0.0, 0.0, -0.4];
const ADULT = CAST.adult;
const HEAD: V3 = headOf(HERO, ADULT.height, ADULT.build);

const WORDS: Word[] = [
  ["You", 0.2, 0.5],
  ["drink", 0.55, 0.9],
  ["a", 0.95, 1.1],
  ["glass", 1.15, 1.55],
  ["of", 1.6, 1.8],
  ["water,", 1.85, 2.35],
  ["traced", 2.5, 2.95],
  ["across", 3.0, 3.45],
  ["the", 3.5, 3.7],
  ["globe,", 3.75, 4.3],
  ["fueling", 4.5, 5.0],
  ["every", 5.05, 5.45],
  ["cell", 5.5, 5.95],
  ["inside", 6.0, 6.45],
  ["you!", 6.5, 7.6],
];
const CHUNKS = makeChunks(WORDS, TRIPLE_HYBRID_FRAMES / 30);

const StoryCharacter: React.FC<{ moodId: string; beats: Beat[]; close?: boolean; split?: boolean; tOffset?: number }> = ({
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
      <Place name="livingRoom" />
      <Character3D
        {...ADULT}
        position={HERO}
        yaw={0.38 + Math.sin(t * 1.4) * 0.08}
        t={t}
        face={{ eyes: close ? "wide" : "open", mouth: close ? "grin" : "smile", brows: "raised" }}
        pose={{ armL: [12, 14], armR: [42 + Math.sin(t * 3.4) * 10, 62], armRFwd: 34, headTilt: -3, bob: Math.sin(t * 4) * 2.5 }}
        faceCamera={cam.pos}
      />
      <CastLight at={HEAD} cam={cam.pos} mood={m} />
    </View>
  );
};

export const DemoTripleHybrid: React.FC = () => {
  const ready = useFonts();
  const f = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#120c18" }} />;

  const p3Start = P1 + P2 - 2 * TR;
  const p4Start = p3Start + P3 - TR;
  const p5Start = p4Start + P4 - TR;
  const inSplit = f >= p3Start && f < p5Start;

  return (
    <AbsoluteFill style={{ background: "#120c18" }}>
      <TransitionSeries>
        {/* Phase 1: Full 3D Toon Character in LivingRoom + Kinetic Hook */}
        <TransitionSeries.Sequence durationInFrames={P1}>
          <AbsoluteFill>
            <StoryCharacter moodId="day" beats={[{ t: 0.2, move: "PUSH", dur: 0.63 }]} />
            <div style={SAFE_ZONES_9x16.topHook}>
              <WordReveal2D text="ONE GLASS STORY" highlightWord="GLASS" style={{ fontSize: 64, lineHeight: 1.08 }} />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 2: Full zack_3d (man drinking water) */}
        <TransitionSeries.Sequence durationInFrames={P2}>
          <BRollCard src="broll/zack_anatomy_demo.mp4" kind="video" fullBleed label="3D ACTION" />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 3: Split-Screen (Top: Kaz-Map + GeoStory 2D Explorer, Bottom: 3D Character) */}
        <TransitionSeries.Sequence durationInFrames={P3}>
          <SplitScreen2D
            ratio={0.5}
            label="ORIGIN MAP"
            top={<BRollCard src="broll/kaz_map_demo.mp4" kind="video" fullBleed />}
            topHud={
              <div style={SAFE_ZONES_SPLIT.topCorner}>
                <ProgressRing2D percent={84} label="SOURCE" size={92} strokeWidth={10} />
              </div>
            }
            bottom={<StoryCharacter moodId="dusk" beats={[{ t: 0.3, move: "ORBIT_R", dur: 0.72 }]} split tOffset={2.0} />}
            bottomHud={
              <div style={SAFE_ZONES_SPLIT.bottomCorner}>
                <PillBadge2D text="3D EXPLAINER" />
              </div>
            }
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 4: Split-Screen (Top: zack_3d Body Reaction, Bottom: 3D Character + BarChart2D) */}
        <TransitionSeries.Sequence durationInFrames={P4}>
          <SplitScreen2D
            ratio={0.5}
            label="INSIDE THE BODY"
            top={<BRollCard src="broll/zack_anatomy_demo.mp4" kind="video" fullBleed />}
            bottom={<StoryCharacter moodId="day" beats={[{ t: 0.25, move: "PUSH", dur: 0.7 }]} split tOffset={4.5} />}
            bottomHud={
              <div style={{ ...SAFE_ZONES_SPLIT.bottomCorner, width: 300 }}>
                <BarChart2D
                  compact
                  title="HYDRATION"
                  data={[
                    { label: "Cells", value: 94, displayValue: "94%" },
                    { label: "Blood", value: 86, displayValue: "86%" },
                  ]}
                />
              </div>
            }
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 5: Back to Full 3D Toon Payoff */}
        <TransitionSeries.Sequence durationInFrames={P5}>
          <StoryCharacter moodId="golden" beats={[{ t: 0.15, move: "PUNCH", dur: 0.2 }]} close tOffset={7.0} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Captions chunks={CHUNKS} t={f / 30} yPct={inSplit ? 0.49 : 0.7} fontScale={inSplit ? 0.88 : 1} />
    </AbsoluteFill>
  );
};
