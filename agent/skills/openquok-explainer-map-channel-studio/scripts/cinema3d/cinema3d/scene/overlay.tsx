// Screen-space layer over the 3D (HTML/SVG, so Thai shaping, tone marks and line breaks come from the browser): our
// pin (ground ring + stem + diamond head + paper label), atlas lettering for places, unit tags (paper box, side stripe,
// leader line, anchor dot), a route arrow drawn along a projected path, the title card that shrinks to a chip, the
// credit line and the narration caption ([word] = keyword marker). Sizes are px of a 1080 px short side (k).
// Thai rules for every text: no final full stop, no em dash.
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import * as THREE from "three";
import { SANS, SERIF, backOut, clamp01, ease, win } from "./core";

export const INK = "#251D16";
export const PAPER = "rgba(246,239,224,.93)";
export const CREAM = "#F6EFE0";
export const BRONZE = "#C29A55";

export type Projector = { width: number; height: number; portrait: boolean; t: number; k: number; project: (p: THREE.Vector3 | [number, number, number]) => [number, number, boolean] };
const Ctx = createContext<Projector | null>(null);
export const ProjectorProvider = ({ value, children }: { value: Projector; children: ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
const useP = () => {
  const p = useContext(Ctx);
  if (!p) throw new Error("overlay outside ProjectorProvider");
  return p;
};
const inFrame = (P: Projector, x: number, y: number, m = 0.02) => x > -m * P.width && x < P.width * (1 + m) && y > -m * P.height && y < P.height * (1 + m);
type V3 = [number, number, number];

/** Pin: a ring on the ground, a stem, a diamond head and a paper label beside it. */
export function Pin({ at, text, t0, t1, side: want = 1, stem = 110 }: { at: V3; text: string; t0: number; t1: number; side?: 1 | -1; stem?: number }) {
  const P = useP();
  const vis = win(P.t, t0, t1, 0.4);
  const [x, y, front] = P.project(at);
  if (vis <= 0 || !front || !inFrame(P, x, y, -0.03)) return null;
  const k = P.k;
  // the label flips to the other side of the stem when it would leave the frame
  const labelW = (text.length * 0.5 + 2) * 40 * k;
  const side = want > 0 ? (x + 26 * k + labelW > 0.97 * P.width ? -1 : 1) : x - 26 * k - labelW < 0.03 * P.width ? 1 : -1;
  const grow = ease(P.t, t0, t0 + 0.6);
  const pop = backOut(clamp01((P.t - t0 - 0.35) / 0.45));
  const hy = y - stem * k * grow;
  const pulse = ((P.t - t0) * 0.6) % 1;
  const label: CSSProperties = {
    position: "absolute",
    left: x + side * 26 * k,
    top: hy,
    transform: `translate(${side > 0 ? "0" : "-100%"}, -50%) scale(${0.7 + 0.3 * pop})`,
    transformOrigin: side > 0 ? "left center" : "right center",
    background: PAPER,
    color: INK,
    font: `600 ${40 * k}px ${SERIF}`,
    padding: `${6 * k}px ${18 * k}px ${9 * k}px`,
    borderRadius: 3 * k,
    borderLeft: side > 0 ? `${6 * k}px solid ${BRONZE}` : undefined,
    borderRight: side < 0 ? `${6 * k}px solid ${BRONZE}` : undefined,
    boxShadow: `0 ${6 * k}px ${22 * k}px rgba(10,8,6,.35)`,
    whiteSpace: "nowrap",
    opacity: clamp01(pop * 1.4),
    lineHeight: 1.25,
  };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: vis }}>
      <svg width={P.width} height={P.height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <ellipse cx={x} cy={y} rx={(14 + 34 * pulse) * k} ry={(5 + 12 * pulse) * k} fill="none" stroke={CREAM} strokeWidth={2.4 * k} opacity={(1 - pulse) * 0.9} />
        <ellipse cx={x} cy={y} rx={9 * k} ry={3.4 * k} fill={BRONZE} stroke={INK} strokeWidth={1.5 * k} />
        <line x1={x} y1={y} x2={x} y2={hy} stroke={CREAM} strokeWidth={2.6 * k} />
        <rect x={x - 11 * k} y={hy - 11 * k} width={22 * k} height={22 * k} transform={`rotate(45 ${x} ${hy})`} fill={CREAM} stroke={BRONZE} strokeWidth={3 * k} />
        <circle cx={x} cy={hy} r={3.2 * k} fill={INK} />
      </svg>
      <div style={label}>{text}</div>
    </div>
  );
}

