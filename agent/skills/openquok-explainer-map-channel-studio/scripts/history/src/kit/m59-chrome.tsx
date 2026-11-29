// m59 chrome: the atlas palette, pennant tokens (one <g> per side in <defs>, placed with <use>), battle bursts and
// tags, the split-flap date board (day/month/year C.E. with B.E. small, or month names), the casualty race, the
// headline strip, the title strip and the treaty card. Everything reads with the sound off.
import type React from "react";
import { backOut, clamp01, ease, easeOut } from "./core";
import { F } from "./fonts";
import { fmtDate, type DateMode } from "./m59-data";

/** Fade in over [a, a + r] and out over [b - r, b] (core's win() treats b >= 15 s as "to the end"; m59 runs 60 s). */
export const span = (t: number, a: number, b: number, r = 0.3) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

export const ATLAS = {
  sea: "#9DB8BE",
  paper: "#E9E0C8",
  fr: "#3B74CC", // France: cobalt
  frEdge: "#1E4C93",
  de: "#2B2D33", // German states + occupied: graphite
  deEdge: "#111216",
  front: "#FFB21E", // the fire line
  frontCore: "#FF6A1A",
  ink: "#16181D",
  cream: "#F5EEDC",
  dim: "#A9A293",
  panel: "rgba(18,20,25,0.9)",
  annex: "#6B2E2A",
};
const NUM = F("Barlow Condensed");
const HEAD = F("Inter");

// ---------------------------------------------------------------- tokens
/** Token art, drawn once: a pennant on a pole, base at (0, 0), 100 units tall. */
export function TokenDefs() {
  const flag = "M6 -100H78L62 -77L78 -54H6Z";
  return (
    <defs>
      <clipPath id="m59-flag">
        <path d={flag} />
      </clipPath>
      {(["fr", "de"] as const).map((side) => (
        <g key={side} id={`m59-tok-${side}`}>
          <ellipse cx={3} cy={0} rx={13} ry={4.5} fill="#000" opacity={0.28} />
          <rect x={-1} y={-100} width={8} height={100} rx={3} fill={ATLAS.ink} />
          <g clipPath="url(#m59-flag)">
            {side === "fr" ? (
              <>
                <rect x={6} y={-100} width={24} height={46} fill="#2A55A8" />
                <rect x={30} y={-100} width={24} height={46} fill="#F6F2E7" />
                <rect x={54} y={-100} width={24} height={46} fill="#D9372B" />
              </>
            ) : (
              <>
                <rect x={6} y={-100} width={72} height={16} fill="#17171A" />
                <rect x={6} y={-84} width={72} height={15} fill="#F6F2E7" />
                <rect x={6} y={-69} width={72} height={15} fill="#D9372B" />
              </>
            )}
          </g>
          <path d={flag} fill="none" stroke={ATLAS.ink} strokeWidth={5} strokeLinejoin="round" />
          <circle cx={3} cy={-102} r={5} fill="#E7C86A" stroke={ATLAS.ink} strokeWidth={2.5} />
        </g>
      ))}
    </defs>
  );
}

