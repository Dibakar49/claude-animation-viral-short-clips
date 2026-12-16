import React from "react";
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {CompareRows, FocusReveal, RouteTrace, SAFE_ZONES_9x16, settle, useFonts} from "../insta-short-ai";

const train = (color:string) => <svg width="278" height="130" viewBox="0 0 278 130">
  <path d="M0 110H274M38 122H249" stroke={color} strokeWidth="4" opacity=".48"/>
  <path d="M36 96V26Q36 13 50 13H157Q193 13 222 45L254 80Q262 96 235 96Z" fill={color}/>
  <path d="M169 25L200 64H226Q198 27 169 25Z" fill="#292623"/>
  {[53,88,123].map(x=><rect key={x} x={x} y="35" rx="6" width="23" height="26" fill="#292623"/>)}
  <path d="M36 79H245" stroke="#292623" strokeWidth="6"/>
  <path d="M3 48H25M12 63H25" stroke={color} strokeWidth="5" strokeLinecap="round"/>
</svg>;
const brass="#c6a574", stone="#b8afa1";
const route = [[110,1080],[318,1080],[548,850],[548,680],[702,526],[920,526]] as const;
export const DemoEditorial: React.FC = () => {
  const t=useCurrentFrame()/useVideoConfig().fps;
  const ready=useFonts();
  const draw=settle((t-.22)/2.35);
  if(!ready) return null;
  return <AbsoluteFill style={{background:"radial-gradient(ellipse at 50% 45%, #39332e, #1c1a18 74%)",fontFamily:"Poppins",color:"#f4ede3"}}>
    <div style={{...SAFE_ZONES_9x16.topHud,fontSize:38,letterSpacing:7,fontWeight:700,color:brass}}>NIGHT SERVICE</div>
    <svg width="1080" height="1920" style={{position:"absolute"}}>
      <defs><pattern id="blocks" width="110" height="85" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <rect width="99" height="73" rx="9" fill="#c9b7a2" opacity=".065"/>
        <path d="M50 0V80" stroke="#211e1b" strokeWidth="6"/>
      </pattern></defs>
      <rect y="345" width="1080" height="1020" fill="url(#blocks)"/>
      <path d="M-40 520Q360 400 462 756T1130 1090" stroke="#82776a" strokeOpacity=".48" strokeWidth="74" fill="none"/>
      <polyline points={route.map(p=>p.join(",")).join(" ")} fill="none" stroke="#b6a697" strokeWidth="8" strokeDasharray="10 24"/>
      <RouteTrace points={route} progress={draw} color={brass} width={14}/>
      <g fontSize="48" fontWeight="700" fill="#f4ede3">
        <text x="88" y="1182">Harbour</text>
        <text x="984" textAnchor="end" y="465" opacity={settle((t-2.12)/.4)}>Central</text>
      </g>
    </svg>
    <div style={{...SAFE_ZONES_9x16.bottomHud,fontWeight:800,fontSize:92}}>Same route.<br/>Two trains.</div>
    <FocusReveal x={920/1080} y={526/1920} progress={(t-2.9)/.68}>
      <AbsoluteFill style={{background:"radial-gradient(circle at 80% 20%, #39332e, #1c1a18 61%)",padding:"180px 72px"}}>
        <div style={{fontSize:38,letterSpacing:7,fontWeight:700,color:brass}}>NIGHT SERVICE</div>
        <div style={{fontSize:80,fontWeight:800,margin:"32px 0 65px"}}>Journey time</div>
        <CompareRows rows={[
          {at:3.54,label:"Local",value:"42 min",art:train(stone),color:stone},
          {at:5.07,label:"Express",value:"28 min",art:train(brass),color:brass}
        ]}/>
        <div style={{...SAFE_ZONES_9x16.bottomHud,fontWeight:800,fontSize:80,color:brass,opacity:settle((t-6.4)/.42)}}>14 min saved</div>
      </AbsoluteFill>
    </FocusReveal>
  </AbsoluteFill>;
};
