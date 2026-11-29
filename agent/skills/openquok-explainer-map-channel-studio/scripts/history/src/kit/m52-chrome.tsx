// m52 "Map moves by year" chrome, our own drawings in a black-lacquer-and-gold look (gold lacquer): a rolling year odometer
// (B.E. wheels that blur while spinning and thump when they land), an event track with medallion icons and Lan Na's
// status ribbon, the caption bar, an evidence chip for disputed dates, a seat pin with a Lan Na bell chedi, curved
// realm lettering, the legend, a gold neatline, and the long-form pieces: chapter / re-hook card, km² panel and the
// "every epoch" recap grid. All sizes are px at the composition size; every piece takes k (0..1) to enter.
import type React from "react";
import { backOut, clamp01, ease, easeOut, lerp } from "./core";
import { useClean } from "./clean";
import { F } from "./fonts";

export const LQ = {
  sea: "#120E0A", sea2: "#2A1F15", gold: "#D9B45F", goldDk: "#8C6A27", goldLt: "#F3DC97", cream: "#F4EAD2", paper: "#E9DDC2",
  ink: "#23180E", water: "#5F8AA3", red: "#C8432F", redLt: "#E0735A",
};
export const FONT = { digits: F("Chonburi"), realm: F("Trirong"), cap: F("Prompt"), body: F("Pridi"), deco: F("Srisakdi"), num: F("Chakra Petch") };

// ---------------------------------------------------------------- year odometer
function DigitWheel({ pos, h, size, blur }: { pos: number; h: number; size: number; blur: number }) {
  return (
    <div style={{ position: "relative", height: h, width: size * 0.66, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, transform: `translateY(${-pos * h}px)`, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => (
          <div key={i} style={{ height: h, lineHeight: `${h}px`, textAlign: "center" }}>{d}</div>
        ))}
      </div>
    </div>
  );
}

/**
 * B.E. odometer. `value` is continuous (a year plus the fraction rolled so far), `speed` in years per second (blur),
 * `land` 0..1 since the wheel stopped (gold thump), `approx` shows the approx. tag, `ce` the matching C.E. line.
 */
export function YearOdometer({ x, y, value, speed, land, approx, ce, event, size = 150, k = 1, w = 560, today = false }: {
  x: number; y: number; value: number; speed: number; land: number; approx: boolean; ce: number; event?: string; size?: number; k?: number; w?: number; today?: boolean;
}) {
  if (k <= 0) return null;
  const h = size * 1.08;
  const digits = [3, 2, 1, 0].map((i) => {
    const p = 10 ** i, whole = Math.floor(value / p), lower = value - whole * p;
    const carry = i === 0 ? value - Math.floor(value) : Math.max(0, lower - (p - 1));
    return { pos: (whole % 10) + carry, blur: Math.min(7, (Math.abs(speed) / p) * 0.08) };
  });
  const thump = land > 0 && land < 1 ? Math.sin(land * Math.PI) : 0;
  const glow = thump * 0.9;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp01(k * 2), transform: `translateY(${(1 - easeOut(clamp01(k))) * -24}px)` }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", paddingBottom: size * 0.16 }}>
          <div style={{ fontFamily: FONT.realm, fontWeight: 700, fontSize: size * 0.24, color: LQ.goldLt, letterSpacing: 2, lineHeight: 1 }}>B.E.</div>
          <div style={{ marginTop: 8, fontFamily: FONT.cap, fontWeight: 600, fontSize: size * 0.16, color: LQ.ink, background: LQ.gold, borderRadius: 6, padding: "1px 10px 3px", opacity: approx ? 1 : 0 }}>approx.</div>
        </div>
        <div style={{
          display: "flex", fontFamily: FONT.digits, fontSize: size, color: today ? LQ.cream : LQ.goldLt, lineHeight: 1,
          textShadow: `0 0 ${10 + glow * 30}px rgba(243,220,151,${0.25 + glow * 0.5}), 0 4px 0 ${LQ.goldDk}`,
          transform: `scale(${1 + thump * 0.06})`, transformOrigin: "left bottom",
        }}>
          {digits.map((d, i) => <DigitWheel key={i} pos={d.pos} h={h} size={size} blur={d.blur} />)}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 2 }}>
        <div style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: size * 0.2, color: LQ.cream, opacity: 0.85, letterSpacing: 1, whiteSpace: "nowrap" }}>{today ? "Today" : `C.E. ${ce}`}</div>
        {event && (
          <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: size * 0.2, color: LQ.goldLt, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "clip" }}>{event}</div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- event track
