// Demo on-screen copy: channel replaces with their language via a copied style file.
// m58 Chibi Map History: satellite map shots alternate with painted cutaway scenes played by our own
// big-head chibi cast. The map carries where / when (country cloth fills, shipping routes that draw with a steamer at
// the head, front lines and arrows, pins, a postal-cancel date stamp, count-up chips, tiny cast and ships standing ON
// the map, a persistent year rail with an odometer counter on every chapter stop); the scenes carry the people and
// the jokes (a character line in a speech card with mouth flaps, then a beat of silence). Map to scene: an iris opens
// from the pin; scene to map: the iris closes back onto it. Demo: "why the Suez Canal changed the world" (1799 survey error,
// 1859 dig, 1869 opening and the Newport legend, 1875 shares, 1956 cliffhanger).
// Sources: src/kit/m58-research.md. Geometry: tools/bake/m58.ts.
// Timeline + voice: src/kit/m58-script.ts, tools/m58-vo.ts. Cast: src/kit/m58-chibi.tsx (CastProvider "chibi").
import { geoPath } from "d3-geo";
import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m58.json";
import { useClean } from "../kit/clean";
import { backOut, ease, easeOut, gc, lerp, useT, type LL, type P2 } from "../kit/core";
import { Brand, Caption, ChapterStop, DateStamp, FONT, NumChip, P, Recap, ReHook, span, SpeechCard, YearRail, type Cap, type YearStop } from "../kit/m58-chrome";
import { Arrow, CountryFill, FrontLine, MapDefs, NightWash, Pin, RouteLine, Steamer } from "../kit/m58-map";
import { Cast, CastProvider, CHIBI_LOOKS } from "../kit/m58-cast";
import { cutaways, ROLES, timeline, type Cutaway, type Timed } from "../kit/m58-script";
import { Iris, SetField, SetOffice, SetStreet } from "../kit/m58-sets";
import { POSES, type Pose } from "../kit/m58-stick";
import type { CastMember, Who } from "../kit/m58-cast-types";
import { SAT_CREDIT, SatGlobe, satCam, satProj, satXY, type SatKey, type View } from "../kit/satellite";
import { Credits } from "../kit/slice-a";
import { CREDIT } from "../kit/ui";
import type { StyleMeta } from "./types";

const TL = timeline();
const CUTS = cutaways(TL);
const { by, at } = TL;

export const meta: StyleMeta = {
  id: "m58",
  nameEn: "Chibi Map History",
  desc: "Real satellite map alternates with big-head chibi cutaways. The map carries where/when with country cloth, shipping routes, front lines, pins, date stamps, count-up chips; scenes carry dialogue and jokes. Year rail runs through.",
  niches: ["Fun world history", "Wars and world politics", "Hard-to-believe true stories", "Geography and trade"],
  palette: [P.sea, P.paper, P.marigold, P.coral, P.fr, P.uk, P.eg, P.ink],
  story: "The Red Sea was once surveyed ~10 m higher than it is; in 1869 the Suez Canal opened and the London–Bombay sea route shortened by about 8,000 km.",
  credits: [SAT_CREDIT.bmng, "Map: Natural Earth (public domain)", "Shipping routes and country extents are approximate", "Data: Britannica, Suez Canal Authority, UK Parliament (see m58-research.md)"],
  poster: Math.round((by.c1.a + 1.4) * 30),
  seconds: Math.ceil(TL.seconds * 10) / 10,
  tag: "New: history map",
};

// ---------------------------------------------------------------- geometry
type Pt = [number, number];
const PL = geo.places as Record<keyof typeof geo.places, LL>;
const dense = (pts: Pt[]) => pts.slice(1).flatMap((p, i) => gc(pts[i] as LL, p as LL, 6).slice(i ? 1 : 0));
const CAPE = dense(geo.routes.cape as Pt[]);
const SUEZ = dense(geo.routes.suez as Pt[]);
const CANAL = geo.canal as LL[];
const mp = (p: unknown) => ({ type: "MultiPolygon" as const, coordinates: p as LL[][][] });
const C = { egypt: mp(geo.countries.egypt), britain: mp(geo.countries.britain), france: mp(geo.countries.france) };
// 1956 teaser (approximate): Israeli thrusts across Sinai, the Anglo-French landing at Port Said, the canal line
const IL_N: LL[] = [[34.25, 31.3], [33.6, 31.1], [32.75, 30.98]];
const IL_S: LL[] = [[34.85, 29.95], [33.9, 29.85], [33.05, 29.95]];
const SEA_IN: LL[] = [[32.1, 32.15], [32.22, 31.7], [32.29, 31.33]];
const FRONT56: LL[] = [[32.65, 31.15], [32.62, 30.7], [32.7, 30.3], [32.85, 29.95], [33.0, 29.55]];
// convoy anchored off Port Said on opening day: L'Aigle first, the rest behind; the legend ship slips past at night
const CONVOY: LL[] = Array.from({ length: 6 }, (_, i) => [32.31 + (i % 2) * 0.02, 31.33 + i * 0.045] as LL);