export type Tok = { x: number; y: number; side: "fr" | "de"; s: number; rot: number; op: number; key: number };
/** Pennant tokens, painter-sorted by y (lower = in front). */
export function Tokens({ toks }: { toks: Tok[] }) {
  const list = toks.filter((k) => k.op > 0.01).sort((a, b) => a.y - b.y);
  return (
    <>
      {list.map((k) => (
        <use key={k.key} href={`#m59-tok-${k.side}`} opacity={k.op} transform={`translate(${k.x.toFixed(1)} ${k.y.toFixed(1)}) rotate(${k.rot.toFixed(1)}) scale(${(k.s / 100).toFixed(3)})`} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------- battle burst + tag
/** Expanding rings and rays at a battle, p = 0..1 over ~0.8 s; win colours the core. */
export function Burst({ x, y, p, r, win }: { x: number; y: number; p: number; r: number; win?: "de" | "fr" }) {
  if (p <= 0 || p >= 1) return null;
  const a = easeOut(p);
  const core = win === "fr" ? "#5C8DE0" : ATLAS.frontCore;
  return (
    <g>
      <circle cx={x} cy={y} r={r * (0.3 + 1.5 * a)} fill="none" stroke={ATLAS.front} strokeWidth={6 * (1 - p)} opacity={1 - p} />
      <circle cx={x} cy={y} r={r * (0.15 + 0.9 * a)} fill="none" stroke="#FFF4D6" strokeWidth={3 * (1 - p)} opacity={1 - p} />
      <circle cx={x} cy={y} r={r * 0.35 * (1 - p * 0.6)} fill={core} opacity={(1 - p) * 0.9} />
      {Array.from({ length: 10 }, (_, i) => {
        const ang = (i / 10) * Math.PI * 2 + 0.3;
        const r0 = r * (0.35 + 0.9 * a), r1 = r * (0.55 + 1.3 * a);
        return <line key={i} x1={x + Math.cos(ang) * r0} y1={y + Math.sin(ang) * r0} x2={x + Math.cos(ang) * r1} y2={y + Math.sin(ang) * r1} stroke={ATLAS.front} strokeWidth={4 * (1 - p)} strokeLinecap="round" opacity={1 - p} />;
      })}
    </g>
  );
}

/** Battle name plate pinned above a point: name, one-line kicker, winner chip. */
export function EventTag({ x, y, label, kick, win, k, size, dy = -1, dx = 0 }: { x: number; y: number; label: string; kick: string; win?: "de" | "fr"; k: number; size: number; dy?: number; dx?: number }) {
  if (k <= 0) return null;
  const pop = backOut(clamp01(k));
  const below = dy > 0;
  const off = 34 * size;
  const ox = dx * 120 * size;
  const chip = win === "fr" ? { c: ATLAS.fr, t: "France wins" } : win === "de" ? { c: "#3A3D45", t: "Germany wins" } : null;
  return (
    <div
      style={{
        position: "absolute", left: x + ox, top: y + (below ? off : -off), transform: `translate(-50%, ${below ? "0" : "-100%"}) scale(${0.6 + 0.4 * pop})`, transformOrigin: below ? "50% 0" : "50% 100%",
        opacity: Math.min(1, k * 2), background: ATLAS.panel, borderLeft: `${6 * size}px solid ${ATLAS.front}`, borderRadius: 8 * size, padding: `${6 * size}px ${14 * size}px ${8 * size}px`,
        boxShadow: "0 6px 18px rgba(0,0,0,0.35)", whiteSpace: "nowrap", textAlign: "left",
      }}
    >
      <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 34 * size, lineHeight: 1.15, color: ATLAS.cream }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 * size, marginTop: 2 * size }}>
        <span style={{ fontFamily: HEAD, fontWeight: 400, fontSize: 21 * size, color: "#E9D9AE" }}>{kick}</span>
        {chip && <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 17 * size, color: "#fff", background: chip.c, borderRadius: 5 * size, padding: `${1 * size}px ${7 * size}px`, border: "1px solid rgba(255,255,255,0.35)" }}>{chip.t}</span>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- split-flap digits
/** A row of character tiles; digits that just changed slide in from above (q = fraction of the day elapsed). */
function Flap({ text, prev, q, size, gap = 0.08, tile = true }: { text: string; prev: string; q: number; size: number; gap?: number; tile?: boolean }) {
  const slide = 1 - easeOut(clamp01(q / 0.35));
  return (
    <div style={{ display: "flex", gap: size * gap }}>
      {[...text].map((ch, i) => {
        const sep = !/\d/.test(ch);
        const changed = ch !== prev[i];
        const w = sep ? size * 0.36 : size * 0.64;
        return (
          <div key={i} style={{ position: "relative", width: w, height: size * 1.12, overflow: "hidden", borderRadius: size * 0.1, background: tile && !sep ? "linear-gradient(180deg,#2A2D35 0%,#20232A 49%,#191B21 51%,#22252C 100%)" : "transparent", boxShadow: tile && !sep ? "inset 0 -2px 0 rgba(0,0,0,0.5)" : undefined }}>
            {changed && slide > 0 && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: NUM, fontWeight: 700, fontSize: size, color: ATLAS.cream, transform: `translateY(${(1 - slide) * size * 1.1}px)`, opacity: slide }}>{prev[i]}</div>}
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: NUM, fontWeight: 700, fontSize: size, color: sep ? ATLAS.front : ATLAS.cream, transform: changed ? `translateY(${-slide * size * 1.1}px)` : undefined }}>{ch}</div>
          </div>
        );
      })}
    </div>
  );
}

