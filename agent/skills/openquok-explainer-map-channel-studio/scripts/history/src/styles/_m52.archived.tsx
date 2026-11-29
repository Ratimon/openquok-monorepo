// m52 "แผนที่ขยับตามปี" (border timelapse by year): Lan Na from Mangrai's Chiang Rai (พ.ศ. 1805) to the golden age
// under Tilokarat, Toungoo and Siamese overlordship and the thesaphiban (พ.ศ. 2442), then the golden-age outline over
// today's borders with a km² count. Device: the พ.ศ. odometer rolls and stops on each spoken event; the stop drives
// the map, whose polity fills morph (signed distance fields over HydroBASINS sub-basin zones: borders slide, realms
// split, merge, are born from their seat or shrink back into it); hatching = vassal or uncertain sphere; the seat pin
// hops when the capital moves; realm names are lettered along arcs. Long form: chapter / re-hook card and the
// "every epoch" recap grid (both in this demo). Data: public/geo/m52.json (tools/bake/m52.ts from the dataset in
// assets/_archived/m52/m52-dataset.ts; sources in assets/_archived/m52/m52-research.md — archived, not a kit example).
import { geoPath } from "d3-geo";
import type React from "react";
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m52.json";
import { camAt, clamp01, ease, easeOut, eqc, lerp, planeTransform, toScreen, useT, type Cam, type CamKey, type LL, type P2 } from "../kit/core";
import { useClean } from "../kit/clean";
import { F } from "../kit/fonts";
import { AreaPanel, CaptionBar, ChapterCard, EventTrack, EvidenceChip, Legend, LQ, Neatline, RealmLabel, RecapGrid, SeatPin, Town, YearOdometer, type RibbonSeg, type TrackEvent } from "../kit/m52-chrome";
import { createMorph, decodeRuns, type LabelGeo, type Layer } from "../kit/m52-morph";
import { Credits } from "../kit/slice-a";
import { GeoRaster } from "../kit/ui";
import type { StyleMeta } from "./types";

// ---------------------------------------------------------------- data + checks
type Ep = (typeof geo.epochs)[number];
const EPOCHS = geo.epochs as Ep[];
const PIDS = geo.polities as string[];
const BB = geo.bbox as [number, number, number, number];
const STEP = geo.step, LAT0 = geo.lat0;
const EI = (ce: number) => {
  const i = EPOCHS.findIndex((e) => e.ce === ce);
  if (i < 0) throw new Error(`m52: no epoch ${ce}`);
  return i;
};
const E1262 = EI(1262), E1292 = EI(1292), E1296 = EI(1296), E1338 = EI(1338), E1449 = EI(1449), E1477 = EI(1477), E1558 = EI(1558), E1775 = EI(1775), E1899 = EI(1899);
const P = (id: string) => {
  const i = PIDS.indexOf(id);
  if (i < 0) throw new Error(`m52: no polity ${id}`);
  return i;
};
const LANNA = P("LANNA");
const PEAK = geo.stats.peak;
const OWN_KM2 = PEAK.own, ALL_KM2 = PEAK.own + PEAK.over, NORTH8 = geo.stats.north8Km2;
const COUNTRY_TH: Record<string, string> = { THA: "ไทย", MMR: "เมียนมา", CHN: "จีน", LAO: "ลาว", VNM: "เวียดนาม" };
const COUNTRIES = Object.keys(PEAK.countries).map((c) => COUNTRY_TH[c]);
// the lines below must stay true for the narration
for (const e of EPOCHS) if (e.be - 543 !== e.ce && !(e.ce === 1775 && e.be === 2317)) throw new Error(`m52: พ.ศ./ค.ศ. mismatch ${e.ce}`);
if (COUNTRIES.length !== 3 || COUNTRIES.some((c) => !c)) throw new Error(`m52: golden age now spans ${Object.keys(PEAK.countries).join(",")}`);
if (Math.round(OWN_KM2 / 1000) !== 96 || Math.round(ALL_KM2 / 1000) !== 221 || Math.round(NORTH8 / 1000) !== 89) throw new Error(`m52: km² changed ${OWN_KM2} ${ALL_KM2} ${NORTH8}`);

export const meta: StyleMeta = {
  id: "m52",
  nameEn: "Border Timelapse by Year",
  desc: "ตัวนับ พ.ศ. หมุนแล้วหยุดตรงคำที่เล่า แผ่นดินแต่ละอาณาจักรไหล ขยาย แยก รวม ตามปีจริง เส้นที่ไม่แน่นอนเป็นลายแรเงา ราชธานีย้ายได้ จบด้วยเส้นยุคทองทับแผนที่วันนี้พร้อมตัวนับ ตร.กม. เหมาะกับประวัติศาสตร์อาณาจักร",
  niches: ["ประวัติศาสตร์ไทยและอุษาคเนย์", "แผนที่ประวัติศาสตร์", "สารคดียาวแบ่งบท", "ความรู้รอบตัว"],
  palette: [LQ.sea, LQ.gold, LQ.red, "#6FA372", "#9A6AA3", "#6B8CC4", LQ.paper],
  story: `ล้านนาจากเมืองเชียงราย พ.ศ. 1805 ได้หริภุญชัย สร้างเชียงใหม่ พ.ศ. 1839 ยุคทองสมัยพระเจ้าติโลกราช แล้วขึ้นกับพม่า พ.ศ. 2101 เป็นประเทศราชของสยาม พ.ศ. 2317 เข้าสู่ระบบมณฑล พ.ศ. 2442 เส้นยุคทองวันนี้อยู่ใน ${COUNTRIES.length} ประเทศ`,
  credits: [
    "เส้นเขตโดยประมาณ วาดตามลุ่มน้ำย่อย HydroBASINS v1 © WWF HydroSHEDS ใช้ตามสัญญาอนุญาต · แผนที่ Natural Earth (สาธารณสมบัติ) · ความสูง Terrain Tiles (AWS)",
    "ปีและเหตุการณ์: วิกิพีเดียไทยและอังกฤษ (ล้านนา พญามังราย พระเจ้าติโลกราช บุเรงนอง มณฑลพายัพ) ตรวจ 31 ต.ค. 2569 · ตร.กม. คำนวณจากเส้นประมาณการ",
  ],
  poster: 690,
  seconds: 40,
  tag: "ใหม่: แผนที่ประวัติศาสตร์",
};