export type IconKind = "chedi" | "city" | "sword" | "wheel" | "banner" | "seal" | "star" | "join";
export type TrackEvent = { be: number; icon: IconKind; label: string; color: string; minor?: boolean };

/** Medallion glyphs in a 100-unit box centred on 0,0. */
export function Glyph({ kind, color }: { kind: IconKind; color: string }) {
  const g = LQ.goldLt;
  switch (kind) {
    case "chedi": // Lan Na bell chedi
      return (
        <g fill={g}>
          <rect x={-26} y={22} width={52} height={8} />
          <rect x={-20} y={14} width={40} height={8} />
          <path d="M-16 14 C-18 -4 -8 -12 0 -14 C8 -12 18 -4 16 14 Z" />
          <rect x={-7} y={-20} width={14} height={6} />
          <path d="M-4 -20 L0 -40 L4 -20 Z" />
        </g>
      );
    case "city":
      return (
        <g fill={g}>
          <rect x={-30} y={-6} width={60} height={30} />
          {[-30, -18, 6, 18].map((x) => <rect key={x} x={x} y={-14} width={8} height={8} />)}
          <path d="M-12 -6 L0 -26 L12 -6 Z" />
          <path d="M-7 24 V10 Q0 2 7 10 V24 Z" fill={LQ.sea} />
        </g>
      );
    case "sword":
      return (
        <g stroke={g} strokeWidth={7} strokeLinecap="round" fill="none">
          <path d="M-24 -24 L22 22 M24 -24 L-22 22" />
          <path d="M-30 -8 L-8 -30 M30 -8 L8 -30" strokeWidth={5} />
        </g>
      );
    case "wheel":
      return (
        <g stroke={g} strokeWidth={5} fill="none">
          <circle r={26} />
          <circle r={7} fill={g} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return <path key={i} d={`M${7 * Math.cos(a)} ${7 * Math.sin(a)} L${26 * Math.cos(a)} ${26 * Math.sin(a)}`} />;
          })}
        </g>
      );
    case "banner":
      return (
        <g>
          <path d="M-18 30 V-30" stroke={g} strokeWidth={6} strokeLinecap="round" />
          <path d="M-15 -28 C2 -36 12 -20 28 -26 V4 C12 10 2 -6 -15 2 Z" fill={color} stroke={g} strokeWidth={3} />
        </g>
      );
    case "seal":
      return (
        <g>
          <rect x={-22} y={-28} width={44} height={50} rx={4} fill={LQ.cream} />
          <path d="M-14 -16 H14 M-14 -6 H14 M-14 4 H6" stroke={LQ.ink} strokeWidth={4} />
          <circle cx={14} cy={18} r={12} fill={color} stroke={g} strokeWidth={3} />
        </g>
      );
    case "star":
      return <path d="M0 -30 L8 -9 L30 -9 L12 4 L19 26 L0 13 L-19 26 L-12 4 L-30 -9 L-8 -9 Z" fill={g} />;
    case "join":
      return (
        <g fill="none" stroke={g} strokeWidth={6}>
          <circle cx={-10} r={16} />
          <circle cx={10} r={16} fill={color} fillOpacity={0.8} />
        </g>
      );
  }
}

export type RibbonSeg = { from: number; to: number; color: string; hatch?: string };

/**
 * Event track: medallions sit on the events (spacing follows `xOf`, an event-paced scale, not a linear axis), a head
 * runs with the counter, and the ribbon under the line shows Lan Na's status (solid, hatched = under an overlord).
 * `pop[i]` 0..1 enters medallion i; `active` lifts one.
 */
