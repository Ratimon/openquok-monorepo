// Demo on-screen copy: channel replaces with their language via a copied style file.
// m55 Then-over-Now Peel: the lower Central Plain as two layers of the same place, a hand-tinted old
// survey sheet over today's satellite view. The sheet unrolls on “8,400 years ago”, the old Gulf reaches U Thong and Ang
// Thong, then walks south through dated evidence pins (a drill core, the giant-oyster bed of Wat Chedi Hoi, the Am
// Phaeng whale seen through a torn peek hole onto today). After the chapter card the Dvaravati-era coast sits near
// south Bangkok, the sheet peels back on “today”, and every lost coastline stays in glowing red ink over the
// satellite while the loss counter totals the retreat; the twist zooms to Bang Khun Thian, where the sea is
// taking land back. Sources: src/kit/m55-research.md. Geometry and distances: tools/bake/m55.ts.
import { AbsoluteFill, staticFile } from "remotion";
import geo from "../../public/geo/m55.json";
import { useClean } from "../kit/clean";
import { camAt, ease, easeOut, eqc, lerp, lineD, planeTransform, toScreen, useT, type CamKey, type LL, type P2 } from "../kit/core";
import {
  Caption, ChapterCard, CreditStrip, EvidencePin, FONT, Graticule, HomePin, HookTitle, LossCounter, LostBand, Note, NowLabel, NOW, OLD,
  OldLabel, OldWater, PeekRim, PeelCurl, RecapCard, RedInk, Ruler, ScaleBar, SurveyTicker, TownDot, peelGeom, sheetClipD, span, type Cap,
  type TickStop,
} from "../kit/m55-survey";
import { SAT_CREDIT } from "../kit/satellite";
import { CREDIT, SvgImage } from "../kit/ui";
import type { StyleMeta } from "./types";

export const meta: StyleMeta = {
  id: "m55",
  nameEn: "Then-over-Now Peel",
  desc: "Hand-tinted old survey sheet over the same place in satellite view; peel layers on cue; lost coastlines glow red with a kilometre counter, a home pin, and map year labels.",
  niches: ["Local history", "Geography and geology", "Cities, floods, and coasts", "Place documentaries"],
  palette: [OLD.paper, OLD.sea, "#3E6B3A", OLD.red, OLD.mangrove, OLD.ink, NOW.accent],
  story: "About 8,400 years ago the sea reached U Thong and Ang Thong, then retreated south more than 120 km; today the sea is eroding the coast at Bang Khun Thian.",
  credits: [
    SAT_CREDIT.weld,
    SAT_CREDIT.bmng,
    "Today's shorelines and rivers: © OpenStreetMap contributors (ODbL)",
    "Elevation: SRTM / GMTED2010 / ETOPO1 via Terrain Tiles (AWS Open Data)",
    "Ancient coastlines approximate: Chutchor, Hutangkura (2014), Tanabe et al. (2003)",
  ],
  poster: 939,
  seconds: 40,
  tag: "New: history map",
};

// ---------------------------------------------------------------- geometry
type Pt = [number, number];
const [W0, S0, E0, N0] = geo.bbox as [number, number, number, number];
const proj = eqc(100.475, 13.975);
const P = (ll: LL) => proj(ll) as P2;
const ringsD = (rs: number[][][]) => rs.map((r) => lineD((r as Pt[]).map(P)) + "Z").join("");
const OLD_SEA = ringsD(geo.oldSea);
const OLD_COAST = geo.oldCoast.map((l) => lineD((l as Pt[]).map(P))).join("");
const OLD_COAST_LL = geo.oldCoast as Pt[][];
const COAST = geo.coast.map((l) => lineD((l as Pt[]).map(P))).join("");
const RIVERS = geo.rivers.map((r, i) => ({ main: i === 1 || i === 3, d: r.l.map((l) => lineD((l as Pt[]).map(P))).join("") }));
const GRAT = [
  ...Array.from({ length: 9 }, (_, i) => [[99.5 + i * 0.25, S0], [99.5 + i * 0.25, N0]]),
  ...Array.from({ length: 9 }, (_, i) => [[W0, 13.0 + i * 0.25], [E0, 13.0 + i * 0.25]]),
]
  .map((l) => lineD((l as Pt[]).map(P)))
  .join("");