// ---------------------------------------------------------------- look
const COL: Record<string, string> = {
  LANNA: "#D2553A", HARI: "#E2B24F", KHE: "#D9A869", PHA: "#C98AA0", NAN: "#5FA596", PHR: "#B8936A", SUK: "#A4B565", LAVO: "#C7BE78",
  SIAM: "#6FA372", LXG: "#6B8CC4", LPB: "#6B8CC4", VTK: "#8EA6D6", BUR: "#9A6AA3", MON: "#C08FB8", SHAN: "#C5B27A", SPN: "#D8C49A",
  YUN: "#A98F72", DVT: "#86B8C9", CHA: "#D29A7C", KHM: "#BE8E66", BRIT: "#A39BAA", FR: "#9AA7B8",
};
const HATCH: Record<string, string> = { LANNA: "#A8321F", BUR: "#6E3C79", SIAM: "#3F7A47", SUK: "#6F8233", KHM: "#8A5C36", LXG: "#3E5E99", VTK: "#3E5E99" };
// neighbours first, the hero on top
const ORDER = ["YUN", "SPN", "SHAN", "BUR", "MON", "KHM", "CHA", "DVT", "LAVO", "SUK", "SIAM", "LXG", "LPB", "VTK", "HARI", "KHE", "PHA", "NAN", "PHR", "BRIT", "FR", "LANNA"].map(P);
const OVERS = Object.keys(HATCH).map(P);
const MARK = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g;

// ---------------------------------------------------------------- geometry
const proj = eqc(100, LAT0);
const path = geoPath(proj).digits(1);
const K = (1000 * Math.PI) / 180, COS0 = Math.cos((LAT0 * Math.PI) / 180);
/** Lattice units (cell i spans [i, i + 1]) to eqc plane units; checked against the projection below. */
const LAT_M = [STEP * COS0 * K, STEP * K, (BB[0] - 100) * COS0 * K, -(BB[3] - LAT0) * K];
const LAT_TRANSFORM = `matrix(${LAT_M[0]} 0 0 ${LAT_M[1]} ${LAT_M[2]} ${LAT_M[3]})`;
const latPlane = (gx: number, gy: number): P2 => [gx * LAT_M[0] + LAT_M[2], gy * LAT_M[1] + LAT_M[3]];
const llLat = ([lon, lat]: LL): [number, number] => [(lon - BB[0]) / STEP, (BB[3] - lat) / STEP];
{
  const a = proj([BB[0] + 12 * STEP, BB[3] - 30 * STEP])!, b = latPlane(12, 30);
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.05) throw new Error("m52: lattice transform drifted from the projection");
}
const mp = (p: unknown) => ({ type: "MultiPolygon" as const, coordinates: p as LL[][][] });
const LAND = path(mp(geo.land)) ?? "";
const LAKES = path(mp(geo.lakes)) ?? "";
const BIG_RIVERS = ["Mekong", "Salween", "Ayeyarwady", "Lancang", "Nu", "Chao Phraya", "Irrawaddy Delta"];
const RIV_BIG = path({ type: "MultiLineString", coordinates: geo.rivers.filter((r) => BIG_RIVERS.includes(r.name)).flatMap((r) => r.l) as LL[][] }) ?? "";
const RIV_SMALL = path({ type: "MultiLineString", coordinates: geo.rivers.filter((r) => !BIG_RIVERS.includes(r.name)).flatMap((r) => r.l) as LL[][] }) ?? "";
const BORDERS = geo.borders.map((b) => path(mp(b.p)) ?? "").join("");
const NORTH8_D = path(mp(geo.north8)) ?? "";
const cells = decodeRuns(geo.runs, geo.gw * geo.gh);
const M = createMorph({ gw: geo.gw, gh: geo.gh, cells }, EPOCHS);

// lattice-unit outlines for the recap mini maps
const latticeRings = (polys: number[][][][]) =>
  polys.map((p) => p.map((r) => "M" + r.map(([lon, lat]) => `${((lon - BB[0]) / STEP).toFixed(1)} ${((BB[3] - lat) / STEP).toFixed(1)}`).join("L") + "Z").join("")).join("");
const LAND_LAT = latticeRings(geo.land as number[][][][]);
const BORDERS_LAT = geo.borders.map((b) => latticeRings(b.p as number[][][][])).join("");

// JSON widens the [lon, lat, name] tuples to (string | number)[]
const SEATS = EPOCHS.map((e) => e.seats as unknown as Record<string, [number, number, string]>);
/** Seat (lattice coords) a polity grows from or shrinks into across epochs a -> b; hatching grows from a near seat. */
function seedOf(layer: Layer, p: number, a: number, b: number): [number, number] | undefined {
  const s = SEATS[b][PIDS[p]] ?? SEATS[a][PIDS[p]];
  if (layer === "over") return llLat(s && Math.hypot(s[0] - 98.99, s[1] - 18.79) < 7 ? [s[0], s[1]] : [98.99, 18.79]);
  return s ? llLat([s[0], s[1]]) : undefined;
}

