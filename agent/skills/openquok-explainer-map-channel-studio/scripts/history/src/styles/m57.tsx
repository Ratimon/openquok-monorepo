// Demo on-screen copy: channel replaces with their language via a copied style file.
// m57 Inkwash long-listen: cream paper, a paper-tone outline map, minimal black ink that draws
// itself, grey washes that bleed in at each place chapter (“Chapter N”), concept diagrams that draw line by line, and
// honesty on screen (source cards, an “assumption” stamp, data notes). The chapter system is the centrepiece: a
// wet-paper wipe into an enso chapter card, a quiet running tab, and the ink-drawn index page. Every motion lives in a
// declared window (src/kit/m57-demo.ts T/MOTION), so long episodes render from motion frames only (tools/m57-long.ts).
// Demo: cold open + chapter 1 Bueng Kan + the index of the 24-chapter episode “where provincial lines came from”.
// Sources: src/kit/m57-research.md. Geometry: tools/bake/m57.ts.
import type { GeoPermissibleObjects } from "d3-geo";
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m57.json";
import { useClean } from "../kit/clean";
import { backOut, camAt, ease, easeOut, eqc, lerp, pathOf, planeTransform, toScreen, useT, type CamKey, type LL, type P2 } from "../kit/core";
import { ChapterCard, ChapterIndex, ChapterTab, PageWipe, type ChapterRow } from "../kit/m57-chapters";
import { CAPS, CHAPTERS, EPISODE_MIN, SECONDS, T } from "../kit/m57-demo";
import { useContext } from "react";
import { AssumeTag, BurnCaptions, Caption, DocSlip, FONT, halo, INK, InkDefs, InkLabel, InkPath, NestDiagram, Note, Paper, PaperTop, PondSketch, SourceCard, span, Wash } from "../kit/m57-ink";
import { Credits } from "../kit/slice-a";
import { CREDIT } from "../kit/ui";
import type { StyleMeta } from "./types";

export const meta: StyleMeta = {
  id: "m57",
  nameEn: "Inkwash Long-Listen",
  desc: "Cream paper, pale outline map, self-drawing black ink, grey washes per chapter, self-drawing diagrams, source cards and assumption stamps on screen, ink-drawn chapter index. Built for 40–70 minute listen-along docs with low render cost.",
  niches: ["Long-form listen documentaries", "Thai local history", "Geography and governance", "Education"],
  palette: [INK.paper, INK.land, INK.ink, INK.inkSoft, INK.seal, INK.water],
  story: "Where provincial lines came from: Thailand's 2011 law split eight Nong Khai districts into Bueng Kan province along existing district lines; demo opens the 24-chapter index.",
  credits: ["Map: Natural Earth (public domain)", "District boundaries: Royal Thai Survey Department, OCHA ROAP via geoBoundaries (CC BY 3.0 IGO)"],
  poster: 875,
  seconds: SECONDS,
  tag: "New: history map",
};

// ---------------------------------------------------------------- geometry
const proj = eqc(101, 14);
const path = pathOf(proj);
type Poly = number[][][];
const mp = (p: unknown) => path({ type: "MultiPolygon", coordinates: p as Poly[] } as GeoPermissibleObjects) ?? "";
const ml = (l: unknown) => path({ type: "MultiLineString", coordinates: l as number[][][] } as GeoPermissibleObjects) ?? "";
const P = (ll: LL) => proj(ll) as P2;
const LAND = mp(geo.land);
const THA = mp(geo.tha);
const THA_BOUNDS = path.bounds({ type: "MultiPolygon", coordinates: geo.tha } as GeoPermissibleObjects) as [P2, P2];
const COUNTRY_LINES = ml(geo.countryLines);
const RIVERS = ml(geo.rivers.flatMap((r) => r.l));
const PROV_ALL = ml(geo.provLines);
// province lines draw north to south: delay by each chain's mean latitude
const PROV = geo.provLines.map((l) => ({ d: ml([l]), lat: l.reduce((s, p) => s + p[1], 0) / l.length }));
const N = geo.near;
const BK_D = N.districts.filter((d) => d.prov === "bk").sort((a, b) => a.at[0] - b.at[0]).map((d) => ({ ...d, d: mp(d.p) }));
const BK_FILL = mp(BK_D.flatMap((d) => d.p));
const OLD_FILL = mp(N.districts.flatMap((d) => d.p));
const OLD_NK = ml([...N.oldNkLand, ...N.oldNkRiver]);
const INNER = ml([...N.nkInner, ...N.bkInner]);
const NEW_LINE = ml(N.newLine);
const MEKONG = ml(N.mekong);
const MEKONG_AT = N.mekong[0][Math.floor(N.mekong[0].length * 0.55)] as LL;
const NEW_MID = N.newLine[0][Math.floor(N.newLine[0].length * 0.45)] as LL;
const BK_AT = geo.places.buengkan as LL;
/** Bueng Kan town on the Mekong bank (Wikipedia: 18°21′N 103°39′E). */
const BK_TOWN: LL = [103.65, 18.36];
const NK_TOWN = geo.places.nongkhai as LL;
const OLD_AT: LL = [103.05, 17.98];
const BK_P = P(BK_AT);
/** Radius of the place wash in plane units (1.25 degrees of latitude). */
const WASH_R = (1.25 * Math.PI * 1000) / 180;
const ROWS: ChapterRow[] = CHAPTERS.map((c) => ({ ...c, dot: c.key ? P(geo.places[c.key as keyof typeof geo.places] as LL) : undefined }));

