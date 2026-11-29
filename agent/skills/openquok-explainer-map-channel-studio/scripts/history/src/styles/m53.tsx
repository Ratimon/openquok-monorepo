// Demo on-screen copy: channel replaces with their language via a copied style file.
// m53 Mandala influence map: no hard borders. Capitals radiate watercolour halos sized by power, vassals
// send tribute threads on the spoken tribute cue, a kingdom paying two overlords blinks between their colours inside
// a two-colour hatch, then a surveyor's net draws and the modern border snaps down. Story: why the old map of Siam
// was not axe-shaped (Siam Mapped framing, neutral). Sources: src/kit/m53-research.md. Geometry: tools/bake/m53.ts.
import type { GeoPermissibleObjects } from "d3-geo";
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m53.json";
import { useClean } from "../kit/clean";
import { backOut, camAt, ease, easeOut, eqc, lerp, lin, pathOf, planeTransform, toScreen, useT, type CamKey, type LL, type P2 } from "../kit/core";
import {
  Caption, Cartouche, ChapterCard, Compass, HaloDefs, Halo, Hills, HookTitle, INK, FONT, LandPlate, Legend, Lens, Note, Parchment, PaperTop,
  PlaceName, RecapCard, Rosette, span, SurveyNet, Thread, TownDot, type Cap, type HaloSpec, type LegendRow,
} from "../kit/m53-mandala";
import { Credits } from "../kit/slice-a";
import { CREDIT } from "../kit/ui";
import type { StyleMeta } from "./types";

export const meta: StyleMeta = {
  id: "m53",
  nameEn: "Mandala Influence Map",
  desc: "Aged parchment with no hard borders: capitals glow halos by power, tribute threads draw on cue, dual-overlord towns blink two colours, then a modern border line drops in.",
  niches: ["Thai and ASEAN history", "History through maps", "Geopolitics", "Education"],
  palette: [INK.sea, INK.land, "#B5442E", "#34507A", "#5E7B3B", "#B07A2A", INK.gold, INK.ink],
  story: "Around BE 2393 this region had no border lines, only capital halos and tribute threads, until surveyors in BE 2428–2452 drew modern borders on the map.",
  credits: ["Map: Natural Earth (public domain)", "Influence halos illustrate concepts; source: Thongchai Winichakul, Siam Mapped (1994)"],
  poster: 726,
  seconds: 40,
  tag: "New: history map",
};

// ---------------------------------------------------------------- geometry
const proj = eqc(101.5, 14);
const path = pathOf(proj);
type Poly = number[][][];
const mp = (p: unknown) => path({ type: "MultiPolygon", coordinates: p as Poly[] } as GeoPermissibleObjects) ?? "";
const LAND = mp(geo.land);
const LAKES = mp(geo.lakes);
const RIVERS = geo.rivers.map((r) => ({ d: path({ type: "MultiLineString", coordinates: r.l } as GeoPermissibleObjects) ?? "", w: r.n === "Mekong" || r.n === "Ayeyarwady" ? 2.4 : r.r <= 7 ? 1.5 : 1.1 }));
const BORDERS = path({ type: "MultiLineString", coordinates: geo.borders } as GeoPermissibleObjects) ?? "";
const COUNTRY: Record<string, string> = { THA: mp(geo.tha), ...Object.fromEntries(Object.entries(geo.countries).map(([k, v]) => [k, mp(v)])) };
const P = (ll: LL) => proj(ll) as P2;
/** Plane units per km (eqc scale 1000 = 1000 units per radian). */
const UPK = 1000 / 6371.0088;