/** Atlas lettering laid on a place (no box): spaced serif italic with a soft halo. */
export function PlaceName({ at, text, t0, t1, size = 46 }: { at: V3; text: string; t0: number; t1: number; size?: number }) {
  const P = useP();
  const [x, y, front] = P.project(at);
  const k = P.k;
  // fades out before the lettering reaches the frame edge (never a half word on screen)
  const half = text.length * size * k * 0.32;
  const edge = Math.min(x - half, P.width - x - half, y - size * k, P.height - y - size * k);
  const vis = win(P.t, t0, t1, 0.5) * Math.min(1, Math.max(0, edge / (0.04 * P.width)));
  if (vis <= 0 || !front) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        font: `italic 400 ${size * k}px ${SERIF}`,
        letterSpacing: "0.12em",
        color: CREAM,
        opacity: vis * 0.95,
        textShadow: `0 0 ${10 * k}px rgba(20,14,8,.75), 0 ${2 * k}px ${4 * k}px rgba(20,14,8,.6)`,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
}

/** Unit tag: paper box with the side's colour stripe on a leader line to the unit (d = label offset as a share of the
 *  frame width; dP for 9:16). */
export function UnitTag({ at, text, sub, color, t0, t1, d, dP }: { at: V3; text: string; sub?: string; color: string; t0: number; t1: number; d: [number, number]; dP?: [number, number] }) {
  const P = useP();
  const vis = win(P.t, t0, t1, 0.35);
  const [ax, ay, front] = P.project(at);
  if (vis <= 0 || !front || !inFrame(P, ax, ay, -0.02)) return null;
  const k = P.k;
  const off = P.portrait && dP ? dP : d;
  const right = off[0] >= 0;
  const est = (Math.max(text.length, (sub ?? "").length * 0.6) * 0.55 + 2) * 40 * k;
  const ex = Math.min(Math.max(ax + off[0] * P.width, right ? 0.04 * P.width : est + 0.04 * P.width), right ? 0.96 * P.width - est : 0.96 * P.width);
  const ey = Math.min(Math.max(ay + off[1] * P.width, 0.08 * P.height), 0.9 * P.height);
  const grow = ease(P.t, t0, t0 + 0.4);
  const pop = backOut(clamp01((P.t - t0 - 0.25) / 0.4));
  return (
    <div style={{ position: "absolute", inset: 0, opacity: vis }}>
      <svg width={P.width} height={P.height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <line x1={ax} y1={ay} x2={ax + (ex - ax) * grow} y2={ay + (ey - ay) * grow} stroke={CREAM} strokeWidth={2.6 * k} strokeLinecap="round" />
        <circle cx={ax} cy={ay} r={13 * k} fill="none" stroke={CREAM} strokeWidth={2 * k} opacity={0.8} />
        <circle cx={ax} cy={ay} r={6.5 * k} fill={color} stroke={CREAM} strokeWidth={2.2 * k} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: ex + (right ? 6 : -6) * k,
          top: ey,
          transform: `translate(${right ? "0" : "-100%"}, -50%) scale(${0.7 + 0.3 * pop})`,
          transformOrigin: right ? "left center" : "right center",
          opacity: clamp01(pop * 1.4),
          background: PAPER,
          color: INK,
          borderLeft: `${9 * k}px solid ${color}`,
          borderRadius: 3 * k,
          padding: `${7 * k}px ${18 * k}px ${9 * k}px`,
          boxShadow: `0 ${6 * k}px ${22 * k}px rgba(10,8,6,.35)`,
          whiteSpace: "nowrap",
          lineHeight: 1.22,
        }}
      >
        <div style={{ font: `600 ${38 * k}px ${SERIF}` }}>{text}</div>
        {sub ? <div style={{ font: `400 ${22 * k}px ${SANS}`, opacity: 0.78, marginTop: 2 * k }}>{sub}</div> : null}
      </div>
    </div>
  );
}

