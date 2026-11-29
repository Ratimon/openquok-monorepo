// m60 History HUD chrome (our own design), drawn in one of two themes (M60_THEMES, React context M60Theme):
//   heritage (default, every showcase render): an aged satellite map under dark lacquer panels with thin gold rules,
//     a lacquer-red chapter seal, condensed display titles and serif captions with a dark umber keyline; cards
//     reveal like a brush stroke left to right; no glow, no scan lines.
//   neon (option, `--props '{"m60Theme":"neon"}'`): the first night-ops look, glass panels, jade/plum glow, scan lines.
// Both share the layout: corner frame, chapter tab with beads (top left), era counter in B.E. with C.E. (top right),
// chapter title cards, headline cards, evidence cards, re-hook card, word-timed captions, and the inset stage panel
// tied to its map pin by a leader line. Palette, type and shapes are ours.
import { createContext, useContext, type ReactNode } from "react";
import { getInputProps } from "remotion";
import { clamp01, ease, easeOut, lerp } from "./core";
import { F } from "./fonts";
import type { CapChunk } from "./m60-episode";

type Colors = {
  space: string; // behind the globe and the frame
  ink: string; // darkest panel / disc fill
  panel: string; // HUD panel fill
  panelHi: string; // title-card panel fill
  rule: string; // frame and panel rules
  text: string;
  dim: string;
  keyline: string; // stroke around text floating on the map
  siam: string;
  siamHi: string;
  burma: string;
  burmaHi: string;
  neutral: string;
  neutralEdge: string;
  border: string; // realm border ink (heritage) / unused glow edge (neon uses siamHi etc.)
  accent: string; // gold: era, kickers, leader line
  hot: string; // fire, ember
  seal: string; // chapter number block
  sealText: string;
  paper: string; // evidence card, icon seals
  paperInk: string;
};
export interface M60Theme {
  id: "heritage" | "neon";
  c: Colors;
  font: { hud: string; num: string; title: string; cap: string; body: string };
  /** neon: blurred glows, scan lines, pulsing rings; heritage: flat ink and paper */
  glow: boolean;
  /** satellite grade (src/kit/satellite.tsx skin grades) and the globe rim colour */
  sat: { grade: "night" | "paper"; gradeA: string; gradeB: string; dark: number; rim: string };
  /** vignette colour at the frame edge */
  vignette: string;
}