/** The date board: split-flap date, B.E. small, war-day counter and a status line. q = fraction of the current day
 *  elapsed (drives the flip; pass 1 while the clock is held or racing). */
export function DateBoard({ x, y, w, day, q, mode, size, status, k = 1 }: { x: number; y: number; w: number; day: number; q: number; mode: DateMode; size: number; status?: string; k?: number }) {
  const now = fmtDate(day, mode), prev = fmtDate(Math.max(0, day - 1), mode);
  const big = 88 * size;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: k, background: ATLAS.panel, borderRadius: 16 * size, padding: `${14 * size}px ${18 * size}px`, boxSizing: "border-box", boxShadow: "0 10px 30px rgba(0,0,0,0.35)", borderTop: `${5 * size}px solid ${ATLAS.front}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {mode === "num" ? <Flap text={now.main} prev={prev.main} q={q} size={big} /> : <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: big * 0.9, color: ATLAS.cream, lineHeight: 1.1 }}>{now.main}</div>}
        <div style={{ textAlign: "right", fontFamily: HEAD, color: ATLAS.dim, lineHeight: 1.2, whiteSpace: "nowrap" }}>
          <div style={{ fontSize: 22 * size }}>C.E. {now.ce}</div>
          <div style={{ fontSize: 22 * size }}>B.E. {now.be}</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 8 * size, fontFamily: HEAD, color: ATLAS.cream }}>
        <span style={{ fontSize: 26 * size }}>
          Day <span style={{ fontFamily: NUM, fontWeight: 700, color: ATLAS.front }}>{Math.floor(day) + 1}</span> of the war
        </span>
        {status && <span style={{ fontSize: 22 * size, color: "#E9D9AE" }}>{status}</span>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- casualty race
export type RaceRow = { side: "fr" | "de"; name: string; value: number; color: string };
/** Two bars racing (scaled to the leader), counters in fixed-width digits, plus small facts underneath. */
export function RaceBoard({ x, y, w, rows, facts, size, k = 1, title }: { x: number; y: number; w: number; rows: RaceRow[]; facts: [string, string][]; size: number; k?: number; title: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: k, background: ATLAS.panel, borderRadius: 16 * size, padding: `${12 * size}px ${18 * size}px ${14 * size}px`, boxSizing: "border-box", boxShadow: "0 10px 30px rgba(0,0,0,0.35)" }}>
      <div style={{ fontFamily: HEAD, fontSize: 22 * size, color: ATLAS.dim, marginBottom: 6 * size }}>{title}</div>
      {rows.map((r) => (
        <div key={r.side} style={{ display: "flex", alignItems: "center", gap: 12 * size, height: 52 * size }}>
          <svg width={30 * size} height={44 * size} viewBox="-12 -108 96 116" style={{ flex: "none" }}>
            <use href={`#m59-tok-${r.side}`} />
          </svg>
          <div style={{ width: 120 * size, fontFamily: HEAD, fontWeight: 700, fontSize: 28 * size, color: ATLAS.cream }}>{r.name}</div>
          <div style={{ flex: 1, height: 24 * size, background: "rgba(255,255,255,0.08)", borderRadius: 12 * size, overflow: "hidden" }}>
            <div style={{ width: `${(r.value / max) * 100}%`, height: "100%", background: r.color, borderRadius: 12 * size, boxShadow: "inset 0 -3px 0 rgba(0,0,0,0.25)" }} />
          </div>
          <Digits value={r.value} size={36 * size} />
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 * size, gap: 10 * size }}>
        {facts.map(([label, v]) => (
          <div key={label} style={{ fontFamily: HEAD, fontSize: 21 * size, color: ATLAS.dim }}>
            {label} <span style={{ fontFamily: NUM, fontWeight: 700, fontSize: 26 * size, color: ATLAS.cream }}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A thousands-grouped number in fixed-width digit cells (no jitter as it climbs). */
export function Digits({ value, size, color = ATLAS.cream }: { value: number; size: number; color?: string }) {
  const s = Math.round(value).toLocaleString("en-US").padStart(7, " ");
  return (
    <div style={{ display: "flex", fontFamily: NUM, fontWeight: 700, fontSize: size, color, lineHeight: 1 }}>
      {[...s].map((c, i) => (
        <span key={i} style={{ width: c === "," ? size * 0.28 : size * 0.6, textAlign: "center" }}>{c === " " ? "" : c}</span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- headline strip
/** The latest headline (big Thai line with its date chip); it slides up when it changes. */
export function Headline({ x, y, w, text, date, p, size, k = 1 }: { x: number; y: number; w: number; text: string; date: string; p: number; size: number; k?: number }) {
  if (!text || k <= 0) return null;
  const a = easeOut(clamp01(p / 0.3));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: k * a, transform: `translateY(${(1 - a) * 30 * size}px)`, display: "flex", alignItems: "stretch", gap: 0, boxShadow: "0 10px 30px rgba(0,0,0,0.35)", borderRadius: 14 * size, overflow: "hidden" }}>
      <div style={{ background: ATLAS.front, color: ATLAS.ink, fontFamily: HEAD, fontWeight: 700, fontSize: 24 * size, padding: `${10 * size}px ${14 * size}px`, display: "flex", alignItems: "center", whiteSpace: "nowrap" }}>{date}</div>
      <div style={{ flex: 1, background: "rgba(245,238,220,0.96)", color: ATLAS.ink, fontFamily: HEAD, fontWeight: 700, fontSize: 34 * size, lineHeight: 1.25, padding: `${10 * size}px ${18 * size}px` }}>{text}</div>
    </div>
  );
}

// ---------------------------------------------------------------- title strip (hook)
/** Fixed two-line title; `pop` (1 -> 0 over the hook) scales it up a little at the start. */
export function TitleStrip({ x, y, w, k, size, pop }: { x: number; y: number; w: number; k: number; size: number; pop: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: k, transform: `scale(${1 + 0.12 * pop})`, transformOrigin: "0 0", fontFamily: HEAD, color: ATLAS.ink, textShadow: "0 0 10px rgba(245,238,220,0.95), 0 0 3px rgba(245,238,220,1)" }}>
      <div style={{ fontWeight: 900, fontSize: 46 * size, lineHeight: 1.08 }}>Franco-Prussian War</div>
      <div style={{ fontWeight: 700, fontSize: 28 * size, color: "#7A2A1E" }}>Every day C.E. 1870–1871 in 1 minute</div>
    </div>
  );
}

// ---------------------------------------------------------------- map labels
export function PlaceLabel({ x, y, label, size, k = 1, dot = true, color = ATLAS.ink, halo = "rgba(245,238,220,0.92)", weight = 700, anchor = "left" }: { x: number; y: number; label: string; size: number; k?: number; dot?: boolean; color?: string; halo?: string; weight?: number; anchor?: "left" | "center" | "right" }) {
  if (k <= 0) return null;
  const tx = anchor === "left" ? "0" : anchor === "center" ? "-50%" : "-100%";
  return (
    <>
      {dot && <div style={{ position: "absolute", left: x - 6 * size, top: y - 6 * size, width: 12 * size, height: 12 * size, borderRadius: "50%", background: ATLAS.cream, border: `${3 * size}px solid ${ATLAS.ink}`, boxSizing: "border-box", opacity: k }} />}
      <div style={{ position: "absolute", left: x + (anchor === "left" && dot ? 12 * size : 0), top: y, transform: `translate(${tx}, -55%)`, opacity: k, fontFamily: HEAD, fontWeight: weight, fontSize: 22 * size, color, whiteSpace: "nowrap", textShadow: `0 0 6px ${halo}, 0 0 2px ${halo}, 0 0 1px ${halo}` }}>{label}</div>
    </>
  );
}

/** Fortress under siege: bastion star with a days-under-siege count; then "fell" or "held" (siege ended). */
export function SiegeBadge({ x, y, days, size, k, state, label }: { x: number; y: number; days: number; size: number; k: number; state: "held" | "fell" | "stood"; label: string }) {
  if (k <= 0) return null;
  const fallen = state === "fell";
  const r = 15 * size;
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.62 : r;
    return `${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`;
  }).join(" ");
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", opacity: k, display: "flex", alignItems: "center", gap: 6 * size, pointerEvents: "none" }}>
      <svg width={r * 2 + 4} height={r * 2 + 4} viewBox={`${-r - 2} ${-r - 2} ${r * 2 + 4} ${r * 2 + 4}`} style={{ flex: "none" }}>
        <polygon points={star} fill={fallen ? ATLAS.de : ATLAS.fr} stroke={ATLAS.cream} strokeWidth={2.5} />
      </svg>
      <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 19 * size, color: ATLAS.cream, background: fallen ? "rgba(43,45,51,0.92)" : "rgba(28,63,126,0.92)", borderRadius: 6 * size, padding: `${1 * size}px ${8 * size}px`, whiteSpace: "nowrap" }}>
        {label} {state === "fell" ? "fell" : state === "stood" ? `Held · besieged ${days} days` : `Besieged ${days} days`}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- legend
