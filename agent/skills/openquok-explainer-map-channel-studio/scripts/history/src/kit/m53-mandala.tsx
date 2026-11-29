// m53 Mandala kit (sphere of influence): a parchment-and-ink influence map with no hard borders. Capitals radiate soft
// watercolour halos sized by power at that moment, with ripples that thin out with distance; vassals send tribute
// threads that draw on the spoken word; where two halos overlap a two-colour hatch marks the shared zone and a town
// paying both overlords blinks between their colours; in the finale a surveyor's net draws and the modern border
// "snaps" down. Long-form chrome: hook title, year cartouche, legend, karaoke captions, chapter card (with re-hook
// line and chapter stepper) and recap card. Everything readable is drawn in SCREEN px at constant size.
import type React from "react";
import { backOut, clamp01, ease, easeOut, lerp, lineD, partial, rand, typed, type P2 } from "./core";
import { F } from "./fonts";

// ---------------------------------------------------------------- palette + type
export const INK = {
  sea: "#E2CC9C",
  seaDeep: "#CDB27C",
  seaLine: "#8A6B44",
  land: "#F4E7C7",
  landHi: "#FBF3DC",
  coast: "#4A3424",
  river: "#5E7C88",
  ink: "#33241A",
  inkSoft: "#7A6146",
  paper: "#FBF3DC",
  card: "#2E2017",
  gold: "#D7A33A",
  red: "#A8321F",
  survey: "#B0412A",
} as const;
export const FONT = {
  title: F("Charmonman"),
  label: F("DM Sans"),
  body: F("DM Sans"),
  num: F("IBM Plex Sans"),
};
const NS = { vectorEffect: "non-scaling-stroke" as const };

/** Fade in over [a, a + r] and out over [b - r, b]: like core win() but always fades out at b (no stay-on rule). */
export const span = (t: number, a: number, b: number, r = 0.4) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

// ---------------------------------------------------------------- paper
/** Parchment ground: warm gradient, static mottle and fibre, burnt vignette. Sits under the map plane. */
export function Parchment({ W, H }: { W: number; H: number }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="m53-sea" cx="50%" cy="46%" r="75%">
          <stop offset="0" stopColor="#EAD7AB" />
          <stop offset="0.7" stopColor={INK.sea} />
          <stop offset="1" stopColor={INK.seaDeep} />
        </radialGradient>
        <filter id="m53-mottle" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves={3} seed={11} />
          <feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0 0.16  0 0 0 0.9 -0.28" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#m53-sea)" />
      <rect width={W} height={H} filter="url(#m53-mottle)" opacity={0.55} />
    </svg>
  );
}

/** Burnt edges + fibre grain over everything (static on purpose: animated grain eats bitrate). */
export function PaperTop({ W, H }: { W: number; H: number }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="m53-burn" cx="50%" cy="50%" r="72%">
          <stop offset="0.62" stopColor="#5A3A1C" stopOpacity={0} />
          <stop offset="0.9" stopColor="#5A3A1C" stopOpacity={0.22} />
          <stop offset="1" stopColor="#3A2412" stopOpacity={0.5} />
        </radialGradient>
        <filter id="m53-fibre" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.06" numOctaves={2} seed={5} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#m53-burn)" />
      <rect width={W} height={H} filter="url(#m53-fibre)" opacity={0.07} style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}

/** Plane-space land: engraved water-lines around every coast, paper fill, double ink coast, rivers, lakes. */
export function LandPlate({ land, rivers, lakes, op = 1 }: { land: string; rivers: { d: string; w: number }[]; lakes: string; op?: number }) {
  return (
    <g opacity={op}>
      {[34, 22, 13, 6].map((w, i) => (
        <path key={w} d={land} fill="none" stroke={INK.seaLine} strokeWidth={w} strokeOpacity={[0.06, 0.09, 0.13, 0.2][i]} strokeLinejoin="round" {...NS} />
      ))}
      <path d={land} fill={INK.land} stroke={INK.coast} strokeWidth={1.7} strokeLinejoin="round" {...NS} />
      {rivers.map((r, i) => (
        <path key={i} d={r.d} fill="none" stroke={INK.river} strokeWidth={r.w} strokeOpacity={0.8} strokeLinecap="round" strokeLinejoin="round" {...NS} />
      ))}
      <path d={lakes} fill="#C9D4CB" stroke={INK.river} strokeWidth={1} {...NS} />
    </g>
  );
}