export function EventTrack({ x, y, w, events, xOf, head, pop, active, ribbon, k = 1, size = 1 }: {
  x: number; y: number; w: number; events: TrackEvent[]; xOf: (be: number) => number; head: number; pop: number[]; active: number; ribbon: RibbonSeg[]; k?: number; size?: number;
}) {
  if (k <= 0) return null;
  const R = 26 * size, lineY = R * 2 + 22 * size, hx = xOf(head) * w;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: lineY + 60 * size, opacity: clamp01(k * 2) }}>
      <svg width={w} height={lineY + 60 * size} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <defs>
          {ribbon.filter((r) => r.hatch).map((r, i) => (
            <pattern key={i} id={`m52rib${i}`} width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width={8} height={8} fill={r.color} />
              <rect width={3.5} height={8} fill={r.hatch} />
            </pattern>
          ))}
        </defs>
        <line x1={0} x2={w} y1={lineY} y2={lineY} stroke={LQ.goldDk} strokeWidth={3} />
        {(() => {
          let hi = 0;
          return ribbon.map((r, i) => {
            const a = xOf(r.from) * w, b = Math.min(hx, xOf(r.to) * w);
            const id = r.hatch ? `url(#m52rib${hi++})` : r.color;
            return b > a ? <rect key={i} x={a} y={lineY + 6 * size} width={b - a} height={10 * size} fill={id} rx={2} /> : null;
          });
        })()}
        <line x1={0} x2={hx} y1={lineY} y2={lineY} stroke={LQ.gold} strokeWidth={4} />
        {events.map((e, i) => {
          const ex = xOf(e.be) * w, on = pop[i] ?? 0;
          return <line key={i} x1={ex} x2={ex} y1={lineY - 10 * size} y2={lineY + 4 * size} stroke={on > 0 ? LQ.gold : LQ.goldDk} strokeWidth={2.5} />;
        })}
        <path d={`M${hx} ${lineY - 11 * size} L${hx + 9 * size} ${lineY} L${hx} ${lineY + 11 * size} L${hx - 9 * size} ${lineY} Z`} fill={LQ.goldLt} stroke={LQ.sea} strokeWidth={2} />
      </svg>
      {events.map((e, i) => {
        const on = clamp01(pop[i] ?? 0), s = backOut(on), lift = i === active ? 1.18 : 1;
        if (on <= 0 && e.minor) return null;
        const ex = xOf(e.be) * w, r = (e.minor ? R * 0.62 : R) * lift;
        return (
          <div key={i} style={{ position: "absolute", left: ex - r, top: lineY - 12 * size - r * 2, width: r * 2, height: r * 2, opacity: on > 0 ? 1 : 0.35 }}>
            <svg width={r * 2} height={r * 2} viewBox="-50 -50 100 100" style={{ overflow: "visible", transform: `scale(${on > 0 ? s : 0.7})` }}>
              <circle r={47} fill={LQ.sea} stroke={i === active ? LQ.goldLt : LQ.gold} strokeWidth={i === active ? 6 : 4} />
              {i === active && <circle r={56} fill="none" stroke={LQ.gold} strokeWidth={2} opacity={0.6} />}
              <circle r={39} fill="none" stroke={e.color} strokeWidth={4} opacity={0.9} />
              <g transform="scale(0.85)"><Glyph kind={e.icon} color={e.color} /></g>
            </svg>
            {!e.minor && (
              <div style={{ position: "absolute", left: "50%", top: r * 2 + 30 * size, transform: "translateX(-50%)", fontFamily: FONT.num, fontWeight: 700, fontSize: 16 * size, color: on > 0 ? LQ.goldLt : LQ.goldDk, whiteSpace: "nowrap" }}>{e.label}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- caption, evidence chip, legend
/** Caption on a lacquer plate; **word** turns gold. Hidden in clean frames. */
export function CaptionBar({ text, k, y, W, size, maxW }: { text: string; k: number; y: number; W: number; size: number; maxW: number }) {
  const clean = useClean();
  if (clean || k <= 0) return null;
  const parts = text.split("**");
  return (
    <div style={{ position: "absolute", left: 0, width: W, top: y, display: "flex", justifyContent: "center", opacity: clamp01(k * 1.6) }}>
      <div style={{
        maxWidth: maxW, background: "linear-gradient(180deg, rgba(30,22,15,0.94), rgba(14,10,7,0.94))", border: `2.5px solid ${LQ.gold}`, borderRadius: 14,
        padding: `${size * 0.22}px ${size * 0.6}px ${size * 0.3}px`, boxShadow: "0 10px 30px rgba(0,0,0,0.5), inset 0 0 0 5px rgba(217,180,95,0.18)",
        fontFamily: FONT.cap, fontWeight: 600, fontSize: size, lineHeight: 1.3, color: LQ.cream, textAlign: "center",
        transform: `translateY(${(1 - easeOut(clamp01(k))) * 16}px)`,
      }}>
        {parts.map((p, i) => <span key={i} style={i % 2 ? { color: LQ.goldLt } : undefined}>{p}</span>)}
      </div>
    </div>
  );
}

/** Parchment tag for a disputed date or an uncertain border. */
export function EvidenceChip({ x, y, title, text, k, size = 1 }: { x: number; y: number; title: string; text: string; k: number; size?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp01(k * 2), transform: `rotate(-2deg) scale(${lerp(0.85, 1, backOut(clamp01(k)))})`, transformOrigin: "left top" }}>
      <div style={{ background: LQ.paper, border: `2px solid ${LQ.goldDk}`, borderRadius: 6, padding: `${8 * size}px ${14 * size}px`, boxShadow: "0 6px 16px rgba(0,0,0,0.45)", maxWidth: 420 * size }}>
        <div style={{ fontFamily: FONT.cap, fontWeight: 600, fontSize: 17 * size, color: LQ.red, letterSpacing: 0.5 }}>{title}</div>
        <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 21 * size, color: LQ.ink, lineHeight: 1.3 }}>{text}</div>
      </div>
    </div>
  );
}

export function Legend({ x, y, k, color, hatch, size = 1 }: { x: number; y: number; k: number; color: string; hatch: string; size?: number }) {
  if (k <= 0) return null;
  const row = (sw: React.ReactNode, label: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 10 * size, marginTop: 6 * size }}>
      <svg width={34 * size} height={18 * size}>{sw}</svg>
      <span style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 17 * size, color: LQ.cream }}>{label}</span>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp01(k * 2) * 0.95, background: "rgba(18,14,10,0.78)", border: `1.5px solid ${LQ.goldDk}`, borderRadius: 10, padding: `${6 * size}px ${12 * size}px ${10 * size}px` }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <pattern id="m52leg" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={7} height={7} fill={LQ.paper} />
            <rect width={3} height={7} fill={hatch} />
          </pattern>
        </defs>
      </svg>
      {row(<rect x={1} y={1} width={32 * size} height={16 * size} fill={color} stroke={LQ.ink} />, "Direct rule")}
      {row(<rect x={1} y={1} width={32 * size} height={16 * size} fill="url(#m52leg)" stroke={hatch} strokeDasharray="4 3" />, "Vassal or sphere of influence")}
      {row(<path d={`M1 ${9 * size} H${33 * size}`} stroke={LQ.gold} strokeWidth={2.5} strokeDasharray="6 4" />, "All borders approximate")}
    </div>
  );
}

