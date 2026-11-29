// Copied for m58 from the stickbook kit (src/kit/paint.tsx); ours. Imports rewired to m58-* copies.
// 2D painting primitives shared by the flat props, gags and mode B plates: frame size, ink colour, unique SVG ids,
// the "paint" layer filter (hand wobble + wash mottling), paper overlay, and gradient-filled ink-outlined shapes.
// Everything here works in screen pixels of the 1080x1920 frame. 3D/perspective drawing lives in persp/volume/texture.
import { useId, type ReactNode } from "react";
import { f1, rng, type V } from "./m58-geom";
import { InkLine } from "./m58-brush";

export const W = 1080;
export const H = 1920;
export const INK = "#22170f";
/** Unique SVG id; the "_" terminator keeps suffixed ids (${id}g, ${id}c …) from colliding with base-32 React ids. */
export const useSid = () => `p${useId().replace(/[^a-zA-Z0-9]/g, "_")}`;

// ---------------------------------------------------------------- defs & overlays
const REGION = { filterUnits: "userSpaceOnUse" as const, x: -200, y: -200, width: W + 400, height: H + 400, colorInterpolationFilters: "sRGB" as const };

/** Layer filter: turbulence displacement (hand wobble) → optional soft focus → low-frequency noise multiply (wash mottling). */
export function PaintFilter({ id, seed, wobble, mottle, blur = 0 }: { id: string; seed: number; wobble: number; mottle: number; blur?: number }) {
  return (
    <filter id={id} {...REGION}>
      <feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves={2} seed={seed} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={wobble} xChannelSelector="R" yChannelSelector="G" result="d0" />
      <feGaussianBlur in="d0" stdDeviation={blur} result="d" />
      <feTurbulence type="fractalNoise" baseFrequency="0.0042 0.0085" numOctaves={4} seed={seed + 16} result="m" />
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={3} seed={seed + 4} result="m2" />
      <feComposite in="m" in2="m2" operator="arithmetic" k1={0} k2={0.75} k3={0.25} k4={0} result="mm" />
      <feColorMatrix in="mm" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="mg" />
      <feComponentTransfer in="mg" result="mt">
        <feFuncR type="linear" slope={mottle} intercept={1.06 - mottle * 0.5} />
        <feFuncG type="linear" slope={mottle * 1.04} intercept={1.05 - mottle * 0.52} />
        <feFuncB type="linear" slope={mottle * 1.1} intercept={1.03 - mottle * 0.55} />
      </feComponentTransfer>
      <feBlend in="d" in2="mt" mode="multiply" result="b" />
      <feComposite in="b" in2="d" operator="in" />
    </filter>
  );
}

/** Global filters. Mount once at the top of the <svg>.
 *  #paintFar = distant layers (softer focus), #paint = mid/foreground, #paintChar = characters (crisp, barely mottled). */
export function PaintDefs({ wobble = 5, wobbleChar = 2.6 }: { wobble?: number; wobbleChar?: number }) {
  return (
    <defs>
      <PaintFilter id="paintFar" seed={5} wobble={wobble * 0.8} mottle={0.5} blur={1.3} />
      <PaintFilter id="paint" seed={5} wobble={wobble} mottle={0.5} />
      <PaintFilter id="paintChar" seed={17} wobble={wobbleChar} mottle={0.12} />
      <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation={6} />
      </filter>
      <filter id="softer" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation={18} />
      </filter>
      <filter id="glow" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation={28} />
      </filter>
      <filter id="grain" filterUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={2} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.27  0 0 0 0 0.18  -2.2 0 0 0 1.25" />
      </filter>
      <filter id="blotch" filterUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
        <feTurbulence type="fractalNoise" baseFrequency="0.0025" numOctaves={3} seed={31} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.45  0 0 0 0 0.25  -2.6 0 0 0 1.45" />
      </filter>
      <radialGradient id="vignette" cx="50%" cy="45%" r="75%">
        <stop offset="0.55" stopColor="#5a3a1a" stopOpacity={0} />
        <stop offset="1" stopColor="#5a3a1a" stopOpacity={0.38} />
      </radialGradient>
    </defs>
  );
}