/** Old-map hill strokes (screen px) at the given screen points. */
export function Hills({ pts, op = 1 }: { pts: P2[]; op?: number }) {
  return (
    <g opacity={op}>
      {pts.map(([x, y], i) => {
        const s = 0.8 + rand(i * 3.3) * 0.5;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})`}>
            <path d="M-11 5 Q-4 -9 0 -9 Q4 -9 11 5" fill="none" stroke={INK.inkSoft} strokeWidth={1.6} strokeLinecap="round" />
            <path d="M1 -7 Q5 -4 8 3" fill="none" stroke={INK.inkSoft} strokeWidth={3.2} strokeOpacity={0.35} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------- halos
/** Filter + hatch defs every halo layer needs; put once inside the halo <svg>. */
export function HaloDefs({ t }: { t: number }) {
  return (
    <defs>
      <filter id="m53-wash" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves={2} seed={7} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={34} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <pattern id="m53-dots" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform={`translate(${(t * 3) % 7} 0)`}>
        <circle cx={3.5} cy={3.5} r={0.9} fill={INK.ink} opacity={0.35} />
      </pattern>
    </defs>
  );
}

export type HaloSpec = { id: string; x: number; y: number; r: number; color: string; op: number };

/**
 * One power halo: watercolour wash that fades with distance, a pooled edge, and ripples that drift outward and thin
 * out (power radiating and weakening). `pulse` (0..1) flashes a ring when tribute arrives or the halo swells.
 */
export function Halo({ h, t, pulse = 0, ripples = 4 }: { h: HaloSpec; t: number; pulse?: number; ripples?: number }) {
  if (h.op <= 0 || h.r < 1) return null;
  const phase = (t * 0.16 + rand(h.id.length * 7.1)) % 1;
  return (
    <g opacity={h.op}>
      <defs>
        <radialGradient id={`m53-g-${h.id}`}>
          <stop offset="0" stopColor={h.color} stopOpacity={0.62} />
          <stop offset="0.3" stopColor={h.color} stopOpacity={0.44} />
          <stop offset="0.68" stopColor={h.color} stopOpacity={0.2} />
          <stop offset="0.92" stopColor={h.color} stopOpacity={0.07} />
          <stop offset="1" stopColor={h.color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g filter="url(#m53-wash)" style={{ mixBlendMode: "multiply" }}>
        <circle cx={h.x} cy={h.y} r={h.r} fill={`url(#m53-g-${h.id})`} />
        <circle cx={h.x} cy={h.y} r={h.r * 0.9} fill="none" stroke={h.color} strokeWidth={h.r * 0.05} strokeOpacity={0.1} />
      </g>
      {Array.from({ length: ripples }, (_, i) => {
        const u = (i + phase) / ripples;
        const fade = Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.75);
        return <circle key={i} cx={h.x} cy={h.y} r={h.r * u} fill="none" stroke={h.color} strokeWidth={lerp(2.6, 0.8, u)} strokeOpacity={0.7 * fade} strokeDasharray={u > 0.55 ? "2 7" : undefined} />;
      })}
      {pulse > 0 && <circle cx={h.x} cy={h.y} r={h.r * (0.35 + 0.75 * pulse)} fill="none" stroke={h.color} strokeWidth={6 * (1 - pulse)} strokeOpacity={0.9 * (1 - pulse)} />}
    </g>
  );
}

/** Two-colour hatch where halos a and b overlap (the shared, "two skies" zone). */
export function Lens({ a, b, op, t, id }: { a: HaloSpec; b: HaloSpec; op: number; t: number; id: string }) {
  if (op <= 0) return null;
  const P = 18;
  return (
    <g opacity={op}>
      <defs>
        <clipPath id={`m53-lc-${id}`}>
          <circle cx={a.x} cy={a.y} r={a.r * 0.96} />
        </clipPath>
        <pattern id={`m53-lp-${id}`} width={P} height={P} patternUnits="userSpaceOnUse" patternTransform={`rotate(38) translate(${((t * 10) % P).toFixed(2)} 0)`}>
          <rect width={2.2} height={P} fill={a.color} opacity={0.6} />
          <rect x={P / 2} width={2.2} height={P} fill={b.color} opacity={0.6} />
        </pattern>
      </defs>
      <g clipPath={`url(#m53-lc-${id})`} filter="url(#m53-wash)">
        <circle cx={b.x} cy={b.y} r={b.r * 0.96} fill={`url(#m53-lp-${id})`} />
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- tribute threads
/** Quadratic arc from a to b bowed sideways by `bulge` (fraction of the chord), sampled for partial drawing. */
export function arcPts(a: P2, b: P2, bulge = 0.2, n = 48): P2[] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const c: P2 = [mx - dy * bulge, my + dx * bulge];
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, v = 1 - u;
    return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]] as P2;
  });
}