export function Legend({ x, y, size, k = 1, note }: { x: number; y: number; size: number; k?: number; note: string }) {
  if (k <= 0) return null;
  const sw = (c: string, line?: boolean) => <span style={{ display: "inline-block", width: 26 * size, height: line ? 6 * size : 18 * size, background: c, borderRadius: 3 * size, marginRight: 7 * size, verticalAlign: "middle", boxShadow: line ? `0 0 6px ${ATLAS.frontCore}` : "inset 0 0 0 1px rgba(255,255,255,0.25)" }} />;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: k, fontFamily: HEAD, fontSize: 20 * size, color: ATLAS.cream, background: "rgba(18,20,25,0.78)", borderRadius: 10 * size, padding: `${6 * size}px ${12 * size}px`, lineHeight: 1.5 }}>
      <div style={{ display: "flex", gap: 16 * size, flexWrap: "wrap" }}>
        <span>{sw(ATLAS.fr)}France</span>
        <span>{sw(ATLAS.de)}Germany & annexed land</span>
        <span>{sw(ATLAS.front, true)}Front line</span>
      </div>
      <div style={{ fontSize: 17 * size, color: ATLAS.dim }}>{note}</div>
    </div>
  );
}

// ---------------------------------------------------------------- treaty card
export type CardRow = { big: string; small: string; color?: string };
export function ResultCard({ x, y, w, k, size, rows, title, kicker, foot }: { x: number; y: number; w: number; k: number; size: number; rows: CardRow[]; title: string; kicker: string; foot: string }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: Math.min(1, k * 1.5), transform: `translateY(${(1 - easeOut(k)) * 60 * size}px)`, background: "rgba(245,238,220,0.97)", borderRadius: 20 * size, boxShadow: "0 18px 50px rgba(0,0,0,0.45)", overflow: "hidden", boxSizing: "border-box" }}>
      <div style={{ background: ATLAS.ink, padding: `${16 * size}px ${24 * size}px`, borderBottom: `${6 * size}px solid ${ATLAS.front}` }}>
        <div style={{ fontFamily: HEAD, fontSize: 22 * size, color: ATLAS.front }}>{kicker}</div>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 44 * size, color: ATLAS.cream, lineHeight: 1.15 }}>{title}</div>
      </div>
      <div style={{ padding: `${10 * size}px ${24 * size}px ${16 * size}px` }}>
        {rows.map((r, i) => {
          const rk = clamp01(k * 3 - 0.6 - i * 0.35);
          return (
            <div key={i} style={{ padding: `${7 * size}px 0`, borderBottom: i < rows.length - 1 ? "2px solid rgba(22,24,29,0.12)" : undefined, opacity: rk, transform: `translateX(${(1 - rk) * -20}px)` }}>
              <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 36 * size, lineHeight: 1.15, color: r.color ?? ATLAS.ink }}>{r.big}</div>
              <div style={{ fontFamily: HEAD, fontSize: 23 * size, color: "#3B3A36", lineHeight: 1.3 }}>{r.small}</div>
            </div>
          );
        })}
        <div style={{ fontFamily: HEAD, fontSize: 19 * size, color: "#6B675E", marginTop: 8 * size }}>{foot}</div>
      </div>
    </div>
  );
}

/** Small "approximate" stamp for skip / status lines. */
export function Pill({ x, y, text, k, size, color = ATLAS.front, anchor = "left" }: { x: number; y: number; text: string; k: number; size: number; color?: string; anchor?: "left" | "center" }) {
  if (k <= 0) return null;
  const style: React.CSSProperties = { position: "absolute", left: x, top: y, transform: anchor === "center" ? "translateX(-50%)" : undefined, opacity: k, fontFamily: HEAD, fontWeight: 700, fontSize: 24 * size, color: ATLAS.ink, background: color, borderRadius: 999, padding: `${6 * size}px ${18 * size}px`, whiteSpace: "nowrap", boxShadow: "0 6px 16px rgba(0,0,0,0.3)" };
  return <div style={style}>{text}</div>;
}
