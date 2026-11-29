// m55 Then-over-Now kit (two-layer map): the same place as two layers, a hand-tinted old survey sheet over a clean
// satellite view of today. The sheet unrolls or peels back with a paper curl on the spoken cue, and can open a torn
// peek hole onto today. Lost features (old coastlines, filled canals, moats, old river courses) stay on top of both
// layers in glowing red ink, so they read over the paper AND over the satellite. Devices: survey-date ticker with a
// stop per survey, a running "lost area" counter, a "your home is here" pin, dated evidence pins (drill core, shell bed,
// whale), a km ruler. Long-form chrome: hook headline, captions on a survey label tape, chapter card as a map-sheet
// index (doubles as the Short's re-hook), recap legend, honesty note, credit strip. Readable things are SCREEN px.
import type React from "react";
import { backOut, clamp01, ease, easeOut, lerp, lineD, typed, type P2 } from "./core";
import { F } from "./fonts";

// ---------------------------------------------------------------- palette + type
export const OLD = {
  paper: "#F4EAD2",
  paperBack: "#E6D3AA",
  ink: "#2F2A24",
  inkSoft: "#6E5E4A",
  sea: "#A9C7C2",
  seaLine: "#4E7B7E",
  river: "#4E7B7E",
  mangrove: "#6F8F45",
  red: "#C8361F",
  glow: "#FF6A45",
  gold: "#C99A2E",
} as const;
export const NOW = { label: "#FFFFFF", coast: "#DFF7F4", shade: "rgba(8,18,22,0.72)", accent: "#FFD34D" } as const;
export const FONT = {
  sheet: F("Oswald"),
  old: F("DM Sans"),
  num: F("IBM Plex Sans"),
  ui: F("IBM Plex Sans"),
};
const NS = { vectorEffect: "non-scaling-stroke" as const };

/** Fade in over [a, a + r] and out over [b - r, b]: like core win() but always fades out at b (no stay-on rule). */
export const span = (t: number, a: number, b: number, r = 0.4) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

const ptsD = (ps: P2[]) => (ps.length ? lineD(ps) + "Z" : "");

// ---------------------------------------------------------------- peel / unroll
/** Keep the part of polygon `poly` where dot(p - o, d) <= s (Sutherland-Hodgman against one half-plane). */
function clipHalf(poly: P2[], o: P2, d: P2, s: number): P2[] {
  const f = (p: P2) => (p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1] - s;
  const out: P2[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const fp = f(p), fq = f(q);
    if (fp <= 0) out.push(p);
    if (fp <= 0 !== fq <= 0) {
      const k = fp / (fp - fq);
      out.push([lerp(p[0], q[0], k), lerp(p[1], q[1], k)]);
    }
  });
  return out;
}

export type PeelGeom = { cover: P2[]; flap: P2[]; fold: P2[]; d: P2; o: P2; s: number; fw: number };
/**
 * Sheet geometry for a diagonal unroll from the bottom-left corner to the top-right. `k` = 0: no sheet, 1: the sheet
 * covers the frame. The covered part is a half-plane; the curl is the band just past the fold, mirrored back over
 * the sheet (a rolled edge `F` px wide, never wider than what is already down).
 */
export function peelGeom(W: number, H: number, k: number, F = 190): PeelGeom {
  const L = Math.hypot(W, H);
  const d: P2 = [W / L, -H / L];
  const o: P2 = [0, H];
  const s = lerp(-F, L + F, k);
  const rect: P2[] = [[0, 0], [W, 0], [W, H], [0, H]];
  const cover = clipHalf(rect, o, d, s);
  const fw = Math.max(0, Math.min(F, s));
  const nd: P2 = [-d[0], -d[1]];
  // band s..s+fw = (dot <= s + fw) minus (dot <= s), i.e. the rect clipped by two opposite half-planes
  const band = clipHalf(clipHalf(rect, o, d, s + fw), o, nd, -s);
  const flap = band.map(([x, y]) => {
    const e = (x - o[0]) * d[0] + (y - o[1]) * d[1] - s;
    return [x - 2 * e * d[0], y - 2 * e * d[1]] as P2;
  });
  const fold = clipHalf(clipHalf(rect, o, d, s + 0.5), o, nd, -(s - 0.5));
  return { cover, flap, fold, d, o, s, fw };
}

/** Clip path of the sheet: the covered half-plane, minus an optional torn peek hole (screen px). */
export function sheetClipD(g: PeelGeom, hole?: { x: number; y: number; r: number; seed: number }) {
  let d = ptsD(g.cover);
  if (hole && hole.r > 1) {
    const n = 54;
    const ring = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const jag = 1 + 0.05 * Math.sin(i * 2.7 + hole.seed) + 0.04 * Math.sin(i * 7.3 + hole.seed * 3) + (i % 2 ? 0.025 : -0.02);
      return [hole.x + Math.cos(a) * hole.r * jag, hole.y + Math.sin(a) * hole.r * jag] as P2;
    });
    d += ptsD(ring);
  }
  return d;
}