// ---------------------------------------------------------------- the cast (roles, not likenesses)
type Actor = { who: Who; seed: number };
const A: Record<string, Actor> = {
  surveyor: { who: CHIBI_LOOKS.surveyorFR, seed: 3 },
  helper: { who: CHIBI_LOOKS.labourerB, seed: 5 },
  dig1: { who: CHIBI_LOOKS.labourer, seed: 7 },
  dig2: { who: CHIBI_LOOKS.labourerB, seed: 9 },
  dig3: { who: CHIBI_LOOKS.labourer, seed: 11 },
  promoter: { who: CHIBI_LOOKS.promoterFR, seed: 13 },
  guest: { who: CHIBI_LOOKS.guest, seed: 15 },
  official: { who: CHIBI_LOOKS.officialEG, seed: 17 },
  captain: { who: CHIBI_LOOKS.captainUK, seed: 19 },
  politician: { who: CHIBI_LOOKS.politicianUK, seed: 21 },
  banker: { who: CHIBI_LOOKS.bankerUK, seed: 23 },
};

/** Mouth flap for a character line: syllable-rate open/close while the line plays. */
const talkOf = (l: Timed, t: number) => (t > l.a && t < l.b ? 0.35 + 0.65 * Math.abs(Math.sin((t - l.a) * 11.5)) * (0.7 + 0.3 * Math.sin((t - l.a) * 3.1)) : 0);
const blinkOf = (t: number, seed: number) => (((t + seed * 0.37) % 3.7) < 0.12 ? 1 : 0);
const breathe = (p: Pose, t: number, seed: number): Pose => ({ ...p, hip: [p.hip[0], p.hip[1] + Math.sin(t * 2.2 + seed) * 4] });
const digPose = (t: number, seed: number): Pose => {
  const ph = (Math.sin(t * 4.2 + seed) + 1) / 2;
  return { ...POSES.tool, hip: [-30, -250 + ph * 24], lean: 18 + ph * 16, hands: [[150 - ph * 30, -360 + ph * 120], [-10, -300 + ph * 80]] };
};

function Figure({ a, x, y, s, dir = 1, pose, face = "neutral", t, talk = 0, hold }: { a: Actor; x: number; y: number; s: number; dir?: 1 | -1; pose: Pose; face?: CastMember["face"]; t: number; talk?: number; hold?: CastMember["hold"] }) {
  return (
    <>
      <ellipse cx={x} cy={y + 4 * s} rx={130 * s} ry={26 * s} fill="#1a1208" opacity={0.28} />
      <Cast x={x} y={y} s={s} dir={dir} pose={breathe(pose, t, a.seed)} face={face} t={t} seed={a.seed} who={a.who} talk={talk} hold={hold} blink={blinkOf(t, a.seed)} />
    </>
  );
}

// ---------------------------------------------------------------- captions (narrator lines, chunked to the frame)
function narratorCaps(portrait: boolean): Cap[] {
  const max = portrait ? 24 : 36;
  const out: Cap[] = [];
  for (const l of TL.lines.filter((x) => x.who === "N")) {
    const words = l.text.split(" ");
    const chunks: string[] = [];
    for (const w of words) {
      if (chunks.length && (chunks[chunks.length - 1] + " " + w).length <= max) chunks[chunks.length - 1] += " " + w;
      else chunks.push(w);
    }
    let off = 0;
    chunks.forEach((c, i) => {
      const a = l.a + (l.d * off) / l.text.length;
      off += c.length + 1;
      const b = i === chunks.length - 1 ? l.b + 0.15 : l.a + (l.d * off) / l.text.length;
      const hl = (l.hl ?? []).filter((k) => c.includes(k)).map((k) => [k, at(l.id, k)] as [string, number]);
      out.push({ a, b, text: c, who: { color: ROLES.N.color, narrator: true }, hl });
    });
  }
  return out;
}

