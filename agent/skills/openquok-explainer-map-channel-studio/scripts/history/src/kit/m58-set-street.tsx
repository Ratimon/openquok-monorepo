// m58 set "street": painted 2.5D outdoor sets for the 1869 scenes. Variants:
//   quay   (default) harbour quay on canal-opening day: sea, dressed steamships, far shore + lighthouse, tent, bunting.
//   street period town street in one-point perspective: brick / ochre / teal facades, cobbles, gas lamps, far crowd.
// Laid out from W x H (16:9 and 9:16). Contract and shared finish: src/kit/m58-set-kit.tsx.
import type { ReactNode } from "react";
import { Layer, MOOD, MoodGrade, SetDefs, Sky, SP, stageFor, type Mood, type SetDef, type SetProps } from "./m58-set-kit";

const FLAGS = [["#3466C9", "#F4F1E8", "#D2433A"], ["#E3A43A", "#F4F1E8"], ["#D2433A", "#F4F1E8", "#1F3A6E"]];
const NIGHT = "#141c30";

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Blend hex colours a → b by k (0..1). */
const mix = (a: string, b: string, k: number) => {
  const A = rgb(a), B = rgb(b), q = Math.max(0, Math.min(1, k));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * q).toString(16).padStart(2, "0")).join("")}`;
};
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const pts = (p: number[][]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ");
/** Shared per-render context: geometry, mood and the atmospheric tone function. */
type C = {
  W: number; H: number; portrait: boolean; floorY: number; mood: Mood; night: boolean; fog: boolean; id: string; variant: string; flags: string[][];
  /** Atmospheric perspective: d 0 near .. 1 far fades toward the horizon colour; night darkens everything. */
  tone: (c: string, d: number) => string;
};
function ctx({ W, H, variant = "quay", mood = "day", flags = FLAGS }: SetProps): C {
  const night = mood === "night", fog = mood === "fog";
  const air = MOOD[mood].sky[1];
  const tone = (c: string, d: number) => mix(mix(c, air, d * (fog ? 0.95 : 0.7)), NIGHT, night ? 0.55 - d * 0.15 : 0);
  return { W, H, portrait: H > W, floorY: stageFor(W, H).floorY, mood, night, fog, tone, id: `m58st-${variant}-${mood}`, variant, flags: flags.length ? flags : FLAGS };
}

// ---------------------------------------------------------------- shared pieces

/** A string of hanging striped flags and pennants along a sagging quadratic curve. */
function Bunting({ c, a, b, sag, n, size, seed }: { c: C; a: number[]; b: number[]; sag: number; n: number; size: number; seed: number }) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag;
  const at = (u: number) => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * my + u * u * b[1]];
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.5) / n);
    const k = (i + seed) % 2;
    if (k === 0) {
      const f = c.flags[(i / 2 + seed) % c.flags.length | 0];
      const w = size, h = size * 1.25, sh = h / f.length;
      out.push(
        <g key={i} transform={`rotate(${(rnd(i + seed) - 0.5) * 10} ${x} ${y})`}>
          {f.map((col, j) => <rect key={j} x={x - w / 2} y={y + j * sh} width={w} height={sh + 0.5} fill={c.tone(col, 0.1)} />)}
          <rect x={x - w / 2} y={y} width={w} height={h} fill="none" stroke={c.tone(SP.ink, 0.2)} strokeWidth={size * 0.04} opacity={0.5} />
        </g>,
      );
    } else {
      const col = [SP.brick, SP.cream, SP.ochre, SP.teal][(i + seed) % 4];
      out.push(<path key={i} d={`M${x - size * 0.42} ${y} L${x + size * 0.42} ${y} L${x} ${y + size * 1.1}Z`} fill={c.tone(col, 0.1)} />);
    }
  }
  return (
    <g>
      <path d={`M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`} fill="none" stroke={c.tone(SP.ink, 0.3)} strokeWidth={size * 0.05} opacity={0.7} />
      {out}
    </g>
  );
}

// ---------------------------------------------------------------- quay

/** Period steamship: dark hull, cream deckhouse, banded funnel, two masts, dressed with flags, a little smoke. */
function Ship({ c, x, y, L, d, band, dir = 1, t }: { c: C; x: number; y: number; L: number; d: number; band: string; dir?: number; t: number }) {
  const T = (col: string) => c.tone(col, d);
  const hh = L * 0.085;
  const hull = `M${-0.5 * L} ${-hh} L${0.47 * L} ${-hh * 1.15} L${0.5 * L} ${-hh * 1.3} L${0.42 * L} 0 L${-0.46 * L} 0 Q${-0.52 * L} ${-hh * 0.4} ${-0.5 * L} ${-hh}Z`;
  const fx = 0.04 * L, fw = 0.05 * L, fh = 0.2 * L;
  const m0 = -0.28 * L, m1 = 0.3 * L, top = -hh - 0.46 * L;
  // Dressed overall: a line of little flags stern → mast → mast → bow.
  const line = [[-0.5 * L, -hh], [m0, top], [m1, top], [0.5 * L, -hh * 1.3]];
  const dress: ReactNode[] = [];
  line.slice(1).forEach((b, k) => {
    const a = line[k];
    for (let i = 1; i < 7; i++) {
      const u = i / 7, f = c.flags[(i + k) % c.flags.length];
      const px = a[0] + (b[0] - a[0]) * u, py = a[1] + (b[1] - a[1]) * u + (k === 1 ? Math.sin(u * Math.PI) * L * 0.04 : 0);
      dress.push(<rect key={`${k}-${i}`} x={px - L * 0.008} y={py} width={L * 0.016} height={L * 0.022} fill={T(f[i % f.length])} />);
    }
  });
  const smoke = [0, 1, 2, 3].map((i) => {
    const u = (t * 0.15 + i / 4) % 1;
    return <ellipse key={i} cx={fx - u * L * 0.25} cy={-hh - fh - u * L * 0.08} rx={L * (0.02 + u * 0.05)} ry={L * (0.015 + u * 0.025)} fill={T(c.night ? "#4a5060" : "#d8d2c4")} opacity={0.55 * (1 - u)} />;
  });
  const ship = (
    <>
      {[m0, m1].map((mx, i) => <line key={i} x1={mx} y1={-hh} x2={mx} y2={top - L * 0.03} stroke={T(SP.woodDk)} strokeWidth={L * 0.007} />)}
      <path d={`M${line[0][0]} ${line[0][1]} L${m0} ${top} Q${(m0 + m1) / 2} ${top + L * 0.08} ${m1} ${top} L${line[3][0]} ${line[3][1]}`} fill="none" stroke={T(SP.ink)} strokeWidth={L * 0.0025} opacity={0.6} />
      {dress}
      <rect x={-0.3 * L} y={-hh - 0.06 * L} width={0.52 * L} height={0.06 * L} fill={T(SP.cream)} />
      <rect x={-0.3 * L} y={-hh - 0.06 * L} width={0.52 * L} height={0.012 * L} fill={T("#fff6e0")} opacity={0.6} />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-0.27 * L + i * 0.08 * L} y={-hh - 0.042 * L} width={0.03 * L} height={0.02 * L} fill={c.night ? "#ffd27a" : T(SP.tealDk)} opacity={0.8} />)}
      <rect x={fx - fw / 2} y={-hh - fh} width={fw} height={fh} fill={T(SP.ink)} />
      <rect x={fx - fw / 2} y={-hh - fh * 0.82} width={fw} height={fh * 0.18} fill={T(band)} />
      <rect x={fx - fw / 2} y={-hh - fh} width={fw * 0.3} height={fh} fill={T("#6a6670")} opacity={0.5} />
      <path d={hull} fill={T("#2b2a2e")} />
      <path d={`M${-0.48 * L} ${-hh * 0.95} L${0.47 * L} ${-hh * 1.13}`} stroke={T("#77737a")} strokeWidth={hh * 0.12} opacity={0.6} />
      <path d={`M${-0.47 * L} ${-hh * 0.15} L${0.44 * L} ${-hh * 0.15}`} stroke={T(SP.brick)} strokeWidth={hh * 0.22} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <circle key={i} cx={-0.4 * L + i * 0.085 * L} cy={-hh * 0.55} r={L * 0.006} fill={c.night ? "#ffd890" : T("#8a8580")} />)}
      {c.night && [m0, m1].map((mx, i) => <circle key={i} cx={mx} cy={top - L * 0.03} r={L * 0.03} fill="#ffd890" opacity={0.35} />)}
      {smoke}
    </>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
      <g transform="scale(1 -0.55)" opacity={0.2}>{ship}</g>
      {ship}
    </g>
  );
}

function QuayBack({ c, t, push }: { c: C; t: number; push: number }) {
  const { W, H, portrait, floorY, tone, id, night, mood } = c;
  const hz = H * (portrait ? 0.47 : 0.5);
  const qY = floorY - H * (portrait ? 0.08 : 0.12);
  const L = { W, H, push };
  const gx = W * (night ? 0.76 : 0.7);
  const glint = night ? "#e8eef5" : mood === "warm" ? "#ffd08a" : "#fff4dc";
  const vp = W / 2;
  const conv = (x: number, y: number) => vp + ((x - vp) * (y - hz)) / (qY - hz);
  // Paving rows (perspective spacing) with staggered vertical joints converging on the vanishing point.
  const rows = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => qY + H * 0.02 + (H - qY) * (k / 7) ** 1.35);
  const joints: string[] = [], slabs: string[] = [];
  rows.slice(0, -1).forEach((y0, r) => {
    const y1 = rows[r + 1];
    for (let j = -14; j < 15; j++) {
      const x = vp + (j + (r % 2) * 0.5) * W * 0.07, x2 = x + W * 0.07;
      joints.push(`M${conv(x, y0).toFixed(1)} ${y0.toFixed(1)}L${conv(x, y1).toFixed(1)} ${y1.toFixed(1)}`);
      if (rnd(r * 31 + j) < 0.22) slabs.push(pts([[conv(x, y0), y0], [conv(x2, y0), y0], [conv(x2, y1), y1], [conv(x, y1), y1]]));
    }
  });
  const lx = W * 0.72, ly = hz - H * 0.03, th = H * (portrait ? 0.07 : 0.1), tw = th * 0.22;
  const x0 = W * (portrait ? 0.8 : 0.86), ty = H * (portrait ? 0.24 : 0.17), ey = H * (portrait ? 0.35 : 0.33), tb = qY + H * 0.06;
  const peak = x0 + (W - x0) * 0.55;
  return (
    <>
      <Layer {...L} depth={0}>
        <Sky W={W} h={hz + 4} mood={mood} id={id} />
      </Layer>
      <Layer {...L} depth={0.05} filter={`${id}-far`}>
        <rect x={0} y={0} width={W} height={hz} fill={tone(SP.cream, 1)} opacity={0.05} />
        {night && <circle cx={W * 0.78} cy={H * 0.13} r={H * 0.03} fill="#f1ecd8" />}
        {night && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((i) => <circle key={i} cx={rnd(i) * W} cy={rnd(i + 20) * hz * 0.6} r={1.5 + rnd(i + 40) * 1.5} fill="#e8eef5" opacity={0.7} />)}
        <filter id={`${id}-cloud`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation={H * 0.01} />
        </filter>
        <g filter={`url(#${id}-cloud)`}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <ellipse key={i} cx={W * (0.04 + (i >> 1) * 0.24 + rnd(i) * 0.08)} cy={H * (0.13 + rnd(i >> 1) * 0.1 - (i % 2) * 0.018)} rx={W * (0.06 + rnd(i + 3) * 0.05)} ry={H * (0.022 + (i % 2) * 0.01)} fill={night ? "#3a4c66" : mood === "warm" ? "#f9dcae" : "#fdf6e6"} opacity={0.55} />
          ))}
        </g>
      </Layer>
      <Layer {...L} depth={0.12} filter={`${id}-far`}>
        <path d={`M${-W * 0.1} ${hz} L${-W * 0.1} ${hz - H * 0.045} Q${W * 0.12} ${hz - H * 0.075} ${W * 0.3} ${hz - H * 0.03} L${W * 0.6} ${hz}Z`} fill={tone(SP.tealLt, 0.9)} />
        <path d={`M${W * 0.15} ${hz} Q${W * 0.35} ${hz - H * 0.03} ${W * 0.6} ${hz - H * 0.018} T${W * 0.95} ${hz - H * 0.035} Q${W * 1.02} ${hz - H * 0.03} ${W * 1.1} ${hz - H * 0.02} L${W * 1.1} ${hz}Z`} fill={tone(SP.teal, 0.72)} />
        <path d={`M${lx - W * 0.08} ${hz - H * 0.02} Q${lx - W * 0.02} ${ly - H * 0.012} ${lx + W * 0.02} ${ly} L${lx + W * 0.06} ${hz - H * 0.015}Z`} fill={tone(SP.stone, 0.72)} />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => {
          const bx = W * (0.3 + i * 0.028), bh = H * (0.008 + rnd(i + 9) * 0.012);
          return <rect key={i} x={bx} y={hz - H * 0.022 - bh} width={W * 0.024} height={bh + H * 0.01} fill={tone(i % 3 ? SP.cream : SP.ochreLt, 0.82)} />;
        })}
        <path d={`M${W * 0.355} ${hz - H * 0.03} a${H * 0.016} ${H * 0.016} 0 0 1 ${H * 0.032} 0Z`} fill={tone(SP.cream, 0.8)} />
        <rect x={W * 0.43} y={hz - H * 0.068} width={W * 0.005} height={H * 0.05} fill={tone(SP.cream, 0.8)} />
        <rect x={-W * 0.1} y={hz - H * 0.024} width={W * 1.2} height={H * 0.03} fill={tone(SP.tealLt, 1)} opacity={c.fog ? 0.5 : 0.25} />
        <path d={`M${lx - tw / 2} ${ly} L${lx - tw * 0.32} ${ly - th} L${lx + tw * 0.32} ${ly - th} L${lx + tw / 2} ${ly}Z`} fill={tone(SP.cream, 0.55)} />
        {[0.2, 0.55].map((u) => <rect key={u} x={lx - tw * 0.45} y={ly - th * (u + 0.15)} width={tw * 0.9} height={th * 0.15} fill={tone(SP.brick, 0.55)} />)}
        <rect x={lx - tw * 0.4} y={ly - th - tw * 0.8} width={tw * 0.8} height={tw * 0.8} fill={night ? "#ffe2a0" : tone(SP.ink, 0.55)} />
        <path d={`M${lx - tw * 0.5} ${ly - th - tw * 0.8} Q${lx} ${ly - th - tw * 1.6} ${lx + tw * 0.5} ${ly - th - tw * 0.8}Z`} fill={tone(SP.brickDk, 0.55)} />
        {night && <path d={`M${lx} ${ly - th - tw * 0.4} L${lx + W * 0.4} ${ly - th - H * 0.05} L${lx + W * 0.4} ${ly - th + H * 0.02}Z`} fill="#ffe2a0" opacity={0.14} />}
        {night && <circle cx={lx} cy={ly - th - tw * 0.4} r={tw * 1.6} fill="#ffe2a0" opacity={0.4} />}
      </Layer>
      <Layer {...L} depth={0.25} filter={`${id}-mid`}>
        <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone(SP.tealLt, 0.55)} />
          <stop offset="1" stopColor={tone(SP.seaDk, 0.05)} />
        </linearGradient>
        <rect x={-W * 0.1} y={hz} width={W * 1.2} height={qY - hz + 4} fill={`url(#${id}-sea)`} />
        {Array.from({ length: 40 }, (_, i) => {
          const v = ((i + 1) / 41) ** 1.4, y = hz + (qY - hz) * v;
          const x = rnd(i) * W * 1.1 - W * 0.05, len = W * (0.03 + rnd(i + 50) * 0.08) * (0.4 + v);
          return <line key={i} x1={x} y1={y} x2={x + len} y2={y} stroke={i % 3 ? glint : tone(SP.seaDk, 0)} strokeWidth={1 + 3 * v} opacity={i % 3 ? 0.22 : 0.3} strokeLinecap="round" />;
        })}
        {Array.from({ length: 16 }, (_, i) => {
          const v = (i + 1) / 17, y = hz + (qY - hz) * v ** 1.2, x = gx + (rnd(i + 80) - 0.5) * W * 0.1 * (0.3 + v);
          return <line key={i} x1={x} y1={y} x2={x + W * 0.03 * (0.4 + v)} y2={y} stroke={glint} strokeWidth={1.5 + 3 * v} opacity={0.55} strokeLinecap="round" />;
        })}
      </Layer>
      <Layer {...L} depth={0.4} filter={`${id}-mid`}>
        <Ship c={c} x={W * 0.3} y={hz + H * 0.012} L={W * (portrait ? 0.16 : 0.08)} d={0.75} band={SP.teal} t={t + 2} />
        <Ship c={c} x={W * (portrait ? 0.52 : 0.5)} y={hz + H * 0.035} L={W * (portrait ? 0.3 : 0.16)} d={0.5} band={SP.brick} t={t} />
        <Ship c={c} x={W * (portrait ? 0.12 : 0.1)} y={hz + H * 0.085} L={W * (portrait ? 0.55 : 0.3)} d={0.25} band={SP.ochre} dir={-1} t={t + 1} />
      </Layer>
      <Layer {...L} depth={0.5}>
        <linearGradient id={`${id}-haze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={MOOD[mood].sky[1]} stopOpacity={c.fog ? 0.6 : 0.18} />
          <stop offset="1" stopColor={MOOD[mood].sky[1]} stopOpacity={c.fog ? 0.15 : 0} />
        </linearGradient>
        <rect x={-W * 0.1} y={hz - H * 0.12} width={W * 1.2} height={qY - hz + H * 0.12} fill={`url(#${id}-haze)`} />
      </Layer>
      <Layer {...L} depth={0.7} filter={`${id}-near`}>
        <radialGradient id={`${id}-tglow`}>
          <stop offset="0" stopColor="#ffd890" stopOpacity={0.7} />
          <stop offset="1" stopColor="#ffb84a" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-pave`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone(SP.stone, 0.15)} />
          <stop offset="1" stopColor={tone(mix(SP.stone, SP.sandDk, 0.5), 0)} />
        </linearGradient>
        <rect x={-W * 0.1} y={qY} width={W * 1.2} height={H - qY + 10} fill={`url(#${id}-pave)`} />
        {rows.map((y, k) => <line key={k} x1={-W * 0.1} y1={y} x2={W * 1.1} y2={y} stroke={tone(SP.stoneDk, 0)} strokeWidth={1 + k * 0.5} opacity={0.45} />)}
        <path d={joints.join("")} stroke={tone(SP.stoneDk, 0)} strokeWidth={1.5} opacity={0.4} />
        {slabs.map((p, i) => <polygon key={i} points={p} fill={tone(i % 3 ? SP.stoneDk : SP.ochreLt, 0)} opacity={0.14} />)}
        <ellipse cx={x0 - W * 0.02} cy={tb + H * 0.01} rx={(W - x0) * 0.9} ry={H * 0.025} fill={SP.ink} opacity={0.18} />
        <rect x={-W * 0.1} y={qY - H * 0.012} width={W * 1.2} height={H * 0.018} fill={tone(SP.cream, 0.05)} />
        <rect x={-W * 0.1} y={qY + H * 0.006} width={W * 1.2} height={H * 0.012} fill={tone(SP.stoneDk, 0)} />
        <rect x={-W * 0.1} y={qY + H * 0.018} width={W * 1.2} height={H * 0.012} fill={tone(SP.ink, 0)} opacity={0.12} />
        {[0.07, 0.29, 0.5, 0.71].map((u) => {
          const bx = W * u, r = H * 0.011;
          return (
            <g key={u}>
              <rect x={bx - r * 0.6} y={qY - r * 2.4} width={r * 1.2} height={r * 2.4} fill={tone("#34302e", 0.1)} />
              <ellipse cx={bx} cy={qY - r * 2.4} rx={r} ry={r * 0.4} fill={tone("#4a4440", 0.1)} />
            </g>
          );
        })}
        <clipPath id={`${id}-tent`}>
          <path d={`M${x0} ${ey} L${peak} ${ty} L${W * 1.05} ${ty + H * 0.01} L${W * 1.05} ${ey}Z`} />
        </clipPath>
        <linearGradient id={`${id}-tin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone(SP.woodDk, 0.05)} />
          <stop offset="1" stopColor={tone(night ? "#a2652c" : SP.wood, 0.15)} />
        </linearGradient>
        <rect x={x0} y={ey} width={W - x0 + 10} height={tb - ey} fill={`url(#${id}-tin)`} />
        {night && <ellipse cx={(x0 + W) / 2 + W * 0.03} cy={(ey + tb) / 2} rx={(W - x0) * 0.7} ry={(tb - ey) * 0.5} fill={`url(#${id}-tglow)`} />}
        <rect x={x0 + (W - x0) * 0.2} y={tb - (tb - ey) * 0.38} width={(W - x0) * 0.9} height={(tb - ey) * 0.2} fill={tone(SP.cream, 0.1)} />
        <rect x={x0 + (W - x0) * 0.2} y={tb - (tb - ey) * 0.38} width={(W - x0) * 0.9} height={(tb - ey) * 0.03} fill={tone(SP.teal, 0.1)} />
        <line x1={x0 + (W - x0) * 0.6} y1={ey} x2={x0 + (W - x0) * 0.6} y2={ey + (tb - ey) * 0.18} stroke={tone(SP.ink, 0.1)} strokeWidth={2} />
        <circle cx={x0 + (W - x0) * 0.6} cy={ey + (tb - ey) * 0.21} r={W * 0.007} fill={night ? "#ffd27a" : tone(SP.ochre, 0.1)} />
        <path d={`M${x0} ${ey} L${x0 + (W - x0) * 0.32} ${ey} Q${x0 + (W - x0) * 0.08} ${(ey + tb) / 2} ${x0 + W * 0.012} ${tb - (tb - ey) * 0.35} L${x0} ${tb - (tb - ey) * 0.35}Z`} fill={tone(SP.cream, 0.05)} />
        <path d={`M${x0 + (W - x0) * 0.16} ${ey} Q${x0 + (W - x0) * 0.05} ${(ey + tb) / 2} ${x0 + W * 0.008} ${tb - (tb - ey) * 0.35}`} fill="none" stroke={tone(SP.brick, 0.05)} strokeWidth={W * 0.009} />
        <g clipPath={`url(#${id}-tent)`}>
          {Array.from({ length: 12 }, (_, i) => <rect key={i} x={x0 + i * W * 0.022} y={ty - 10} width={W * 0.022} height={ey - ty + 20} fill={tone(i % 2 ? SP.cream : SP.brick, 0.05)} />)}
          <rect x={x0} y={ty} width={W} height={ey - ty} fill={`url(#${id}-sea)`} opacity={0.12} />
        </g>
        {Array.from({ length: 9 }, (_, i) => {
          const sw = (W - x0) / 6, sx = x0 + i * sw;
          return <path key={i} d={`M${sx} ${ey - 2} L${sx + sw} ${ey - 2} Q${sx + sw / 2} ${ey + sw * 0.8} ${sx} ${ey - 2}Z`} fill={tone(i % 2 ? SP.ochre : SP.cream, 0.05)} />;
        })}
        <rect x={x0 + W * 0.006} y={ey} width={W * 0.008} height={tb - ey} fill={tone(SP.wood, 0)} />
        <line x1={peak} y1={ty} x2={peak} y2={ty - H * 0.07} stroke={tone(SP.woodDk, 0)} strokeWidth={W * 0.003} />
        <path d={`M${peak} ${ty - H * 0.07} L${peak - W * 0.05} ${ty - H * 0.058} L${peak} ${ty - H * 0.046}Z`} fill={tone(SP.brick, 0)} />
      </Layer>
      <Layer {...L} depth={0.85} filter={`${id}-near`}>
        <Bunting c={c} a={[-W * 0.02, H * 0.02]} b={[peak, ty - H * 0.04]} sag={H * (portrait ? 0.1 : 0.16)} n={portrait ? 11 : 19} size={H * (portrait ? 0.022 : 0.034)} seed={0} />
        <Bunting c={c} a={[-W * 0.02, H * (portrait ? 0.13 : 0.2)]} b={[W * 0.3, -H * 0.01]} sag={H * 0.06} n={portrait ? 5 : 7} size={H * (portrait ? 0.02 : 0.03)} seed={1} />
      </Layer>
    </>
  );
}

function QuayFront({ c }: { c: C }) {
  const { W, H, floorY, tone, portrait } = c;
  const by = floorY + H * 0.05, r = H * (portrait ? 0.03 : 0.045);
  const bxs = [W * 0.04, W * 0.96];
  const rope = `M${bxs[0] + r * 0.4} ${by - r * 1.6} Q${W * 0.5} ${by + H * 0.07} ${bxs[1] - r * 0.4} ${by - r * 1.6}`;
  return (
    <>
      <rect x={-10} y={H * 0.975} width={W + 20} height={H * 0.03} fill={tone(SP.stoneDk, 0)} opacity={0.7} />
      {bxs.map((x) => (
        <g key={x}>
          <ellipse cx={x + r * 0.5} cy={by + r * 0.1} rx={r * 1.4} ry={r * 0.35} fill={SP.ink} opacity={0.3} />
          <path d={`M${x - r * 0.7} ${by} L${x - r * 0.55} ${by - r * 1.9} Q${x} ${by - r * 1.6} ${x + r * 0.55} ${by - r * 1.9} L${x + r * 0.7} ${by}Z`} fill={tone("#2f2b2a", 0)} />
          <ellipse cx={x} cy={by - r * 2} rx={r} ry={r * 0.38} fill={tone("#3d3735", 0)} />
          <ellipse cx={x - r * 0.3} cy={by - r * 2.05} rx={r * 0.5} ry={r * 0.14} fill={tone(SP.stone, 0)} opacity={0.35} />
          <rect x={x - r * 0.45} y={by - r * 1.7} width={r * 0.25} height={r * 1.5} fill={tone(SP.stone, 0)} opacity={0.25} />
        </g>
      ))}
      <path d={rope} fill="none" stroke={tone(SP.wood, 0)} strokeWidth={H * 0.014} strokeLinecap="round" />
      <path d={rope} fill="none" stroke={tone(SP.woodDk, 0)} strokeWidth={H * 0.014} strokeDasharray={`${H * 0.003} ${H * 0.009}`} opacity={0.5} />
      <path d={rope} transform={`translate(0 ${-H * 0.003})`} fill="none" stroke={tone(SP.sand, 0)} strokeWidth={H * 0.003} opacity={0.6} />
      {[1, 0.75, 0.5].map((k, i) => (
        <ellipse key={i} cx={W * (portrait ? 0.82 : 0.86)} cy={H * 0.965} rx={W * (portrait ? 0.09 : 0.055) * k} ry={H * 0.018 * k} fill="none" stroke={tone(i % 2 ? SP.sand : SP.wood, 0)} strokeWidth={H * 0.009} />
      ))}
      {portrait && <Crates c={c} x={-W * 0.02} y={H * 0.985} u={W * 0.28} />}
    </>
  );
}

/** Foreground cargo: a crate stack with a striped cloth draped over it and a barrel beside it; (x, y) = bottom left, u = crate width. */
function Crates({ c, x, y, u }: { c: C; x: number; y: number; u: number }) {
  const T = (col: string) => c.tone(col, 0);
  const cloth = c.flags[1 % c.flags.length];
  return (
    <g>
      <ellipse cx={x + u * 0.8} cy={y} rx={u * 0.95} ry={u * 0.06} fill={SP.ink} opacity={0.3} />
      {[[0, 0.62, 1, 0.62], [0.2, 0.42, 0.64, 1.04]].map(([dx, h, w, top], i) => (
        <g key={i}>
          <rect x={x + dx * u} y={y - top * u} width={w * u} height={h * u} fill={T(i ? SP.sandDk : SP.wood)} />
          {[0.33, 0.66].map((v) => <line key={v} x1={x + dx * u} y1={y - (top - h * v) * u} x2={x + (dx + w) * u} y2={y - (top - h * v) * u} stroke={T(SP.woodDk)} strokeWidth={u * 0.012} opacity={0.6} />)}
          <line x1={x + dx * u} y1={y - top * u} x2={x + (dx + w) * u} y2={y - (top - h) * u} stroke={T(SP.woodDk)} strokeWidth={u * 0.045} opacity={0.5} />
          <rect x={x + dx * u} y={y - top * u} width={w * u} height={u * 0.025} fill={T(SP.ochreLt)} opacity={0.5} />
        </g>
      ))}
      {cloth.map((col, j) => {
        const a = x + u * (0.45 + j * 0.1);
        return <path key={j} d={`M${a} ${y - 1.05 * u} l${u * 0.1} 0 q${-u * 0.04} ${u * 0.2} ${u * 0.03} ${u * 0.4} l${-u * 0.1} 0 q${-u * 0.07} ${-u * 0.2} ${-u * 0.03} ${-u * 0.4}Z`} fill={T(col)} />;
      })}
      <rect x={x + 1.05 * u} y={y - 0.56 * u} width={0.42 * u} height={0.56 * u} rx={0.14 * u} fill={T(SP.wood)} />
      {[0.14, 0.4].map((v) => <rect key={v} x={x + 1.05 * u} y={y - (0.56 - v) * u} width={0.42 * u} height={u * 0.03} fill={T("#3a3230")} />)}
      <rect x={x + 1.12 * u} y={y - 0.52 * u} width={0.07 * u} height={0.46 * u} fill={T(SP.ochreLt)} opacity={0.35} />
    </g>
  );
}

// ---------------------------------------------------------------- street

/** One-point street perspective: P(X lateral, Y height, z depth) → screen; f = 1 / (1 + z), eye on the horizon `hz`. */
type Street = { hz: number; XW: number; XK: number; Hs: number; bz: number; zF: number; P: (X: number, Y: number, z: number) => number[] };
function street(c: C): Street {
  const { W, H, portrait, floorY } = c;
  const hz = H * (portrait ? 0.47 : 0.5), G = H - hz, fc = (floorY - hz) / G;
  const Hs = (1.45 * (portrait ? 0.3 : 0.42) * H) / fc; // storey height, world px at the picture plane
  const XW = (0.43 * W) / fc; // facades sit just outside the cast at the cast's depth
  return { hz, XW, XK: XW * 0.8, Hs, bz: (0.45 * Hs) / (Math.max(W, H) * 0.9), zF: 12, P: (X, Y, z) => [W / 2 + X / (1 + z), hz + (G - Y) / (1 + z)] };
}

const LEFT = [SP.brick, SP.ochre, SP.cream, SP.teal, SP.sand, SP.brick, SP.tealLt];
const RIGHT = [SP.ochre, SP.teal, SP.brick, SP.sand, SP.cream, SP.tealLt, SP.brick];

/** One period house on side s (−1 left, +1 right) from depth z0, `nb` bays deep, `n` storeys. */
function Facade({ c, g, s, z0, nb, n, k }: { c: C; g: Street; s: number; z0: number; nb: number; n: number; k: number }) {
  const { tone, night } = c;
  const { P, Hs, bz } = g;
  const X = s * g.XW, z1 = z0 + nb * bz, col = (s < 0 ? LEFT : RIGHT)[k % 7];
  const d = Math.min(1, Math.max(0, (z0 + z1) / 2 / g.zF) * 1.15);
  const T = (cc: string) => tone(s < 0 ? mix(cc, SP.ink, 0.22) : cc, d);
  const q = (Xa: number, za: number, zb: number, Ya: number, Yb: number) => pts([P(Xa, Ya, za), P(Xa, Ya, zb), P(Xa, Yb, zb), P(Xa, Yb, za)]);
  const top = Hs * (0.15 + n), pr = 0.16 * Hs;
  const shut = col === SP.teal || col === SP.tealLt ? SP.wood : SP.tealDk;
  // End face toward the viewer: shows wherever this house rises above its nearer neighbour (nearer houses overdraw it).
  const [ea, eTop] = P(X, top, z0), [eb, eBot] = P(X + s * 3 * Hs, 0, z0);
  const out: ReactNode[] = [
    <rect key="end" x={Math.min(ea, eb)} y={eTop} width={Math.abs(eb - ea)} height={eBot - eTop} fill={T(mix(col, SP.ink, 0.32))} />,
    <rect key="endc" x={Math.min(ea, eb)} y={eTop} width={Math.abs(eb - ea)} height={0.07 * Hs / (1 + z0)} fill={T(SP.cream)} />,
    <polygon key="wall" points={q(X, z0, z1, 0, top)} fill={T(col)} />,
    <polygon key="sh" points={q(X, z0, z1, 0, top)} fill={`url(#${c.id}-wsh)`} />,
    <polygon key="base" points={q(X, z0, z1, 0, 0.12 * Hs)} fill={T(SP.stoneDk)} />,
  ];
  for (let j = 0; j < nb; j++) {
    const zb = z0 + j * bz, lit = (i: number) => night && rnd(k * 17 + j * 5 + i + s) > 0.55;
    if ((j + k) % 2 === 0) {
      out.push(
        <polygon key={`d${j}`} points={q(X, zb + 0.3 * bz, zb + 0.7 * bz, 0.12 * Hs, 0.8 * Hs)} fill={T(SP.cream)} />,
        <polygon key={`dd${j}`} points={q(X, zb + 0.34 * bz, zb + 0.66 * bz, 0.12 * Hs, 0.66 * Hs)} fill={lit(9) ? "#f2b85e" : T(k % 2 ? SP.woodDk : SP.tealDk)} />,
      );
    } else {
      out.push(
        <polygon key={`d${j}`} points={q(X, zb + 0.14 * bz, zb + 0.86 * bz, 0.2 * Hs, 0.78 * Hs)} fill={T(SP.cream)} />,
        <polygon key={`dd${j}`} points={q(X, zb + 0.18 * bz, zb + 0.82 * bz, 0.24 * Hs, 0.74 * Hs)} fill={lit(9) ? "#ffd27e" : T(mix(SP.tealDk, SP.ink, 0.3))} />,
      );
    }
    for (let i = 1; i < n; i++) {
      const y0 = Hs * (0.15 + i), wa = zb + 0.3 * bz, wb = zb + 0.7 * bz;
      out.push(
        <polygon key={`f${j}-${i}`} points={q(X, wa - 0.05 * bz, wb + 0.05 * bz, y0 + 0.17 * Hs, y0 + 0.82 * Hs)} fill={T(SP.cream)} />,
        <polygon key={`w${j}-${i}`} points={q(X, wa, wb, y0 + 0.2 * Hs, y0 + 0.78 * Hs)} fill={lit(i) ? "#ffd27e" : T(mix(SP.tealDk, SP.ink, 0.35))} />,
        <polygon key={`g${j}-${i}`} points={q(X, wa, wb, y0 + 0.6 * Hs, y0 + 0.78 * Hs)} fill={lit(i) ? "#fff0c0" : T(SP.tealLt)} opacity={0.35} />,
        <polygon key={`sa${j}-${i}`} points={q(X, wa - 0.2 * bz, wa - 0.06 * bz, y0 + 0.2 * Hs, y0 + 0.78 * Hs)} fill={T(shut)} />,
        <polygon key={`sb${j}-${i}`} points={q(X, wb + 0.06 * bz, wb + 0.2 * bz, y0 + 0.2 * Hs, y0 + 0.78 * Hs)} fill={T(shut)} />,
      );
      if (i === 1 && k % 2 === 0 && z0 < 5) {
        const yb = y0 + 0.16 * Hs, ba = wa - 0.25 * bz, bb = wb + 0.25 * bz, Xp = X - s * pr;
        out.push(
          <polygon key={`b${j}`} points={pts([P(X, yb, ba), P(X, yb, bb), P(Xp, yb, bb), P(Xp, yb, ba)])} fill={T(SP.stoneDk)} />,
          <path key={`r${j}`} d={`M${pts([P(X, yb + 0.32 * Hs, ba), P(Xp, yb + 0.32 * Hs, ba), P(Xp, yb + 0.32 * Hs, bb), P(X, yb + 0.32 * Hs, bb)]).replace(/ /g, " L")}${[0.2, 0.4, 0.6, 0.8].map((u) => `M${P(Xp, yb, ba + (bb - ba) * u).join(" ")} L${P(Xp, yb + 0.32 * Hs, ba + (bb - ba) * u).join(" ")}`).join("")}`} fill="none" stroke={T(SP.ink)} strokeWidth={Math.max(1, 5 / (1 + zb))} />,
        );
      }
    }
    if (k % 3 === 1) {
      const za = zb + 0.08 * bz, zbb = zb + 0.92 * bz;
      for (let u = 0; u < 6; u++) {
        const a = za + ((zbb - za) * u) / 6, b = za + ((zbb - za) * (u + 1)) / 6;
        out.push(<polygon key={`a${j}-${u}`} points={pts([P(X, 0.98 * Hs, a), P(X, 0.98 * Hs, b), P(X - s * 0.4 * Hs, 0.72 * Hs, b), P(X - s * 0.4 * Hs, 0.72 * Hs, a)])} fill={T(u % 2 ? SP.cream : k % 2 ? SP.teal : SP.brick)} />);
      }
    }
  }
  for (let i = 1; i < n; i++) out.push(<polygon key={`c${i}`} points={q(X, z0, z1, Hs * (0.15 + i) - 0.03 * Hs, Hs * (0.15 + i) + 0.02 * Hs)} fill={T(SP.cream)} opacity={0.7} />);
  out.push(
    <polygon key="cor" points={pts([P(X, top - 0.1 * Hs, z0), P(X, top - 0.1 * Hs, z1), P(X - s * 0.08 * Hs, top, z1), P(X - s * 0.08 * Hs, top, z0)])} fill={T(mix(col, SP.ink, 0.45))} />,
    <polygon key="cor2" points={pts([P(X - s * 0.08 * Hs, top, z0), P(X - s * 0.08 * Hs, top, z1), P(X - s * 0.08 * Hs, top + 0.07 * Hs, z1), P(X - s * 0.08 * Hs, top + 0.07 * Hs, z0)])} fill={T(SP.cream)} />,
    <polygon key="pil" points={q(X, z0, z0 + 0.08 * bz, 0, top)} fill={T(mix(col, SP.cream, 0.35))} />,
  );
  return <g>{out}</g>;
}

function StreetBack({ c, push }: { c: C; push: number }) {
  const { W, H, portrait, tone, id, night, mood } = c;
  const g = street(c);
  const { P, hz, XW, XK, Hs, bz, zF } = g;
  const L = { W, H, push };
  // Houses along both sides, from just behind the picture plane to the far end.
  const houses: { s: number; z0: number; nb: number; n: number; k: number }[] = [];
  [-1, 1].forEach((s) => {
    for (let z = -2 * bz, k = s > 0 ? 1 : 0; z < zF; k++) {
      const nb = 2 + Math.floor(rnd(k * 7 + s) * 2.5);
      houses.push({ s, z0: z, nb, n: 2 + (rnd(k * 3 + s * 5) > 0.35 ? 1 : 0), k });
      z += nb * bz;
    }
  });
  const nearH = houses.filter((h) => h.z0 < 2.5).reverse(), farH = houses.filter((h) => h.z0 >= 2.5).reverse();
  const cob: ReactNode[] = [];
  const sX = Hs * (portrait ? 0.075 : 0.1), dz = (sX * 0.8) / (Math.max(W, H) * 0.9);
  for (let r = 0, z = -0.15; z < 5; r++, z += dz * (1 + z * 0.3)) {
    const f = 1 / (1 + z), ry = 0.45 * (H - hz) * f * f * dz;
    for (let X = -XK + ((r % 2) * sX) / 2; X < XK; X += sX) {
      const [x, y] = P(X + (rnd(r * 7 + X) - 0.5) * sX * 0.25, 0, z), v = rnd(r * 13 + X);
      cob.push(<ellipse key={`${r}-${X}`} cx={x} cy={y} rx={sX * (0.32 + v * 0.12) * f} ry={ry * (0.8 + v * 0.3)} fill={tone([SP.stone, SP.sand, SP.stoneDk, SP.ochreLt][Math.floor(v * 4)], z / 6)} opacity={0.5} />);
    }
  }
  const ground = (Xa: number, Xb: number) => pts([P(Xa, 0, -0.3), P(Xa, 0, zF), P(Xb, 0, zF), P(Xb, 0, -0.3)]);
  const lamps = [0.15, 1.5, 3.2].flatMap((z, i) => [-1, 1].map((s) => ({ z: z + (s > 0 ? bz : 0), X: s * (XK + (XW - XK) * 0.3), i })));
  const lamp = ({ z, X, i }: { z: number; X: number; i: number }) => {
    const f = 1 / (1 + z), [bx, by] = P(X, 0, z), [lx, ly] = P(X, 1.05 * Hs, z), lw = 0.1 * Hs * f;
    return (
      <g key={`${X}-${i}`}>
        {night && <ellipse cx={bx} cy={by} rx={Hs * 0.7 * f} ry={Hs * 0.16 * f} fill={`url(#${id}-glow)`} opacity={0.7} />}
        <line x1={bx} y1={by} x2={lx} y2={ly} stroke={tone("#2d2a2c", z / zF)} strokeWidth={Math.max(1.5, 0.025 * Hs * f)} />
        <rect x={bx - lw * 0.25} y={by - 0.12 * Hs * f} width={lw * 0.5} height={0.12 * Hs * f} fill={tone("#2d2a2c", z / zF)} />
        <path d={`M${lx - lw * 0.5} ${ly} L${lx + lw * 0.5} ${ly} L${lx + lw * 0.65} ${ly - lw * 1.3} L${lx - lw * 0.65} ${ly - lw * 1.3}Z`} fill={night ? "#ffe2a0" : tone(SP.ochreLt, z / zF)} opacity={0.9} />
        <path d={`M${lx - lw * 0.8} ${ly - lw * 1.3} L${lx + lw * 0.8} ${ly - lw * 1.3} L${lx} ${ly - lw * 1.9}Z`} fill={tone("#2d2a2c", z / zF)} />
        {night && <circle cx={lx} cy={ly - lw * 0.7} r={lw * 3} fill={`url(#${id}-glow)`} />}
      </g>
    );
  };
  const crowd = Array.from({ length: portrait ? 50 : 70 }, (_, i) => ({ X: (rnd(i * 3) * 2 - 1) * XW * 0.92, z: zF * (0.42 + rnd(i * 3 + 1) * 0.52), i })).sort((a, b) => b.z - a.z);
  const ph = Hs * 0.6, fx = [-XW * 1.05, XW * 1.05];
  const [ex0, ey0] = P(-XW, 0, zF), [ex1] = P(XW, 0, zF), fe = 1 / (1 + zF);
  return (
    <>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor="#ffe2a0" stopOpacity={0.75} />
        <stop offset="1" stopColor="#ffb84a" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-wsh`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff2d8" stopOpacity={night ? 0 : 0.12} />
        <stop offset="0.6" stopColor={SP.ink} stopOpacity={0} />
        <stop offset="1" stopColor={SP.ink} stopOpacity={0.3} />
      </linearGradient>
      <Layer {...L} depth={0}>
        <Sky W={W} h={hz + 10} mood={mood} id={id} />
        {night && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <circle key={i} cx={W * (0.3 + rnd(i) * 0.4)} cy={rnd(i + 20) * hz * 0.5} r={1.5 + rnd(i + 40) * 1.5} fill="#e8eef5" opacity={0.7} />)}
      </Layer>
      <Layer {...L} depth={0.1} filter={`${id}-far`}>
        <rect x={ex0} y={ey0 - 3.2 * Hs * fe} width={ex1 - ex0} height={3.2 * Hs * fe + 2} fill={tone(SP.ochreLt, 0.85)} />
        <rect x={W / 2 - 0.35 * Hs * fe} y={ey0 - 4.6 * Hs * fe} width={0.7 * Hs * fe} height={1.5 * Hs * fe} fill={tone(SP.cream, 0.85)} />
        <path d={`M${W / 2 - 0.4 * Hs * fe} ${ey0 - 4.6 * Hs * fe} a${0.4 * Hs * fe} ${0.45 * Hs * fe} 0 0 1 ${0.8 * Hs * fe} 0Z`} fill={tone(SP.teal, 0.85)} />
        {Array.from({ length: 21 }, (_, i) => {
          const cx = ex0 + ((ex1 - ex0) * ((i % 7) + 0.5)) / 7, cy = ey0 - Hs * fe * (0.55 + Math.floor(i / 7) * 0.75);
          return <rect key={i} x={cx - 0.08 * Hs * fe} y={cy - 0.2 * Hs * fe} width={0.16 * Hs * fe} height={0.35 * Hs * fe} fill={night && rnd(i) > 0.4 ? "#f2c070" : tone(SP.tealDk, 0.85)} />;
        })}
        <rect x={ex0} y={ey0 - 3.2 * Hs * fe} width={ex1 - ex0} height={0.15 * Hs * fe} fill={tone(SP.cream, 0.85)} />
        <rect x={ex0} y={ey0 - 0.9 * Hs * fe} width={ex1 - ex0} height={0.9 * Hs * fe} fill={tone(SP.stoneDk, 0.8)} opacity={0.5} />
      </Layer>
      <Layer {...L} depth={0.5} filter={`${id}-mid`}>
        <linearGradient id={`${id}-road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone(SP.stone, 0.9)} />
          <stop offset="1" stopColor={tone(mix(SP.stoneDk, SP.sandDk, 0.4), 0)} />
        </linearGradient>
        <rect x={-W * 0.1} y={ey0} width={W * 1.2} height={H - ey0 + 10} fill={`url(#${id}-road)`} />
        {fx.map((X, i) => <polygon key={i} points={ground(X, X > 0 ? XK : -XK)} fill={tone(SP.stone, 0.2)} opacity={0.8} />)}
        {[-XK, XK].map((X) => <polygon key={X} points={pts([P(X, 0, -0.3), P(X, 0, zF), P(X, 0.04 * Hs, zF), P(X, 0.04 * Hs, -0.3)])} fill={tone(SP.stoneDk, 0.1)} />)}
        {cob}
        {!night && <polygon points={pts([P(-XW, 0, -0.3), P(-XW, 0, zF), P(-XW * 0.4, 0, zF), P(-XW * 0.4, 0, -0.3)])} fill={SP.ink} opacity={c.fog ? 0.05 : 0.13} />}
      </Layer>
      <Layer {...L} depth={0.3} filter={`${id}-mid`}>
        {farH.map((h) => <Facade key={`${h.s}-${h.k}`} c={c} g={g} {...h} />)}
        {crowd.map(({ X, z, i }) => {
          const f = 1 / (1 + z), [x, y] = P(X, 0, z), h = ph * f * (0.85 + rnd(i) * 0.3), d = 0.55 + (z / zF) * 0.4;
          const col = [SP.brick, SP.teal, SP.ochre, SP.cream, SP.tealDk, SP.brickDk][i % 6];
          return (
            <g key={i}>
              <rect x={x - h * 0.17} y={y - h * 0.72} width={h * 0.34} height={h * 0.72} rx={h * 0.12} fill={tone(col, d)} />
              <circle cx={x} cy={y - h * 0.82} r={h * 0.13} fill={tone(i % 3 ? SP.sandDk : SP.ink, d)} />
              {i % 5 === 0 && <rect x={x + h * 0.1} y={y - h * 1.25} width={h * 0.22} height={h * 0.15} fill={tone(c.flags[i % c.flags.length][0], d)} />}
            </g>
          );
        })}
        {lamps.filter((l) => l.z > 2).map(lamp)}
      </Layer>
      <Layer {...L} depth={0.7} filter={`${id}-near`}>
        {nearH.map((h) => <Facade key={`${h.s}-${h.k}`} c={c} g={g} {...h} />)}
        {lamps.filter((l) => l.z <= 2).map(lamp)}
      </Layer>
      <Layer {...L} depth={0.85} filter={`${id}-near`}>
        {[0.5, 1.4, 2.8].map((z, i) => {
          const f = 1 / (1 + z), yt = H * (portrait ? [0.07, 0.14, 0.19] : [0.05, 0.12, 0.18])[i], Y = H - hz - (yt - hz) / f;
          return <Bunting key={z} c={{ ...c, tone: (cc, dd) => tone(cc, dd + z / zF) }} a={P(-XW, Y, z)} b={P(XW, Y, z)} sag={(portrait ? 0.2 : 0.3) * Hs * f} n={[17, 13, 11][i]} size={(portrait ? 0.035 : 0.05) * H * f * 1.4} seed={i} />;
        })}
      </Layer>
    </>
  );
}

function StreetFront({ c }: { c: C }) {
  const { W, H, floorY, portrait, tone, night } = c;
  const u = portrait ? W * 0.26 : W * 0.085, r = portrait ? W * 0.11 : W * 0.042;
  const wx = W - r * 1.4, wy = portrait ? H * 0.9 : floorY + H * 0.035;
  return (
    <>
      <linearGradient id={`${c.id}-fg`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SP.ink} stopOpacity={0} />
        <stop offset="1" stopColor={SP.ink} stopOpacity={night ? 0.4 : 0.25} />
      </linearGradient>
      <rect x={-10} y={floorY + H * 0.02} width={W + 20} height={H - floorY} fill={`url(#${c.id}-fg)`} />
      <Crates c={c} x={-u * 0.12} y={portrait ? H * 0.985 : floorY + H * 0.07} u={u} />
      {[0, 1].map((i) => (
        <ellipse key={i} cx={wx - r * (1.3 - i * 0.7)} cy={wy + r * (0.55 - i * 0.12)} rx={r * 0.55} ry={r * 0.42} fill={tone(i ? SP.sand : SP.sandDk, 0)} />
      ))}
      <circle cx={wx} cy={wy} r={r} fill="none" stroke={tone(SP.woodDk, 0)} strokeWidth={r * 0.14} />
      {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={wx} y1={wy} x2={wx + r * Math.cos((i * Math.PI) / 3 + 0.3)} y2={wy + r * Math.sin((i * Math.PI) / 3 + 0.3)} stroke={tone(SP.wood, 0)} strokeWidth={r * 0.07} />)}
      <circle cx={wx} cy={wy} r={r * 0.16} fill={tone(SP.woodDk, 0)} />
      <path d={`M${wx - r * 0.95} ${wy - r * 0.35} a${r} ${r} 0 0 1 ${r * 0.6} ${-r * 0.6}`} fill="none" stroke={tone(SP.ochreLt, 0)} strokeWidth={r * 0.05} opacity={0.6} />
    </>
  );
}

// ---------------------------------------------------------------- set

function Back(p: SetProps) {
  const c = ctx(p);
  const push = p.push ?? 0;
  return (
    <svg width={c.W} height={c.H} style={{ position: "absolute", inset: 0 }}>
      <SetDefs id={c.id} />
      {c.variant === "street" ? <StreetBack c={c} push={push} /> : <QuayBack c={c} t={p.t} push={push} />}
    </svg>
  );
}

function Front(p: SetProps) {
  const c = ctx(p);
  return (
    <svg width={c.W} height={c.H} style={{ position: "absolute", inset: 0 }}>
      <SetDefs id={`${c.id}-f`} />
      <Layer W={c.W} H={c.H} push={p.push ?? 0} depth={1} filter={`${c.id}-f-near`}>
        {c.variant === "street" ? <StreetFront c={c} /> : <QuayFront c={c} />}
      </Layer>
      <MoodGrade W={c.W} H={c.H} t={p.t} mood={c.mood as Mood} />
    </svg>
  );
}

export const SetStreet: SetDef = { Back, Front, stage: (W, H) => stageFor(W, H) };
