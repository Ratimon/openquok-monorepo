// Kit for style m51 "แนวรบรายวัน" (Frontline Every Day): a dark tactical campaign map where time is the narrator.
//   storyClock   scene seconds -> story minutes through eased anchors, so the ticker races between key moments and
//                slows into each one (every anchor is a full stop; repeat a value to hold)
//   DateTicker   วัน เดือน ปี พ.ศ. + ค.ศ. + day name + HH.MM น. with a rolling minute digit and a time-speed gauge
//                ("ช่วงสำคัญ" lights when the scene marks the moment hot); พ.ศ. handles the pre-2484 1 April new year
//   MilIcon      Thai army-map glyphs: ทหารราบ ทัพช้าง (with howdah) ทัพเรือ ทัพม้า ปืนใหญ่ ค่าย ป้อม กองบิน ตำรวจ
//                ยุวชน; UnitCounter = a counter chip (icon box + name + unit + strength number) per side
//   CampaignArrow tapered arrow that draws itself on the campaign verb (ยกทัพ ตีโอบ ถอย); dashed = planned route
//   blobRing / morphRing  schematic front polygons (beachheads, pockets) that grow and morph between keyframes
//   ClockPin     the simultaneous-clocks device: many places, the same instant, a status chip each
//   HatchDefs    screen-constant hatch fills for "uncertain / occupied" areas inside a zooming plane
// Everything is a pure function of the clock, so voiced cuts can warp time with TimeWarp like every other style.
import type React from "react";
import { Easing } from "remotion";
import { arrowGeom, clamp01, cumLen, ease, lerp, lineD, partial, rand, smooth, type LL, type P2 } from "./core";
import { F } from "./fonts";

export const TACT = {
  sea: "#03070C",
  sea2: "#07101B",
  grid: "#123049",
  gridMajor: "#1B4566",
  land: "#1A2532",
  landEdge: "#3A5068",
  coast: "#6A9CC4",
  blue: "#3F8CFF",
  blueEdge: "#7DB4FF",
  blueText: "#A9CCFF",
  red: "#FF3B30",
  redEdge: "#FF6B5E",
  redText: "#FF9A8F",
  neutral: "#2A2E27",
  neutralText: "#8C9480",
  amber: "#FFC24A",
  ink: "#EAF0F6",
  dim: "#7F93A8",
  panel: "rgba(7,13,21,0.92)",
  stop: "#B9C6D3",
};
export const SIDE = {
  th: { fill: TACT.blue, edge: TACT.blueEdge, text: TACT.blueText },
  jp: { fill: TACT.red, edge: TACT.redEdge, text: TACT.redText },
  gray: { fill: "#5C6670", edge: "#9AA6B2", text: "#C3CCD5" },
} as const;
export type Side = keyof typeof SIDE;

export const UI = F("Chakra Petch");
export const HEAD = F("Kanit");
export const BODY = F("Bai Jamjuree");

// ---------------------------------------------------------------- the story clock
const inOut = Easing.inOut(Easing.cubic);
/**
 * Story minutes at scene second t through [second, minute] anchors. Each segment is eased in-out, so the clock
 * decelerates into every anchor (the key moments) and races in between; equal minutes on two anchors = a hold.
 * `rate` = story minutes per scene second right now (drives the speed gauge).
 */
export function storyClock(anchors: [number, number][], t: number): { min: number; rate: number } {
  const at = (x: number) => {
    if (x <= anchors[0][0]) return anchors[0][1];
    for (let i = 1; i < anchors.length; i++) {
      const [x0, y0] = anchors[i - 1], [x1, y1] = anchors[i];
      if (x <= x1) return lerp(y0, y1, inOut(clamp01((x - x0) / (x1 - x0))));
    }
    return anchors[anchors.length - 1][1];
  };
  return { min: at(t), rate: (at(t + 0.05) - at(t - 0.05)) / 0.1 };
}