/** Golden tribute tree (bunga mas, bunga mas tribute tree): trunk, three tiers of leaves, a base. */
export function GoldTree({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      <path d="M-9 14 L9 14 L6 9 L-6 9 Z" fill="#8A5A1E" stroke={INK.ink} strokeWidth={1.2} />
      <path d="M0 9 L0 -16" stroke="#8A5A1E" strokeWidth={2.4} />
      {[
        [-7, 3, 5], [7, 2, 5], [-6, -6, 4.4], [6, -7, 4.4], [0, -15, 4.6], [0, -2, 4],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? "#F2C94C" : INK.gold} stroke="#7A5418" strokeWidth={1} />
      ))}
    </g>
  );
}

/** Tribute chest (generic gift). */
export function Chest({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      <rect x={-11} y={-6} width={22} height={14} rx={2} fill="#9C3B22" stroke={INK.ink} strokeWidth={1.4} />
      <path d="M-11 -6 Q0 -15 11 -6" fill="#B5472A" stroke={INK.ink} strokeWidth={1.4} />
      <rect x={-2.5} y={-4} width={5} height={6} fill={INK.gold} stroke={INK.ink} strokeWidth={1} />
    </g>
  );
}

/**
 * Tribute thread from vassal `a` to overlord `b` (screen px). Draws to p (0..1) with the gift riding the tip; once
 * drawn, gold dashes keep flowing toward the overlord. `op` fades the whole thread.
 */
export function Thread({ a, b, p, color, t, gift = "chest", op = 1, bulge = 0.2 }: { a: P2; b: P2; p: number; color: string; t: number; gift?: "tree" | "chest"; op?: number; bulge?: number }) {
  if (p <= 0 || op <= 0) return null;
  const pts = arcPts(a, b, bulge);
  const part = partial(pts, p);
  const d = lineD(part);
  const tip = part[part.length - 1];
  const giftK = Math.min(1, p * 6);
  return (
    <g opacity={op}>
      <path d={d} fill="none" stroke={INK.paper} strokeWidth={8} strokeLinecap="round" strokeOpacity={0.85} />
      <path d={d} fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
      {p >= 1 && <path d={d} fill="none" stroke={INK.gold} strokeWidth={2.2} strokeDasharray="5 13" strokeDashoffset={-t * 46} strokeLinecap="round" />}
      <circle cx={a[0]} cy={a[1]} r={4} fill={color} />
      {p < 1 && (
        <g transform={`translate(${tip[0].toFixed(1)} ${(tip[1] - 4).toFixed(1)}) scale(${giftK.toFixed(2)})`}>
          <circle r={19} fill={INK.paper} stroke={color} strokeWidth={2.4} />
          {gift === "tree" ? <GoldTree s={0.85} /> : <Chest s={0.9} />}
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- places
/** Capital rosette: an eight-petal lotus in the polity colour (no royal emblems, no portraits). */
export function Rosette({ x, y, color, k, t, s = 1 }: { x: number; y: number; color: string; k: number; t: number; s?: number }) {
  if (k <= 0) return null;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(k * s).toFixed(3)})`}>
      <circle r={30} fill={INK.paper} fillOpacity={0.55} stroke={color} strokeWidth={1.2} strokeDasharray="2 4" />
      <g transform={`rotate(${(t * 8).toFixed(1)})`}>
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx={0} cy={-13} rx={5.5} ry={11} transform={`rotate(${i * 45})`} fill={color} fillOpacity={0.85} stroke={INK.ink} strokeWidth={1.2} />
        ))}
      </g>
      <circle r={7.5} fill={INK.gold} stroke={INK.ink} strokeWidth={1.6} />
      <circle r={2.6} fill={INK.ink} />
    </g>
  );
}

/** Vassal town: ink ring + fill; `blink` alternates between two colours (a town paying two overlords). */
export function TownDot({ x, y, color, k, blink, t, r = 9 }: { x: number; y: number; color: string; k: number; blink?: [string, string, number]; t: number; r?: number }) {
  if (k <= 0) return null;
  let fill = color;
  let ring = 0;
  if (blink && blink[2] > 0) {
    const u = 0.5 + 0.5 * Math.sin(t * Math.PI * 1.6);
    const w = clamp01((u - 0.5) * 3 + 0.5);
    fill = mixHex(blink[0], blink[1], w);
    ring = blink[2];
  }
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`}>
      {ring > 0 && <circle r={r * 2.4} fill="none" stroke={fill} strokeWidth={3} strokeOpacity={0.6 * ring} />}
      <circle r={r + 3.5} fill={INK.paper} />
      <circle r={r} fill={fill} stroke={INK.ink} strokeWidth={2} />
    </g>
  );
}

/** Blend two #rrggbb colours (w = 0 → a, 1 → b). */
export function mixHex(a: string, b: string, w: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(lerp(v, pb[i], w)).toString(16).padStart(2, "0")).join("");
}

