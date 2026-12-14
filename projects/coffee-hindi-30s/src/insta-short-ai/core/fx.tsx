// Deterministic comic & atmospheric FX (pure functions of t, zero flicker).
import React from "react";
import { M, boxG, coneG, coreMat, h1, sphG } from "./kit";
import type { V3 } from "../types";

/** Stylized comic stress/anger marks + sharp ear steam jets (no translucent soap-bubble spheres). */
export const SteamPuffs: React.FC<{ p: V3; t: number; scale?: number; intensity?: number; color?: string }> = ({
  p,
  t,
  scale = 1,
  intensity = 1,
  color = "#ff5a5f",
}) => {
  if (intensity <= 0.05) return null;
  const k = Math.min(1, Math.max(0.2, intensity));
  const pulse = 0.85 + 0.2 * Math.sin(t * 14);
  return (
    <group position={p} scale={scale}>
      {/* Two comic anger/stress tick clusters at upper-left & upper-right temples */}
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * 0.21, 0.04, 0.08]} rotation={[0, 0, side * -0.35]} scale={pulse * k}>
          <M g={boxG(0.055, 0.016, 0.016)} p={[-0.015, 0.015, 0]} r={[0, 0, 0.7]} c={color} cast={false} recv={false} />
          <M g={boxG(0.055, 0.016, 0.016)} p={[0.015, -0.015, 0]} r={[0, 0, 0.7]} c={color} cast={false} recv={false} />
          <M g={coneG(0.022, 0.09, 8)} p={[side * 0.05, 0.04, 0]} r={[0, 0, side * -1.1]} c="#fff3e0" cast={false} recv={false} />
        </group>
      ))}
    </group>
  );
};

/** Dense rising/trailing toon smoke plume for trains, chimneys, or exhausts. */
export const SmokePlume: React.FC<{
  p: V3;
  t: number;
  dir?: V3;
  scale?: number;
  count?: number;
  speed?: number;
  color?: string;
}> = ({ p, t, dir = [0, 1, -0.6], scale = 1, count = 12, speed = 0.85, color = "#6d646b" }) => (
  <group position={p} scale={scale}>
    {Array.from({ length: count }, (_, i) => {
      const ph = (t * speed + i / count) % 1;
      const sway = Math.sin(ph * 5.2 + i * 1.3) * 0.14 * ph;
      const r = 0.14 + ph * 0.58;
      const op = Math.max(0.08, (1 - ph * 0.85) * 0.9);
      return (
        <M
          key={i}
          g={sphG(1, 14)}
          p={[dir[0] * ph * 3.2 + sway, dir[1] * ph * 2.8, dir[2] * ph * 3.2 + sway * 0.5]}
          s={[r, r * 0.88, r]}
          c={color}
          op={op}
          cast={false}
          recv={false}
        />
      );
    })}
  </group>
);

/** Subtle floating sunbeam dust motes for indoor rooms and golden-hour exteriors. */
export const DustMotes: React.FC<{ center: V3; spread?: V3; t: number; count?: number; color?: string }> = ({
  center,
  spread = [3, 2, 2],
  t,
  count = 16,
  color = "#fff3d6",
}) => {
  const mat = coreMat(color, 1.05, 0.55);
  return (
    <group position={center}>
      {Array.from({ length: count }, (_, i) => {
        const x0 = (h1(i * 3 + 1) - 0.5) * spread[0];
        const y0 = (h1(i * 3 + 2) - 0.5) * spread[1];
        const z0 = (h1(i * 3 + 3) - 0.5) * spread[2];
        const x = x0 + Math.sin(t * 0.55 + i) * 0.12;
        const y = y0 + Math.cos(t * 0.42 + i * 1.7) * 0.1;
        const s = 0.012 + h1(i + 19) * 0.014;
        return <mesh key={i} geometry={sphG(1, 8)} material={mat} position={[x, y, z0]} scale={s} userData={{ outline: false }} />;
      })}
    </group>
  );
};
