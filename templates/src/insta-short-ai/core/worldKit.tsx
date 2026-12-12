// Universal, parameterized 3D world & set builders (city, interiors, roads, rails, signs, crowds).
// Every component is story-agnostic and deterministic (pure function of props + t).
import React from "react";
import * as THREE from "three";
import { M, Label, boxG, coreMat, cylG, h1, sphG } from "./kit";
import type { TexKind } from "../mat/materials";
import type { V3 } from "../types";

// ------------------------------------------------------------------ shared contact shadow for props & vehicles
let propShadowTex: THREE.CanvasTexture | null = null;
const getPropShadowTex = () => {
  if (propShadowTex) return propShadowTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const ctx = cv.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(22, 26, 42, 1)");
  g.addColorStop(0.55, "rgba(22, 26, 42, 0.65)");
  g.addColorStop(1, "rgba(22, 26, 42, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  propShadowTex = new THREE.CanvasTexture(cv);
  propShadowTex.colorSpace = THREE.SRGBColorSpace;
  return propShadowTex;
};
let propShadowMat: THREE.MeshBasicMaterial | null = null;

/** Soft tinted contact shadow disc for any prop, furniture, or vehicle. */
export const ContactShadow: React.FC<{ p?: V3; w?: number; d?: number; opacity?: number }> = ({
  p = [0, 0.005, 0],
  w = 1,
  d = 1,
  opacity = 0.42,
}) => {
  propShadowMat ??= new THREE.MeshBasicMaterial({
    map: getPropShadowTex(),
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} material={propShadowMat} renderOrder={1} userData={{ outline: false }}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
};

// ------------------------------------------------------------------ parametric multi-story building
export const BuildingFacade: React.FC<{
  p: V3;
  r?: V3;
  w?: number;
  floors?: number;
  d?: number;
  style?: "brick" | "plaster" | "siding" | "modern";
  color?: string;
  trimColor?: string;
  sign?: string;
  awning?: string;
  balcony?: boolean;
}> = ({
  p,
  r,
  w = 7.5,
  floors = 3,
  d = 5,
  style = "brick",
  color = "#9e4f3e",
  trimColor = "#e7dfd0",
  sign,
  awning,
  balcony = false,
}) => {
  const floorH = 3.1;
  const h = floors * floorH + 0.6;
  const tex: TexKind = style === "modern" ? "plaster" : style === "siding" ? "planks" : style;
  const cols = Math.max(2, Math.floor(w / 2.2));
  const dx = w / (cols + 0.4);
  return (
    <group position={p} rotation={r}>
      <ContactShadow p={[0, 0.01, 0]} w={w * 1.08} d={d * 1.08} opacity={0.35} />
      {/* main mass */}
      <M g={boxG(w, h, d)} p={[0, h / 2, 0]} c={color} tex={tex} ts={0.4} />
      {/* cornice / roof cap */}
      <M g={boxG(w + 0.35, 0.42, d + 0.35)} p={[0, h + 0.15, 0]} c={trimColor} tex="stone" ts={0.5} />
      {/* ground plinth */}
      <M g={boxG(w + 0.12, 0.55, d + 0.12)} p={[0, 0.275, 0]} c="#4c4a52" tex="stone" ts={0.5} />
      {/* recessed windows per floor */}
      {Array.from({ length: floors }, (_, fl) =>
        Array.from({ length: cols }, (_, ci) => {
          const wx = (ci - (cols - 1) / 2) * dx;
          const wy = 1.65 + fl * floorH;
          const lit = h1(fl * 13 + ci * 7) > 0.35;
          return (
            <group key={`${fl}-${ci}`} position={[wx, wy, d / 2 + 0.03]}>
              <M g={boxG(1.18, 1.55, 0.14)} p={[0, 0, 0]} c={trimColor} tex="wood" ts={1} />
              <mesh position={[0, 0, 0.04]} material={lit ? coreMat("#ffdca8", 0.92) : coreMat("#2b364a", 0.6)} userData={{ outline: false }}>
                <planeGeometry args={[0.92, 1.3]} />
              </mesh>
              <M g={boxG(1.26, 0.1, 0.22)} p={[0, -0.78, 0.05]} c={trimColor} tex="stone" />
            </group>
          );
        }),
      )}
      {awning ? (
        <group position={[0, 2.75, d / 2 + 0.58]}>
          <M g={boxG(w * 0.88, 0.16, 1.15)} p={[0, 0, 0]} r={[0.28, 0, 0]} c={awning} tex="fabric" />
        </group>
      ) : null}
      {balcony ? (
        <group position={[0, floorH + 0.2, d / 2 + 0.48]}>
          <M g={boxG(w * 0.65, 0.14, 0.95)} p={[0, 0, 0]} c="#353842" tex="metal" />
          <M g={boxG(w * 0.65, 0.06, 0.06)} p={[0, 0.85, 0.44]} c="#22252c" tex="metal" />
        </group>
      ) : null}
      {sign ? (
        <group position={[0, 3.25, d / 2 + 0.18]}>
          <M g={boxG(Math.min(w * 0.82, sign.length * 0.34 + 0.9), 0.72, 0.14)} p={[0, 0, 0]} c="#242730" tex="wood" />
          <Label text={sign} p={[0, 0, 0.08]} w={Math.min(w * 0.78, sign.length * 0.32 + 0.7)} h={0.56} fg="#f7f2e4" bg="none" />
        </group>
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ parametric indoor room shell
export const RoomShell: React.FC<{
  w?: number;
  d?: number;
  h?: number;
  wallColor?: string;
  floorColor?: string;
  trimColor?: string;
  wallTex?: TexKind;
  floorTex?: TexKind;
  children?: React.ReactNode;
}> = ({
  w = 7,
  d = 7,
  h = 3.4,
  wallColor = "#e4d7c2",
  floorColor = "#8c6142",
  trimColor = "#f3eee3",
  wallTex = "plaster",
  floorTex = "planks",
  children,
}) => (
  <group>
    {/* floor + ceiling */}
    <M g={boxG(w, 0.14, d)} p={[0, -0.07, 0]} c={floorColor} tex={floorTex} ts={0.45} />
    <M g={boxG(w, 0.14, d)} p={[0, h + 0.07, 0]} c={trimColor} tex="plaster" ts={0.5} />
    {/* back & side walls */}
    <M g={boxG(w, h, 0.18)} p={[0, h / 2, -d / 2 - 0.09]} c={wallColor} tex={wallTex} ts={0.5} />
    <M g={boxG(0.18, h, d)} p={[-w / 2 - 0.09, h / 2, 0]} c={wallColor} tex={wallTex} ts={0.5} />
    <M g={boxG(0.18, h, d)} p={[w / 2 + 0.09, h / 2, 0]} c={wallColor} tex={wallTex} ts={0.5} />
    {/* baseboards */}
    <M g={boxG(w, 0.16, 0.05)} p={[0, 0.08, -d / 2 + 0.025]} c={trimColor} tex="wood" />
    <M g={boxG(0.05, 0.16, d)} p={[-w / 2 + 0.025, 0.08, 0]} c={trimColor} tex="wood" />
    <M g={boxG(0.05, 0.16, d)} p={[w / 2 - 0.025, 0.08, 0]} c={trimColor} tex="wood" />
    {children}
  </group>
);

// ------------------------------------------------------------------ road & crosswalks
export const RoadSegment: React.FC<{
  p?: V3;
  r?: V3;
  length?: number;
  width?: number;
  crosswalk?: boolean;
  curb?: boolean;
  asphalt?: string;
}> = ({ p = [0, 0, 0], r, length = 30, width = 7.6, crosswalk = false, curb = true, asphalt = "#3d4048" }) => (
  <group position={p} rotation={r}>
    <M g={boxG(width, 0.06, length)} p={[0, -0.03, 0]} c={asphalt} tex="stone" ts={0.35} />
    {/* center dashed line */}
    {Array.from({ length: Math.floor(length / 3.2) }, (_, i) => (
      <M key={i} g={boxG(0.14, 0.015, 1.4)} p={[0, 0.008, -length / 2 + 1.6 + i * 3.2]} c="#eab84b" cast={false} />
    ))}
    {crosswalk ? (
      <group position={[0, 0.01, 0]}>
        {Array.from({ length: 6 }, (_, i) => (
          <M key={i} g={boxG(0.65, 0.015, 2.4)} p={[(i - 2.5) * 1.15, 0, 0]} c="#eceae2" cast={false} />
        ))}
      </group>
    ) : null}
    {curb ? (
      <>
        <M g={boxG(2.4, 0.14, length)} p={[-width / 2 - 1.2, 0.04, 0]} c="#b2ada5" tex="stone" ts={0.45} />
        <M g={boxG(2.4, 0.14, length)} p={[width / 2 + 1.2, 0.04, 0]} c="#b2ada5" tex="stone" ts={0.45} />
      </>
    ) : null}
  </group>
);

// ------------------------------------------------------------------ railroad track with optional heat glow
export const RailTrack: React.FC<{
  p?: V3;
  r?: V3;
  length?: number;
  heatGlow?: number;
}> = ({ p = [0, 0, 0], r, length = 36, heatGlow = 0 }) => {
  const ties = Math.floor(length / 0.65);
  const railColor = heatGlow > 0.05 ? "#e06d53" : "#787d86";
  const glowColor = heatGlow > 0.35 ? "#ff9840" : "#b84aff";
  return (
    <group position={p} rotation={r}>
      {/* gravel ballast */}
      <M g={boxG(3.2, 0.14, length)} p={[0, 0.05, 0]} c="#8b7362" tex="rock" ts={0.85} />
      {/* wooden ties */}
      {Array.from({ length: ties }, (_, i) => (
        <M key={i} g={boxG(2.2, 0.1, 0.24)} p={[0, 0.14, -length / 2 + 0.35 + i * 0.65]} c="#4c372a" tex="wood" ts={0.7} />
      ))}
      {/* steel rails */}
      {([-0.72, 0.72] as const).map((rx) => (
        <M
          key={rx}
          g={boxG(0.11, 0.14, length)}
          p={[rx, 0.25, 0]}
          c={railColor}
          tex="metal"
          e={heatGlow > 0.05 ? glowColor : undefined}
          ei={heatGlow * 0.85}
        />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ layered canyon / rock wall & truss bridge
export const RockStrata: React.FC<{ p: V3; r?: V3; w?: number; h?: number; d?: number; color?: string }> = ({
  p,
  r,
  w = 14,
  h = 12,
  d = 5,
  color = "#b85535",
}) => (
  <group position={p} rotation={r}>
    <M g={boxG(w, h, d)} p={[0, h / 2, 0]} c={color} tex="rock" ts={0.25} />
    <M g={boxG(w * 0.94, h * 0.32, d * 1.08)} p={[0.3, h * 0.28, 0.1]} c="#c96b43" tex="rock" ts={0.3} />
    <M g={boxG(w * 0.88, h * 0.24, d * 1.12)} p={[-0.2, h * 0.72, 0.15]} c="#9c422a" tex="rock" ts={0.3} />
  </group>
);

export const TrussBridge: React.FC<{ p: V3; length?: number; width?: number; color?: string }> = ({
  p,
  length = 18,
  width = 3.4,
  color = "#545b66",
}) => {
  const bays = Math.max(3, Math.floor(length / 3));
  const step = length / bays;
  return (
    <group position={p}>
      <M g={boxG(width, 0.3, length)} p={[0, 0, 0]} c={color} tex="metal" />
      {([-width / 2, width / 2] as const).map((sx) => (
        <group key={sx} position={[sx, 0, 0]}>
          <M g={boxG(0.16, 0.16, length)} p={[0, 2.4, 0]} c={color} tex="metal" />
          {Array.from({ length: bays + 1 }, (_, i) => (
            <M key={i} g={boxG(0.14, 2.4, 0.14)} p={[0, 1.2, -length / 2 + i * step]} c={color} tex="metal" />
          ))}
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ signs, traffic light & animated flip counter
export const TrafficSign: React.FC<{
  p: V3;
  r?: V3;
  kind?: "stop" | "speed" | "custom";
  text?: string;
  subText?: string;
  height?: number;
}> = ({ p, r, kind = "stop", text, subText, height = 2.6 }) => {
  const label = text ?? (kind === "stop" ? "STOP" : kind === "speed" ? "25" : "SIGN");
  const bg = kind === "stop" ? "#c93131" : "#f4f1e6";
  const fg = kind === "stop" ? "#ffffff" : "#1b1a2a";
  return (
    <group position={p} rotation={r}>
      <ContactShadow w={0.45} d={0.45} opacity={0.3} />
      <M g={cylG(0.045, 0.05, height, 10)} p={[0, height / 2, 0]} c="#737982" tex="metal" />
      <M g={boxG(0.82, kind === "speed" ? 1.02 : 0.78, 0.06)} p={[0, height - 0.15, 0]} c={bg} />
      <Label text={label} p={[0, height - 0.15, 0.04]} w={0.74} h={0.56} fg={fg} bg="none" />
      {subText ? (
        <group position={[0, height - 0.75, 0]}>
          <M g={boxG(0.76, 0.34, 0.05)} p={[0, 0, 0]} c="#f2d665" />
          <Label text={subText} p={[0, 0, 0.03]} w={0.68} h={0.26} fg="#1b1a2a" bg="none" />
        </group>
      ) : null}
    </group>
  );
};

export const TrafficLight: React.FC<{ p: V3; r?: V3; active?: "red" | "yellow" | "green"; height?: number }> = ({
  p,
  r,
  active = "red",
  height = 4.2,
}) => (
  <group position={p} rotation={r}>
    <M g={cylG(0.08, 0.1, height, 12)} p={[0, height / 2, 0]} c="#363942" tex="metal" />
    <M g={boxG(0.42, 1.05, 0.36)} p={[0, height - 0.3, 0.14]} c="#262830" tex="metal" />
    {(
      [
        ["red", 0.3, "#ff3b30"],
        ["yellow", 0, "#ffcc00"],
        ["green", -0.3, "#34c759"],
      ] as const
    ).map(([id, dy, col]) => (
      <mesh key={id} position={[0, height - 0.3 + dy, 0.33]} material={coreMat(col, active === id ? 1.4 : 0.18)} userData={{ outline: false }}>
        <circleGeometry args={[0.11, 16]} />
      </mesh>
    ))}
  </group>
);

export const FlipCounter: React.FC<{
  p: V3;
  r?: V3;
  title: string;
  value: number | string;
  w?: number;
  h?: number;
  bg?: string;
}> = ({ p, r, title, value, w = 4.2, h = 2.6, bg = "#1f7a5a" }) => (
  <group position={p} rotation={r}>
    <M g={boxG(w, h, 0.28)} p={[0, 0, 0]} c={bg} tex="wood" />
    <Label text={title} p={[0, h * 0.28, 0.16]} w={w * 0.9} h={h * 0.26} fg="#ffffff" bg="none" />
    <M g={boxG(w * 0.42, h * 0.5, 0.14)} p={[0, -h * 0.12, 0.1]} c="#1b1c22" />
    <Label text={String(value)} p={[0, -h * 0.12, 0.19]} w={w * 0.38} h={h * 0.44} fg="#ffffff" bg="none" />
  </group>
);

// ------------------------------------------------------------------ deterministic background crowd
export const CrowdGroup: React.FC<{ p: V3; count?: number; spread?: [number, number]; t?: number; seed?: number }> = ({
  p,
  count = 14,
  spread = [5, 2.5],
  t = 0,
  seed = 1,
}) => {
  const palette = ["#d45b4a", "#3f7ea6", "#e3b448", "#658f58", "#8f5d96", "#444854"];
  const skins = ["#f2cfb6", "#e9b994", "#d39a72", "#b77a52"];
  return (
    <group position={p}>
      {Array.from({ length: count }, (_, i) => {
        const x = (h1(i * 5 + seed) - 0.5) * spread[0];
        const z = (h1(i * 5 + seed + 2) - 0.5) * spread[1];
        const bob = Math.abs(Math.sin(t * 2.4 + i)) * 0.04;
        const col = palette[i % palette.length];
        const sk = skins[i % skins.length];
        return (
          <group key={i} position={[x, bob, z]}>
            <M g={cylG(0.18, 0.22, 0.62, 10)} p={[0, 0.62, 0]} c={col} />
            <M g={sphG(0.22, 12)} p={[0, 1.15, 0]} c={sk} />
          </group>
        );
      })}
    </group>
  );
};