// ---------------------------------------------------------------- map furniture
/** Seat of a polity: lacquer disc, polity ring, gold Lan Na bell chedi; k pops it, `glow` rings it. */
export function SeatPin({ x, y, size, color, k, glow = 0, label, labelSize = 22, side = 1 }: { x: number; y: number; size: number; color: string; k: number; glow?: number; label?: string; labelSize?: number; side?: 1 | -1 }) {
  if (k <= 0) return null;
  const s = backOut(clamp01(k));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
      <svg width={size * 3} height={size * 3} viewBox="-150 -150 300 300" style={{ position: "absolute", left: -size * 1.5, top: -size * 1.5, overflow: "visible", transform: `scale(${s})` }}>
        {glow > 0 && <circle r={70 + glow * 60} fill="none" stroke={LQ.goldLt} strokeWidth={6} opacity={(1 - glow) * 0.9} />}
        <circle r={50} fill={LQ.sea} stroke={color} strokeWidth={10} />
        <circle r={58} fill="none" stroke={LQ.gold} strokeWidth={4} />
        <g transform="translate(0 6) scale(0.95)"><Glyph kind="chedi" color={color} /></g>
      </svg>
      {label && (
        <div style={{
          position: "absolute", top: -labelSize * 0.7, [side > 0 ? "left" : "right"]: size * 0.75, whiteSpace: "nowrap", fontFamily: FONT.realm, fontWeight: 700, fontSize: labelSize,
          color: LQ.ink, textShadow: `0 0 4px ${LQ.paper}, 0 0 4px ${LQ.paper}, 0 0 8px ${LQ.paper}`, opacity: clamp01(k * 2),
        } as React.CSSProperties}>{label}</div>
      )}
    </div>
  );
}

