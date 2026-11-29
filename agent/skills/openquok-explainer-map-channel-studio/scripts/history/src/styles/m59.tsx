// Demo on-screen copy: channel replaces with their language via a copied style file.
// m59 The Whole War, Day by Day: a music-driven "whole war in 60 seconds" map. A pale atlas
// terrain carries two solid belligerents (cobalt France, graphite German states); the occupied zone grows day by day
// from a per-cell day field (src/kit/m59-engine.ts), an amber fire line marks the front, and a swarm of pennant tokens
// crowds both sides of the line, falling and re-raising as ground changes hands. A split-flap date board ticks every
// day at a constant ~4.3 days a second, a casualty race climbs, battles flash with a burst and a name plate, a headline
// strip carries the turning points, and a treaty card closes the clip. Built for silent autoplay: every beat is text.
// Story: the Franco-Prussian War, 19 Jul 1870 to the Treaty of Frankfurt, 10 May 1871.
// Data: public/geo/m59.json + m59-relief.jpg (tools/bake/m59.ts); facts with two sources each: src/kit/m59-research.md.
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m59.json";
import { backOut, camAt, clamp01, ease, easeOut, eqc, lerp, pathOf, planeTransform, toScreen, useT, type CamKey, type LL, type P2 } from "../kit/core";
import { ATLAS, Burst, DateBoard, EventTag, Headline, Legend, Pill, PlaceLabel, RaceBoard, ResultCard, SiegeBadge, span, TitleStrip, TokenDefs, Tokens, type Tok } from "../kit/m59-chrome";
import { ANNEX_KM2, ARMISTICE, CLOCK, EVENTS, RATE, SIEGES, EN_MONTHS, TREATY, dateOf, dayOf, losses, tOf, type DateMode } from "../kit/m59-data";
import { dayState, lastFlip, latticePath, SLOTS } from "../kit/m59-engine";
import { F } from "../kit/fonts";
import { CREDIT, GeoRaster } from "../kit/ui";
import type { StyleMeta } from "./types";

/** Date board format: "num" = 06/08/1870 + alternate calendar small; "th" = local month abbreviation style. */
const DATE_MODE: DateMode = "num";

export const meta: StyleMeta = {
  id: "m59",
  nameEn: "The Whole War, Day by Day",
  desc: "The whole war in 60 seconds on pale atlas terrain: two solid sides, front line moves daily, hundreds of pennant tokens fall and re-raise, split-flap dates, casualty race, battle bursts with names, treaty card. Readable muted.",
  niches: ["War history", "World history", "Short map clips", "Long day-by-day war series"],
  palette: [ATLAS.sea, ATLAS.paper, ATLAS.fr, ATLAS.de, ATLAS.front, ATLAS.ink],
  story: "Franco-Prussian War, 19 Jul 1870–10 May 1871, day by day: border fights, Sedan, siege of Paris, armistice and loss of Alsace–Moselle.",
  credits: [
    "Map: Natural Earth (public domain) · Elevation: SRTM / GMTED2010 / ETOPO1 via Terrain Tiles (AWS Open Data)",
    "Data: English, French, and German Wikipedia (via Clodfelter 2017, Nolte 1884, Boniface 2022)",
    "Occupation front approximate from town-capture dates · Running totals are estimates",
  ],
  poster: 1010,
  seconds: 60,
  tag: "New: history map",
};

// ---------------------------------------------------------------- geometry
const proj = eqc(2.5, geo.lat0);
const path = pathOf(proj);
const mp = (p: unknown) => path({ type: "MultiPolygon", coordinates: p as LL[][][] }) ?? "";
const FRA = mp(geo.fra), DEU = mp(geo.deu), ANNEX = mp(geo.annex), LAND = mp(geo.land), LAKES = mp(geo.lakes);
const NEIGH = geo.neigh.map((n) => ({ a3: n.a3, label: (n as { label?: string; th?: string }).label ?? (n as { th: string }).th, d: mp(n.p) }));
const RIVERS = geo.rivers.map((r) => path({ type: "MultiLineString", coordinates: r.l as LL[][] }) ?? "").join("");

// ---------------------------------------------------------------- timing
const { RUN: T_RUN, ARM: T_ARM, SKIP0: T_SKIP0, SKIP1: T_SKIP1, RESULT: T_RESULT } = CLOCK;
const dayAt = (t: number) =>
  t < T_ARM ? Math.max(0, (t - T_RUN) * RATE) : t < T_SKIP0 ? ARMISTICE : lerp(ARMISTICE, TREATY, ease(t, T_SKIP0, T_SKIP1));
