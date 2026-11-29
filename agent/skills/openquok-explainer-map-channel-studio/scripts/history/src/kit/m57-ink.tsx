// m57 Inkwash kit (ink-wash documentary), the look: cream paper, a paper-tone outline map, minimal black ink that draws
// itself, grey washes that bleed into the paper, one seal red for honesty marks. Built for 40-70 minute listen-while-
// working documentaries, so every piece follows one rule: motion happens only inside a declared window and the frame
// is perfectly still between windows (no idle loops, no animated grain). That stillness is what lets
// tools/m57-long.ts render a long episode from its motion frames only (see src/kit/m57-cheap.ts).
// Screen-space text and cards are drawn at constant px; map strokes take px widths divided by the camera zoom.
import type React from "react";
import { createContext } from "react";
import { clamp01, ease, easeOut, lerp, rand, typed, type P2 } from "./core";
import { F } from "./fonts";

// ---------------------------------------------------------------- palette + type
export const INK = {
  paper: "#F2EBDD",
  paperHi: "#F9F5EC",
  paperLo: "#E2D6C0",
  land: "#E9DFCA",
  coast: "#C2B394",
  faint: "#D2C4A9",
  ink: "#1F1A15",
  inkSoft: "#5E554A",
  inkMute: "#8C8173",
  wash: "#2B241D",
  water: "#4E6878",
  seal: "#A8392A",
} as const;
export const FONT = {
  title: F("Charm"),
  hand: F("Sriracha"),
  body: F("Source Sans 3"),
  num: F("IBM Plex Sans"),
};

/**
 * Burned-in captions on or off. Long episodes ship captions as an .srt (YouTube CC) and render with them off, so the
 * caption changes do not count as motion frames (tools/m57-long.ts, src/kit/m57-entry.tsx).
 */
export const BurnCaptions = createContext(true);

/** Fade in over [a, a + r] and out over [b - r, b]: like core win() but always fades out at b (no stay-on rule). */
export const span = (t: number, a: number, b: number, r = 0.4) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

// ---------------------------------------------------------------- paper
/** Cream paper: warm radial light, low-frequency mottle. Static on purpose (still frames cost nothing to encode). */
export function Paper({ W, H, tone = 1 }: { W: number; H: number; tone?: number }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="m57-paper" cx="48%" cy="42%" r="78%">
          <stop offset="0" stopColor={INK.paperHi} />
          <stop offset="0.62" stopColor={INK.paper} />
          <stop offset="1" stopColor={INK.paperLo} />
        </radialGradient>
        <filter id="m57-mottle" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.005" numOctaves={3} seed={21} />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.36  0 0 0 0 0.22  0 0 0 0.7 -0.3" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#m57-paper)" />
      <rect width={W} height={H} filter="url(#m57-mottle)" opacity={0.3 * tone} />
    </svg>
  );
}

/** Paper fibre and soft edge shading over everything (multiply, static). */
export function PaperTop({ W, H }: { W: number; H: number }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="m57-edge" cx="50%" cy="50%" r="75%">
          <stop offset="0.7" stopColor="#6B5636" stopOpacity={0} />
          <stop offset="1" stopColor="#6B5636" stopOpacity={0.16} />
        </radialGradient>
        <filter id="m57-fibre" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85 0.07" numOctaves={2} seed={8} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#m57-edge)" />
      <rect width={W} height={H} filter="url(#m57-fibre)" opacity={0.06} style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}

/**
 * Filters every ink layer shares; render once per frame (ids are document-global). All regions are in screen px, so
 * put the filter on a screen-space <g> that wraps the plane <g transform>.
 *   m57-rough  ink line edge (slight tooth of the paper)    m57-bleed  wash edge that creeps into the fibres
 *   m57-soak   soft halo under a fresh line                  m57-ragged ragged edge for wipes and reveal masks
 *   m57-pool   the big blotchy edge of a place wash (the wet patch a chapter opens on)
 */
