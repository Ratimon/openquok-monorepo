// Text layer of style m51 "แนวรบรายวัน": every beat must read with the sound off (silent autoplay), so the story is
// carried by big beat captions plus a long-form chapter system that the Short reuses in miniature:
//   BeatCaption  one or two lines per beat; **คำ** = red (attacker), __คำ__ = blue (defender), ==คำ== = amber (time)
//   PhaseRail    the chapter strip (ภาค 1 / 2 / 3 / สรุป): past = ticked, current = amber, next = outlined
//   ChapterCard  full-frame chapter opener for long-form; with a `kicker` it is the re-hook ("แต่...") card that zooms
//                into one day at a turning point. Shows the phase number, title and the story clock it opens on
//   RecapCard    the closing order of the day: icon rows + the comment question
//   HookCard     the cold-open title over the dimmed map
//   Legend       side colours + the honesty note (schematic fronts, reference borders)
import type React from "react";
import { backOut, clamp01, ease, easeOut, lerp } from "./core";
import { BODY, ClockFace, HEAD, MilIcon, TACT, UI, type IconKind } from "./_m51-front.archived";

const MARK: Record<string, string> = { "**": TACT.redText, __: TACT.blueText, "==": TACT.amber };
/** Split "a **b** __c__ ==d==" into coloured runs. */
function runs(s: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*|__|==)(.+?)\1/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(
      <span key={i++} style={{ color: MARK[m[1]] }}>
        {m[2]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

// Thai above/below marks take no advance width
const ZERO_W = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g;
/**
 * Beat captions [start, end, text]; "\n" breaks the line (Thai has no spaces to wrap on, so lines never wrap). Centred
 * on x, top at `y` (or bottom edge `bottom` px above the frame foot, so 3-line beats grow upward); the font shrinks
 * from `size` until the longest line fits w (Kanit Bold averages ~0.62 em a glyph).
 */
export function BeatCaption({ t, beats, x, y, bottom, w, size: max }: { t: number; beats: [number, number, string][]; x: number; y?: number; bottom?: number; w: number; size: number }) {
  return (
    <>
      {beats.map(([a, b, s]) => {
        const k = Math.min(ease(t, a, a + 0.28, easeOut), 1 - ease(t, b - 0.22, b));
        if (k <= 0) return null;
        const longest = Math.max(...s.split("\n").map((l) => l.replace(/\*\*|__|==/g, "").replace(ZERO_W, "").length));
        const size = Math.min(max, (w - max * 1.1) / (longest * 0.62));
        return (
          <div key={a} style={{ position: "absolute", left: x - w / 2, top: y, bottom, width: w, display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - ease(t, a, a + 0.3, easeOut)) * 24}px)` }}>
            <div style={{ background: TACT.panel, borderLeft: `${8 * (size / 56)}px solid ${TACT.amber}`, padding: `${size * 0.16}px ${size * 0.42}px ${size * 0.22}px`, fontFamily: HEAD, fontWeight: 700, fontSize: size, lineHeight: 1.3, color: TACT.ink, textAlign: "center", boxShadow: "0 10px 40px rgba(0,0,0,0.55)" }}>
              {s.split("\n").map((line, i) => (
                <div key={i} style={{ whiteSpace: "nowrap" }}>
                  {runs(line)}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

export type Phase = { n: string; th: string; a: number };
/** Chapter strip. Horizontal tabs (16:9 panel or 9:16 top) of fixed width w. */
export function PhaseRail({ phases, t, x, y, w, size = 1, k = 1 }: { phases: Phase[]; t: number; x: number; y: number; w: number; size?: number; k?: number }) {
  if (k <= 0) return null;
  const cur = phases.reduce((c, p, i) => (t >= p.a ? i : c), 0);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, display: "flex", gap: 6 * size, opacity: k }}>
      {phases.map((p, i) => {
        const on = i === cur, done = i < cur;
        const flash = on ? 1 - ease(t, p.a, p.a + 0.8) : 0;
        return (
          <div key={p.n} style={{ flex: 1, background: on ? TACT.amber : done ? "rgba(255,194,74,0.16)" : "rgba(7,13,21,0.85)", border: `${2 * size}px solid ${on || done ? TACT.amber : "#2B3E52"}`, color: on ? "#1A1204" : done ? TACT.amber : TACT.dim, padding: `${4 * size}px ${8 * size}px`, fontFamily: HEAD, fontWeight: 700, fontSize: 20 * size, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", boxShadow: flash ? `0 0 ${26 * flash * size}px ${TACT.amber}` : undefined }}>
            <span style={{ fontFamily: UI, fontSize: 15 * size, opacity: 0.85, marginRight: 6 * size }}>{done ? "✓" : p.n}</span>
            {p.th}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Full-frame chapter card (long-form opener) between a and b; "\n" in `title` breaks the line (Thai has no spaces to
 * wrap on, so breaks are explicit). With `kicker` it doubles as the re-hook card. `min` and
 * `stamp` = the story clock it opens on (clock face + date line). Bars wipe in from the left, the card scales away.
 */
export function ChapterCard({ t, a, b, n, title, kicker, stamp, min, W, H, portrait, accent = TACT.red }: { t: number; a: number; b: number; n: string; title: string; kicker?: string; stamp: string; min: number; W: number; H: number; portrait: boolean; accent?: string }) {
  const kin = ease(t, a, a + 0.45, easeOut), kout = ease(t, b - 0.35, b);
  if (kin <= 0 || kout >= 1) return null;
  const s = portrait ? 1.25 : 1;
  const wipe = ease(t, a, a + 0.38);
  const bars = 7;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - kout, transform: `scale(${1 + 0.06 * kout})` }}>
      {Array.from({ length: bars }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: 0, top: (H / bars) * i, height: H / bars + 1, width: W * clamp01(wipe * 1.6 - i * 0.08), background: "rgba(4,8,13,0.9)" }} />
      ))}
      <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 4px)", opacity: kin }} />
      <div style={{ position: "absolute", left: portrait ? 70 : 160, right: portrait ? 70 : 160, top: portrait ? H * 0.27 : H * 0.2, opacity: kin, transform: `translateX(${(1 - kin) * -60}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 * s }}>
          <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 34 * s, color: "#1A1204", background: TACT.amber, padding: `${4 * s}px ${16 * s}px`, letterSpacing: 2 }}>{n}</div>
          <div style={{ height: 3 * s, flex: 1, background: `linear-gradient(90deg, ${TACT.amber}, transparent)` }} />
        </div>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 112 * s, lineHeight: 1.12, color: TACT.ink, marginTop: 24 * s }}>
          {title.split("\n").map((l) => (
            <div key={l} style={{ whiteSpace: "nowrap" }}>
              {l}
            </div>
          ))}
        </div>
        {kicker && (
          <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 52 * s, lineHeight: 1.3, color: accent, marginTop: 18 * s, opacity: ease(t, a + 0.35, a + 0.7) }}>
            {kicker}
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 18 * s, marginTop: 40 * s, opacity: ease(t, a + 0.5, a + 0.85) }}>
          <ClockFace min={min} size={86 * s} ring={accent} />
          <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 38 * s, color: TACT.ink, lineHeight: 1.25 }}>{stamp}</div>
        </div>
      </div>
    </div>
  );
}