const MONTH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const DAY = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
/** พ.ศ. for a Gregorian date: +543, except January to March before 1941, when the Thai year still began on 1 April. */
export const beYear = (ce: number, month0: number) => (ce < 1941 && month0 < 3 ? ce + 542 : ce + 543);
/** Calendar parts of `min` minutes after `epoch` (Date.UTC of the story's local midnight; read back with UTC getters). */
export function storyDate(epoch: number, min: number) {
  const d = new Date(epoch + Math.floor(min) * 60000);
  const ce = d.getUTCFullYear(), m0 = d.getUTCMonth();
  return { day: d.getUTCDate(), month: MONTH[m0], dayName: DAY[d.getUTCDay()], be: beYear(ce, m0), ce, hh: d.getUTCHours(), mm: d.getUTCMinutes() };
}

/**
 * The big date ticker. `min` = story minutes after `epoch`; `rate` = minutes per second (speed gauge, log scale);
 * `hot` 0..1 lights the key-moment badge and turns the frame red. Type scales with `size` (default w / 560).
 */
export function DateTicker({ x, y, w, size, epoch, min, rate, hot, k = 1, label = "เวลาไทย" }: { x: number; y: number; w: number; size?: number; epoch: number; min: number; rate: number; hot: number; k?: number; label?: string }) {
  if (k <= 0) return null;
  const s = size ?? w / 560;
  const d = storyDate(epoch, min);
  const frac = min - Math.floor(min);
  // the ones digit holds, then rolls over in the last quarter of each minute; only while a minute lasts half a second
  // or more, otherwise the roll would flicker between frames
  const roll = rate < 2 ? ease(frac, 0.75, 1) : 0;
  const ones = d.mm % 10;
  const dayFlash = 1 - clamp01(((min % 1440) / Math.max(1, rate)) / 0.45);
  const level = clamp01(Math.log10(Math.max(1, rate)) / 3.2);
  const edge = hot > 0.5 ? TACT.red : TACT.amber;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: k, transform: `translateY(${(1 - k) * -20}px)`, fontFamily: UI, color: TACT.ink }}>
      <div style={{ background: TACT.panel, border: `${2 * s}px solid ${edge}`, borderTopWidth: 6 * s, padding: `${12 * s}px ${20 * s}px ${12 * s}px`, boxShadow: `0 0 ${30 * s * hot}px rgba(255,59,48,${0.45 * hot})` }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 * s, fontFamily: HEAD, fontWeight: 900, lineHeight: 1 }}>
            <span style={{ fontSize: 92 * s, color: dayFlash > 0 ? TACT.amber : TACT.ink, textShadow: dayFlash > 0 ? `0 0 ${18 * s * dayFlash}px ${TACT.amber}` : undefined }}>{d.day}</span>
            <span style={{ fontSize: 52 * s }}>{d.month}</span>
            <span style={{ fontSize: 52 * s, color: TACT.amber }}>{d.be}</span>
          </div>
          <div style={{ fontWeight: 700, fontSize: 70 * s, lineHeight: 1, fontVariantNumeric: "tabular-nums", display: "flex", alignItems: "flex-end" }}>
            <span style={{ height: "1em" }}>
              {String(d.hh).padStart(2, "0")}.{Math.floor(d.mm / 10)}
            </span>
            <span style={{ height: "1em", overflow: "hidden" }}>
              <span style={{ display: "block", transform: `translateY(${-roll}em)` }}>
                <span style={{ display: "block", height: "1em" }}>{ones}</span>
                <span style={{ display: "block", height: "1em" }}>{(ones + 1) % 10}</span>
              </span>
            </span>
            <span style={{ fontSize: 26 * s, lineHeight: 1.2, marginLeft: 6 * s, color: TACT.dim }}>น.</span>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 * s, fontSize: 24 * s, color: TACT.dim }}>
          <span>
            ค.ศ. <b style={{ color: TACT.ink }}>{d.ce}</b> · วัน{d.dayName}
          </span>
          <span>{label}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 * s, marginTop: 10 * s, fontSize: 20 * s, color: TACT.dim }}>
          <span style={{ letterSpacing: 1 }}>ความเร็วเวลา</span>
          <svg width={150 * s} height={18 * s} viewBox="0 0 150 18">
            {Array.from({ length: 6 }, (_, i) => (
              <path key={i} d={`M${i * 24} 1 L${i * 24 + 12} 9 L${i * 24} 17 L${i * 24 + 7} 17 L${i * 24 + 19} 9 L${i * 24 + 7} 1Z`} fill={i / 6 < level ? TACT.amber : "#25384B"} />
            ))}
          </svg>
          <span style={{ marginLeft: "auto", opacity: hot, color: TACT.red, fontWeight: 700, fontSize: 22 * s, letterSpacing: 1 }}>● ช่วงสำคัญ</span>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- military glyphs (24 x 24, drawn in currentColor)
