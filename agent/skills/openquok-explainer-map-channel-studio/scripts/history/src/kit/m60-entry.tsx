// Remotion entry for tools/m60-long.ts (bundled on its own, so the shared Root stays untouched):
//   m60-long / m60-long-v   the long cut (LONG in src/kit/m60-script.ts) at real time; tools/m60-long.ts renders it
//                           in chunks of frames and joins them
//   m60-stages              every stage scene in a grid (book page and QA), 1920x1080 still
import { Composition, registerRoot } from "remotion";
import "./fonts";
import { FPS } from "./core";
import { timeline } from "./m60-episode";
import { LONG } from "./m60-script";
import { SCENES, STAGE_H, STAGE_W, StageView } from "./m60-stage";
import { EpisodeCtx, Scene } from "../styles/m60";
import { themeFromProps } from "./m60-hud";

const frames = Math.round(timeline(LONG).seconds * FPS);
const Long = () => (
  <EpisodeCtx.Provider value={LONG}>
    <Scene />
  </EpisodeCtx.Provider>
);

const LABEL: Record<string, string> = { camp: "Army camp · night", march: "March through the pass", council: "War council", raid: "Raid supply lines", wall: "Hold the city wall", retreat: "Army withdraws", victory: "Victory" };
function Stages() {
  const { c, font } = themeFromProps();
  const ids = Object.keys(SCENES);
  const cols = 3, cw = 1920 / cols, ch = (cw * STAGE_H) / STAGE_W;
  return (
    <div style={{ position: "absolute", inset: 0, background: c.space }}>
      {ids.map((id, i) => (
        <div key={id} style={{ position: "absolute", left: (i % cols) * cw + 6, top: Math.floor(i / cols) * (ch + 4) + 6, width: STAGE_W, height: STAGE_H, transform: `scale(${(cw - 12) / STAGE_W})`, transformOrigin: "0 0", overflow: "hidden" }}>
          <StageView id={id} t={2.2} />
          <div style={{ position: "absolute", left: 24, top: 18, fontFamily: font.cap, fontWeight: 700, fontSize: 44, color: c.text, textShadow: "0 3px 10px rgba(0,0,0,0.8)" }}>{LABEL[id] ?? id}</div>
        </div>
      ))}
    </div>
  );
}

const Root = () => (
  <>
    <Composition id="m60-long" component={Long} width={1920} height={1080} fps={FPS} durationInFrames={frames} />
    <Composition id="m60-long-v" component={Long} width={1080} height={1920} fps={FPS} durationInFrames={frames} />
    <Composition id="m60-stages" component={Stages} width={1920} height={1080} fps={FPS} durationInFrames={1} />
  </>
);

registerRoot(Root);