const STAGE_LINES = geo.stages.map((s) => s.line as Pt[]);
const TOP: Pt[] = STAGE_LINES[0].map(([lon]) => [lon, N0 + 0.5]);
const LINES = [TOP, ...STAGE_LINES];
const INK_LL = geo.stages.map((s) => s.ink as Pt[][]);
const AGO = ["8,400", "6,400", "4,200", "2,500", "1,500"];
const PL = geo.places as unknown as Record<string, Pt>;
const M = geo.measures;
const imgBox = (b: number[]) => {
  const a = P([b[0], b[3]]), c = P([b[2], b[1]]);
  return { x: a[0], y: a[1], width: c[0] - a[0], height: c[1] - a[1] };
};
/** Plane units per km (eqc scale 1000 = 1000 units per radian). */
const UPK = 1000 / 6371.0088;

// ---------------------------------------------------------------- timing (scene seconds)
const UNROLL = 4.5; // "8,400 years ago": the old sheet rolls out over today
const INK_MAX = 6.8; // the maximum coast draws in red
const PEEK = 17.2; // Ban Phaeo peek: a torn hole opens onto today's fields
const CH_A = 21.2, CH_B = 24.6; // chapter card / re-hook
const PEEL = 30.6; // peel on "today": the sheet peels away, red ink stays
const BKT = 33.4; // zoom to Bang Khun Thian
const RECAP = 36.8;
/** Shoreline morph: 0 = Holocene maximum, 1..4 = stages s1..s4 (6,400 / 4,200 / 2,500 / 1,500 years ago). */
const U_AT_WHALE = 2 + (4200 - 3380) / (4200 - 2500);
const uAt = (t: number) => lerp(0, 1, ease(t, 10.2, 12.0)) + lerp(0, U_AT_WHALE - 1, ease(t, 15.6, 16.6)) + lerp(0, 4 - U_AT_WHALE, ease(t, 21.8, 24.2));

const CAPS: Cap[] = [
  { a: 0.2, b: 2.0, text: "If your home is in central Bangkok", hl: [["your home", 0.6]] },
  { a: 2.0, b: 3.9, text: "This spot used to be sea", hl: [["sea", 2.6]] },
  { a: 3.9, b: 6.6, text: "Rewind about 8,400 years", hl: [["8,400", 4.6]] },
  { a: 6.6, b: 9.6, text: "The sea reached U Thong and Ang Thong", hl: [["U Thong", 7.2], ["Ang Thong", 8.1]] },
  { a: 9.6, b: 12.6, text: "Then the sea slowly retreated south", hl: [["retreated south", 10.2]] },
  { a: 12.6, b: 15.6, text: "Pathum Thani was once a beach with giant oysters", hl: [["giant oysters", 13.4]] },
  { a: 15.6, b: 18.8, text: "BE 2563: a 3,380-year-old whale found at Ban Phaeo", hl: [["whale", 16.2], ["Ban Phaeo", PEEK]] },
  { a: 18.8, b: 21.2, text: "Today that spot is ~15 km from the sea", hl: [["15", 19.4]] },
  { a: 24.6, b: 27.6, text: "New research: in the Dvaravati era the coast lay near south Bangkok", hl: [["Dvaravati", 25.0], ["Bangkok", 26.0]] },
  { a: 27.6, b: 30.4, text: "Ancient U Thong then stood ~80 km inland from that coast", hl: [["80", 28.8]] },
  { a: 30.4, b: 33.4, text: "Today the shore is more than 120 km from Ang Thong", hl: [["120", 31.6]] },
  { a: 33.4, b: 36.8, text: "But at Bang Khun Thian the sea has eroded ~1 km of land", hl: [["Bang Khun Thian", 33.9], ["1", 35.2]] },
];

