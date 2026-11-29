// m54 chrome: the theatre grammar around the cast. Karaoke captions (each key word lights up on its spoken cue),
// a tear-off calendar chip that flips to every dated beat (B.E. big, C.E. small), the hook title, the long-form
// chapter card as a PLAYBILL between closing velvet curtains (re-hook line, act number, title, era, act stepper and
// the cast of the act), and the recap as a CURTAIN CALL (lesson rows + the cast bowing).
import type React from "react";
import { backOut, clamp01, ease, easeOut, lerp, typed } from "./core";
import { ActorFigure, bowPose, C, FONT, type Actor } from "./m54-actors";

// ---------------------------------------------------------------- captions
export type Cap = { a: number; b: number; text: string; hl?: [word: string, at: number][] };

/** Ink pill caption; each highlighted word turns yellow with a marker swipe at its cue. Breaks only at spaces. */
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
            const k = ease(t, at, at + 0.22);
            bits.push(
              <span key={w} style={{ position: "relative", display: "inline-block", color: k > 0.5 ? C.ink : C.paper, zIndex: 0 }}>
                <span style={{ position: "absolute", left: "-0.08em", right: "-0.08em", top: "0.18em", bottom: "0.08em", background: C.hi, borderRadius: "0.18em", transformOrigin: "0 50%", transform: `scaleX(${k}) skewX(-6deg)`, zIndex: -1 }} />
                {w}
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
            <div style={{ transform: `translateY(${(1 - ease(t, c.a, c.a + 0.3, easeOut)) * 14}px)`, background: "rgba(43,33,28,0.93)", borderRadius: size * 0.7, border: `3px solid ${C.paper}`, padding: `${size * 0.16}px ${size * 0.55}px ${size * 0.26}px ${size * 0.8}px`, fontFamily: FONT.body, fontWeight: 600, fontSize: size, lineHeight: 1.42, color: C.paper, textAlign: "center", boxShadow: "0 8px 22px rgba(20,30,36,0.35)" }}>
              {parts}
            </div>
          </div>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- calendar chip
export type DateChip = { t: number; day?: string; month: string; be: string; ce: string; note?: string };

/** Tear-off calendar page: red band (month + B.E.), big day, C.E. under it. Flips (rotateX) to each new date. */
export function Calendar({ chips, t, x, y, s = 1, op = 1 }: { chips: DateChip[]; t: number; x: number; y: number; s?: number; op?: number }) {
  const i = chips.reduce((b, c, j) => (t >= c.t ? j : b), -1);
  if (i < 0 || op <= 0) return null;
  const cur = chips[i];
  const flip = ease(t, cur.t, cur.t + 0.4, easeOut);
  const prev = i > 0 && flip < 1 ? chips[i - 1] : null;
  const page = (c: DateChip, style: React.CSSProperties) => (
    <div style={{ position: "absolute", inset: 0, borderRadius: 14 * s, overflow: "hidden", background: C.paper, border: `3px solid ${C.ink}`, boxShadow: "0 6px 0 rgba(43,33,28,0.25)", backfaceVisibility: "hidden", ...style }}>
      <div style={{ background: C.siam, color: C.paper, fontFamily: FONT.body, fontWeight: 700, fontSize: 26 * s, textAlign: "center", lineHeight: 1.5, paddingTop: 4 * s }}>
        {c.month} {c.be}
      </div>
      <div style={{ textAlign: "center", fontFamily: c.day ? FONT.num : FONT.body, fontWeight: 700, fontSize: (c.day ? 64 : 30) * s, lineHeight: c.day ? 1.2 : 2.3, whiteSpace: "nowrap", color: C.ink }}>{c.day ?? c.note}</div>
      <div style={{ textAlign: "center", fontFamily: FONT.body, fontWeight: 600, fontSize: 20 * s, color: C.inkSoft, marginTop: -4 * s }}>C.E. {c.ce}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 200 * s, height: 176 * s, opacity: op * ease(t, chips[0].t, chips[0].t + 0.3), perspective: 700 * s }}>
      {/* binder rings */}
      {[0.28, 0.72].map((f) => (
        <div key={f} style={{ position: "absolute", left: `${f * 100}%`, top: -12 * s, width: 12 * s, height: 26 * s, marginLeft: -6 * s, borderRadius: 6 * s, background: C.gold, border: `2.5px solid ${C.ink}`, zIndex: 3 }} />
      ))}
      {page(cur, { transformOrigin: "50% 0%", transform: prev ? `rotateX(${(1 - flip) * 70}deg)` : undefined })}
      {prev && page(prev, { transformOrigin: "50% 0%", transform: `rotateX(${-flip * 110}deg)`, opacity: 1 - flip * 0.6 })}
    </div>
  );
}