/** Paper grain, warm blotches, vignette and a sun bloom over the finished frame. */
export function PaperOverlay({ sun, bloom = 0.35 }: { sun?: V; bloom?: number }) {
  const id = useSid();
  return (
    <g pointerEvents="none">
      {sun ? (
        <>
          <radialGradient id={`${id}b`} cx={sun[0]} cy={sun[1]} r={1300} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff2c8" stopOpacity={1} />
            <stop offset="0.45" stopColor="#ffd98a" stopOpacity={0.35} />
            <stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
          </radialGradient>
          <rect width={W} height={H} fill={`url(#${id}b)`} opacity={bloom} style={{ mixBlendMode: "screen" }} />
        </>
      ) : null}
      <rect width={W} height={H} filter="url(#blotch)" opacity={0.16} style={{ mixBlendMode: "multiply" }} />
      <rect width={W} height={H} filter="url(#grain)" opacity={0.12} style={{ mixBlendMode: "multiply" }} />
      <rect width={W} height={H} fill="url(#vignette)" style={{ mixBlendMode: "multiply" }} />
    </g>
  );
}

// ---------------------------------------------------------------- painting primitives
type Stops = [number, string, number?][];
export type Fill = string | { stops: Stops; x1?: number; y1?: number; x2?: number; y2?: number; radial?: { cx: number; cy: number; r: number } };

function Grad({ id, f }: { id: string; f: Exclude<Fill, string> }) {
  const stops = f.stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />);
  if (f.radial) return <radialGradient id={id} cx={f.radial.cx} cy={f.radial.cy} r={f.radial.r}>{stops}</radialGradient>;
  return (
    <linearGradient id={id} x1={f.x1 ?? 0} y1={f.y1 ?? 0} x2={f.x2 ?? 0} y2={f.y2 ?? 1}>
      {stops}
    </linearGradient>
  );
}

/** One painted shape: gradient fill, optional soft darker inner rim (watercolour edge pooling), ink outline. */
export function Paint({ d, fill, sw = 4.5, ink = INK, rim, rimW = 22, rimO = 0.55, op, lineOp = 1 }: { d: string; fill: Fill; sw?: number; ink?: string; rim?: string; rimW?: number; rimO?: number; op?: number; lineOp?: number }) {
  const id = useSid();
  const paint = typeof fill === "string" ? fill : `url(#${id}g)`;
  return (
    <g opacity={op}>
      {typeof fill === "string" ? null : <Grad id={`${id}g`} f={fill} />}
      <path d={d} fill={paint} />
      {rim ? (
        <>
          <clipPath id={`${id}c`}>
            <path d={d} />
          </clipPath>
          <g clipPath={`url(#${id}c)`}>
            <path d={d} fill="none" stroke={rim} strokeWidth={rimW} filter="url(#soft)" opacity={rimO} />
          </g>
        </>
      ) : null}
      {sw > 0 ? <InkLine d={d} sw={sw} ink={ink} op={lineOp} /> : null}
    </g>
  );
}

/** Shape clipped to `clip`, e.g. a shadow wash painted inside an object. */
export function Inside({ clip, children }: { clip: string; children: ReactNode }) {
  const id = useSid();
  return (
    <g>
      <clipPath id={id}>
        <path d={clip} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </g>
  );
}

/** Loose ink strokes (hatching, texture). */
export function Strokes({ d, sw = 2.4, ink = INK, op = 0.6 }: { d: string; sw?: number; ink?: string; op?: number }) {
  return <InkLine d={d} sw={sw} ink={ink} op={op} hatch />;
}

/** Diagonal hatch lines filling a box, clipped to `clip`. */
export function Hatch({ clip, box, gap = 14, angle = 60, sw = 2, op = 0.35, ink = INK, seed = 1 }: { clip: string; box: [number, number, number, number]; gap?: number; angle?: number; sw?: number; op?: number; ink?: string; seed?: number }) {
  const r = rng(seed);
  const [x0, y0, x1, y1] = box;
  const a = (angle * Math.PI) / 180;
  const dx = Math.cos(a), dy = -Math.sin(a);
  const span = Math.hypot(x1 - x0, y1 - y0);
  let d = "";
  for (let s = -span; s < span; s += gap) {
    const cx = (x0 + x1) / 2 + s * -dy, cy = (y0 + y1) / 2 + s * dx;
    const l = span * (0.3 + r() * 0.5);
    const o = (r() - 0.5) * span * 0.4;
    d += `M ${f1(cx + dx * (o - l))} ${f1(cy + dy * (o - l))} L ${f1(cx + dx * (o + l))} ${f1(cy + dy * (o + l))} `;
  }
  return (
    <Inside clip={clip}>
      <Strokes d={d} sw={sw} op={op} ink={ink} />
    </Inside>
  );
}