export type IconKind = "infantry" | "elephant" | "navy" | "cavalry" | "artillery" | "camp" | "fort" | "air" | "police" | "youth";
export const ICON_TH: Record<IconKind, string> = {
  infantry: "ทหารราบ",
  elephant: "ทัพช้าง",
  navy: "ทัพเรือ",
  cavalry: "ทัพม้า",
  artillery: "ปืนใหญ่",
  camp: "ค่าย",
  fort: "ป้อม",
  air: "กองบิน",
  police: "ตำรวจ",
  youth: "ยุวชนทหาร",
};
const STAR = "M12 3.2l2.3 5.1 5.5.5-4.2 3.7 1.3 5.4L12 15.1 7.1 17.9l1.3-5.4L4.2 8.8l5.5-.5z";
export function MilIcon({ kind, size, color = "currentColor" }: { kind: IconKind; size: number; color?: string }) {
  const g: Record<IconKind, React.ReactNode> = {
    infantry: (
      <g fill={color}>
        {/* soldier: helmet, face, torso, rifle over the shoulder */}
        <path d="M7.6 7.4c0-2.9 2-4.6 4.4-4.6s4.4 1.7 4.4 4.6z" />
        <path d="M6.4 7.1h11.2v1.3H6.4z" />
        <path d="M9.4 8.9h5.2v1.2a2.6 2.6 0 01-5.2 0z" />
        <path d="M7 13.4c0-1.1.9-1.9 2-1.9h6c1.1 0 2 .8 2 1.9v4.2h-1.8V22h-2.2v-4h-1v4H8.8v-4.4H7z" />
        <path d="M18.2 3.4l1.3.4-3.5 15.4-1.3-.3z" />
      </g>
    ),
    elephant: (
      <g fill={color}>
        {/* war elephant with a howdah (สัปคับ) */}
        <path d="M8.2 5.2h6.4l-.8 3H9z" />
        <path d="M7.4 4.4h8l-1-1.6H8.4z" opacity={0.85} />
        <path d="M3 14.2c0-3.6 2.7-6 6.6-6h4.2c2.8 0 4.7 1.4 5.6 3.6l.9 2.6c.3.9-.3 1.7-1.1 1.7h-.7v4.4h-2.4v-3.6h-1.3v3.6h-2.4v-3.6H8.6v3.6H6.2v-3.6H5.6v3.6H3.2v-4.4c-.2-.6-.2-1.3-.2-1.9z" />
        <path d="M19.6 12.4c1.5.7 2 2.3 1.8 4.2l-.3 2.6h-1.4l.3-2.6c.1-1.2-.2-1.8-.9-2.3z" />
        <path d="M14.4 9.4c1.6.1 2.7 1.4 2.6 3.1l-.2 1.9c-1.6-.3-2.6-1.6-2.6-3.1z" fill="#000" opacity={0.28} />
        <path d="M18.3 14.6c.9.9 2.1.9 2.8.1" fill="none" stroke={color} strokeWidth={1.1} strokeLinecap="round" />
      </g>
    ),
    navy: (
      <g fill={color}>
        <path d="M2 14.5h20l-3.2 4.5H5.2z" />
        <path d="M6.5 14.5v-2.6h3.6V9.4h3v2.5h3.4v2.6z" />
        <path d="M11.3 4.5h1v4.9h-1z" />
        <path d="M12.3 4.6l3.4 1.2-3.4 1.2z" />
      </g>
    ),
    cavalry: (
      <g fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round">
        <rect x={3} y={6} width={18} height={12} />
        <path d="M3 18L21 6" />
      </g>
    ),
    artillery: (
      <g fill={color}>
        <path d="M4.5 12.6l13.8-5.4.8 1.9-13.6 5.7z" />
        <circle cx={8.6} cy={16} r={3.6} fill="none" stroke={color} strokeWidth={2} />
        <circle cx={8.6} cy={16} r={1.1} />
      </g>
    ),
    camp: (
      <g fill={color}>
        {/* palisade of sharpened stakes + a pennant */}
        {[3, 7, 11, 15, 19].map((x) => (
          <path key={x} d={`M${x} 20.5v-8l1.6-2.2 1.6 2.2v8z`} />
        ))}
        <path d="M2 15.2h20v1.5H2z" />
        <path d="M12.6 3h1v7.4h-1z" />
        <path d="M13.6 3.2l5 1.7-5 1.7z" />
      </g>
    ),
    fort: (
      <g fill={color}>
        <path d="M4 20.5V8.5h2.6v2h2.2v-2h2.4v2h2.2v-2h2.4v2h2.2v-2H20v12z" />
        <path d="M10.4 20.5v-4.2a1.6 1.6 0 013.2 0v4.2z" fill="#0A1522" />
      </g>
    ),
    air: <path fill={color} d="M12 2l1.5 6.3 7.5 3v1.9l-7.5-1.5-.5 5.7 2.5 2v1.5L12 20.2l-3.5.7v-1.5l2.5-2-.5-5.7-7.5 1.5v-1.9l7.5-3z" />,
    police: (
      <g>
        <path fill={color} d="M12 2.2l8 3v6.2c0 5-3.5 8.7-8 10.4-4.5-1.7-8-5.4-8-10.4V5.2z" />
        <path fill="#0A1522" d={STAR} transform="translate(12 11.5) scale(0.5) translate(-12 -10.5)" />
      </g>
    ),
    youth: (
      <g>
        <circle cx={12} cy={12} r={9.5} fill="none" stroke={color} strokeWidth={2} />
        <path fill={color} d={STAR} transform="translate(12 12.4) scale(0.72) translate(-12 -10.5)" />
      </g>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block" }}>
      {g[kind]}
    </svg>
  );
}

/**
 * Unit counter chip: side-coloured icon box, place/unit name, a small line under it and an optional strength number.
 * `anchor` = which edge of the chip sits on (x, y). `pulse` 0..1 = the fighting glow; `dim` 0..1 greys it (ceasefire).
 */
export function UnitCounter({ x, y, side, icons, name, unit, value, k, size = 1, anchor = "right", pulse = 0, dim = 0 }: { x: number; y: number; side: Side; icons: IconKind[]; name: string; unit?: string; value?: string; k: number; size?: number; anchor?: "left" | "right" | "center"; pulse?: number; dim?: number }) {
  if (k <= 0) return null;
  const c = SIDE[side];
  const tx = anchor === "right" ? "-100%" : anchor === "center" ? "-50%" : "0%";
  const glow = pulse > 0 ? `0 0 ${18 * size * pulse}px ${c.fill}` : "none";
  return (
    <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: `translate(${tx}, -50%) scale(${lerp(0.6, 1, k)})`, transformOrigin: anchor === "right" ? "100% 50%" : anchor === "center" ? "50% 50%" : "0% 50%", opacity: Math.min(1, k * 1.5) * (1 - 0.45 * dim), display: "flex", alignItems: "stretch", background: TACT.panel, border: `${2 * size}px solid ${c.edge}`, boxShadow: glow, filter: dim > 0 ? `grayscale(${dim})` : undefined, whiteSpace: "nowrap" }}>
      <div style={{ background: c.fill, color: "#fff", display: "flex", alignItems: "center", gap: 2 * size, padding: `${4 * size}px ${6 * size}px` }}>
        {icons.map((i) => (
          <MilIcon key={i} kind={i} size={30 * size} />
        ))}
      </div>
      <div style={{ padding: `${3 * size}px ${10 * size}px ${4 * size}px`, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 25 * size, lineHeight: 1.15, color: TACT.ink }}>{name}</div>
        {unit && <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 17 * size, lineHeight: 1.2, color: c.text }}>{unit}</div>}
      </div>
      {value && <div style={{ display: "flex", alignItems: "center", padding: `0 ${10 * size}px`, borderLeft: `${1.5 * size}px solid ${c.edge}`, fontFamily: UI, fontWeight: 700, fontSize: 28 * size, color: c.text, fontVariantNumeric: "tabular-nums" }}>{value}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- campaign arrows (screen px)
/**
 * Self-drawing campaign arrow along screen points (Catmull-Rom smoothed), p 0..1 drawn. Solid = an action that
 * happened (tapered body + head, dark outline, glow); `dashed` = a planned or onward route (dashed line + open head).
 */
export function CampaignArrow({ pts, p, color, w = 1, dashed = false, op = 1 }: { pts: P2[]; p: number; color: string; w?: number; dashed?: boolean; op?: number }) {
  if (p <= 0.001 || op <= 0 || pts.length < 2) return null;
  if (dashed) {
    const s = smooth(pts);
    const cum = cumLen(s);
    const part = partial(s, p, cum);
    const n = part.length;
    const tip = part[n - 1], back = part[Math.max(0, n - 4)];
    const a = Math.atan2(tip[1] - back[1], tip[0] - back[0]);
    const hl = 26 * w, hw = 18 * w;
    const head = `M${tip[0] - Math.cos(a) * hl + Math.cos(a + Math.PI / 2) * hw} ${tip[1] - Math.sin(a) * hl + Math.sin(a + Math.PI / 2) * hw}L${tip[0]} ${tip[1]}L${tip[0] - Math.cos(a) * hl - Math.cos(a + Math.PI / 2) * hw} ${tip[1] - Math.sin(a) * hl - Math.sin(a + Math.PI / 2) * hw}`;
    return (
      <g opacity={op} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={lineD(part)} stroke="#000" strokeOpacity={0.6} strokeWidth={9 * w} strokeDasharray={`${16 * w} ${12 * w}`} />
        <path d={lineD(part)} stroke={color} strokeWidth={5 * w} strokeDasharray={`${16 * w} ${12 * w}`} />
        {p > 0.95 && <path d={head} stroke={color} strokeWidth={5 * w} />}
      </g>
    );
  }
  const g = arrowGeom(pts, p, 26 * w, 12 * w, 52 * w, 46 * w);
  if (!g) return null;
  return (
    <g opacity={op}>
      <path d={g.body + g.head} fill={color} opacity={0.35} style={{ filter: `blur(${8 * w}px)` }} />
      <path d={g.body} fill={color} stroke="#05080C" strokeWidth={3 * w} strokeLinejoin="round" paintOrder="stroke" />
      {g.head && <path d={g.head} fill={color} stroke="#05080C" strokeWidth={3 * w} strokeLinejoin="round" paintOrder="stroke" />}
    </g>
  );
}

/** Screen points for a gently bowed arrow from a to b (bend = px sideways at the middle). */
export function bowed(a: P2, b: P2, bend: number): P2[] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [a, [mx - ((b[1] - a[1]) / L) * bend, my + ((b[0] - a[0]) / L) * bend], b];
}