/** Town dot with a Thai name (serif, paper halo). */
export function Town({ x, y, th, k, size = 20, side = 1, dot = 5 }: { x: number; y: number; th: string; k: number; size?: number; side?: 1 | -1; dot?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: clamp01(k) }}>
      <div style={{ position: "absolute", left: -dot, top: -dot, width: dot * 2, height: dot * 2, borderRadius: "50%", background: LQ.ink, border: `2px solid ${LQ.paper}` }} />
      <div style={{
        position: "absolute", top: -size * 0.68, [side > 0 ? "left" : "right"]: dot + 6, whiteSpace: "nowrap", fontFamily: FONT.body, fontWeight: 600, fontSize: size,
        color: LQ.ink, textShadow: `0 0 3px ${LQ.paper}, 0 0 3px ${LQ.paper}, 0 0 6px ${LQ.paper}`,
      } as React.CSSProperties}>{th}</div>
    </div>
  );
}

/** Realm name lettered along a shallow arc from (x0, y0) to (x1, y1); `bend` px bows the middle up. */
export function RealmLabel({ id, x0, y0, x1, y1, bend, text, size, color, op, spacing = 0.22, weight = 700, halo = "rgba(244,234,210,0.85)", scale = 1 }: {
  id: string; x0: number; y0: number; x1: number; y1: number; bend: number; text: string; size: number; color: string; op: number; spacing?: number; weight?: number; halo?: string; scale?: number;
}) {
  if (op <= 0.01) return null;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = (y1 - y0) / L, ny = -(x1 - x0) / L; // left normal (up for a left-to-right arc)
  const flip = x1 < x0;
  const [ax, ay, bx, by] = flip ? [x1, y1, x0, y0] : [x0, y0, x1, y1];
  const cx = mx + nx * bend * (flip ? -1 : 1), cy = my + ny * bend * (flip ? -1 : 1);
  const d = `M${ax.toFixed(1)} ${ay.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  return (
    <g opacity={op} transform={scale !== 1 ? `translate(${mx} ${my}) scale(${scale}) translate(${-mx} ${-my})` : undefined}>
      <path id={id} d={d} fill="none" />
      <text fontFamily={FONT.realm} fontWeight={weight} fontSize={size} letterSpacing={`${spacing}em`} fill={color} stroke={halo} strokeWidth={size * 0.16} strokeLinejoin="round" paintOrder="stroke fill">
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">{text}</textPath>
      </text>
    </g>
  );
}

/** Gold double neatline with small corner diamonds (frame of a lacquer panel). */
export function Neatline({ W, H, inset = 18 }: { W: number; H: number; inset?: number }) {
  const i2 = inset + 7;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <rect x={inset} y={inset} width={W - inset * 2} height={H - inset * 2} fill="none" stroke={LQ.gold} strokeWidth={2.5} opacity={0.85} />
      <rect x={i2} y={i2} width={W - i2 * 2} height={H - i2 * 2} fill="none" stroke={LQ.goldDk} strokeWidth={1.2} opacity={0.9} />
      {[[inset, inset], [W - inset, inset], [inset, H - inset], [W - inset, H - inset]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0 -11 L11 0 L0 11 L-11 0 Z" fill={LQ.sea} stroke={LQ.gold} strokeWidth={2} />
          <circle r={3} fill={LQ.goldLt} />
        </g>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------- long-form pieces
/** Kanok-like corner curl for the chapter card (100-unit box, drawn into the corner at the origin). */
function Curl() {
  return (
    <g fill="none" stroke={LQ.gold} strokeWidth={3} strokeLinecap="round">
      <path d="M8 60 C8 26 26 8 60 8" />
      <path d="M18 44 C20 28 28 20 44 18 C34 26 30 34 30 44" />
      <path d="M60 8 C70 8 76 14 74 22 C72 28 64 28 62 22" />
      <path d="M8 60 C8 70 14 76 22 74 C28 72 28 64 22 62" />
    </g>
  );
}

/**
 * Chapter / re-hook card of the long form: kicker ("Chapter 3"), title, years, the re-hook line and the chapter dots.
 * In a Short the same card works as the mid-video re-hook.
 */
export function ChapterCard({ W, H, k, kicker, title, years, hook, chapters, active, portrait, t }: {
  W: number; H: number; k: number; kicker: string; title: string; years: string; hook: string; chapters: string[]; active: number; portrait: boolean; t: number;
}) {
  if (k <= 0) return null;
  const cw = portrait ? 900 : 1180, ch = portrait ? 760 : 600;
  const s = lerp(0.92, 1, backOut(clamp01(k))), op = clamp01(k * 1.8);
  const shine = ((t * 0.45) % 1.6) - 0.3;
  return (
    <div style={{ position: "absolute", inset: 0, background: `rgba(10,7,4,${0.62 * op})` }}>
      <div style={{
        position: "absolute", left: (W - cw) / 2, top: (H - ch) / 2 - (portrait ? 40 : 0), width: cw, height: ch, opacity: op, transform: `scale(${s})`,
        background: `radial-gradient(120% 90% at 50% 30%, ${LQ.sea2}, ${LQ.sea} 70%)`, border: `3px solid ${LQ.gold}`, borderRadius: 18,
        boxShadow: `0 30px 80px rgba(0,0,0,0.6), inset 0 0 0 10px ${LQ.sea}, inset 0 0 0 12px ${LQ.goldDk}`, overflow: "hidden",
      }}>
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, transparent ${shine * 100 - 8}%, rgba(243,220,151,0.10) ${shine * 100}%, transparent ${shine * 100 + 8}%)` }} />
        <svg width={cw} height={ch} style={{ position: "absolute", inset: 0 }}>
          {[[0, 0, 1, 1], [cw, 0, -1, 1], [0, ch, 1, -1], [cw, ch, -1, -1]].map(([x, y, sx, sy], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${sx * 1.1} ${sy * 1.1}) translate(14 14)`}><Curl /></g>
          ))}
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: portrait ? 96 : 70, textAlign: "center" }}>
          <div style={{ fontFamily: FONT.realm, fontWeight: 700, fontSize: portrait ? 36 : 32, letterSpacing: "0.3em", color: LQ.gold }}>{kicker}</div>
          <div style={{
            marginTop: portrait ? 18 : 10, fontFamily: FONT.deco, fontWeight: 700, fontSize: portrait ? 108 : 104, lineHeight: 1.25, color: LQ.goldLt,
            textShadow: `0 4px 0 ${LQ.goldDk}, 0 0 30px rgba(243,220,151,0.35)`,
          }}>{title}</div>
          <div style={{ marginTop: portrait ? 12 : 4, fontFamily: FONT.digits, fontSize: portrait ? 46 : 42, color: LQ.cream }}>{years}</div>
          <div style={{ margin: `${portrait ? 34 : 24}px auto 0`, width: cw - 160, height: 2, background: `linear-gradient(90deg, transparent, ${LQ.gold}, transparent)` }} />
          <div style={{ marginTop: portrait ? 30 : 22, fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 44 : 40, color: LQ.cream, padding: "0 60px", opacity: clamp01((k - 0.3) * 2) }}>{hook}</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 60 : 44, display: "flex", justifyContent: "center", gap: portrait ? 18 : 26 }}>
          {chapters.map((c, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: i === active ? 1 : 0.55 }}>
              <div style={{ width: i === active ? 22 : 14, height: i === active ? 22 : 14, transform: "rotate(45deg)", background: i <= active ? LQ.gold : "transparent", border: `2px solid ${LQ.gold}` }} />
              <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 19 : 18, color: i === active ? LQ.goldLt : LQ.cream, whiteSpace: "nowrap" }}>{c}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Count-up km² panel for the ending: bars for direct rule, with the sphere, and today's eight northern provinces. */
export function AreaPanel({ x, y, w, k, t0, t, rows, title, foot, size = 1 }: {
  x: number; y: number; w: number; k: number; t0: number; t: number; title: string; foot?: string; size?: number;
  rows: { label: string; km2: number; color: string; hatch?: string }[];
}) {
  if (k <= 0) return null;
  const max = Math.max(...rows.map((r) => r.km2));
  return (
    <div style={{
      position: "absolute", left: x, top: y, width: w, opacity: clamp01(k * 2), transform: `translateY(${(1 - easeOut(clamp01(k))) * 30}px)`,
      background: "linear-gradient(180deg, rgba(36,26,17,0.95), rgba(16,12,8,0.95))", border: `2.5px solid ${LQ.gold}`, borderRadius: 16, padding: `${18 * size}px ${24 * size}px ${20 * size}px`,
      boxShadow: "0 18px 50px rgba(0,0,0,0.55)",
    }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          {rows.map((r, i) => r.hatch ? (
            <pattern key={i} id={`m52area${i}`} width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width={10} height={10} fill={r.color} />
              <rect width={4} height={10} fill={r.hatch} />
            </pattern>
          ) : null)}
        </defs>
      </svg>
      <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 26 * size, color: LQ.goldLt }}>{title}</div>
      {rows.map((r, i) => {
        const a = t0 + i * 0.45, p = ease(t, a, a + 1.1, easeOut);
        const val = Math.round((r.km2 * p) / 1000) * 1000;
        return (
          <div key={i} style={{ marginTop: 14 * size, opacity: clamp01((t - a + 0.2) * 3) }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: FONT.body, fontWeight: 600, fontSize: 21 * size, color: LQ.cream }}>
              <span>{r.label}</span>
              <span style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: 30 * size, color: LQ.goldLt, fontVariantNumeric: "tabular-nums" }}>{`~${val.toLocaleString("en-US")}`}<span style={{ fontSize: 18 * size, color: LQ.cream }}> km²</span></span>
            </div>
            <svg width={w - 48 * size} height={18 * size} style={{ display: "block", marginTop: 4 }}>
              <rect width={w - 48 * size} height={18 * size} rx={4} fill="rgba(255,255,255,0.08)" />
              <rect width={((w - 48 * size) * r.km2 * p) / max} height={18 * size} rx={4} fill={r.hatch ? `url(#m52area${i})` : r.color} stroke={LQ.ink} strokeWidth={1} />
            </svg>
          </div>
        );
      })}
      {foot && <div style={{ marginTop: 14 * size, fontFamily: FONT.body, fontWeight: 600, fontSize: 21 * size, color: LQ.cream, opacity: clamp01((t - t0 - 1.4) * 2) }}>{foot}</div>}
    </div>
  );
}

