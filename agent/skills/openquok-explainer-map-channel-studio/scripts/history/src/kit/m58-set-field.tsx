// m58 field set: three open-air cutaways drawn in code for the big-head cast.
//   "dig"    – the Suez canal cutting c. 1860: terraced sand banks converging on a vanishing point, a strip of water,
//              plank ramps, baskets, barrows, spoil heaps, far tents and a dredger (mood "dust").
//   "survey" – the desert flat of 1799: soft dunes, a survey tripod with a brass level and a ranging pole, heat shimmer,
//              the sea glinting on the horizon (mood "dust" or "day").
//   "trench" – a WWI-style trench: revetted earth wall, sandbag parapet, wire posts on a low sky, duckboards, puddles
//              (moods "fog" and "night").
// Geometry is laid out from W and H, so 16:9 and 9:16 both compose; contract in src/kit/m58-set-kit.tsx.
import type { ReactNode } from "react";
import { Layer, MOOD, MoodGrade, SetDefs, Sky, SP, stageFor, type Mood, type SetDef, type SetProps } from "./m58-set-kit";

type V = [number, number];
type Ctx = { W: number; H: number; t: number; push: number; pt: boolean; mood: Mood; id: string; floorY: number; air: string; c: (col: string, far?: number) => string };

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function mix(a: string, b: string, k: number) {
  const A = hex(a), B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, k))).toString(16).padStart(2, "0")).join("");
}
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const lerp = (a: V, b: V, u: number): V => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const pts = (p: V[]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ");

const DEFAULT_MOOD: Record<string, Mood> = { dig: "dust", survey: "dust", trench: "fog" };

/** Mood toner: night/fog/dust shift every colour; `far` 0..1 fades it into the horizon air (atmospheric perspective). */
function toner(mood: Mood, air: string) {
  const k = { day: 0.6, warm: 0.55, dust: 0.66, fog: 0.92, night: 0.6 }[mood];
  return (col: string, far = 0) => {
    const x = mood === "night" ? mix(col, "#18233a", 0.6) : mood === "fog" ? mix(col, "#8e9a8c", 0.2) : mood === "dust" ? mix(col, SP.ochre, 0.12) : col;
    return far > 0 ? mix(x, air, far * k) : x;
  };
}

function ctxOf(p: SetProps, side: string): Ctx & { variant: string } {
  const variant = p.variant ?? "dig";
  const mood = p.mood ?? DEFAULT_MOOD[variant] ?? "dust";
  const { floorY } = stageFor(p.W, p.H);
  const air = mood === "night" ? "#3b5274" : MOOD[mood].sky[1];
  return { W: p.W, H: p.H, t: p.t, push: p.push ?? 0, pt: p.H > p.W, mood, variant, floorY, air, id: `fld-${side}-${variant}-${mood}`, c: toner(mood, air) };
}

/** Vertical gradient def. */
function VG({ id, stops }: { id: string; stops: [number, string, number?][] }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, col, op], i) => <stop key={i} offset={o} stopColor={col} stopOpacity={op ?? 1} />)}
    </linearGradient>
  );
}

/** Sun / moon + stars for the sky layer. */
function Lights({ C, x, y }: { C: Ctx; x: number; y: number }) {
  const { W, H, mood, id } = C;
  const r = Math.min(W, H) * 0.045;
  if (mood === "night")
    return (
      <g>
        {Array.from({ length: 60 }, (_, i) => (
          <circle key={i} cx={rnd(i) * W} cy={rnd(i + 99) * H * 0.4} r={0.8 + rnd(i + 7) * 1.6} fill="#e8eefc" opacity={0.3 + rnd(i + 3) * 0.5} />
        ))}
        <radialGradient id={`${id}-glow`}><stop offset="0" stopColor="#dfe8ff" stopOpacity={0.35} /><stop offset="1" stopColor="#dfe8ff" stopOpacity={0} /></radialGradient>
        <circle cx={x} cy={y} r={r * 5} fill={`url(#${id}-glow)`} />
        <circle cx={x} cy={y} r={r * 0.8} fill="#eef1f6" />
      </g>
    );
  const glow = mood === "fog" ? 0.5 : 0.75;
  return (
    <g>
      <radialGradient id={`${id}-glow`}><stop offset="0" stopColor="#fff6dc" stopOpacity={glow} /><stop offset="1" stopColor="#fff6dc" stopOpacity={0} /></radialGradient>
      <circle cx={x} cy={y} r={r * 7} fill={`url(#${id}-glow)`} />
      <circle cx={x} cy={y} r={r} fill="#fffaf0" opacity={mood === "fog" ? 0.55 : 0.95} />
    </g>
  );
}

// ---------------------------------------------------------------- props (standing on x, y; k = perspective scale)
type PropP = { C: Ctx; x: number; y: number; k: number; far?: number };

function Basket({ C, x, y, k, far = 0 }: PropP) {
  const { H, c } = C;
  const w = H * 0.05 * k, h = H * 0.038 * k, sw = Math.max(0.8, w * 0.05);
  return (
    <g>
      <ellipse cx={x + w * 0.2} cy={y} rx={w * 0.8} ry={h * 0.2} fill={c(SP.ink, far)} opacity={0.22} />
      <path d={`M${x - w / 2} ${y - h} L${x - w * 0.38} ${y} L${x + w * 0.38} ${y} L${x + w / 2} ${y - h}Z`} fill={c(SP.ochre, far)} />
      <path d={`M${x + w * 0.05} ${y - h} L${x + w * 0.12} ${y} L${x + w * 0.38} ${y} L${x + w / 2} ${y - h}Z`} fill={c(SP.sandDk, far)} opacity={0.7} />
      {[0.3, 0.55, 0.8].map((f) => <line key={f} x1={x - w * (0.5 - 0.12 * f)} x2={x + w * (0.5 - 0.12 * f)} y1={y - h + h * f} y2={y - h + h * f} stroke={c(SP.wood, far)} strokeWidth={sw} opacity={0.6} />)}
      <ellipse cx={x} cy={y - h} rx={w / 2} ry={h * 0.2} fill={c(SP.woodDk, far)} stroke={c(SP.ochreLt, far)} strokeWidth={sw} />
    </g>
  );
}