export function InkDefs({ W, H }: { W: number; H: number }) {
  const R = { filterUnits: "userSpaceOnUse" as const, x: -200, y: -200, width: W + 400, height: H + 400 };
  return (
    <svg width={0} height={0} style={{ position: "absolute" }}>
      <defs>
        <filter id="m57-rough" {...R}>
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={4} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={2.6} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="m57-bleed" {...R}>
          <feTurbulence type="fractalNoise" baseFrequency="0.016" numOctaves={3} seed={9} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={16} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={0.8} />
        </filter>
        <filter id="m57-pool" {...R}>
          <feTurbulence type="fractalNoise" baseFrequency="0.0045" numOctaves={3} seed={31} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={220} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={10} />
        </filter>
        <filter id="m57-soak" {...R}>
          <feGaussianBlur stdDeviation={3.2} />
        </filter>
        <filter id="m57-ragged" {...R}>
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={3} seed={13} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={90} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

// ---------------------------------------------------------------- ink strokes
/**
 * Plane-space ink line drawn on to p (0..1) along its length, with a faint soaked halo under it. `w` is screen px; `k`
 * the camera zoom (plane units -> px). Put it inside a <g transform={planeTransform}>.
 */
export function InkPath({ d, p = 1, w, k, color = INK.ink, op = 1, soak = 0.12, dash }: { d: string; p?: number; w: number; k: number; color?: string; op?: number; soak?: number; dash?: string }) {
  if (p <= 0 || op <= 0 || !d) return null;
  const draw = p < 1 ? { pathLength: 1, strokeDasharray: `${p.toFixed(4)} 1` } : dash ? { strokeDasharray: dash.split(" ").map((v) => +v / k).join(" ") } : {};
  return (
    <g opacity={op}>
      {soak > 0 && <path d={d} fill="none" stroke={color} strokeWidth={(w * 2.6) / k} strokeOpacity={soak} strokeLinecap="round" strokeLinejoin="round" {...draw} />}
      <path d={d} fill="none" stroke={color} strokeWidth={w / k} strokeLinecap="round" strokeLinejoin="round" {...draw} />
    </g>
  );
}

/** Flat wash of pigment over a plane path; wrap the plane group in a screen <g filter="url(#m57-bleed)">. */
export function Wash({ d, color = INK.wash, op }: { d: string; color?: string; op: number }) {
  if (op <= 0 || !d) return null;
  return <path d={d} fill={color} fillOpacity={op} />;
}

/** Hand-drawn closed box as one continuous screen path (slight overshoot at the corners, seeded jitter). */
export function sketchBox(x0: number, y0: number, x1: number, y1: number, seed: number) {
  const j = (i: number, s = 2.4) => (rand(seed * 17.3 + i) - 0.5) * s;
  const o = 7;
  const pts: P2[] = [
    [x0 + j(1), y0 + j(2)],
    [x1 + o, y0 + j(3)],
    [x1 + j(4), y0 - o * 0.5],
    [x1 + j(5), y1 + o],
    [x1 + o * 0.5, y1 + j(6)],
    [x0 - o, y1 + j(7)],
    [x0 + j(8), y1 + o * 0.5],
    [x0 + j(9), y0 - o],
  ];
  return "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");
}

/**
 * Brush circle (enso) drawn on to p: pressure swells after the touch-down, thins toward the lift; the gap at the end
 * is the brush leaving the paper. Returns a filled outline path centred on 0,0.
 */
export function ensoD(r: number, p: number, w: number, seed = 1, start = -110, sweep = 334) {
  const n = 120;
  const m = Math.max(1, Math.round(n * clamp01(p)));
  const outer: P2[] = [], inner: P2[] = [];
  for (let i = 0; i <= m; i++) {
    const u = i / n;
    const a = ((start + sweep * u) * Math.PI) / 180;
    const press = (0.3 + 0.7 * Math.sqrt(Math.sin(Math.PI * Math.min(1, u * 1.08 + 0.04)))) * (1 - 0.5 * u * u);
    const rr = r * (1 + 0.022 * Math.sin(u * 7.3 + seed * 2.1));
    const hw = (w * press * (1 + 0.08 * Math.sin(u * 31 + seed))) / 2;
    outer.push([Math.cos(a) * (rr + hw), Math.sin(a) * (rr + hw)]);
    inner.push([Math.cos(a) * (rr - hw), Math.sin(a) * (rr - hw)]);
  }
  return "M" + [...outer, ...inner.reverse()].map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L") + "Z";
}

/** Tapered brush underline that spans its parent's width, drawn left to right with k (0..1). `h` = thickness px. */
export function BrushLine({ h = 9, k, color = INK.seal, seed = 3 }: { h?: number; k: number; color?: string; seed?: number }) {
  if (k <= 0) return null;
  const n = 24;
  const top: P2[] = [], bot: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * k;
    const y = Math.sin(u * 3.1 + seed) * 0.18;
    const hw = 0.5 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.05)));
    top.push([u * 100, y - hw]);
    bot.push([u * 100, y + hw]);
  }
  const d = "M" + [...top, ...bot.reverse()].map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(3)}`).join("L") + "Z";
  return (
    <svg viewBox="0 -1 100 2" preserveAspectRatio="none" style={{ position: "absolute", left: 0, width: "100%", bottom: -h * 0.55, height: h * 2, overflow: "visible", pointerEvents: "none" }}>
      <path d={d} fill={color} fillOpacity={0.88} />
    </svg>
  );
}

// ---------------------------------------------------------------- labels
/** Paper halo as layered text-shadows (a text stroke would cut into fonts whose strokes overlap, like Charm). */
export const halo = (size: number, a = 0.92) => {
  const r = Math.max(1.5, size * 0.07), c = `rgba(242,235,221,${a})`;
  return { textShadow: [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]].map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px 0 ${c}`).join(",") + `,0 0 ${(size * 0.3).toFixed(1)}px ${c}` };
};

