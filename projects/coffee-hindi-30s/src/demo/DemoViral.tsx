// DemoViral: showcases the viral hybrid "stick" character mode, dynamic worldKit/vehicleKit/fx builders,
// and expanded camera presets (dutchHero, interiorPOV, lowTrack) with curved rig motion.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CAST } from "../insta-short-ai/char/cast";
import { Character3D, headOf } from "../insta-short-ai/char/Character3D";
import { Captions, makeChunks } from "../insta-short-ai/core/captions";
import type { Word } from "../insta-short-ai/core/captions";
import { CastLight } from "../insta-short-ai/core/castLight";
import { useFonts } from "../insta-short-ai/core/frame";
import { DustMotes } from "../insta-short-ai/core/fx";
import { moodOf } from "../insta-short-ai/core/moods";
import { poseAt } from "../insta-short-ai/core/rig";
import type { Beat } from "../insta-short-ai/core/rig";
import { dutchHero, interiorPOV } from "../insta-short-ai/core/shots";
import { Vehicle, VehicleInterior } from "../insta-short-ai/core/vehicleKit";
import { View } from "../insta-short-ai/core/View";
import { BuildingFacade, CrowdGroup, FlipCounter, RoadSegment, TrafficLight, TrafficSign } from "../insta-short-ai/core/worldKit";
import type { V3 } from "../insta-short-ai/types";

const WORDS: Word[] = [
  ["Zero", 0.0, 0.35],
  ["days", 0.37, 0.72],
  ["since", 0.74, 1.05],
  ["last", 1.07, 1.35],
  ["crash.", 1.37, 1.85],
];
const CHUNKS = makeChunks(WORDS, 3.0);
const BEATS: Beat[] = [
  { t: 0.18, move: "SWOOP", dur: 0.78 },
  { t: 1.05, move: "ZOOM_PUNCH", dur: 0.2 },
  { t: 1.55, move: "ORBIT_R", dur: 0.72 },
  { t: 1.55, move: "SHAKE", dur: 0.4 },
];

export const DemoViral: React.FC<{ pov?: boolean }> = ({ pov = false }) => {
  const ready = useFonts();
  const f = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const t = f / 30;
  const m = moodOf("day");

  if (pov) {
    const driverFeet: V3 = [-0.42, 0.16, -0.35];
    const driverHead = headOf(driverFeet, 1.65, CAST.adult.build);
    const shot = interiorPOV({ feet: driverFeet, height: 1.65, facing: 0.1, side: 38, roll: 4 });
    const cam = poseAt(shot.cam, BEATS, 0, t, [{ deg: -14, frac: 0.14, up: -0.04 }, { fov: 50, roll: 2.5 }, { deg: 12 }]);
    return (
      <AbsoluteFill style={{ background: "#1a1220" }}>
        <View mood={m} cam={cam} t={t} focus={shot.focus} blur={shot.blur}>
          <RoadSegment p={[0, 0, 12]} length={40} crosswalk />
          <BuildingFacade p={[-7, 0, 8]} r={[0, Math.PI / 2, 0]} w={10} floors={3} sign="SAFETY DEPT" awning="#1f7a5a" />
          <VehicleInterior steerDeg={Math.sin(t * 2) * 14} phoneText="0 MIN">
            <Character3D
              {...CAST.adult}
              height={1.65}
              position={driverFeet}
              yaw={0.05}
              t={t}
              look={{ ...CAST.adult.look, hat: "cap", seatbelt: true }}
              face={{ eyes: "wide", mouth: "o", brows: "worried", sweat: true }}
              pose={{ armL: [45, 55], armLFwd: 42, armR: [45, 55], armRFwd: 42 }}
              faceCamera={cam.pos}
            />
          </VehicleInterior>
          <DustMotes center={[0, 1.3, 0.2]} spread={[1.4, 0.9, 1.2]} t={t} count={10} />
          <CastLight at={driverHead} cam={cam.pos} mood={m} />
        </View>
        <Captions chunks={CHUNKS} t={t} accent={new Set(["crash."])} />
      </AbsoluteFill>
    );
  }

  const heroFeet: V3 = [1.8, 0.14, -2.0];
  const heroHead = headOf(heroFeet, CAST.adult.height, CAST.adult.build);
  const shot = dutchHero({ feet: heroFeet, height: CAST.adult.height, facing: -0.35, side: -28, roll: 6 });
  const cam = poseAt(shot.cam, BEATS, 0, t, [{ deg: 20, frac: 0.22, up: -0.25, roll: -5 }, { fov: 46, roll: 3.5 }, { deg: 18 }]);

  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <View mood={m} cam={cam} t={t} focus={shot.focus} blur={shot.blur}>
        <RoadSegment p={[-2.4, 0, 0]} length={36} crosswalk />
        <BuildingFacade p={[-10.2, 0, -4]} r={[0, Math.PI / 2, 0]} w={12} floors={3} color="#218566" sign="TRAFFIC SAFETY" balcony />
        <FlipCounter p={[-7.55, 4.4, -4]} r={[0, Math.PI / 2, 0]} title="DAYS SINCE LAST CRASH" value={t < 1.2 ? 0 : 2} />
        <TrafficSign p={[2.8, 0.14, -4.6]} kind="stop" subText="PLEASE" />
        <TrafficLight p={[3.1, 0.14, 1.5]} active="red" />
        <Vehicle p={[-1.4, 0, -5.2]} r={[0, 0.22, 0]} kind="taxi" label="CAB 22" />
        <CrowdGroup p={[-5.2, 0.14, -9]} count={12} t={t} />
        <Character3D
          {...CAST.adult}
          position={heroFeet}
          yaw={-0.35}
          t={t}
          look={{ ...CAST.adult.look, outfit: "vest", hat: "cap", colors: { ...CAST.adult.look.colors, top: "#d8ef3a", inner: "#2c3852" } }}
          face={{ eyes: "angry", mouth: "frown", brows: "angry", angry: 0.85, sweat: true }}
          pose={{ armL: [18, 22], armR: [55, 65], armRFwd: 25, headTilt: -3 }}
          faceCamera={cam.pos}
        />
        <DustMotes center={[0, 1.8, -2]} spread={[4, 2.5, 4]} t={t} count={14} />
        <CastLight at={heroHead} cam={cam.pos} mood={m} />
      </View>
      <Captions chunks={CHUNKS} t={t} accent={new Set(["crash."])} />
    </AbsoluteFill>
  );
};
