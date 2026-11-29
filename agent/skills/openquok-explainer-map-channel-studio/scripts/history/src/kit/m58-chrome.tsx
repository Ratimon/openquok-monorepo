// m58 chrome (chibi map): the on-screen devices that ride on the narration. Our own look: cream paper cards with
// warm ink, a marigold highlighter sweep on the spoken keyword, speaker tabs (narrator compass / character side
// colour), an odometer year counter that lives on a persistent year rail, a postal-cancel date stamp, count-up
// number chips with leader lines, speech cards with a notch, chapter stops, re-hook and recap cards.
// Every component takes scene seconds `t` and the times it fires on (word times from src/kit/m58-script.ts).
import type { ReactNode } from "react";
import { backOut, countUp, ease, easeOut, lerp } from "./core";
import { F } from "./fonts";

export const P = {
  ink: "#1C1A17",
  inkSoft: "#5A5146",
  paper: "#FFF4DD",
  paperDk: "#EAD7B0",
  sea: "#0F3C46",
  seaGlass: "rgba(9,34,40,0.78)",
  marigold: "#FFB52E",
  coral: "#F06A4C",
  mint: "#7FD8C3",
  fr: "#3466C9",
  uk: "#D2433A",
  eg: "#E3A43A",
  il: "#5BA3E0",
  route: "#FFB52E",
  cape: "#B9CCD8",
  white: "#FFFDF7",
} as const;

export const FONT = { head: F("Barlow"), body: F("Work Sans"), hand: F("Nunito"), num: F("Barlow") };

/** Fade in over [a, a + r], out over [b - r, b]: like core win() but always fades out at b (no stay-on rule). */
export const span = (t: number, a: number, b: number, r = 0.3) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

// ---------------------------------------------------------------- captions
export type Speaker = { name?: string; color: string; narrator?: boolean };
export type Cap = { a: number; b: number; text: string; who: Speaker; /** keyword + the second it is spoken */ hl?: [string, number][] };

