// Documentary + 3D Character Dynamic Flow (kaz_documentary + pixel/lore/infographic + Character3D):
//   Phase 1: Full 3D Character inside Place ("office") introducing the documentary story
//   -> slide() -> Phase 2: Full Documentary / Vintage 2D Silent-Film Clip (doc_vintage_demo.mp4)
//   -> wipe()  -> Phase 3: SplitScreen2D (Top: Vintage Documentary, Bottom: 3D Character explaining + compact BarChart2D)
//   -> fade()  -> Phase 4: Back to Full 3D Character Payoff
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  BRollCard,
  BarChart2D,
  CAST,
  CalloutCard2D,
  Captions,
  CastLight,
  Character3D,
  NeonStatement2D,
  PillBadge2D,
  Place,
  ProgressRing2D,
  SAFE_ZONES_9x16,
  SAFE_ZONES_SPLIT,
  SplitScreen2D,
  Stamp2D,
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
export const DOC_SPLIT_FRAMES = P1 + P2 + P3 + P4 - 3 * TR;

const HERO: V3 = [0.0, 0.0, -0.4];
const ADULT = CAST.adult;
const HEAD: V3 = headOf(HERO, ADULT.height, ADULT.build);

const WORDS: Word[] = [
  ["History", 0.2, 0.7],
  ["almost", 0.75, 1.15],
  ["missed", 1.2, 1.65],
  ["this", 1.7, 2.0],
  ["moment,", 2.05, 2.6],
  ["but", 2.7, 3.0],
  ["look", 3.05, 3.45],
  ["closely", 3.5, 4.1],
  ["at", 4.15, 4.4],
  ["the", 4.45, 4.7],
  ["evidence!", 4.75, 5.6],
];
const CHUNKS = makeChunks(WORDS, DOC_SPLIT_FRAMES / 30);

const DocHostScene: React.FC<{ moodId: string; beats: Beat[]; close?: boolean; split?: boolean; tOffset?: number }> = ({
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
      <Place name="office" />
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

export const DemoDocSplit: React.FC = () => {
  const ready = useFonts();
  const f = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#120c18" }} />;

  const splitStart = P1 + P2 - 2 * TR;
  const splitEnd = splitStart + P3 - TR;
  const inSplit = f >= splitStart && f < splitEnd;

  return (
    <AbsoluteFill style={{ background: "#120c18" }}>
      <TransitionSeries>
        {/* Phase 1: Full 3D Host Intro + Documentary Callout */}
        <TransitionSeries.Sequence durationInFrames={P1}>
          <AbsoluteFill>
            <DocHostScene moodId="day" beats={[{ t: 0.2, move: "PUSH", dur: 0.63 }]} />
            <div style={SAFE_ZONES_9x16.topHud}>
              <CalloutCard2D title="SARAJEVO ARCHIVE" subtitle="JUNE 1914" />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 2: Full Vintage Documentary Insert + Stamp Slam */}
        <TransitionSeries.Sequence durationInFrames={P2}>
          <AbsoluteFill>
            <BRollCard src="broll/doc_vintage_demo.mp4" kind="video" fullBleed label="ARCHIVE 1914" />
            <div style={{ ...SAFE_ZONES_9x16.topHud, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <Stamp2D text="VERIFIED" delay={6} />
              <ProgressRing2D percent={95} label="SOURCES" size={126} />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 3: Split-Screen (Top: Vintage Documentary, Bottom: 3D Host + Compact Chart) */}
        <TransitionSeries.Sequence durationInFrames={P3}>
          <SplitScreen2D
            ratio={0.5}
            label="ARCHIVE + 3D HOST"
            top={<BRollCard src="broll/doc_vintage_demo.mp4" kind="video" fullBleed />}
            topHud={
              <div style={SAFE_ZONES_SPLIT.topCorner}>
                <ProgressRing2D percent={95} label="ARCHIVE" size={92} strokeWidth={10} />
              </div>
            }
            bottom={<DocHostScene moodId="dusk" beats={[{ t: 0.3, move: "ORBIT_R", dur: 0.72 }]} split tOffset={3.0} />}
            bottomHud={
              <div style={{ ...SAFE_ZONES_SPLIT.bottomCorner, width: 300 }}>
                <BarChart2D
                  compact
                  title="TIMELINE IMPACT"
                  data={[
                    { label: "Sources", value: 95, displayValue: "95%" },
                    { label: "Witness", value: 82, displayValue: "82%" },
                  ]}
                />
              </div>
            }
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TR })} />

        {/* Phase 4: Back to Full 3D Host Payoff + Neon Statement */}
        <TransitionSeries.Sequence durationInFrames={P4}>
          <AbsoluteFill>
            <DocHostScene moodId="golden" beats={[{ t: 0.15, move: "PUNCH", dur: 0.2 }]} close tOffset={5.5} />
            <div style={{ ...SAFE_ZONES_9x16.topHud, display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
              <PillBadge2D text="CASE CLOSED" />
              <NeonStatement2D text="ONE WRONG TURN CHANGED HISTORY" compact style={{ alignSelf: "stretch" }} />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Captions chunks={CHUNKS} t={f / 30} yPct={inSplit ? 0.49 : 0.7} fontScale={inSplit ? 0.88 : 1} />
    </AbsoluteFill>
  );
};