// ---------------------------------------------------------------- the scene
export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const clean = useClean();
  const cut = CUTS.find((c) => t >= c.a && t < c.b);

  // ---- camera keys (map time; the map keeps moving under the scenes so the iris returns to a living map)
  const wide: SatKey = { t: 0, at: portrait ? [36, 9] : [30, 8], span: portrait ? 86 : 98 };
  const KEYS: SatKey[] = [
    wide,
    { t: 0.05, at: portrait ? [36, 10] : [30, 9], span: portrait ? 82 : 92, d: by.n1.b },
    { t: by.n2.a - 0.1, at: [32.45, 30.45], span: portrait ? 3.6 : 4.4, d: 1.5, fly: true, whoosh: true },
    { t: by.n3.a, at: [32.4, 30.6], span: portrait ? 4.2 : 5.0, d: 3.5 },
    { t: by.n4.a - 0.6, at: [32.32, 31.1], span: portrait ? 1.6 : 2.0, d: 1.6 },
    { t: by.n6.a - 0.6, at: [32.32, 31.38], span: portrait ? 0.9 : 1.05, d: 1.4 },
    { t: by.n7.a, at: [32.32, 31.42], span: portrait ? 0.75 : 0.85, d: 3 },
    { t: by.n9.a - 0.7, at: portrait ? [14, 40] : [14, 44], span: portrait ? 36 : 32, d: 1.6, fly: true, whoosh: true },
    { t: by.n10.a - 0.5, at: wide.at, span: wide.span, d: 1.6, fly: true, whoosh: true },
    { t: by.n11.a - 0.5, at: [33.2, 30.5], span: portrait ? 4.6 : 5.2, d: 1.8, fly: true, whoosh: true },
    { t: by.n11.b, at: [33.2, 30.55], span: portrait ? 4.2 : 4.8, d: 2.4 },
  ];
  const v: View = satCam(KEYS, t, W, H);
  const proj = satProj(v);
  const path = geoPath(proj);
  const S = (ll: LL): P2 => satXY(v, ll) ?? [-999, -999];
  const SL = (lls: LL[]) => lls.map((p) => proj(p)).filter((p): p is [number, number] => !!p) as P2[];

  // ---- cutaway: which set, pin, iris
  const pinOf = (c: Cutaway): LL => (c.set === "office" ? PL.london : c.set === "survey" ? PL.suez : PL.portSaid);
  const irisK = cut ? Math.min(ease(t, cut.a, cut.a + 0.55, easeOut), 1 - ease(t, cut.b - 0.5, cut.b)) : 0;
  const mapOnly = !cut || irisK < 1;

  // ---- year rail
  const STOPS: YearStop[] = [
    { year: 1799, at: by.c1.a - 0.3, label: "Napoleon surveys" },
    { year: 1859, at: by.n4.a - 0.6, label: "Digging begins" },
    { year: 1869, at: by.n6.a - 0.6, label: "Canal opens" },
    { year: 1875, at: by.n9.a - 0.6, label: "Britain buys shares" },
    { year: 1956, at: by.n11.a - 0.4, label: "Crisis" },
  ];
  const bigK = Math.max(...STOPS.slice(1).map((s) => span(t, s.at, s.at + 2.1, 0.3)));
  const railOp = ease(t, by.c1.a - 0.4, by.c1.a);

  // ---- map layer content
  const n1 = by.n1, n10 = by.n10, n11 = by.n11;
  const capeP = Math.max(ease(t, n1.a + 0.2, n1.b + 0.4, (x) => x), 0);
  const routesOut = 1 - ease(t, n11.a - 0.6, n11.a);
  const capeOp = (1 - ease(t, by.n2.a, by.n2.a + 0.6) + ease(t, n10.a - 0.4, n10.a)) * routesOut;
  const suezP = ease(t, n10.a + 0.1, at("n10", "8,000"), (x) => x);
  const canalP = ease(t, at("n2", "shortcut"), at("n2", "164") + 0.4, easeOut);
  const egyptK = Math.min(span(t, at("n2", "shortcut") - 0.2, by.n4.a + 1, 0.5), 1) + span(t, by.n9.a, n10.a, 0.5) + span(t, n11.a - 0.3, TL.seconds + 1, 0.5);
  const ukK = span(t, at("n9", "Britain") - 0.3, n10.a + 0.4, 0.4);
  const frK = span(t, at("n9", "Britain"), n10.a + 0.4, 0.4);
  const night = span(t, by.n7.a - 0.2, by.c3.a, 0.5);
  const sneak = ease(t, at("n7", "sneaked"), by.n7.b, (x) => x);
  const convoyK = span(t, by.n6.a, by.n9.a - 0.7, 0.4);
  const front = ease(t, at("n11", "flashpoint"), at("n11", "flashpoint") + 1.6, easeOut);
  const arrows = ease(t, n11.a + 0.2, at("n11", "flashpoint"), easeOut);
  const digOnMap = span(t, at("n4", "peasants") - 0.1, at("n4", "corvée") + 0.4, 0.3) + span(t, by.c2.b + 0.4, by.n6.a + 2.5, 0.3);

  const ps = S(PL.portSaid), sz = S(PL.suez), lon = S(PL.london), bom = S(PL.bombay), capeS = S(PL.cape);
  const mini = portrait ? 0.075 : 0.07;

  const mapLayer = (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <MapDefs />
      <CountryFill d={path(C.egypt) ?? ""} color={P.eg} k={Math.min(1, egyptK)} op={0.5} />
      <CountryFill d={path(C.britain) ?? ""} color={P.uk} k={ukK} flag="gb" />
      <CountryFill d={path(C.france) ?? ""} color={P.fr} k={frK} flag="fr" />
      <RouteLine pts={SL(CAPE)} p={capeP} color={t > n10.a - 0.5 ? P.cape : P.route} dashed={t > n10.a - 0.5} op={Math.min(1, capeOp)} ship={t < by.n2.a && capeP < 1 ? 0.55 : 0} t={t} />
      <RouteLine pts={SL(SUEZ)} p={suezP} op={routesOut} color={P.route} ship={suezP > 0 && suezP < 1 ? 0.55 : 0} t={t} shipColor={P.uk} />
      <RouteLine pts={SL(CANAL)} p={canalP * (1 - ease(t, by.n9.a - 0.8, by.n9.a - 0.2))} color={P.mint} w={6} />
      {/* opening day convoy off Port Said, and the legend ship slipping past at night */}
      {convoyK > 0 && (
        <g opacity={convoyK}>
          {CONVOY.map((ll, i) => {
            const q = S(ll);
            return <Steamer key={i} x={q[0]} y={q[1]} angle={-90} s={portrait ? 0.42 : 0.36} t={t} band={i === 0 ? P.fr : P.paperDk} lights={night > 0.3} />;
          })}
          {t > by.n7.a - 0.2 && (() => {
            const from = S([32.37, 31.62]), to = S([32.335, 31.29]);
            const q: P2 = [lerp(from[0], to[0], sneak), lerp(from[1], to[1], sneak)];
            return <Steamer x={q[0]} y={q[1]} angle={-90} s={portrait ? 0.42 : 0.36} t={t} band={P.uk} />;
          })()}
        </g>
      )}
      {/* 1956 teaser: arrows and a front line across Sinai (approximate) */}
      <Arrow pts={SL(IL_N)} p={arrows} color={P.il} />
      <Arrow pts={SL(IL_S)} p={arrows} color={P.il} />
      <Arrow pts={SL(SEA_IN)} p={ease(t, at("n11", "1956"), at("n11", "flashpoint") + 0.6, easeOut)} color={P.uk} w={0.9} />
      <FrontLine pts={SL(FRONT56)} p={front} side={1} />
      {/* tiny cast standing on the map */}
      <CastProvider cast="chibi">
        {digOnMap > 0 &&
          [[32.27, 31.02], [32.36, 30.93], [32.29, 30.82]].map((ll, i) => {
            const q = S(ll as LL);
            const a = [A.dig1, A.dig2, A.dig3][i];
            return (
              <g key={i} opacity={Math.min(1, digOnMap)} transform={`translate(${q[0]} ${q[1]}) scale(${ease(t, at("n4", "peasants") + i * 0.15, at("n4", "peasants") + 0.4 + i * 0.15, backOut)}) translate(${-q[0]} ${-q[1]})`}>
                <Figure a={a} x={q[0]} y={q[1]} s={mini} dir={i % 2 ? -1 : 1} pose={digPose(t, i)} t={t} hold={{ kind: "shovel" }} />
              </g>
            );
          })}
        {front > 0 &&
          [[33.25, 30.9], [33.3, 30.2], [32.4, 31.45]].map((ll, i) => {
            const q = S(ll as LL);
            return <Figure key={i} a={{ who: CHIBI_LOOKS.soldierA, seed: 25 + i * 2 }} x={q[0]} y={q[1]} s={mini * front} dir={-1} pose={POSES.stand} t={t} />;
          })}
      </CastProvider>
      {/* pins */}
      <Pin x={lon[0]} y={lon[1]} t={t} a={n1.a + 0.1} label="London" k={span(t, n1.a, by.n2.a + 0.3) + span(t, by.n9.a, n10.b)} color={P.uk} />
      <Pin x={bom[0]} y={bom[1]} t={t} a={n1.a + 0.6} label="Bombay" k={span(t, n1.a, by.n2.a + 0.3) + span(t, n10.a, n10.b)} color={P.marigold} />
      <Pin x={capeS[0]} y={capeS[1]} t={t} a={at("n1", "Africa")} label="Cape of Good Hope" k={span(t, n1.a, by.n2.a)} size={0.8} color={P.cape} />
      <Pin x={sz[0]} y={sz[1]} t={t} a={by.n2.a + 0.8} label="Suez" k={span(t, by.n2.a, by.n4.a)} color={P.coral} />
      <Pin x={ps[0]} y={ps[1]} t={t} a={by.n4.a} label="Port Said" k={span(t, by.n4.a - 0.2, by.n9.a - 0.7) + span(t, n11.a, TL.seconds + 1)} color={P.coral} />
      {/* chips */}
      <NumChip x={(capeS[0] + bom[0]) / 2 + (portrait ? 60 : 160)} y={(capeS[1] + bom[1]) / 2} t={t} a={at("n1", "20,000")} b={by.n2.a + 0.4} to={19600} unit="km" prefix="≈ " size={portrait ? 1.05 : 0.95} />
      <NumChip x={sz[0] + (portrait ? 170 : 300)} y={sz[1] - 60} px={(ps[0] + sz[0]) / 2} py={(ps[1] + sz[1]) / 2} t={t} a={at("n2", "164")} b={by.c1.a} to={164} unit="km" size={portrait ? 1.1 : 1} />
      <StruckChip x={sz[0] + (portrait ? 150 : 280)} y={sz[1] - 40} t={t} a={by.n3.a - 0.2} hit={at("n3", "wrong")} b={at("n3", "shrunk the world") + 0.2} size={portrait ? 1.05 : 1} />
      <NumChip x={ps[0] + (portrait ? 160 : 280)} y={ps[1] + 40} t={t} a={at("n9", "44")} b={n10.a} to={44} unit="% of shares" size={portrait ? 1.05 : 1} accent={P.uk} />
      <NumChip x={lon[0] + (portrait ? 40 : 120)} y={lon[1] - 120} t={t} a={at("n9", "44") + 0.7} b={n10.a} to={4} prefix="£" unit="million · loan" size={portrait ? 1.05 : 1} accent={P.uk} />
      <NumChip x={(capeS[0] + bom[0]) / 2 + (portrait ? 60 : 200)} y={(capeS[1] + bom[1]) / 2 + 30} t={t} a={n10.a + 0.4} b={n10.b + 0.4} to={19600} unit="km via Africa" prefix="≈ " size={portrait ? 0.9 : 0.8} accent={P.cape} />
      <NumChip x={ps[0] + (portrait ? 40 : 120)} y={ps[1] - (portrait ? 160 : 110)} t={t} a={at("n10", "8,000") - 0.6} b={n10.b + 0.4} to={11700} unit="km via Suez" prefix="≈ " size={portrait ? 0.9 : 0.8} />
      <NumChip x={W / 2} y={portrait ? H * 0.34 : H * 0.3} t={t} a={at("n10", "8,000")} b={n10.b + 0.3} to={7900} unit="km shorter" prefix="− " size={portrait ? 1.5 : 1.4} accent={P.coral} />
      {/* date stamps */}
      <DateStamp x={ps[0] + (portrait ? -170 : -420)} y={ps[1] + (portrait ? 230 : 60)} t={t} a={at("n4", "1859") - 0.1} b={at("n4", "corvée") + 0.3} place="Port Said" date="25 Apr 1859" size={portrait ? 0.95 : 0.9} />
      <NumChip x={ps[0] + (portrait ? 150 : 300)} y={ps[1] - (portrait ? 120 : 60)} t={t} a={at("n4", "twenty thousand")} b={at("n4", "corvée") + 0.3} to={20000} unit="people per shift" prefix="≈ " size={portrait ? 1.1 : 1} accent={P.eg} />
      <DateStamp x={ps[0] + (portrait ? -170 : -380)} y={ps[1] + (portrait ? 300 : 130)} t={t} a={at("n6", "1869") - 0.1} b={by.n7.a - 1.4} place="Port Said" date="17 Nov 1869" color={P.fr} size={portrait ? 0.95 : 0.9} />
      <DateStamp x={W / 2 + (portrait ? 0 : 420)} y={portrait ? H * 0.62 : H * 0.5} t={t} a={at("n11", "1956") - 0.1} b={TL.seconds + 1} place="Suez Canal" date="26 Jul 1956" color={P.uk} size={portrait ? 0.95 : 0.9} />
      {/* legend tag on the Newport beat */}
      {night > 0 && <LegendTag x={ps[0] + (portrait ? 30 : 120)} y={ps[1] - (portrait ? 300 : 260)} k={span(t, at("n7", "legend"), by.c3.a, 0.3)} />}
    </svg>
  );

  // ---- cutaway scenes
  const set = cut ? { survey: SetField, dig: SetField, quay: SetStreet, office: SetOffice }[cut.set] : null;
  const variant = cut?.set === "survey" ? "survey" : cut?.set === "dig" ? "dig" : cut?.set === "quay" ? "quay" : "office";
  const mood = cut?.set === "survey" ? "dust" : cut?.set === "dig" ? "dust" : cut?.set === "quay" ? "day" : "warm";
  const push = cut ? ease(t, cut.a, cut.b, (x) => x) : 0;
  const stage = set ? set.stage(W, H) : null;
  const pin = cut ? S(pinOf(cut)) : [W / 2, H / 2];
  const scene: ReactNode = cut && set && stage ? <CutScene cut={cut} t={t} W={W} H={H} portrait={portrait} stage={stage} /> : null;

  return (
    <AbsoluteFill style={{ background: "#05080D" }}>
      {mapOnly && (
        <>
          <SatGlobe W={W} H={H} view={v} patches={["m58-suez"]} />
          <NightWash W={W} H={H} k={night} />
          {mapLayer}
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(ellipse 80% 70% at 50% 45%, rgba(0,0,0,0) 60%, rgba(4,10,14,0.55) 100%)" }} />
        </>
      )}
      {cut && set && (
        <Iris W={W} H={H} x={pin[0]} y={pin[1]} k={irisK}>
          <set.Back W={W} H={H} t={t} push={push} variant={variant} mood={mood} />
          {scene}
          <set.Front W={W} H={H} t={t} push={push} variant={variant} mood={mood} />
          <SceneCards cut={cut} t={t} W={W} H={H} portrait={portrait} stage={stage!} />
        </Iris>
      )}
      {!clean && (
        <>
          <YearRail stops={STOPS} t={t} W={W} H={H} portrait={portrait} big={cut ? 0 : bigK} op={railOp} />
          <ChapterStop t={t} a={by.n4.a - 0.5} b={by.n4.a + 1.9} n="Ch. 1" title="Digging the desert" W={W} H={H} portrait={portrait} />
          <ChapterStop t={t} a={by.n6.a - 0.5} b={by.n6.a + 1.9} n="Ch. 2" title="Opening day" W={W} H={H} portrait={portrait} />
          <ChapterStop t={t} a={by.n9.a - 0.5} b={by.n9.a + 1.9} n="Ch. 3" title="Britain changes tack" W={W} H={H} portrait={portrait} />
          <ChapterStop t={t} a={by.n11.b + 0.1} b={TL.seconds + 1} n="Next" title="Suez Crisis 1956" W={W} H={H} portrait={portrait} />
          <TitleLockup t={t} a={at("n3", "story")} b={by.n4.a - 0.6} W={W} H={H} portrait={portrait} />
          <ReHook t={t} a={by.n7.a - 1.35} b={by.n7.a + 0.7} kicker="But the night before the ceremony" line="One ship refused to wait in line" W={W} H={H} portrait={portrait} />
          <Recap
            t={t} a={n10.b + 0.25} b={n11.a - 0.1} title="Quick recap" W={W} H={H} portrait={portrait}
            rows={[
              { year: 1799, text: "Mis-measured the Red Sea ~10 m higher", color: P.fr },
              { year: 1869, text: "Opened a 164 km canal with zero locks", color: P.eg },
              { year: 1875, text: "Britain bought ~44% of the shares", color: P.uk },
            ]}
          />
          <Caption caps={narratorCaps(portrait)} t={t} W={W} H={H} portrait={portrait} />
          <Brand W={W} portrait={portrait} />
          <Credits credits={meta.credits} portrait={portrait} color="rgba(255,244,221,0.72)" size={portrait ? 13 : 13} />
        </>
      )}
    </AbsoluteFill>
  );
};