// ---------------------------------------------------------------- front polygons (lon/lat)
/**
 * A schematic front polygon: n points around `c` at radius `km`, wobbled by seeded noise (amp = fraction of r) that
 * drifts slowly with `t`, so a held front still breathes. Same n everywhere -> rings morph point by point.
 */
export function blobRing(c: LL, km: number, seed: number, t = 0, n = 36, amp = 0.22, squash: [number, number] = [1, 1]): LL[] {
  const kx = 111.32 * Math.cos((c[1] * Math.PI) / 180), ky = 110.57;
  const out: LL[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let r = 1;
    for (let h = 1; h <= 3; h++) r += (amp / h) * Math.sin(h * a + rand(seed * 7 + h) * 6.28 + t * 0.35 * (rand(seed + h * 3) - 0.5));
    out.push([c[0] + (Math.cos(a) * km * r * squash[0]) / kx, c[1] + (Math.sin(a) * km * r * squash[1]) / ky]);
  }
  return out;
}
/** Point-by-point blend of two rings of the same length (front morph between keyframes). */
export const morphRing = (a: LL[], b: LL[], k: number): LL[] => a.map((p, i) => [lerp(p[0], b[i][0], k), lerp(p[1], b[i][1], k)]);
/** Ring through keyframes [[t, ring], ...] at scene time t (eased between neighbours). */
export function keyRing(keys: [number, LL[]][], t: number): LL[] {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return morphRing(keys[i - 1][1], keys[i][1], ease(t, keys[i - 1][0], keys[i][0]));
  return keys[keys.length - 1][1];
}