function Barrow({ C, x, y, k, far = 0, dir = 1 }: PropP & { dir?: number }) {
  const { H, c } = C;
  const w = H * 0.1 * k, r = w * 0.15, d = dir, sw = Math.max(1, w * 0.035);
  return (
    <g>
      <ellipse cx={x} cy={y} rx={w * 0.6} ry={w * 0.05} fill={c(SP.ink, far)} opacity={0.22} />
      <path d={`M${x - d * w * 0.15} ${y - w * 0.18} L${x - d * w * 0.2} ${y} M${x - d * w * 0.3} ${y - w * 0.3} L${x - d * w * 0.65} ${y - w * 0.2}`} stroke={c(SP.woodDk, far)} strokeWidth={sw} strokeLinecap="round" />
      <ellipse cx={x + d * w * 0.05} cy={y - w * 0.37} rx={w * 0.32} ry={w * 0.09} fill={c(SP.sand, far)} />
      <polygon points={pts([[x - d * w * 0.32, y - w * 0.38], [x + d * w * 0.45, y - w * 0.36], [x + d * w * 0.3, y - w * 0.17], [x - d * w * 0.15, y - w * 0.17]])} fill={c(SP.wood, far)} />
      <line x1={x - d * w * 0.3} x2={x + d * w * 0.44} y1={y - w * 0.36} y2={y - w * 0.35} stroke={c(SP.ochreLt, far)} strokeWidth={sw * 0.7} opacity={0.6} />
      <circle cx={x + d * w * 0.38} cy={y - r} r={r} fill="none" stroke={c(SP.woodDk, far)} strokeWidth={sw * 1.3} />
    </g>
  );
}

function Tent({ C, x, y, k, far = 0 }: PropP) {
  const { H, c } = C;
  const w = H * 0.13 * k, h = w * 0.62;
  return (
    <g>
      <polygon points={pts([[x - w / 2, y], [x, y - h], [x + w / 2, y]])} fill={c(SP.cream, far)} />
      <polygon points={pts([[x, y - h], [x + w / 2, y], [x + w * 0.1, y]])} fill={c(SP.stone, far)} />
      <polygon points={pts([[x - w * 0.07, y], [x, y - h * 0.45], [x + w * 0.07, y]])} fill={c(SP.ink, far)} opacity={0.7} />
      <line x1={x} x2={x} y1={y - h} y2={y - h * 1.18} stroke={c(SP.woodDk, far)} strokeWidth={Math.max(1, w * 0.02)} />
    </g>
  );
}

/** Abstract far workers: little ink capsules (no faces, no detail). */
function Specks({ C, at }: { C: Ctx; at: [V, number][] }) {
  const { H, c } = C;
  return <g>{at.map(([[x, y], k], i) => <rect key={i} x={x - H * 0.006 * k} y={y - H * 0.05 * k} width={H * 0.012 * k} height={H * 0.05 * k} rx={H * 0.006 * k} fill={c(i % 3 ? SP.ink : SP.brickDk, 0.35 + (1 - k) * 0.5)} />)}</g>;
}

// ---------------------------------------------------------------- dig: the canal cutting
function DigBack({ C }: { C: Ctx }) {
  const { W, H, c, id, pt, t, push } = C;
  const vp: V = [W * 0.5, H * (pt ? 0.48 : 0.47)];
  const lTop: V = [-W * 0.05, H * (pt ? 0.2 : 0.15)], rTop: V = [W * 1.05, H * (pt ? 0.23 : 0.19)];
  const lToe: V = [-W * 0.25, H], rToe: V = [W * 1.25, H];
  /** Point on a bank: f 0 = top lip .. 1 = toe, u 0 = near .. 1 = vanishing point. */
  const bank = (top: V, toe: V, f: number, u: number) => lerp(lerp(top, toe, f), vp, u);
  const lip = (top: V, toe: V, seed: number) =>
    Array.from({ length: 41 }, (_, i): V => {
      const u = (i / 40) ** 0.8, p = bank(top, toe, 0, u), b = Math.max(0, Math.sin(i * 1.3 + seed) + Math.sin(i * 0.47 + seed * 2) * 0.6);
      return [p[0], p[1] - b * H * 0.03 * (1 - u)];
    });
  const u0 = (H - C.floorY) / (H - vp[1]) + 0.05;
  const water = (hw: number) => [lerp([W * 0.5 - hw, H], vp, u0), vp, lerp([W * 0.5 + hw, H], vp, u0)];
  const banks: [V, V, string, number][] = [[lTop, lToe, SP.sand, 1], [rTop, rToe, SP.sandDk, -1]];
  return (
    <>
      <Layer W={W} H={H} push={push} depth={0.12} filter={`${id}-far`}>
        <path d={`M${-W * 0.1} ${vp[1] + 4} ${Array.from({ length: 13 }, (_, i) => `L${(i / 12) * W * 1.2 - W * 0.1} ${vp[1] - H * (0.012 + 0.01 * Math.sin(i * 1.7))}`).join(" ")} L${W * 1.1} ${vp[1] + H * 0.05} L${-W * 0.1} ${vp[1] + H * 0.05}Z`} fill={c(SP.sand, 0.85)} />
        <Tent C={C} x={vp[0] - W * 0.03} y={vp[1] - H * 0.008} k={0.14} far={0.8} />
        <Tent C={C} x={vp[0] + W * 0.045} y={vp[1] - H * 0.006} k={0.11} far={0.85} />
      </Layer>
      <Layer W={W} H={H} push={push} depth={0.45} filter={`${id}-mid`}>
        <VG id={`${id}-floor`} stops={[[0, c(SP.sand, 0.8)], [0.45, c(SP.sand, 0.2)], [1, c(SP.sandDk, 0)]]} />
        <polygon points={pts([lToe, vp, rToe])} fill={`url(#${id}-floor)`} />
        {[-0.3, -0.18, 0.2, 0.34].map((o) => <polygon key={o} points={pts([[W * (0.5 + o), H], vp, [W * (0.5 + o) + W * 0.012, H]])} fill={c(SP.sandDk, 0.3)} opacity={0.35} />)}
        <polygon points={pts(water(W * 0.13))} fill={c(SP.sandDk, 0.2)} opacity={0.7} />
        <VG id={`${id}-water`} stops={[[0, c(SP.tealLt, 0.6)], [1, c(SP.seaDk, 0.2)]]} />
        <polygon points={pts(water(W * 0.085))} fill={`url(#${id}-water)`} />
        {[0.15, 0.3, 0.5, 0.7].map((f, i) => {
          const a = lerp(water(W * 0.06)[0], vp, f), b = lerp(water(W * 0.06)[2], vp, f + 0.01);
          return <line key={i} x1={a[0] + (b[0] - a[0]) * 0.2 + Math.sin(t + i) * 6} x2={b[0] - (b[0] - a[0]) * 0.3} y1={a[1]} y2={b[1]} stroke={c(SP.cream, 0.3)} strokeWidth={Math.max(1, 3 * (1 - f))} opacity={0.5} />;
        })}
        {banks.map(([top, toe, , s], bi) => (
          <g key={bi}>
            <VG id={`${id}-bank${bi}`} stops={s > 0 ? [[0, c(SP.ochre)], [0.5, c(mix(SP.ochre, SP.brick, 0.22))], [1, c(SP.sandDk)]] : [[0, c(mix(SP.sandDk, SP.brickDk, 0.35))], [0.6, c(mix(SP.wood, SP.tealDk, 0.3))], [1, c(mix(SP.woodDk, SP.tealDk, 0.3))]]} />
            <linearGradient id={`${id}-air${bi}`} gradientUnits="userSpaceOnUse" x1={top[0]} y1={0} x2={vp[0]} y2={0}>
              <stop offset="0" stopColor={C.air} stopOpacity={0} />
              <stop offset="0.6" stopColor={C.air} stopOpacity={0.3} />
              <stop offset="1" stopColor={C.air} stopOpacity={0.85} />
            </linearGradient>
            <polygon points={pts([...lip(top, toe, bi * 3), toe])} fill={`url(#${id}-bank${bi})`} />
            <polyline points={pts(lip(top, toe, bi * 3))} fill="none" stroke={c(s > 0 ? SP.ochreLt : SP.ochre)} strokeWidth={H * 0.004} opacity={0.6} />
            <polygon points={pts([bank(top, toe, 0.93, 0), vp, toe])} fill={c(SP.woodDk)} opacity={0.35} />
            {[0.34, 0.64].map((f) => (
              <g key={f}>
                <polygon points={pts([bank(top, toe, f, 0), vp, bank(top, toe, f + 0.035, 0)])} fill={c(s > 0 ? SP.cream : SP.ochre)} opacity={0.8} />
                <polygon points={pts([bank(top, toe, f + 0.035, 0), vp, bank(top, toe, f + 0.08, 0)])} fill={c(SP.woodDk)} opacity={0.3} />
              </g>
            ))}
            {(s > 0 ? [0.12, 0.4] : [0.22, 0.5]).map((u, i) => {
              const a = bank(top, toe, 0.97, u), b = bank(top, toe, 0.68, u + 0.1), w = H * 0.02 * (1 - u);
              const a2 = bank(top, toe, 0.64, u + 0.16), b2 = bank(top, toe, 0.38, u + 0.24);
              return (
                <g key={i} strokeLinecap="round">
                  {[[a, b], [a2, b2]].map(([p, q], j) => (
                    <g key={j}>
                      <line x1={p[0]} y1={p[1] + w * 0.7} x2={q[0]} y2={q[1] + w * 0.7} stroke={c(SP.ink)} strokeWidth={w} opacity={0.25} />
                      <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={c(SP.wood)} strokeWidth={w} />
                      <line x1={p[0]} y1={p[1] - w * 0.3} x2={q[0]} y2={q[1] - w * 0.3} stroke={c(SP.ochreLt)} strokeWidth={w * 0.25} opacity={0.7} />
                    </g>
                  ))}
                </g>
              );
            })}
            <polygon points={pts([...lip(top, toe, bi * 3), toe])} fill={`url(#${id}-air${bi})`} />
            {[0.55, 0.68, 0.78, 0.86].map((u, i) => <Tent key={i} C={C} x={bank(top, toe, 0, u)[0]} y={bank(top, toe, 0, u)[1]} k={(1 - u) * 0.75} far={0.3 + u * 0.55} />)}
            <Specks C={C} at={[0.3, 0.45, 0.52, 0.66, 0.74, 0.86].map((u, i): [V, number] => [bank(top, toe, i % 2 ? 0.34 : 0.64, u), 1 - u])} />
          </g>
        ))}
        <Dredger C={C} x={vp[0] + W * 0.004} y={lerp([W * 0.5, H], vp, 0.9)[1]} k={0.16} far={0.6} />
        <Barrow C={C} x={W * 0.3} y={lerp([0, H], vp, 0.52)[1]} k={0.75} far={0.3} />
        <Basket C={C} x={W * 0.355} y={lerp([0, H], vp, 0.55)[1]} k={0.65} far={0.3} />
        <Barrow C={C} x={W * 0.7} y={lerp([0, H], vp, 0.6)[1]} k={0.6} far={0.38} dir={-1} />
        <Basket C={C} x={W * 0.655} y={lerp([0, H], vp, 0.64)[1]} k={0.5} far={0.4} />
        <Specks C={C} at={[[[W * 0.42, lerp([0, H], vp, 0.75)[1]], 0.25], [[W * 0.585, lerp([0, H], vp, 0.8)[1]], 0.2]]} />
      </Layer>
    </>
  );
}