const thDate = (iso: string) => {
  const { d, m, y } = dateOf(dayOf(iso));
  return `${d} ${EN_MONTHS[m - 1]} ${y}`;
};

// events on the scene clock; headlines never overlap (each holds >= 2.6 s)
const EVS = EVENTS.map((e) => ({ ...e, t: tOf(dayOf(e.iso) + 0.3) }));
/** Battle plates: at most two on screen (each leaves when the second one after it arrives). */
const TAGGED = EVS.filter((e) => e.kind !== "politics");
const HEADS: { t: number; text: string; date: string }[] = [];
for (const e of EVS) {
  if (!e.head) continue;
  const prev = HEADS[HEADS.length - 1];
  HEADS.push({ t: Math.max(e.t, prev ? prev.t + 2.6 : 0), text: e.head, date: thDate(e.iso) });
}
HEADS.push({ t: T_SKIP0 + 0.1, text: "Skip armistice — jump to peace treaty", date: "10 May 1871" });

const CITIES: { label: string; ll: LL; anchor?: "left" | "right" | "center" }[] = [
  { label: "Paris", ll: [2.35, 48.86], anchor: "right" },
  { label: "Versailles", ll: [2.13, 48.8], anchor: "right" },
  { label: "Metz", ll: [6.18, 49.12] },
  { label: "Strasbourg", ll: [7.75, 48.58] },
  { label: "Sedan", ll: [4.94, 49.7] },
  { label: "Orléans", ll: [1.91, 47.9], anchor: "right" },
  { label: "Le Mans", ll: [0.2, 48.0], anchor: "right" },
  { label: "Amiens", ll: [2.3, 49.89], anchor: "right" },
  { label: "Rouen", ll: [1.1, 49.44], anchor: "right" },
  { label: "Dijon", ll: [5.04, 47.32] },
  { label: "Belfort", ll: [6.86, 47.64] },
  { label: "Lyon", ll: [4.83, 45.76] },
  { label: "Tours", ll: [0.69, 47.39], anchor: "right" },
  { label: "Bordeaux", ll: [-0.58, 44.84] },
];