/** Hatch patterns that keep a constant on-screen spacing inside a plane group scaled by `k` (cam.k). */
export function HatchDefs({ k }: { k: number }) {
  const pat = (id: string, color: string, gap: number, angle: number, w: number, op: number) => (
    <pattern id={id} patternUnits="userSpaceOnUse" width={gap} height={gap} patternTransform={`scale(${1 / k}) rotate(${angle})`}>
      <rect width={w} height={gap} fill={color} opacity={op} />
    </pattern>
  );
  return (
    <defs>
      {pat("m51-hr", TACT.red, 11, 45, 3.2, 0.75)}
      {pat("m51-hb", TACT.blue, 11, -45, 3.2, 0.7)}
      {pat("m51-hi", TACT.red, 16, 45, 2, 0.4)}
      {pat("m51-hg", "#8A9480", 14, 45, 1.6, 0.35)}
    </defs>
  );
}

/** A front polygon in plane coords: tinted fill + hatch + an edge that crawls (dash offset follows t). */
export function FrontZone({ d, side, t, op = 1, edge = 1 }: { d: string; side: "th" | "jp"; t: number; op?: number; edge?: number }) {
  if (!d || op <= 0) return null;
  const c = SIDE[side];
  return (
    <g opacity={op}>
      <path d={d} fill={c.fill} fillOpacity={0.3} />
      <path d={d} fill={`url(#${side === "jp" ? "m51-hr" : "m51-hb"})`} />
      <path d={d} fill="none" stroke={c.edge} strokeWidth={3} strokeOpacity={edge} strokeDasharray="10 6" strokeDashoffset={-t * 24} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </g>
  );
}