type Stage = { floorY: number; s: number; slots: number[] };

/** The cast of one cutaway, standing on the set's floor line. */
function CutScene({ cut, t, W, H, portrait, stage }: { cut: Cutaway; t: number; W: number; H: number; portrait: boolean; stage: Stage }) {
  const { floorY: y, s, slots } = stage;
  const fig = (node: ReactNode) => (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <CastProvider cast="chibi">{node}</CastProvider>
    </svg>
  );
  if (cut.set === "survey") {
    const c1 = by.c1;
    return fig(
      <>
        <Figure a={A.helper} x={slots[3]} y={y} s={s * 0.92} dir={-1} pose={POSES.stand} face="thinking" t={t} hold={{ kind: "staff" }} />
        <Figure a={A.surveyor} x={slots[1]} y={y} s={s} dir={1} pose={t > c1.a ? POSES.pointUp : POSES.think} face={t > c1.a ? "surprised" : "thinking"} t={t} talk={talkOf(c1, t)} />
      </>,
    );
  }
  if (cut.set === "dig") {
    const c2 = by.c2;
    return fig(
      <>
        <Figure a={A.promoter} x={slots[3]} y={y} s={s * 0.95} dir={-1} pose={POSES.point} t={t} face="joy" />
        <Figure a={A.dig1} x={slots[0]} y={y} s={s} dir={1} pose={digPose(t, 0)} t={t} hold={{ kind: "shovel" }} />
        <Figure a={A.dig3} x={slots[2]} y={y} s={s} dir={-1} pose={digPose(t, 2)} t={t} hold={{ kind: "shovel" }} />
        <Figure a={A.dig2} x={slots[1]} y={y} s={s} dir={1} pose={t > c2.a - 0.2 ? POSES.front : digPose(t, 1)} face={t > c2.a - 0.2 ? "scared" : "neutral"} t={t} talk={talkOf(c2, t)} hold={t > c2.a - 0.2 ? undefined : { kind: "shovel" }} />
      </>,
    );
  }
  if (cut.set === "quay") {
    const c3 = by.c3, c4 = by.c4;
    return fig(
      <>
        <Figure a={A.official} x={slots[0]} y={y} s={s * 0.95} dir={1} pose={POSES.stand} face={t > c3.a ? "surprised" : "neutral"} t={t} />
        <Figure a={A.guest} x={slots[1]} y={y} s={s} dir={1} pose={t > c3.a ? POSES.point : POSES.stand} face={t > c3.a ? "angry" : "joy"} t={t} talk={talkOf(c3, t)} />
        <Figure a={A.captain} x={slots[3]} y={y} s={s} dir={-1} pose={t > c4.a - 0.2 ? POSES.present : POSES.stand} face={t > c4.a - 0.2 ? "sly" : "neutral"} t={t} talk={talkOf(c4, t)} />
      </>,
    );
  }
  const c5 = by.c5;
  return fig(
    <>
      <Figure a={A.banker} x={slots[3]} y={y} s={s * 0.97} dir={-1} pose={POSES.present} face="sly" t={t} hold={{ kind: "scroll" }} />
      <Figure a={A.politician} x={slots[1]} y={y} s={s} dir={1} pose={t > c5.a ? POSES.pointUp : POSES.think} face={t > c5.a ? "joy" : "thinking"} t={t} talk={talkOf(c5, t)} />
    </>,
  );
}