/** Steam dredger silhouette with a bucket ladder and a drifting plume. */
function Dredger({ C, x, y, k, far = 0.6 }: PropP) {
  const { H, c, t } = C;
  const w = H * 0.35 * k, ink = c(SP.ink, far);
  return (
    <g>
      {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={x + w * 0.1 + i * w * 0.18 + t * 3} cy={y - w * (0.75 + i * 0.12)} rx={w * (0.1 + i * 0.05)} ry={w * (0.07 + i * 0.03)} fill={c(SP.stone, far + 0.15)} opacity={0.55 - i * 0.1} />)}
      <polygon points={pts([[x - w / 2, y - w * 0.18], [x + w / 2, y - w * 0.18], [x + w * 0.42, y], [x - w * 0.44, y]])} fill={ink} />
      <rect x={x - w * 0.1} y={y - w * 0.4} width={w * 0.35} height={w * 0.22} fill={ink} />
      <rect x={x + w * 0.05} y={y - w * 0.68} width={w * 0.06} height={w * 0.3} fill={ink} />
      <path d={`M${x - w * 0.15} ${y - w * 0.55} L${x - w * 0.62} ${y + w * 0.04} M${x - w * 0.15} ${y - w * 0.55} L${x - w * 0.3} ${y - w * 0.18}`} stroke={ink} strokeWidth={w * 0.045} />
    </g>
  );
}