/** Lower-third caption ribbon: paper card, speaker tab on the left, keyword highlighter sweeping in on its word. */
export function Caption({ caps, t, W, H, portrait }: { caps: Cap[]; t: number; W: number; H: number; portrait: boolean }) {
  const c = caps.find((x) => t >= x.a && t < x.b);
  if (!c) return null;
  const k = span(t, c.a, c.b, 0.16);
  const size = portrait ? 46 : 40;
  const parts: ReactNode[] = [];
  let rest = c.text;
  for (const [word, at] of c.hl ?? []) {
    const i = rest.indexOf(word);
    if (i < 0) continue;
    parts.push(rest.slice(0, i));
    const sw = ease(t, at, at + 0.28, easeOut);
    parts.push(
      <span key={word + at} style={{ position: "relative", whiteSpace: "nowrap" }}>
        <span style={{ position: "absolute", left: -4, right: -4, bottom: size * 0.08, height: size * 0.5, background: P.marigold, borderRadius: 6, transformOrigin: "left center", transform: `scaleX(${sw})`, opacity: 0.85 }} />
        <span style={{ position: "relative", fontWeight: 700 }}>{word}</span>
      </span>,
    );
    rest = rest.slice(i + word.length);
  }
  parts.push(rest);
  const w = portrait ? W * 0.86 : Math.min(W * 0.62, 1180);
  const bottom = portrait ? H * 0.2 : H * 0.075;
  return (
    <div style={{ position: "absolute", left: (W - w) / 2, width: w, bottom, display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - k) * 14}px)` }}>
      <div style={{ display: "flex", alignItems: "stretch", maxWidth: w, background: P.paper, borderRadius: 18, boxShadow: "0 6px 0 rgba(28,26,23,0.25), 0 10px 30px rgba(0,0,0,0.35)", overflow: "hidden" }}>
        <div style={{ width: size * 1.05, background: c.who.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          {c.who.narrator ? <Compass size={size * 0.7} /> : <div style={{ width: size * 0.36, height: size * 0.36, borderRadius: "50%", background: P.paper }} />}
        </div>
        <div style={{ padding: `${size * 0.28}px ${size * 0.5}px ${size * 0.32}px`, fontFamily: c.who.narrator ? FONT.body : FONT.hand, fontSize: size, lineHeight: 1.32, color: P.ink, fontWeight: c.who.narrator ? 600 : 400, textAlign: "left" }}>
          {c.who.name && <div style={{ fontFamily: FONT.head, fontSize: size * 0.48, color: c.who.color, fontWeight: 600, marginBottom: 2, letterSpacing: 0.5 }}>{c.who.name}</div>}
          {parts}
        </div>
      </div>
    </div>
  );
}

function Compass({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100">
      <circle r={44} fill="none" stroke={P.paper} strokeWidth={7} />
      <path d="M0 -36 L10 0 L0 36 L-10 0Z" fill={P.paper} />
      <path d="M0 -36 L10 0 L-10 0Z" fill={P.marigold} />
    </svg>
  );
}

// ---------------------------------------------------------------- year rail + odometer counter
export type YearStop = { year: number; at: number; label: string };

/** Odometer digits rolling from `from` to `to` (k 0..1), each column turning with a small stagger. */
export function Odometer({ from, to, k, size, color = P.ink }: { from: number; to: number; k: number; size: number; color?: string }) {
  const a = String(from).padStart(4, "0"), b = String(to).padStart(4, "0");
  return (
    <div style={{ display: "flex", height: size * 1.08, overflow: "hidden", fontFamily: FONT.num, fontSize: size, fontWeight: 600, color, lineHeight: 1.08, fontVariantNumeric: "tabular-nums" }}>
      {b.split("").map((d, i) => {
        const da = +a[i], db = +d;
        const steps = (db - da + 10) % 10;
        const kk = ease(k, i * 0.08, 0.6 + i * 0.12, easeOut);
        const pos = da + steps * kk;
        return (
          <div key={i} style={{ position: "relative", width: size * 0.62, height: size * 1.08 }}>
            {[0, 1].map((j) => {
              const v = (Math.floor(pos) + j) % 10;
              return (
                <div key={j} style={{ position: "absolute", left: 0, right: 0, textAlign: "center", top: (j - (pos % 1)) * size * 1.08 }}>
                  {v}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Persistent year rail along the top: every stop of the episode as a tick, the current year in a paper tag that slides
 * between stops, and on each chapter stop a big odometer counter (`big` 0..1) with the previous and next years faded
 * at both sides, which then shrinks back into the tag.
 */
export function YearRail({ stops, t, W, H, portrait, big, op = 1 }: { stops: YearStop[]; t: number; W: number; H: number; portrait: boolean; big: number; op?: number }) {
  let i = 0;
  while (i + 1 < stops.length && t >= stops[i + 1].at) i++;
  const cur = stops[i], prev = stops[Math.max(0, i - 1)], next = stops[i + 1];
  const move = ease(t, cur.at, cur.at + 0.9);
  const x0 = portrait ? 90 : 380, x1 = W - (portrait ? 90 : 160);
  const y = portrait ? 150 : 60;
  const xs = stops.map((_, j) => lerp(x0, x1, stops.length > 1 ? j / (stops.length - 1) : 0.5));
  const xTag = lerp(xs[Math.max(0, i - 1)], xs[i], i === 0 ? 1 : move);
  const tagYear = i === 0 ? cur.year : move < 0.5 ? prev.year : cur.year;
  const sz = portrait ? 34 : 28;
  const bigSize = portrait ? 150 : 170;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: op, pointerEvents: "none" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <line x1={x0} x2={x1} y1={y} y2={y} stroke={P.paper} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
        <line x1={x0} x2={xTag} y1={y} y2={y} stroke={P.marigold} strokeWidth={5} strokeLinecap="round" />
        {stops.map((s, j) => (
          <g key={s.year}>
            <circle cx={xs[j]} cy={y} r={j <= i ? 8 : 6} fill={j <= i ? P.marigold : P.paper} stroke={P.ink} strokeOpacity={0.5} strokeWidth={2} />
            <text x={xs[j]} y={y + sz * 1.25} textAnchor="middle" fontFamily={FONT.num} fontSize={sz * 0.72} fill={P.paper} opacity={j === i ? 0 : 0.8} style={{ paintOrder: "stroke" }} stroke="rgba(0,0,0,0.45)" strokeWidth={4}>
              {s.year}
            </text>
          </g>
        ))}
      </svg>
      <div style={{ position: "absolute", left: xTag, top: y, transform: `translate(-50%, -50%) scale(${1 - big * 0.4})`, opacity: 1 - big, background: P.paper, borderRadius: 999, padding: `2px ${sz * 0.5}px`, boxShadow: "0 4px 0 rgba(0,0,0,0.25)", fontFamily: FONT.num, fontWeight: 600, fontSize: sz, color: P.ink }}>
        {tagYear}
      </div>
      {big > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: portrait ? H * 0.2 : H * 0.14, display: "flex", justifyContent: "center", alignItems: "center", gap: bigSize * 0.25, opacity: big, transform: `scale(${0.85 + 0.15 * big})` }}>
          <div style={{ fontFamily: FONT.num, fontSize: bigSize * 0.42, color: P.paper, opacity: 0.4, textShadow: "0 3px 10px rgba(0,0,0,0.5)" }}>{i > 0 ? prev.year : ""}</div>
          <div style={{ background: P.paper, borderRadius: bigSize * 0.2, padding: `${bigSize * 0.04}px ${bigSize * 0.18}px`, boxShadow: `0 ${bigSize * 0.06}px 0 ${P.marigold}, 0 20px 50px rgba(0,0,0,0.45)` }}>
            <Odometer from={i > 0 ? prev.year : cur.year} to={cur.year} k={ease(t, cur.at, cur.at + 1.0)} size={bigSize} />
            <div style={{ fontFamily: FONT.head, fontSize: bigSize * 0.2, color: P.inkSoft, textAlign: "center", marginTop: -bigSize * 0.06, marginBottom: bigSize * 0.04 }}>{cur.label}</div>
          </div>
          <div style={{ fontFamily: FONT.num, fontSize: bigSize * 0.42, color: P.paper, opacity: 0.4, textShadow: "0 3px 10px rgba(0,0,0,0.5)" }}>{next ? next.year : ""}</div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- date stamp
/** Postal-cancel date stamp that thumps onto the map next to a pin: double ring, place on the arc, date across. */
export function DateStamp({ x, y, t, a, b, place, date, color = P.coral, size = 1 }: { x: number; y: number; t: number; a: number; b: number; place: string; date: string; color?: string; size?: number }) {
  const k = span(t, a, b, 0.25);
  if (k <= 0) return null;
  const hit = ease(t, a, a + 0.22, (v) => v * v);
  const sc = lerp(1.7, 1, hit) * size;
  const r = 118;
  const id = `ds${Math.round(x)}${Math.round(y)}`;
  return (
    <g transform={`translate(${x} ${y}) rotate(-9) scale(${sc})`} opacity={k}>
      <defs>
        <path id={id} d={`M ${-r + 22} 0 A ${r - 22} ${r - 22} 0 0 1 ${r - 22} 0`} />
      </defs>
      <circle r={r + 6} fill={P.paper} opacity={0.92} />
      <circle r={r} fill="none" stroke={color} strokeWidth={7} />
      <circle r={r - 44} fill="none" stroke={color} strokeWidth={3} strokeDasharray="6 7" />
      <text fontFamily={FONT.head} fontWeight={600} fontSize={28} fill={color} letterSpacing={2}>
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {place}
        </textPath>
      </text>
      <rect x={-r - 30} y={-30} width={2 * r + 60} height={66} rx={10} fill={color} />
      <text y={16} textAnchor="middle" fontFamily={FONT.num} fontWeight={600} fontSize={44} fill={P.paper}>
        {date}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------- number + distance chips
/** Count-up number chip with a leader line to (px, py): counts from `from` to `to` over 0.9 s starting at `a`. */
export function NumChip({ x, y, px, py, t, a, b, to, from = 0, unit, prefix = "", color = P.ink, accent = P.marigold, size = 1 }: { x: number; y: number; px?: number; py?: number; t: number; a: number; b: number; to: number; from?: number; unit?: string; prefix?: string; color?: string; accent?: string; size?: number }) {
  const k = span(t, a, b, 0.22);
  if (k <= 0) return null;
  const pop = ease(t, a, a + 0.35, backOut);
  const v = countUp(t, a, a + 0.9, to, from);
  const fs = 54 * size;
  return (
    <g opacity={k}>
      {px !== undefined && py !== undefined && (
        <>
          <line x1={px} y1={py} x2={x} y2={y} stroke={P.paper} strokeWidth={3 * size} strokeDasharray={`${6 * size} ${6 * size}`} />
          <circle cx={px} cy={py} r={7 * size} fill={accent} stroke={P.ink} strokeWidth={2} />
        </>
      )}
      <g transform={`translate(${x} ${y}) scale(${pop})`}>
        <foreignObject x={-400 * size} y={-fs} width={800 * size} height={fs * 2}>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: fs * 0.18, background: P.paper, borderRadius: fs * 0.4, padding: `${fs * 0.08}px ${fs * 0.36}px`, boxShadow: `0 ${fs * 0.1}px 0 ${accent}, 0 8px 22px rgba(0,0,0,0.4)`, fontFamily: FONT.num, color, whiteSpace: "nowrap" }}>
              <span style={{ fontSize: fs, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                {prefix}
                {v}
              </span>
              {unit && <span style={{ fontSize: fs * 0.5, fontWeight: 500, color: P.inkSoft }}>{unit}</span>}
            </div>
          </div>
        </foreignObject>
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- speech card (character line)
/**
 * A character's line: rounded paper card with the speaker's side colour edge and a notch pointing at the head
 * (hx, hy). Pops in, wobbles once, then holds. `dir` = which side of the head the card sits on.
 */
export function SpeechCard({ hx, hy, t, a, b, text, color, dir = 1, size = 1, maxW = 560 }: { hx: number; hy: number; t: number; a: number; b: number; text: string; color: string; dir?: 1 | -1; size?: number; maxW?: number }) {
  const k = span(t, a, b, 0.18);
  if (k <= 0) return null;
  const pop = ease(t, a, a + 0.32, backOut);
  const wob = Math.sin((t - a) * 18) * Math.exp(-(t - a) * 5) * 3;
  const fs = 40 * size;
  const ox = dir * 60 * size, oy = -110 * size;
  return (
    <div style={{ position: "absolute", left: hx + ox, top: hy + oy, transform: `translate(${dir > 0 ? "0" : "-100%"}, -100%) rotate(${wob}deg) scale(${pop})`, transformOrigin: dir > 0 ? "0% 100%" : "100% 100%", opacity: k }}>
      <div style={{ position: "relative", width: "max-content", maxWidth: maxW * size, background: P.paper, border: `${5 * size}px solid ${color}`, borderRadius: 26 * size, padding: `${fs * 0.3}px ${fs * 0.55}px`, fontFamily: FONT.hand, fontSize: fs, lineHeight: 1.3, color: P.ink, boxShadow: `0 ${6 * size}px 0 rgba(28,26,23,0.3)` }}>
        {text}
        <svg width={60 * size} height={56 * size} style={{ position: "absolute", top: "100%", [dir > 0 ? "left" : "right"]: 26 * size, marginTop: -5 * size, overflow: "visible" }}>
          <path d={dir > 0 ? `M0 0 L${40 * size} 0 L${-12 * size} ${50 * size}Z` : `M${60 * size} 0 L${20 * size} 0 L${72 * size} ${50 * size}Z`} fill={P.paper} stroke={color} strokeWidth={5 * size} strokeLinejoin="round" />
          <rect x={dir > 0 ? 3 * size : 17 * size} y={-8 * size} width={40 * size} height={10 * size} fill={P.paper} />
        </svg>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- chapter stop, re-hook, recap
/** Chapter stop: a band drops from the year rail with the act number and title (the year odometer runs on the rail). */
export function ChapterStop({ t, a, b, n, title, W, H, portrait }: { t: number; a: number; b: number; n: string; title: string; W: number; H: number; portrait: boolean }) {
  const k = span(t, a, b, 0.35);
  if (k <= 0) return null;
  const y = portrait ? H * 0.43 : H * 0.6;
  const fs = portrait ? 76 : 70;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - ease(t, a, a + 0.5, easeOut)) * -40}px)` }}>
      <div style={{ background: P.seaGlass, borderTop: `4px solid ${P.marigold}`, borderBottom: `4px solid ${P.marigold}`, padding: `${fs * 0.2}px ${fs * 0.9}px`, textAlign: "center", width: portrait ? W * 0.9 : undefined, boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT.head, fontSize: fs * 0.4, color: P.marigold, letterSpacing: 4 }}>{n}</div>
        <div style={{ fontFamily: FONT.head, fontSize: fs, color: P.paper, fontWeight: 600, lineHeight: 1.2 }}>{title}</div>
      </div>
    </div>
  );
}