/** Speech cards and in-scene chips for one cutaway (HTML over the set, inside the iris). */
function SceneCards({ cut, t, W, H, portrait, stage }: { cut: Cutaway; t: number; W: number; H: number; portrait: boolean; stage: Stage }) {
  const { floorY: y, s, slots } = stage;
  const headY = y - 700 * s; // chibi hat tops sit about −720..−820 (chibiTop); the card notch lands just above
  const sz = portrait ? 1.15 : 1;
  // a card holds 1.1 s past its line, but never past the next speaker's line in the same scene
  const card = (l: Timed, x: number, dir: 1 | -1) => {
    const next = TL.lines.find((n) => n.a > l.a && n.who !== "N");
    return <SpeechCard key={l.id} hx={x} hy={headY} t={t} a={l.a - 0.1} b={Math.min(cut.b - 0.3, l.b + 1.1, next && next.a < cut.b ? next.a - 0.05 : Infinity)} text={l.text} color={ROLES[l.who].color} dir={dir} size={sz} maxW={Math.min(portrait ? 700 : 620, ((dir > 0 ? W - x : x) - 60 * sz - 36) / sz)} />;
  };
  return (
    <>
      {cut.set === "survey" && card(by.c1, slots[1], 1)}
      {cut.set === "dig" && card(by.c2, slots[1], 1)}
      {cut.set === "quay" && card(by.c3, slots[1], 1)}
      {cut.set === "quay" && card(by.c4, slots[3], -1)}
      {cut.set === "quay" && <NewsStamp x={W / 2} y={portrait ? H * 0.3 : H * 0.24} k={span(t, by.c4.b + 0.05, cut.b, 0.3)} t={t} a={by.c4.b + 0.05} size={portrait ? 1.1 : 1} />}
      {cut.set === "office" && card(by.c5, slots[1], 1)}
    </>
  );
}

