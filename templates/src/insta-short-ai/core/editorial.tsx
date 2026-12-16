import React from "react";
import {AbsoluteFill, Easing, useCurrentFrame, useVideoConfig} from "remotion";
import {linearTiming} from "@remotion/transitions";

/** Zero velocity and acceleration at both ends. All times in seconds. */
export const settle = (x: number) => {
  const p = Math.max(0, Math.min(1, x));
  return p * p * p * (10 + p * (6 * p - 15));
};
export const editTiming = (frames: number) =>
  linearTiming({durationInFrames: frames, easing: Easing.bezier(.65, 0, .35, 1)});

/** Irises reveal the next view around the outgoing subject. Keep dialogue outside. */
export const FocusReveal: React.FC<{x: number; y: number; progress: number; children: React.ReactNode}> =
({x, y, progress, children}) => (
  <AbsoluteFill style={{clipPath: `circle(${145 * settle(progress)}% at ${x * 100}% ${y * 100}%)`}}>
    {children}
  </AbsoluteFill>
);

/** A camera in normalized image space. Zoom and pan together without uncovering the frame. */
export const focusTransform = (x: number, y: number, zoom: number) => {
  const z = Math.max(1, zoom);
  const axis = (a: number) => 100 * Math.max((1-z)/2, Math.min((z-1)/2, (.5-a)*z));
  return `translate(${axis(x)}%,${axis(y)}%) scale(${z})`;
};

type Row = {at: number; label: string; value: string; color: string; art: React.ReactNode; valueAt?: number};
/** Put this in a dedicated plate. The first result stays readable while the second lands. */
export const CompareRows: React.FC<{rows: readonly [Row, Row]; time?: number}> = ({rows, time}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = time ?? frame / fps;
  return <div style={{display:"grid", gap:28, fontFamily:"Poppins", color:"white"}}>
    {rows.map(({at, label, value, color, art, valueAt}, i) => {
      const enter = settle((t-at)/.48);
      const amount = settle((t-(valueAt ?? at+.54))/.35);
      return <div key={i} style={{opacity:enter, transform:`translateY(${(1-enter)*52}px)`,
        padding:"42px 48px", borderRadius:38, border:"2px solid #ffffff25", overflow:"hidden",
        background:`radial-gradient(ellipse at 16% 90%, ${color}38, transparent 68%), #2b2723`}}>
        <div style={{height:158, display:"flex", alignItems:"center", justifyContent:"space-between"}}>
          <div style={{transform:`translateX(${(enter-1)*85}px)`}}>{art}</div>
          <div style={{fontSize:42,fontWeight:700,color}}>{label}</div>
        </div>
        <div style={{height:3, background:color, transformOrigin:"left", transform:`scaleX(${enter})`, opacity:.6}}/>
        <div style={{opacity:amount, fontWeight:800, fontSize:88, lineHeight:1.28, paddingTop:24,
          fontVariantNumeric:"tabular-nums",transform:`translateY(${(1-amount)*22}px)`}}>{value}</div>
      </div>;
    })}
  </div>;
};

type Point = readonly [number, number];
/** Projected coordinates in the same viewBox as the underlying plate. Draw by arc length. */
export const RouteTrace: React.FC<{points: readonly Point[]; progress:number; color?:string; width?:number}> =
({points, progress, color="#c6a574", width=10}) => {
  if (points.length < 2 || progress <= 0) return null;
  const lengths = points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let left = lengths.reduce((a,b)=>a+b,0)*Math.min(1,progress);
  const path = [points[0]];
  for (const [i,len] of lengths.entries()) {
    if (!len) continue;
    const [x,y] = points[i], [u,v] = points[i+1];
    const k = Math.min(1,left/len);
    path.push([x+(u-x)*k,y+(v-y)*k]);
    left -= len;
    if (left <= 0) break;
  }
  const [cx,cy] = path[path.length-1];
  const poly = path.map(p=>p.join(",")).join(" ");
  return <g strokeLinejoin="round" strokeLinecap="round" fill="none">
    <polyline points={poly} stroke="#201d19" strokeOpacity={.76} strokeWidth={width*1.9}/>
    <polyline points={poly} stroke={color} strokeWidth={width}/>
    <circle cx={cx} cy={cy} r={width*2.5} fill={color} opacity={.14}/>
    <circle cx={cx} cy={cy} r={width*1.7} fill="#2b2723" stroke={color} strokeWidth={width*.55}/>
  </g>;
};

/** Eye leads head. Gesture and settle are independent of render order. */
export function reactionAt(t: number, cue: number, direction: -1 | 1) {
  const age = t - cue;
  const glance = settle((age+.14)/.16) - settle((age-.53)/.32);
  const turn = settle(age/.3) - settle((age-.65)/.45);
  const nod = settle((age-.08)/.22) - settle((age-.3)/.32);
  return {look: direction * .66 * glance, headYaw: direction * 10 * turn, headNod: 5 * nod};
}