/** Re-hook card: a tilted paper note with a big question mark stamp and the teaser line. */
export function ReHook({ t, a, b, kicker, line, W, H, portrait }: { t: number; a: number; b: number; kicker: string; line: string; W: number; H: number; portrait: boolean }) {
  const k = span(t, a, b, 0.3);
  if (k <= 0) return null;
  const pop = ease(t, a, a + 0.45, backOut);
  const fs = portrait ? 62 : 58;
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: k, background: `rgba(9,20,24,${0.45 * k})` }}>
      <div style={{ position: "relative", width: portrait ? W * 0.82 : W * 0.5, background: P.paper, borderRadius: 24, padding: `${fs * 0.6}px ${fs * 0.7}px`, transform: `rotate(-2.5deg) scale(${pop})`, boxShadow: `0 10px 0 ${P.coral}, 0 30px 60px rgba(0,0,0,0.5)` }}>
        <div style={{ fontFamily: FONT.head, fontSize: fs * 0.45, color: P.coral, letterSpacing: 3 }}>{kicker}</div>
        <div style={{ fontFamily: FONT.head, fontSize: fs, color: P.ink, fontWeight: 600, lineHeight: 1.25 }}>{line}</div>
        <div style={{ position: "absolute", right: -fs * 0.5, top: -fs * 0.8, width: fs * 1.7, height: fs * 1.7, borderRadius: "50%", background: P.coral, color: P.paper, fontFamily: FONT.head, fontWeight: 700, fontSize: fs * 1.2, display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${12 - 12 * pop}deg)` }}>?</div>
      </div>
    </div>
  );
}

export type RecapRow = { year: number; text: string; color: string };
/** Recap card: one row per act, each row slides in 0.35 s after the previous. */
export function Recap({ t, a, b, title, rows, W, H, portrait }: { t: number; a: number; b: number; title: string; rows: RecapRow[]; W: number; H: number; portrait: boolean }) {
  const k = span(t, a, b, 0.3);
  if (k <= 0) return null;
  const fs = portrait ? 44 : 40;
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: k, background: `rgba(9,20,24,${0.5 * k})` }}>
      <div style={{ width: portrait ? W * 0.86 : W * 0.52, background: P.paper, borderRadius: 26, padding: fs * 0.8, boxShadow: `0 10px 0 ${P.marigold}, 0 30px 60px rgba(0,0,0,0.5)` }}>
        <div style={{ fontFamily: FONT.head, fontSize: fs * 1.1, color: P.ink, fontWeight: 600, marginBottom: fs * 0.4 }}>{title}</div>
        {rows.map((r, i) => {
          const rk = ease(t, a + 0.3 + i * 0.35, a + 0.65 + i * 0.35, easeOut);
          return (
            <div key={r.year} style={{ display: "flex", alignItems: "center", gap: fs * 0.5, marginTop: fs * 0.32, opacity: rk, transform: `translateX(${(1 - rk) * 40}px)` }}>
              <div style={{ background: r.color, color: P.paper, fontFamily: FONT.num, fontWeight: 600, fontSize: fs * 0.8, borderRadius: 999, padding: `0 ${fs * 0.4}px`, flexShrink: 0 }}>{r.year}</div>
              <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: fs * 0.8, color: P.ink, lineHeight: 1.3 }}>{r.text}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Small brand tag (our own mark, top-left of the safe area). */
export function Brand({ W, portrait }: { W: number; portrait: boolean }) {
  const fs = portrait ? 26 : 22;
  return (
    <div style={{ position: "absolute", left: portrait ? 40 : 34, top: portrait ? 64 : 44, display: "flex", alignItems: "center", gap: 8, fontFamily: FONT.head, fontSize: fs, color: P.paper, opacity: 0.85, textShadow: "0 2px 6px rgba(0,0,0,0.6)", maxWidth: W }}>
      <div style={{ width: fs * 0.8, height: fs * 0.8, borderRadius: "50%", background: P.marigold, border: `3px solid ${P.paper}` }} />
      Chibi map
    </div>
  );
}