function DigFront({ C }: { C: Ctx }) {
  const { W, H, c, floorY, id } = C;
  const top = (x: number) => floorY - H * 0.018 - H * 0.07 * Math.abs(2 * x / W - 1) ** 3 + Math.sin(x / W * 13) * H * 0.008;
  const crest = Array.from({ length: 49 }, (_, i): V => [(i / 48) * W, top((i / 48) * W)]);
  return (
    <g>
      <linearGradient id={`${id}-ridge`} gradientUnits="userSpaceOnUse" x1={0} y1={floorY - H * 0.06} x2={0} y2={H}>
        <stop offset="0" stopColor={c(SP.ochre)} />
        <stop offset="0.25" stopColor={c(SP.sandDk)} />
        <stop offset="1" stopColor={c(mix(SP.woodDk, SP.tealDk, 0.2))} />
      </linearGradient>
      <polygon points={pts([[-10, H + 10], ...crest, [W + 10, H + 10]])} fill={`url(#${id}-ridge)`} />
      {Array.from({ length: Math.ceil((H - floorY) / (H * 0.03)) }, (_, j) => (
        <polyline key={j} points={pts(crest.map(([x, y], i): V => [x, y + H * 0.03 * (j + 0.6) * (1 + j * 0.15) + Math.sin(i * 0.9 + j * 2) * H * 0.004]))} fill="none" stroke={c(j % 2 ? SP.ochreLt : SP.woodDk)} strokeWidth={H * 0.0025 * (1 + j * 0.3)} opacity={0.13} />
      ))}
      <polyline points={pts(crest)} fill="none" stroke={c(SP.cream)} strokeWidth={H * 0.005} opacity={0.7} />
      <polygon points={pts([[W * 0.55, H * 0.995], [W * 0.98, floorY + H * 0.1], [W * 0.99, floorY + H * 0.115], [W * 0.57, H * 1.01]])} fill={c(SP.wood)} />
      <line x1={W * 0.55} y1={H * 0.993} x2={W * 0.98} y2={floorY + H * 0.098} stroke={c(SP.ochreLt)} strokeWidth={H * 0.003} opacity={0.6} />
      <Basket C={C} x={W * 0.05} y={top(W * 0.05) + H * 0.05} k={1.6} />
      <Basket C={C} x={W * 0.12} y={top(W * 0.12) + H * 0.06} k={1.2} />
      <Basket C={C} x={W * 0.93} y={top(W * 0.93) + H * 0.06} k={1.4} />
      <path d={`M${W * 0.88} ${top(W * 0.88) + H * 0.03} L${W * 0.86} ${top(W * 0.88) - H * 0.12}`} stroke={c(SP.woodDk)} strokeWidth={H * 0.009} strokeLinecap="round" />
      {[0.3, 0.45, 0.62, 0.74].map((f, i) => <ellipse key={i} cx={W * f} cy={top(W * f) + H * (0.05 + 0.03 * rnd(i))} rx={H * 0.012} ry={H * 0.006} fill={c(SP.stoneDk)} opacity={0.7} />)}
    </g>
  );
}

// ---------------------------------------------------------------- survey: the desert flat
/** Dune range: crest y(x) + lee-side shadow (sun from the right lights slopes that fall to the right). */
function Dunes({ C, base, amp, seed, far, n = 3, gap = 0 }: { C: Ctx; base: number; amp: number; seed: number; far: number; n?: number; gap?: number }) {
  const { W, H, c, id } = C;
  const N = 72, step = (W * 1.2) / N;
  const y = (x: number) => base - amp * (1 - gap * Math.exp(-(((x / W - 0.5) / 0.2) ** 2))) * (0.5 + 0.5 * Math.sin((x / W) * Math.PI * n + seed) * Math.sin((x / W) * Math.PI * (n * 0.37) + seed * 2));
  const crest = Array.from({ length: N + 1 }, (_, i): V => [-W * 0.1 + i * step, y(-W * 0.1 + i * step)]);
  const lee = crest.map(([x, cy], i): V => {
    const sl = i < N ? (crest[i + 1][1] - cy) / step : 0;
    return [x, cy + Math.min(amp, Math.max(0, -sl) * amp * 4) + 1];
  });
  const g = `${id}-dune${Math.round(seed * 10)}`;
  return (
    <g>
      <VG id={g} stops={[[0, c(SP.ochreLt, far)], [0.35, c(SP.ochre, far)], [1, c(mix(SP.ochre, SP.brick, 0.3), far * 0.8)]]} />
      <polygon points={pts([...crest, [W * 1.1, H + 10], [-W * 0.1, H + 10]])} fill={`url(#${g})`} />
      <polygon points={pts([...crest, ...lee.reverse()])} fill={c(mix(SP.brickDk, SP.tealDk, 0.45), far * 0.8)} opacity={0.42} />
      <polyline points={pts(crest)} fill="none" stroke={c(SP.cream, far)} strokeWidth={Math.max(1, H * 0.003 * (1 - far))} opacity={0.35} />
    </g>
  );
}