/** The curl: shadow cast on today's map past the fold, the rolled paper back, its shadow on the sheet. */
export function PeelCurl({ g, W, H, id }: { g: PeelGeom; W: number; H: number; id: string }) {
  if (g.fw < 2 || g.flap.length < 3) return null;
  const [ox, oy] = g.o, [dx, dy] = g.d;
  const at = (v: number): P2 => [ox + dx * v, oy + dy * v];
  const [a, b] = [at(g.s), at(g.s - g.fw)];
  const [c, e] = [at(g.s), at(g.s + 60)];
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <linearGradient id={`${id}-back`} gradientUnits="userSpaceOnUse" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}>
          <stop offset="0" stopColor="#FFF6DE" />
          <stop offset="0.35" stopColor={OLD.paperBack} />
          <stop offset="1" stopColor="#B99B69" />
        </linearGradient>
        <linearGradient id={`${id}-cast`} gradientUnits="userSpaceOnUse" x1={c[0]} y1={c[1]} x2={e[0]} y2={e[1]}>
          <stop offset="0" stopColor="#000" stopOpacity={0.45} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={10} />
        </filter>
      </defs>
      {/* shadow of the roll on whatever lies past the fold */}
      <path d={ptsD(clipHalf(clipHalf([[0, 0], [W, 0], [W, H], [0, H]], g.o, g.d, g.s + 60), g.o, [-dx, -dy], -g.s))} fill={`url(#${id}-cast)`} />
      {/* shadow of the flap on the sheet */}
      <path d={ptsD(g.flap)} fill="#3A2812" opacity={0.35} filter={`url(#${id}-soft)`} transform={`translate(${(-dx * 14).toFixed(1)} ${(-dy * 14).toFixed(1)})`} />
      <path d={ptsD(g.flap)} fill={`url(#${id}-back)`} stroke="#8E7448" strokeWidth={1.4} />
      {/* a few fibres on the paper back */}
      <path d={ptsD(g.flap)} fill="none" stroke="#FFF8E6" strokeWidth={3} strokeOpacity={0.6} />
    </svg>
  );
}

/** Torn edge ring around a peek hole (paper fibres + a thin shadow onto today's map). */
export function PeekRim({ x, y, r, seed, op = 1 }: { x: number; y: number; r: number; seed: number; op?: number }) {
  if (r < 2) return null;
  const n = 54;
  const ring = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const jag = 1 + 0.05 * Math.sin(i * 2.7 + seed) + 0.04 * Math.sin(i * 7.3 + seed * 3) + (i % 2 ? 0.025 : -0.02);
    return [x + Math.cos(a) * r * jag, y + Math.sin(a) * r * jag] as P2;
  });
  return (
    <g opacity={op}>
      <path d={ptsD(ring)} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={10} transform="translate(0 4)" />
      <path d={ptsD(ring)} fill="none" stroke="#FFF8E6" strokeWidth={7} strokeLinejoin="round" />
      <path d={ptsD(ring)} fill="none" stroke="#9C8458" strokeWidth={1.4} strokeLinejoin="round" />
    </g>
  );
}

// ---------------------------------------------------------------- old sheet (plane space)
/**
 * Hand-tinted water of the old sheet: the old-sea polygon cut to the side of the current shoreline (`southD`), with
 * engraved water-lines hugging both coasts, and a mangrove band on the land side of the shoreline (`northD`).
 */
export function OldWater({ id, seaD, southD, northD, lineD: shoreD, coastD, mangroveAtMax }: { id: string; seaD: string; southD: string; northD: string; lineD: string; coastD: string; mangroveAtMax: number }) {
  return (
    <>
      <defs>
        <clipPath id={`${id}-sea`}>
          <path d={seaD} />
        </clipPath>
        <clipPath id={`${id}-south`}>
          <path d={southD} />
        </clipPath>
        <clipPath id={`${id}-north`}>
          <path d={northD} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-south)`}>
        <g clipPath={`url(#${id}-sea)`}>
          <path d={seaD} fill={OLD.sea} />
          {[46, 30, 18, 8].map((w, i) => (
            <g key={w}>
              <path d={seaD} fill="none" stroke={OLD.seaLine} strokeWidth={w} strokeOpacity={[0.07, 0.1, 0.14, 0.22][i]} strokeLinejoin="round" {...NS} />
              <path d={shoreD} fill="none" stroke={OLD.seaLine} strokeWidth={w} strokeOpacity={[0.07, 0.1, 0.14, 0.22][i]} strokeLinejoin="round" {...NS} />
            </g>
          ))}
        </g>
      </g>
      {/* mangrove belt: along the shoreline on the land side, inside the former sea */}
      <g clipPath={`url(#${id}-north)`}>
        <g clipPath={`url(#${id}-sea)`}>
          <path d={shoreD} fill="none" stroke={OLD.mangrove} strokeWidth={34} strokeOpacity={0.32} strokeLinejoin="round" {...NS} />
          <path d={shoreD} fill="none" stroke={OLD.mangrove} strokeWidth={12} strokeOpacity={0.4} strokeLinejoin="round" {...NS} />
        </g>
      </g>
      {mangroveAtMax > 0 && <path d={coastD} fill="none" stroke={OLD.mangrove} strokeWidth={22} strokeOpacity={0.3 * mangroveAtMax} strokeLinejoin="round" {...NS} />}
      <path d={seaD} fill="none" stroke={OLD.ink} strokeWidth={1.1} strokeOpacity={0.35} clipPath={`url(#${id}-south)`} {...NS} />
    </>
  );
}

/** Survey graticule (plane space): thin ink lines every `step` degrees, already projected by the caller. */
export function Graticule({ d, op = 1 }: { d: string; op?: number }) {
  return <path d={d} fill="none" stroke={OLD.inkSoft} strokeWidth={0.9} strokeOpacity={0.32 * op} strokeDasharray="2 5" {...NS} />;
}

// ---------------------------------------------------------------- red ink (lost features)
/**
 * A lost feature in red ink with a soft glow, drawn on to `p` (0..1). `dash` makes it a ghost (an older line that the
 * story has moved past). SCREEN-space path: draw-on uses pathLength, which Chromium mis-scales under
 * vector-effect="non-scaling-stroke" inside a zoomed plane, so project the line per frame instead.
 */
