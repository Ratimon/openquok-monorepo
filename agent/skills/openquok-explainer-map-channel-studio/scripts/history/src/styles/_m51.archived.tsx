// m51 แนวรบรายวัน (Frontline Every Day): a dark tactical campaign map where the clock tells the story. A date ticker in
// พ.ศ. + ค.ศ. races between key moments and slows into each one; campaign arrows draw themselves on the verb
// (ยกพลขึ้นบก, ข้ามแดน, ตีกระหนาบ, ถอย); red beachheads grow and the blue pocket morphs; Thai unit counters (กองบิน,
// ยุวชนทหาร, ค่าย, ตำรวจ) sit on the places; the simultaneous-clocks device pins one instant on seven beaches; a phase
// rail, a full chapter / re-hook card and a recap card carry the long-form chapter system. Every beat is on-screen text
// for silent autoplay. Story: the Japanese landings of 8 ธ.ค. 2484 and the 33 hours at Prachuap Khiri Khan.
// Data: public/geo/m51.json (tools/bake/m51.ts). Facts, two sources each: src/kit/m51-research.md.
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m51.json";
import { camAt, clamp01, ease, easeOut, eqc, lerp, pathOf, planeTransform, toScreen, useT, type CamKey, type LL, type P2 } from "../kit/core";
import { BeatCaption, ChapterCard, HookCard, Legend, PhaseRail, RecapCard, type Phase } from "../kit/_m51-cards.archived";
import { blobRing, bowed, CampaignArrow, ClockPin, DateTicker, FrontZone, HatchDefs, keyRing, MapTag, Ship, storyClock, TACT, Tally, UnitCounter, type ClockTone, type IconKind, type Side } from "../kit/_m51-front.archived";
import { graticule } from "../kit/ui";
import type { StyleMeta } from "./types";

type Site = { id: string; th: string; short: string; en: string; ll: LL; sea: LL };
const SITES = geo.sites as Site[];
const PB = geo.prachuap;
const EPOCH = Date.UTC(1941, 11, 7); // 7 ธ.ค. 2484, 00.00 น. (Thai local time, read back with UTC getters)
const T_DEAD = 42; // Thai dead at Prachuap: TH Wikipedia + Khaosod English (38 + 1 + 1 + 2)
const HOURS = 33; // 03.00 on the 8th to ~12.35 on the 9th (Khaosod "33 hours"; TH Wikipedia times)

export const meta: StyleMeta = {
  id: "m51",
  nameEn: "Frontline Every Day",
  desc: "แผนที่ยุทธการโทนมืด แดงปะทะน้ำเงิน ตัวนับวันเวลา พ.ศ. และ ค.ศ. เร่งผ่านช่วงเงียบแล้วช้าลงตรงวันสำคัญ ลูกศรทัพลากเองตามคำกริยา หมุดนาฬิกาหลายจุดเวลาเดียวกัน อ่านรู้เรื่องแม้ปิดเสียง เหมาะกับสงครามและศึกในประวัติศาสตร์ไทย",
  niches: ["ประวัติศาสตร์สงคราม", "ประวัติศาสตร์ไทย", "สารคดีสั้นสายแผนที่", "คลิปยาวแบ่งภาค"],
  palette: [TACT.sea, TACT.red, TACT.blue, TACT.amber, TACT.land, TACT.ink],
  story: `8 ธ.ค. 2484 ญี่ปุ่นเข้าไทย 8 ทางในคืนเดียว ขึ้นบก 7 หาดกับข้ามแดนทางบกที่อรัญประเทศ ราวเที่ยงรัฐบาลสั่งหยุดยิง แต่ที่ประจวบฯ กองบินน้อยที่ 5 ยังสู้ต่อราว ${HOURS} ชั่วโมง จนคำสั่งหยุดยิงมาถึงเที่ยงวันที่ 9 ธ.ค. 2484`,
  credits: [
    "แผนที่: Natural Earth (สาธารณสมบัติ) · ประจวบฯ: © OpenStreetMap contributors (ODbL)",
    "ที่มา: Khaosod English 2561 · The States Times 2565 · The Standard 2566 · ศอ.บต. · Wikipedia ไทย/อังกฤษ",
    "หัวหาด แนวรบ เส้นทางเรือ เป็นแผนภาพโดยประมาณ · เวลาไทย",
  ],
  poster: 560,
  seconds: 38,
  tag: "ใหม่: แผนที่ประวัติศาสตร์",
};