function SurveyBack({ C }: { C: Ctx }) {
  const { W, H, c, id, pt, t, push, floorY } = C;
  const hy = H * (pt ? 0.52 : 0.5);
  const tri: V = [W * (pt ? 0.52 : 0.7), hy + (floorY - hy) * (pt ? 0.32 : 0.42)], pole: V = [W * (pt ? 0.3 : 0.29), hy + (floorY - hy) * 0.2];
  const tk = (tri[1] - hy) / (floorY - hy), pk = (pole[1] - hy) / (floorY - hy);
  const th = H * (pt ? 0.17 : 0.24) * (0.35 + tk * 0.65), ph = H * 0.24 * (0.35 + pk * 0.65), lw = Math.max(2.5, th * 0.035);
  return (
    <>
      <Layer W={W} H={H} push={push} depth={0.1} filter={`${id}-far`}>
        <rect x={-W * 0.1} y={hy - H * 0.012} width={W * 1.2} height={H * 0.05} fill={c(SP.sand, 0.85)} />
        <VG id={`${id}-sea`} stops={[[0, c(SP.tealLt, 0.55)], [1, c(SP.sea, 0.45)]]} />
        <rect x={-W * 0.1} y={hy - H * 0.012} width={W * 1.2} height={H * 0.011} fill={`url(#${id}-sea)`} />
        {Array.from({ length: 26 }, (_, i) => (
          <rect key={i} x={rnd(i + 40) * W} y={hy - H * (0.004 + rnd(i) * 0.007)} width={W * (0.006 + rnd(i + 9) * 0.02)} height={Math.max(1, H * 0.0015)} fill="#fffbe8" opacity={(0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i * 1.7))) * (C.mood === "night" ? 0.4 : 0.9)} />
        ))}
        <Dunes C={C} base={hy + H * 0.008} amp={H * 0.06} seed={1} far={0.8} n={4} gap={0.95} />
      </Layer>
      <Layer W={W} H={H} push={push} depth={0.35} filter={`${id}-mid`}>
        <Dunes C={C} base={hy + H * 0.07} amp={H * 0.08} seed={2.3} far={0.5} n={2.4} gap={0.6} />
        <Dunes C={C} base={hy + (floorY - hy) * 0.38} amp={H * 0.06} seed={4.1} far={0.22} n={1.7} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${-W * 0.1} ${hy + H * 0.006 * i} ${Array.from({ length: 25 }, (_, j) => `L${-W * 0.1 + (j / 24) * W * 1.2} ${hy + H * (0.006 * i + 0.003 * Math.sin(j * 1.9 + t * 3 + i))}`).join(" ")}`} fill="none" stroke={C.air} strokeWidth={H * 0.006} opacity={0.35} />
        ))}
        <VG id={`${id}-flat`} stops={[[0, c(SP.ochre, 0.2)], [1, c(mix(SP.sandDk, SP.brick, 0.2))]]} />
        <path d={`M${-W * 0.1} ${hy + (floorY - hy) * 0.55} Q${W * 0.4} ${hy + (floorY - hy) * 0.4} ${W * 1.1} ${hy + (floorY - hy) * 0.52} L${W * 1.1} ${H + 10} L${-W * 0.1} ${H + 10}Z`} fill={`url(#${id}-flat)`} />
        {Array.from({ length: 9 }, (_, i) => {
          const yy = hy + (floorY - hy) * (0.6 + i * 0.07 + (i * i) * 0.006);
          return <path key={i} d={`M${-W * 0.1} ${yy} ${Array.from({ length: 13 }, (_, j) => `L${-W * 0.1 + (j / 12) * W * 1.2} ${yy + Math.sin(j * 1.3 + i * 2.1) * H * 0.004}`).join(" ")}`} fill="none" stroke={c(i % 2 ? SP.ochreLt : SP.sandDk, 0.2)} strokeWidth={H * 0.002 * (1 + i * 0.25)} opacity={0.35} />;
        })}
        {Array.from({ length: 14 }, (_, i) => {
          const d = 0.15 + rnd(i + 50) * 0.8, x = rnd(i + 60) * W, y = hy + (floorY - hy) * d, r = H * 0.012 * (0.3 + d), stone = i % 3 === 0;
          return stone ? (
            <g key={i}>
              <ellipse cx={x - r * 0.8} cy={y} rx={r * 1.6} ry={r * 0.3} fill={c(SP.brickDk, 0.5 - d * 0.4)} opacity={0.35} />
              <ellipse cx={x} cy={y - r * 0.25} rx={r} ry={r * 0.55} fill={c(SP.stoneDk, 0.5 - d * 0.4)} />
            </g>
          ) : (
            <g key={i} stroke={c(mix(SP.wood, SP.tealDk, 0.35), 0.5 - d * 0.4)} strokeWidth={Math.max(1, r * 0.18)} strokeLinecap="round">
              {[-2, -1, 0, 1, 2].map((a) => <line key={a} x1={x} y1={y} x2={x + a * r * 0.55} y2={y - r * (1.4 - Math.abs(a) * 0.25)} />)}
            </g>
          );
        })}
        <path d={`M${pole[0]} ${pole[1]} L${pole[0] - ph * 0.9} ${pole[1] + ph * 0.06}`} stroke={c(SP.woodDk)} strokeWidth={Math.max(4, ph * 0.06)} opacity={0.25} strokeLinecap="round" />
        {Array.from({ length: 8 }, (_, i) => <line key={i} x1={pole[0]} x2={pole[0]} y1={pole[1] - (ph * i) / 8} y2={pole[1] - (ph * (i + 1)) / 8} stroke={c(i % 2 ? SP.cream : SP.brick, 0.15)} strokeWidth={Math.max(4, ph * 0.06)} />)}
        <line x1={pole[0] + lw * 0.4} x2={pole[0] + lw * 0.4} y1={pole[1]} y2={pole[1] - ph} stroke="#fff" strokeWidth={lw * 0.35} opacity={0.35} />
        <path d={`M${tri[0]} ${tri[1]} L${tri[0] - th * 1.1} ${tri[1] + th * 0.1}`} stroke={c(SP.woodDk)} strokeWidth={th * 0.18} opacity={0.18} strokeLinecap="round" />
        {[[-0.32, 0.02], [0.3, 0], [0.04, 0.06]].map(([dx, dy], i) => (
          <line key={i} x1={tri[0]} y1={tri[1] - th} x2={tri[0] + dx * th} y2={tri[1] + dy * th} stroke={c(i === 2 ? SP.woodDk : SP.wood)} strokeWidth={lw} strokeLinecap="round" />
        ))}
        <rect x={tri[0] - th * 0.09} y={tri[1] - th * 1.03} width={th * 0.18} height={th * 0.04} fill={c(SP.woodDk)} rx={th * 0.01} />
        <VG id={`${id}-brass`} stops={[[0, c(SP.ochreLt)], [0.45, c(SP.ochre)], [1, c(SP.brickDk)]]} />
        <rect x={tri[0] - th * 0.22} y={tri[1] - th * 1.14} width={th * 0.44} height={th * 0.085} rx={th * 0.04} fill={`url(#${id}-brass)`} />
        <rect x={tri[0] - th * 0.26} y={tri[1] - th * 1.15} width={th * 0.07} height={th * 0.105} rx={th * 0.02} fill={c(SP.ochre)} />
        <rect x={tri[0] - th * 0.05} y={tri[1] - th * 1.06} width={th * 0.1} height={th * 0.03} fill={c(SP.brickDk)} />
        <circle cx={tri[0] - th * 0.12} cy={tri[1] - th * 1.12} r={th * 0.015} fill="#fffbe8" opacity={0.9} />
      </Layer>
    </>
  );
}

