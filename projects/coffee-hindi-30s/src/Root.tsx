import React from "react";
import { Composition } from "remotion";
import { Demo, DEMO_MOODS } from "./demo/Demo";
import { DemoCast } from "./demo/DemoCast";
import { DemoMove, MOVE_FRAMES } from "./demo/DemoMove";
import { DemoHybrid, HYBRID_FRAMES } from "./demo/DemoHybrid";
import { DemoMapSplit, MAP_SPLIT_FRAMES } from "./demo/DemoMapSplit";
import { DemoAnatomySplit, ANATOMY_SPLIT_FRAMES } from "./demo/DemoAnatomySplit";
import { DemoTripleHybrid, TRIPLE_HYBRID_FRAMES } from "./demo/DemoTripleHybrid";
import { DemoDocSplit, DOC_SPLIT_FRAMES } from "./demo/DemoDocSplit";
import { DemoViral } from "./demo/DemoViral";
import { CoffeeExplainer, COFFEE_FRAMES } from "./CoffeeExplainer";
import { SUB } from "./insta-short-ai/core/frame";

// DemoHero: a low hero framing with foreground props. Demo: one still. Demo-<mood>: the same frame in each act light. DemoWide: the whole set.
// DemoCast: the three example characters in a row (a landscape family sheet).
// DemoMove: a 3 s beat-rig move (sharp). DemoMoveSub: the same at SUB × fps for motion blur (average with ffmpeg tmix).
export const Root: React.FC = () => (
  <>
    <Composition id="Demo" component={Demo} durationInFrames={30} fps={30} width={1080} height={1920} defaultProps={{ mood: "day", wide: false }} />
    <Composition id="DemoHero" component={Demo} durationInFrames={30} fps={30} width={1080} height={1920} defaultProps={{ mood: "dusk", wide: false, hero: true }} />
    <Composition id="DemoWide" component={Demo} durationInFrames={30} fps={30} width={1080} height={1920} defaultProps={{ mood: "day", wide: true }} />
    {DEMO_MOODS.map((m) => (
      <Composition key={m} id={`Demo-${m}`} component={Demo} durationInFrames={30} fps={30} width={1080} height={1920} defaultProps={{ mood: m, wide: false }} />
    ))}
    <Composition id="DemoCast" component={DemoCast} durationInFrames={30} fps={30} width={1920} height={1080} defaultProps={{ mood: "day" }} />
    <Composition id="DemoMove" component={DemoMove} durationInFrames={MOVE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ sub: false }} />
    <Composition id="DemoMoveSub" component={DemoMove} durationInFrames={MOVE_FRAMES * SUB} fps={30 * SUB} width={1080} height={1920} defaultProps={{ sub: true }} />
    <Composition id="DemoViral" component={DemoViral} durationInFrames={90} fps={30} width={1080} height={1920} defaultProps={{ pov: false }} />
    <Composition id="DemoViralPOV" component={DemoViral} durationInFrames={90} fps={30} width={1080} height={1920} defaultProps={{ pov: true }} />
    <Composition id="DemoHybrid" component={DemoHybrid} durationInFrames={HYBRID_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DemoMapSplit" component={DemoMapSplit} durationInFrames={MAP_SPLIT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DemoAnatomySplit" component={DemoAnatomySplit} durationInFrames={ANATOMY_SPLIT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DemoTripleHybrid" component={DemoTripleHybrid} durationInFrames={TRIPLE_HYBRID_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DemoDocSplit" component={DemoDocSplit} durationInFrames={DOC_SPLIT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CoffeeExplainer" component={CoffeeExplainer} durationInFrames={COFFEE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