export function RedInk({ d, p = 1, op = 1, w = 3.4, dash, pulse = 0 }: { d: string; p?: number; op?: number; w?: number; dash?: boolean; pulse?: number }) {
  if (op <= 0 || p <= 0) return null;
  const draw = { pathLength: 1, strokeDasharray: `${p} 1` };
  return (
    <g opacity={op}>
      <path d={d} fill="none" stroke={OLD.glow} strokeWidth={w * (4.6 + pulse * 3)} strokeOpacity={0.13 + pulse * 0.12} strokeLinecap="round" strokeLinejoin="round" {...draw} />
      <path d={d} fill="none" stroke={OLD.glow} strokeWidth={w * 2.3} strokeOpacity={0.3} strokeLinecap="round" strokeLinejoin="round" {...draw} />
      {dash ? (
        <path d={d} fill="none" stroke={OLD.red} strokeWidth={w} strokeDasharray="10 7" strokeLinecap="round" strokeLinejoin="round" strokeOpacity={p < 1 ? 0 : 1} />
      ) : (
        <path d={d} fill="none" stroke={OLD.red} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" {...draw} />
      )}
    </g>
  );
}

/** Red-ink hatch band (a lost strip of land): screen-space polygon. */
export function LostBand({ pts, k, id }: { pts: P2[]; k: number; id: string }) {
  if (k <= 0 || pts.length < 3) return null;
  return (
    <g opacity={k}>
      <defs>
        <pattern id={`${id}-hatch`} width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1={0} y1={0} x2={0} y2={12} stroke={OLD.red} strokeWidth={4} />
        </pattern>
      </defs>
      <path d={ptsD(pts)} fill={OLD.glow} fillOpacity={0.25} />
      <path d={ptsD(pts)} fill={`url(#${id}-hatch)`} fillOpacity={0.85} />
      <path d={ptsD(pts)} fill="none" stroke={OLD.red} strokeWidth={3} strokeDasharray="9 6" />
    </g>
  );
}

// ---------------------------------------------------------------- labels
/** Old-sheet place name: italic serif ink with a paper halo (SVG text so the sheet clip applies). */
export function OldLabel({ x, y, label, k = 1, size = 28, color = OLD.ink, italic = true, spacing = 0, anchor = "middle", weight = 400 }: { x: number; y: number; label: string; k?: number; size?: number; color?: string; italic?: boolean; spacing?: number; anchor?: "start" | "middle" | "end"; weight?: number }) {
  if (k <= 0) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="middle" opacity={k} fontFamily={FONT.old} fontStyle={italic ? "italic" : "normal"} fontWeight={weight} fontSize={size} letterSpacing={spacing} fill={color} stroke={OLD.paper} strokeWidth={size * 0.22} strokeLinejoin="round" paintOrder="stroke">
      {label}
    </text>
  );
}

/** Today's place name on the satellite: clean sans, white with a dark halo. */
export function NowLabel({ x, y, label, k = 1, size = 26, color = NOW.label, anchor = "middle", weight = 700 }: { x: number; y: number; label: string; k?: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; weight?: number }) {
  if (k <= 0) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="middle" opacity={k} fontFamily={FONT.ui} fontWeight={weight} fontSize={size} fill={color} stroke="rgba(6,16,20,0.78)" strokeWidth={size * 0.24} strokeLinejoin="round" paintOrder="stroke">
      {label}
    </text>
  );
}

/** Small town dot: an old-map ringed dot or a modern white dot. */
export function TownDot({ x, y, k = 1, now }: { x: number; y: number; k?: number; now?: boolean }) {
  if (k <= 0) return null;
  return now ? (
    <circle cx={x} cy={y} r={5.5 * k} fill="#fff" stroke="rgba(6,16,20,0.8)" strokeWidth={2.2} />
  ) : (
    <g opacity={k}>
      <circle cx={x} cy={y} r={7} fill={OLD.paper} stroke={OLD.ink} strokeWidth={1.6} />
      <circle cx={x} cy={y} r={3} fill={OLD.ink} />
    </g>
  );
}

// ---------------------------------------------------------------- pins + evidence
/** "Your home is here": a red house pin that drops in, pulses, and carries a two-line tag that can change state. */
export function HomePin({ x, y, k, t, line1, line2, water = 0, scale = 1, side = "right" }: { x: number; y: number; k: number; t: number; line1: string; line2?: string; water?: number; scale?: number; side?: "left" | "right" }) {
  if (k <= 0) return null;
  const drop = ease(k, 0, 1, backOut);
  const pulse = (t * 0.9) % 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
      <svg width={240} height={240} style={{ position: "absolute", left: -120, top: -120, overflow: "visible" }}>
        <g transform="translate(120 120)">
          {water > 0 && [0, 0.33, 0.66].map((o) => {
            const q = (t * 0.6 + o) % 1;
            return <ellipse key={o} rx={20 + q * 70} ry={(20 + q * 70) * 0.42} fill="none" stroke="#E9FBFF" strokeWidth={3} opacity={water * (1 - q) * 0.9} />;
          })}
          <ellipse rx={18 + pulse * 40} ry={(18 + pulse * 40) * 0.42} fill="none" stroke={OLD.red} strokeWidth={3} opacity={(1 - pulse) * 0.8 * drop} />
          <g transform={`translate(0 ${((1 - drop) * -80).toFixed(1)}) scale(${scale})`}>
            <path d="M0 0 C-6 -14 -26 -26 -26 -48 A26 26 0 1 1 26 -48 C26 -26 6 -14 0 0Z" fill={OLD.red} stroke="#fff" strokeWidth={3} />
            <path d="M-12 -44 L0 -56 L12 -44 V-34 H-12Z" fill="#fff" />
            <rect x={-3.5} y={-42} width={7} height={8} fill={OLD.red} />
          </g>
        </g>
      </svg>
      <div style={{ position: "absolute", [side === "right" ? "left" : "right"]: 34 * scale, top: -96 * scale, opacity: clamp01(drop * 1.4), transform: `translateX(${(1 - drop) * (side === "right" ? -14 : 14)}px)`, textAlign: side === "right" ? "left" : "right", whiteSpace: "nowrap", background: "#FFFDF6", border: `3px solid ${OLD.red}`, borderRadius: 6, padding: "4px 14px 6px", boxShadow: "0 6px 16px rgba(0,0,0,0.3)" }}>
        <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 30 * scale, lineHeight: 1.3, color: OLD.red }}>{line1}</div>
        {line2 && <div style={{ fontFamily: FONT.ui, fontWeight: 400, fontSize: 22 * scale, lineHeight: 1.3, color: OLD.ink }}>{line2}</div>}
      </div>
    </div>
  );
}