// ---------------------------------------------------------------- static geometry (plane units, 1 deg ~ 1745)
const proj = eqc(100.5, 10, 100000);
const path = pathOf(proj);
const mp = (p: unknown) => path({ type: "MultiPolygon", coordinates: p as LL[][][] }) ?? "";
const LAND = mp(geo.land);
const THA = mp(geo.countries.tha), BUR = mp(geo.countries.bur), MAL = mp(geo.countries.mal), IND = mp(geo.countries.ind);
const GRID1 = path(graticule(1, [94, -1, 112, 23])) ?? "";
const GRID5 = path(graticule(5, [90, -5, 115, 25])) ?? "";
const P_LAND = mp([...PB.mainland, ...PB.islands]);
const P_GRID = path(graticule(0.01, PB.bbox as [number, number, number, number])) ?? "";
const P_RAIL = path({ type: "MultiLineString", coordinates: PB.rail as LL[][] }) ?? "";
const P_RUNWAY = path({ type: "MultiLineString", coordinates: PB.runway as LL[][] }) ?? "";
const ringD = (r: LL[]) => path({ type: "Polygon", coordinates: [[...r, r[0]].reverse()] }) ?? "";

// ---------------------------------------------------------------- timing (scene seconds)
// story clock anchors [second, minutes after 7 ธ.ค. 00.00]: races between, slows into each key moment
const CLOCK: [number, number][] = [
  [0, 1320], // 7 ธ.ค. 22.00
  [2.8, 1335],
  [5.4, 1560], // 8 ธ.ค. 02.00 landings begin (The States Times)
  [7.9, 1620], // 03.00 Prachuap (TH/EN Wikipedia)
  [9.2, 1626],
  [11.2, 1770], // 05.30 dawn, the land route
  [15.2, 2100], // 11.00
  [16.6, 2160], // 12.00 ceasefire (ราว)
  [22.4, 2160], // hold through the chapter card
  [24.2, 2460], // 17.00
  [26.0, 2880], // 9 ธ.ค. 00.00
  [27.8, 3480], // 10.00
  [29.4, 3635], // 12.35 the order reaches Wing 5 (TH Wikipedia)
];
const HOT: [number, number][] = [[7.1, 9.4], [15.9, 20.3], [28.6, 31.2]];
const T_LAND0 = 5.6, T_ARAN = 8.3, T_DEF = 11.1, T_CEASE = 16.3, T_CLOCKS = 17.0, T_CARD = 20.3, T_ZOOM = 22.8;
const T_PINCER = 25.5, T_RETREAT = 26.7, T_ORDER = 28.1, T_PAY = 31.4, T_COST = 33.4, T_RECAP = 35.6;
const PHASES: Phase[] = [
  { n: "1", th: "ขึ้นบก", a: 0 },
  { n: "2", th: "หยุดยิง", a: T_CEASE },
  { n: "3", th: "ประจวบฯ", a: T_CARD },
  { n: "4", th: "สรุป", a: T_PAY },
];
const BEATS: [number, number, string][] = [
  [3.0, 5.4, "คืน ==7 ธ.ค. 2484==\nกองเรือญี่ปุ่นแยกเป็น **7 สาย**"],
  [5.4, T_ARAN, "**ยกพลขึ้นบก** 7 หาด\nตั้งแต่ราว ==02.00 น.=="],
  [T_ARAN, T_DEF, "อีกทาง **ข้ามแดน**ทางบก\nที่อรัญประเทศ"],
  [T_DEF, 13.7, "__ทหาร ตำรวจ ยุวชนทหาร__\nสู้กลับหลายจุด"],
  [13.7, T_CEASE, "บางปู ขึ้นบกได้\nโดยไม่มีการปะทะ"],
  [T_CEASE, 18.5, "ราว==เที่ยง== 8 ธ.ค.\nรัฐบาลสั่ง__หยุดยิง__"],
  [18.5, T_CARD, "==เวลาเดียวกัน==\nแต่ละหาดไม่เหมือนกัน"],
  [T_ZOOM, T_PINCER, "__กองบินน้อยที่ 5__\nยังไม่ได้รับคำสั่ง\nยันไว้ข้ามคืน"],
  [T_PINCER, T_ORDER, "ญี่ปุ่น**ตีกระหนาบ** 2 ด้าน\nไทยต้อง__ถอย__\nไปเชิงเขาล้อมหมวก"],
  [T_ORDER, T_PAY, "==9 ธ.ค. 12.35 น.==\nคำสั่งหยุดยิงมาถึง"],
  [T_PAY, T_COST, "ญี่ปุ่นขอ**ทางผ่าน**\nไปมลายูและพม่า"],
  [T_COST, T_RECAP, `ที่ประจวบฯ\nฝ่ายไทยเสียชีวิต **${T_DEAD} คน**\nตามหลักฐานที่มี`],
];