// ---------------------------------------------------------------- timeline (seconds)
const T = {
  hookEnd: 3.3, rewEnd: 4.4,
  r1: 8.3, b1: 9.0, r2: 12.0, b2: 12.5, r3: 15.8, b3: 17.5, r4: 20.6, b4: 21.1,
  card: 23.3, cardEnd: 25.6, b5: 26.4, r6: 29.4, b6: 30.1, r7: 32.6, b7: 33.1,
  end: 34.9, recap: 37.8, total: 40,
};
const NOW_BE = 2569;
// [time, พ.ศ.]: equal neighbours hold, different neighbours roll (eased)
const YEAR_KEYS: [number, number][] = [
  [T.hookEnd, NOW_BE], [T.rewEnd, 1805], [T.r1, 1805], [T.b1, 1835], [T.r2, 1835], [T.b2, 1839], [T.r3, 1839], [T.b3, 1992], [T.r4, 1992],
  [T.b4, 2020], [T.cardEnd, 2020], [T.b5, 2101], [T.r6, 2101], [T.b6, 2317], [T.r7, 2317], [T.b7, 2442], [T.end, 2442], [T.end + 0.9, NOW_BE],
];
function yearAt(t: number) {
  if (t <= YEAR_KEYS[0][0]) return YEAR_KEYS[0][1];
  for (let i = 1; i < YEAR_KEYS.length; i++) {
    const [t1, y1] = YEAR_KEYS[i], [t0, y0] = YEAR_KEYS[i - 1];
    if (t <= t1) return y0 === y1 ? y0 : lerp(y0, y1, ease(t, t0, t1));
  }
  return YEAR_KEYS[YEAR_KEYS.length - 1][1];
}
/** Holds: arrival time, พ.ศ., ค.ศ. shown, approx, short event line under the counter. */
const HOLDS: { t: number; be: number; ce: number; approx: boolean; ev: string }[] = [
  { t: T.rewEnd, be: 1805, ce: 1262, approx: false, ev: "สร้างเมืองเชียงราย" },
  { t: T.b1, be: 1835, ce: 1292, approx: true, ev: "ได้หริภุญชัย" },
  { t: T.b2, be: 1839, ce: 1296, approx: false, ev: "สร้างเชียงใหม่" },
  { t: T.b3, be: 1992, ce: 1449, approx: true, ev: "รวมแพร่ น่าน" },
  { t: T.b4, be: 2020, ce: 1477, approx: false, ev: "สังคายนาพระไตรปิฎก" },
  { t: T.b5, be: 2101, ce: 1558, approx: false, ev: "ขึ้นกับพม่า" },
  { t: T.b6, be: 2317, ce: 1775, approx: false, ev: "ประเทศราชของสยาม" },
  { t: T.b7, be: 2442, ce: 1899, approx: false, ev: "ระบบมณฑลเทศาภิบาล" },
];
// morphs start on the spoken event, a beat after the counter lands
const MORPHS: { t: number; a: number; b: number; d: number }[] = [
  { t: T.b1 + 0.15, a: E1262, b: E1292, d: 1.3 },
  { t: T.b2 + 0.1, a: E1292, b: E1296, d: 1.2 },
  { t: T.b3 + 0.1, a: E1296, b: E1449, d: 1.9 },
  { t: T.b4, a: E1449, b: E1477, d: 0.1 },
  { t: T.b5 + 0.1, a: E1477, b: E1558, d: 1.5 },
  { t: T.b6 + 0.1, a: E1558, b: E1775, d: 1.4 },
  { t: T.b7 + 0.1, a: E1775, b: E1899, d: 1.2 },
];
function stateAt(t: number) {
  let s = { a: E1262, b: E1262, k: 0 };
  for (const m of MORPHS) if (t >= m.t) s = { a: m.a, b: m.b, k: ease(t, m.t, m.t + m.d) };
  return s;
}
const CAPTIONS: [number, number, string][] = [
  [T.hookEnd + 0.1, T.rewEnd, `ย้อนกลับไป **${NOW_BE - 1805} ปี**`],
  [4.6, 6.5, "พ.ศ. 1805 **พญามังราย**"],
  [6.5, T.r1, "ทรงสร้าง**เมืองเชียงราย**"],
  [T.b1, 10.6, "ราว พ.ศ. 1835 ทรงได้**หริภุญชัย**"],
  [10.6, T.r2, "แผ่นดินขยาย**ลงใต้**"],
  [T.b2, 14.2, "พ.ศ. 1839 ทรงสร้าง**เชียงใหม่**"],
  [14.2, T.r3, "ย้ายศูนย์กลางมา**ที่นี่**"],
  [T.r3 + 0.1, T.b3, "อีกราว **150 ปี**ต่อมา"],
  [T.b3, 18.7, "สมัย**พระเจ้าติโลกราช**"],
  [18.7, 19.7, "รวม**แพร่ น่าน**เข้ามา"],
  [19.7, T.r4, "ทำศึกไกลถึง**รัฐฉาน**"],
  [T.b4, 22.2, "พ.ศ. 2020 สังคายนา**พระไตรปิฎก**"],
  [22.2, T.card, "**ยุคทอง**ของล้านนา"],
  [T.b5, 28.0, "พ.ศ. 2101 **พระเจ้าบุเรงนอง**ทรงได้เชียงใหม่"],
  [28.0, T.r6, "ล้านนาขึ้นกับพม่า**ราว 200 ปี**"],
  [T.b6, 31.4, "พ.ศ. 2317 เจ้านายล้านนาร่วมกับ**สยาม**"],
  [31.4, T.r7, "ยึดเชียงใหม่ ล้านนาเป็น**ประเทศราช**ของสยาม"],
  [T.b7, T.end, "พ.ศ. 2442 ล้านนาเข้าสู่**ระบบมณฑล**ของสยาม"],
  [T.end, 36.3, "ถ้าวาง**ล้านนายุคทอง**บนแผนที่วันนี้"],
  [36.3, T.recap, `วันนี้แผ่นดินนี้อยู่ใน **${COUNTRIES.length} ประเทศ**`],
];

// event track: event-paced scale (dense early decades get room), not a linear axis
const TRACK_ANCHORS: [number, number][] = [[1800, 0], [1805, 0.03], [1835, 0.13], [1839, 0.215], [1881, 0.29], [1992, 0.38], [2020, 0.47], [2101, 0.585], [2317, 0.7], [2442, 0.82], [NOW_BE, 0.97], [2600, 1]];
const xOf = (be: number) => {
  const a = TRACK_ANCHORS;
  if (be <= a[0][0]) return 0;
  for (let i = 1; i < a.length; i++) if (be <= a[i][0]) return lerp(a[i - 1][1], a[i][1], (be - a[i - 1][0]) / (a[i][0] - a[i - 1][0]));
  return 1;
};
const EVENTS: TrackEvent[] = [
  { be: 1805, icon: "chedi", label: "1805", color: COL.LANNA },
  { be: 1835, icon: "join", label: "1835", color: COL.HARI },
  { be: 1839, icon: "city", label: "1839", color: COL.LANNA },
  { be: 1881, icon: "join", label: "1881", color: COL.PHA, minor: true },
  { be: 1992, icon: "sword", label: "1992", color: COL.NAN },
  { be: 2020, icon: "wheel", label: "2020", color: COL.LANNA },
  { be: 2101, icon: "banner", label: "2101", color: COL.BUR },
  { be: 2317, icon: "banner", label: "2317", color: COL.SIAM },
  { be: 2442, icon: "seal", label: "2442", color: COL.SIAM },
  { be: NOW_BE, icon: "star", label: "วันนี้", color: LQ.gold },
];
// when the rolling counter first reaches each event (after the rewind)
const REACH = EVENTS.map((e) => {
  for (let t = T.rewEnd - 0.01; t < T.total; t += 0.01) if (yearAt(t) >= e.be - 0.01) return t;
  return T.total;
});
const RIBBON: RibbonSeg[] = [
  { from: 1805, to: 2101, color: COL.LANNA },
  { from: 2101, to: 2317, color: COL.LANNA, hatch: HATCH.BUR },
  { from: 2317, to: 2442, color: COL.LANNA, hatch: HATCH.SIAM },
  { from: 2442, to: NOW_BE, color: COL.SIAM },
];
const TOWNS: { th: string; ll: LL; side?: 1 | -1; from?: number; realm?: string }[] = [
  { th: "เชียงแสน", ll: [100.08, 20.27] },
  { th: "เชียงราย", ll: [99.83, 19.91], from: T.b2 + 1.2 },
  { th: "ฝาง", ll: [99.21, 19.92], side: -1 },
  { th: "ลำพูน", ll: [99.01, 18.58], side: -1 },
  { th: "ลำปาง", ll: [99.49, 18.29] },
  { th: "พะเยา", ll: [99.9, 19.17], realm: "PHA" },
  { th: "แพร่", ll: [100.14, 18.14], realm: "PHR" },
  { th: "น่าน", ll: [100.77, 18.78], realm: "NAN" },
  { th: "เชียงตุง", ll: [99.6, 21.29] },
  { th: "เชียงรุ่ง", ll: [100.8, 22.0] },
  { th: "เมืองนาย", ll: [97.97, 20.52], side: -1 },
  { th: "หลวงพระบาง", ll: [102.13, 19.89] },
  { th: "สุโขทัย", ll: [99.7, 17.02], realm: "SUK" },
  { th: "หงสาวดี", ll: [96.48, 17.34], from: T.b5 - 0.2 },
  { th: "อยุธยา", ll: [100.57, 14.35], from: T.b3 },
];
const CM: LL = [98.99, 18.79], CR: LL = [99.83, 19.91], PEGU: LL = [96.48, 17.34], THONBURI: LL = [100.49, 13.74];