// ---------------------------------------------------------------- cast (positions: Wikipedia coordinates)
type Polity = { id: string; label: string; sub?: string; ll: LL; color: string; km: number; at: number; owner: string; capital?: boolean };
const BKK: Polity = { id: "bkk", label: "Bangkok", sub: "Siam court", ll: [100.492, 13.75], color: "#B5442E", km: 640, at: 8.3, owner: "THA", capital: true };
const HUE: Polity = { id: "hue", label: "Huế", sub: "Vietnam court", ll: [107.58, 16.47], color: "#34507A", km: 660, at: 8.75, owner: "VNM", capital: true };
const AMA: Polity = { id: "ama", label: "Amarapura", sub: "Burma court", ll: [96.05, 21.9], color: "#5E7B3B", km: 540, at: 9.2, owner: "MMR", capital: true };
const CM: Polity = { id: "cm", label: "Chiang Mai", sub: "Lan Na", ll: [98.99, 18.79], color: "#9A5A3C", km: 150, at: 11.7, owner: "THA" };
const LP: Polity = { id: "lp", label: "Luang Prabang", ll: [102.135, 19.885], color: "#7D5A86", km: 170, at: 12.1, owner: "LAO" };
const KED: Polity = { id: "ked", label: "Trengganu", sub: "Kedah", ll: [100.37, 6.12], color: "#4F8580", km: 130, at: 14.8, owner: "MYS" };
const OUD: Polity = { id: "oud", label: "Oudong", sub: "Cambodia court", ll: [104.73, 11.82], color: "#B07A2A", km: 210, at: 21.9, owner: "KHM" };
const ALL = [AMA, HUE, BKK, CM, LP, KED, OUD];

// tribute threads: vassal -> overlord, start, draw seconds, gift
const THREADS: { from: Polity; to: Polity; a: number; d: number; gift: "tree" | "chest" }[] = [
  { from: CM, to: BKK, a: 12.0, d: 1.2, gift: "chest" },
  { from: LP, to: BKK, a: 12.5, d: 1.3, gift: "chest" },
  { from: KED, to: BKK, a: 15.2, d: 1.6, gift: "tree" },
  { from: OUD, to: BKK, a: 23.0, d: 0.9, gift: "chest" },
  { from: OUD, to: HUE, a: 23.9, d: 0.9, gift: "chest" },
];
const DUAL = 23.9; // Cambodia starts blinking between Bangkok and Hue
const LENS = 20.6; // "dual overlord": the shared zone hatches
const SNAP = 31.8; // "draw the border": the modern line drops

// old-map hill strokes along the main ranges
const RANGES: LL[][] = [
  [[104.2, 19.6], [105.6, 18.2], [106.6, 16.9], [107.3, 15.6], [107.8, 14.3], [108.1, 13.0]],
  [[98.6, 17.8], [98.9, 16.2], [99.0, 14.8], [98.9, 13.4], [99.1, 12.0], [98.9, 10.6]],
  [[97.6, 21.4], [98.4, 20.4], [99.6, 19.9], [100.5, 19.4]],
  [[101.0, 17.6], [101.3, 16.6], [101.2, 15.6]],
  [[94.2, 20.8], [94.6, 19.2], [94.9, 17.6]],
  [[102.8, 12.6], [103.4, 12.0], [103.8, 11.4]],
  [[102.6, 21.0], [103.6, 20.3], [104.2, 19.9]],
];
const HILLS: LL[] = RANGES.flatMap((r) =>
  r.slice(1).flatMap((b, i) => {
    const a = r[i];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.48));
    return Array.from({ length: n }, (_, j) => [lerp(a[0], b[0], j / n) + Math.sin(j * 2.1 + i) * 0.12, lerp(a[1], b[1], j / n)] as LL);
  }),
);

// McCarthy-era triangulation: stations spread outward from Bangkok, each tied to its two nearest earlier stations
const STATIONS: LL[] = (
  [
    [100.49, 13.75], [100.57, 14.35], [99.53, 14.0], [101.25, 13.4], [100.12, 15.7], [102.1, 14.97], [99.8, 11.8], [102.1, 12.61],
    [100.26, 16.82], [102.83, 16.43], [99.18, 10.49], [104.86, 15.24], [101.72, 17.49], [99.33, 9.14], [102.74, 17.88], [98.99, 18.79],
    [100.78, 18.78], [100.6, 7.2], [99.9, 19.9],
  ] as LL[]
).sort((a, b) => Math.hypot(a[0] - 100.49, a[1] - 13.75) - Math.hypot(b[0] - 100.49, b[1] - 13.75));
const NET: [number, number][] = STATIONS.slice(1).flatMap((s, k) => {
  const i = k + 1;
  return STATIONS.slice(0, i)
    .map((q, j) => [j, Math.hypot(q[0] - s[0], q[1] - s[1])] as const)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 2)
    .map(([j]) => [j, i] as [number, number]);
});