// per-site staging: landing second, beachhead radius (km, schematic), defenders, label/clock offsets (px), status at noon
type Stage = { land: number; r: number; side: Side; icons: IconKind[]; unit: string; tag: [number, number, "left" | "right"]; clock: [number, number]; status: string; tone: ClockTone };
const STAGE: Record<string, Stage> = {
  nakhon: { land: T_LAND0, r: 18, side: "th", icons: ["camp", "infantry"], unit: "ค่ายวชิราวุธ", tag: [-26, 0, "right"], clock: [96, 4], status: "หยุดยิง", tone: "stop" },
  songkhla: { land: T_LAND0 + 0.3, r: 28, side: "th", icons: ["infantry"], unit: "ทหาร", tag: [-30, 0, "right"], clock: [40, -90], status: "หยุดยิง", tone: "stop" },
  pattani: { land: T_LAND0 + 0.6, r: 18, side: "th", icons: ["infantry", "youth", "police"], unit: "ทหาร ตำรวจ ยุวชนทหาร", tag: [-10, 56, "left"], clock: [110, -52], status: "หยุดยิง", tone: "stop" },
  bangpu: { land: T_LAND0 + 0.9, r: 14, side: "gray", icons: ["police"], unit: "ตำรวจ ไม่ปะทะ", tag: [-26, -4, "right"], clock: [-70, 62], status: "ไม่ปะทะ", tone: "calm" },
  chumphon: { land: T_LAND0 + 1.2, r: 14, side: "th", icons: ["youth", "infantry"], unit: "ยุวชนทหาร ทหาร ตำรวจ", tag: [-26, 0, "right"], clock: [100, 0], status: "รอคำสั่ง", tone: "late" },
  bandon: { land: T_LAND0 + 1.5, r: 12, side: "th", icons: ["police"], unit: "ตำรวจ พลเรือน", tag: [-26, 0, "right"], clock: [96, -14], status: "รอคำสั่ง", tone: "late" },
  prachuap: { land: T_LAND0 + 1.9, r: 10, side: "th", icons: ["air", "police"], unit: "กองบินน้อยที่ 5 ตำรวจ", tag: [-26, 0, "right"], clock: [104, 0], status: "ยังรบ", tone: "fight" },
};
const ORDER = Object.keys(STAGE);

// Prachuap close-up fronts (schematic): Japanese zones from the town beach and Ao Manao, the Thai pocket shrinking to
// the foot of เขาล้อมหมวก
const LOM: LL = PB.lomMuak as LL;
const POCKET = (t: number) =>
  keyRing(
    [
      [T_ZOOM, blobRing([99.8025, 11.7875], 1.45, 3, t, 36, 0.1)],
      [T_PINCER + 0.6, blobRing([99.805, 11.787], 1.05, 3, t, 36, 0.1)],
      [T_RETREAT + 1.0, blobRing([LOM[0] - 0.0045, LOM[1] + 0.0005], 0.55, 3, t, 36, 0.12)],
    ],
    t,
  );
const RED_TOWN = (t: number) => keyRing([[T_ZOOM, blobRing([99.797, 11.807], 1.2, 5, t)], [T_RETREAT + 1.0, blobRing([99.799, 11.799], 1.9, 5, t)]], t);
const RED_MANAO = (t: number) => keyRing([[T_ZOOM, blobRing([99.8035, 11.772], 0.9, 7, t)], [T_RETREAT + 1.0, blobRing([99.804, 11.778], 1.5, 7, t)]], t);