export type RecapRow = { icon: IconKind; side: "th" | "jp" | "gray"; text: string };
/** Closing card from a: title, rows popping one by one, the comment question. */
export function RecapCard({ t, a, title, rows, ask, W, H, portrait }: { t: number; a: number; title: string; rows: RecapRow[]; ask: string; W: number; H: number; portrait: boolean }) {
  const k = ease(t, a, a + 0.45, easeOut);
  if (k <= 0) return null;
  const s = portrait ? 1.3 : 1;
  const colour = { th: TACT.blue, jp: TACT.red, gray: "#5C6670" };
  return (
    <div style={{ position: "absolute", inset: 0, background: `rgba(4,8,13,${0.78 * k})` }}>
      <div style={{ position: "absolute", left: "50%", top: portrait ? H * 0.2 : H * 0.14, width: portrait ? W * 0.88 : W * 0.56, transform: `translateX(-50%) scale(${lerp(0.92, 1, k)})`, opacity: k, background: TACT.panel, border: `${3 * s}px solid ${TACT.amber}`, padding: `${26 * s}px ${34 * s}px ${30 * s}px` }}>
        <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 22 * s, color: TACT.amber, letterSpacing: 3 }}>บทสรุป</div>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 60 * s, color: TACT.ink, lineHeight: 1.2, marginTop: 4 * s }}>{title}</div>
        {rows.map((r, i) => {
          const rk = ease(t, a + 0.35 + i * 0.32, a + 0.65 + i * 0.32, backOut);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 18 * s, marginTop: 18 * s, opacity: clamp01(rk), transform: `translateX(${(1 - clamp01(rk)) * 40}px)` }}>
              <div style={{ background: colour[r.side], color: "#fff", padding: 6 * s, flex: "none" }}>
                <MilIcon kind={r.icon} size={40 * s} />
              </div>
              <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 38 * s, color: TACT.ink, lineHeight: 1.25 }}>{r.text}</div>
            </div>
          );
        })}
        <div style={{ marginTop: 28 * s, paddingTop: 18 * s, borderTop: `2px solid #2B3E52`, fontFamily: HEAD, fontWeight: 700, fontSize: 42 * s, color: TACT.amber, opacity: ease(t, a + 0.4 + rows.length * 0.32, a + 0.8 + rows.length * 0.32) }}>{ask}</div>
      </div>
    </div>
  );
}

