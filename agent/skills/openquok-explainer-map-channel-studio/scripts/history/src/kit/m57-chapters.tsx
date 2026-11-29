// m57 Inkwash chapter system, the centrepiece of the long-form format (40-70 min, 20-30 "Stop N" place chapters):
//   PageWipe      chapter-to-chapter transition: a wet paper wash with a ragged edge sweeps over the old picture,
//                 holds the chapter card, then lifts off the next place (0.75 s each way)
//   ChapterCard   "Stop N": a brush circle (enso) draws itself round the number, the place name writes in, the
//                 theme and year, an optional re-hook line, and a bead rail of every chapter (done, now, next)
//   ChapterTab    the quiet running header while a chapter plays
//   ChapterIndex  the table of contents page: a mini map whose numbered dots stamp in chapter order along a dotted route, and
//                 the chapter list (number, place, year, theme, start time) that writes itself row by row; done
//                 rows are ticked, the next ones washed in seal red. Doubles as the re-hook between chapters and as
//                 the YouTube chapter list (tools/m57-long.ts prints the same rows as "mm:ss title" lines)
// Every element animates only inside its own window and then holds perfectly still.
import type React from "react";
import { backOut, clamp01, ease, easeOut, lerp, rand, typed, type P2 } from "./core";
import { BrushLine, ensoD, FONT, halo, INK, Paper } from "./m57-ink";

export type ChapterRow = { no: number; place: string; year: string; theme: string; start: string; dot?: P2; nudge?: P2 };

// ---------------------------------------------------------------- transition
/** Ragged vertical edge at x (px), as polygon points top to bottom. */
function edge(x: number, H: number, seed: number, amp: number): string[] {
  const n = 40;
  return Array.from({ length: n + 1 }, (_, i) => {
    const y = (H * i) / n;
    const dx = amp * (Math.sin(i * 0.9 + seed) * 0.5 + Math.sin(i * 2.3 + seed * 3.1) * 0.3 + (rand(seed * 7 + i) - 0.5) * 0.5);
    return `${(x + dx).toFixed(1)}px ${y.toFixed(1)}px`;
  });
}

/**
 * Wet-paper wipe: children (the chapter card) are revealed left to right over [a, a + 0.75] and uncovered left to
 * right over [b - 0.75, b]. The edge is ragged and slightly slanted, with a faint wet shadow along it.
 */
export function PageWipe({ t, a, b, W, H, seed = 3, children }: { t: number; a: number; b: number; W: number; H: number; seed?: number; children: React.ReactNode }) {
  const kin = ease(t, a, a + 0.75, easeOut), kout = ease(t, b - 0.75, b);
  if (kin <= 0 || kout >= 1) return null;
  const amp = 26, over = 80;
  const xin = lerp(-over, W + over, kin), xout = lerp(-over, W + over, kout);
  const right = edge(xin, H, seed, amp);
  const left = edge(xout, H, seed + 5, amp).reverse();
  const poly = `polygon(${[...right, ...left].join(",")})`;
  const moving = (kin > 0 && kin < 1) || (kout > 0 && kout < 1);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, clipPath: poly }}>{children}</div>
      {moving && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {[kin < 1 ? right : null, kout > 0 ? left : null].map((pts, i) =>
            pts ? <polyline key={i} points={pts.map((p) => p.replace(/px/g, "")).join(" ")} fill="none" stroke={INK.wash} strokeOpacity={0.18} strokeWidth={14} filter="url(#m57-soak)" /> : null,
          )}
        </svg>
      )}
    </>
  );
}

// ---------------------------------------------------------------- chapter card
/** Bead rail: one bead per chapter; done = ink, now = seal ring, next = hollow. */
function Beads({ total, current, w, k, size = 1 }: { total: number; current: number; w: number; k: number; size?: number }) {
  const step = w / (total - 1);
  return (
    <svg width={w + 40} height={44 * size} style={{ overflow: "visible", display: "block" }}>
      <line x1={20} y1={22 * size} x2={20 + w * k} y2={22 * size} stroke={INK.inkMute} strokeWidth={1.4} />
      {Array.from({ length: total }, (_, i) => {
        const bk = clamp01((k * (total + 4) - i) / 3);
        if (bk <= 0) return null;
        const cx = 20 + i * step, cy = 22 * size;
        const r = (i === current ? 9 : 5.5) * size * bk;
        return i === current ? (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r + 6 * size} fill="none" stroke={INK.seal} strokeWidth={2.2} />
            <circle cx={cx} cy={cy} r={r} fill={INK.seal} />
          </g>
        ) : (
          <circle key={i} cx={cx} cy={cy} r={r} fill={i < current ? INK.ink : INK.paperHi} stroke={INK.ink} strokeWidth={1.5} />
        );
      })}
    </svg>
  );
}