const STOPS: TickStop[] = [
  { at: 0, big: "2569", unit: "", era: "Today", slot: 4 },
  { at: 4.6, big: "8,400", unit: "years ago", era: "Sea at maximum", slot: 0 },
  { at: 10.4, big: "6,400", unit: "years ago", era: "Sea retreats south", slot: 1 },
  { at: 15.8, big: "3,380", unit: "years ago", era: "Ban Phaeo whale", slot: 2 },
  { at: 24.8, big: "1,500", unit: "years ago", era: "Dvaravati era", slot: 3 },
  { at: PEEL + 0.2, big: "2569", unit: "", era: "Today", slot: 4 },
];
const RAIL = ["8,400", "6,400", "3,380", "1,500", "Today"];

/** Retreat (km from the Ang Thong mangroves to the shore) at morph u, then today's total after the peel. */
const retreatAt = (u: number) => {
  const km = [0, ...M.retreat.slice(0, 4).map((r) => r.km)];
  const i = Math.min(3, Math.floor(u));
  return lerp(km[i], km[i + 1], u - i);
};
const shoreAt = (u: number): Pt => {
  const to = [M.retreat[0].from, ...M.retreat.slice(0, 4).map((r) => r.to)] as Pt[];
  const i = Math.min(3, Math.floor(u));
  return [lerp(to[i][0], to[i + 1][0], u - i), lerp(to[i][1], to[i + 1][1], u - i)];
};