// ---------------------------------------------------------------- simultaneous clocks
export type ClockTone = "stop" | "fight" | "calm" | "late";
const TONE: Record<ClockTone, { bg: string; fg: string }> = {
  stop: { bg: TACT.stop, fg: "#0A1522" },
  fight: { bg: TACT.red, fg: "#fff" },
  calm: { bg: "#3C4A57", fg: TACT.ink },
  late: { bg: TACT.amber, fg: "#1A1204" },
};
/** Analog clock face for story minutes `min` (hour + minute hands, 12 ticks). */
export function ClockFace({ min, size, ring = TACT.ink }: { min: number; size: number; ring?: string }) {
  const h = ((min / 60) % 12) * 30, m = (min % 60) * 6;
  return (
    <svg width={size} height={size} viewBox="-20 -20 40 40" style={{ display: "block" }}>
      <circle r={18.5} fill="#0B1622" stroke={ring} strokeWidth={2.4} />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1={0} y1={-15.5} x2={0} y2={i % 3 ? -13.8 : -12.5} stroke={ring} strokeWidth={i % 3 ? 1.2 : 2} transform={`rotate(${i * 30})`} />
      ))}
      <line x1={0} y1={2} x2={0} y2={-9} stroke={TACT.ink} strokeWidth={3} strokeLinecap="round" transform={`rotate(${h})`} />
      <line x1={0} y1={3} x2={0} y2={-14} stroke={TACT.amber} strokeWidth={1.8} strokeLinecap="round" transform={`rotate(${m})`} />
      <circle r={1.8} fill={TACT.amber} />
    </svg>
  );
}
/** Clock pin: the place, its clock at the shared instant and a status chip ("หยุดยิง", "ยังรบ"...). */
export function ClockPin({ x, y, min, place, status, tone, k, size = 1, t = 0 }: { x: number; y: number; min: number; place: string; status: string; tone: ClockTone; k: number; size?: number; t?: number }) {
  if (k <= 0) return null;
  const c = TONE[tone];
  const beat = tone === "fight" ? 0.5 + 0.5 * Math.sin(t * 7) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: `translate(-50%, -50%) scale(${lerp(0.5, 1, k)})`, opacity: Math.min(1, k * 1.6), display: "flex", alignItems: "center", gap: 6 * size, background: TACT.panel, border: `${2 * size}px solid ${c.bg}`, borderRadius: 40 * size, padding: `${4 * size}px ${12 * size}px ${4 * size}px ${4 * size}px`, boxShadow: beat ? `0 0 ${22 * size * beat}px ${TACT.red}` : undefined, whiteSpace: "nowrap" }}>
      <ClockFace min={min} size={46 * size} ring={c.bg} />
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.1 }}>
        <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 21 * size, color: TACT.ink }}>{place}</span>
        <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 19 * size, color: c.fg, background: c.bg, padding: `0 ${8 * size}px`, borderRadius: 4 * size, marginTop: 2 * size, alignSelf: "flex-start" }}>{status}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- HUD tallies and map type