/** "~10 m?" chip struck through on "wrong" and corrected underneath. */
function StruckChip({ x, y, t, a, hit, b, size }: { x: number; y: number; t: number; a: number; hit: number; b: number; size: number }) {
  const k = span(t, a, b, 0.25);
  if (k <= 0) return null;
  const strike = ease(t, hit, hit + 0.3, easeOut);
  const fix = ease(t, hit + 0.35, hit + 0.7, backOut);
  const fs = 46 * size;
  return (
    <g opacity={k} transform={`translate(${x} ${y})`}>
      <foreignObject x={-320 * size} y={-fs * 1.1} width={640 * size} height={fs * 3.6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: fs * 0.25 }}>
          <div style={{ position: "relative", background: P.paper, borderRadius: fs * 0.4, padding: `${fs * 0.08}px ${fs * 0.4}px`, fontFamily: FONT.head, fontSize: fs, color: P.ink, boxShadow: `0 ${fs * 0.1}px 0 ${P.fr}` }}>
            Red Sea ~10 m higher
            <div style={{ position: "absolute", left: -8, right: -8, top: "50%", height: fs * 0.14, background: P.coral, transformOrigin: "left", transform: `scaleX(${strike}) rotate(-4deg)`, borderRadius: 6 }} />
          </div>
          <div style={{ transform: `scale(${fix})`, background: P.coral, color: P.paper, borderRadius: fs * 0.4, padding: `${fs * 0.04}px ${fs * 0.36}px`, fontFamily: FONT.head, fontSize: fs * 0.72 }}>Barely different · zero locks</div>
        </div>
      </foreignObject>
    </g>
  );
}