/** Recap grid: one mini map per epoch (children render inside the given viewBox), popping in reading order. */
export function RecapGrid({ W, H, k, t, t0, title, cols, viewBox, aspect, items, portrait }: {
  W: number; H: number; k: number; t: number; t0: number; title: string; cols: number; viewBox: string; aspect: number; portrait: boolean;
  items: { label: string; sub: string; map: React.ReactNode }[];
}) {
  if (k <= 0) return null;
  const rows = Math.ceil(items.length / cols);
  const top = portrait ? 300 : 120, bottom = portrait ? 260 : 70, gap = portrait ? 16 : 14;
  const cellW = Math.min((W - 80 - gap * (cols - 1)) / cols, ((H - top - bottom - gap * (rows - 1)) / rows - 46) / aspect);
  const cellH = cellW * aspect;
  const gridW = cellW * cols + gap * (cols - 1);
  return (
    <div style={{ position: "absolute", inset: 0, background: `rgba(12,9,6,${0.92 * clamp01(k * 2)})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: top - (portrait ? 120 : 92), textAlign: "center", fontFamily: FONT.deco, fontWeight: 700, fontSize: portrait ? 72 : 60, color: LQ.goldLt, opacity: clamp01(k * 2), textShadow: `0 3px 0 ${LQ.goldDk}` }}>{title}</div>
      {items.map((it, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        const p = ease(t, t0 + i * 0.09, t0 + i * 0.09 + 0.35, easeOut);
        if (p <= 0) return null;
        return (
          <div key={i} style={{ position: "absolute", left: (W - gridW) / 2 + c * (cellW + gap), top: top + r * (cellH + 46 + gap), width: cellW, opacity: p, transform: `scale(${lerp(0.9, 1, p)})` }}>
            <svg width={cellW} height={cellH} viewBox={viewBox} preserveAspectRatio="xMidYMid slice" style={{ display: "block", borderRadius: 8, border: `2px solid ${LQ.gold}`, background: LQ.sea }}>{it.map}</svg>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 4 }}>
              <span style={{ fontFamily: FONT.digits, fontSize: portrait ? 26 : 22, color: LQ.goldLt }}>{it.label}</span>
              <span style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 17 : 15, color: LQ.cream, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: cellW * 0.62 }}>{it.sub}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