export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const clean = useClean();
  const KEYS: CamKey[] = [
    { t: 0, at: [100.34, 13.97], span: 1.12 },
    { t: 0.1, at: [100.4, 13.9], span: 0.98, d: 4.2 },
    { t: 6.4, at: portrait ? [100.2, 14.22] : [100.24, 14.3], span: 1.05, d: 2.0 },
    { t: 9.6, at: [100.32, 14.0], span: 1.1, d: 1.6 },
    { t: 12.6, at: [100.42, 14.04], span: 0.8, d: 1.4 },
    { t: 15.4, at: portrait ? [100.3, 13.74] : [100.3, 13.68], span: 0.74, d: 1.6 },
    { t: 23.6, at: portrait ? [100.12, 13.98] : [100.2, 13.97], span: 1.1, d: 1.0 },
    { t: PEEL, at: [100.3, 14.08], span: 1.12, d: 1.4 },
    { t: BKT, at: [100.445, 13.515], span: 0.2, d: 1.8, fly: true },
  ];
  const cam = camAt(KEYS, t, proj, W, H);
  const S = (ll: LL) => toScreen(cam, P(ll), W, H);
  const PT = planeTransform(cam, W, H);
  const pxKm = UPK * cam.k;

  // ---- the sheet: unroll on "8,400", peel back on "today", torn peek hole at the whale
  const sheetK = Math.min(ease(t, UNROLL, UNROLL + 1.3, (x) => x), 1 - ease(t, PEEL, PEEL + 1.4, (x) => x));
  const g = peelGeom(W, H, sheetK, portrait ? 170 : 210);
  const whaleS = S(PL.whale);
  const holeR = (portrait ? 150 : 135) * ease(t, PEEK - 0.2, PEEK + 0.4, easeOut) * (1 - ease(t, 20.6, 21.1));
  const hole = { x: whaleS[0], y: whaleS[1] + 30, r: holeR, seed: 3 };
  const clipD = sheetClipD(g, holeR > 1 ? hole : undefined);

  // ---- the shoreline: morph between stage lines
  const u = uAt(t);
  const i0 = Math.min(LINES.length - 2, Math.floor(u));
  const line = LINES[i0].map((p, j) => [lerp(p[0], LINES[i0 + 1][j][0], u - i0), lerp(p[1], LINES[i0 + 1][j][1], u - i0)] as Pt);
  const lineDp = lineD(line.map(P));
  const southD = lineDp + `L${P([E0 + 0.6, S0 - 0.6]).join(" ")}L${P([W0 - 0.6, S0 - 0.6]).join(" ")}Z`;
  const northD = lineDp + `L${P([E0 + 0.6, N0 + 0.6]).join(" ")}L${P([W0 - 0.6, N0 + 0.6]).join(" ")}Z`;
  const today = t > PEEL + 0.4;
  // the "home" pin turns from sea to land when the shoreline passes south of it
  const homeLat = (() => {
    const j = line.findIndex((p) => p[0] >= PL.home[0]);
    return j <= 0 ? line[0][1] : lerp(line[j - 1][1], line[j][1], (PL.home[0] - line[j - 1][0]) / (line[j][0] - line[j - 1][0]));
  })();
  const homeWet = t > UNROLL + 0.6 && !today && homeLat > PL.home[1];

  // ---- red ink
  const maxInk = ease(t, INK_MAX, INK_MAX + 2.2, (x) => x);
  const ghost = (i: number) => (i < 4 ? ease(u, i + 1.02, i + 1.3) : ease(t, PEEL + 0.4, PEEL + 1.0));
  const pulse = span(t, PEEL + 1.0, PEEL + 2.6, 0.5);

  // ---- counters + rulers
  const retreatKm = today ? lerp(retreatAt(4), M.retreat[4].km, ease(t, PEEL + 0.6, PEEL + 1.8)) : retreatAt(u);
  const shore = today ? M.retreat[4].to as Pt : shoreAt(u);
  const atS = S(PL.angthong);
  const bktOn = t > BKT + 0.6;
  const lossK = span(t, 9.8, RECAP, 0.4);

  // ---- layout
  const capSize = portrait ? 46 : 44;
  const hud = portrait ? { x: 36, y: 58, w: 470, cx: 534, cw: 510, s: 0.92 } : { x: 40, y: 36, w: 410, cx: W - 440, cw: 400, s: 1 };
  const label = (k: number) => k * (1 - ease(t, BKT - 0.2, BKT + 0.4));

  const oldTowns: [string, Pt, number?][] = [
    ["Ayutthaya", PL.ayutthaya],
    ["Ang Thong", PL.angthong],
    ["Suphan Buri", PL.suphan],
    ["Lopburi", PL.lopburi],
    ["Nakhon Nayok", PL.nakhonnayok],
    ["Nakhon Pathom", PL.nakhonpathom],
    ["U Thong", PL.uthong],
    ["Chachoengsao", PL.chachoengsao],
    ["Ratchaburi", PL.ratchaburi],
    ["Bangkok", PL.bangkok],
  ];
  const nowTowns: [string, Pt][] = [
    ["Bangkok", PL.bangkok],
    ["Ayutthaya", PL.ayutthaya],
    ["Ang Thong", PL.angthong],
    ["Samut Sakhon", PL.samutsakhon],
    ["Samut Prakan", PL.samutprakan],
    ["Nakhon Pathom", PL.nakhonpathom],
    ["U Thong", PL.uthong],
  ];

  return (
    <AbsoluteFill style={{ background: "#1B3A40", overflow: "hidden" }}>
      {/* ---------------- NOW: satellite of today */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={PT}>
          <SvgImage href={staticFile("sat/m55-plain.jpg")} {...imgBox(geo.bbox)} />
          <SvgImage href={staticFile("sat/m55-bkt.jpg")} {...imgBox(geo.bktBox)} opacity={ease(t, BKT, BKT + 1.2)} />
          <path d={COAST} fill="none" stroke={NOW.coast} strokeWidth={1.6} strokeOpacity={0.55 * (1 - ease(t, BKT, BKT + 0.8))} vectorEffect="non-scaling-stroke" />
        </g>
        {nowTowns.map(([n, ll]) => {
          const [x, y] = S(ll);
          return (
            <g key={n}>
              <TownDot x={x} y={y} now k={label(1)} />
              <NowLabel x={x} y={n === "Bangkok" ? y + 34 : y - 26} label={n} size={n === "Bangkok" ? 34 : 26} k={label(1)} />
            </g>
          );
        })}
        {(() => {
          const [x, y] = S([100.5, 13.24]);
          return <NowLabel x={x} y={y} label="Gulf of Thailand" size={38} weight={400} k={label(1)} color="#D9F3F0" />;
        })()}
        {bktOn && (() => {
          const [x, y] = S([100.43, 13.565]);
          return <NowLabel x={x} y={y} label="Bang Khun Thian" size={40} k={ease(t, BKT + 0.6, BKT + 1.0)} />;
        })()}
      </svg>

      {/* ---------------- OLD: hand-tinted survey sheet, clipped to what is rolled out */}
      {sheetK > 0 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <clipPath id="m55-sheet">
              <path d={clipD} clipRule="evenodd" />
            </clipPath>
          </defs>
          <g clipPath="url(#m55-sheet)">
            <rect width={W} height={H} fill={OLD.paper} />
            <g transform={PT}>
              <SvgImage href={staticFile("geo/m55-old.jpg")} {...imgBox(geo.bbox)} />
              <Graticule d={GRAT} />
              {RIVERS.map((r, i) => (
                <path key={i} d={r.d} fill="none" stroke={OLD.river} strokeWidth={r.main ? 2.6 : 1.5} strokeOpacity={0.85} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              ))}
              <OldWater id="m55-w" seaD={OLD_SEA} southD={southD} northD={northD} lineD={lineDp} coastD={OLD_COAST} mangroveAtMax={1 - Math.min(1, u * 3)} />
            </g>
            {oldTowns.map(([n, ll]) => {
              const [x, y] = S(ll);
              return (
                <g key={n}>
                  <TownDot x={x} y={y} />
                  <OldLabel x={x} y={y + 30} label={n} size={n === "Bangkok" ? 32 : 27} />
                </g>
              );
            })}
            {(() => {
              const [x, y] = S([100.45, 14.12]);
              return <OldLabel x={x} y={y} label="Ancient Gulf of Thailand" size={46} spacing={6} color={OLD.seaLine} k={1 - ease(u, 0.3, 0.7)} />;
            })()}
            {(() => {
              const [x, y] = S([100.5, 13.22]);
              return <OldLabel x={x} y={y} label="Gulf of Thailand" size={44} spacing={8} color={OLD.seaLine} />;
            })()}
            {/* sheet title cartouche in the corner of the sheet (landscape only: the 9:16 frame needs that corner) */}
            {!portrait && (
              <g transform={`translate(${W - 520} ${H - 300})`}>
                <rect width={480} height={130} fill="rgba(244,234,210,0.92)" stroke={OLD.ink} strokeWidth={2.5} />
                <rect x={8} y={8} width={464} height={114} fill="none" stroke={OLD.ink} strokeWidth={1} />
                <text x={240} y={58} textAnchor="middle" fontFamily={FONT.sheet} fontSize={34} fill={OLD.ink}>Lower Central Plain</text>
                <text x={240} y={100} textAnchor="middle" fontFamily={FONT.old} fontStyle="italic" fontSize={23} fill={OLD.inkSoft}>Illustrative ancient shorelines</text>
              </g>
            )}
          </g>
          {holeR > 1 && <PeekRim x={hole.x} y={hole.y} r={holeR} seed={hole.seed} />}
        </svg>
      )}
      {sheetK > 0 && sheetK < 1 && <PeelCurl g={g} W={W} H={H} id="m55-curl" />}

      {/* ---------------- lost features in red ink: over the sheet AND over today */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <RedInk d={OLD_COAST_LL.map((l) => lineD(l.map(S))).join("")} p={maxInk} pulse={pulse} w={3.6} />
        {INK_LL.map((ls, i) => (ghost(i) > 0 ? <RedInk key={i} d={ls.map((l) => lineD(l.map(S))).join("")} dash op={ghost(i)} w={2.6} pulse={pulse * 0.6} /> : null))}
        {/* today's shore over the old sheet while the whale ruler measures to it */}
        {(() => {
          const k = span(t, 18.9, 21.0, 0.3);
          if (k <= 0) return null;
          const d = (geo.coast as Pt[][]).map((l) => lineD(l.map(S))).join("");
          const [x, y] = S(M.whaleToSea.to as Pt);
          return (
            <g opacity={k}>
              <path d={d} fill="none" stroke="rgba(6,16,20,0.75)" strokeWidth={7} strokeLinejoin="round" />
              <path d={d} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="12 7" strokeLinejoin="round" />
              <NowLabel x={x + 150} y={y + 34} label="Today's coast" size={28} />
            </g>
          );
        })()}
        {/* age tags on the red lines */}
        {(() => {
          const [x, y] = S([100.98, 14.42]);
          return <OldLabel x={x} y={y} label="Coastline 8,400 years ago" size={26} italic={false} weight={600} color={OLD.red} k={label(ease(t, INK_MAX + 1.4, INK_MAX + 1.8))} />;
        })()}
        {geo.stages.map((s, i) => {
          const seg = s.ink.reduce((a, b) => (b.length > a.length ? b : a), [] as number[][]) as Pt[];
          if (!seg.length) return null;
          const q = seg[Math.floor(seg.length * 0.6)];
          const [x, y] = S(q);
          return <OldLabel key={s.id} x={x} y={y - 22} label={`${AGO[i + 1]} years ago`} size={22} italic={false} weight={600} color={OLD.red} k={label(ghost(i)) * (t < CH_A || t > CH_B ? 1 : 0)} />;
        })}
        {bktOn && (() => {
          const pts = (geo.bktCoast as Pt[]).map(S);
          const off = pxKm * 1.0 * ease(t, BKT + 1.0, BKT + 2.2, easeOut);
          const band = [...pts, ...pts.map(([x, y]) => [x, y + off] as P2).reverse()];
          const mid = pts[Math.floor(pts.length / 2)];
          return (
            <>
              <LostBand pts={band} k={ease(t, BKT + 0.9, BKT + 1.3)} id="m55-bkt" />
              <path d={lineD(pts)} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="8 6" opacity={ease(t, BKT + 0.6, BKT + 1.0)} />
              <NowLabel x={mid[0]} y={mid[1] + off + 46} label="Land lost ~1 km" size={portrait ? 30 : 32} color="#FFD9CF" k={ease(t, BKT + 1.8, BKT + 2.2)} />
              <NowLabel x={mid[0]} y={mid[1] - 30} label="Today's coast" size={26} weight={400} k={ease(t, BKT + 0.8, BKT + 1.2)} />
            </>
          );
        })()}
      </svg>

      {/* ---------------- rulers */}
      <Ruler a={atS} b={S(shore)} p={1} km={retreatKm} pxKm={pxKm} k={span(t, 10.2, 15.4, 0.35)} label="{km} km" color="#1F5E66" />
      <Ruler a={whaleS} b={S(M.whaleToSea.to as Pt)} p={ease(t, 19.2, 20.2, (x) => x)} km={M.whaleToSea.km} pxKm={pxKm} k={span(t, 19.2, 21.0, 0.3)} label="{km} km" color={OLD.ink} chipBelow />
      <Ruler a={S(PL.uthong)} b={S(M.uthongToS4.to as Pt)} p={ease(t, 28.4, 29.6, (x) => x)} km={M.uthongToS4.km} pxKm={pxKm} k={span(t, 28.4, 30.5, 0.3)} label="{km} km" color={OLD.red} />
      <Ruler a={atS} b={S(M.retreat[4].to as Pt)} p={ease(t, PEEL + 0.6, PEEL + 1.8, (x) => x)} km={M.retreat[4].km} pxKm={pxKm} k={span(t, PEEL + 0.6, BKT + 0.3, 0.3)} label="{km} km" color="#1F5E66" />

      {/* ---------------- pins */}
      <EvidencePin {...xy(S(PL.khokyaiket))} k={span(t, 7.2, 9.8, 0.3)} kind="core" title="Wat Khok Ya Ket, U Thong" sub="Sea margin ~8,400 years ago" side={portrait ? "right" : "left"} size={portrait ? 0.9 : 1} />
      <EvidencePin {...xy(atS)} k={span(t, 8.1, 9.8, 0.3)} kind="core" title="Ang Thong" sub="Mangroves ~7,800 years ago" size={portrait ? 0.9 : 1} />
      <EvidencePin {...xy(S(PL.chedihoi))} k={span(t, 13.4, 15.6, 0.3)} kind="oyster" title="Wat Chedi Hoi, Pathum Thani" sub="Giant oysters ~6,400 years ago" side={portrait ? "left" : "right"} size={portrait ? 0.9 : 1} />
      <EvidencePin {...xy(whaleS)} k={span(t, 16.2, 21.0, 0.3)} kind="whale" title="Am Phaeng whale, Ban Phaeo" sub="Age 3,380 years · found BE 2563" side="left" size={portrait ? 0.9 : 1} />
      {holeR > 20 && <NowLabelDiv x={hole.x + holeR + 14} y={hole.y - 18} text="Peek through: today's satellite view" k={ease(t, PEEK + 0.4, PEEK + 0.8) * (1 - ease(t, 20.4, 20.8))} />}
      {(() => {
        const k = span(t, 25.0, 30.5, 0.35);
        if (k <= 0) return null;
        const [x, y] = S(PL.uthong);
        return <DvaravatiTag x={x} y={y} k={k} portrait={portrait} />;
      })()}
      <HomePin
        {...xy(S(PL.home))}
        k={ease(t, 0.7, 1.4) * (1 - ease(t, BKT, BKT + 0.4)) * (t < CH_A || t > CH_B ? 1 : 0)}
        t={t}
        water={homeWet ? ease(t, UNROLL + 0.6, UNROLL + 1.2) : 0}
        line1={today ? "Your home is here" : homeWet ? "This was sea" : t > UNROLL + 0.6 ? "Became dry land" : "Your home is here"}
        line2={today ? "Ancient marine clay under your house" : homeWet ? undefined : t > UNROLL + 0.6 ? "~2,000 years ago" : `Today ${Math.round(M.homeToSea.km)} km from the sea`}
        scale={portrait ? 0.95 : 0.9}
        side={S(PL.home)[0] > W - 380 ? "left" : "right"}
      />

      {/* ---------------- HUD */}
      <SurveyTicker x={hud.x} y={hud.y} w={hud.w} t={t} stops={STOPS} rail={RAIL} k={span(t, 0.3, RECAP, 0.4)} scale={hud.s} />
      <LossCounter
        x={hud.cx}
        y={hud.y}
        w={hud.cw}
        k={lossK}
        scale={hud.s}
        tone={bktOn ? "land" : "sea"}
        label={bktOn ? "Land lost ~" : "Sea retreated"}
        value={bktOn ? Math.round(1000 * ease(t, BKT + 1.0, BKT + 2.2, easeOut)) : Math.round(retreatKm)}
        unit={bktOn ? "metres" : "km"}
        basis={bktOn ? "Bang Khun Thian coast (Bangkok data)" : "From ancient mangroves at Ang Thong"}
      />
      <ScaleBar x={portrait ? 40 : 44} y={portrait ? H - 360 : H - 150} pxKm={pxKm} k={span(t, 0.3, RECAP, 0.4)} light={!(sheetK > 0.6)} />
      {!clean && (
        <>
          <Note
            x={portrait ? W / 2 : 44}
            y={portrait ? 372 : H - 196}
            anchor={portrait ? "center" : "left"}
            text={bktOn ? "Red band is approximate" : "Ancient coastlines approximate, based on available evidence"}
            op={span(t, 5.4, RECAP, 0.4)}
            size={portrait ? 22 : 20}
          />
          <HookTitle t={t} a={0.15} stamp={2.6} out={3.9} q="Was your home once under the sea?" answer="Yes" W={W} top={portrait ? H * 0.27 : H * 0.2} size={portrait ? 72 : 90} />
          <Caption caps={CAPS} t={t} W={W} bottom={portrait ? 210 : 70} size={capSize} maxW={portrait ? 1000 : 1600} />
          <CreditStrip credits={meta.credits} W={W} portrait={portrait} />
        </>
      )}
      <ChapterCard
        t={t} a={CH_A} b={CH_B} W={W} H={H} portrait={portrait}
        rehook="Was the Dvaravati town really on the coast?" no="Sheet 4 of 5" title="Dvaravati sea" era="~2,000 to 1,000 years ago"
        chapters={["Sea at maximum", "Oyster beach", "Ban Phaeo whale", "Dvaravati sea", "Sea returns"]} current={3}
      />
      {!clean && (
        <RecapCard
          t={t} a={RECAP} W={W} H={H} portrait={portrait} title="Recap"
          rows={[
            { kind: "coast", text: "~8,400 years ago the sea reached U Thong and Ang Thong", at: RECAP + 0.4 },
            { kind: "ruler", text: "The coast retreated south; today Ang Thong is 120+ km inland", at: RECAP + 0.8 },
            { kind: "erosion", text: "Today Bang Khun Thian has lost ~1 km of shore", at: RECAP + 1.2 },
          ]}
          foot="Read more: Trongchai Hutangkura (2014) · Tanabe et al. (2003) · DMR Thailand (2021)"
        />
      )}
    </AbsoluteFill>
  );
};

