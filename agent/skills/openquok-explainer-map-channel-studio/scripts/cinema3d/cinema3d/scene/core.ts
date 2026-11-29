// Time helpers and fonts of the cinema3d scene. Every animated value is a function of the clip time t (seconds).
import { loadFont as loadSerif } from "@remotion/google-fonts/Taviraj";
import { loadFont as loadSans } from "@remotion/google-fonts/Sarabun";
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";

export const FPS = 30;
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const cubic = Easing.inOut(Easing.cubic);
export const backOut = Easing.out(Easing.back(1.7));
/** Eased 0..1 between seconds a and b (cubic in-out). */
export const ease = (t: number, a: number, b: number) => cubic(clamp01((t - a) / (b - a)));
/** On between seconds a and b with fade ramps r. */
export const win = (t: number, a: number, b: number, r = 0.35) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

/** Clip time and frame size; every layer starts with this. */
export function useClip() {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  return { t: frame / fps, frame, width, height, portrait: height > width, aspect: width / height };
}

// Thai faces (OFL, Google Fonts): Taviraj for titles and place names, Sarabun for tags, captions and credits.
export const SERIF = loadSerif("normal", { weights: ["400", "600"], subsets: ["thai", "latin"] }).fontFamily;
loadSerif("italic", { weights: ["400"], subsets: ["thai", "latin"] });
export const SANS = loadSans("normal", { weights: ["400", "600", "700"], subsets: ["thai", "latin"] }).fontFamily;