export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const clean = useClean();
  const burn = useContext(BurnCaptions);
  const KEYS: CamKey[] = portrait
    ? [
        { t: 0, at: [101.0, 13.2], span: 14.6 },
        { t: T.camCut, at: [103.12, 18.06], span: 2.24, d: 0.01 },
        { t: T.camPush[0], at: [103.72, 18.13], span: 1.12, d: T.camPush[1] - T.camPush[0] },
      ]
    : [
        { t: 0, at: [97.6, 12.9], span: 16.8 },
        { t: T.camCut, at: [103.63, 17.95], span: 1.85, d: 0.01 },
        { t: T.camPush[0], at: [103.97, 18.05], span: 1.42, d: T.camPush[1] - T.camPush[0] },
      ];
  const cam = camAt(KEYS, t, proj, W, H);
  const k = cam.k;
  const PT = planeTransform(cam, W, H);
  const S = (ll: LL) => toScreen(cam, P(ll), W, H);
  const close = t >= T.camCut;
  const out = 1 - ease(t, ...T.closeOut);

  // ---- cold open
  const provStart = (lat: number) => T.provDraw[0] + ((20.5 - lat) / 15) * (T.provDraw[1] - T.provDraw[0] - 0.9);
  const titleK = 1 - ease(t, ...T.titleOut);
  const docK = Math.min(ease(t, ...T.docIn, easeOut), 1 - ease(t, ...T.docOut));
  const ringP = ease(t, ...T.bkRing, (x) => x);
  const bkS = S(BK_AT);

  // ---- close-up
  const reveal = ease(t, ...T.reveal, (x) => 1 - (1 - x) ** 2);
  const revealR = reveal * Math.hypot(W, H) * 1.15;
  const wet = lerp(1.8, 1, ease(t, ...T.dry));
  const bkK = BK_D.map((_, i) => ease(t, T.bkDistrict0 + 0.3 * i, T.bkDistrict0 + 0.3 * i + 0.4));
  const bkNameK = 1 - ease(t, ...T.bkLabel);
  const capSize = portrait ? 48 : 44;

  const closeup = close && t >= T.reveal[0] && (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="m57-placewash">
          <stop offset="0" stopColor={INK.wash} stopOpacity={0.14 * wet} />
          <stop offset="0.35" stopColor={INK.wash} stopOpacity={0.1 * wet} />
          <stop offset="0.7" stopColor={INK.wash} stopOpacity={0.04 * wet} />
          <stop offset="1" stopColor={INK.wash} stopOpacity={0} />
        </radialGradient>
      </defs>
      {reveal < 1 && (
        <defs>
          <mask id="m57-reveal" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
            <rect width={W} height={H} fill="#000" />
            <g filter="url(#m57-ragged)">
              <circle cx={bkS[0]} cy={bkS[1]} r={revealR} fill="#fff" />
            </g>
          </mask>
        </defs>
      )}
      <g mask={reveal < 1 ? "url(#m57-reveal)" : undefined}>
        <g filter="url(#m57-pool)">
          <g transform={PT}>
            <circle cx={BK_P[0]} cy={BK_P[1]} r={WASH_R} fill="url(#m57-placewash)" />
          </g>
        </g>
        <g filter="url(#m57-bleed)">
          <g transform={PT}>
            <path d={MEKONG} fill="none" stroke={INK.water} strokeOpacity={0.3 * ease(t, ...T.mekong)} strokeWidth={22 / k} strokeLinecap="round" strokeLinejoin="round" />
            <Wash d={OLD_FILL} op={0.07 * ease(t, ...T.oldNkFill)} />
            {BK_D.map((d, i) => (
              <Wash key={d.en} d={d.d} op={0.12 * bkK[i]} />
            ))}
          </g>
        </g>
        <g filter="url(#m57-rough)">
          <g transform={PT}>
            <InkPath d={MEKONG} p={ease(t, ...T.mekong, (x) => x)} w={1.6} k={k} color={INK.water} soak={0} />
            <InkPath d={INNER} p={ease(t, ...T.districtLines, (x) => x)} w={1.1} k={k} color={INK.inkSoft} soak={0.05} />
            <InkPath d={NEW_LINE} p={ease(t, ...T.districtLines, (x) => x)} w={1.1} k={k} color={INK.inkSoft} soak={0.05} />
            <InkPath d={OLD_NK} p={ease(t, ...T.oldNk, (x) => x)} w={2.8} k={k} />
            <InkPath d={NEW_LINE} p={ease(t, ...T.newLine, (x) => x)} w={6} k={k} soak={0.2} />
          </g>
        </g>
      </g>
    </svg>
  );

  return (
    <AbsoluteFill style={{ background: INK.paper, overflow: "hidden" }}>
      <InkDefs W={W} H={H} />
      <Paper W={W} H={H} />
      {/* paper-tone map: land a shade darker than the paper, faint coast, dotted country lines, pale rivers */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={PT}>
          <path d={LAND} fill={INK.land} stroke={INK.coast} strokeWidth={1.3 / k} strokeLinejoin="round" />
          <path d={COUNTRY_LINES} fill="none" stroke={INK.coast} strokeWidth={1.3 / k} strokeDasharray={`${3 / k} ${5 / k}`} />
          <path d={RIVERS} fill="none" stroke={INK.water} strokeOpacity={0.28} strokeWidth={1.4 / k} strokeLinejoin="round" />
          {close && <path d={PROV_ALL} fill="none" stroke={INK.faint} strokeWidth={1.4 / k} strokeLinejoin="round" />}
          {close && <path d={THA} fill="none" stroke={INK.coast} strokeWidth={1.8 / k} strokeLinejoin="round" />}
        </g>
      </svg>

      {/* national ink: Thailand outline, then every province line north to south; Bueng Kan gets a seal wash */}
      {!close && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <g filter="url(#m57-bleed)">
            <g transform={PT}>
              <Wash d={BK_FILL} color={INK.seal} op={0.42 * ease(t, T.bkRing[0], T.bkRing[0] + 0.6)} />
            </g>
          </g>
          <g filter="url(#m57-rough)">
            <g transform={PT}>
              <InkPath d={THA} w={2.4} k={k} />
              {PROV.map((pl, i) => {
                const a = provStart(pl.lat);
                return <InkPath key={i} d={pl.d} p={ease(t, a, a + 0.9, (x) => x)} w={1.15} k={k} soak={0.06} />;
              })}
            </g>
            {ringP > 0 && (
              <ellipse cx={bkS[0]} cy={bkS[1]} rx={portrait ? 62 : 52} ry={portrait ? 50 : 42} transform={`rotate(-12 ${bkS[0]} ${bkS[1]})`} fill="none" stroke={INK.seal} strokeWidth={3.2} pathLength={1} strokeDasharray={`${ringP} 1`} strokeLinecap="round" />
            )}
          </g>
        </svg>
      )}
      {closeup}

      {/* cold-open labels */}
      {!close && (
        <InkLabel x={bkS[0] + (portrait ? 0 : 70)} y={bkS[1] + (portrait ? -84 : -64)} text="Bueng Kan" sub="Newest line BE 2554" k={ease(t, ...T.bkTag)} size={portrait ? 40 : 34} color={INK.seal} anchor={portrait ? "center" : "left"} />
      )}

      {/* close-up labels */}
      {close && (
        <>
          {(() => {
            const [x, y] = S(MEKONG_AT);
            return (
              <>
                <InkLabel x={x} y={y} dy={-30} text="Mekong River" k={ease(t, T.mekong[1] - 0.3, T.mekong[1] + 0.1) * out} size={portrait ? 30 : 28} color={INK.water} />
                <InkLabel x={x} y={y} dy={-110} text="Laos" k={0.7 * ease(t, T.mekong[1] - 0.3, T.mekong[1] + 0.1) * out} size={portrait ? 30 : 28} color={INK.inkMute} font={FONT.body} />
              </>
            );
          })()}
          {(() => {
            const [x, y] = S(OLD_AT);
            const kk = Math.min(ease(t, ...T.nkLabel), 1 - ease(t, ...T.nkSubOut));
            return <InkLabel x={x} y={y} text="Nong Khai" sub="Before BE 2554 all this was one province" k={kk} size={portrait ? 50 : 46} />;
          })()}
          {(() => {
            const [x, y] = S([103.0, 17.8]);
            return <InkLabel x={x} y={y} text="Nong Khai" k={ease(t, T.nkSubOut[1], T.nkSubOut[1] + 0.4) * out} size={portrait ? 40 : 36} color={INK.inkSoft} />;
          })()}
          {BK_D.map((d, i) => {
            const [x, y] = S(d.at as LL);
            const kk = ease(t, T.bkDistrict0 + 0.3 * i, T.bkDistrict0 + 0.3 * i + 0.35, backOut) * out;
            if (kk <= 0) return null;
            return (
              <div key={d.en} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${Math.max(0, kk).toFixed(3)})`, textAlign: "center" }}>
                <div style={{ margin: "0 auto", width: 34, height: 34, borderRadius: 17, background: INK.seal, color: INK.paperHi, fontFamily: FONT.num, fontWeight: 700, fontSize: 21, lineHeight: "34px" }}>{i + 1}</div>
                <div style={{ opacity: bkNameK, fontFamily: FONT.hand, fontSize: portrait ? 23 : 21, color: INK.ink, whiteSpace: "nowrap", ...halo(portrait ? 23 : 21) }}>{d.en}</div>
              </div>
            );
          })}
          {(() => {
            const [x, y] = S([103.72, 17.66]);
            return <InkLabel x={x} y={y} text="Bueng Kan Province" sub="8 districts · created 23 Mar BE 2554" k={ease(t, ...T.bkLabel) * out} size={portrait ? 54 : 50} font={FONT.title} />;
          })()}
          {(() => {
            const [x, y] = S(NEW_MID);
            const kk = ease(t, ...T.annot) * out;
            if (kk <= 0) return null;
            const lx = x - (portrait ? 40 : 200), ly = y + (portrait ? 150 : 90);
            return (
              <>
                <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
                  <path d={`M${lx + (portrait ? 0 : 60)} ${ly - 26} Q${x - 50} ${y + 50} ${x - 10} ${y + 8}`} fill="none" stroke={INK.seal} strokeWidth={2.6} strokeLinecap="round" pathLength={1} strokeDasharray={`${kk} 1`} />
                  <circle cx={x - 6} cy={y + 4} r={5 * kk} fill={INK.seal} />
                </svg>
                <InkLabel x={lx} y={ly} text="New provincial line" sub="Same as the old district line" k={kk} size={portrait ? 34 : 32} color={INK.seal} />
              </>
            );
          })()}
          {(() => {
            // the name note sits in the side panel, tied to the town by a seal leader line
            const [x, y] = S(BK_TOWN);
            const pk = ease(t, ...T.pond, (v) => v) * out;
            const cx = portrait ? 800 : 1600, top = portrait ? 236 : 650;
            const px = cx, py = top + (portrait ? 190 : 175);
            return (
              <>
                {pk > 0 && (
                  <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
                    <path d={`M${x} ${y} Q${lerp(x, px, 0.5)} ${Math.min(y, py) - 120} ${px - 90} ${py - 10}`} fill="none" stroke={INK.seal} strokeWidth={2.2} strokeDasharray="2 6" strokeLinecap="round" opacity={pk} />
                    <circle cx={x} cy={y} r={7 * pk} fill={INK.paperHi} stroke={INK.seal} strokeWidth={2.5} />
                  </svg>
                )}
                <InkLabel x={x} y={y} dy={-30} text="Bueng Kan town" k={pk} size={portrait ? 26 : 24} color={INK.seal} />
                <PondSketch x={px} y={py} k={pk} s={portrait ? 1.1 : 1.1} />
                <AssumeTag x={cx} y={top} k={ease(t, ...T.stamp, backOut) * out} sub="Name origin per local history" size={portrait ? 0.95 : 0.9} anchor="center" />
                <Note x={cx} y={py + (portrait ? 74 : 70)} anchor="center" text="Former name Bueng Kanjan became Bueng Kan BE 2477" k={ease(t, ...T.pondNote) * out} size={portrait ? 24 : 21} />
              </>
            );
          })()}
        </>
      )}

      {/* panels */}
      {!clean && (
        <>
          {titleK > 0 && (
            <div style={{ position: "absolute", left: portrait ? 0 : 110, width: portrait ? W : 820, top: portrait ? 40 : 236, textAlign: portrait ? "center" : "left", opacity: titleK }}>
              <div style={{ fontFamily: FONT.title, fontWeight: 700, fontSize: portrait ? 104 : 128, lineHeight: 1.62, color: INK.ink, ...halo(portrait ? 104 : 128, 0.7) }}>
                Where province lines
                <br />
                came from
              </div>
              <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 32 : 30, color: INK.seal, letterSpacing: 1, marginTop: 4 }}>Full episode {EPISODE_MIN} min · 24 stops</div>
            </div>
          )}
          <DocSlip
            x={portrait ? 60 : 110}
            y={portrait ? 150 : 290}
            w={portrait ? W - 120 : 780}
            k={docK}
            write={ease(t, ...T.docWrite, (x) => x)}
            head="Section 3 · Bueng Kan Province Establishment Act BE 2554"
            text="Separate Bueng Kan, Seka, ... districts to establish Bueng Kan Province with the same local-government areas those districts already had ..."
            hl="those districts already had"
            hlK={ease(t, ...T.docHl)}
            foot="Excerpt from Royal Gazette Vol. 128 Part 18g"
            size={portrait ? 1.05 : 1}
          />
          <ChapterTab x={portrait ? 44 : 44} y={portrait ? 46 : 32} k={ease(t, ...T.tab) * out} no={1} total={CHAPTERS.length} place="Bueng Kan" year="BE 2554" size={portrait ? 1.05 : 1} />
          <NestDiagram
            x={portrait ? 50 : 1340}
            y={portrait ? 230 : 170}
            w={portrait ? 470 : 520}
            h={portrait ? 400 : 400}
            t={t}
            k={out}
            boxes={[
              { label: "Province", at: T.boxes[0] },
              { label: "District", at: T.boxes[1] },
              { label: "Subdistrict", at: T.boxes[2] },
              { label: "Village", at: T.boxes[3] },
            ]}
            bold={[1, T.bold[0]]}
            size={portrait ? 0.95 : 1}
          />
          <SourceCard
            x={portrait ? 556 : 1350}
            y={portrait ? 250 : 640}
            w={portrait ? 480 : 500}
            k={Math.min(ease(t, ...T.card, easeOut), 1 - ease(t, ...T.cardOut))}
            write={ease(t, ...T.cardWrite, (x) => x)}
            title="Bueng Kan Province Establishment Act BE 2554"
            lines={["Royal Gazette Vol. 128 Part 18g", "Proclaimed 22 Mar BE 2554, effective next day", "Section 3 splits 8 districts from Nong Khai"]}
            size={portrait ? 0.92 : 1}
          />
          <Note x={portrait ? W / 2 : 44} y={portrait ? 1505 : 196} anchor={portrait ? "center" : "left"} w={portrait ? undefined : 420} text="District lines from BE 2562 open data for illustration — not a legal map" k={span(t, T.reveal[1] - 0.3, T.closeOut[1], 0.4)} size={portrait ? 21 : 19} />
        </>
      )}

      <PaperTop W={W} H={H} />

      {/* chapter system: wipe into the chapter card, later into the index page */}
      <PageWipe t={t} a={T.wipe1.a} b={T.wipe1.b} W={W} H={H} seed={3}>
        <ChapterCard t={t} a={T.wipe1.a} W={W} H={H} portrait={portrait} no={1} total={CHAPTERS.length} place="Bueng Kan" theme="The newest line, split from Nong Khai" year="BE 2554" kicker="Walking back from the youngest line first" />
      </PageWipe>
      <PageWipe t={t} a={T.wipe2} b={1e9} W={W} H={H} seed={8}>
        <ChapterIndex t={t} a={T.index} rows={ROWS} done={1} next={[2, 3, 4]} W={W} H={H} portrait={portrait} outline={THA} bounds={THA_BOUNDS} title="Contents" sub={`Where province lines came from · ${CHAPTERS.length} stops · ${EPISODE_MIN} min`} />
      </PageWipe>

      {!clean && burn && <Caption caps={CAPS} t={t} W={W} bottom={portrait ? 200 : 48} size={capSize} maxW={portrait ? 990 : 1500} />}
      {!clean && <Credits credits={meta.credits} portrait={portrait} color="rgba(31,26,21,0.62)" />}
    </AbsoluteFill>
  );
};

