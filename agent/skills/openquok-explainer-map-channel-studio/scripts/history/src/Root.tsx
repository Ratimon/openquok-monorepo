// Registers every src/styles/mNN.tsx twice: mNN (1920x1080) and mNN-v (1080x1920, the vertical cut), at the length in
// the style's meta.seconds (15 s when absent). Input prop `clean: true` hides the clip's own text layers (hook,
// captions, credits) for cover art frames; m50 also reads `card` (e.g. --props='{"card":"props"}' = its prop sheet).
import { Composition } from "remotion";
import "./kit/fonts";
import { CleanFrame } from "./kit/clean";
import { FPS, FRAMES } from "./kit/core";
import type { StyleModule } from "./styles/types";

declare const require: { context(dir: string, deep: boolean, re: RegExp): { keys(): string[]; (k: string): StyleModule } };
const ctx = require.context("./styles", false, /^\.\/m\d\d\.tsx$/);
type Props = { clean?: boolean };
const styles = ctx
  .keys()
  .map((k) => ctx(k))
  .sort((a, b) => a.meta.id.localeCompare(b.meta.id))
  .map((s) => {
    const Scene = s.Scene;
    const Clip = ({ clean }: Props) => (
      <CleanFrame.Provider value={!!clean}>
        <Scene />
      </CleanFrame.Provider>
    );
    return { ...s, Clip };
  });

const frames = (s: StyleModule) => (s.meta.seconds ? Math.round(s.meta.seconds * FPS) : FRAMES);
const DEF: Props = { clean: false };

export const Root = () => (
  <>
    {styles.map((s) => (
      <Composition key={s.meta.id} id={s.meta.id} component={s.Clip} defaultProps={DEF} width={1920} height={1080} fps={FPS} durationInFrames={frames(s)} />
    ))}
    {styles.map((s) => (
      <Composition key={s.meta.id + "-v"} id={s.meta.id + "-v"} component={s.Clip} defaultProps={DEF} width={1080} height={1920} fps={FPS} durationInFrames={frames(s)} />
    ))}
  </>
);