export type Evidence = "core" | "oyster" | "whale";
/** Evidence glyphs: drill core (sediment layers), giant oyster shell, whale. Drawn around (0, 0), ~64 px. */
function EvidenceGlyph({ kind }: { kind: Evidence }) {
  if (kind === "core")
    return (
      <g>
        <rect x={-13} y={-30} width={26} height={60} rx={4} fill="#EFE3C4" stroke={OLD.ink} strokeWidth={2.2} />
        {[["#8C7A5B", -30, 12], ["#5C6E6A", -18, 22], ["#6F8F45", 4, 6], ["#9B8762", 10, 20]].map(([c, y, h]) => (
          <rect key={String(y)} x={-13} y={Number(y)} width={26} height={Number(h)} fill={String(c)} opacity={0.85} />
        ))}
        <rect x={-13} y={-30} width={26} height={60} rx={4} fill="none" stroke={OLD.ink} strokeWidth={2.2} />
        <ellipse cy={-30} rx={13} ry={4} fill="#F6EED7" stroke={OLD.ink} strokeWidth={2} />
      </g>
    );
  if (kind === "oyster")
    return (
      <g>
        <path d="M-26 8 C-30 -14 -12 -32 6 -30 C24 -28 32 -10 26 8 C20 22 -18 26 -26 8Z" fill="#E9E1CE" stroke={OLD.ink} strokeWidth={2.4} />
        {[-14, -4, 6, 16].map((x) => (
          <path key={x} d={`M${x} -24 Q${x + 3} -2 ${x - 2} 18`} fill="none" stroke={OLD.inkSoft} strokeWidth={1.8} />
        ))}
        <path d="M-22 6 C-10 14 12 14 24 4" fill="none" stroke={OLD.ink} strokeWidth={2} />
      </g>
    );
  return (
    <g transform="scale(1.05)">
      <path d="M-34 4 C-30 -12 -6 -18 14 -12 C24 -9 30 -4 34 -12 L40 -20 L38 -6 L46 -2 L34 0 C30 10 10 16 -8 14 C-22 13 -34 12 -34 4Z" fill="#5E7F86" stroke={OLD.ink} strokeWidth={2.2} strokeLinejoin="round" />
      <path d="M-30 6 C-14 12 8 12 26 2" fill="none" stroke="#D9E6E4" strokeWidth={2.2} />
      <circle cx={-22} cy={-2} r={2.2} fill={OLD.ink} />
      <path d="M-6 12 L-2 20 L4 12" fill="#5E7F86" stroke={OLD.ink} strokeWidth={1.8} />
    </g>
  );
}

/** Evidence pin: glyph on a stalk with a dated tag (title + age line). Screen px. */
export function EvidencePin({ x, y, k, kind, title, sub, side = "right", size = 1 }: { x: number; y: number; k: number; kind: Evidence; title: string; sub: string; side?: "left" | "right"; size?: number }) {
  if (k <= 0) return null;
  const pop = ease(k, 0, 1, backOut);
  const sx = side === "right" ? 1 : -1;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: clamp01(k * 2) }}>
      <svg width={200} height={200} style={{ position: "absolute", left: -100, top: -100, overflow: "visible" }}>
        <g transform="translate(100 100)">
          <circle r={7} fill={OLD.red} stroke="#fff" strokeWidth={2.5} />
          <line x1={0} y1={0} x2={0} y2={-46 * size * pop} stroke={OLD.ink} strokeWidth={2.2} />
          <g transform={`translate(0 ${-86 * size * pop}) scale(${(pop * size).toFixed(3)})`}>
            <circle r={40} fill="#FFFBEF" stroke={OLD.red} strokeWidth={3} />
            <EvidenceGlyph kind={kind} />
          </g>
        </g>
      </svg>
      <div style={{ position: "absolute", [side === "right" ? "left" : "right"]: 52 * size, top: -122 * size, transform: `translateX(${(1 - pop) * -16 * sx}px)`, opacity: clamp01(pop), whiteSpace: "nowrap", background: "rgba(255,251,239,0.97)", borderLeft: side === "right" ? `6px solid ${OLD.red}` : undefined, borderRight: side === "left" ? `6px solid ${OLD.red}` : undefined, padding: "6px 14px 8px", boxShadow: "0 6px 16px rgba(0,0,0,0.28)", textAlign: side === "right" ? "left" : "right" }}>
        <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 27 * size, lineHeight: 1.3, color: OLD.ink }}>{title}</div>
        <div style={{ fontFamily: FONT.ui, fontWeight: 400, fontSize: 23 * size, lineHeight: 1.3, color: OLD.red }}>{sub}</div>
      </div>
    </div>
  );
}