/** Place name in manuscript serif with a paper halo; optional small sub-line. */
export function PlaceName({ x, y, label, sub, k = 1, size = 30, color = INK.ink, anchor = "center", dy = 0 }: { x: number; y: number; label: string; sub?: string; k?: number; size?: number; color?: string; anchor?: "center" | "left" | "right"; dy?: number }) {
  if (k <= 0) return null;
  const tx = anchor === "center" ? "-50%" : anchor === "left" ? "0%" : "-100%";
  const halo = { WebkitTextStroke: `${size * 0.22}px rgba(251,243,220,0.92)`, paintOrder: "stroke fill" as const };
  return (
    <div style={{ position: "absolute", left: x, top: y + dy, transform: `translate(${tx}, -50%) scale(${lerp(0.85, 1, k)})`, opacity: k, textAlign: anchor === "center" ? "center" : anchor, whiteSpace: "nowrap", lineHeight: 1.1 }}>
      <div style={{ fontFamily: FONT.label, fontWeight: 600, fontSize: size, color, ...halo }}>{label}</div>
      {sub && <div style={{ fontFamily: FONT.body, fontWeight: 400, fontSize: size * 0.56, color: INK.inkSoft, ...halo, WebkitTextStroke: `${size * 0.15}px rgba(251,243,220,0.92)` }}>{sub}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- survey + border snap
/** Surveyor's triangulation net (screen px): edges draw in order, stations stamp as small triangles. */
export function SurveyNet({ pts, edges, t, a, b, op = 1 }: { pts: P2[]; edges: [number, number][]; t: number; a: number; b: number; op?: number }) {
  if (t < a || op <= 0) return null;
  const n = edges.length;
  const seen = new Set<number>();
  return (
    <g opacity={op}>
      {edges.map(([i, j], e) => {
        const s = a + ((b - a) * e) / n;
        const k = ease(t, s, s + (b - a) / n + 0.25);
        if (k <= 0) return null;
        const [x0, y0] = pts[i], [x1, y1] = pts[j];
        return <line key={e} x1={x0} y1={y0} x2={lerp(x0, x1, k)} y2={lerp(y0, y1, k)} stroke={INK.survey} strokeWidth={2} strokeDasharray="6 4" strokeOpacity={0.95} />;
      })}
      {edges.flatMap(([i, j], e) => {
        const s = a + ((b - a) * e) / n;
        return [i, j].map((q, m) => {
          if (seen.has(q)) return null;
          seen.add(q);
          const k = ease(t, s + m * 0.2, s + m * 0.2 + 0.3, backOut);
          if (k <= 0) return null;
          return <path key={`s${q}`} d="M0 -8 L7 5 L-7 5 Z" transform={`translate(${pts[q][0].toFixed(1)} ${pts[q][1].toFixed(1)}) scale(${k.toFixed(2)})`} fill={INK.paper} stroke={INK.survey} strokeWidth={1.8} />;
        });
      })}
    </g>
  );
}

// ---------------------------------------------------------------- chrome
/** Year cartouche: framed box, big Buddhist-era year, CE under it, a small era line. */
export function Cartouche({ x, y, w, be, ce, era, k = 1, scale = 1 }: { x: number; y: number; w: number; be: string; ce?: string; era: string; k?: number; scale?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `scale(${scale})`, transformOrigin: "0 0", opacity: k, padding: "12px 22px 14px", background: "rgba(251,243,220,0.9)", border: `2.5px solid ${INK.ink}`, outline: `1.5px solid ${INK.ink}`, outlineOffset: -9, boxShadow: "5px 6px 0 rgba(58,36,18,0.22)" }}>
      <div style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: 64, lineHeight: 1, color: INK.ink, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{be}</div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, marginTop: 6 }}>
        <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 24, color: INK.red, whiteSpace: "nowrap" }}>{era}</div>
        {ce && <div style={{ fontFamily: FONT.num, fontSize: 24, color: INK.inkSoft, whiteSpace: "nowrap" }}>{ce}</div>}
      </div>
    </div>
  );
}