/** Map label: handwritten ink with a paper halo; `k` fades and inks it in, `sub` is a smaller second line. */
export function InkLabel({ x, y, text, sub, k, size = 30, color = INK.ink, anchor = "center", font = FONT.hand, dy = 0 }: { x: number; y: number; text: string; sub?: string; k: number; size?: number; color?: string; anchor?: "center" | "left" | "right"; font?: string; dy?: number }) {
  if (k <= 0) return null;
  const tx = anchor === "center" ? "-50%" : anchor === "left" ? "0%" : "-100%";
  return (
    <div style={{ position: "absolute", left: x, top: y + dy, transform: `translate(${tx}, -50%)`, opacity: k, textAlign: anchor === "center" ? "center" : anchor, whiteSpace: "nowrap", lineHeight: 1.15 }}>
      <div style={{ fontFamily: font, fontSize: size, color, ...halo(size) }}>{text}</div>
      {sub && <div style={{ fontFamily: FONT.body, fontSize: size * 0.6, color: INK.inkSoft, ...halo(size * 0.6) }}>{sub}</div>}
    </div>
  );
}

/** Small honesty note in italics with a dashed rule ("Illustration", data caveats). */
export function Note({ x, y, text, k, size = 20, anchor = "left", w }: { x: number; y: number; text: string; k: number; size?: number; anchor?: "left" | "center" | "right"; w?: number }) {
  if (k <= 0) return null;
  const tx = anchor === "center" ? "translateX(-50%)" : anchor === "right" ? "translateX(-100%)" : undefined;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: tx, opacity: k, fontFamily: FONT.body, fontStyle: "italic", fontSize: size, lineHeight: 1.3, color: INK.inkSoft, borderTop: `1.5px dashed ${INK.inkMute}`, paddingTop: 4, whiteSpace: w ? "normal" : "nowrap" }}>
      {text}
    </div>
  );
}

// ---------------------------------------------------------------- honesty devices
/**
 * Source card: an index card with a seal-red "Source" tab, a title and detail lines that write themselves in.
 * k = card in (0..1), write = text progress (0..1), out handled by k.
 */