/** Survey ruler between two screen points: ink line, end bars, a tick every 10 km, km chip at the middle. */
export function Ruler({ a, b, p, km, pxKm, k = 1, label, color = OLD.ink, chipBelow = false }: { a: P2; b: P2; p: number; km: number; pxKm: number; k?: number; label: string; color?: string; chipBelow?: boolean }) {
  if (k <= 0 || p <= 0) return null;
  const e: P2 = [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n: P2 = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  const ticks: React.ReactNode[] = [];
  const step = 10 * pxKm;
  for (let s = step, i = 1; s < len * p - 1 && step > 6; s += step, i++) {
    const q: P2 = [a[0] + ((b[0] - a[0]) * s) / len, a[1] + ((b[1] - a[1]) * s) / len];
    const h = i % 5 === 0 ? 13 : 7;
    ticks.push(<line key={i} x1={q[0] - n[0] * h} y1={q[1] - n[1] * h} x2={q[0] + n[0] * h} y2={q[1] + n[1] * h} stroke={color} strokeWidth={2} />);
  }
  const m: P2 = [lerp(a[0], e[0], 0.5), lerp(a[1], e[1], 0.5)];
  return (
    <>
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible", opacity: k }}>
        <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke="#FFFBEF" strokeWidth={8} strokeLinecap="round" opacity={0.75} />
        <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={color} strokeWidth={3} strokeLinecap="round" />
        {ticks}
        {[a, e].map(([x, y], i) => (
          <line key={i} x1={x - n[0] * 16} y1={y - n[1] * 16} x2={x + n[0] * 16} y2={y + n[1] * 16} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
        ))}
      </svg>
      <div style={{ position: "absolute", left: m[0], top: m[1], transform: `translate(-50%, ${chipBelow ? "30%" : "-130%"})`, opacity: k * ease(p, 0.2, 0.5), whiteSpace: "nowrap", background: color, color: "#FFFBEF", fontFamily: FONT.ui, fontWeight: 700, fontSize: 28, padding: "2px 14px 4px", borderRadius: 6, boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
        {label.replace("{km}", Math.round(km * clamp01(p)).toLocaleString("en-US"))}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- HUD: survey ticker + loss counter
export type TickStop = { at: number; big: string; unit: string; era: string; slot: number };
/**
 * Survey-date ticker: which "survey" the screen shows. The big value rolls (old slides up, new slides in) at each
 * stop's cue; a rail underneath marks every survey in date order (`rail`) and slides a marker to the current slot,
 * so a story can jump from today back to the oldest survey and walk forward again.
 */
export function SurveyTicker({ x, y, w, t, stops, rail, k = 1, scale = 1 }: { x: number; y: number; w: number; t: number; stops: TickStop[]; rail: string[]; k?: number; scale?: number }) {
  if (k <= 0) return null;
  let i = 0;
  for (let j = 0; j < stops.length; j++) if (t >= stops[j].at) i = j;
  const cur = stops[i], prev = stops[Math.max(0, i - 1)];
  const roll = i === 0 ? 1 : ease(t, cur.at, cur.at + 0.45, easeOut);
  const pos = lerp(prev.slot, cur.slot, roll);
  const railW = w - 44;
  const isNow = cur.unit === "";
  const bigSize = 66 * scale;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: k, background: "rgba(255,251,239,0.95)", border: `2.5px solid ${OLD.ink}`, boxShadow: "6px 7px 0 rgba(30,22,12,0.28)", padding: `${12 * scale}px 22px ${16 * scale}px` }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT.ui, fontWeight: 700, fontSize: 21 * scale, letterSpacing: 1, color: OLD.inkSoft }}>
        <span>Map as of</span>
        <span style={{ color: isNow ? "#2C7A5A" : OLD.red }}>{cur.era}</span>
      </div>
      <div style={{ position: "relative", height: bigSize * 1.18, overflow: "hidden" }}>
        {[
          { s: prev, dy: -roll, show: i > 0 && roll < 1 },
          { s: cur, dy: 1 - roll, show: true },
        ].map(({ s, dy, show }, j) =>
          show ? (
            <div key={j} style={{ position: "absolute", left: 0, top: dy * bigSize * 1.1, display: "flex", alignItems: "baseline", gap: 10, whiteSpace: "nowrap" }}>
              <span style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: bigSize, lineHeight: 1.12, color: OLD.ink, fontVariantNumeric: "tabular-nums" }}>{s.big}</span>
              <span style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 28 * scale, color: OLD.ink }}>{s.unit}</span>
            </div>
          ) : null,
        )}
      </div>
      <svg width={railW} height={46 * scale} style={{ display: "block", overflow: "visible" }}>
        <line x1={0} y1={12} x2={railW} y2={12} stroke={OLD.inkSoft} strokeWidth={2} />
        {rail.map((label, j) => {
          const sx = (j / (rail.length - 1)) * railW;
          const done = j <= cur.slot;
          return (
            <g key={label}>
              <circle cx={sx} cy={12} r={6} fill={done ? OLD.ink : "#FFFBEF"} stroke={OLD.ink} strokeWidth={2} />
              <text x={sx} y={40 * scale} textAnchor={j === 0 ? "start" : j === rail.length - 1 ? "end" : "middle"} fontFamily={FONT.ui} fontSize={17 * scale} fill={OLD.inkSoft}>{label}</text>
            </g>
          );
        })}
        <path d={`M${(pos / (rail.length - 1)) * railW} 12 l-9 -16 h18Z`} fill={OLD.red} stroke="#FFFBEF" strokeWidth={1.5} />
      </svg>
    </div>
  );
}

