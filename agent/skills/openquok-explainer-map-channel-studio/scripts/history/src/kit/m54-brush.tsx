// Copied for m54 from the stickbook kit (src/kit/brush.tsx); ours. Imports rewired to m54-* copies.
// Tapered brush ink: strokes are filled polygons whose width follows pen pressure, tapers at the ends and
// thickens on the side facing away from the light (illustrator's "weighted line").
import { createContext, useContext } from "react";
import { clamp01, noise1, polys, resample, rng, samplePath, signedArea, smoothstep, vdot, type V } from "./m54-geom";

export type BrushOpt = {
  /** Nominal width (px in local units). */
  w: number;
  /** Taper length as a fraction of the stroke [start, end]. */
  taper?: [number, number];
  /** Cap on taper length in px (long outlines taper like short ones). */
  taperPx?: number;
  /** Width fraction left at the very tips. */
  tip?: number;
  /** Pressure variation amplitude 0..1. */
  press?: number;
  /** Pressure wiggles per 100 px. */
  freq?: number;
  /** Sideways hand wobble in px. */
  wob?: number;
  seed?: number;
  step?: number;
  /** Extra per-sample width multiplier (k = 0..1 along the stroke, p = point, n = left normal). */
  wAt?: (k: number, p: V, n: V) => number;
};

/** One tapered stroke along a polyline → closed outline polygon (fill it). */
export function brushStroke(pts: V[], o: BrushOpt): V[] {
  const step = o.step ?? Math.max(1.6, Math.min(4, o.w * 0.5));
  const P = resample(pts, step);
  if (P.length < 2) return [];
  const seed = o.seed ?? 1;
  const nP = noise1(seed), nW = noise1(seed + 101);
  const s: number[] = [0];
  for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = s[s.length - 1] || 1;
  const [ta, tb] = o.taper ?? [0.2, 0.3];
  const tpx = o.taperPx ?? 60;
  const ti = Math.min(ta * L, tpx), to = Math.min(tb * L, tpx);
  const tip = o.tip ?? 0.12, press = o.press ?? 0.22, freq = (o.freq ?? 1.2) / 100, wob = o.wob ?? 0.6;
  const left: V[] = [], right: V[] = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const dl = Math.hypot(dx, dy) || 1;
    const n: V = [-dy / dl, dx / dl];
    const k = s[i] / L;
    const tIn = ti > 0 ? tip + (1 - tip) * smoothstep(0, 1, s[i] / ti) ** 0.7 : 1;
    const tOut = to > 0 ? tip + (1 - tip) * smoothstep(0, 1, (L - s[i]) / to) ** 0.7 : 1;
    const w = (o.w / 2) * Math.max(0.05, 1 + press * nP(s[i] * freq)) * tIn * tOut * (o.wAt ? o.wAt(k, P[i], n) : 1);
    const off = wob * nW(s[i] * freq * 0.6);
    const c: V = [P[i][0] + n[0] * off, P[i][1] + n[1] * off];
    left.push([c[0] + n[0] * w, c[1] + n[1] * w]);
    right.push([c[0] - n[0] * w, c[1] - n[1] * w]);
  }
  return [...left, ...right.reverse()];
}

export type LoopOpt = BrushOpt & {
  /** Unit vector pointing toward the light (screen space); the far side gets the heavy line. */
  light?: V;
  /** How much heavier the shadow side is (0 = uniform). */
  weight?: number;
  /** Number of pen strokes the loop is inked in (auto from perimeter). */
  parts?: number;
};