export type LegendRow = { kind: "halo" | "thread" | "lens" | "line"; text: string; at: number; color?: string };
/** Map legend with one inked swatch per device; rows ink in at their cue. */
export function Legend({ x, y, w, rows, t, op = 1, size = 24, columns = 1 }: { x: number; y: number; w: number; rows: LegendRow[]; t: number; op?: number; size?: number; columns?: number }) {
  if (op <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: op, padding: "12px 18px 14px", background: "rgba(251,243,220,0.86)", border: `2px solid ${INK.ink}`, display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, columnGap: 18, rowGap: 6 }}>
      {rows.map((r) => {
        const k = ease(t, r.at, r.at + 0.4);
        const c = r.color ?? INK.red;
        return (
          <div key={r.text} style={{ display: "flex", alignItems: "center", gap: 12, opacity: lerp(0.25, 1, k) }}>
            <svg width={44} height={30} style={{ flex: "none" }}>
              {r.kind === "halo" && (
                <>
                  <circle cx={22} cy={15} r={13} fill={c} fillOpacity={0.3} />
                  <circle cx={22} cy={15} r={8} fill="none" stroke={c} strokeWidth={1.5} />
                  <circle cx={22} cy={15} r={3} fill={c} />
                </>
              )}
              {r.kind === "thread" && <path d="M4 24 Q22 2 40 18" fill="none" stroke={c} strokeWidth={3} strokeDasharray="5 4" />}
              {r.kind === "lens" && (
                <g>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <line key={i} x1={6 + i * 8} y1={27} x2={14 + i * 8} y2={3} stroke={i % 2 ? "#34507A" : INK.red} strokeWidth={3} />
                  ))}
                </g>
              )}
              {r.kind === "line" && <line x1={3} y1={15} x2={41} y2={15} stroke={INK.ink} strokeWidth={4} />}
            </svg>
            <div style={{ fontFamily: FONT.body, fontSize: size, color: INK.ink, lineHeight: 1.2 }}>{r.text}</div>
          </div>
        );
      })}
    </div>
  );
}

/** Compass rose in ink (ported from the atlas-story kit, recoloured for parchment). */
export function Compass({ x, y, r = 56, t = 0 }: { x: number; y: number; r?: number; t?: number }) {
  const rot = 2.2 * Math.sin(t * 0.9) + 0.8 * Math.sin(t * 2.3);
  const pt = (ang: number, len: number, wid: number, dark: boolean) => {
    const a = (ang * Math.PI) / 180, n: P2 = [Math.sin(a), -Math.cos(a)], s: P2 = [Math.cos(a), Math.sin(a)];
    const side: P2 = [s[0] * wid * (dark ? 1 : -1), s[1] * wid * (dark ? 1 : -1)];
    return `M0 0L${(n[0] * len).toFixed(1)} ${(n[1] * len).toFixed(1)}L${(side[0] + n[0] * wid).toFixed(1)} ${(side[1] + n[1] * wid).toFixed(1)}Z`;
  };
  const ticks = Array.from({ length: 36 }, (_, i) => {
    const a = (i * 10 * Math.PI) / 180, r0 = r * (i % 9 === 0 ? 0.7 : 0.78);
    return `M${(Math.sin(a) * r0).toFixed(1)} ${(-Math.cos(a) * r0).toFixed(1)}L${(Math.sin(a) * r * 0.86).toFixed(1)} ${(-Math.cos(a) * r * 0.86).toFixed(1)}`;
  }).join("");
  return (
    <svg width={r * 2.6} height={r * 2.8} style={{ position: "absolute", left: x - r * 1.3, top: y - r * 1.5, overflow: "visible" }}>
      <g transform={`translate(${r * 1.3} ${r * 1.5})`}>
        <circle r={r * 0.9} fill={INK.paper} fillOpacity={0.55} stroke={INK.ink} strokeWidth={1.4} />
        <path d={ticks} stroke={INK.ink} strokeWidth={1.3} />
        <g transform={`rotate(${rot.toFixed(2)})`}>
          {[45, 135, 225, 315].map((a) => (
            <g key={a}>
              <path d={pt(a, r * 0.5, r * 0.1, true)} fill={INK.inkSoft} />
              <path d={pt(a, r * 0.5, r * 0.1, false)} fill={INK.paper} stroke={INK.inkSoft} strokeWidth={0.8} />
            </g>
          ))}
          {[0, 90, 180, 270].map((a) => (
            <g key={a}>
              <path d={pt(a, r * (a === 0 ? 1 : 0.8), r * 0.15, true)} fill={a === 0 ? INK.red : INK.ink} stroke={INK.ink} strokeWidth={1.1} />
              <path d={pt(a, r * (a === 0 ? 1 : 0.8), r * 0.15, false)} fill={INK.paper} stroke={INK.ink} strokeWidth={1.1} />
            </g>
          ))}
          <circle r={r * 0.09} fill={INK.gold} stroke={INK.ink} strokeWidth={1.4} />
        </g>
        <text y={-r * 1.12} textAnchor="middle" fontFamily={FONT.label} fontWeight={600} fontSize={28} fill={INK.ink} stroke={INK.paper} strokeWidth={5} paintOrder="stroke">N</text>
      </g>
    </svg>
  );
}

