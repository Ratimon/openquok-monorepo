// m58 cutaway set kit: the shared contract and finish for the three painted sets (m58-set-street / -office / -field).
// A set = { Back, Front, stage }: Back paints everything behind the cast (sky, far / mid planes), Front the props that
// overlap the cast's lower legs plus the mood grade (haze, tint, vignette, grain). Both are full-frame SVGs drawn in
// screen px for any W x H (16:9 and 9:16). `push` 0..1 is the slow push-in the scene animates: layers scale about the
// stage centre by depth (far planes move least), which reads as 2.5D parallax.
import type { FC, ReactNode } from "react";
import { Grade } from "./m58-light";

export type Mood = "day" | "warm" | "night" | "fog" | "dust";
export type SetProps = { W: number; H: number; t: number; push?: number; variant?: string; mood?: Mood; flags?: string[][] };
/** Floor line (cast feet), cast scale (stick/chibi ≈ 720 units tall), four x slots for characters. */
export type Stage = { floorY: number; s: number; slots: number[] };
export type SetDef = { Back: FC<SetProps>; Front: FC<SetProps>; stage: (W: number, H: number) => Stage };

/** Standard stage: a figure ≈ 42 % of the frame height in 16:9, ≈ 30 % in 9:16; slots spread across the middle. */
export function stageFor(W: number, H: number, floor16 = 0.86, floor9 = 0.74): Stage {
  const portrait = H > W;
  const s = ((portrait ? 0.3 : 0.42) * H) / 720;
  const slots = portrait ? [0.18, 0.42, 0.62, 0.84].map((f) => f * W) : [0.2, 0.38, 0.6, 0.8].map((f) => f * W);
  return { floorY: (portrait ? floor9 : floor16) * H, s, slots };
}

/** Our palette: muted teal / ochre / brick with a warm ink, never a flat sepia. */
export const SP = {
  ink: "#2a1d16",
  teal: "#3f7f84",
  tealDk: "#24525a",
  tealLt: "#8fbfbd",
  ochre: "#d9a456",
  ochreLt: "#ecd09a",
  sand: "#e6c58d",
  sandDk: "#b98a52",
  brick: "#a8513a",
  brickDk: "#743324",
  cream: "#f4e6c8",
  wood: "#7a4e2e",
  woodDk: "#4f301c",
  stone: "#b9ad97",
  stoneDk: "#857a68",
  sea: "#4f8f9a",
  seaDk: "#2f6470",
} as const;

/** Mood presets: sky gradient (top, horizon), haze colour + strength, soft-light tint, vignette colour + strength. */
export const MOOD: Record<Mood, { sky: [string, string]; haze: string; hazeOp: number; tint: string; tintOp: number; vig: string; vigOp: number }> = {
  day: { sky: ["#8fc3cf", "#f2e3c2"], haze: "#f6ead0", hazeOp: 0.12, tint: "#ffd9a0", tintOp: 0.1, vig: "#1c1410", vigOp: 0.5 },
  warm: { sky: ["#d99a62", "#f3d29b"], haze: "#f0c890", hazeOp: 0.16, tint: "#e8913f", tintOp: 0.2, vig: "#1e110a", vigOp: 0.62 },
  night: { sky: ["#0f1d33", "#36506e"], haze: "#5d7ea3", hazeOp: 0.14, tint: "#3a5f9a", tintOp: 0.3, vig: "#03060d", vigOp: 0.78 },
  fog: { sky: ["#9aa79b", "#c9cdbd"], haze: "#c4cbbd", hazeOp: 0.42, tint: "#9fb3a0", tintOp: 0.18, vig: "#12160f", vigOp: 0.62 },
  dust: { sky: ["#d8b27a", "#f1dcae"], haze: "#e8c68d", hazeOp: 0.3, tint: "#e0a55a", tintOp: 0.18, vig: "#24160a", vigOp: 0.6 },
};

/** Depth layer: scales about the stage centre with the push (depth 0 = sky, 1 = foreground) and applies a paint filter. */
export function Layer({ W, H, push = 0, depth, filter, children }: { W: number; H: number; push?: number; depth: number; filter?: string; children: ReactNode }) {
  const k = 1 + push * (0.02 + depth * 0.1);
  const cx = W / 2, cy = H * 0.62;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${k.toFixed(4)}) translate(${-cx} ${-cy})`} filter={filter ? `url(#${filter})` : undefined}>
      {children}
    </g>
  );
}

/** Layer paint filter (the stickbook PaintFilter recipe, m58-paint.tsx): hand wobble, optional soft focus, wash
 *  mottling. Its region follows each layer's own bounding box (+10 %), so it works at any frame size (the kit's copy
 *  is fixed to a 1080 x 1920 user space and clips a 16:9 frame). */
function SetPaint({ id, seed, wobble, mottle, blur = 0 }: { id: string; seed: number; wobble: number; mottle: number; blur?: number }) {
  return (
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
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

/** Paint filters for the three depths (mount once inside each set's <svg> <defs>). */
export function SetDefs({ id }: { id: string }) {
  return (
    <defs>
      <SetPaint id={`${id}-far`} seed={3} wobble={3} mottle={0.32} blur={1.6} />
      <SetPaint id={`${id}-mid`} seed={7} wobble={4} mottle={0.42} blur={0.4} />
      <SetPaint id={`${id}-near`} seed={11} wobble={5} mottle={0.5} />
    </defs>
  );
}

/** Sky gradient for a mood over the top `h` px. */
export function Sky({ W, h, mood, id }: { W: number; h: number; mood: Mood; id: string }) {
  const m = MOOD[mood];
  return (
    <>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={m.sky[0]} />
        <stop offset="1" stopColor={m.sky[1]} />
      </linearGradient>
      <rect x={-W * 0.1} y={-10} width={W * 1.2} height={h + 10} fill={`url(#${id}-sky)`} />
    </>
  );
}

/** Mood finish for the end of a set's Front: drifting haze bands, tint, grain, vignette. */
export function MoodGrade({ W, H, t, mood }: { W: number; H: number; t: number; mood: Mood }) {
  const m = MOOD[mood];
  const drift = (t * (mood === "fog" ? 22 : 8)) % W;
  return (
    <g pointerEvents="none">
      <linearGradient id={`m58-haze-${mood}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={m.haze} stopOpacity={0} />
        <stop offset="0.55" stopColor={m.haze} stopOpacity={m.hazeOp} />
        <stop offset="1" stopColor={m.haze} stopOpacity={m.hazeOp * 0.6} />
      </linearGradient>
      <rect width={W} height={H} fill={`url(#m58-haze-${mood})`} />
      {(mood === "fog" || mood === "dust") &&
        [0, 1, 2].map((i) => (
          <ellipse key={i} cx={((i * W) / 2.2 + drift * (1 + i * 0.3)) % (W * 1.4) - W * 0.2} cy={H * (0.55 + i * 0.12)} rx={W * 0.45} ry={H * 0.08} fill={m.haze} opacity={m.hazeOp * 0.9} filter="url(#m58-soft)" />
        ))}
      <filter id="m58-soft" x="-30%" y="-100%" width="160%" height="300%">
        <feGaussianBlur stdDeviation={40} />
      </filter>
      <Grade w={W} h={H} vignette={m.vigOp} vigColor={m.vig} tint={m.tint} tintOp={m.tintOp} grain={0.06} mottle={0.08} />
    </g>
  );
}