// ---------------------------------------------------------------- hook
/** Hook: a hand-lettered title stamps in over the map with a ribbon sub-line. */
export function HookTitle({ t, a, out, title, sub, W, top, size }: { t: number; a: number; out: number; title: string; sub: string; W: number; top: number; size: number }) {
  const op = 1 - ease(t, out - 0.35, out);
  if (t < a || op <= 0) return null;
  const k = ease(t, a, a + 0.45, backOut);
  const r = ease(t, a + 0.5, a + 0.9, easeOut);
  return (
    <div style={{ position: "absolute", left: 0, width: W, top, textAlign: "center", opacity: op }}>
      <div style={{ display: "inline-block", transform: `scale(${lerp(1.6, 1, k)}) rotate(-2deg)`, opacity: clamp01(k * 2), fontFamily: FONT.title, fontWeight: 700, fontSize: size, lineHeight: 1.35, color: C.siam, WebkitTextStroke: `${size * 0.14}px ${C.paper}`, paintOrder: "stroke fill", filter: "drop-shadow(0 6px 0 rgba(43,33,28,0.35))" }}>{title}</div>
      <div style={{ marginTop: size * 0.08 }}>
        <span style={{ display: "inline-block", clipPath: `inset(0 ${(1 - r) * 100}% 0 0)`, background: C.ink, color: C.paper, fontFamily: FONT.body, fontWeight: 600, fontSize: size * 0.4, padding: `${size * 0.04}px ${size * 0.34}px ${size * 0.08}px`, borderRadius: size * 0.12 }}>{typed(sub, r)}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- curtains
/** Red velvet curtains: `close` 0 open > 1 shut, with folds and a gold-fringed valance. */
export function Curtains({ W, H, close, t }: { W: number; H: number; close: number; t: number }) {
  if (close <= 0) return null;
  const half = (W / 2) * close + 30;
  const folds = (side: 1 | -1) =>
    Array.from({ length: 9 }, (_, i) => {
      const f = i / 8;
      const x = side < 0 ? f * half : W - f * half;
      const sway = Math.sin(t * 1.6 + i) * 3 * (1 - close * 0.6);
      return <path key={i} d={`M${x} 0 Q${x + sway + side * 10} ${H * 0.5} ${x + sway} ${H}`} stroke="#5A0E14" strokeWidth={W * 0.012} strokeOpacity={0.55} fill="none" />;
    });
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="m54-velvet" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6E1119" />
          <stop offset="0.5" stopColor={C.velvet} />
          <stop offset="1" stopColor="#6E1119" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={half} height={H} fill="url(#m54-velvet)" />
      <rect x={W - half} y={0} width={half} height={H} fill="url(#m54-velvet)" />
      {folds(-1)}
      {folds(1)}
      <rect x={0} y={0} width={W} height={H * 0.075} fill="#7A141C" />
      {Array.from({ length: Math.ceil(W / 40) }, (_, i) => (
        <path key={i} d={`M${i * 40} ${H * 0.075} q20 ${H * 0.03} 40 0`} fill="#7A141C" stroke={C.gold} strokeWidth={3} />
      ))}
      <rect x={0} y={H * 0.075 - 4} width={W} height={6} fill={C.gold} />
    </svg>
  );
}

// ---------------------------------------------------------------- playbill (long-form chapter card + Short re-hook)
/**
 * Chapter card: curtains close, the re-hook line rides above a playbill (act number, title, era, act stepper,
 * the cast list of this act with their figures), then the curtains open on the next scene.
 */
export function Playbill({ t, a, b, W, H, portrait, rehook, no, title, era, acts, current, cast }: { t: number; a: number; b: number; W: number; H: number; portrait: boolean; rehook: string; no: string; title: string; era: string; acts: string[]; current: number; cast: Actor[] }) {
  const close = Math.min(ease(t, a, a + 0.55, easeOut), 1 - ease(t, b - 0.55, b));
  if (close <= 0) return null;
  const k = (d: number) => clamp01(ease(t, a + d, a + d + 0.4, backOut)) * (1 - ease(t, b - 0.7, b - 0.35));
  const pw = portrait ? W - 120 : 900;
  const s = portrait ? 1.08 : 1;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Curtains W={W} H={H} close={close} t={t} />
      <div style={{ position: "absolute", left: 0, width: W, top: H * (portrait ? 0.105 : 0.115), textAlign: "center", opacity: k(0.2), transform: `translateY(${(1 - k(0.2)) * -20}px)`, fontFamily: FONT.title, fontWeight: 700, fontSize: (portrait ? 58 : 50) * s, color: C.hi, textShadow: "0 4px 0 rgba(0,0,0,0.35)" }}>{rehook}</div>
      <div style={{ position: "absolute", left: (W - pw) / 2, width: pw, top: H * (portrait ? 0.2 : 0.22), opacity: k(0.3), transform: `translateY(${(1 - k(0.3)) * 60}px) rotate(${(1 - k(0.3)) * 3 - 0.8}deg)`, background: "#FBF1D6", border: `4px solid ${C.ink}`, outline: `2px solid ${C.gold}`, outlineOffset: -14, padding: portrait ? "40px 44px 34px" : "28px 46px 24px", textAlign: "center", boxShadow: "14px 18px 0 rgba(30,10,10,0.35)" }}>
        <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: (portrait ? 40 : 32) * s, color: C.siam, letterSpacing: 2 }}>{no}</div>
        <div style={{ fontFamily: FONT.title, fontWeight: 700, fontSize: (portrait ? 112 : 92) * s, lineHeight: 1.3, color: C.ink }}>{title}</div>
        <div style={{ display: "inline-block", fontFamily: FONT.body, fontWeight: 600, fontSize: (portrait ? 36 : 30) * s, color: C.ink, borderTop: `3px solid ${C.siam}`, borderBottom: `3px solid ${C.siam}`, padding: "2px 18px 4px" }}>{era}</div>
        {/* act stepper */}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: portrait ? 34 : 22, opacity: k(0.6) }}>
          {acts.map((c, i) => {
            const state = i < current ? "done" : i === current ? "now" : "next";
            return (
              <div key={c} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
                {i > 0 && <div style={{ position: "absolute", top: 14, right: "50%", width: "100%", height: 4, background: i <= current ? C.ink : "rgba(43,33,28,0.22)" }} />}
                <div style={{ position: "relative", width: 30, height: 30, borderRadius: 15, border: `3.5px solid ${C.ink}`, background: state === "done" ? C.ink : state === "now" ? C.siam : C.paper, boxShadow: state === "now" ? `0 0 0 6px rgba(200,64,47,${0.25 + 0.15 * Math.sin(t * 6)})` : undefined }} />
                <div style={{ marginTop: 8, fontFamily: FONT.body, fontWeight: state === "now" ? 700 : 500, fontSize: portrait ? 25 : 21, color: state === "next" ? C.inkSoft : C.ink, whiteSpace: "nowrap" }}>{c}</div>
              </div>
            );
          })}
        </div>
        {/* cast of this act */}
        <div style={{ marginTop: portrait ? 26 : 14, borderTop: `2px dashed ${C.inkSoft}`, paddingTop: 10, opacity: k(0.8) }}>
          <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 26 : 22, color: C.inkSoft }}>Cast in this act</div>
          <svg width={pw - 100} height={portrait ? 230 : 150} style={{ display: "block", margin: "0 auto" }}>
            {cast.map((c, i) => {
              const x = ((i + 0.5) / cast.length) * (pw - 100);
              const sc = portrait ? 0.22 : 0.15;
              return (
                <g key={c.id}>
                  <ActorFigure a={c} x={x} y={(portrait ? 230 : 150) - 34} s={sc} dir={i < cast.length / 2 ? 1 : -1} pose={bowPose(0)} t={t} pop={k(0.85 + i * 0.1)} />
                  <text x={x} y={(portrait ? 230 : 150) - 6} textAnchor="middle" fontFamily={FONT.body} fontWeight={700} fontSize={portrait ? 24 : 19} fill={c.side === "siam" ? C.siam : c.side === "france" ? C.france : C.inkSoft}>
                    {c.nameEn}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- curtain call (recap)
export type RecapRow = { icon: "ship" | "mirror" | "fort" | "scroll"; text: string; at: number };

const ICON: Record<RecapRow["icon"], React.ReactNode> = {
  ship: (
    <g>
      <path d="M8 34 L56 34 L48 46 L16 46 Z" fill="#7A4A2A" stroke={C.ink} strokeWidth={2.5} />
      <line x1={32} y1={34} x2={32} y2={6} stroke={C.ink} strokeWidth={3} />
      <path d="M18 12 Q32 18 46 12 L44 30 Q32 34 20 30 Z" fill="#FBF6E9" stroke={C.ink} strokeWidth={2.5} />
    </g>
  ),
  mirror: (
    <g>
      <path d="M14 48 L14 20 Q32 0 50 20 L50 48 Z" fill="#CFE3EA" stroke={C.gold} strokeWidth={4} />
      <path d="M22 40 L36 18 M30 44 L44 24" stroke="#FFFFFF" strokeWidth={3} />
    </g>
  ),
  fort: (
    <g>
      <path d="M32 6 L40 20 L58 22 L44 32 L50 48 L32 40 L14 48 L20 32 L6 22 L24 20 Z" fill="#CDB98E" stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  ),
  scroll: (
    <g>
      <rect x={12} y={10} width={40} height={34} rx={3} fill="#FBF1D6" stroke={C.ink} strokeWidth={2.5} />
      <circle cx={40} cy={36} r={8} fill={C.siam} />
    </g>
  ),
};

/** Recap: curtains half closed, a programme card with one ticked lesson row each, then the cast bows. */
export function CurtainCall({ t, a, W, H, portrait, title, rows, foot, cast }: { t: number; a: number; W: number; H: number; portrait: boolean; title: string; rows: RecapRow[]; foot: string; cast: Actor[] }) {
  const k = ease(t, a, a + 0.5, easeOut);
  if (k <= 0) return null;
  const w = portrait ? W - 110 : 1000;
  const stageY = portrait ? H * 0.8 : H * 0.86;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(30,12,14,0.45)", opacity: k }} />
      <Curtains W={W} H={H} close={0.32 * k} t={t} />
      <div style={{ position: "absolute", left: (W - w) / 2, top: portrait ? H * 0.17 : H * 0.11, width: w, opacity: k, transform: `translateY(${(1 - k) * 40}px)`, background: "#FBF1D6", border: `4px solid ${C.ink}`, borderRadius: 18, padding: portrait ? "30px 40px 26px" : "22px 44px 20px", boxShadow: "12px 16px 0 rgba(30,10,10,0.35)" }}>
        <div style={{ fontFamily: FONT.title, fontWeight: 700, fontSize: portrait ? 72 : 58, color: C.siam, lineHeight: 1.35 }}>{title}</div>
        {rows.map((r) => {
          const rk = clamp01(ease(t, r.at, r.at + 0.35, backOut));
          return (
            <div key={r.text} style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 12, opacity: rk, transform: `translateX(${(1 - rk) * -24}px)` }}>
              <svg width={64} height={52} viewBox="0 0 64 52" style={{ flex: "none" }}>
                {ICON[r.icon]}
              </svg>
              <div style={{ flex: 1, fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 38 : 34, lineHeight: 1.32, color: C.ink }}>{r.text}</div>
              <svg width={44} height={44} style={{ flex: "none" }}>
                <path d="M8 24 L19 34 L38 10" fill="none" stroke={C.siam} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${ease(t, r.at + 0.2, r.at + 0.5)} 1`} />
              </svg>
            </div>
          );
        })}
        <div style={{ marginTop: 18, paddingTop: 12, borderTop: `2px dashed ${C.inkSoft}`, fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 31 : 27, color: C.france, opacity: ease(t, a + 1.5, a + 1.9) }}>{foot}</div>
      </div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {cast.map((c, i) => {
          const n = cast.length;
          const x = W / 2 + (i - (n - 1) / 2) * (portrait ? 190 : 170);
          const bow = Math.max(0, Math.sin((t - a - 0.8 - i * 0.12) * 2.4)) * ease(t, a + 0.8, a + 1.1);
          return <ActorFigure key={c.id} a={c} x={x} y={stageY} s={portrait ? 0.27 : 0.2} dir={x < W / 2 ? 1 : -1} pose={bowPose(bow, false)} face="joy" t={t} pop={clamp01(ease(t, a + 0.3 + i * 0.08, a + 0.7 + i * 0.08, backOut))} />;
        })}
      </svg>
    </div>
  );
}