export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const sz = portrait ? 1 : 0.86;
  const D = dayAt(t);
  const res = ease(t, T_RESULT, T_RESULT + 1.2);

  // ---- camera: drift with the war (start on the Alsace-Lorraine border, widen as the front widens)
  const sp = portrait ? 1 : 0.86;
  const drift = (x: number) => x * x * (3 - 2 * x);
  const K: [number, LL, number][] = [
    [0, [6.5, 48.95], 4.6],
    [16, [6.6, 48.95], 3.8],
    [30, [6.1, 49.0], 4.2],
    [44, [5.3, 49.05], 5.3],
    [64, [4.1, 48.8], 6.7],
    [100, [3.9, 48.5], 7.3],
    [140, [3.4, 48.5], 7.8],
    [190, [3.3, 48.5], 8.0],
  ];
  const KEYS: CamKey[] = K.map(([day, at, s], i) => ({ t: i ? tOf(K[i - 1][0]) : 0, at, span: s * sp, d: i ? tOf(day) - tOf(K[i - 1][0]) : 0.01, ease: drift }));
  KEYS.push({ t: T_RESULT, at: portrait ? [3.6, 48.3] : [3.4, 47.9], span: (portrait ? 8.8 : 8.6) * sp, d: 1.4 });
  const cam = camAt(KEYS, t, proj, W, H);
  const dx = portrait ? 0 : 300;
  const dy = portrait ? lerp(110, -40, res) : 20;
  const S = (ll: LL): P2 => {
    const p = toScreen(cam, proj(ll) as P2, W, H);
    return [p[0] + dx, p[1] + dy];
  };
  const pxDeg = S([3, 48])[1] - S([3, 49])[1];

  // ---- the day
  const st = dayState(D);
  const ZONE = latticePath(proj, st.zone.flat(), true);
  const FRONT = latticePath(proj, st.front, false);
  const L = losses(D);

  // ---- tokens: front swarm (both sides crowd the line) + sparse garrisons; flips fall and re-raise
  const tokS = Math.max(26, Math.min(46, pxDeg * 0.24)) * (portrait ? 1 : 0.9);
  const BAND = 0.3, FLIP = 1.8;
  const toks: Tok[] = [];
  const tokFade = 1 - res;
  for (let i = 0; i < SLOTS.length; i++) {
    const [lon, lat, seed] = SLOTS[i];
    const p0 = S([lon, lat]);
    if (p0[0] < -60 || p0[0] > W + 60 || p0[1] < -60 || p0[1] > H + 80) continue;
    const g = st.at(lon, lat);
    const nf = st.near(lon, lat);
    const front = clamp01((BAND - nf.d) / 0.1);
    const flip = lastFlip(lon, lat, D);
    const side = flip.age < FLIP ? (flip.de ? "de" : "fr") : g > 0 ? "de" : "fr";
    const home = lon > 6 && g >= 39.9 && lat > 49.2; // inside Germany proper
    const garrison = seed < (home ? 0.035 : side === "fr" ? 0.07 : 0.1) ? 1 : 0;
    const vis = Math.max(front, garrison);
    if (vis <= 0) continue;
    // march: front tokens lean into the line
    const pull = front > 0 && nf.d < 1 ? (Math.min(nf.d, 0.09) * 0.55) / Math.max(nf.d, 1e-6) : 0;
    const p = S([lon + nf.vx * pull, lat + nf.vy * pull]);
    const wob = Math.sin(t * 2.2 + seed * 40) * 2.5;
    const grow = tokS * (0.35 + 0.65 * backOut(vis));
    const op = Math.min(1, vis * 2.5) * tokFade;
    if (flip.age < FLIP) {
      // ground just changed hands: the old pennant keels over, the new one springs up
      const q = flip.age / FLIP;
      const lose = side === "de" ? "fr" : "de";
      toks.push({ x: p[0], y: p[1] + 6 * q, side: lose, s: tokS, rot: (lose === "fr" ? -1 : 1) * 88 * easeOut(q), op: tokFade * (1 - q), key: i * 2 + 1 });
      toks.push({ x: p[0], y: p[1], side, s: tokS * backOut(clamp01(flip.age / 0.9)), rot: wob, op: tokFade, key: i * 2 });
    } else toks.push({ x: p[0], y: p[1], side, s: grow, rot: wob * front, op, key: i * 2 });
  }

  // ---- layout
  const colX = portrait ? 36 : 36, colW = portrait ? W - 72 : 600;
  const titleY = 26, boardY = portrait ? 140 : 128, raceY = portrait ? 352 : 336;
  const headY = portrait ? H - 296 : H - 300;
  const head = [...HEADS].reverse().find((h) => t >= h.t && t < (res > 0 ? T_RESULT : 99));
  const status = t >= T_SKIP0 && t < T_SKIP1 + 0.2 ? "Skipping armistice" : t >= T_ARM && t < T_SKIP0 ? "Armistice" : t < T_ARM ? "1 second ≈ 4 days" : "Treaty of Frankfurt";
  const occPct = Math.round(st.occ * 100);
  const hook = 1 - ease(t, 0.2, 2.6);

  return (
    <AbsoluteFill style={{ background: ATLAS.sea, overflow: "hidden" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <TokenDefs />
        <defs>
          <clipPath id="m59-fra">
            <path d={FRA} />
          </clipPath>
          <pattern id="m59-hatch" patternUnits="userSpaceOnUse" width={14 / cam.k} height={14 / cam.k} patternTransform="rotate(45)">
            <rect width={14 / cam.k} height={14 / cam.k} fill={ATLAS.de} fillOpacity={0.35} />
            <rect width={5 / cam.k} height={14 / cam.k} fill={ATLAS.de} fillOpacity={0.85} />
          </pattern>
          <filter id="m59-glow" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation={4} />
          </filter>
        </defs>
        <g transform={`translate(${dx} ${dy}) ${planeTransform(cam, W, H)}`}>
          <GeoRaster proj={proj} bbox={geo.rbox as [number, number, number, number]} file="m59-relief.jpg" />
          <path d={LAKES} fill="#A9C4C8" />
          {NEIGH.map((n) => (
            <path key={n.a3} d={n.d} fill="#F3EBD5" fillOpacity={0.35} stroke="#8C8576" strokeWidth={1.2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
          ))}
          {/* belligerents: solid fills multiplied over the relief so the terrain still reads */}
          <path d={FRA} fill={ATLAS.fr} fillOpacity={0.8} style={{ mixBlendMode: "multiply" }} />
          <path d={DEU} fill={ATLAS.de} fillOpacity={0.86} style={{ mixBlendMode: "multiply" }} />
          <g clipPath="url(#m59-fra)">
            <path d={ZONE} fill={ATLAS.de} fillOpacity={0.88 * (1 - 0.75 * res)} style={{ mixBlendMode: "multiply" }} />
            <path d={ZONE} fill="url(#m59-hatch)" opacity={res * 0.8} />
            <path d={ANNEX} fill={ATLAS.de} fillOpacity={0.92 * res} />
          </g>
          <path d={RIVERS} fill="none" stroke="#CFE2E8" strokeOpacity={0.55} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
          <path d={LAND} fill="none" stroke="#5F6B6E" strokeOpacity={0.5} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <path d={FRA} fill="none" stroke={ATLAS.frEdge} strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
          <path d={DEU} fill="none" stroke={ATLAS.deEdge} strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
          {/* the fire line */}
          <g opacity={1 - res}>
            <path d={FRONT} fill="none" stroke={ATLAS.frontCore} strokeWidth={14} strokeOpacity={0.55} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" filter="url(#m59-glow)" />
            <path d={FRONT} fill="none" stroke={ATLAS.front} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d={FRONT} fill="none" stroke="#FFF3CF" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
          <path d={ANNEX} fill="none" stroke={ATLAS.front} strokeWidth={4} strokeDasharray="10 6" opacity={res} vectorEffect="non-scaling-stroke" />
        </g>
      </svg>

      {/* country names (under the tokens) */}
      {(() => {
        const fr = S([2.2, 46.4]), de0 = S([9.3, 49.9]), de: P2 = [Math.min(de0[0], W - 130 * sz), de0[1]], be = S([4.55, 50.6]), ch = S([7.9, 46.8]), gb = S([-0.6, 51.45]);
        const big = { fontFamily: F("Inter"), fontWeight: 900, letterSpacing: 10 * sz, color: "rgba(245,238,220,0.88)", textShadow: "0 2px 6px rgba(0,0,0,0.35)" } as const;
        return (
          <>
            <div style={{ ...big, position: "absolute", left: fr[0], top: fr[1], transform: "translate(-50%,-50%)", fontSize: 54 * sz }}>France</div>
            <div style={{ ...big, position: "absolute", left: de[0], top: de[1], transform: "translate(-50%,-50%)", fontSize: 40 * sz, textAlign: "center", lineHeight: 1.1 }}>
              German states
              <div style={{ fontSize: 22 * sz, letterSpacing: 2, fontWeight: 700 }}>Led by Prussia</div>
            </div>
            <PlaceLabel x={be[0]} y={be[1]} label="Belgium (neutral)" size={sz * 0.9} dot={false} color="#5E584C" weight={400} anchor="center" />
            <PlaceLabel x={ch[0]} y={ch[1]} label="Switzerland" size={sz * 0.9} dot={false} color="#5E584C" weight={400} anchor="center" />
            <PlaceLabel x={gb[0]} y={gb[1]} label="Britain" size={sz * 0.9} dot={false} color="#5E584C" weight={400} anchor="center" />
          </>
        );
      })()}

      {/* token swarm + bursts */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Tokens toks={toks} />
        {EVS.filter((e) => e.kind !== "politics").map((e, i) => {
          const [x, y] = S(e.ll);
          return <Burst key={i} x={x} y={y} p={(t - e.t) / 0.9} r={46 * sz} win={e.win} />;
        })}
      </svg>

      {/* cities, then siege badges, then battle plates */}
      {CITIES.map((c) => {
        const [x, y] = S(c.ll);
        if (x < -100 || x > W + 100 || y < 0 || y > H) return null;
        return <PlaceLabel key={c.label} x={x} y={y} label={c.label} size={sz * (pxDeg > 200 ? 1.05 : 0.92)} anchor={c.anchor === "right" ? "left" : (c.anchor ?? "left")} />;
      })}
      {SIEGES.filter((s) => s.icon).map((s) => {
        const end = s.to ?? s.lifted;
        const a = dayOf(s.from), b = end ? dayOf(end) : TREATY + 1;
        const k = Math.min(clamp01((D - a) * 2), 1 - clamp01((D - b - 6) / 2)) * (1 - res);
        const [x, y] = S(s.ll);
        return <SiegeBadge key={s.id} x={x} y={y + 34 * sz} days={Math.floor(Math.min(D, b) - a)} size={sz * 0.92} k={k} state={D < b ? "held" : s.to ? "fell" : "stood"} label={s.label} />;
      })}
      {EVS.map((e, i) => {
        if (e.kind === "politics") return null;
        const k = span(t, e.t, Math.min(e.t + 2.5, (TAGGED[TAGGED.indexOf(e) + 2]?.t ?? 99) + 0.25), 0.25);
        if (k <= 0) return null;
        const [x, y] = S(e.ll);
        return <EventTag key={i} x={x} y={y} label={e.label} kick={e.kick} win={e.win} k={k} size={sz * 0.9} dy={e.dy ?? -1} dx={e.dx ?? 0} />;
      })}
      {(() => {
        const [x, y] = portrait ? [W / 2, H * 0.6] : [dx + W / 2, H * 0.66];
        return <Pill x={x} y={y} text="296 days in 60 seconds" k={span(t, 0.25, 3.6, 0.35)} size={sz * 1.5} anchor="center" />;
      })()}
      {res > 0 &&
        (() => {
          const [x, y] = S([7.0, 48.7]);
          return <Pill x={x} y={y - 120 * sz} text={`Annexed ~ ${(Math.round(ANNEX_KM2 / 100) * 100).toLocaleString("en-US")} km² · ~1.6 million people`} k={res} size={sz * 0.95} anchor="center" />;
        })()}

      {/* panels */}
      {!portrait && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 690, background: "linear-gradient(90deg, rgba(233,224,200,0.92) 82%, rgba(233,224,200,0))" }} />}
      <TitleStrip x={colX} y={titleY} w={colW} k={1} size={portrait ? 1 : 0.9} pop={hook} />
      <DateBoard x={colX} y={boardY} w={colW} day={D} q={t > T_RUN && t < T_ARM ? D - Math.floor(D) : 1} mode={DATE_MODE} size={portrait ? 1 : 0.8} status={status} />
      <RaceBoard
        x={colX}
        y={raceY}
        w={colW}
        size={portrait ? 1 : 0.86}
        k={1 - res * (portrait ? 0 : 1)}
        title="Cumulative dead (incl. disease, approx.)"
        rows={[
          { side: "fr", name: "France", value: L.fr, color: ATLAS.fr },
          { side: "de", name: "Germany", value: L.de, color: "#5A5E69" },
        ]}
        facts={[
          ["French prisoners", Math.round(L.pow).toLocaleString("en-US")],
          ["Occupied", `${occPct}% of France`],
        ]}
      />
      {head && <Headline x={colX} y={headY} w={colW} text={head.text} date={head.date} p={t - head.t} size={portrait ? 1 : 0.86} />}
      <Legend x={colX} y={portrait ? H - 166 : H - 168} size={portrait ? 0.95 : 0.85} k={1 - res} note="Front lines and occupation zones are approximate day by day" />
      <ResultCard
        x={colX}
        y={portrait ? 1090 : 300}
        w={colW}
        k={ease(t, T_RESULT + 0.6, T_RESULT + 2.2, (x) => x)}
        size={portrait ? 1 : 0.84}
        kicker="10 May 1871 · outcome of 296 days of war"
        title="Treaty of Frankfurt"
        rows={[
          { big: "Alsace-Lorraine", small: `To Germany, ~ ${(Math.round(ANNEX_KM2 / 100) * 100).toLocaleString("en-US")} km² · ~1.6 million people`, color: "#7A2A1E" },
          { big: "5 billion", small: "francs war indemnity; German troops held part of France until paid in full in 1873" },
          { big: "~139,000", small: "French dead (incl. disease); ~370–380k prisoners", color: ATLAS.fr },
          { big: "~45,000", small: "German dead (some sources say ~50,000)", color: "#3A3D45" },
          { big: "German Empire", small: "Proclaimed at Versailles 18 Jan 1871, during the war" },
        ]}
        foot="Figures rounded from several sources; see research notes"
      />
      <div style={{ position: "absolute", left: colX, right: portrait ? colX : undefined, width: portrait ? undefined : colW, bottom: 12, fontFamily: F("Source Sans 3"), fontSize: portrait ? 15 : 13, lineHeight: 1.35, color: "rgba(22,24,29,0.7)" }}>
        {meta.credits.map((c) => (
          <div key={c}>{c}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