/**
 * Chapter card for "Stop N", drawn from a (the wipe has covered the frame by a + 0.75). `kicker` turns it into the
 * re-hook card ("but the oldest line was never surveyed" style line in seal red above the place).
 */
export function ChapterCard({ t, a, W, H, portrait, no, total, place, theme, year, kicker }: { t: number; a: number; W: number; H: number; portrait: boolean; no: number; total: number; place: string; theme: string; year: string; kicker?: string }) {
  const k = (d: number, len = 0.45) => ease(t, a + d, a + d + len);
  const enso = ease(t, a + 0.3, a + 1.25, (x) => 1 - (1 - x) ** 2);
  const R = portrait ? 190 : 170;
  const ex = portrait ? W / 2 : W * 0.3, ey = portrait ? H * 0.3 : H * 0.47;
  const textX = portrait ? 80 : W * 0.5;
  const textW = portrait ? W - 160 : W * 0.44;
  const textTop = portrait ? H * 0.47 : H * 0.25;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Paper W={W} H={H} tone={0.6} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${ex} ${ey})`} filter="url(#m57-rough)">
          <path d={ensoD(R, enso, R * 0.2, no)} fill={INK.ink} fillOpacity={0.92} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: ex, top: ey, transform: "translate(-50%, -50%)", textAlign: "center", lineHeight: 1 }}>
        <div style={{ opacity: k(0.55), fontFamily: FONT.hand, fontSize: portrait ? 46 : 40, color: INK.inkSoft, marginBottom: portrait ? 6 : 4 }}>Stop</div>
        <div style={{ opacity: k(0.7), transform: `scale(${lerp(0.86, 1, k(0.7))})`, fontFamily: FONT.num, fontWeight: 700, fontSize: portrait ? 170 : 150, color: INK.ink }}>{no}</div>
      </div>
      <div style={{ position: "absolute", left: textX, top: textTop, width: textW, textAlign: portrait ? "center" : "left" }}>
        {kicker && <div style={{ opacity: k(0.5), fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 44 : 38, lineHeight: 1.35, color: INK.seal, marginBottom: 18 }}>{kicker}</div>}
        <div style={{ fontFamily: FONT.title, fontWeight: 700, fontSize: portrait ? 150 : 136, lineHeight: 1.25, color: INK.ink, whiteSpace: "nowrap" }}>{typed(place, ease(t, a + 0.6, a + 1.3, (x) => x))}</div>
        <div style={{ opacity: k(1.1), transform: `translateY(${((1 - k(1.1)) * 12).toFixed(1)}px)`, fontFamily: FONT.body, fontSize: portrait ? 44 : 40, lineHeight: 1.35, color: INK.inkSoft, marginTop: 6 }}>{theme}</div>
        <div style={{ position: "relative", display: "inline-block", opacity: k(1.25), fontFamily: FONT.num, fontWeight: 700, fontSize: portrait ? 48 : 44, color: INK.ink, marginTop: 14 }}>
          {year}
          <BrushLine h={9} k={ease(t, a + 1.4, a + 1.8)} />
        </div>
        <div style={{ marginTop: portrait ? 64 : 56, display: "flex", flexDirection: "column", alignItems: portrait ? "center" : "flex-start", gap: 8 }}>
          <Beads total={total} current={no - 1} w={portrait ? W - 260 : textW - 60} k={ease(t, a + 1.3, a + 2.1, (x) => x)} />
          <div style={{ opacity: k(1.7), fontFamily: FONT.body, fontSize: portrait ? 30 : 26, color: INK.inkSoft }}>
            Stop {no} of {total}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Running header while a chapter plays: "Stop N / total" in seal red over the place, an ink rule under it. */
export function ChapterTab({ x, y, k, no, total, place, year, size = 1 }: { x: number; y: number; k: number; no: number; total: number; place: string; year: string; size?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: k, transform: `translateX(${((1 - k) * -14).toFixed(1)}px)` }}>
      <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 24 * size, letterSpacing: 1, color: INK.seal, marginBottom: 2 * size }}>
        Stop {no} / {total}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14 * size, borderBottom: `${2 * size}px solid ${INK.ink}`, paddingBottom: 4 * size }}>
        <span style={{ fontFamily: FONT.title, fontWeight: 700, fontSize: 46 * size, lineHeight: 1.55, color: INK.ink }}>{place}</span>
        <span style={{ fontFamily: FONT.num, fontSize: 26 * size, color: INK.inkSoft }}>{year}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- index page
/**
 * table of contents page drawn from a. Timeline (s after a): header 0-0.6, map outline 0.2-1.1, dots + dotted route 0.6-2.2, rows
 * 0.5 + 0.075 per row (0.3 each), ticks 2.4, "Up next" wash 2.6-3.0; after a + 3.0 the page is still.
 * `outline` and `dot` are in plane units; `bounds` = plane bounds of the outline.
 */
export function ChapterIndex({ t, a, rows, done, next, W, H, portrait, outline, bounds, title, sub }: { t: number; a: number; rows: ChapterRow[]; done: number; next: number[]; W: number; H: number; portrait: boolean; outline: string; bounds: [P2, P2]; title: string; sub: string }) {
  if (t < a) return null;
  const k = (d: number, len = 0.45) => ease(t, a + d, a + d + len);
  // map box
  const box = portrait ? { x: 290, y: 290, w: 500, h: 570 } : { x: 120, y: 190, w: 560, h: 760 };
  const [[bx0, by0], [bx1, by1]] = bounds;
  const s = Math.min(box.w / (bx1 - bx0), box.h / (by1 - by0));
  const ox = box.x + (box.w - (bx1 - bx0) * s) / 2 - bx0 * s, oy = box.y + (box.h - (by1 - by0) * s) / 2 - by0 * s;
  const scr = (p: P2): P2 => [ox + p[0] * s, oy + p[1] * s];
  const dots = rows.filter((r) => r.dot).map((r) => ({ r, p: scr(r.dot!) }));
  const route = dots.map((d) => `${d.p[0].toFixed(1)} ${d.p[1].toFixed(1)}`).join(" L");
  const cols = 2, per = Math.ceil(rows.length / cols);
  const list = portrait ? { x: 60, y: 912, colW: (W - 120) / 2, rowH: 46, size: 26 } : { x: 760, y: 226, colW: (W - 760 - 70) / 2, rowH: 58, size: 26 };
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Paper W={W} H={H} tone={0.6} />
      {/* header */}
      <div style={{ position: "absolute", left: portrait ? 0 : 120, width: portrait ? W : undefined, top: portrait ? 70 : 52, textAlign: portrait ? "center" : "left" }}>
        <div style={{ fontFamily: FONT.title, fontWeight: 700, fontSize: portrait ? 96 : 84, lineHeight: 1.25, color: INK.ink }}>{typed(title, ease(t, a, a + 0.6, (x) => x))}</div>
        <div style={{ opacity: k(0.35), fontFamily: FONT.body, fontSize: portrait ? 32 : 28, color: INK.inkSoft }}>{sub}</div>
      </div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g filter="url(#m57-rough)">
          {!portrait && <line x1={720} y1={200} x2={720} y2={200 + 730 * k(0.1, 0.8)} stroke={INK.ink} strokeWidth={1.6} />}
          {portrait && <line x1={60} y1={892} x2={60 + (W - 120) * k(0.1, 0.8)} y2={892} stroke={INK.ink} strokeWidth={1.6} />}
          <g transform={`translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(${s.toFixed(4)})`}>
            <path d={outline} fill={INK.land} fillOpacity={k(0.6, 0.6)} stroke="none" />
            <path d={outline} fill="none" stroke={INK.ink} strokeWidth={2 / s} pathLength={1} strokeDasharray={`${ease(t, a + 0.2, a + 1.1, (x) => x).toFixed(4)} 1`} strokeLinejoin="round" />
          </g>
        </g>
        {/* the dotted route draws by masking a solid copy (dash pattern + draw-on do not mix on one path) */}
        <defs>
          <mask id="m57-route" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
            <path d={"M" + route} fill="none" stroke="#fff" strokeWidth={8} pathLength={1} strokeDasharray={`${ease(t, a + 0.6, a + 2.2, (x) => x).toFixed(4)} 1`} />
          </mask>
        </defs>
        <path d={"M" + route} fill="none" stroke={INK.seal} strokeOpacity={0.45} strokeWidth={2} strokeDasharray="1 7" strokeLinecap="round" mask="url(#m57-route)" />
        {dots.map(({ r, p }, i) => {
          const dk = ease(t, a + 0.6 + i * 0.1, a + 0.9 + i * 0.1, backOut);
          if (dk <= 0) return null;
          const isDone = r.no <= done, isNext = next.includes(r.no);
          return (
            <g key={r.no} transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${dk.toFixed(3)})`}>
              <circle r={isDone ? 9 : 7} fill={isDone ? INK.ink : isNext ? INK.seal : INK.paperHi} stroke={isNext ? INK.seal : INK.ink} strokeWidth={2} />
            </g>
          );
        })}
      </svg>
      {dots.map(({ r, p }, i) => {
        const dk = ease(t, a + 0.7 + i * 0.1, a + 1.0 + i * 0.1);
        if (dk <= 0) return null;
        const [nx, ny] = r.nudge ?? [16, -14];
        return (
          <div key={r.no} style={{ position: "absolute", left: p[0] + nx, top: p[1] + ny, transform: "translate(-50%, -50%)", opacity: dk, fontFamily: FONT.num, fontWeight: 700, fontSize: portrait ? 22 : 21, color: r.no <= done || next.includes(r.no) ? INK.seal : INK.ink, ...halo(portrait ? 22 : 21) }}>
            {r.no}
          </div>
        );
      })}
      {/* rows */}
      {rows.map((r, i) => {
        const col = Math.floor(i / per), row = i % per;
        const x = list.x + col * list.colW, y = list.y + row * list.rowH;
        const st = a + 0.5 + i * 0.075;
        const p = ease(t, st, st + 0.3, (v) => v);
        if (p <= 0) return null;
        const isDone = r.no <= done, isNext = next.includes(r.no);
        const wash = isNext ? ease(t, a + 2.6 + next.indexOf(r.no) * 0.12, a + 2.95 + next.indexOf(r.no) * 0.12) : 0;
        const tick = isDone ? ease(t, a + 2.4, a + 2.7) : 0;
        const fs = list.size;
        return (
          <div key={r.no} style={{ position: "absolute", left: x, top: y, width: list.colW - 24, height: list.rowH, display: "flex", alignItems: portrait ? "center" : "flex-start", gap: 12 }}>
            {wash > 0 && <div style={{ position: "absolute", left: -8, top: portrait ? 4 : 0, width: `${(wash * 100).toFixed(1)}%`, height: list.rowH - (portrait ? 8 : 6), background: INK.seal, opacity: 0.13, borderRadius: 6 }} />}
            <div style={{ flex: "none", width: fs * 1.45, height: fs * 1.45, borderRadius: r.dot ? "50%" : 4, border: `2px solid ${INK.ink}`, background: isDone ? INK.ink : INK.paperHi, color: isDone ? INK.paperHi : INK.ink, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT.num, fontWeight: 700, fontSize: fs * 0.72, opacity: Math.min(1, p * 3), marginTop: portrait ? 0 : 2 }}>{r.no}</div>
            <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, whiteSpace: "nowrap" }}>
                <span style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: fs, color: INK.ink }}>{typed(r.place, p)}</span>
                <span style={{ fontFamily: FONT.num, fontSize: fs * 0.86, color: INK.inkSoft, opacity: clamp01(p * 2 - 1) }}>{r.year}</span>
                {isNext && next[0] === r.no && wash > 0 && <span style={{ fontFamily: FONT.hand, fontSize: fs * 0.8, color: INK.seal, opacity: wash }}>Up next</span>}
                <span style={{ flex: 1, borderBottom: `2px dotted ${INK.inkMute}`, transform: "translateY(-6px)", opacity: clamp01(p * 2 - 1) }} />
                <span style={{ fontFamily: FONT.num, fontSize: fs * 0.86, color: INK.inkSoft, fontVariantNumeric: "tabular-nums", opacity: clamp01(p * 2 - 1) }}>{r.start}</span>
                {tick > 0 && (
                  <svg width={28} height={24} style={{ position: "absolute", left: -fs * 1.45 - 46, top: portrait ? 2 : 4 }}>
                    <path d="M3 13 L11 20 L25 3" fill="none" stroke={INK.seal} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${tick} 1`} />
                  </svg>
                )}
              </div>
              {!portrait && <div style={{ fontFamily: FONT.body, fontSize: fs * 0.68, lineHeight: 1.2, color: INK.inkMute, whiteSpace: "nowrap", opacity: clamp01(p * 2 - 1), marginTop: -4 }}>{r.theme}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