/** Route arrow on the ground/water: a dashed line that grows along the projected path (over `draw` seconds), with a head. */
export function RouteArrow({ path, color, t0, t1, draw = 1.6 }: { path: V3[]; color: string; t0: number; t1: number; draw?: number }) {
  const P = useP();
  const vis = win(P.t, t0, t1, 0.4);
  if (vis <= 0) return null;
  const k = P.k;
  const pts = path.map((p) => P.project(p)).filter((p) => p[2]);
  if (pts.length < 2) return null;
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = segs.reduce((a, c) => a + c, 0);
  const drawn = total * ease(P.t, t0, t0 + draw);
  let acc = 0;
  const out: [number, number][] = [[pts[0][0], pts[0][1]]];
  for (let i = 0; i < segs.length && acc < drawn; i++) {
    const f = Math.min(1, (drawn - acc) / segs[i]);
    out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]);
    acc += segs[i];
  }
  const d = out.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [hx, hy] = out[out.length - 1];
  const [px, py] = out[Math.max(0, out.length - 2)];
  const ang = (Math.atan2(hy - py, hx - px) * 180) / Math.PI;
  const dash = `${16 * k} ${11 * k}`;
  return (
    <svg width={P.width} height={P.height} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: vis }}>
      <path d={d} fill="none" stroke="rgba(20,12,24,.45)" strokeWidth={9 * k} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={CREAM} strokeWidth={5.5 * k} strokeDasharray={dash} strokeDashoffset={-P.t * 40 * k} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={2.6 * k} strokeDasharray={dash} strokeDashoffset={-P.t * 40 * k} strokeLinecap="round" />
      <g transform={`translate(${hx} ${hy}) rotate(${ang})`}>
        <path d={`M ${8 * k} 0 L ${-16 * k} ${-12 * k} L ${-10 * k} 0 L ${-16 * k} ${12 * k} Z`} fill={CREAM} stroke={color} strokeWidth={2.5 * k} strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Title card: the event, a bronze rule and the date line; full size at the open (visible on frame 0, so the poster
 *  says what the clip is), then a small chip until the end. */