const CAPS: Cap[] = [
  { a: 0.2, b: 2.5, text: "How big was Siam on the map?", hl: [["How big", 1.2]] },
  { a: 2.5, b: 4.6, text: "The question is wrong from the start", hl: [["wrong from the start", 3.0]] },
  { a: 4.6, b: 7.7, text: "Around BE 2393 this region still had no border lines", hl: [["no border lines", 6.5]] },
  { a: 7.7, b: 11.0, text: "Power radiated from capitals and faded with distance", hl: [["capitals", 8.3], ["faded", 9.9]] },
  { a: 11.0, b: 14.3, text: "Small towns sent tribute to bigger centres", hl: [["tribute", 12.0]] },
  { a: 14.3, b: 17.4, text: "Trengganu sent gold and silver trees every three years", hl: [["gold and silver trees", 15.2]] },
  { a: 17.4, b: 19.9, text: "Some towns paid tribute to two overlords", hl: [["two overlords", 18.6]] },
  { a: 19.9, b: 21.9, text: "They were called dual-vassal towns", hl: [["dual-vassal", LENS]] },
  { a: 21.9, b: 25.0, text: "Cambodia sent tribute to both Bangkok and Huế", hl: [["Bangkok", 23.0], ["Huế", DUAL]] },
  { a: 28.4, b: 30.7, text: "BE 2428 Siam founded the Cartographic Department", hl: [["Cartographic Department", 29.0]] },
  { a: 30.7, b: 33.6, text: "Treaties BE 2436–2452 drew borders on the map", hl: [["drew borders", SNAP]] },
  { a: 33.6, b: 37.3, text: "What changed was not size but what the map meant", hl: [["what the map meant", 35.2]] },
  { a: 37.3, b: 40.2, text: "The old map of Siam was not drawn axe-shaped", hl: [["axe-shaped", 37.8]] },
];

const LEGEND: LegendRow[] = [
  { kind: "halo", text: "Capital power halo", at: 8.3 },
  { kind: "thread", text: "Tribute thread", at: 12.0, color: INK.red },
  { kind: "lens", text: "Dual-overlord zone", at: LENS },
  { kind: "line", text: "Modern border line", at: SNAP },
];

const MODERN: { label: string; ll: LL; c: string }[] = [
  { label: "Siam", ll: [101.6, 15.6], c: BKK.color },
  { label: "Laos", ll: [102.9, 19.6], c: LP.color },
  { label: "Cambodia", ll: [104.8, 12.9], c: OUD.color },
  { label: "Vietnam", ll: [105.6, 21.2], c: HUE.color },
  { label: "Myanmar", ll: [96.2, 20.1], c: AMA.color },
  { label: "Malaysia", ll: [102.0, 4.6], c: KED.color },
];