const xy = ([x, y]: P2) => ({ x, y });

/** Small white-on-dark tag under the peek hole. */
function NowLabelDiv({ x, y, text, k }: { x: number; y: number; text: string; k: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: k, whiteSpace: "nowrap", background: "rgba(10,16,18,0.82)", color: "#fff", fontFamily: FONT.ui, fontWeight: 700, fontSize: 24, padding: "3px 14px 5px", borderRadius: 6 }}>
      {text}
    </div>
  );
}

/** Dvaravati beat: the ancient town marked with a moat ring and the "inland, not a port" verdict. */
function DvaravatiTag({ x, y, k, portrait }: { x: number; y: number; k: number; portrait: boolean }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: k }}>
      <svg width={120} height={120} style={{ position: "absolute", left: -60, top: -60, overflow: "visible" }}>
        <ellipse cx={60} cy={60} rx={34} ry={26} fill="none" stroke={OLD.seaLine} strokeWidth={6} opacity={0.8} />
        <ellipse cx={60} cy={60} rx={34} ry={26} fill="none" stroke={OLD.ink} strokeWidth={1.5} />
        <path d="M60 40 L66 58 L54 58Z M52 58 H68 V70 H52Z" fill={OLD.ink} />
      </svg>
      <div style={{ position: "absolute", left: portrait ? -150 : 50, top: portrait ? -150 : -116, whiteSpace: "nowrap", background: "rgba(255,251,239,0.97)", borderLeft: `6px solid ${OLD.red}`, padding: "6px 14px 8px", boxShadow: "0 6px 16px rgba(0,0,0,0.28)" }}>
        <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 27, color: OLD.ink }}>Ancient U Thong</div>
        <div style={{ fontFamily: FONT.ui, fontSize: 23, color: OLD.red }}>Dvaravati era — inland, not a port</div>
      </div>
    </div>
  );
}

