import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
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
  moodOf,
  poseAt,
  slide,
  useFonts,
  wipe,
  withShake,
} from "./insta-short-ai";
import type { Beat, V3 } from "./insta-short-ai";
import { CAPTION_UNTIL, CHUNKS } from "./captions.gen";

const P1 = 182;
const P2 = 200;
const P3 = 190;
const P4 = 105;
const P5 = 116;
const P6 = 157;
const TR = 10;

export const COFFEE_FRAMES = P1 + P2 + P3 + P4 + P5 + P6 - 5 * TR; // 900 frames = 30.0s

const HERO: V3 = [0.0, 0.0, -0.4];
const ADULT = CAST.adult;
const HEAD: V3 = headOf(HERO, ADULT.height, ADULT.build);

const HostCharacter: React.FC<{
  moodId: string;
  beats: Beat[];
  close?: boolean;
  split?: boolean;
  tOffset?: number;
}> = ({ moodId, beats, close = false, split = false, tOffset = 0 }) => {
  const f = useCurrentFrame();
  const t = f / 30 + tOffset;
  const m = moodOf(moodId);
  const base = split
    ? aim([2.6, 1.75, 3.5], HEAD, 52, 0.28)
    : aim([1.8, 1.5, 2.25], HEAD, close ? 42 : 52, close ? 0.42 : 0.36);
  const p = poseAt(base, beats, tOffset, t);
  const cam = withShake(p, p.shake);

  return (
    <View mood={m} cam={cam} t={t} focus={HEAD} blur={1.1}>
      <Place name="livingRoom" />
      <Character3D
        {...ADULT}
        position={HERO}
        yaw={0.36 + Math.sin(t * 1.4) * 0.08}
        t={t}
        face={{
          eyes: close ? "wide" : "open",
          mouth: Math.sin(t * 9) > 0 ? "smile" : "open",
          brows: "raised",
        }}
        pose={{
          armL: [12, 16],
          armR: [40 + Math.sin(t * 3.6) * 12, 62],
          armRFwd: 32,
          headTilt: Math.sin(t * 1.8) * 3,
          bob: Math.sin(t * 4) * 2.5,
        }}
        faceCamera={cam.pos}
      />
      <CastLight at={HEAD} cam={cam.pos} mood={m} />
    </View>
  );
};