const NEON: M60Theme = {
  id: "neon",
  c: {
    space: "#03060C", ink: "#060B14", panel: "rgba(5,10,20,0.72)", panelHi: "rgba(10,20,34,0.86)", rule: "rgba(150,220,210,0.55)",
    text: "#F4F7FA", dim: "rgba(214,226,236,0.72)", keyline: "rgba(3,6,12,0.9)",
    siam: "#2EE6B6", siamHi: "#A8FFE6", burma: "#C77DFF", burmaHi: "#EBD3FF", neutral: "#8A9BB4", neutralEdge: "#C9D4E4", border: "#A8FFE6",
    accent: "#FFCB5C", hot: "#FF8A3D", seal: "#2EE6B6", sealText: "#060B14", paper: "rgba(236,240,232,0.94)", paperInk: "#10151C",
  },
  font: { hud: F("Barlow Condensed"), num: F("Barlow Condensed"), title: F("Inter"), cap: F("Inter"), body: F("Barlow") },
  glow: true,
  sat: { grade: "night", gradeA: "#02050B", gradeB: "#7FA4B8", dark: 0.95, rim: "#3A6F7A" },
  vignette: "rgba(2,4,9,0.6)",
};
const HERITAGE: M60Theme = {
  id: "heritage",
  c: {
    space: "#170F09", ink: "#1E140D", panel: "rgba(30,19,12,0.86)", panelHi: "rgba(36,23,14,0.92)", rule: "rgba(205,168,96,0.75)",
    text: "#F5EBD3", dim: "rgba(236,222,192,0.82)", keyline: "rgba(28,17,9,0.92)",
    siam: "#C99A3A", siamHi: "#F2D58E", burma: "#A3412F", burmaHi: "#EDB7A5", neutral: "#5F6A72", neutralEdge: "#3B3A36", border: "#2A1A0E",
    accent: "#D8B25E", hot: "#C4542B", seal: "#7A2116", sealText: "#F3DDA0", paper: "rgba(239,226,196,0.97)", paperInk: "#2A1B10",
  },
  font: { hud: F("DM Sans"), num: F("IBM Plex Sans"), title: F("Oswald"), cap: F("IBM Plex Sans"), body: F("DM Sans") },
  glow: false,
  sat: { grade: "paper", gradeA: "#2B1D11", gradeB: "#E4CFA0", dark: 0.82, rim: "#8A6A3E" },
  vignette: "rgba(26,15,7,0.66)",
};
export const M60_THEMES = { heritage: HERITAGE, neon: NEON } as const;
/** The theme a render uses: input prop `m60Theme` ("heritage" default, or "neon"). */
export const themeFromProps = (): M60Theme => M60_THEMES[(getInputProps() as { m60Theme?: keyof typeof M60_THEMES }).m60Theme ?? "heritage"] ?? HERITAGE;
export const M60Theme = createContext<M60Theme>(HERITAGE);
export const useM60 = () => useContext(M60Theme);
/** Side colours for the painted stage (period cloth: arm bands, banners), the same in both themes. */
export const STAGE_SIDE = { siam: "#D3A23A", burma: "#A8402F" } as const;
export const sideOf = (th: M60Theme, side: "siam" | "burma") => (side === "siam" ? { fill: th.c.siam, edge: th.c.siamHi } : { fill: th.c.burma, edge: th.c.burmaHi });

/** 0..1 in, hold, out: ramps of `r` s at both ends of [a, b]. */
export const span = (t: number, a: number, b: number, r = 0.3) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

/** Paper grain over the whole frame (heritage): a cached SVG noise tile, multiplied, static. */
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0 0.16  0 0 0 1.1 -0.38'/></filter><rect width='320' height='320' filter='url(#n)'/></svg>`,
)}")`;
export function Grain({ op = 0.5 }: { op?: number }) {
  const th = useM60();
  if (th.glow) return null;
  return <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: GRAIN, backgroundSize: "320px 320px", mixBlendMode: "multiply", opacity: op }} />;
}

/** Corner frame inset `m` px from the edge: neon brackets; heritage a double gold rule corner with a small diamond. */
export function Brackets({ W, H: Hh, m, len, op = 1 }: { W: number; H: number; m: number; len: number; op?: number }) {
  const th = useM60();
  const c = [
    [m, m, 1, 1],
    [W - m, m, -1, 1],
    [m, Hh - m, 1, -1],
    [W - m, Hh - m, -1, -1],
  ];
  return (
    <svg width={W} height={Hh} style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: op }}>
      {c.map(([x, y, sx, sy], i) =>
        th.glow ? (
          <path key={i} d={`M${x} ${y + sy * len} L${x} ${y} L${x + sx * len} ${y}`} fill="none" stroke={th.c.rule} strokeWidth={2} />
        ) : (
          <g key={i} fill="none" stroke={th.c.rule}>
            <path d={`M${x} ${y + sy * len} L${x} ${y} L${x + sx * len} ${y}`} strokeWidth={2} />
            <path d={`M${x + sx * 7} ${y + sy * len * 0.62} L${x + sx * 7} ${y + sy * 7} L${x + sx * len * 0.62} ${y + sy * 7}`} strokeWidth={1} />
            <path d={`M${x + sx * 7} ${y + sy * 1} l${sx * 6} ${sy * 6} l${-sx * 6} ${sy * 6} l${-sx * 6} ${-sy * 6}Z`} transform={`translate(${-sx * 7} ${-sy * 7})`} fill={th.c.rule} stroke="none" />
          </g>
        ),
      )}
    </svg>
  );
}