/** "Legend?" tag over the night map (the Newport story is a legend; src/kit/m58-research.md fact 7). */
function LegendTag({ x, y, k }: { x: number; y: number; k: number }) {
  if (k <= 0) return null;
  return (
    <g opacity={k} transform={`translate(${x} ${y}) rotate(-6) scale(${0.8 + 0.2 * k})`}>
      <rect x={-150} y={-38} width={300} height={70} rx={14} fill="none" stroke={P.marigold} strokeWidth={5} strokeDasharray="14 8" />
      <text y={12} textAnchor="middle" fontFamily='"Mitr", sans-serif' fontSize={40} fill={P.marigold}>
        Legend?
      </text>
    </g>
  );
}

/** Newspaper stamp: a folded paper with a headline bar and "L'Aigle leads the line". */
function NewsStamp({ x, y, k, t, a, size }: { x: number; y: number; k: number; t: number; a: number; size: number }) {
  if (k <= 0) return null;
  const pop = ease(t, a, a + 0.4, backOut);
  const fs = 40 * size;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(3deg) scale(${pop})`, opacity: k }}>
      <div style={{ background: "#F3ECDA", border: `3px solid ${P.ink}`, padding: `${fs * 0.3}px ${fs * 0.6}px`, boxShadow: "0 10px 0 rgba(0,0,0,0.25)", fontFamily: FONT.head, color: P.ink, textAlign: "center" }}>
        <div style={{ fontSize: fs * 0.5, letterSpacing: 4, borderBottom: `3px double ${P.ink}`, paddingBottom: 4 }}>Newspaper 30 Nov 1869</div>
        <div style={{ fontSize: fs, marginTop: 6 }}>L'Aigle leads the line</div>
        <div style={{ fontSize: fs * 0.55, color: P.inkSoft }}>British warship behind</div>
      </div>
    </div>
  );
}

/** Title lockup on the promise line: "Suez Canal" with the kicker, over the map. */
function TitleLockup({ t, a, b, W, H, portrait }: { t: number; a: number; b: number; W: number; H: number; portrait: boolean }) {
  const k = span(t, a, b, 0.35);
  if (k <= 0) return null;
  const pop = ease(t, a, a + 0.5, backOut);
  const fs = portrait ? 130 : 140;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: portrait ? H * 0.28 : H * 0.22, display: "flex", flexDirection: "column", alignItems: "center", opacity: k, transform: `scale(${0.9 + 0.1 * pop})` }}>
      <div style={{ fontFamily: FONT.head, fontSize: fs * 0.28, color: P.marigold, letterSpacing: 6, textShadow: "0 3px 10px rgba(0,0,0,0.7)" }}>The shortcut that shrank the world</div>
      <div style={{ fontFamily: FONT.head, fontWeight: 600, fontSize: fs, color: P.paper, lineHeight: 1.05, textShadow: `0 6px 0 ${P.sea}, 0 12px 30px rgba(0,0,0,0.6)`, width: W, textAlign: "center" }}>Suez Canal</div>
    </div>
  );
}