/** "Lost area" counter: label, a big running figure, unit, and a small basis line; `tone` sea (teal) or land (red). */
export function LossCounter({ x, y, w, k, label, value, unit, basis, tone, scale = 1, decimals = 0 }: { x: number; y: number; w: number; k: number; label: string; value: number; unit: string; basis: string; tone: "sea" | "land"; scale?: number; decimals?: number }) {
  if (k <= 0) return null;
  const c = tone === "sea" ? "#1F5E66" : OLD.red;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: k, transform: `translateY(${(1 - k) * -16}px)`, background: "rgba(255,251,239,0.95)", border: `2.5px solid ${c}`, boxShadow: "6px 7px 0 rgba(30,22,12,0.28)", padding: `${10 * scale}px 20px ${12 * scale}px` }}>
      <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 23 * scale, color: c, whiteSpace: "nowrap" }}>{label}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: 70 * scale, lineHeight: 1.1, color: c, fontVariantNumeric: "tabular-nums" }}>{value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</span>
        <span style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 30 * scale, color: c }}>{unit}</span>
      </div>
      <div style={{ fontFamily: FONT.ui, fontSize: 19 * scale, color: OLD.inkSoft, whiteSpace: "nowrap" }}>{basis}</div>
    </div>
  );
}

/** Small honesty tag ("Illustration; based on available evidence"). */
export function Note({ x, y, text, op, size = 20, anchor = "left" }: { x: number; y: number; text: string; op: number; size?: number; anchor?: "left" | "center" | "right" }) {
  if (op <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: anchor === "center" ? "translateX(-50%)" : anchor === "right" ? "translateX(-100%)" : undefined, opacity: op, fontFamily: FONT.ui, fontStyle: "italic", fontSize: size, color: OLD.ink, background: "rgba(255,251,239,0.86)", padding: "3px 12px 5px", border: `1.5px dashed ${OLD.red}`, whiteSpace: "nowrap" }}>
      {text}
    </div>
  );
}

/** km scale bar (survey style), sized to a round distance for the current zoom. */
export function ScaleBar({ x, y, pxKm, k = 1, light }: { x: number; y: number; pxKm: number; k?: number; light?: boolean }) {
  if (k <= 0) return null;
  const nice = [1, 2, 5, 10, 20, 25, 50].find((v) => v * pxKm >= 150) ?? 50;
  const len = nice * pxKm;
  const c = light ? "#fff" : OLD.ink;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: k }}>
      <svg width={len + 20} height={44} style={{ overflow: "visible" }}>
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={(i * len) / 4} y={8} width={len / 4} height={9} fill={i % 2 ? (light ? "rgba(0,0,0,0.5)" : "#FFFBEF") : c} stroke={c} strokeWidth={1.5} />
        ))}
        <text x={0} y={38} fontFamily={FONT.ui} fontSize={19} fill={c} stroke={light ? "rgba(0,0,0,0.7)" : "#FFFBEF"} strokeWidth={4} paintOrder="stroke">0</text>
        <text x={len} y={38} textAnchor="middle" fontFamily={FONT.ui} fontSize={19} fill={c} stroke={light ? "rgba(0,0,0,0.7)" : "#FFFBEF"} strokeWidth={4} paintOrder="stroke">{nice} km</text>
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------- captions
export type Cap = { a: number; b: number; text: string; hl?: [word: string, at: number][] };