/** Cold-open title over the map: small kicker line, big title lines, out at b. */
export function HookCard({ t, a, b, kicker, lines, W, H, portrait }: { t: number; a: number; b: number; kicker: string; lines: string[]; W: number; H: number; portrait: boolean }) {
  const k = Math.min(ease(t, a, a + 0.4, easeOut), 1 - ease(t, b - 0.35, b));
  if (k <= 0) return null;
  const s = portrait ? 1.35 : 1;
  return (
    <div style={{ position: "absolute", inset: 0, background: `rgba(4,8,13,${0.6 * k})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: k }}>
      <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 30 * s, color: "#1A1204", background: TACT.amber, padding: `${4 * s}px ${18 * s}px`, letterSpacing: 2 }}>{kicker}</div>
      {lines.map((l, i) => (
        <div key={i} style={{ fontFamily: HEAD, fontWeight: 900, fontSize: (i === 0 ? 104 : 84) * s, lineHeight: 1.18, color: TACT.ink, textAlign: "center", marginTop: (i === 0 ? 18 : 0) * s, maxWidth: W * 0.9, transform: `scale(${lerp(1.08, 1, ease(t, a + i * 0.12, a + 0.5 + i * 0.12, easeOut))})`, textShadow: "0 6px 30px rgba(0,0,0,0.7)" }}>
          {runs(l)}
        </div>
      ))}
    </div>
  );
}

/** Legend: colour keys plus the honesty note. */
export function Legend({ x, y, w, items, note, size = 1, k = 1 }: { x: number; y: number; w: number; items: { color: string; hatch?: boolean; th: string }[]; note: string; size?: number; k?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: k, background: "rgba(7,13,21,0.8)", border: "1px solid #22374C", padding: `${8 * size}px ${12 * size}px`, fontFamily: BODY, fontWeight: 600, fontSize: 17 * size, color: TACT.dim, lineHeight: 1.3 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: `${4 * size}px ${16 * size}px` }}>
        {items.map((i) => (
          <span key={i.th} style={{ display: "inline-flex", alignItems: "center", gap: 6 * size, color: TACT.ink }}>
            <span style={{ width: 18 * size, height: 12 * size, background: i.hatch ? `repeating-linear-gradient(45deg, ${i.color} 0 2px, transparent 2px 6px)` : i.color, border: `1px solid ${i.color}` }} />
            {i.th}
          </span>
        ))}
      </div>
      <div style={{ marginTop: 4 * size, fontSize: 15 * size }}>{note}</div>
    </div>
  );
}