/** Small honesty tag (e.g. "Influence rings are illustrative approximations"). */
export function Note({ x, y, text, op, size = 20, anchor = "left" }: { x: number; y: number; text: string; op: number; size?: number; anchor?: "left" | "center" }) {
  if (op <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: anchor === "center" ? "translateX(-50%)" : undefined, opacity: op, fontFamily: FONT.body, fontStyle: "italic", fontSize: size, color: INK.inkSoft, background: "rgba(251,243,220,0.78)", padding: "3px 12px 5px", border: `1px dashed ${INK.inkSoft}`, whiteSpace: "nowrap" }}>
      {text}
    </div>
  );
}

// ---------------------------------------------------------------- captions
export type Cap = { a: number; b: number; text: string; hl?: [word: string, at: number][] };

/** Lacquer-dark caption card; each highlighted word inks gold with a brush underline at its spoken cue. */
export function Caption({ caps, t, W, bottom, size, maxW }: { caps: Cap[]; t: number; W: number; bottom: number; size: number; maxW: number }) {
  return (
    <>
      {caps.map((c) => {
        const op = Math.min(ease(t, c.a, c.a + 0.22), 1 - ease(t, c.b - 0.18, c.b));
        if (op <= 0) return null;
        // break lines only at the spaces between Thai phrases: each phrase is an unbreakable inline block
        const parts = c.text.split(" ").map((phrase, pi) => {
          const bits: React.ReactNode[] = [];
          let rest = phrase;
          for (const [w, at] of c.hl ?? []) {
            const i = rest.indexOf(w);
            if (i < 0) continue;
            if (i > 0) bits.push(rest.slice(0, i));
            const k = ease(t, at, at + 0.25);
            bits.push(
              <span key={w} style={{ position: "relative", display: "inline-block", color: mixHex("#FBF3DC", "#F2C14E", k) }}>
                {w}
                <span style={{ position: "absolute", left: 0, bottom: "0.02em", height: "0.12em", width: `${k * 100}%`, background: INK.red, borderRadius: 4, opacity: 0.9 }} />
              </span>,
            );
            rest = rest.slice(i + w.length);
          }
          if (rest) bits.push(rest);
          return (
            <span key={pi} style={{ display: "inline-block", whiteSpace: "nowrap", marginRight: "0.3em" }}>
              {bits}
            </span>
          );
        });
        return (
          <div key={c.a} style={{ position: "absolute", left: (W - maxW) / 2, width: maxW, bottom, display: "flex", justifyContent: "center", opacity: op }}>
            <div style={{ transform: `translateY(${(1 - ease(t, c.a, c.a + 0.3, easeOut)) * 16}px)`, background: "rgba(46,32,23,0.94)", border: `2px solid ${INK.gold}`, outline: "2px solid rgba(46,32,23,0.94)", padding: `${size * 0.2}px ${size * 0.6}px ${size * 0.3}px`, fontFamily: FONT.body, fontWeight: 600, fontSize: size, lineHeight: 1.38, color: INK.paper, textAlign: "center", paddingRight: `${size * 0.3}px`, boxShadow: "0 8px 24px rgba(40,24,10,0.35)" }}>
              {parts}
            </div>
          </div>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- hook / chapter / recap
/** Hook: the myth question types in, gets struck through, and a vermilion stamp answers it. */
export function HookTitle({ t, a, strike, stamp, out, q, answer, W, top, size }: { t: number; a: number; strike: number; stamp: number; out: number; q: string; answer: string; W: number; top: number; size: number }) {
  const op = 1 - ease(t, out - 0.35, out);
  if (t < a || op <= 0) return null;
  const sk = ease(t, strike, strike + 0.35);
  const st = ease(t, stamp, stamp + 0.3, backOut);
  return (
    <div style={{ position: "absolute", left: 0, width: W, top, textAlign: "center", opacity: op }}>
      <div style={{ position: "relative", display: "inline-block", fontFamily: FONT.title, fontWeight: 700, fontSize: size, lineHeight: 1.5, color: INK.ink, WebkitTextStroke: `${size * 0.16}px rgba(251,243,220,0.9)`, paintOrder: "stroke fill" }}>
        {typed(q, ease(t, a, a + 1.1, (x) => x))}
        <svg style={{ position: "absolute", left: 0, top: "48%", width: "100%", height: size * 0.4, overflow: "visible" }} viewBox="0 0 100 10" preserveAspectRatio="none">
          <path d="M-2 6 Q30 2 55 5 T102 4" fill="none" stroke={INK.red} strokeWidth={2.2} pathLength={1} strokeDasharray={`${sk} 1`} vectorEffect="non-scaling-stroke" style={{ strokeWidth: size * 0.09 }} />
        </svg>
      </div>
      {st > 0 && (
        <div style={{ marginTop: size * 0.18, display: "table", marginLeft: "auto", marginRight: "auto", transform: `rotate(-4deg) scale(${lerp(1.8, 1, st)})`, opacity: Math.min(1, st * 1.4), border: `${size * 0.06}px solid ${INK.red}`, outline: `2px solid ${INK.red}`, outlineOffset: 4, padding: `${size * 0.04}px ${size * 0.3}px ${size * 0.1}px`, fontFamily: FONT.body, fontWeight: 600, fontSize: size * 0.62, color: INK.red, background: "rgba(251,243,220,0.85)" }}>
          {answer}
        </div>
      )}
    </div>
  );
}

/** Big slow-turning mandala ornament (chapter card centrepiece). */
function Mandala({ r, t, color }: { r: number; t: number; color: string }) {
  return (
    <svg width={r * 2.2} height={r * 2.2} viewBox={`${-r * 1.1} ${-r * 1.1} ${r * 2.2} ${r * 2.2}`}>
      {[1, 0.82, 0.64].map((f, i) => (
        <circle key={f} r={r * f} fill="none" stroke={color} strokeWidth={i ? 1.4 : 2.4} strokeDasharray={i === 1 ? "3 6" : undefined} opacity={0.75} />
      ))}
      <g transform={`rotate(${t * 6})`}>
        {Array.from({ length: 16 }, (_, i) => (
          <ellipse key={i} cy={-r * 0.46} rx={r * 0.07} ry={r * 0.17} transform={`rotate(${i * 22.5})`} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.3} />
        ))}
      </g>
      <g transform={`rotate(${-t * 9})`}>
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cy={-r * 0.2} rx={r * 0.06} ry={r * 0.13} transform={`rotate(${i * 45})`} fill={color} fillOpacity={0.55} stroke={INK.ink} strokeWidth={1} />
        ))}
      </g>
      <circle r={r * 0.07} fill={INK.gold} stroke={INK.ink} strokeWidth={1.5} />
    </svg>
  );
}

/**
 * Long-form chapter card (doubles as the Short's re-hook): an ink-wash circle opens over the map, the re-hook line,
 * the chapter number and title over a turning mandala, the era, and a chapter stepper (done, current, next).
 */
export function ChapterCard({ t, a, b, W, H, portrait, rehook, no, title, era, chapters, current }: { t: number; a: number; b: number; W: number; H: number; portrait: boolean; rehook: string; no: string; title: string; era: string; chapters: string[]; current: number }) {
  const open = ease(t, a, a + 0.55), close = ease(t, b - 0.5, b);
  if (open <= 0 || close >= 1) return null;
  const R = Math.hypot(W, H) * 0.55;
  const r = R * open * (1 - close);
  const s = portrait ? 1 : 0.9;
  const k = (d: number) => ease(t, a + d, a + d + 0.4) * (1 - close);
  return (
    <div style={{ position: "absolute", inset: 0, clipPath: `circle(${r.toFixed(1)}px at 50% 50%)` }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="m53-cc" cx="50%" cy="48%" r="70%">
            <stop offset="0" stopColor="#F6E8C6" />
            <stop offset="0.75" stopColor="#E6CF9C" />
            <stop offset="1" stopColor="#B9935A" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#m53-cc)" />
        <rect x={28} y={28} width={W - 56} height={H - 56} fill="none" stroke={INK.ink} strokeWidth={3} />
        <rect x={40} y={40} width={W - 80} height={H - 80} fill="none" stroke={INK.ink} strokeWidth={1.2} />
      </svg>
      <div style={{ position: "absolute", left: "50%", top: H * (portrait ? 0.29 : 0.31), transform: `translate(-50%, -50%) scale(${lerp(0.7, 1, k(0.1))}) rotate(${(1 - k(0.1)) * -40}deg)`, opacity: k(0.1) }}>
        <Mandala r={(portrait ? 200 : 118) * s} t={t} color={INK.red} />
      </div>
      <div style={{ position: "absolute", left: 0, width: W, top: H * (portrait ? 0.12 : 0.1), textAlign: "center", opacity: k(0.15), fontFamily: FONT.body, fontWeight: 600, fontSize: (portrait ? 54 : 46) * s, color: INK.red }}>{rehook}</div>
      <div style={{ position: "absolute", left: 0, width: W, top: H * (portrait ? 0.5 : 0.6), transform: "translateY(-50%)", textAlign: "center" }}>
        <div style={{ opacity: k(0.3), fontFamily: FONT.body, fontWeight: 600, fontSize: (portrait ? 42 : 36) * s, color: INK.inkSoft }}>{no}</div>
        <div style={{ opacity: k(0.4), transform: `translateY(${(1 - k(0.4)) * 20}px)`, fontFamily: FONT.title, fontWeight: 700, fontSize: (portrait ? 124 : 104) * s, lineHeight: 1.45, color: INK.ink }}>{title}</div>
        <div style={{ display: "inline-block", opacity: k(0.55), fontFamily: FONT.num, fontSize: (portrait ? 40 : 36) * s, color: INK.ink, borderTop: `2px solid ${INK.red}`, paddingTop: 8 }}>{era}</div>
      </div>
      <div style={{ position: "absolute", left: portrait ? 60 : W * 0.14, right: portrait ? 60 : W * 0.14, top: H * (portrait ? 0.66 : 0.81), display: "flex", justifyContent: "space-between", opacity: k(0.7) }}>
        {chapters.map((c, i) => {
          const state = i < current ? "done" : i === current ? "now" : "next";
          return (
            <div key={c} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
              {i > 0 && <div style={{ position: "absolute", top: 17, right: "50%", width: "100%", height: 3, background: i <= current ? INK.ink : "rgba(51,36,26,0.25)" }} />}
              <div style={{ position: "relative", width: 34, height: 34, borderRadius: 17, border: `3px solid ${INK.ink}`, background: state === "done" ? INK.ink : state === "now" ? INK.red : INK.paper, boxShadow: state === "now" ? `0 0 0 6px rgba(168,50,31,${0.25 + 0.15 * Math.sin(t * 6)})` : undefined }} />
              <div style={{ marginTop: 10, fontFamily: FONT.body, fontWeight: state === "now" ? 600 : 400, fontSize: portrait ? 26 : 24, color: state === "next" ? INK.inkSoft : INK.ink, whiteSpace: "nowrap" }}>{c}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type RecapRow = { kind: "halo" | "thread" | "line"; text: string; at: number };
/** Recap card: "Summary" header and one inked row per lesson, each with its device icon and a tick. */
export function RecapCard({ t, a, W, H, portrait, title, rows, foot }: { t: number; a: number; W: number; H: number; portrait: boolean; title: string; rows: RecapRow[]; foot: string }) {
  const k = ease(t, a, a + 0.45, easeOut);
  if (k <= 0) return null;
  const w = portrait ? W - 110 : 980;
  return (
    <div style={{ position: "absolute", left: (W - w) / 2, top: portrait ? H * 0.2 : H * 0.12, width: w, opacity: k, transform: `translateY(${(1 - k) * 40}px) rotate(-0.6deg)`, background: "#F8ECCF", border: `3px solid ${INK.ink}`, outline: `1.5px solid ${INK.ink}`, outlineOffset: -11, padding: portrait ? "34px 44px 30px" : "28px 46px 26px", boxShadow: "10px 14px 0 rgba(58,36,18,0.25)" }}>
      <div style={{ fontFamily: FONT.title, fontWeight: 700, fontSize: portrait ? 76 : 64, color: INK.red, lineHeight: 1.4 }}>{title}</div>
      {rows.map((r) => {
        const rk = ease(t, r.at, r.at + 0.35, backOut);
        return (
          <div key={r.text} style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 14, opacity: clamp01(rk), transform: `translateX(${(1 - clamp01(rk)) * -24}px)` }}>
            <svg width={64} height={52} style={{ flex: "none" }}>
              {r.kind === "halo" && (
                <>
                  <circle cx={32} cy={26} r={23} fill={INK.red} fillOpacity={0.18} />
                  <circle cx={32} cy={26} r={15} fill="none" stroke={INK.red} strokeWidth={1.8} strokeDasharray="3 4" />
                  <circle cx={32} cy={26} r={6} fill={INK.red} />
                </>
              )}
              {r.kind === "thread" && (
                <>
                  <path d="M8 42 Q30 4 56 22" fill="none" stroke={INK.red} strokeWidth={3.5} />
                  <path d="M8 42 Q30 4 56 22" fill="none" stroke={INK.gold} strokeWidth={2.2} strokeDasharray="4 7" />
                  <circle cx={56} cy={22} r={6} fill={INK.red} />
                </>
              )}
              {r.kind === "line" && <path d="M6 40 L22 14 L40 30 L58 8" fill="none" stroke={INK.ink} strokeWidth={5} strokeLinejoin="round" />}
            </svg>
            <div style={{ flex: 1, fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 40 : 36, lineHeight: 1.3, color: INK.ink }}>{r.text}</div>
            <svg width={44} height={44} style={{ flex: "none" }}>
              <path d="M8 24 L19 34 L38 10" fill="none" stroke={INK.red} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${ease(t, r.at + 0.2, r.at + 0.5)} 1`} />
            </svg>
          </div>
        );
      })}
      <div style={{ marginTop: 22, paddingTop: 14, borderTop: `2px dashed ${INK.inkSoft}`, fontFamily: FONT.body, fontStyle: "italic", fontSize: portrait ? 30 : 26, color: INK.inkSoft, opacity: ease(t, a + 1.4, a + 1.8) }}>{foot}</div>
    </div>
  );
}