const fade = (t: number, a: number, b: number, r = 0.35) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));
const pulse = (t: number, at: number, d = 1.2) => (t < at || t > at + d ? 0 : Math.sin(((t - at) / d) * Math.PI));
const glyphs = (s: string) => s.replace(MARK, "").length;

// ---------------------------------------------------------------- map layers
function PolityFills({ a, b, k, op, hatchScale }: { a: number; b: number; k: number; op: number; hatchScale: number }) {
  if (op <= 0) return null;
  const fills: React.ReactNode[] = [], lines: React.ReactNode[] = [], hatches: React.ReactNode[] = [];
  for (const p of ORDER) {
    const d = M.shape("own", p, a, b, k, seedOf("own", p, a, b));
    if (!d) continue;
    const hero = p === LANNA;
    fills.push(<path key={p} d={d} fill={COL[PIDS[p]]} fillRule="evenodd" opacity={hero ? 0.95 : 0.8} />);
    lines.push(<path key={p} d={d} fill="none" stroke={LQ.ink} strokeWidth={hero ? 2 : 1.3} strokeOpacity={hero ? 0.9 : 0.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />);
  }
  for (const p of OVERS) {
    const d = M.shape("over", p, a, b, k, seedOf("over", p, a, b));
    if (!d) continue;
    hatches.push(
      <g key={p}>
        <path d={d} fill={`url(#m52h${PIDS[p]})`} fillRule="evenodd" opacity={0.85} />
        <path d={d} fill="none" stroke={HATCH[PIDS[p]]} strokeWidth={2.2} strokeDasharray="7 5" vectorEffect="non-scaling-stroke" />
      </g>,
    );
  }
  return (
    <g opacity={op}>
      <defs>
        {OVERS.map((p) => (
          <pattern key={p} id={`m52h${PIDS[p]}`} width={11} height={11} patternUnits="userSpaceOnUse" patternTransform={`scale(${hatchScale}) rotate(45)`}>
            <rect width={3} height={11} fill={HATCH[PIDS[p]]} />
          </pattern>
        ))}
      </defs>
      <g style={{ mixBlendMode: "multiply" }}>{fills}</g>
      {hatches}
      {lines}
    </g>
  );
}

type LabelSpec = { key: string; x0: number; y0: number; x1: number; y1: number; size: number; text: string; op: number; hero: boolean };

/** Realm names in screen space, crossfading names and positions through a morph (fitted inside the frame). */
function realmLabels(a: number, b: number, k: number, cam: Cam, W: number, H: number, portrait: boolean, seat?: P2): LabelSpec[] {
  const out: LabelSpec[] = [];
  const top = portrait ? 430 : 210, bottom = H - (portrait ? 330 : 170);
  for (const p of ORDER) {
    const la = M.label(a, p), lb = a === b ? la : M.label(b, p);
    const na = (EPOCHS[a].names as Record<string, string>)[PIDS[p]], nb = (EPOCHS[b].names as Record<string, string>)[PIDS[p]];
    const parts: { g: LabelGeo; name: string; op: number }[] = [];
    if (la && lb) {
      const g = { ...la, x: lerp(la.x, lb.x, k), y: lerp(la.y, lb.y, k), ang: lerp(la.ang, lb.ang, k), len: lerp(la.len, lb.len, k), depth: lerp(la.depth, lb.depth, k) };
      if (na === nb) parts.push({ g, name: na, op: 1 });
      else parts.push({ g, name: na, op: 1 - ease(k, 0.3, 0.6) }, { g, name: nb, op: ease(k, 0.4, 0.7) });
    } else if (la) parts.push({ g: la, name: na, op: 1 - ease(k, 0, 0.5) });
    else if (lb) parts.push({ g: lb, name: nb, op: ease(k, 0.5, 1) });
    for (const [i, { g, name, op }] of parts.entries()) {
      if (op <= 0.01) continue;
      const hero = p === LANNA;
      const half = (g.len / 2) * 0.86;
      const s0 = toScreen(cam, latPlane(g.x - Math.cos(g.ang) * half, g.y - Math.sin(g.ang) * half), W, H);
      const s1 = toScreen(cam, latPlane(g.x + Math.cos(g.ang) * half, g.y + Math.sin(g.ang) * half), W, H);
      const spacing = hero ? 0.28 : 0.16;
      const size = Math.min(hero ? (portrait ? 74 : 70) : portrait ? 34 : 32, (Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) * 0.95) / (glyphs(name) * (0.62 + spacing)));
      if (size < (hero ? 22 : 15) || g.depth * STEP * K * cam.k * 2 < size * 0.8) continue;
      // keep the hero lettering off the seat pin: the letters fill a band from 0.95 em above the arc to 0.25 em below;
      // when the pin sits inside it, slide the name across the arc's normal by the shorter way out
      if (hero && seat) {
        const dx = s1[0] - s0[0], dy = s1[1] - s0[1], L = Math.hypot(dx, dy) || 1;
        const nx = -dy / L, ny = dx / L; // screen "below" for a left-to-right arc
        const u = ((seat[0] - s0[0]) * dx + (seat[1] - s0[1]) * dy) / (L * L);
        const off = (seat[0] - s0[0]) * nx + (seat[1] - s0[1]) * ny, pin = portrait ? 26 : 23;
        const lo = -0.95 * size - pin, hi = 0.25 * size + pin;
        if (u > -0.08 && u < 1.08 && off > lo && off < hi) {
          const up = hi - off, down = off - lo;
          const shift = up < down ? -up : down; // along the normal: negative moves the name up, positive down
          for (const q of [s0, s1]) { q[0] += nx * shift; q[1] += ny * shift; }
        }
      }
      const mx = (s0[0] + s1[0]) / 2, my = (s0[1] + s1[1]) / 2;
      if (mx < 60 || mx > W - 60 || my < top || my > bottom) continue;
      // shorten the arc so both ends stay inside the frame
      const room = Math.min(mx - 28, W - 28 - mx) / Math.max(1, Math.abs(s1[0] - s0[0]) / 2);
      if (room < 1) for (const q of [s0, s1]) { q[0] = mx + (q[0] - mx) * room; q[1] = my + (q[1] - my) * room; }
      const fit = size * Math.min(1, room);
      if (fit < (hero ? 22 : 15)) continue;
      out.push({ key: `${p}_${i}`, x0: s0[0], y0: s0[1], x1: s1[0], y1: s1[1], size: fit, text: name, op: op * (hero ? 1 : 0.62), hero });
    }
  }
  return out;
}