/** Chapter tab (top left): number block (neon notched jade; heritage lacquer-red seal) + chapter name, chapter beads. */
export function ChapterTab({ x, y, u, n, total, title, k, pulse }: { x: number; y: number; u: number; n: number; total: number; title: string; k: number; pulse: number }) {
  const th = useM60();
  if (k <= 0) return null;
  const { c, font } = th;
  const h = 58 * u;
  const notch = th.glow ? `polygon(0 0, 100% 0, calc(100% - ${14 * u}px) 100%, 0 100%)` : undefined;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: k, transform: `translateX(${(1 - k) * -30}px)` }}>
      <div style={{ display: "flex", alignItems: "stretch", height: h }}>
        <div
          style={{
            background: c.seal,
            color: c.sealText,
            fontFamily: font.hud,
            fontWeight: th.glow ? 700 : 600,
            fontSize: 26 * u,
            padding: `0 ${22 * u}px 0 ${16 * u}px`,
            display: "flex",
            alignItems: "center",
            clipPath: notch,
            letterSpacing: 1,
            boxShadow: th.glow ? `0 0 ${24 * pulse}px ${c.siam}` : `inset 0 0 0 ${1.5 * u}px ${c.accent}`,
            outline: th.glow ? undefined : `${1 * u}px solid rgba(216,178,94,${0.35 + 0.4 * pulse})`,
            outlineOffset: th.glow ? undefined : 3 * u,
          }}
        >
          Ch. {th.glow ? String(n).padStart(2, "0") : n}
        </div>
        <div
          style={{
            marginLeft: th.glow ? -8 * u : 6 * u,
            background: c.panel,
            borderBottom: `${(th.glow ? 3 : 2) * u}px solid ${th.glow ? c.siam : c.accent}`,
            borderTop: th.glow ? undefined : `${1 * u}px solid ${c.rule}`,
            color: c.text,
            fontFamily: th.glow ? font.title : font.cap,
            fontWeight: th.glow ? 600 : 700,
            fontSize: 30 * u,
            padding: `0 ${22 * u}px 0 ${24 * u}px`,
            display: "flex",
            alignItems: "center",
            whiteSpace: "nowrap",
            clipPath: th.glow ? `polygon(${14 * u}px 0, 100% 0, 100% 100%, 0 100%)` : undefined,
          }}
        >
          {title}
        </div>
      </div>
      <div style={{ display: "flex", gap: 6 * u, marginTop: 10 * u, marginLeft: 4 * u }}>
        {Array.from({ length: total }, (_, i) =>
          th.glow ? (
            <div key={i} style={{ width: 20 * u, height: 6 * u, background: i < n ? c.siam : "rgba(160,190,210,0.28)", opacity: i === n - 1 ? 0.6 + 0.4 * pulse : 1 }} />
          ) : (
            <div key={i} style={{ width: 11 * u, height: 11 * u, transform: "rotate(45deg)", margin: `0 ${2 * u}px`, background: i < n ? c.accent : "rgba(30,19,12,0.7)", border: `${1.5 * u}px solid ${c.accent}`, opacity: i === n - 1 ? 0.65 + 0.35 * pulse : 1 }} />
          ),
        )}
      </div>
    </div>
  );
}