export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const clean = useClean();
  const KEYS: CamKey[] = portrait
    ? [
        { t: 0, at: [102.0, 15.9], span: 16 },
        { t: 0.1, at: [102.0, 15.1], span: 14.6, d: 4.4 },
        { t: 11.0, at: [100.8, 17.2], span: 9.6, d: 1.6 },
        { t: 14.1, at: [100.7, 10.9], span: 10.6, d: 1.7 },
        { t: 17.3, at: [104.1, 13.6], span: 10.2, d: 1.8 },
        { t: 25.0, at: [102.0, 15.1], span: 14.6, d: 2.2 },
        { t: 33.4, at: [101.0, 13.0], span: 11.8, d: 2.2 },
      ]
    : [
        { t: 0, at: [100.4, 14.8], span: 19.5 },
        { t: 0.1, at: [100.6, 14.4], span: 17.6, d: 4.4 },
        { t: 11.0, at: [99.8, 16.5], span: 10.8, d: 1.6 },
        { t: 14.1, at: [100.6, 10.0], span: 13.4, d: 1.7 },
        { t: 17.3, at: [103.0, 14.0], span: 10.6, d: 1.8 },
        { t: 25.0, at: [100.6, 14.4], span: 17.6, d: 2.2 },
        { t: 33.4, at: [99.6, 13.0], span: 15.6, d: 2.2 },
      ];
  const cam0 = camAt(KEYS, t, proj, W, H);
  // snap shake: a short decaying jolt when the modern line lands
  const sk = t > SNAP && t < SNAP + 0.5 ? Math.exp(-(t - SNAP) * 9) : 0;
  const cam = { ...cam0, x: cam0.x + Math.sin(t * 90) * sk * 2.2 / cam0.k * 4, y: cam0.y + Math.cos(t * 77) * sk * 2.2 / cam0.k * 4 };
  const S = (ll: LL) => toScreen(cam, P(ll), W, H);
  const pxKm = UPK * cam.k;
  const PT = planeTransform(cam, W, H);

  // ---- halos: bloom, swell on each tribute arrival, then cut by the modern line
  const arrivals = (p: Polity) => THREADS.filter((th) => th.to === p).map((th) => th.a + th.d);
  const swell = (p: Polity) => 1 + 0.035 * arrivals(p).reduce((s, x) => s + ease(t, x, x + 0.6, easeOut), 0);
  const pulse = (p: Polity) => {
    const x = arrivals(p).find((x) => t >= x && t < x + 0.9);
    return x === undefined ? 0 : lin(t, x, x + 0.9);
  };
  const cut = ease(t, SNAP, SNAP + 0.9);
  const flat = ease(t, SNAP + 0.5, SNAP + 1.6);
  const spec = (p: Polity, op: number): HaloSpec => {
    const [x, y] = S(p.ll);
    const bloom = ease(t, p.at, p.at + 1.4, easeOut);
    return { id: p.id, x, y, r: p.km * pxKm * bloom * swell(p), color: p.color, op: op * Math.min(1, bloom * 2.5) };
  };
  const live = ALL.map((p) => spec(p, 1 - cut));
  const clipped = ALL.map((p) => spec(p, (1 - flat) * (t > SNAP ? 1 : 0)));
  const hBKK = live[2], hHUE = live[1];
  const lensK = ease(t, LENS, LENS + 0.6) * (1 - cut);

  // ---- tribute threads
  const threads = THREADS.map((th) => ({ ...th, p: ease(t, th.a, th.a + th.d, (x) => 1 - (1 - x) ** 2), op: 1 - ease(t, SNAP - 0.2, SNAP + 0.5) }));
  const dualK = ease(t, DUAL, DUAL + 0.5) * (1 - cut);

  // ---- modern line
  const draft = ease(t, 30.4, SNAP - 0.05, (x) => x);
  const snapK = ease(t, SNAP, SNAP + 0.32, backOut);
  const axe = ease(t, 33.9, 34.6);

  // ---- year cartouche
  const surveyYear = Math.round(lerp(2428, 2452, lin(t, 29.0, 32.2)));
  const yearState = t < 25.2 ? { be: "BE 2393", ce: "CE 1850", era: "Mandala era" } : { be: `BE ${surveyYear}`, ce: `CE ${surveyYear - 543}`, era: t < SNAP ? "Surveyor era" : "Modern borders" };
  const cartK = span(t, 4.6, 37.3, 0.4);

  // ---- layout
  const capSize = portrait ? 50 : 46;
  const side = portrait ? 0 : 44;
  const hookVeil = 1 - ease(t, 3.9, 4.8);
  const fadeRuler = span(t, 9.9, 11.0, 0.3);
  const bkkS = S(BKK.ll);
  const rulerEnd: P2 = [bkkS[0] - hBKK.r * 0.86, bkkS[1] - hBKK.r * 0.5];

  return (
    <AbsoluteFill style={{ background: INK.sea, overflow: "hidden" }}>
      <Parchment W={W} H={H} />
      {/* plane: graticule, land, modern fills */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={PT}>
          <LandPlate land={LAND} rivers={RIVERS} lakes={LAKES} />
          {MODERN.map((m) => {
            const owner = ALL.find((p) => p.color === m.c)!.owner;
            return <path key={m.label} d={COUNTRY[owner]} fill={m.c} fillOpacity={0.26 * flat} />;
          })}
        </g>
      </svg>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Hills pts={HILLS.map(S)} op={0.8} />
      </svg>

      {/* sea names */}
      {(
        [
          ["Gulf of Thailand", [101.2, 10.4]],
          ["Andaman Sea", [96.4, 11.0]],
          ["South China Sea", [110.2, 13.2]],
        ] as [string, LL][]
      ).map(([n, ll]) => {
        const [x, y] = S(ll);
        return (
          <div key={n} style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT.label, fontStyle: "italic", fontSize: 26, letterSpacing: 4, color: INK.seaLine, opacity: 0.85, whiteSpace: "nowrap" }}>{n}</div>
        );
      })}

      {/* halos, lens, threads, places */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <HaloDefs t={t} />
        <defs>
          {Object.entries(COUNTRY).map(([k, d]) => (
            <clipPath key={k} id={`m53-c-${k}`}>
              <path d={d} transform={PT} />
            </clipPath>
          ))}
        </defs>
        {live.map((h, i) => (
          <Halo key={h.id} h={h} t={t} pulse={pulse(ALL[i])} ripples={ALL[i].capital ? 5 : 3} />
        ))}
        {/* after the snap each halo survives only inside its modern country, then flattens into the country tint */}
        {t > SNAP &&
          clipped.map((h, i) => (
            <g key={h.id} clipPath={`url(#m53-c-${ALL[i].owner})`}>
              <Halo h={h} t={t} ripples={0} />
            </g>
          ))}
        <Lens a={hBKK} b={hHUE} op={lensK} t={t} id="bkk-hue" />
        {/* distance ruler: power is strong near the centre and thin at the rim */}
        {fadeRuler > 0 && (
          <g opacity={fadeRuler}>
            <defs>
              <linearGradient id="m53-ruler" gradientUnits="userSpaceOnUse" x1={bkkS[0]} y1={bkkS[1]} x2={rulerEnd[0]} y2={rulerEnd[1]}>
                <stop offset="0" stopColor={BKK.color} stopOpacity={1} />
                <stop offset="1" stopColor={BKK.color} stopOpacity={0.08} />
              </linearGradient>
            </defs>
            <line x1={bkkS[0]} y1={bkkS[1]} x2={lerp(bkkS[0], rulerEnd[0], ease(t, 9.9, 10.5))} y2={lerp(bkkS[1], rulerEnd[1], ease(t, 9.9, 10.5))} stroke="url(#m53-ruler)" strokeWidth={9} strokeLinecap="round" />
          </g>
        )}
        {threads.map((th) => (
          <Thread key={th.from.id + th.to.id} a={S(th.from.ll)} b={S(th.to.ll)} p={th.p} color={th.to.color} t={t} gift={th.gift} op={th.op} bulge={th.to === HUE ? -0.22 : 0.2} />
        ))}
        {/* survey net + draft line */}
        <SurveyNet pts={STATIONS.map(S)} edges={NET} t={t} a={29.0} b={31.4} op={1 - ease(t, 33.0, 34.0)} />
        {[AMA, HUE, BKK].map((p) => {
          const [x, y] = S(p.ll);
          return <Rosette key={p.id} x={x} y={y} color={p.color} k={ease(t, p.at - 0.2, p.at + 0.4, backOut) * (1 - ease(t, SNAP + 0.4, SNAP + 1.0))} t={t} s={portrait ? 1 : 0.9} />;
        })}
        {[CM, LP, KED, OUD].map((p) => {
          const [x, y] = S(p.ll);
          const blink: [string, string, number] | undefined = p === OUD ? [BKK.color, HUE.color, dualK] : undefined;
          return <TownDot key={p.id} x={x} y={y} color={p.color} k={ease(t, p.at - 0.2, p.at + 0.3, backOut) * (1 - ease(t, SNAP + 0.4, SNAP + 1.0))} t={t} blink={blink} />;
        })}
      </svg>

      {/* "no border lines yet": today's lines appear as a pale ghost, then an ink-wash wipe erases them */}
      {t > 4.8 && t < 7.6 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <clipPath id="m53-ghost">
            <rect x={W * ease(t, 6.5, 7.4)} width={W} height={H} />
          </clipPath>
          <g clipPath="url(#m53-ghost)" opacity={ease(t, 4.8, 5.4)}>
            <g transform={PT}>
              <path d={BORDERS} fill="none" stroke={INK.ink} strokeWidth={2.2} strokeDasharray="7 6" strokeOpacity={0.55} vectorEffect="non-scaling-stroke" />
            </g>
          </g>
          {t > 6.5 && <rect x={W * ease(t, 6.5, 7.4) - 60} width={60} height={H} fill={INK.paper} opacity={0.35 * (1 - ease(t, 7.2, 7.5))} />}
        </svg>
      )}
      {/* modern line: pencil draft, then the drop */}
      {t > 30.4 && t < SNAP + 0.3 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <clipPath id="m53-draft">
            <rect width={W * draft} height={H} />
          </clipPath>
          <g clipPath="url(#m53-draft)">
            <g transform={PT}>
              <path d={BORDERS} fill="none" stroke={INK.survey} strokeWidth={1.8} strokeDasharray="5 5" strokeOpacity={0.9 * (1 - ease(t, SNAP, SNAP + 0.3))} vectorEffect="non-scaling-stroke" />
            </g>
          </g>
        </svg>
      )}
      {t > SNAP && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, transform: `translateY(${((1 - snapK) * -46).toFixed(1)}px) scale(${(1 + (1 - snapK) * 0.05).toFixed(4)})`, transformOrigin: "50% 50%" }}>
          <g transform={PT}>
            <path d={BORDERS} fill="none" stroke={INK.paper} strokeWidth={14} strokeOpacity={0.9 * (1 - ease(t, SNAP + 0.1, SNAP + 0.8))} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path d={BORDERS} fill="none" stroke={INK.ink} strokeWidth={lerp(9, 3.4, Math.min(1, snapK))} strokeOpacity={Math.min(1, snapK * 3)} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {axe > 0 && (
              <>
                <path d={COUNTRY.THA} fill="none" stroke={BKK.color} strokeWidth={14} strokeOpacity={0.28 * axe} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <path d={COUNTRY.THA} fill="none" stroke={BKK.color} strokeWidth={4.5} strokeOpacity={axe} strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray={`${axe} 1`} />
              </>
            )}
          </g>
        </svg>
      )}

      {/* place names */}
      {ALL.map((p) => {
        const [x, y] = S(p.ll);
        const k = ease(t, p.at, p.at + 0.4) * (1 - ease(t, SNAP + 0.4, SNAP + 1.0));
        const big = !!p.capital;
        const below = p === KED || p === OUD || p === BKK;
        return <PlaceName key={p.id} x={x} y={y} dy={(below ? 1 : -1) * (big ? 62 : 46)} label={p.label} sub={p.sub} k={k} size={big ? (portrait ? 38 : 34) : portrait ? 30 : 27} color={big ? INK.ink : INK.ink} />;
      })}
      {MODERN.map((m) => {
        const [x, y] = S(m.ll);
        const k = ease(t, SNAP + 0.9, SNAP + 1.4);
        return <PlaceName key={m.label} x={x} y={y} label={m.label} k={k} size={m.label === "Siam" ? 46 : 30} color={m.label === "Siam" ? BKK.color : INK.inkSoft} />;
      })}
      {/* "the shared zone" tag inside the lens, and the bunga mas callout */}
      {(() => {
        const k = lensK * (1 - ease(t, 24.7, 25.1));
        if (k <= 0) return null;
        const [x, y] = S([105.2, 14.4]);
        return <PlaceName x={x} y={y} label="Dual overlord" sub="Overlapping power" k={k} size={portrait ? 40 : 36} color={INK.red} />;
      })()}
      {(() => {
        const k = span(t, 15.4, 17.5, 0.35);
        if (k <= 0) return null;
        const [x, y] = S(KED.ll);
        return (
          <div style={{ position: "absolute", left: x + (portrait ? 40 : 60), top: y - 210, opacity: k, transform: `scale(${lerp(0.85, 1, k)})`, transformOrigin: "0 100%", width: portrait ? 330 : 360, padding: "12px 18px", background: "rgba(251,243,220,0.94)", border: `2px solid ${INK.gold}`, outline: `1px solid ${INK.ink}`, outlineOffset: 3, fontFamily: FONT.body, fontSize: portrait ? 28 : 26, lineHeight: 1.3, color: INK.ink }}>
            <div style={{ fontWeight: 600, color: "#8A5A1E" }}>Gold & silver trees</div>
            <div>Sent every 3 years as a bond of relations</div>
          </div>
        );
      })()}
      {fadeRuler > 0 && (
        <>
          <PlaceName x={lerp(bkkS[0], rulerEnd[0], 0.3)} y={lerp(bkkS[1], rulerEnd[1], 0.3)} dy={-34} label="strong" k={ease(t, 10.0, 10.3)} size={32} color={BKK.color} />
          <PlaceName x={rulerEnd[0]} y={rulerEnd[1]} dy={-34} label="faint" k={ease(t, 10.4, 10.7)} size={32} color={INK.inkSoft} />
        </>
      )}
      {axe > 0 && (() => {
        const [x, y] = S([99.3, 11.0]);
        const [cx, cy] = S(portrait ? [97.7, 9.4] : [96.0, 12.6]);
        return (
          <>
            <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
              <line x1={x} y1={y} x2={lerp(x, cx, axe)} y2={lerp(y, cy, axe)} stroke={BKK.color} strokeWidth={2.5} strokeDasharray="6 5" />
              <circle cx={x} cy={y} r={6} fill={BKK.color} />
            </svg>
            <div style={{ position: "absolute", left: cx, top: cy, transform: `translate(-50%, 0%) scale(${lerp(0.8, 1, axe)})`, opacity: axe, padding: "10px 18px 12px", background: "rgba(251,243,220,0.95)", border: `2.5px solid ${BKK.color}`, textAlign: "center", whiteSpace: "nowrap" }}>
              <div style={{ fontFamily: FONT.title, fontWeight: 700, fontSize: portrait ? 44 : 40, color: BKK.color, lineHeight: 1.4 }}>Axe shape</div>
              <div style={{ fontFamily: FONT.body, fontSize: portrait ? 26 : 24, color: INK.ink }}>Clear by about BE 2452</div>
            </div>
          </>
        );
      })()}

      <PaperTop W={W} H={H} />
      {/* hook veil */}
      {hookVeil > 0 && <div style={{ position: "absolute", inset: 0, background: "rgba(246,232,198,0.5)", opacity: hookVeil }} />}

      {!clean && (
        <>
          <HookTitle t={t} a={0.15} strike={2.6} stamp={3.0} out={4.8} q="How big was Siam on the map?" answer="The question is wrong from the start" W={W} top={portrait ? H * 0.3 : H * 0.28} size={portrait ? 86 : 96} />
          <Cartouche x={portrait ? 40 : side} y={portrait ? 56 : 40} w={portrait ? 400 : 400} {...yearState} k={cartK} />
          <Legend x={portrait ? 470 : side} y={portrait ? 56 : 236} w={portrait ? 570 : 400} rows={LEGEND} t={t} op={span(t, 7.9, 37.3, 0.4)} size={portrait ? 26 : 25} />
          <Note x={portrait ? W / 2 : side} y={portrait ? 300 : 480} anchor={portrait ? "center" : "left"} text={t < SNAP ? "Halos are approximate illustrations from the sources" : "Lines follow today's map (Natural Earth)"} op={Math.max(span(t, 8.6, 25.0, 0.4), span(t, SNAP + 0.6, 37.3, 0.4))} size={portrait ? 22 : 20} />
          <Caption caps={CAPS} t={t} W={W} bottom={portrait ? 190 : 74} size={capSize} maxW={portrait ? 980 : 1500} />
        </>
      )}
      <Compass x={portrait ? 96 : W - 110} y={portrait ? H - 520 : H - 270} r={portrait ? 50 : 56} t={t} />

      {!clean && <Credits credits={meta.credits} portrait={portrait} color="rgba(51,36,26,0.75)" />}
      <ChapterCard
        t={t} a={25.0} b={28.4} W={W} H={H} portrait={portrait}
        rehook="Then the map-makers arrived" no="Ch. 4" title="First lines on paper" era="Surveyor era BE 2428–2452"
        chapters={["Halos", "Tribute", "Dual overlord", "Surveyors", "Axe shape"]} current={3}
      />
      {!clean && (
        <RecapCard
          t={t} a={37.3} W={W} H={H} portrait={portrait} title="Recap"
          rows={[
            { kind: "halo", text: "Power from capitals, no hard edge", at: 37.6 },
            { kind: "thread", text: "Small towns could pay more than one overlord", at: 38.0 },
            { kind: "line", text: "Today's borders came in the surveyor era", at: 38.4 },
          ]}
          foot="Read more: Thongchai Winichakul, Siam Mapped (1994)"
        />
      )}
    </AbsoluteFill>
  );
};