/** True when screen point q sits under a label's lettering (town names step aside there, the dot stays). */
const underLabel = (q: P2, l: LabelSpec) => {
  const dx = l.x1 - l.x0, dy = l.y1 - l.y0, L2 = dx * dx + dy * dy || 1;
  const u = ((q[0] - l.x0) * dx + (q[1] - l.y0) * dy) / L2;
  if (u < -0.08 || u > 1.08) return false;
  const px = l.x0 + u * dx, py = l.y0 + u * dy - Math.sqrt(L2) * 0.06 * 2 * u * (1 - u);
  return Math.hypot(q[0] - px, q[1] - py) < l.size * 0.85;
};

/** Thread from a vassal seat to its overlord (screen points): a curve drawn to p with marching dots. */
function Thread({ a, b, p, t, color, label, portrait }: { a: P2; b: P2; p: number; t: number; color: string; label: string; portrait: boolean }) {
  if (p <= 0) return null;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.22;
  const at = (u: number): P2 => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * my + u * u * b[1]];
  const pts = Array.from({ length: 41 }, (_, i) => at((i / 40) * p));
  const d = "M" + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L");
  // label on the curve at 70 %, toward the overlord
  const [cx, cy] = at(0.7);
  const lx = Math.min(Math.max(cx, 150), (portrait ? 1080 : 1920) - 150), ly = Math.min(Math.max(cy - 18, portrait ? 440 : 210), portrait ? 1440 : 860);
  return (
    <svg style={{ position: "absolute", inset: 0, overflow: "visible" }} width="100%" height="100%">
      <path d={d} fill="none" stroke={LQ.sea} strokeWidth={9} strokeOpacity={0.4} strokeLinecap="round" />
      <path d={d} fill="none" stroke={LQ.goldLt} strokeWidth={3} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={6} strokeDasharray="1 13" strokeDashoffset={-t * 40} strokeLinecap="round" />
      <text x={lx} y={ly} fontFamily={F("Pridi")} fontWeight={600} fontSize={portrait ? 26 : 24} fill={LQ.ink} stroke={LQ.paper} strokeWidth={6} paintOrder="stroke" textAnchor="middle" opacity={clamp01(p * 2 - 0.6)}>{label}</text>
    </svg>
  );
}

/** Mini map of one epoch for the recap grid (lattice units). */
function MiniMap({ e, today, id }: { e: number; today?: boolean; id: string }) {
  return (
    <g transform={`scale(${COS0} 1)`}>
      <defs>
        {OVERS.map((p) => (
          <pattern key={p} id={`${id}h${p}`} width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={1.6} height={4} fill={HATCH[PIDS[p]]} />
          </pattern>
        ))}
      </defs>
      <path d={LAND_LAT} fill={LQ.paper} />
      {!today && ORDER.map((p) => {
        const d = M.shape("own", p, e, e, 0);
        return d ? <path key={p} d={d} fill={COL[PIDS[p]]} fillRule="evenodd" stroke={LQ.ink} strokeWidth={0.5} strokeOpacity={0.6} /> : null;
      })}
      {!today && OVERS.map((p) => {
        const d = M.shape("over", p, e, e, 0);
        return d ? <path key={p} d={d} fill={`url(#${id}h${p})`} fillRule="evenodd" /> : null;
      })}
      {today && <path d={BORDERS_LAT} fill="none" stroke={LQ.ink} strokeWidth={0.7} />}
      {today && <path d={M.shape("any", LANNA, E1477, E1477, 0) ?? ""} fill={LQ.gold} fillOpacity={0.35} stroke={LQ.goldDk} strokeWidth={1.2} strokeDasharray="3 2" />}
      {today && <path d={M.shape("own", LANNA, E1477, E1477, 0) ?? ""} fill={COL.LANNA} fillOpacity={0.45} stroke="#7A1E10" strokeWidth={1.2} />}
      <path d={LAND_LAT} fill="none" stroke={LQ.goldDk} strokeWidth={0.8} />
    </g>
  );
}
const RECAP: { e: number; label: string; sub: string; today?: boolean }[] = [
  { e: E1262, label: "1805", sub: "เชียงราย" },
  { e: E1292, label: "1835", sub: "หริภุญชัย" },
  { e: E1296, label: "1839", sub: "เชียงใหม่" },
  { e: E1338, label: "1881", sub: "รวมพะเยา" },
  { e: E1449, label: "1992", sub: "ยุคทอง" },
  { e: E1558, label: "2101", sub: "ขึ้นกับพม่า" },
  { e: E1775, label: "2317", sub: "ประเทศราชสยาม" },
  { e: E1899, label: "2442", sub: "ระบบมณฑล" },
  { e: E1477, label: "วันนี้", sub: "เส้นยุคทอง", today: true },
];
// mini-map window: lon 95.4-103.6, lat 15.8-23.6 in lattice units, x squashed by cos(lat0) like the main map
const MV = { x0: (95.4 - BB[0]) / STEP, y0: (BB[3] - 23.6) / STEP, x1: (103.6 - BB[0]) / STEP, y1: (BB[3] - 15.8) / STEP };
const MINI_VIEW = `${(MV.x0 * COS0).toFixed(1)} ${MV.y0.toFixed(1)} ${((MV.x1 - MV.x0) * COS0).toFixed(1)} ${(MV.y1 - MV.y0).toFixed(1)}`;
const MINI_ASPECT = (MV.y1 - MV.y0) / ((MV.x1 - MV.x0) * COS0);