function SurveyFront({ C }: { C: Ctx }) {
  const { W, H, c, floorY, id } = C;
  const top = (x: number) => floorY + H * 0.012 - H * 0.05 * Math.sin((x / W) * Math.PI * 1.4 + 0.3) ** 2 * (x > W * 0.5 ? 1.3 : 0.6) + Math.sin(x / W * 17) * H * 0.003;
  const crest = Array.from({ length: 49 }, (_, i): V => [-W * 0.02 + (i / 48) * W * 1.04, top(-W * 0.02 + (i / 48) * W * 1.04)]);
  const stones: [number, number, number][] = [[0.08, 0.05, 1.4], [0.16, 0.08, 0.8], [0.47, 0.06, 1], [0.86, 0.04, 1.6], [0.93, 0.09, 0.9]];
  return (
    <g>
      <linearGradient id={`${id}-lip`} gradientUnits="userSpaceOnUse" x1={0} y1={floorY - H * 0.05} x2={0} y2={H}>
        <stop offset="0" stopColor={c(SP.ochre)} />
        <stop offset="0.3" stopColor={c(SP.sandDk)} />
        <stop offset="1" stopColor={c(mix(SP.wood, SP.tealDk, 0.2))} />
      </linearGradient>
      <polygon points={pts([[-W * 0.02, H + 10], ...crest, [W * 1.02, H + 10]])} fill={`url(#${id}-lip)`} />
      <polyline points={pts(crest)} fill="none" stroke={c(SP.ochreLt)} strokeWidth={H * 0.005} opacity={0.8} />
      {Array.from({ length: Math.ceil((H - floorY) / (H * 0.04)) }, (_, j) => (
        <polyline key={j} points={pts(crest.map(([x, y], i): V => [x, y + H * 0.04 * (j + 0.7) * (1 + j * 0.2) + Math.sin(i * 0.7 + j * 1.6) * H * 0.005]))} fill="none" stroke={c(j % 2 ? SP.ochreLt : SP.woodDk)} strokeWidth={H * 0.0025} opacity={0.13} />
      ))}
      {stones.map(([fx, dy, s], i) => {
        const x = W * fx, y = top(x) + H * dy, r = H * 0.022 * s;
        return (
          <g key={i}>
            <ellipse cx={x - r * 0.6} cy={y + r * 0.35} rx={r * 1.5} ry={r * 0.35} fill={c(SP.ink)} opacity={0.3} />
            <ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill={c(SP.stoneDk)} />
            <ellipse cx={x + r * 0.25} cy={y - r * 0.2} rx={r * 0.55} ry={r * 0.3} fill={c(SP.stone)} opacity={0.85} />
          </g>
        );
      })}
      {[0.22, 0.7, 0.77].map((fx, i) => (
        <g key={i} stroke={c(mix(SP.sandDk, SP.tealDk, 0.3))} strokeWidth={H * 0.002} strokeLinecap="round" opacity={0.8}>
          {[-3, -1.5, 0, 1.5, 3].map((a) => <line key={a} x1={W * fx} y1={top(W * fx) + H * 0.02} x2={W * fx + a * H * 0.008} y2={top(W * fx) + H * (0.02 - 0.03 + Math.abs(a) * 0.004)} />)}
        </g>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------- trench
/** A row of sandbags along y (bag width bw), staggered by `off`; top lit, belly shaded. */
function Bags({ C, x0, x1, y, bw, off = 0, far = 0 }: { C: Ctx; x0: number; x1: number; y: number; bw: number; off?: number; far?: number }) {
  const { c } = C;
  const n = Math.ceil((x1 - x0) / bw) + 1, bh = bw * 0.42;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const x = x0 + (i - off) * bw + (rnd(i * 3 + y) - 0.5) * bw * 0.08, tone = rnd(i + y * 0.1);
        return (
          <g key={i}>
            <rect x={x} y={y - bh} width={bw * 1.04} height={bh} rx={bh * 0.45} fill={c(mix(SP.stoneDk, SP.sandDk, tone * 0.6), far)} />
            <rect x={x + bw * 0.1} y={y - bh * 0.95} width={bw * 0.8} height={bh * 0.35} rx={bh * 0.17} fill={c(SP.stone, far)} opacity={0.55} />
            <rect x={x + bw * 0.05} y={y - bh * 0.3} width={bw * 0.95} height={bh * 0.3} rx={bh * 0.15} fill={c(SP.ink, far)} opacity={0.25} />
          </g>
        );
      })}
    </g>
  );
}

/** Barbed wire on posts along y: stakes + sagging strands with barb ticks. */
function Wire({ C, x0, x1, y, h, far }: { C: Ctx; x0: number; x1: number; y: number; h: number; far: number }) {
  const { c } = C;
  const posts = Array.from({ length: 7 }, (_, i) => x0 + ((x1 - x0) * (i + rnd(i) * 0.3)) / 6.3);
  const ink = c(SP.ink, far), sw = Math.max(1, h * 0.035);
  return (
    <g stroke={ink} fill="none" strokeLinecap="round">
      {posts.map((x, i) => <path key={i} d={`M${x} ${y} L${x + (rnd(i + 5) - 0.5) * h * 0.3} ${y - h * (0.8 + rnd(i + 2) * 0.3)} M${x - h * 0.15} ${y} L${x + h * 0.12} ${y - h * 0.7}`} strokeWidth={sw * 1.6} />)}
      {[0.3, 0.6, 0.85].map((f) => (
        <path key={f} d={posts.slice(1).map((x, i) => `${i ? "" : `M${posts[0]} ${y - h * f}`} Q${(posts[i] + x) / 2} ${y - h * f + h * 0.18} ${x} ${y - h * f}`).join(" ")} strokeWidth={sw * 0.6} />
      ))}
      {Array.from({ length: 40 }, (_, i) => {
        const x = x0 + (x1 - x0) * rnd(i + 70), yy = y - h * [0.3, 0.6, 0.85][i % 3] + h * 0.1;
        return <path key={i} d={`M${x - h * 0.04} ${yy - h * 0.03} L${x + h * 0.04} ${yy + h * 0.03}`} strokeWidth={sw * 0.6} />;
      })}
    </g>
  );
}

function TrenchBack({ C }: { C: Ctx }) {
  const { W, H, c, id, pt, floorY, push, mood, t } = C;
  const pY = H * (pt ? 0.34 : 0.28), wallTop = pY + H * 0.085, foot = floorY - H * 0.045, ox = W * (pt ? 0.8 : 0.84);
  const bw = H * 0.055, night = mood === "night";
  const fTop = pY + H * 0.1, fFoot = foot - H * 0.075, fx = ox + W * 0.07;
  return (
    <>
      <Layer W={W} H={H} push={push} depth={0.12} filter={`${id}-far`}>
        <rect x={-W * 0.1} y={pY - H * 0.025} width={W * 1.2} height={H * 0.04} fill={c(SP.stoneDk, 0.75)} />
        {[0.08, 0.22, 0.47, 0.63, 0.9].map((f, i) => (
          <path key={i} d={`M${W * f} ${pY - H * 0.02} L${W * f + H * 0.004} ${pY - H * (0.08 + rnd(i) * 0.06)} M${W * f + H * 0.002} ${pY - H * 0.06} L${W * f + H * 0.02} ${pY - H * 0.075}`} stroke={c(SP.ink, 0.72)} strokeWidth={H * 0.006} strokeLinecap="round" />
        ))}
        {night && (
          <g>
            <radialGradient id={`${id}-flare`}><stop offset="0" stopColor="#e9ffd8" stopOpacity={0.7} /><stop offset="1" stopColor="#c8f0b0" stopOpacity={0} /></radialGradient>
            <circle cx={W * 0.3} cy={H * (0.1 + 0.01 * Math.sin(t))} r={H * 0.22} fill={`url(#${id}-flare)`} />
            <circle cx={W * 0.3} cy={H * (0.1 + 0.01 * Math.sin(t))} r={H * 0.007} fill="#fbfff4" />
          </g>
        )}
      </Layer>
      <Layer W={W} H={H} push={push} depth={0.4} filter={`${id}-mid`}>
        <Wire C={C} x0={-W * 0.05} x1={ox} y={pY + H * 0.005} h={H * 0.08} far={0.25} />
        <clipPath id={`${id}-nearwall`}><rect x={-W * 0.1} y={0} width={ox + W * 0.1} height={H} /></clipPath>
        <Wire C={C} x0={fx} x1={W * 1.1} y={fTop} h={H * 0.04} far={0.55} />
        <rect x={fx} y={fTop} width={W * 0.3} height={fFoot - fTop} fill={c(SP.wood, 0.5)} />
        {Array.from({ length: 7 }, (_, i) => <rect key={i} x={fx} y={fTop + bw * 0.4 + i * ((fFoot - fTop - bw * 0.4) / 7)} width={W * 0.3} height={H * 0.003} fill={c(SP.woodDk, 0.5)} />)}
        <Bags C={C} x0={fx - bw * 0.3} x1={W * 1.1} y={fTop + bw * 0.25} bw={bw * 0.55} far={0.5} />
        <polygon points={pts([[ox, foot], [fx, fFoot], [W * 1.1, fFoot], [W * 1.1, foot + H * 0.04]])} fill={c(mix(SP.woodDk, SP.stoneDk, 0.3), 0.3)} />
        {Array.from({ length: 10 }, (_, i) => <line key={i} x1={fx + i * W * 0.015} y1={fFoot + H * 0.006} x2={fx + i * W * 0.015 + W * 0.005} y2={fFoot + H * 0.03} stroke={c(SP.wood, 0.4)} strokeWidth={W * 0.007} />)}
        <polygon points={pts([[ox, pY], [fx, fTop], [fx, fFoot], [ox, foot]])} fill={c(mix(SP.woodDk, SP.tealDk, 0.3), 0.15)} />
        {Array.from({ length: 9 }, (_, i) => <line key={i} x1={ox} y1={wallTop + ((foot - wallTop) * i) / 9} x2={fx} y2={fTop + bw * 0.4 + ((fFoot - fTop - bw * 0.4) * i) / 9} stroke={c(SP.ochreLt, 0.2)} strokeWidth={H * 0.002} opacity={0.35} />)}
        <rect x={-W * 0.1} y={pY} width={ox + W * 0.1} height={wallTop - pY + 4} fill={c(SP.woodDk, 0.1)} />
        <g clipPath={`url(#${id}-nearwall)`}>{[0, 1, 2].map((r) => <Bags key={r} C={C} x0={-W * 0.05} x1={ox + bw} y={pY + bw * 0.42 * (r + 1) * 0.95} bw={bw} off={r % 2 ? 0.5 : 0} />)}</g>
        <VG id={`${id}-wall`} stops={[[0, c(mix(SP.wood, SP.stoneDk, 0.3))], [1, c(mix(SP.woodDk, SP.tealDk, 0.2))]]} />
        <rect x={-W * 0.1} y={wallTop} width={ox + W * 0.1} height={foot - wallTop + 2} fill={`url(#${id}-wall)`} />
        {Array.from({ length: Math.floor((foot - wallTop) / (H * 0.042)) }, (_, i) => {
          const y = wallTop + H * 0.006 + i * H * 0.042;
          return (
            <g key={i}>
              <rect x={-W * 0.1} y={y} width={ox + W * 0.1} height={H * 0.034} fill={c(i % 3 ? SP.wood : mix(SP.wood, SP.stoneDk, 0.4))} opacity={0.9} />
              <rect x={-W * 0.1} y={y} width={ox + W * 0.1} height={H * 0.005} fill={c(SP.ochreLt)} opacity={0.22} />
              {i % 4 === 2 && <rect x={W * (0.25 + rnd(i) * 0.3)} y={y} width={W * 0.08} height={H * 0.034} fill={c(SP.woodDk)} opacity={0.85} />}
            </g>
          );
        })}
        {Array.from({ length: 6 }, (_, i) => W * (0.02 + i * 0.17)).filter((x) => x < ox - W * 0.02).map((x, i) => (
          <g key={i}>
            <rect x={x} y={wallTop - H * 0.02} width={W * 0.018} height={foot - wallTop + H * 0.03} fill={c(SP.woodDk)} />
            <rect x={x} y={wallTop - H * 0.02} width={W * 0.004} height={foot - wallTop + H * 0.03} fill={c(SP.ochreLt)} opacity={0.3} />
          </g>
        ))}
        <rect x={-W * 0.1} y={foot - H * 0.05} width={ox + W * 0.1} height={H * 0.05} fill={c(SP.woodDk)} opacity={0.55} />
        <rect x={-W * 0.1} y={foot - H * 0.05} width={ox + W * 0.1} height={H * 0.006} fill={c(SP.ochreLt)} opacity={0.3} />
        <rect x={ox - W * 0.012} y={pY + H * 0.01} width={W * 0.016} height={foot - pY} fill={c(SP.woodDk)} />
        {[0.08, 0.6].map((f, i) => {
          const lx = W * f + W * 0.06 * i, lh = foot - wallTop + H * 0.05;
          return i === 0 ? (
            <g key={i} stroke={c(SP.wood)} strokeWidth={W * 0.007} strokeLinecap="round">
              <line x1={lx} y1={foot} x2={lx + W * 0.02} y2={foot - lh} />
              <line x1={lx + W * 0.05} y1={foot} x2={lx + W * 0.07} y2={foot - lh} />
              {Array.from({ length: 6 }, (_, j) => <line key={j} x1={lx + (j / 6) * W * 0.02} y1={foot - (lh * (j + 0.6)) / 6.5} x2={lx + W * 0.05 + (j / 6) * W * 0.02} y2={foot - (lh * (j + 0.6)) / 6.5} strokeWidth={W * 0.005} />)}
            </g>
          ) : (
            <g key={i}>
              {night && <circle cx={lx} cy={wallTop + H * 0.06} r={H * 0.12} fill={`url(#${id}-lamp)`} />}
              <radialGradient id={`${id}-lamp`}><stop offset="0" stopColor="#ffd27a" stopOpacity={0.6} /><stop offset="1" stopColor="#ffb040" stopOpacity={0} /></radialGradient>
              <line x1={lx} y1={wallTop - H * 0.01} x2={lx} y2={wallTop + H * 0.04} stroke={c(SP.ink)} strokeWidth={2} />
              <rect x={lx - H * 0.012} y={wallTop + H * 0.04} width={H * 0.024} height={H * 0.035} rx={H * 0.005} fill={night ? "#ffcf72" : c(SP.ochre)} stroke={c(SP.ink)} strokeWidth={2} />
            </g>
          );
        })}
        <VG id={`${id}-mud`} stops={[[0, c(mix(SP.woodDk, SP.stoneDk, 0.3))], [1, c(mix(SP.woodDk, SP.ink, 0.4))]]} />
        <rect x={-W * 0.1} y={foot} width={W * 1.2} height={H - foot + 20} fill={`url(#${id}-mud)`} />
        {[[0.36, 0.012, 0.09], [0.82, 0.03, 0.07], [0.12, 0.08, 0.06]].map(([fx, dy, rx], i) => (
          <g key={i}>
            <ellipse cx={W * fx} cy={foot + H * dy} rx={W * rx} ry={H * 0.012} fill={c(SP.tealDk, 0.3)} />
            <ellipse cx={W * fx + W * rx * 0.2} cy={foot + H * dy - H * 0.002} rx={W * rx * 0.55} ry={H * 0.005} fill={night ? "#b9d0ef" : C.air} opacity={0.45 + 0.1 * Math.sin(t * 2 + i)} />
          </g>
        ))}
        <rect x={-W * 0.1} y={foot + H * 0.022} width={W * 1.2} height={H * 0.007} fill={c(SP.woodDk)} />
        <rect x={-W * 0.1} y={floorY + H * 0.012} width={W * 1.2} height={H * 0.008} fill={c(SP.woodDk)} />
        {Array.from({ length: 48 }, (_, i) => {
          const x = -W * 0.05 + i * W * 0.023, lean = (x - W / 2) * 0.05;
          return (
            <g key={i}>
              <line x1={x - lean} y1={foot + H * 0.02} x2={x + lean} y2={floorY + H * 0.02} stroke={c(SP.wood)} strokeWidth={W * 0.013} />
              <line x1={x - lean - W * 0.004} y1={foot + H * 0.02} x2={x + lean - W * 0.004} y2={floorY + H * 0.02} stroke={c(SP.ochreLt)} strokeWidth={W * 0.002} opacity={0.4} />
            </g>
          );
        })}
      </Layer>
    </>
  );
}

function TrenchFront({ C }: { C: Ctx }) {
  const { W, H, c, floorY, id, mood, t } = C;
  const bw = H * 0.085, gy = floorY + H * 0.045;
  return (
    <g>
      <VG id={`${id}-fmud`} stops={[[0, c(mix(SP.woodDk, SP.stoneDk, 0.2))], [1, c(mix(SP.woodDk, SP.ink, 0.5))]]} />
      <path d={`M${-10} ${H + 10} L${-10} ${gy} ${Array.from({ length: 13 }, (_, i) => `L${(i / 12) * W} ${gy + Math.sin(i * 1.7) * H * 0.006}`).join(" ")} L${W + 10} ${H + 10}Z`} fill={`url(#${id}-fmud)`} />
      <ellipse cx={W * 0.52} cy={gy + (H - gy) * 0.45} rx={W * 0.16} ry={(H - gy) * 0.12} fill={c(SP.tealDk)} opacity={0.8} />
      <ellipse cx={W * 0.55} cy={gy + (H - gy) * 0.43} rx={W * 0.09} ry={(H - gy) * 0.04} fill={mood === "night" ? "#a9c2e6" : C.air} opacity={0.4 + 0.1 * Math.sin(t * 1.5)} />
      <Bags C={C} x0={-bw * 0.3} x1={W * 0.13} y={gy + H * 0.02} bw={bw} />
      <Bags C={C} x0={-bw * 0.1} x1={W * 0.08} y={gy - bw * 0.36} bw={bw} off={0.5} />
      {(() => {
        const a: V = [W * 0.6, H * 1.02], b: V = [W * 0.8, gy + H * 0.012], n: V = [-(b[1] - a[1]), b[0] - a[0]], L = Math.hypot(n[0], n[1]), o = W * 0.045;
        const off = (p: V, k: number): V => [p[0] + (n[0] / L) * o * k, p[1] + (n[1] / L) * o * k];
        return (
          <g strokeLinecap="round">
            {Array.from({ length: 9 }, (_, i) => <line key={i} x1={off(lerp(a, b, (i + 0.5) / 9), -1.2)[0]} y1={off(lerp(a, b, (i + 0.5) / 9), -1.2)[1]} x2={off(lerp(a, b, (i + 0.5) / 9), i === 6 ? 0.2 : 1.2)[0]} y2={off(lerp(a, b, (i + 0.5) / 9), i === 6 ? 0.2 : 1.2)[1]} stroke={c(SP.wood)} strokeWidth={W * 0.014} />)}
            {[-1, 1].map((k) => <line key={k} x1={off(a, k)[0]} y1={off(a, k)[1]} x2={off(b, k)[0]} y2={off(b, k)[1]} stroke={c(SP.woodDk)} strokeWidth={W * 0.01} />)}
          </g>
        );
      })()}
      {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={W * rnd(i + 90)} cy={gy + (H - gy) * (0.15 + rnd(i + 91) * 0.8)} rx={H * 0.014 * (1 + rnd(i))} ry={H * 0.007 * (1 + rnd(i))} fill={c(mix(SP.woodDk, SP.stoneDk, 0.4))} />)}
      <g stroke={c(SP.ink)} fill="none" strokeWidth={Math.max(2, H * 0.003)}>
        {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={W * 0.86 + i * W * 0.02} cy={gy - H * 0.025} rx={W * 0.018} ry={H * 0.045} transform={`rotate(${-12 + i * 3} ${W * 0.86 + i * W * 0.02} ${gy - H * 0.025})`} />)}
      </g>
      <path d={`M${W * 0.84} ${gy + H * 0.02} L${W * 0.845} ${gy - H * 0.09} M${W * 1.02} ${gy + H * 0.02} L${W * 1.0} ${gy - H * 0.08}`} stroke={c(SP.woodDk)} strokeWidth={W * 0.008} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------- set
const SKY_H: Record<string, number> = { dig: 0.5, survey: 0.54, trench: 0.5 };

/** Soft high cloud / dust streaks in the top of the sky (kept above the speech-card band). */
function Clouds({ C }: { C: Ctx }) {
  const { W, H, t, mood } = C;
  const col = mood === "night" ? "#4a6388" : mood === "fog" ? "#dfe2d6" : "#fff4dc";
  return (
    <g filter={`url(#${C.id}-blur)`}>
      <filter id={`${C.id}-blur`} x="-20%" y="-100%" width="140%" height="300%"><feGaussianBlur stdDeviation={H * 0.012} /></filter>
      {Array.from({ length: 7 }, (_, i) => (
        <ellipse key={i} cx={((rnd(i + 20) * 1.4 - 0.2) * W + t * W * 0.004 * (1 + i * 0.2)) % (W * 1.3)} cy={H * (0.04 + rnd(i + 31) * 0.16)} rx={W * (0.08 + rnd(i) * 0.12)} ry={H * (0.012 + rnd(i + 4) * 0.015)} fill={col} opacity={0.35 + rnd(i + 8) * 0.3} />
      ))}
    </g>
  );
}
function Back(p: SetProps) {
  const C = ctxOf(p, "b");
  const { W, H, id, variant } = C;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <SetDefs id={id} />
      <Layer W={W} H={H} push={p.push} depth={0}>
        <Sky W={W} h={H * (SKY_H[variant] ?? 0.5) + 4} mood={C.mood} id={id} />
        <Lights C={C} x={W * (variant === "trench" ? 0.78 : 0.7)} y={H * (C.pt ? 0.16 : 0.14)} />
        <Clouds C={C} />
      </Layer>
      {variant === "survey" ? <SurveyBack C={C} /> : variant === "trench" ? <TrenchBack C={C} /> : <DigBack C={C} />}
    </svg>
  );
}

function Front(p: SetProps) {
  const C = ctxOf(p, "f");
  const { W, H, id, variant } = C;
  const body: ReactNode = variant === "survey" ? <SurveyFront C={C} /> : variant === "trench" ? <TrenchFront C={C} /> : <DigFront C={C} />;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <SetDefs id={id} />
      <Layer W={W} H={H} push={p.push} depth={1} filter={`${id}-near`}>
        {body}
      </Layer>
      <MoodGrade W={W} H={H} t={p.t} mood={C.mood} />
    </svg>
  );
}

export const SetField: SetDef = { Back, Front, stage: (W, H) => stageFor(W, H) };