export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const sc = portrait ? 1.1 : 0.9;
  // map frame: 16:9 keeps a war-room panel on the left, so the map centre moves right; 9:16 lifts it above captions
  const dx = portrait ? 0 : 280, dy = portrait ? -60 : 0;
  const OV: LL = portrait ? [100.3, 10.2] : [100.6, 10.2];
  const ovSpan = portrait ? 7.6 : 9.2;
  const PR: LL = [99.8035, 11.7885];
  const KEYS: CamKey[] = [
    { t: 0, at: [OV[0] + 0.3, OV[1] + 0.2], span: ovSpan * 1.08 },
    { t: 0.2, at: OV, span: ovSpan, d: 5 },
    { t: T_CARD + 0.4, at: PR, span: portrait ? 0.075 : 0.062, d: 2.2, fly: true },
    { t: T_ZOOM + 0.4, at: PR, span: portrait ? 0.068 : 0.056, d: 6 },
    { t: T_PAY, at: portrait ? [100.5, 10.6] : [100.6, 10.9], span: portrait ? 11.2 : 11.6, d: 2.2, fly: true },
  ];
  const cam = camAt(KEYS, t, proj, W, H);
  const S = (ll: LL): P2 => {
    const p = toScreen(cam, proj(ll) as P2, W, H);
    return [p[0] + dx, p[1] + dy];
  };
  const zoomed = cam.k > 0.12; // close-up layers (Prachuap) take over from the region layers
  const near = clamp01((Math.log(cam.k) - Math.log(0.05)) / (Math.log(0.3) - Math.log(0.05)));
  const far = 1 - near;
  const { min, rate } = storyClock(CLOCK, t);
  const hot = Math.max(...HOT.map(([a, b]) => Math.min(ease(t, a, a + 0.3), 1 - ease(t, b - 0.3, b))));
  const out = (a: number, b: number, r = 0.35) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

  // overview story state
  const regionK = far * (1 - ease(t, T_RECAP, T_RECAP + 0.5) * 0.4);
  const landed = ORDER.filter((id) => t >= STAGE[id].land + 0.7).length;
  const aranP = ease(t, T_ARAN + 0.2, T_ARAN + 1.6);
  const clocksK = out(T_CLOCKS, T_CARD + 0.2);
  const ceased = ease(t, T_CEASE + 0.3, T_CEASE + 1.0);
  const fightHours = Math.min(HOURS, Math.max(0, (min - 1620) / 60));
  const pay = ease(t, T_PAY + 0.6, T_PAY + 2.0);

  const panelW = 520;
  const tickerW = portrait ? W - 80 : panelW;
  const capSize = portrait ? 56 : 44;

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 60% 45%, ${TACT.sea2} 0%, ${TACT.sea} 70%)`, overflow: "hidden" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="m51-land">
            <path d={zoomed ? P_LAND : LAND} />
          </clipPath>
        </defs>
        <g transform={`translate(${dx} ${dy}) ${planeTransform(cam, W, H)}`}>
          <HatchDefs k={cam.k} />
          {/* tactical grid: 1 and 5 degree lines far out, 0.01 degree (~1 km) lines in the close-up */}
          <path d={GRID1} fill="none" stroke={TACT.grid} strokeWidth={1} opacity={far} vectorEffect="non-scaling-stroke" />
          <path d={GRID5} fill="none" stroke={TACT.gridMajor} strokeWidth={1.6} opacity={far} vectorEffect="non-scaling-stroke" />
          {/* region land: 1941 groupings, borders are today's lines (reference only, see legend) */}
          <g opacity={far}>
            <path d={LAND} fill={TACT.land} />
            <path d={BUR} fill={TACT.neutral} />
            <path d={BUR} fill="url(#m51-hg)" />
            <path d={MAL} fill={TACT.neutral} />
            <path d={MAL} fill="url(#m51-hg)" />
            <path d={IND} fill="#2A1416" />
            <path d={IND} fill="url(#m51-hi)" />
            <path d={THA} fill={TACT.blue} fillOpacity={0.2} />
            <path d={LAND} fill="none" stroke={TACT.coast} strokeWidth={1.4} strokeOpacity={0.8} vectorEffect="non-scaling-stroke" />
            <path d={BUR + MAL + IND} fill="none" stroke={TACT.landEdge} strokeWidth={1.2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
            <path d={THA} fill="none" stroke={TACT.blueEdge} strokeWidth={2} strokeOpacity={0.75} strokeDasharray="7 4" vectorEffect="non-scaling-stroke" />
          </g>
          {/* close-up land (OSM) */}
          <g opacity={near}>
            <path d={P_GRID} fill="none" stroke={TACT.grid} strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <path d={P_LAND} fill={TACT.land} />
            <path d={P_LAND} fill={TACT.blue} fillOpacity={0.1} />
            <path d={P_LAND} fill="none" stroke={TACT.coast} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <path d={P_RAIL} fill="none" stroke="#6E7F92" strokeWidth={2.5} strokeDasharray="10 5" vectorEffect="non-scaling-stroke" />
            <path d={P_RUNWAY} fill="none" stroke="#B9C6D3" strokeWidth={7} strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />
          </g>
          {/* fronts */}
          <g clipPath="url(#m51-land)">
            {!zoomed &&
              SITES.map((s) => {
                const st = STAGE[s.id];
                const g = ease(t, st.land + 0.6, T_CEASE + 0.6, easeOut);
                if (g <= 0) return null;
                return <FrontZone key={s.id} d={ringD(blobRing(s.ll, st.r * 1.25 * lerp(0.25, 1, g), ORDER.indexOf(s.id) + 1, t))} side="jp" t={t} op={Math.min(1, g * 3) * far} edge={1 - 0.6 * ceased} />;
              })}
            {zoomed && (
              <>
                <FrontZone d={ringD(blobRing([LOM[0] - 0.006, 11.788], 2.6, 9, t))} side="jp" t={t} op={ease(t, T_RETREAT + 0.4, T_RETREAT + 1.2) * 0.8 * near} edge={0.5} />
                <FrontZone d={ringD(RED_TOWN(t))} side="jp" t={t} op={near} />
                <FrontZone d={ringD(RED_MANAO(t))} side="jp" t={t} op={near} />
                <FrontZone d={ringD(POCKET(t))} side="th" t={t} op={near} />
              </>
            )}
          </g>
        </g>
      </svg>

      {/* screen-space layer: convoy tracks, ships, campaign arrows */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {!zoomed &&
          SITES.map((s) => {
            const st = STAGE[s.id];
            const from = S(geo.convoyFrom as LL), to = S(s.sea);
            const p = ease(t, 2.9 + ORDER.indexOf(s.id) * 0.12, 5.3 + ORDER.indexOf(s.id) * 0.06, (x) => x);
            const pos: P2 = [lerp(from[0], to[0], p), lerp(from[1], to[1], p)];
            const arrowP = ease(t, st.land, st.land + 0.7, easeOut);
            const fade = 1 - 0.65 * clocksK - pay * 0.5;
            return (
              <g key={s.id} opacity={regionK}>
                <path d={`M${from[0]} ${from[1]}L${pos[0]} ${pos[1]}`} stroke={TACT.red} strokeOpacity={0.5 * (1 - ease(t, 9, 11))} strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" />
                <Ship x={pos[0]} y={pos[1]} dir={Math.atan2(to[1] - from[1], to[0] - from[0])} size={portrait ? 40 : 34} k={ease(t, 2.9, 3.4) * (1 - 0.5 * ceased)} />
                <CampaignArrow pts={bowed(to, S(s.ll), 14)} p={arrowP} color={TACT.red} w={sc * 0.8} op={fade} />
              </g>
            );
          })}
        {!zoomed && <CampaignArrow pts={(geo.landRoute as LL[]).map(S)} p={aranP} color={TACT.red} w={sc * 0.85} op={regionK * (1 - 0.65 * clocksK - pay * 0.5)} />}
        {/* onward: passage to British Malaya and Burma (schematic) */}
        <CampaignArrow pts={(geo.toMalaya as LL[]).map(S)} p={pay} color={TACT.red} w={sc} dashed op={far} />
        <CampaignArrow pts={(geo.toBurma as LL[]).map(S)} p={ease(t, T_PAY + 1.0, T_PAY + 2.4)} color={TACT.red} w={sc} dashed op={far} />
        {/* Prachuap close-up: ships offshore, the pincer and the retreat */}
        {zoomed && (
          <>
            {([[99.842, 11.803], [99.85, 11.79], [99.838, 11.768]] as LL[]).map((ll, i) => {
              const p = S(ll);
              return <Ship key={i} x={p[0]} y={p[1]} dir={Math.PI} size={portrait ? 46 : 40} k={near} />;
            })}
            <CampaignArrow pts={[S([99.7975, 11.8075]), S([99.7985, 11.799]), S([99.8005, 11.7925])]} p={ease(t, T_PINCER + 0.2, T_PINCER + 1.0, easeOut)} color={TACT.red} w={sc * 1.05} />
            <CampaignArrow pts={[S([99.8045, 11.7705]), S([99.8035, 11.776]), S([99.803, 11.7815])]} p={ease(t, T_PINCER + 0.4, T_PINCER + 1.2, easeOut)} color={TACT.red} w={sc * 1.05} />
            <CampaignArrow pts={[S([99.8, 11.787]), S([99.806, 11.7885]), S([LOM[0] - 0.004, LOM[1] + 0.0008])]} p={ease(t, T_RETREAT + 0.1, T_RETREAT + 1.0, easeOut)} color={TACT.blue} w={sc * 0.95} />
          </>
        )}
      </svg>

      {/* region labels */}
      {!zoomed && (
        <>
          <MapTag {...xy(S([101.9, 12.85]))} th="ประเทศไทย" sub="พ.ศ. 2484" color={TACT.blueText} size={sc * 1.15} spacing={2} k={regionK} />
          <MapTag {...xy(S([98.55, 12.75]))} th="พม่า" sub="อาณานิคมอังกฤษ" color={TACT.neutralText} size={sc} k={regionK} />
          <MapTag x={portrait ? W - 24 : S([104.3, 12.9])[0]} y={S([104.3, portrait ? 11.4 : 12.9])[1]} th="อินโดจีน" sub="อาณานิคมฝรั่งเศส มีทัพญี่ปุ่นประจำ" color={TACT.redText} size={sc} k={regionK} anchor={portrait ? "right" : "center"} />
          <MapTag {...xy(S([101.75, 5.75]))} th="มลายู (อังกฤษ)" color={TACT.neutralText} size={sc} k={regionK * Math.max(pay, portrait ? 0 : 1)} />
          <MapTag {...xy(S([98.15, 15.55]))} th="สู่พม่า" color={TACT.redText} size={sc * 0.95} k={ease(t, T_PAY + 2.0, T_PAY + 2.4) * far} />
          <MapTag {...xy(S([100.4, 5.95]))} th="สู่มลายู" color={TACT.redText} size={sc * 0.95} k={ease(t, T_PAY + 1.6, T_PAY + 2.0) * far} anchor="right" />
          {(() => {
            const a = S(geo.places.aran as LL);
            return <MapTag x={a[0]} y={a[1] + 30 * sc} th="อรัญประเทศ" sub="ทางบกจากอินโดจีน" color={TACT.redText} size={sc * 0.9} k={out(T_ARAN + 0.8, T_CLOCKS) * regionK} />;
          })()}
        </>
      )}

      {/* the eight ways in: site tags become unit counters, then clock pins at the shared instant */}
      {!zoomed &&
        SITES.map((s) => {
          const st = STAGE[s.id];
          const b = S(s.ll);
          const tagK = ease(t, st.land + 0.5, st.land + 0.9, easeOut) * regionK;
          const unitOn = t >= T_DEF + ORDER.indexOf(s.id) * 0.18;
          const stopped = st.tone === "stop" || st.tone === "calm";
          const fight = unitOn ? (st.tone === "fight" ? 0.6 + 0.4 * Math.sin(t * 6) : (0.5 + 0.5 * Math.sin(t * 5 + ORDER.indexOf(s.id))) * (1 - ceased * (stopped ? 1 : 0.4))) : 0;
          const cp = S(s.ll);
          return (
            <div key={s.id}>
              <UnitCounter x={b[0] + st.tag[0] * sc} y={b[1] + st.tag[1] * sc} side={unitOn ? st.side : "gray"} icons={unitOn ? st.icons : []} name={s.short} unit={unitOn ? st.unit : undefined} k={tagK * (1 - 0.3 * pay)} size={sc * 0.85} anchor={st.tag[2]} pulse={fight * 0.8} dim={stopped ? ceased * 0.7 : 0} value={s.id === "prachuap" && t > T_CEASE ? `${Math.floor(fightHours)} ชม.` : undefined} />
              <ClockPin x={cp[0] + st.clock[0] * sc} y={cp[1] + st.clock[1] * sc} min={min} place={s.short} status={st.status} tone={st.tone} k={ease(t, T_CLOCKS + ORDER.indexOf(s.id) * 0.12, T_CLOCKS + 0.4 + ORDER.indexOf(s.id) * 0.12, easeOut) * clocksK} size={sc * 0.95} t={t} />
            </div>
          );
        })}

      {/* Prachuap close-up labels and counters */}
      {zoomed && (
        <>
          <MapTag {...xy(S(PB.town as LL))} th="ตัวเมืองประจวบฯ" sub="ญี่ปุ่นยึดได้ตั้งแต่เช้าวันแรก" color={TACT.redText} size={sc} k={near} />
          <MapTag {...xy(S([LOM[0] + 0.0035, LOM[1] + 0.0016]))} th="▲ เขาล้อมหมวก" color={TACT.ink} size={sc * 0.95} k={near} anchor="left" />
          <MapTag {...xy(S([99.817, 11.801]))} th="อ่าวประจวบ" color="#6F98BC" size={sc * 0.9} spacing={3} k={near} />
          <MapTag {...xy(S([99.811, 11.771]))} th="อ่าวมะนาว" color="#6F98BC" size={sc * 0.9} spacing={3} k={near} />
          {(() => {
            const ring = POCKET(t);
            const p = S([ring.reduce((a, q) => a + q[0], 0) / ring.length, ring.reduce((a, q) => a + q[1], 0) / ring.length]);
            return <UnitCounter x={p[0] - 30 * sc} y={p[1] + 96 * sc} side="th" icons={["air"]} name="กองบินน้อยที่ 5" unit="สนามบิน ยังสู้" k={near * ease(t, T_ZOOM - 0.2, T_ZOOM + 0.3)} size={sc} anchor="center" pulse={t < T_ORDER + 0.5 ? 0.6 + 0.4 * Math.sin(t * 6) : 0} dim={ease(t, T_ORDER + 0.6, T_ORDER + 1.2) * 0.5} />;
          })()}
          <MapTag {...xy(S([99.787, 11.776]))} th="แผนภาพโดยประมาณ" color={TACT.dim} size={sc * 0.7} k={near} />
        </>
      )}

      {/* tactical grid labels: parallels on the right edge, meridians along the bottom (16:9) */}
      {(() => {
        const lats = zoomed ? Array.from({ length: 19 }, (_, i) => 11.7 + i * 0.01) : Array.from({ length: 12 }, (_, i) => i * 2);
        const lons = zoomed ? Array.from({ length: 21 }, (_, i) => 99.7 + i * 0.01) : Array.from({ length: 10 }, (_, i) => 92 + i * 2);
        const top = portrait ? 470 : 20, bottom = portrait ? H - 500 : H - 40;
        const label = (v: number, ax: string) => `${zoomed ? v.toFixed(2) : v}°${ax}`;
        const style = { position: "absolute", fontFamily: "Chakra Petch, sans-serif", fontWeight: 700, fontSize: portrait ? 18 : 15, color: "#3F6D93", letterSpacing: 1 } as const;
        return (
          <>
            {lats.map((v) => {
              const y = S([100, v])[1];
              return y > top && y < bottom ? <div key={`a${v}`} style={{ ...style, right: 12, top: y - 10 }}>{label(v, "N")}</div> : null;
            })}
            {!portrait &&
              lons.map((v) => {
                const x = S([v, 10])[0];
                return x > panelW + 120 && x < W - 90 ? <div key={`o${v}`} style={{ ...style, left: x + 4, bottom: 10 }}>{label(v, "E")}</div> : null;
              })}
          </>
        );
      })()}
      {/* tactical screen: static scanlines + vignette (static on purpose: animated grain eats bitrate) */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 58% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, rgba(160,200,255,0.03) 0 1px, rgba(0,0,0,0) 1px 3px)" }} />

      {/* war-room panel (16:9 left column) / top stack (9:16) */}
      {!portrait && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: panelW + 60, background: "linear-gradient(90deg, rgba(5,9,15,0.96) 80%, rgba(5,9,15,0))" }} />}
      <DateTicker x={40} y={portrait ? 50 : 34} w={tickerW} size={portrait ? 1.3 : undefined} epoch={EPOCH} min={min} rate={rate} hot={hot} k={ease(t, 0.1, 0.5)} />
      <PhaseRail phases={PHASES} t={t} x={40} y={portrait ? 326 : 262} w={tickerW} size={portrait ? 1.25 : 1} k={ease(t, 0.3, 0.7)} />
      {(() => {
        // 9:16 keeps the tallies top-right (over Indochina, clear of the beaches and the Burma arrow)
        const tx = portrait ? W - 40 : 40, ty = portrait ? 392 : 318, gap = portrait ? 80 : 70, al = portrait ? "right" : "left";
        return (
          <>
            <Tally x={tx} y={ty} label="ทางเข้าไทย" value={`${landed + (aranP > 0.95 ? 1 : 0)}`} unit="/ 8" k={out(5.6, T_CARD) * ease(t, 5.6, 6.0)} size={sc} align={al} />
            <Tally x={tx} y={ty} label="ประจวบฯ ยืนหยัด" value={`${Math.floor(fightHours)}`} unit="ชม." side="th" k={out(T_ZOOM, T_RECAP)} size={sc} align={al} />
            <Tally x={tx} y={ty + gap} label="ฝ่ายไทยเสียชีวิต ที่ประจวบฯ" value={`${Math.round(T_DEAD * ease(t, T_COST, T_COST + 1.2, easeOut))}`} unit="คน" side="jp" k={out(T_COST, T_RECAP)} size={sc} align={al} />
          </>
        );
      })()}
      <BeatCaption t={t} beats={BEATS} x={portrait ? W / 2 : 40 + panelW / 2} y={portrait ? undefined : 470} bottom={portrait ? 268 : undefined} w={portrait ? W - 60 : panelW} size={capSize} />
      <Legend x={portrait ? 30 : 40} y={portrait ? H - 250 : H - 236} w={portrait ? W - 60 : panelW} size={portrait ? 1.05 : 0.95} k={ease(t, 3, 3.5) * (1 - ease(t, T_RECAP, T_RECAP + 0.4))} items={[{ color: TACT.red, th: "ฝ่ายญี่ปุ่น" }, { color: TACT.blue, th: "ฝ่ายไทย" }, { color: TACT.red, hatch: true, th: "หัวหาด แผนภาพ" }, { color: "#8A9480", hatch: true, th: "อาณานิคม" }]} note="เส้นแดนเป็นแนวปัจจุบัน ใช้อ้างอิงตำแหน่ง ด้านตะวันออกปี 2484 ต่างจากนี้" />
      <HookCard t={t} a={0} b={2.9} kicker="8 ธ.ค. 2484 · ค.ศ. 1941" lines={["ญี่ปุ่นบุกไทย", "**8 ทาง** ในคืนเดียว"]} W={W} H={H} portrait={portrait} />
      <ChapterCard t={t} a={T_CARD} b={T_ZOOM} n="ภาค 3" title={portrait ? "หนึ่งวัน\nที่ประจวบฯ" : "หนึ่งวันที่ประจวบฯ"} kicker="แต่คำสั่งหยุดยิง ยังไปไม่ถึงที่นี่" stamp="8 ธ.ค. 2484 · 12.00 น." min={2160} W={W} H={H} portrait={portrait} />
      <RecapCard t={t} a={T_RECAP} title="วันที่ญี่ปุ่นบุกไทย" rows={[{ icon: "navy", side: "jp", text: "ขึ้นบก 7 หาด ข้ามแดนทางบก 1 ทาง" }, { icon: "police", side: "gray", text: "ราวเที่ยง รัฐบาลสั่งหยุดยิง" }, { icon: "air", side: "th", text: `ประจวบฯ สู้ต่อราว ${HOURS} ชั่วโมง` }]} ask="บ้านคุณใกล้หาดไหนที่สุด?" W={W} H={H} portrait={portrait} />
      <div style={{ position: "absolute", left: portrait ? 30 : 40, right: portrait ? 30 : undefined, width: portrait ? undefined : panelW, bottom: 14, fontFamily: "Sarabun, sans-serif", fontSize: portrait ? 15 : 14, lineHeight: 1.35, color: "rgba(200,212,224,0.62)", textAlign: "left" }}>
        {meta.credits.map((c) => (
          <div key={c}>{c}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** {x, y} props from a screen point. */
function xy(p: P2) {
  return { x: p[0], y: p[1] };
}