/** Rolling digits (each column turns through the digits in between, left columns first). */
function Roll({ from, to, k, size, color, weight = 700 }: { from: number; to: number; k: number; size: number; color: string; weight?: number }) {
  const th = useM60();
  const a = String(from).padStart(4, "0"), b = String(to).padStart(4, "0");
  return (
    <div style={{ display: "flex", height: size * 1.1, overflow: "hidden", fontFamily: th.font.num, fontSize: size, fontWeight: weight, color, lineHeight: 1.1 }}>
      {b.split("").map((d, i) => {
        const da = +a[i], db = +d;
        const steps = (db - da + 10) % 10;
        const pos = da + steps * ease(k, i * 0.1, 0.55 + i * 0.12, easeOut);
        return (
          <div key={i} style={{ position: "relative", width: size * 0.6, height: size * 1.1 }}>
            {[0, 1].map((j) => (
              <div key={j} style={{ position: "absolute", left: 0, right: 0, textAlign: "center", top: (j - (pos % 1)) * size * 1.1 }}>
                {(Math.floor(pos) + j) % 10}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** Era counter (top right): "B.E." + rolling year, C.E. and an optional month line under it. */
export function EraBoard({ x, y, u, from, to, k, month, flash }: { x: number; y: number; u: number; from: number; to: number; k: number; month?: string; flash: number }) {
  const { c, font, glow } = useM60();
  const ce = (v: number) => v - 543;
  return (
    <div style={{ position: "absolute", right: x, top: y, textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 10 * u,
          background: c.panel,
          padding: `${4 * u}px ${16 * u}px ${2 * u}px`,
          borderRight: glow ? `${4 * u}px solid ${c.accent}` : undefined,
          border: glow ? undefined : `${1.5 * u}px solid ${c.rule}`,
          outline: glow ? undefined : `${1 * u}px solid rgba(216,178,94,0.4)`,
          outlineOffset: glow ? undefined : 4 * u,
          boxShadow: glow ? `0 0 ${30 * flash}px rgba(255,203,92,${0.6 * flash})` : `inset 0 0 0 ${200 * u}px rgba(216,178,94,${0.16 * flash})`,
        }}
      >
        <div style={{ fontFamily: font.hud, fontSize: 24 * u, color: c.accent, fontWeight: glow ? 700 : 600 }}>B.E.</div>
        <Roll from={from} to={to} k={k} size={52 * u} color={c.text} />
      </div>
      <div style={{ display: "flex", gap: 12 * u, marginTop: (glow ? 6 : 10) * u, fontFamily: font.hud, fontSize: 21 * u, color: c.dim, letterSpacing: 1, textShadow: glow ? undefined : `0 0 ${4 * u}px ${c.keyline}, 0 1px 2px ${c.keyline}` }}>
        {month && <span style={{ color: c.accent }}>{month}</span>}
        <span>C.E. {Math.round(lerp(ce(from), ce(to), clamp01(k)))}</span>
      </div>
    </div>
  );
}

/** Chapter title card: neon wipes down from a scan line; heritage reveals left to right like a brush stroke on lacquer.
 *  Kicker, big title over an underline rule, era range; out by sliding left. */
export function TitleCard({ x, y, w, u, t, a, b, kicker, title, era, n }: { x: number; y: number; w: number; u: number; t: number; a: number; b: number; kicker: string; title: string; era: string; n?: number }) {
  const { c, font, glow } = useM60();
  const k = span(t, a, b, 0.35);
  if (k <= 0) return null;
  const wipe = ease(t, a, a + (glow ? 0.55 : 0.7), easeOut);
  const line = ease(t, a + 0.3, a + 0.9, easeOut);
  const out = ease(t, b - 0.35, b);
  const reveal = glow ? `inset(0 0 ${(1 - wipe) * 100}% 0)` : `inset(0 ${(1 - wipe) * 100}% 0 0)`;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: 1 - out, transform: `translateX(${-out * 60}px)` }}>
      <div
        style={{
          position: "relative",
          padding: `${22 * u}px ${30 * u}px ${26 * u}px`,
          background: glow ? `linear-gradient(90deg, ${c.panelHi}, rgba(6,12,22,0.55) 80%, rgba(6,12,22,0))` : `linear-gradient(90deg, ${c.panelHi}, rgba(36,23,14,0.8) 70%, rgba(36,23,14,0))`,
          borderTop: glow ? undefined : `${1.5 * u}px solid ${c.rule}`,
          borderBottom: glow ? undefined : `${1.5 * u}px solid ${c.rule}`,
          clipPath: reveal,
        }}
      >
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5 * u, background: glow ? c.siam : c.seal, borderRight: glow ? undefined : `${1.5 * u}px solid ${c.accent}` }} />
        <div style={{ fontFamily: font.body, fontWeight: 600, fontSize: 25 * u, color: c.accent, letterSpacing: 1.5 }}>
          {n !== undefined && <span style={{ fontFamily: font.hud, fontWeight: glow ? 700 : 600, color: glow ? c.siam : c.text, marginRight: 12 * u }}>Ch. {glow ? String(n).padStart(2, "0") : n}</span>}
          {kicker}
        </div>
        <div
          style={{
            fontFamily: font.title,
            fontWeight: glow ? 800 : 400,
            fontSize: (glow ? 76 : 70) * u,
            lineHeight: glow ? 1.18 : 1.32,
            color: c.text,
            marginTop: 6 * u,
            whiteSpace: "pre-line",
            textShadow: glow ? `0 0 24px rgba(46,230,182,0.35), 0 3px 0 rgba(0,0,0,0.5)` : `0 3px 0 rgba(0,0,0,0.45)`,
          }}
        >
          {title}
        </div>
        <div style={{ height: (glow ? 5 : 3) * u, width: `${line * 62}%`, background: glow ? `linear-gradient(90deg, ${c.siam}, rgba(46,230,182,0))` : `linear-gradient(90deg, ${c.accent}, rgba(216,178,94,0))`, marginTop: 10 * u }} />
        <div style={{ fontFamily: font.hud, fontSize: 26 * u, color: c.dim, marginTop: 10 * u, letterSpacing: 2 }}>{era}</div>
      </div>
      {glow && wipe < 1 && <div style={{ position: "absolute", left: 0, right: 0, top: `${wipe * 100}%`, height: 3 * u, background: c.siamHi, boxShadow: `0 0 18px ${c.siam}` }} />}
    </div>
  );
}

/** Centred caption: big Thai with a dark keyline; the spoken keyword turns accent with an underline stroke
 *  (neon: jade glow bar; heritage: gold brush underline, no glow). */
export function Captions({ caps, t, cx, y, w, u }: { caps: CapChunk[]; t: number; cx: number; y: number; w: number; u: number }) {
  const { c, font, glow } = useM60();
  const cap = caps.find((x) => t >= x.a && t < x.b);
  if (!cap) return null;
  const k = ease(t, cap.a, cap.a + 0.12);
  const size = 54 * u;
  const bar = glow ? c.siam : c.accent;
  const parts: ReactNode[] = [];
  let rest = cap.text;
  for (const [word, at] of cap.hl) {
    const i = rest.indexOf(word);
    if (i < 0) continue;
    parts.push(rest.slice(0, i));
    const on = ease(t, at - 0.05, at + 0.2, easeOut);
    parts.push(
      <span key={word + at} style={{ position: "relative", whiteSpace: "nowrap", color: on > 0.5 ? c.siamHi : c.text }}>
        <span
          style={{
            position: "absolute",
            left: -6 * u,
            right: -6 * u,
            bottom: size * 0.02,
            height: size * (glow ? 0.16 : 0.12),
            background: bar,
            borderRadius: glow ? undefined : `${size * 0.1}px ${size * 0.03}px ${size * 0.1}px ${size * 0.04}px`,
            transformOrigin: "left",
            transform: `scaleX(${on})${glow ? "" : " skewX(-12deg)"}`,
            boxShadow: glow ? `0 0 14px ${c.siam}` : `0 0 0 ${2 * u}px ${c.keyline}`,
          }}
        />
        <span style={{ position: "relative" }}>{word}</span>
      </span>,
    );
    rest = rest.slice(i + word.length);
  }
  parts.push(rest);
  return (
    <div style={{ position: "absolute", left: cx - w / 2, width: w, top: y, textAlign: "center", opacity: k, transform: `scale(${0.96 + 0.04 * k})` }}>
      <span
        style={{
          fontFamily: font.cap,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.35,
          color: c.text,
          WebkitTextStroke: `${7 * u}px ${c.keyline}`,
          paintOrder: "stroke fill",
          textShadow: "0 4px 14px rgba(0,0,0,0.6)",
        }}
      >
        {parts}
      </span>
    </div>
  );
}

/** Inset stage window tied to its map pin by a leader line. Neon: bracketed monitor, scan lines, REC dot.
 *  Heritage: a framed painting, double gold rule with corner diamonds, lacquer label with a red seal dot. */
export function StageFrame({ x, y, w, h, u, k, label, pin, t, children }: { x: number; y: number; w: number; h: number; u: number; k: number; label: string; pin: [number, number] | null; t: number; children: ReactNode }) {
  const { c, font, glow } = useM60();
  if (k <= 0) return null;
  const open = ease(k, 0, 1, easeOut);
  const hh = h * open;
  const top = y + (h - hh) / 2;
  const br = 26 * u;
  const anchor: [number, number] = pin && pin[1] < y ? [x + w * 0.5, y] : [x + w * 0.5, y + h];
  return (
    <>
      {pin && (
        <svg width={x + w + 2000} height={y + h + 2000} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", overflow: "visible" }}>
          {!glow && <line x1={pin[0]} y1={pin[1]} x2={lerp(pin[0], anchor[0], open)} y2={lerp(pin[1], anchor[1], open)} stroke={c.keyline} strokeWidth={5.5 * u} strokeDasharray={`${8 * u} ${6 * u}`} opacity={0.6 * k} />}
          <line x1={pin[0]} y1={pin[1]} x2={lerp(pin[0], anchor[0], open)} y2={lerp(pin[1], anchor[1], open)} stroke={c.accent} strokeWidth={2.5 * u} strokeDasharray={`${8 * u} ${6 * u}`} opacity={0.9 * k} />
          <circle cx={pin[0]} cy={pin[1]} r={10 * u} fill={glow ? "none" : c.seal} stroke={c.accent} strokeWidth={3 * u} opacity={k} />
          <circle cx={pin[0]} cy={pin[1]} r={4 * u} fill={c.accent} opacity={k} />
        </svg>
      )}
      <div
        style={{
          position: "absolute",
          left: x,
          top,
          width: w,
          height: hh,
          opacity: Math.min(1, k * 2),
          overflow: "hidden",
          background: c.ink,
          boxShadow: glow ? `0 10px 40px rgba(0,0,0,0.65), 0 0 0 ${2 * u}px rgba(255,203,92,0.55)` : `0 10px 36px rgba(20,10,4,0.7), 0 0 0 ${3 * u}px ${c.ink}, 0 0 0 ${5 * u}px ${c.accent}, 0 0 0 ${9 * u}px ${c.ink}, 0 0 0 ${10 * u}px rgba(216,178,94,0.55)`,
        }}
      >
        <div style={{ position: "absolute", left: 0, top: (hh - h) / 2, width: w, height: h }}>{children}</div>
        {glow ? (
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.08) 0 2px, rgba(0,0,0,0) 2px 4px)", pointerEvents: "none" }} />
        ) : (
          <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 40px rgba(60,35,15,0.45)", background: "rgba(150,100,40,0.06)", mixBlendMode: "multiply", pointerEvents: "none" }} />
        )}
      </div>
      <svg width={w + 40} height={h + 40} style={{ position: "absolute", left: x - 20, top: top - 20, pointerEvents: "none", opacity: k, overflow: "visible" }}>
        {glow
          ? [
              [20, 20, 1, 1],
              [w + 20, 20, -1, 1],
              [20, hh + 20, 1, -1],
              [w + 20, hh + 20, -1, -1],
            ].map(([bx, by, sx, sy], i) => <path key={i} d={`M${bx - sx * 10} ${by - sy * 10 + sy * br} L${bx - sx * 10} ${by - sy * 10} L${bx - sx * 10 + sx * br} ${by - sy * 10}`} fill="none" stroke={c.accent} strokeWidth={4 * u} />)
          : [
              [20, 20],
              [w + 20, 20],
              [20, hh + 20],
              [w + 20, hh + 20],
            ].map(([bx, by], i) => <path key={i} d={`M${bx} ${by - 11 * u} L${bx + 11 * u} ${by} L${bx} ${by + 11 * u} L${bx - 11 * u} ${by}Z`} fill={c.accent} stroke={c.ink} strokeWidth={2 * u} />)}
      </svg>
      <div
        style={{
          position: "absolute",
          left: x + 14 * u,
          top: top + 12 * u,
          opacity: open,
          display: "flex",
          alignItems: "center",
          gap: 10 * u,
          background: glow ? "rgba(3,6,12,0.78)" : c.panel,
          border: glow ? undefined : `${1 * u}px solid ${c.rule}`,
          padding: `${5 * u}px ${14 * u}px`,
          fontFamily: font.body,
          fontWeight: 600,
          fontSize: 22 * u,
          color: c.text,
        }}
      >
        <div style={{ width: 11 * u, height: 11 * u, borderRadius: glow ? "50%" : 2 * u, transform: glow ? undefined : "rotate(45deg)", background: glow ? c.hot : c.seal, border: glow ? undefined : `${1.5 * u}px solid ${c.accent}`, opacity: glow ? 0.5 + 0.5 * Math.abs(Math.sin(t * 3)) : 1 }} />
        {label}
      </div>
    </>
  );
}

/** Re-hook card: a centred two-line question between chapters (kicker in gold, line in the text colour). */
export function ReHook({ cx, y, w, u, t, a, b, kicker, line }: { cx: number; y: number; w: number; u: number; t: number; a: number; b: number; kicker: string; line: string }) {
  const { c, font, glow } = useM60();
  const k = span(t, a, b, 0.3);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: cx - w / 2, width: w, top: y, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 20}px)` }}>
      <div style={{ display: "inline-block", background: c.panelHi, borderTop: `${(glow ? 3 : 1.5) * u}px solid ${c.accent}`, borderBottom: glow ? undefined : `${1.5 * u}px solid ${c.accent}`, padding: `${16 * u}px ${30 * u}px ${20 * u}px` }}>
        <div style={{ fontFamily: font.body, fontWeight: 600, fontSize: 26 * u, color: c.accent, letterSpacing: 1.5 }}>{kicker}</div>
        <div style={{ fontFamily: glow ? font.title : font.cap, fontWeight: glow ? 800 : 700, fontSize: 50 * u, color: c.text, lineHeight: 1.3, marginTop: 4 * u }}>{line}</div>
      </div>
    </div>
  );
}

/** Running headline under the chapter tab: side-coloured left bar, small kicker, bold 1-2 line title. The new one
 *  wipes in from the left while the old one is still there, so the slot never goes empty. */
export function HeadCard({ x, y, w, u, t, a, b, kicker, title, color }: { x: number; y: number; w: number; u: number; t: number; a: number; b: number; kicker: string; title: string; color: string }) {
  const { c, font, glow } = useM60();
  const k = span(t, a, b, 0.28);
  if (k <= 0) return null;
  const wipe = ease(t, a, a + 0.4, easeOut);
  return (
    <div style={{ position: "absolute", left: x, top: y, maxWidth: w, opacity: k, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }}>
      <div style={{ background: c.panel, borderLeft: `${6 * u}px solid ${color}`, borderBottom: glow ? undefined : `${1 * u}px solid ${c.rule}`, padding: `${10 * u}px ${20 * u}px ${12 * u}px` }}>
        <div style={{ fontFamily: font.body, fontWeight: 600, fontSize: 22 * u, color: c.accent, letterSpacing: 1 }}>{kicker}</div>
        <div style={{ fontFamily: glow ? font.title : font.cap, fontWeight: glow ? 800 : 700, fontSize: 44 * u, lineHeight: glow ? 1.22 : 1.3, color: c.text }}>{title}</div>
      </div>
    </div>
  );
}

/** Evidence card: what the claim rests on (two sources, or "sources differ"), a dog-eared note with a source line. */
export function SourceCard({ x, y, w, u, t, a, b, title, src }: { x: number; y: number; w: number; u: number; t: number; a: number; b: number; title: string; src: string }) {
  const { c, font, glow } = useM60();
  const k = span(t, a, b, 0.35);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", right: x, top: y, width: w, opacity: k, transform: `translateX(${(1 - k) * 40}px) rotate(-1.2deg)` }}>
      <div
        style={{
          background: c.paper,
          padding: `${12 * u}px ${16 * u}px`,
          clipPath: `polygon(0 0, calc(100% - ${22 * u}px) 0, 100% ${22 * u}px, 100% 100%, 0 100%)`,
          boxShadow: glow ? "0 8px 24px rgba(0,0,0,0.5)" : `inset 0 0 ${30 * u}px rgba(120,80,30,0.28)`,
          borderLeft: glow ? undefined : `${4 * u}px solid ${c.seal}`,
        }}
      >
        <div style={{ fontFamily: font.hud, fontWeight: 700, fontSize: 18 * u, color: glow ? "#0E6B57" : c.seal, letterSpacing: 2 }}>Evidence</div>
        <div style={{ fontFamily: glow ? font.title : font.cap, fontWeight: glow ? 600 : 700, fontSize: 27 * u, lineHeight: 1.28, color: c.paperInk, marginTop: 2 * u }}>{title}</div>
        <div style={{ fontFamily: font.body, fontSize: 17 * u, lineHeight: 1.3, color: glow ? "#3A4652" : "#5A4430", marginTop: 6 * u }}>{src}</div>
      </div>
    </div>
  );
}

/** Small honesty tag (bottom left of the map area). */
export function ApproxTag({ x, y, u, text, k = 1 }: { x: number; y: number; u: number; text: string; k?: number }) {
  const { c, font } = useM60();
  if (k <= 0) return null;
  return <div style={{ position: "absolute", left: x, top: y, opacity: k, fontFamily: font.body, fontSize: 20 * u, color: c.dim, background: c.panel, padding: `${4 * u}px ${12 * u}px`, borderLeft: `${3 * u}px solid ${c.neutral}` }}>{text}</div>;
}

/** Number chip on the map: count up with a side-coloured edge. */
export function NumChip({ x, y, u, k, value, prefix = "", unit, color, note }: { x: number; y: number; u: number; k: number; value: number; prefix?: string; unit: string; color: string; note?: string }) {
  const { c, font, glow } = useM60();
  if (k <= 0) return null;
  const v = Math.round(value * ease(k, 0, 1, easeOut));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.85 + 0.15 * clamp01(k * 2)})`, opacity: clamp01(k * 3), textAlign: "center" }}>
      <div style={{ background: c.panelHi, borderBottom: `${4 * u}px solid ${color}`, borderTop: glow ? undefined : `${1 * u}px solid ${c.rule}`, padding: `${6 * u}px ${18 * u}px`, whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: font.num, fontWeight: 700, fontSize: 44 * u, color: c.text }}>
          {prefix}
          {v.toLocaleString("en-US")}
        </span>
        <span style={{ fontFamily: font.body, fontWeight: 600, fontSize: 24 * u, color: glow ? color : c.accent, marginLeft: 8 * u }}>{unit}</span>
      </div>
      {note && <div style={{ fontFamily: font.body, fontSize: 18 * u, color: c.dim, marginTop: 4 * u, textShadow: glow ? undefined : `0 0 ${4 * u}px ${c.keyline}, 0 1px 2px ${c.keyline}` }}>{note}</div>}
    </div>
  );
}

/** Credits under the safe zone. */
export function Credits({ lines, x, y, u, w }: { lines: string[]; x: number; y: number; u: number; w: number }) {
  const { font, glow, c } = useM60();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, fontFamily: font.body, fontSize: 14 * u, lineHeight: 1.35, color: glow ? "rgba(220,230,240,0.6)" : "rgba(240,226,196,0.72)", textShadow: glow ? undefined : `0 1px 2px ${c.keyline}` }}>
      {lines.map((l) => (
        <div key={l}>{l}</div>
      ))}
    </div>
  );
}