// ---------------------------------------------------------------- scene
export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const clean = useClean();
  const KEYS: CamKey[] = portrait
    ? [
        { t: 0, at: [99.7, 20.55], span: 7.6 },
        { t: T.hookEnd + 0.3, at: [99.95, 19.55], span: 5.2, d: 1.8 },
        { t: T.b1 - 0.2, at: [99.55, 19.25], span: 5.4, d: 1.3 },
        { t: T.b2, at: [99.45, 19.35], span: 5.6, d: 1.2 },
        { t: T.r3 + 0.2, at: [99.7, 20.0], span: 7.5, d: 2.2 },
        { t: T.cardEnd - 0.2, at: [98.7, 19.4], span: 8.6, d: 1.8 },
        { t: T.r6, at: [99.8, 18.3], span: 8.2, d: 1.4 },
        { t: T.r7, at: [99.9, 19.0], span: 7.9, d: 1.2 },
        { t: T.end, at: [99.6, 18.75], span: 8.4, d: 1.4 },
      ]
    : [
        { t: 0, at: [101.3, 19.95], span: 8.4 },
        { t: T.hookEnd + 0.3, at: [99.95, 19.55], span: 5.8, d: 1.8 },
        { t: T.b1 - 0.2, at: [99.55, 19.25], span: 6.0, d: 1.3 },
        { t: T.b2, at: [99.45, 19.35], span: 6.2, d: 1.2 },
        { t: T.r3 + 0.2, at: [99.7, 19.95], span: 8.3, d: 2.2 },
        { t: T.cardEnd - 0.2, at: [98.9, 19.3], span: 9.2, d: 1.8 },
        { t: T.r6, at: [99.9, 18.0], span: 9.4, d: 1.4 },
        { t: T.r7, at: [99.9, 19.0], span: 8.8, d: 1.2 },
        { t: T.end, at: [101.3, 19.95], span: 8.4, d: 1.4 },
      ];
  const cam = camAt(KEYS, t, proj, W, H);
  const S = (ll: LL) => toScreen(cam, proj(ll) as P2, W, H);
  const { a, b, k } = stateAt(t);

  // today's map at the hook and the ending, history in between
  const todayK = Math.max(1 - ease(t, T.hookEnd, T.rewEnd), ease(t, T.end, T.end + 0.9));
  const polOp = 1 - todayK;
  const ghostK = Math.max(1 - ease(t, T.hookEnd - 0.2, T.rewEnd - 0.3), ease(t, T.end + 0.5, T.end + 1.4));
  const recapK = ease(t, T.recap, T.recap + 0.5);
  const cardK = Math.min(ease(t, T.card, T.card + 0.45), 1 - ease(t, T.cardEnd - 0.4, T.cardEnd));

  const year = yearAt(t);
  const speed = (yearAt(t + 1 / 30) - yearAt(t - 1 / 30)) * 15;
  const hold = [...HOLDS].reverse().find((h) => t >= h.t && Math.abs(year - h.be) < 0.5);
  const lastHold = [...HOLDS].reverse().find((h) => t >= h.t);
  const land = lastHold ? clamp01((t - lastHold.t) / 0.5) : 0;
  const isToday = t < T.hookEnd || t >= T.end + 0.9;
  const ce = hold ? hold.ce : Math.round(year) - 543;
  const heroPulse = Math.max(...HOLDS.map((h) => pulse(t, h.t + 0.1)));

  const pop = EVENTS.map((_, i) => (t < T.hookEnd ? 1 - ease(t, 3.0, T.hookEnd) : ease(t, REACH[i], REACH[i] + 0.35)));
  const activeEv = EVENTS.findIndex((e) => hold && e.be === hold.be);

  // seat pin: Chiang Rai, hop to Chiang Mai when the city is founded
  const hopK = ease(t, T.b2 + 0.6, T.b2 + 1.6);
  const seatPos = (() => {
    const pa = S(CR), pb = S(CM);
    const mx = (pa[0] + pb[0]) / 2 + 40, my = (pa[1] + pb[1]) / 2 - 90;
    const u = hopK;
    return [(1 - u) ** 2 * pa[0] + 2 * (1 - u) * u * mx + u * u * pb[0], (1 - u) ** 2 * pa[1] + 2 * (1 - u) * u * my + u * u * pb[1]] as P2;
  })();
  const seatK = Math.min(ease(t, T.rewEnd + 0.5, T.rewEnd + 1.0), 1 - ease(t, T.end, T.end + 0.6));
  const seatLabel = hopK < 0.5 ? "เชียงราย" : "เชียงใหม่";
  // a ring spreads when the pin first lands and again when it lands at Chiang Mai
  const seatGlow = [T.rewEnd + 1.0, T.b2 + 1.6].map((s) => (t > s && t < s + 0.8 ? (t - s) / 0.8 : 0)).reduce((x, y) => Math.max(x, y));

  const labels = polOp > 0.02 ? realmLabels(a, b, k, cam, W, H, portrait, seatK > 0.1 ? seatPos : undefined) : [];
  // a town whose name is also a living realm's name is lettered by the realm
  const realmLive = (id?: string) => !!id && (!!M.mask(a, "own", P(id)).n || (k > 0.5 && !!M.mask(b, "own", P(id)).n));
  const capIdx = CAPTIONS.findIndex(([a0, b0]) => t >= a0 && t < b0);
  const cap = capIdx >= 0 ? CAPTIONS[capIdx] : null;
  const capK = cap ? fade(t, cap[0], cap[1], 0.18) : 0;

  const hookK = Math.min(ease(t, 0.15, 0.7), 1 - ease(t, T.hookEnd - 0.4, T.hookEnd));
  const rewindK = fade(t, T.hookEnd - 0.1, T.rewEnd + 0.1, 0.2);

  const ui = portrait
    ? { odo: { x: 64, y: 64, size: 128, w: 560 }, track: { x: 72, y: 290, w: 936, size: 0.9 }, cap: { y: 1528, size: 46, maxW: 980 }, legend: { x: 700, y: 92, size: 0.92 }, chip: { x: 560, y: 1388 }, area: { x: 90, y: 1176, w: 900 } }
    : { odo: { x: 60, y: 46, size: 108, w: 520 }, track: { x: 640, y: 44, w: 1220, size: 0.86 }, cap: { y: 924, size: 44, maxW: 1320 }, legend: { x: 52, y: 820, size: 0.9 }, chip: { x: 1440, y: 650 }, area: { x: 1250, y: 300, w: 600 } };

  const hatchScale = 1 / (cam.k * STEP * K);
  const ghostOwn = M.shape("own", LANNA, E1477, E1477, 0) ?? "";
  const ghostAll = M.shape("any", LANNA, E1477, E1477, 0) ?? "";

  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 50% 45%, ${LQ.sea2}, ${LQ.sea} 75%)`, overflow: "hidden" }}>
      {/* ------------------------------------------------ the map (plane) */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="m52land"><path d={LAND} /></clipPath>
          <pattern id="m52wave" width={46} height={24} patternUnits="userSpaceOnUse" patternTransform={`scale(${1 / cam.k})`}>
            <path d="M0 24 A23 23 0 0 1 46 24 M-23 12 A23 23 0 0 1 23 12 M23 12 A23 23 0 0 1 69 12" fill="none" stroke={LQ.gold} strokeWidth={1.1} opacity={0.5} />
          </pattern>
          <filter id="m52glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={0.8} /></filter>
        </defs>
        <g transform={planeTransform(cam, W, H)}>
          <rect x={-6000} y={-6000} width={12000} height={12000} fill="url(#m52wave)" opacity={0.16} />
          <path d={LAND} fill="none" stroke={LQ.gold} strokeWidth={30} strokeOpacity={0.05} vectorEffect="non-scaling-stroke" />
          <path d={LAND} fill="none" stroke={LQ.gold} strokeWidth={12} strokeOpacity={0.1} vectorEffect="non-scaling-stroke" />
          <g clipPath="url(#m52land)">
            <GeoRaster proj={proj} bbox={BB} file="m52-relief.jpg" />
            <g transform={LAT_TRANSFORM}>
              <PolityFills a={a} b={b} k={k} op={polOp} hatchScale={hatchScale} />
              {heroPulse > 0 && polOp > 0 && (
                <path d={M.shape("own", LANNA, a, b, k, seedOf("own", LANNA, a, b)) ?? ""} fill="none" stroke={LQ.goldLt} strokeWidth={6} strokeOpacity={heroPulse * 0.9 * polOp} filter="url(#m52glow)" vectorEffect="non-scaling-stroke" />
              )}
            </g>
            <path d={LAKES} fill={LQ.water} opacity={0.85} />
            <path d={RIV_SMALL} fill="none" stroke={LQ.water} strokeWidth={1.3} strokeOpacity={0.75} vectorEffect="non-scaling-stroke" />
            <path d={RIV_BIG} fill="none" stroke={LQ.water} strokeWidth={2.6} strokeOpacity={0.9} vectorEffect="non-scaling-stroke" />
            {todayK > 0 && (
              <g opacity={todayK}>
                <path d={BORDERS} fill="none" stroke={LQ.ink} strokeWidth={1.8} strokeOpacity={0.75} vectorEffect="non-scaling-stroke" />
                <path d={NORTH8_D} fill="none" stroke={LQ.ink} strokeWidth={1.2} strokeDasharray="2 4" strokeOpacity={0.5 * ease(t, T.end + 1.6, T.end + 2.2)} vectorEffect="non-scaling-stroke" />
              </g>
            )}
            {ghostK > 0 && (
              <g transform={LAT_TRANSFORM} opacity={ghostK}>
                <path d={ghostAll} fill={LQ.gold} fillOpacity={0.3} stroke={LQ.sea} strokeWidth={6} strokeOpacity={0.35} vectorEffect="non-scaling-stroke" />
                <path d={ghostAll} fill="none" stroke={LQ.goldDk} strokeWidth={3.5} strokeDasharray="12 7" vectorEffect="non-scaling-stroke" />
                <path d={ghostOwn} fill={LQ.red} fillOpacity={0.28} stroke="#7A1E10" strokeWidth={3.2} vectorEffect="non-scaling-stroke" />
              </g>
            )}
          </g>
          <path d={LAND} fill="none" stroke={LQ.gold} strokeWidth={1.8} strokeOpacity={0.9} vectorEffect="non-scaling-stroke" />
        </g>
      </svg>

      {/* rewind flicker */}
      {rewindK > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: rewindK * 0.5, background: `repeating-linear-gradient(0deg, rgba(243,220,151,0.10) 0 2px, transparent 2px ${7 + Math.round((t * 30) % 5)}px)`, mixBlendMode: "screen" }} />
      )}

      {/* lacquer plates behind the counter / track and the captions */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: portrait ? 480 : 250, background: "linear-gradient(180deg, rgba(14,10,7,0.93) 0%, rgba(14,10,7,0.78) 55%, rgba(14,10,7,0) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: portrait ? 520 : 260, background: "linear-gradient(0deg, rgba(14,10,7,0.85) 0%, rgba(14,10,7,0.55) 45%, rgba(14,10,7,0) 100%)" }} />

      {/* ------------------------------------------------ map lettering */}
      {polOp > 0.02 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: polOp }}>
          {labels.map((l) => (
            <RealmLabel
              key={l.key} id={`m52l${l.key}`} x0={l.x0} y0={l.y0} x1={l.x1} y1={l.y1} bend={Math.hypot(l.x1 - l.x0, l.y1 - l.y0) * 0.06} text={l.text} size={l.size}
              color={l.hero ? "#5A1408" : LQ.ink} op={l.op} spacing={l.hero ? 0.28 : 0.16} halo={l.hero ? "rgba(255,236,200,0.75)" : "rgba(244,234,210,0.7)"}
              scale={l.hero ? 1 + heroPulse * 0.1 : 1}
            />
          ))}
        </svg>
      )}
      {todayK > 0.02 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: todayK }}>
          {([["ไทย", [100.4, 16.9]], ["เมียนมา", [96.4, 21.2]], ["ลาว", [102.6, 19.4]], ["จีน", [101.6, 23.4]], ["เวียดนาม", [104.4, 21.7]]] as [string, LL][]).map(([n, ll]) => {
            const [x, y] = S(ll);
            if (x < 40 || x > W - 40 || y < (portrait ? 430 : 200) || y > H - (portrait ? 330 : 170)) return null;
            return <text key={n} x={x} y={y} fontFamily={F("Trirong")} fontWeight={700} fontSize={portrait ? 38 : 34} letterSpacing="0.25em" fill={LQ.ink} fillOpacity={0.62} stroke={LQ.paper} strokeWidth={6} paintOrder="stroke" textAnchor="middle">{n}</text>;
          })}
        </svg>
      )}
      {TOWNS.map((tw) => {
        const [x, y] = S(tw.ll);
        const vis = ease(t, tw.from ?? T.rewEnd - 0.3, (tw.from ?? T.rewEnd - 0.3) + 0.4) * (1 - todayK * 0.6) * (1 - recapK);
        if (x < 20 || x > W - 20 || y < (portrait ? 420 : 190) || y > H - (portrait ? 330 : 170)) return null;
        const quiet = (polOp > 0.5 && realmLive(tw.realm)) || labels.some((l) => l.op > 0.3 && underLabel([x, y], l));
        return <Town key={tw.th} x={x} y={y} th={quiet ? "" : tw.th} k={vis} size={portrait ? 22 : 20} side={tw.side ?? 1} />;
      })}
      <Thread a={S(CM)} b={S(PEGU)} p={ease(t, T.b5 + 0.9, T.b5 + 1.8) * (1 - ease(t, T.r6, T.r6 + 0.3))} t={t} color={COL.BUR} label="ขึ้นกับหงสาวดี" portrait={portrait} />
      <Thread a={S(CM)} b={S(THONBURI)} p={ease(t, T.b6 + 0.8, T.b6 + 1.7) * (1 - ease(t, T.r7, T.r7 + 0.3))} t={t} color={COL.SIAM} label="ขึ้นกับกรุงธนบุรี" portrait={portrait} />
      <SeatPin x={seatPos[0]} y={seatPos[1]} size={portrait ? 34 : 30} color={COL.LANNA} k={seatK} glow={seatGlow} label={seatLabel} labelSize={portrait ? 26 : 24} />

      {/* ------------------------------------------------ chrome */}
      {hookK > 0 && !clean && (
        <div style={{ position: "absolute", left: portrait ? 0 : 1040, right: portrait ? 0 : 60, top: portrait ? 470 : 360, textAlign: "center", opacity: hookK, transform: `scale(${lerp(0.94, 1, easeOut(hookK))})` }}>
          <div style={{ display: "inline-block", fontFamily: F("Prompt"), fontWeight: 800, fontSize: portrait ? 84 : 78, lineHeight: 1.15, color: LQ.cream, textShadow: `0 4px 0 ${LQ.sea}, 0 0 24px rgba(0,0,0,0.8)`, WebkitTextStroke: `2px ${LQ.sea}` }}>
            <span style={{ color: LQ.goldLt }}>ล้านนา</span>เคยกว้างแค่ไหน
          </div>
          <div style={{ marginTop: 10, fontFamily: F("Pridi"), fontWeight: 600, fontSize: portrait ? 36 : 32, color: LQ.cream, textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>ยุครุ่งเรืองที่สุด วางทับแผนที่วันนี้</div>
        </div>
      )}
      <YearBlock t={t} year={year} speed={speed} land={land} hold={hold} ce={ce} isToday={isToday} ui={ui.odo} rewinding={t >= T.hookEnd && t < T.rewEnd} hide={recapK} />
      <EventTrack x={ui.track.x} y={ui.track.y} w={ui.track.w} events={EVENTS} xOf={xOf} head={Math.max(1800, year)} pop={pop} active={activeEv} ribbon={RIBBON} k={1 - recapK} size={ui.track.size} />
      <Legend x={ui.legend.x} y={ui.legend.y} k={ease(t, T.rewEnd, T.rewEnd + 0.5) * (1 - todayK) * (1 - cardK)} color={COL.LANNA} hatch={HATCH.LANNA} size={ui.legend.size} />
      <EvidenceChip x={ui.chip.x} y={ui.chip.y} title="หลักฐานไม่ตรงกัน" text="ตำนานพื้นเมืองเชียงใหม่ว่า พ.ศ. 1824" k={fade(t, T.b1 + 0.4, T.r2, 0.3)} size={portrait ? 1 : 0.95} />
      <EvidenceChip x={ui.chip.x} y={ui.chip.y} title="ลายแรเงา" text="เขตอิทธิพลหรือสนามรบ หลักฐานไม่ตรงกัน" k={fade(t, 19.7, T.card, 0.3)} size={portrait ? 1 : 0.95} />
      <EvidenceChip x={ui.chip.x} y={ui.chip.y} title="ปีแบบไทยเดิม" text="ม.ค. ค.ศ. 1775 ยังนับเป็น พ.ศ. 2317" k={fade(t, T.b6 + 0.5, T.r7, 0.3)} size={portrait ? 1 : 0.95} />
      {cap && capIdx >= 0 && cardK <= 0 && <CaptionBar text={cap[2]} k={capK} y={ui.cap.y} W={W} size={ui.cap.size} maxW={ui.cap.maxW} />}
      <AreaPanel
        x={ui.area.x} y={ui.area.y} w={ui.area.w} k={fade(t, T.end + 0.8, T.recap + 0.2, 0.4)} t0={T.end + 1.0} t={t} size={portrait ? 1 : 0.92}
        title="ล้านนายุคทอง เทียบกับวันนี้"
        rows={[
          { label: "ปกครองโดยตรง", km2: OWN_KM2, color: COL.LANNA },
          { label: "รวมเขตอิทธิพล (ไม่แน่นอน)", km2: ALL_KM2, color: COL.LANNA, hatch: HATCH.LANNA },
          { label: "8 จังหวัดภาคเหนือตอนบนวันนี้", km2: NORTH8, color: LQ.paper },
        ]}
        foot={`วันนี้อยู่ใน ${COUNTRIES.length} ประเทศ ${COUNTRIES.join(" ")}`}
      />
      <ChapterCard
        W={W} H={H} k={cardK} t={t} portrait={portrait} kicker="บทที่ 3" title="ใต้ร่มหงสาวดี" years="พ.ศ. 2101 ถึง 2317"
        hook="แต่ยุคทองไม่ได้อยู่ตลอดไป" chapters={["กำเนิด", "ยุคทอง", "ใต้พม่า", "กับสยาม", "วันนี้"]} active={2}
      />
      <RecapGrid
        W={W} H={H} k={recapK} t={t} t0={T.recap + 0.2} title="ทุกยุคในภาพเดียว" cols={portrait ? 3 : 5} viewBox={MINI_VIEW} aspect={MINI_ASPECT} portrait={portrait}
        items={RECAP.map((r, i) => ({ label: r.label === "วันนี้" ? r.label : `พ.ศ. ${r.label}`, sub: r.sub, map: <MiniMap e={r.e} today={r.today} id={`m52mini${i}`} /> }))}
      />
      <Neatline W={W} H={H} />
      <Credits credits={meta.credits} portrait={portrait} color="rgba(244,234,210,0.62)" size={portrait ? 12 : 13} side={34} bottom={30} />
    </AbsoluteFill>
  );
};

function YearBlock({ t, year, speed, land, hold, ce, isToday, ui, rewinding, hide }: {
  t: number; year: number; speed: number; land: number; hold?: (typeof HOLDS)[number]; ce: number; isToday: boolean; ui: { x: number; y: number; size: number; w: number }; rewinding: boolean; hide: number;
}) {
  const k = ease(t, 0.2, 0.7) * (1 - hide);
  return (
    <>
      <YearOdometer x={ui.x} y={ui.y} value={year} speed={speed} land={hold ? land : 0} approx={!!hold?.approx} ce={ce} event={isToday ? undefined : hold?.ev} size={ui.size} k={k} w={ui.w} today={isToday} />
      {rewinding && (
        <div style={{ position: "absolute", left: ui.x + ui.w * 0.62, top: ui.y + ui.size * 0.15, fontFamily: F("Chakra Petch"), fontWeight: 700, fontSize: ui.size * 0.28, color: LQ.goldLt, opacity: 0.6 + 0.4 * Math.sin(t * 20) }}>◀◀</div>
      )}
    </>
  );
}