export function TitleCard({ title, era, chip, t1 }: { title: string; era: string; chip?: string; t1: number }) {
  const P = useP();
  const k = P.k;
  const big = 1 - ease(P.t, t1 - 0.6, t1);
  const small = chip ? ease(P.t, t1 - 0.3, t1 + 0.4) : 0;
  const top = P.portrait ? 0.115 * P.height : 0.11 * P.height;
  const shadow = `0 ${2 * k}px ${18 * k}px rgba(8,6,4,.55)`;
  // 9:16: a centred block across the frame (a long title wraps evenly); 16:9: left-aligned from 6 % of the width
  const place: CSSProperties = P.portrait ? { left: 0.05 * P.width, right: 0.05 * P.width, textAlign: "center" } : { left: 0.06 * P.width, maxWidth: P.width * 0.6 };
  return (
    <>
      {big > 0 ? (
        <div style={{ position: "absolute", top, ...place, color: CREAM, opacity: big, textShadow: shadow }}>
          <div style={{ font: `600 ${36 * k}px ${SERIF}`, letterSpacing: "0.05em", opacity: 0.92 }}>{title}</div>
          <div style={{ width: 120 * k, height: 3 * k, background: BRONZE, margin: `${12 * k}px ${P.portrait ? "auto" : "0"} ${8 * k}px` }} />
          <div style={{ font: `600 ${76 * k}px ${SERIF}`, lineHeight: 1.12, whiteSpace: "nowrap" }}>{era}</div>
        </div>
      ) : null}
      {small > 0 ? (
        <div
          style={{
            position: "absolute",
            left: P.portrait ? P.width / 2 : 0.04 * P.width,
            top: P.portrait ? 0.075 * P.height : 0.06 * P.height,
            transform: P.portrait ? "translateX(-50%)" : undefined,
            opacity: small,
            background: "rgba(24,18,13,.55)",
            border: `${1.5 * k}px solid rgba(194,154,85,.8)`,
            color: CREAM,
            font: `600 ${26 * k}px ${SERIF}`,
            padding: `${5 * k}px ${16 * k}px ${7 * k}px`,
            borderRadius: 3 * k,
            whiteSpace: "nowrap",
          }}
        >
          {chip}
        </div>
      ) : null}
    </>
  );
}

/** Data credit line (bottom left in 16:9, above the Shorts UI in 9:16). */
export function Credits({ text, t0 }: { text: string; t0: number }) {
  const P = useP();
  const k = P.k;
  const vis = ease(P.t, t0, t0 + 0.6);
  if (vis <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 36 * k,
        right: P.portrait ? 150 * k : undefined,
        bottom: P.portrait ? P.height * 0.14 : 24 * k,
        font: `400 ${19 * k}px ${SANS}`,
        color: CREAM,
        opacity: 0.8 * vis,
        lineHeight: 1.4,
        textShadow: `0 ${1 * k}px ${6 * k}px rgba(0,0,0,.7)`,
        background: "rgba(14,10,8,.5)",
        padding: `${6 * k}px ${12 * k}px`,
        borderRadius: 3 * k,
        maxWidth: P.portrait ? undefined : P.width * 0.62,
      }}
    >
      {text}
    </div>
  );
}

export type Beat = { t: number; end: number; text: string };
/** Narration caption: one line per beat, timed by the whisper-placed narration; [word] sits on the bronze marker, "|"
 *  breaks the line in 9:16. */
export function Caption({ beats, size = 44 }: { beats: Beat[]; size?: number }) {
  const P = useP();
  const k = P.k;
  const b = beats.find((x) => P.t >= x.t && P.t < x.end);
  if (!b) return null;
  const vis = win(P.t, b.t, b.end, 0.2);
  // "|" in a caption = the line break for 9:16 (a space in 16:9), so Thai never breaks inside a phrase
  const parts = b.text.split(/(\[[^\]]+\]|\|)/).filter(Boolean);
  const top = (P.portrait ? 0.72 : 0.84) * P.height;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, transform: `translateY(-50%) translateY(${(1 - vis) * 14 * k}px)`, display: "flex", justifyContent: "center", opacity: vis }}>
      <div style={{ maxWidth: P.portrait ? P.width * 0.86 : P.width * 0.72, background: "rgba(16,12,9,.74)", color: CREAM, font: `600 ${size * k}px ${SANS}`, lineHeight: 1.45, padding: `${10 * k}px ${26 * k}px ${14 * k}px`, borderRadius: 6 * k, textAlign: "center" }}>
        {parts.map((p, i) =>
          p === "|" ? (
            P.portrait ? <br key={i} /> : <span key={i}> </span>
          ) : p.startsWith("[") ? (
            <span key={i} style={{ background: BRONZE, color: INK, padding: `0 ${10 * k}px`, borderRadius: 6 * k, margin: `0 ${4 * k}px`, whiteSpace: "nowrap" }}>
              {p.slice(1, -1)}
            </span>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
      </div>
    </div>
  );
}
