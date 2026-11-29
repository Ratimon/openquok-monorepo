// Remotion entry for tools/m57-long.ts (bundled on its own, so the shared Root stays untouched):
//   m57-full / m57-full-v    the m57 scene at real time, captions off (stills, hold audit)
//   m57-cheap / m57-cheap-v  the compressed timeline: every motion frame + one frame per still hold
// The compressed comps wrap the same Scene in core's TimeWarp, so the scene code knows nothing about it.
import { Composition, registerRoot } from "remotion";
import "./fonts";
import { FPS, TimeWarp } from "./core";
import { planCheap } from "./m57-cheap";
import { MOTION_VISUAL, SECONDS } from "./m57-demo";
import { BurnCaptions } from "./m57-ink";
import { Scene } from "../styles/m57";

const plan = planCheap(MOTION_VISUAL, SECONDS, FPS);
// captions go out as an .srt next to the video, so neither comp burns them in
const Full = () => (
  <BurnCaptions.Provider value={false}>
    <Scene />
  </BurnCaptions.Provider>
);
const Cheap = () => (
  <TimeWarp.Provider value={plan.anchors}>
    <Full />
  </TimeWarp.Provider>
);

const Root = () => (
  <>
    <Composition id="m57-full" component={Full} width={1920} height={1080} fps={FPS} durationInFrames={plan.sceneFrames} />
    <Composition id="m57-full-v" component={Full} width={1080} height={1920} fps={FPS} durationInFrames={plan.sceneFrames} />
    <Composition id="m57-cheap" component={Cheap} width={1920} height={1080} fps={FPS} durationInFrames={plan.frames.length} />
    <Composition id="m57-cheap-v" component={Cheap} width={1080} height={1920} fps={FPS} durationInFrames={plan.frames.length} />
  </>
);

registerRoot(Root);