/** Ink a closed outline as 2-5 overlapping tapered pen strokes, heavier on the side away from the light. */
export function brushLoop(loop: V[], o: LoopOpt): V[][] {
  const P = resample(loop, 3, true);
  if (P.length < 4) return [];
  let per = 0;
  for (let i = 0; i < P.length; i++) per += Math.hypot(P[(i + 1) % P.length][0] - P[i][0], P[(i + 1) % P.length][1] - P[i][1]);
  const outSign = signedArea(P) > 0 ? -1 : 1;
  const light = o.light, weight = o.weight ?? 0.55;
  const wAt = light ? (_k: number, _p: V, n: V) => Math.max(0.35, 1 - weight * vdot([n[0] * outSign, n[1] * outSign], light)) : undefined;
  const r = rng(o.seed ?? 7);
  const parts = o.parts ?? Math.max(1, Math.min(5, Math.round(per / 380) + 1));
  const n = P.length;
  const start = Math.floor(r() * n);
  const ov = Math.max(2, Math.round(Math.min(16, per * 0.035) / 3));
  const out: V[][] = [];
  for (let j = 0; j < parts; j++) {
    const a = start + Math.round((j * n) / parts + (j ? (r() - 0.5) * (n / parts) * 0.3 : 0));
    const b = start + Math.round(((j + 1) * n) / parts);
    const seg: V[] = [];
    for (let i = a - (j ? ov : 0); i <= b + ov; i++) seg.push(P[((i % n) + n) % n]);
    out.push(brushStroke(seg, { taper: [0.08, 0.08], taperPx: o.w * 3.5, tip: 0.18, ...o, seed: (o.seed ?? 7) + j * 31, wAt: o.wAt ?? wAt }));
  }
  return out;
}

// ---------------------------------------------------------------- SVG path retrofit
export type BrushCfg = { on: boolean; light?: V; weight?: number; press?: number };
/** Enables brush ink for every `InkLine` (and thus v1 `Paint`/`Strokes`) below it. */
export const BrushCtx = createContext<BrushCfg>({ on: false });

const cache = new Map<string, string>();
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 3) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Brush polygons (as one path string) for an arbitrary SVG path. `hatch` = every subpath is an independent tapered flick. */
export function brushify(d: string, sw: number, cfg: BrushCfg, hatch = false): string {
  const key = `${sw}|${hatch ? 1 : 0}|${cfg.light?.[0].toFixed(2)},${cfg.light?.[1].toFixed(2)}|${cfg.weight ?? ""}|${d}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  if (cache.size > 6000) cache.clear();
  const seed = hash(d) % 100000;
  const sub = samplePath(d, 2.5);
  const out: V[][] = [];
  sub.forEach(({ pts, closed }, i) => {
    const o = { w: sw * (hatch ? 1.25 : 1.15), seed: seed + i * 17, press: cfg.press ?? 0.25 };
    if (closed && !hatch) out.push(...brushLoop(pts, { ...o, light: cfg.light, weight: cfg.weight }));
    else out.push(brushStroke(pts, { ...o, taper: hatch ? [0.35, 0.45] : [0.15, 0.25], taperPx: hatch ? 200 : sw * 6, tip: hatch ? 0.05 : 0.15 }));
  });
  const res = polys(out);
  cache.set(key, res);
  return res;
}

/** Drop-in for `<path d stroke={ink} strokeWidth={sw} fill="none"/>`: brush ink when BrushCtx is on, plain stroke otherwise. */
export function InkLine({ d, sw, ink, op, hatch = false, cap = "round" }: { d: string; sw: number; ink: string; op?: number; hatch?: boolean; cap?: "round" | "butt" }) {
  const cfg = useContext(BrushCtx);
  if (!cfg.on || sw <= 0) return <path d={d} fill="none" stroke={ink} strokeWidth={sw} strokeLinecap={cap} strokeLinejoin="round" opacity={op} />;
  return <path d={brushify(d, sw, cfg, hatch)} fill={ink} opacity={op} />;
}

/** Filled brush polygons. */
export function Ink({ p, ink, op }: { p: V[][]; ink: string; op?: number }) {
  return <path d={polys(p)} fill={ink} opacity={op} />;
}

/** Width profile helper for limbs/props: thick in the middle, pinched at both ends. */
export const belly = (k: number, pinch = 0.55) => 1 - pinch * (1 - Math.sin(Math.PI * clamp01(k)));