export const CoffeeExplainer: React.FC = () => {
  const ready = useFonts();
  const f = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#120c18" }} />;

  const p3Start = P1 + P2 - 2 * TR; // 362
  const p4Start = p3Start + P3 - TR; // 542
  const p5Start = p4Start + P4 - TR; // 637
  const p6Start = p5Start + P5 - TR; // 743
  const inSplit = (f >= p3Start && f < p4Start) || (f >= p5Start && f < p6Start);

  return (
    <AbsoluteFill style={{ background: "#120c18" }}>
      <Audio src={staticFile("audio/master.wav")} />

      <TransitionSeries>
        {/* Phase 1: Full 3D Host in Cozy Room + Kinetic Hook */}
        <TransitionSeries.Sequence durationInFrames={P1}>
          <AbsoluteFill>
            <HostCharacter
              moodId="lamp"
              beats={[
                { t: 0.2, move: "PUSH", dur: 0.65 },
                { t: 2.2, move: "ORBIT_L", dur: 0.9 },
                { t: 4.1, move: "PUSH", dur: 0.6 },
              ]}
            />
            <div style={SAFE_ZONES_9x16.topHook}>
              <WordReveal2D
                text="SECRET HISTORY OF COFFEE"
                highlightWord="COFFEE"
                style={{
                  fontSize: 58,
                  lineHeight: 1.08,
                  textShadow: "0 4px 18px rgba(0,0,0,0.85)",
                }}
              />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TR })}
        />

        {/* Phase 2: Full-Screen Documentary Evidence Board (1600s Mocha Port) */}
        <TransitionSeries.Sequence durationInFrames={P2}>
          <BRollCard
            src="broll/mocha_board.mp4"
            kind="video"
            fullBleed
            label="1600s MOCHA PORT"
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-left" })}
          timing={linearTiming({ durationInFrames: TR })}
        />

        {/* Phase 3: Split-Screen (Top: Yemen -> Europe -> South America Map, Bottom: 3D Host) */}
        <TransitionSeries.Sequence durationInFrames={P3}>
          <SplitScreen2D
            ratio={0.5}
            label="GLOBAL TRADE ROUTES"
            top={<BRollCard src="broll/coffee_map.mp4" kind="video" fullBleed />}
            topHud={
              <div style={SAFE_ZONES_SPLIT.topCorner}>
                <PillBadge2D text="7 BEANS → EMPIRES" />
              </div>
            }
            bottom={
              <HostCharacter
                moodId="dusk"
                beats={[
                  { t: 0.3, move: "ORBIT_R", dur: 0.8 },
                  { t: 2.8, move: "PUSH", dur: 0.7 },
                ]}
                split
                tOffset={12.0}
              />
            }
            bottomHud={
              <div style={{ ...SAFE_ZONES_SPLIT.bottomFooter, left: 32, right: "auto" }}>
                <PillBadge2D text="YEMEN • EUROPE • S. AMERICA" />
              </div>
            }
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={linearTiming({ durationInFrames: TR })}
        />

        {/* Phase 4A: Full-Screen 3D Anatomy Cutaway (Stomach) */}
        <TransitionSeries.Sequence durationInFrames={P4}>
          <BRollCard
            src="broll/coffee_stomach.mp4"
            kind="video"
            fullBleed
            label="STOMACH ABSORPTION"
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TR })}
        />

        {/* Phase 4B: Split-Screen (Top: Bloodstream + 85% Alertness, Bottom: 3D Host + BarChart) */}
        <TransitionSeries.Sequence durationInFrames={P5}>
          <SplitScreen2D
            ratio={0.5}
            label="BRAIN ALERTNESS"
            top={<BRollCard src="broll/coffee_vessel.mp4" kind="video" fullBleed />}
            topHud={
              <div style={SAFE_ZONES_SPLIT.topCorner}>
                <ProgressRing2D
                  percent={85}
                  label="ALERTNESS"
                  size={96}
                  strokeWidth={10}
                />
              </div>
            }
            bottom={
              <HostCharacter
                moodId="day"
                beats={[{ t: 0.25, move: "PUSH", dur: 0.7 }]}
                split
                tOffset={21.2}
              />
            }
            bottomHud={
              <div style={{ ...SAFE_ZONES_SPLIT.bottomFooter, left: 32, right: "auto", width: 320 }}>
                <BarChart2D
                  compact
                  title="CAFFEINE BOOST"
                  data={[
                    { label: "Alertness", value: 85, displayValue: "+85%" },
                    { label: "Fatigue", value: 15, displayValue: "BLOCKED" },
                  ]}
                />
              </div>
            }
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TR })}
        />

        {/* Phase 5: Full 3D Host Payoff in Golden Cozy Room */}
        <TransitionSeries.Sequence durationInFrames={P6}>
          <AbsoluteFill>
            <HostCharacter
              moodId="golden"
              beats={[
                { t: 0.15, move: "PUNCH", dur: 0.25 },
                { t: 1.4, move: "SLOWPUSH", dur: 2.5 },
              ]}
              close
              tOffset={24.8}
            />
            <div style={SAFE_ZONES_9x16.topHud}>
              <PillBadge2D text="400 YEARS OF HISTORY" />
            </div>
          </AbsoluteFill>
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Captions
        chunks={CHUNKS}
        t={f / 30}
        until={CAPTION_UNTIL}
        yPct={inSplit ? 0.49 : 0.7}
        fontScale={inSplit ? 0.88 : 1}
      />
    </AbsoluteFill>
  );
};