export function SourceCard({ x, y, w, k, write, kicker = "Source", title, lines, size = 1, tilt = -0.8 }: { x: number; y: number; w: number; k: number; write: number; kicker?: string; title: string; lines: string[]; size?: number; tilt?: number }) {
  if (k <= 0) return null;
  const parts = [title, ...lines];
  const total = parts.reduce((s, l) => s + l.length, 0);
  let used = 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: Math.min(1, k * 1.4), transform: `translateY(${((1 - k) * 18).toFixed(1)}px) rotate(${tilt}deg)`, background: INK.paperHi, border: `${2 * size}px solid ${INK.ink}`, boxShadow: "6px 8px 0 rgba(43,36,29,0.14)", padding: `${16 * size}px ${20 * size}px ${16 * size}px` }}>
      <div style={{ position: "absolute", left: 18 * size, top: -17 * size, background: INK.seal, color: INK.paperHi, fontFamily: FONT.body, fontWeight: 700, fontSize: 20 * size, padding: `${1 * size}px ${12 * size}px ${3 * size}px`, letterSpacing: 1 }}>{kicker}</div>
      {/* ruled lines like an index card */}
      <div style={{ position: "absolute", inset: `${14 * size}px ${14 * size}px`, backgroundImage: `repeating-linear-gradient(0deg, rgba(78,104,120,0.13) 0 1px, transparent 1px ${34 * size}px)`, pointerEvents: "none" }} />
      {parts.map((l, i) => {
        const share = l.length / total;
        const p = clamp01((write - used) / share);
        used += share;
        return (
          <div key={i} style={{ position: "relative", fontFamily: FONT.body, fontWeight: i === 0 ? 700 : 400, fontSize: (i === 0 ? 27 : 23) * size, lineHeight: 1.42, color: i === 0 ? INK.ink : INK.inkSoft, minHeight: "1.42em" }}>
            {typed(l, p)}
          </div>
        );
      })}
    </div>
  );
}

/**
 * "Assumption" stamp: seal red, double rule, stamped in (scale down + slight overshoot) at k, with a sub-line saying
 * where the claim comes from. Says out loud that the line before it is not confirmed.
 */
export function AssumeTag({ x, y, k, text = "Assumption", sub, size = 1, anchor = "left", rot = -4 }: { x: number; y: number; k: number; text?: string; sub?: string; size?: number; anchor?: "left" | "center"; rot?: number }) {
  if (k <= 0) return null;
  const s = lerp(1.35, 1, clamp01(k));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `${anchor === "center" ? "translateX(-50%) " : ""}rotate(${rot}deg) scale(${s.toFixed(3)})`, transformOrigin: "50% 50%", opacity: Math.min(1, k * 1.6), textAlign: "center" }}>
      <div style={{ display: "inline-block", border: `${3 * size}px solid ${INK.seal}`, outline: `${1.5 * size}px solid ${INK.seal}`, outlineOffset: 3 * size, padding: `${2 * size}px ${16 * size}px ${6 * size}px`, color: INK.seal, fontFamily: FONT.body, fontWeight: 800, fontSize: 30 * size, letterSpacing: 1, background: "rgba(249,245,236,0.82)", whiteSpace: "nowrap" }}>{text}</div>
      {sub && <div style={{ marginTop: 9 * size, fontFamily: FONT.body, fontStyle: "italic", fontSize: 20 * size, color: INK.seal, whiteSpace: "nowrap", ...halo(20 * size) }}>{sub}</div>}
    </div>
  );
}

/**
 * Document slip for a cold open: a law clause or archive line that writes itself, with one phrase underlined in seal
 * red at its cue. `head` = where it comes from, `text` = the quoted words.
 */