/** Survey label tape: cream strip with an ink rule; each highlighted word turns red ink with a hand underline. */
export function Caption({ caps, t, W, bottom, size, maxW }: { caps: Cap[]; t: number; W: number; bottom: number; size: number; maxW: number }) {
  return (
    <>
      {caps.map((c) => {
        const op = Math.min(ease(t, c.a, c.a + 0.2), 1 - ease(t, c.b - 0.16, c.b));
        if (op <= 0) return null;
        const parts = c.text.split(" ").map((phrase, pi) => {
          const bits: React.ReactNode[] = [];
          let rest = phrase;
          for (const [w, at] of c.hl ?? []) {
            const i = rest.indexOf(w);
            if (i < 0) continue;
            if (i > 0) bits.push(rest.slice(0, i));
            const k = ease(t, at, at + 0.25);
            bits.push(
              <span key={w} style={{ position: "relative", display: "inline-block", color: k > 0.5 ? OLD.red : OLD.ink }}>
                {w}
                <svg style={{ position: "absolute", left: 0, bottom: "-0.06em", width: "100%", height: "0.22em", overflow: "visible" }} viewBox="0 0 100 10" preserveAspectRatio="none">
                  <path d="M1 6 Q30 2 55 6 T99 4" fill="none" stroke={OLD.red} strokeWidth={3} pathLength={1} strokeDasharray={`${k} 1`} vectorEffect="non-scaling-stroke" style={{ strokeWidth: size * 0.08 }} strokeLinecap="round" />
                </svg>
              </span>,
            );
            rest = rest.slice(i + w.length);
          }
          if (rest) bits.push(rest);
          return (
            <span key={pi} style={{ display: "inline-block", whiteSpace: "nowrap", marginRight: "0.28em" }}>
              {bits}
            </span>
          );
        });
        return (
          <div key={c.a} style={{ position: "absolute", left: (W - maxW) / 2, width: maxW, bottom, display: "flex", justifyContent: "center", opacity: op }}>
            <div style={{ transform: `translateY(${(1 - ease(t, c.a, c.a + 0.28, easeOut)) * 14}px) rotate(-0.4deg)`, background: "#FFFBEF", borderTop: `3px solid ${OLD.ink}`, borderBottom: `3px solid ${OLD.ink}`, padding: `${size * 0.16}px ${size * 0.5}px ${size * 0.26}px`, paddingRight: `${size * 0.22}px`, fontFamily: FONT.ui, fontWeight: 700, fontSize: size, lineHeight: 1.36, color: OLD.ink, textAlign: "center", boxShadow: "0 10px 26px rgba(10,14,16,0.4)" }}>
              {parts}
            </div>
          </div>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- hook / chapter / recap / credits
/** Hook headline: the personal question types in on a label tape, then a red survey stamp answers it. */
export function HookTitle({ t, a, stamp, out, q, answer, W, top, size }: { t: number; a: number; stamp: number; out: number; q: string; answer: string; W: number; top: number; size: number }) {
  const op = 1 - ease(t, out - 0.35, out);
  if (t < a || op <= 0) return null;
  const st = ease(t, stamp, stamp + 0.3, backOut);
  return (
    <div style={{ position: "absolute", left: 0, width: W, top, textAlign: "center", opacity: op }}>
      <div style={{ display: "inline-block", background: "rgba(255,251,239,0.96)", borderTop: `4px solid ${OLD.ink}`, borderBottom: `4px solid ${OLD.ink}`, padding: `${size * 0.08}px ${size * 0.4}px ${size * 0.16}px`, boxShadow: "0 14px 34px rgba(10,14,16,0.45)", fontFamily: FONT.sheet, fontSize: size, lineHeight: 1.45, color: OLD.ink, maxWidth: W * 0.9 }}>
        {typed(q, ease(t, a, a + 1.0, (x) => x))}
      </div>
      {st > 0 && (
        <div style={{ marginTop: size * 0.22, display: "table", marginLeft: "auto", marginRight: "auto", transform: `rotate(-5deg) scale(${lerp(1.9, 1, st)})`, opacity: Math.min(1, st * 1.4), border: `${size * 0.06}px solid ${OLD.red}`, outline: `2px solid ${OLD.red}`, outlineOffset: 5, padding: `${size * 0.02}px ${size * 0.32}px ${size * 0.08}px`, fontFamily: FONT.ui, fontWeight: 700, fontSize: size * 0.6, color: OLD.red, background: "rgba(255,251,239,0.92)" }}>
          {answer}
        </div>
      )}
    </div>
  );
}

/**
 * Long-form chapter card (doubles as the Short's re-hook): a new survey sheet slides onto the table over the map,
 * with the re-hook line, the chapter number and title, the era, and a sheet index (one cell per chapter: done,
 * current, next) instead of a stepper.
 */
export function ChapterCard({ t, a, b, W, H, portrait, rehook, no, title, era, chapters, current }: { t: number; a: number; b: number; W: number; H: number; portrait: boolean; rehook: string; no: string; title: string; era: string; chapters: string[]; current: number }) {
  const inK = ease(t, a, a + 0.6, easeOut), outK = ease(t, b - 0.5, b);
  if (inK <= 0 || outK >= 1) return null;
  const k = (d: number) => ease(t, a + d, a + d + 0.4) * (1 - outK);
  const sw = portrait ? W - 70 : W * 0.78, sh = portrait ? H * 0.72 : H * 0.82;
  const cols = portrait ? 1 : chapters.length;
  const cellW = portrait ? sw - 140 : (sw - 140) / cols;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(14,20,22,0.55)", opacity: inK * (1 - outK) }} />
      <div style={{ position: "absolute", left: (W - sw) / 2, top: (H - sh) / 2, width: sw, height: sh, transform: `translate(${(outK * -W * 1.1).toFixed(1)}px, ${((1 - inK) * -H * 0.9).toFixed(1)}px) rotate(${lerp(-7, -1.2, inK) - outK * 6}deg)`, background: OLD.paper, border: `3px solid ${OLD.ink}`, outline: `1.5px solid ${OLD.ink}`, outlineOffset: -14, boxShadow: "18px 24px 0 rgba(10,8,4,0.35)", overflow: "hidden" }}>
        {/* faint graticule on the sheet */}
        <svg width={sw} height={sh} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 14 }, (_, i) => (
            <line key={`v${i}`} x1={(i * sw) / 13} y1={0} x2={(i * sw) / 13} y2={sh} stroke={OLD.inkSoft} strokeWidth={0.8} strokeDasharray="2 6" opacity={0.35} />
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={(i * sh) / 11} x2={sw} y2={(i * sh) / 11} stroke={OLD.inkSoft} strokeWidth={0.8} strokeDasharray="2 6" opacity={0.35} />
          ))}
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: sh * (portrait ? 0.06 : 0.08), textAlign: "center", opacity: k(0.2), fontFamily: FONT.ui, fontWeight: 700, fontSize: portrait ? 50 : 42, lineHeight: 1.35, color: OLD.red, padding: "0 50px" }}>{rehook}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: sh * (portrait ? 0.24 : 0.27), textAlign: "center" }}>
          <div style={{ opacity: k(0.3), fontFamily: FONT.ui, fontWeight: 700, fontSize: portrait ? 38 : 32, letterSpacing: 3, color: OLD.inkSoft }}>{no}</div>
          <div style={{ opacity: k(0.4), transform: `translateY(${(1 - k(0.4)) * 18}px)`, fontFamily: FONT.sheet, fontSize: portrait ? 104 : 96, lineHeight: 1.5, color: OLD.ink }}>{title}</div>
          <div style={{ display: "inline-block", opacity: k(0.55), fontFamily: FONT.num, fontWeight: 700, fontSize: portrait ? 38 : 34, color: OLD.ink, borderTop: `3px solid ${OLD.red}`, paddingTop: 6 }}>{era}</div>
        </div>
        {/* sheet index: one map sheet per chapter */}
        <div style={{ position: "absolute", left: 70, right: 70, bottom: sh * (portrait ? 0.05 : 0.08), display: "grid", gridTemplateColumns: `repeat(${cols}, ${cellW}px)`, gap: 0, opacity: k(0.7) }}>
          {chapters.map((c, i) => {
            const state = i < current ? "done" : i === current ? "now" : "next";
            return (
              <div key={c} style={{ height: portrait ? 62 : 92, border: `2px solid ${OLD.ink}`, marginLeft: !portrait && i ? -2 : 0, marginTop: portrait && i ? -2 : 0, background: state === "now" ? OLD.red : state === "done" ? "rgba(47,42,36,0.12)" : "transparent", display: "flex", alignItems: "center", gap: 12, padding: "0 14px", boxShadow: state === "now" ? `0 0 0 ${4 + 2 * Math.sin(t * 6)}px rgba(200,54,31,0.3)` : undefined, position: "relative", zIndex: state === "now" ? 1 : 0 }}>
                <span style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: portrait ? 28 : 26, color: state === "now" ? "#FFFBEF" : OLD.inkSoft }}>{i + 1}</span>
                <span style={{ fontFamily: FONT.ui, fontWeight: state === "now" ? 700 : 400, fontSize: portrait ? 28 : 27, lineHeight: 1.2, color: state === "now" ? "#FFFBEF" : state === "done" ? OLD.ink : OLD.inkSoft, textDecoration: state === "done" ? "line-through" : undefined }}>{c}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export type RecapKind = "coast" | "ruler" | "erosion";
/** Recap card as a map legend: "Summary" and one row per lesson, each with its map symbol and a red tick. */
export function RecapCard({ t, a, W, H, portrait, title, rows, foot }: { t: number; a: number; W: number; H: number; portrait: boolean; title: string; rows: { kind: RecapKind; text: string; at: number }[]; foot: string }) {
  const k = ease(t, a, a + 0.45, easeOut);
  if (k <= 0) return null;
  const w = portrait ? W - 100 : 1040;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "rgba(14,20,22,0.5)", opacity: k }} />
      <div style={{ position: "absolute", left: (W - w) / 2, top: portrait ? H * 0.2 : H * 0.11, width: w, opacity: k, transform: `translateY(${(1 - k) * 40}px) rotate(-0.5deg)`, background: OLD.paper, border: `3px solid ${OLD.ink}`, outline: `1.5px solid ${OLD.ink}`, outlineOffset: -11, padding: portrait ? "32px 42px 30px" : "26px 46px 24px", boxShadow: "12px 16px 0 rgba(10,8,4,0.3)" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
          <div style={{ fontFamily: FONT.sheet, fontSize: portrait ? 76 : 64, color: OLD.red, lineHeight: 1.45 }}>{title}</div>
          <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: portrait ? 26 : 22, letterSpacing: 2, color: OLD.inkSoft }}>Symbol key</div>
        </div>
        {rows.map((r) => {
          const rk = ease(t, r.at, r.at + 0.35, backOut);
          return (
            <div key={r.text} style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 14, opacity: clamp01(rk), transform: `translateX(${(1 - clamp01(rk)) * -24}px)` }}>
              <svg width={76} height={52} style={{ flex: "none" }}>
                {r.kind === "coast" && (
                  <>
                    <path d="M4 34 Q20 14 36 30 T72 22" fill="none" stroke={OLD.glow} strokeWidth={12} strokeOpacity={0.3} strokeLinecap="round" />
                    <path d="M4 34 Q20 14 36 30 T72 22" fill="none" stroke={OLD.red} strokeWidth={4} strokeLinecap="round" />
                  </>
                )}
                {r.kind === "ruler" && (
                  <>
                    <line x1={6} y1={34} x2={70} y2={34} stroke={OLD.ink} strokeWidth={3.5} />
                    {[6, 22, 38, 54, 70].map((x, i) => (
                      <line key={x} x1={x} y1={i % 4 ? 28 : 22} x2={x} y2={i % 4 ? 40 : 46} stroke={OLD.ink} strokeWidth={2.5} />
                    ))}
                  </>
                )}
                {r.kind === "erosion" && (
                  <>
                    <rect x={6} y={10} width={64} height={32} fill={OLD.glow} fillOpacity={0.25} />
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <line key={i} x1={6 + i * 13} y1={42} x2={18 + i * 13} y2={10} stroke={OLD.red} strokeWidth={3.5} />
                    ))}
                    <rect x={6} y={10} width={64} height={32} fill="none" stroke={OLD.red} strokeWidth={2.5} strokeDasharray="7 5" />
                  </>
                )}
              </svg>
              <div style={{ flex: 1, fontFamily: FONT.ui, fontWeight: 700, fontSize: portrait ? 38 : 34, lineHeight: 1.32, color: OLD.ink }}>{r.text}</div>
              <svg width={44} height={44} style={{ flex: "none" }}>
                <path d="M8 24 L19 34 L38 10" fill="none" stroke={OLD.red} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${ease(t, r.at + 0.2, r.at + 0.5)} 1`} />
              </svg>
            </div>
          );
        })}
        <div style={{ marginTop: 22, paddingTop: 12, borderTop: `2px dashed ${OLD.inkSoft}`, fontFamily: FONT.ui, fontStyle: "italic", fontSize: portrait ? 26 : 23, lineHeight: 1.35, color: OLD.inkSoft, opacity: ease(t, a + 1.3, a + 1.7) }}>{foot}</div>
      </div>
    </>
  );
}

/** Credit strip: one dark translucent band (readable over paper and satellite). Landscape = two lines. */
export function CreditStrip({ credits, W, portrait }: { credits: string[]; W: number; portrait: boolean }) {
  const half = Math.ceil(credits.length / 2);
  const lines = portrait ? credits : [credits.slice(0, half).join(" · "), credits.slice(half).join(" · ")];
  const size = 14;
  return (
    <div style={{ position: "absolute", left: 0, width: W, bottom: 0, background: "rgba(10,16,18,0.62)", padding: portrait ? "6px 18px 10px" : "4px 20px 6px", fontFamily: FONT.ui, fontSize: size, lineHeight: 1.45, color: "rgba(255,255,255,0.86)", textAlign: portrait ? "left" : "right" }}>
      {lines.map((l) => (
        <div key={l} style={{ whiteSpace: portrait ? "normal" : "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l}</div>
      ))}
    </div>
  );
}