/** HUD tally: a label and a big number (counts up when the scene feeds it a growing value). */
export function Tally({ x, y, label, value, unit, side = "jp", k, size = 1, align = "left" }: { x: number; y: number; label: string; value: string; unit?: string; side?: Side; k: number; size?: number; align?: "left" | "right" }) {
  if (k <= 0) return null;
  const c = SIDE[side];
  return (
    <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: `translateX(${align === "right" ? "-100%" : "0"})`, opacity: k, display: "flex", alignItems: "center", gap: 12 * size, background: TACT.panel, borderLeft: `${6 * size}px solid ${c.fill}`, padding: `${6 * size}px ${16 * size}px`, whiteSpace: "nowrap" }}>
      <span style={{ fontFamily: BODY, fontWeight: 600, fontSize: 21 * size, color: TACT.dim, lineHeight: 1.15 }}>{label}</span>
      <span style={{ fontFamily: UI, fontWeight: 700, fontSize: 46 * size, color: c.text, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{value}</span>
      {unit && <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 22 * size, color: TACT.ink }}>{unit}</span>}
    </div>
  );
}

/** Map lettering with a dark halo (Thai over an optional small line). */
export function MapTag({ x, y, th, sub, color = TACT.ink, size = 1, k = 1, anchor = "center", spacing = 0 }: { x: number; y: number; th: string; sub?: string; color?: string; size?: number; k?: number; anchor?: "left" | "right" | "center"; spacing?: number }) {
  if (k <= 0) return null;
  const tx = anchor === "right" ? "-100%" : anchor === "center" ? "-50%" : "0%";
  const halo = "0 0 6px #04080D, 0 0 3px #04080D, 0 0 12px #04080D";
  return (
    <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: `translate(${tx}, -50%)`, opacity: k, textAlign: anchor === "center" ? "center" : anchor, whiteSpace: "nowrap", textShadow: halo }}>
      <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 26 * size, color, letterSpacing: spacing * size, lineHeight: 1.15 }}>{th}</div>
      {sub && <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 16 * size, color: TACT.dim, lineHeight: 1.2 }}>{sub}</div>}
    </div>
  );
}

/** Small ship marker for convoys (screen px), facing `dir` radians. */
export function Ship({ x, y, dir, size, color = TACT.red, k = 1 }: { x: number; y: number; dir: number; size: number; color?: string; k?: number }) {
  if (k <= 0) return null;
  const flip = Math.cos(dir) < 0 ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${(size / 24) * flip} ${size / 24}) translate(-12 -14)`} opacity={k} color={color}>
      <path d="M2 14.5h20l-3.2 4.5H5.2z M6.5 14.5v-2.6h3.6V9.4h3v2.5h3.4v2.6z" fill={color} stroke="#05080C" strokeWidth={1.2} paintOrder="stroke" />
    </g>
  );
}