export function DocSlip({ x, y, w, k, write, head, text, hl, hlK, foot, size = 1 }: { x: number; y: number; w: number; k: number; write: number; head: string; text: string; hl?: string; hlK?: number; foot?: string; size?: number }) {
  if (k <= 0) return null;
  const shown = typed(text, write);
  const i = hl ? text.indexOf(hl) : -1;
  const body: React.ReactNode[] = [];
  if (i >= 0 && hl && shown.length > i) {
    const end = Math.min(shown.length, i + hl.length);
    body.push(shown.slice(0, i));
    body.push(
      <span key="hl" style={{ position: "relative", display: "inline-block", color: (hlK ?? 0) > 0.5 ? INK.seal : INK.ink }}>
        {shown.slice(i, end)}
        <BrushLine h={8 * size} k={hlK ?? 0} />
      </span>,
    );
    body.push(shown.slice(end));
  } else body.push(shown);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: Math.min(1, k * 1.3), transform: `translateY(${((1 - k) * 22).toFixed(1)}px) rotate(0.6deg)`, background: INK.paperHi, padding: `${26 * size}px ${34 * size}px ${22 * size}px`, boxShadow: "0 1px 0 rgba(43,36,29,0.2), 8px 12px 0 rgba(43,36,29,0.12)", borderTop: `${5 * size}px double ${INK.ink}`, borderBottom: `${1.5 * size}px solid ${INK.ink}` }}>
      <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 22 * size, color: INK.inkSoft, letterSpacing: 1 }}>{head}</div>
      <div style={{ marginTop: 10 * size, fontFamily: FONT.body, fontSize: 38 * size, lineHeight: 1.5, color: INK.ink }}>
        <span style={{ color: INK.inkMute }}>"</span>
        {body}
        <span style={{ color: INK.inkMute, opacity: write >= 1 ? 1 : 0 }}>"</span>
      </div>
      {foot && <div style={{ marginTop: 10 * size, fontFamily: FONT.body, fontStyle: "italic", fontSize: 20 * size, color: INK.inkSoft, opacity: clamp01(write * 3 - 2) }}>{foot}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- concept diagram
export type NestBox = { label: string; at: number };
/**
 * Nested-box concept diagram that draws itself one box at a time (outer to inner, 0.6 s each) with a handwritten
 * label per box; the innermost box gets a little house. `bold` = [box index, cue] thickens that box in seal red.
 */
export function NestDiagram({ x, y, w, h, boxes, t, k = 1, bold, size = 1 }: { x: number; y: number; w: number; h: number; boxes: NestBox[]; t: number; k?: number; bold?: [number, number]; size?: number }) {
  if (k <= 0 || t < boxes[0].at) return null;
  const gap = 44 * size, top = 42 * size;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: k }}>
      <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g filter="url(#m57-rough)">
          {boxes.map((b, i) => {
            const p = ease(t, b.at, b.at + 0.6, (v) => v);
            if (p <= 0) return null;
            const bk = bold && bold[0] === i ? ease(t, bold[1], bold[1] + 0.5) : 0;
            const x0 = 6 + i * gap * 0.55, y0 = 6 + i * top, x1 = w - 6 - i * gap * 0.55, y1 = h - 6 - i * gap * 0.32;
            return <path key={b.label} d={sketchBox(x0, y0, x1, y1, i + 2)} fill="none" stroke={bk > 0 ? INK.seal : INK.ink} strokeWidth={lerp(2.4, 6, bk) * size} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${p.toFixed(4)} 1`} />;
          })}
          {(() => {
            const i = boxes.length - 1;
            const p = ease(t, boxes[i].at + 0.45, boxes[i].at + 0.95, (v) => v);
            if (p <= 0) return null;
            const cx = w / 2, cy = 6 + i * top + (h - 6 - i * gap * 0.32 - (6 + i * top)) * 0.62, s = 26 * size;
            return <path d={`M${cx - s} ${cy + s * 0.7}L${cx - s} ${cy - s * 0.1}L${cx} ${cy - s * 0.9}L${cx + s} ${cy - s * 0.1}L${cx + s} ${cy + s * 0.7}Z M${cx - s * 0.25} ${cy + s * 0.7}L${cx - s * 0.25} ${cy + s * 0.15}L${cx + s * 0.25} ${cy + s * 0.15}L${cx + s * 0.25} ${cy + s * 0.7}`} fill="none" stroke={INK.ink} strokeWidth={2.2 * size} strokeLinejoin="round" pathLength={1} strokeDasharray={`${p.toFixed(4)} 1`} />;
          })()}
        </g>
      </svg>
      {boxes.map((b, i) => {
        const p = ease(t, b.at + 0.2, b.at + 0.6, (v) => v);
        if (p <= 0) return null;
        const bk = bold && bold[0] === i ? ease(t, bold[1], bold[1] + 0.5) : 0;
        return (
          <div key={b.label} style={{ position: "absolute", left: 6 + i * gap * 0.55 + 14 * size, top: 6 + i * top + 2 * size, fontFamily: FONT.hand, fontSize: 27 * size, lineHeight: 1.3, color: bk > 0.5 ? INK.seal : INK.ink, whiteSpace: "nowrap" }}>
            {typed(b.label, p)}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- captions
export type Cap = { a: number; b: number; text: string; hl?: [word: string, at: number][] };

/**
 * Calm caption: body serif on a soft paper band (no box edge), one phrase per inline block.
 * spaces; highlighted words turn seal red with a brush underline at their spoken cue.
 */
export function Caption({ caps, t, W, bottom, size, maxW }: { caps: Cap[]; t: number; W: number; bottom: number; size: number; maxW: number }) {
  return (
    <>
      {caps.map((c) => {
        const op = Math.min(ease(t, c.a, c.a + 0.25), 1 - ease(t, c.b - 0.2, c.b));
        if (op <= 0) return null;
        const parts = c.text.split(" ").map((phrase, pi) => {
          const bits: React.ReactNode[] = [];
          let rest = phrase;
          for (const [word, at] of c.hl ?? []) {
            const i = rest.indexOf(word);
            if (i < 0) continue;
            if (i > 0) bits.push(rest.slice(0, i));
            const k = ease(t, at, at + 0.3);
            bits.push(
              <span key={word} style={{ position: "relative", display: "inline-block", color: k > 0.4 ? INK.seal : INK.ink }}>
                {word}
                <BrushLine h={size * 0.16} k={k} seed={word.length} />
              </span>,
            );
            rest = rest.slice(i + word.length);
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
            <div style={{ transform: `translateY(${((1 - ease(t, c.a, c.a + 0.3, easeOut)) * 10).toFixed(1)}px)`, padding: `${size * 0.14}px ${size * 0.7}px ${size * 0.22}px`, borderRadius: size, background: "radial-gradient(ellipse at center, rgba(249,245,236,0.96) 55%, rgba(249,245,236,0) 100%)", fontFamily: FONT.body, fontWeight: 600, fontSize: size, lineHeight: 1.42, color: INK.ink, textAlign: "center", ...halo(size, 0.85) }}>
              {parts}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Pond sketch: a few concentric ink ripples and reeds, drawn on with k (the "bueng" pond in a place name). */
export function PondSketch({ x, y, k, s = 1 }: { x: number; y: number; k: number; s?: number }) {
  if (k <= 0) return null;
  const p = (a: number) => clamp01((k - a) / 0.5);
  return (
    <svg width={220 * s} height={130 * s} style={{ position: "absolute", left: x - 110 * s, top: y - 65 * s, overflow: "visible" }}>
      <g transform={`translate(${110 * s} ${70 * s}) scale(${s})`} filter="url(#m57-rough)" fill="none" stroke={INK.ink} strokeLinecap="round">
        <ellipse rx={84} ry={30} fill={INK.wash} fillOpacity={0.5 * p(0.3)} stroke="none" />
        <ellipse rx={84} ry={30} strokeWidth={2.4} pathLength={1} strokeDasharray={`${p(0)} 1`} />
        <ellipse rx={52} ry={17} strokeWidth={1.4} strokeOpacity={0.7} pathLength={1} strokeDasharray={`${p(0.2)} 1`} />
        {[-70, -58, 64, 74].map((rx, i) => (
          <path key={rx} d={`M${rx} ${12 - i} Q${rx + 4} ${-14} ${rx + (i % 2 ? 9 : -6)} ${-40 + i * 3}`} strokeWidth={1.8} pathLength={1} strokeDasharray={`${p(0.35 + i * 0.08)} 1`} />
        ))}
      </g>
    </svg>
  );
}

