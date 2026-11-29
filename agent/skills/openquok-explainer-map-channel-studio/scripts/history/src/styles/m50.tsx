// Demo on-screen copy: channel replaces with their language via a copied style file.
// m50 Why-on-the-Map Diorama: a question answered on a dark-sea parchment map with one consistent vector prop
// set. The question is the title box; each spoken reason drops a numbered marker on the place it names, its props pop
// up on their exact spots, distances are measured live (a ruler whose counter runs while it draws), a step counter
// runs the flood calendar, and every reason collapses into a checklist chip that slams in as a "3 reasons recap" at the end.
// Story: why Ayutthaya sat on an island. 1) the rivers were its moat (UNESCO; Wikipedia, Burmese-Siamese War 1765-67),
// 2) the flood season drove besiegers away (Prince Damrong via th.wikipedia; en.wikipedia), 3) a gate to
// the sea far enough upstream to be safe from sea-going warships (UNESCO; Baker & Phongpaichit 2017). Twist: in
// 1767 the besiegers stayed through the flood season. Facts, two sources each: src/kit/m50-research.md.
// Long-form stills: input prop card = "chapter" | "rehook" | "props" (chapter card, re-hook card, the prop sheet).
// Data: public/geo/m50.json (tools/bake/m50.ts): Natural Earth 10m land and rivers, OpenStreetMap rivers and sites.
import { AbsoluteFill, getInputProps } from "remotion";
import geo from "../../public/geo/m50.json";
import { along, backOut, camAt, clamp01, cumLen, ease, eqc, lerp, lineD, llScreen, partial, useT, type CamKey, type LL, type P2 } from "../kit/core";
import { WhyMap, unitsPerKm, type WetLine } from "../kit/m50-map";
import { Prop, PROP_EN, PT, type PropKind } from "../kit/m50-props";
import { Captions, ChapterCard, Chip, Compass, Credits, HEAD, Label, REASON, ReasonMarker, ReHookCard, Ruler, StatCard, StepCounter, TitleBox, WHY, textW } from "../kit/m50-why";
import type { StyleMeta } from "./types";

/** JSON lon/lat pair as a tuple. */
const ll = (p: number[]): LL => [p[0], p[1]];
const SCALE = 100000;
const proj = eqc(100.56, 14.2, SCALE);
const S = { palace: ll(geo.sites.palace), phetFort: ll(geo.sites.phetFort), mouth: ll(geo.sites.mouth), threePagodas: ll(geo.sites.threePagodas) };
const ISLAND = geo.island as LL[];
const PERIM = geo.perimeterKm;
const SEA_KM = geo.seaKm;
const AYU_BE = 1893, FALL_BE = 2310, RETREAT_BE = 2303;
// the lines below must stay true for this data and these sources (see m50-research.md)
if (FALL_BE - AYU_BE !== 417) throw new Error("m50: Ayutthaya as capital 417 years (BE 1893 to 2310)");
if (RETREAT_BE - 543 !== 1760 || FALL_BE - 543 !== 1767) throw new Error("m50: BE/CE calendar mismatch");
if (Math.round(PERIM * 10) / 10 !== 12.6 || Math.round(SEA_KM) !== 91) throw new Error(`m50: measured distances changed ${PERIM} ${SEA_KM}`);

const NAMES = ["Rivers as a moat", "Floods drive armies back", "Gateway to the sea"];
const QUESTION = "Why did Ayutthaya sit on an island?";

export const meta: StyleMeta = {
  id: "m50",
  nameEn: "Why-on-the-Map Diorama",
  desc: "A black title box poses the question; each answer lands on a dark-sea parchment map with numbered markers, shared vector props on real coordinates, a live measuring ruler, and a checklist that stacks into a final recap. Built for history “why” clips.",
  niches: ["Thai history", "Political geography", "Why-style explainers", "General knowledge"],
  palette: [WHY.sea, WHY.land, WHY.red, WHY.blue, WHY.gold, WHY.black],
  story: `Why Ayutthaya sat on an island: three rivers as a moat (~${PERIM.toFixed(1)} km around the island), floods that drove besiegers back, and ~${Math.round(SEA_KM)} km from the river mouth (trade close in, warships kept out). In BE ${FALL_BE} the besiegers stayed through the flood season.`,
  credits: [
    "Map: Natural Earth 10m (public domain) · Rivers and sites around the island: © OpenStreetMap contributors (ODbL 1.0)",
    "UNESCO World Heritage 576 · Thai–Burmese wars via th.wikipedia · en.wikipedia: Burmese-Siamese wars 1759-60, 1765-67",
    "Baker & Phongpaichit, A History of Ayutthaya (2017) · Distances measured from map data · Flood and props are illustrative",
  ],
  poster: 600,
  seconds: 39.5,
  tag: "New: history map",
};

// ---------------------------------------------------------------- timeline (seconds, estimated narration)
const T_FLY = 3.0, T_RIVERS = 5.2, T_SLOTS = 7.6;
const T1 = 8.8, T1_RULER = 10.6, T1_ARMY = 12.8, T1_DONE = 14.8;
const T2 = 15.4, T2_CAL = 17.2, T2_BACK = 19.6, T2_DONE = 21.2;
const T_REHOOK = 21.8;
const T3 = 23.4, T3_RULER = 25.4, T3_SHIPS = 27.2, T3_DONE = 30.4;
const T_RECAP = 31.0, T_TWIST = 33.4, T_ASK = 37.4;

const BEATS: [number, number, string][] = [
  [0.4, T_FLY, `Capital for **417 years**, set amid the waters`],
  [T_FLY, T_RIVERS, "Ayutthaya sits in the **Chao Phraya** floodplain"],
  [T_RIVERS, T_SLOTS, "**Three rivers** wrap around the city"],
  [T_SLOTS, T1, "So why did it have to be an **island**?"],
  [T1, T1_RULER, "Reason 1: **rivers as a moat**"],
  [T1_RULER, T1_ARMY, `Island perimeter ~ **${PERIM.toFixed(1)} km**`],
  [T1_ARMY, T1_DONE + 0.6, "Besiegers had to **cross water** before the walls"],
  [T2, T2_CAL, "Reason 2: **floods drive armies back**"],
  [T2_CAL, T2_BACK, "Rains from May, rise through Sep, peak **Nov**"],
  [T2_BACK, T_REHOOK, "Fields turn to sea — the siege camp must **retreat**"],
  [T3, T3_RULER, "Reason 3: **gateway to the sea**"],
  [T3_RULER, T3_SHIPS, `~**${Math.round(SEA_KM)} km** to today's river mouth`],
  [T3_SHIPS, 28.8, "Close enough for **merchant ships**"],
  [28.8, T_RECAP, "Far enough to keep **warships** from the sea out"],
  [T_RECAP, T_TWIST, "**Three reasons recap**"],
  [T_TWIST, 35.6, `But BE ${FALL_BE}: the besiegers **refused to retreat**`],
  [35.6, T_ASK, "They stayed through the flood season and **took the capital** that year"],
  [T_ASK, 39.6, "Which reason matters **most to you**?"],
];

// ---------------------------------------------------------------- places and paths
const OVER: LL = [100.0, 15.0];
const ISLE: LL = [100.562, 14.356];
const PLAIN: LL = [100.565, 14.366];
const GULF: LL = [100.57, 13.95];
const ARMY_PATH: LL[] = [[100.522, 14.408], [100.532, 14.396], [100.541, 14.384], [100.549, 14.3705]];
const ELE_PATH: LL[] = [[100.512, 14.418], [100.521, 14.406], [100.53, 14.393], [100.537, 14.382]];
const RICE: LL[] = [[100.512, 14.392], [100.598, 14.4], [100.522, 14.333], [100.607, 14.334], [100.567, 14.411], [100.62, 14.37]];
// ships: the Natural Earth Chao Phraya from today's mouth up to Ayutthaya
const CP = geo.chaoPhraya as LL[];
const nearest = (p: LL) => CP.reduce((bi, q, i) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(CP[bi][0] - p[0], CP[bi][1] - p[1]) ? i : bi), 0);
const SHIP_ROUTE: LL[] = [S.mouth, ...CP.slice(nearest(S.palace), nearest(S.mouth) + 1).reverse(), S.palace];

const WET: { key: keyof typeof geo.water; km: number; lit: number }[] = [
  { key: "chaoPhraya", km: 0.2, lit: 0 },
  { key: "paSak", km: 0.14, lit: 1 },
  { key: "lopburi", km: 0.09, lit: 2 },
  { key: "khlongMueang", km: 0.09, lit: 2 },
  { key: "noi", km: 0.07, lit: -1 },
];

const win = (t: number, a: number, b: number, r = 0.35) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

export const Scene = () => {
  const { t: tReal, W, H, portrait } = useT();
  const input = getInputProps();
  const card = typeof input.card === "string" ? input.card : undefined;
  if (card === "props") return <PropSheet W={W} H={H} portrait={portrait} />;
  // long-form stills freeze the map at the moment the card belongs to
  const t = card === "chapter" ? 18.6 : card === "rehook" ? 22.6 : tReal;
  const u = Math.min(W, H) / 1080;

  // camera: spans are degrees across the shorter side; in portrait the action sits ~160 px above the centre so the
  // checklist (top) and the cards and captions (bottom) keep their bands
  const pdy = (span: number) => (portrait ? span * 0.15 : 0);
  const key = (tt: number, at: LL, span: number, d = 1.6, fly = false): CamKey => ({ t: tt, at: [at[0], at[1] - pdy(span)], span, d, fly });
  const KEYS: CamKey[] = [
    { t: 0, at: portrait ? OVER : [99.55, 14.5], span: portrait ? 4.8 : 4.4 },
    key(T_FLY, ISLE, 0.11, 3.0, true),
    key(T1 + 2.2, ISLE, 0.095, 2.0),
    key(T2 - 0.4, portrait ? PLAIN : [100.6, PLAIN[1]], 0.17, 1.4),
    key(T3 - 0.4, portrait ? [100.8, GULF[1]] : [GULF[0], 13.85], portrait ? 1.15 : 1.4, 2.0, true),
    key(T_RECAP, portrait ? [100.8, GULF[1]] : [GULF[0], 13.85], portrait ? 1.6 : 1.65, 2.2),
  ];
  const cam = camAt(KEYS, t, proj, W, H);
  const xy = (ll: LL): P2 => llScreen(cam, proj, ll, W, H);
  const pxKm = unitsPerKm(SCALE) * cam.k;
  const zIsle = Math.min(W, H) / (0.11 * 111.2), zOver = Math.min(W, H) / (4.6 * 111.2);
  const z = clamp01(Math.log(pxKm / zOver) / Math.log(zIsle / zOver));
  const propSize = lerp(108, 124, z) * u * (portrait ? 1.08 : 1);
  const wetK = clamp01((pxKm - 18) / 30);

  // ---------------------------------------------------------------- state per beat
  const riverLit = [ease(t, T_RIVERS + 0.1, T_RIVERS + 0.7), ease(t, T_RIVERS + 0.7, T_RIVERS + 1.3), ease(t, T_RIVERS + 1.3, T_RIVERS + 1.9)].map((k) => k * (1 - ease(t, T1, T1 + 0.6)));
  const wet: WetLine[] = WET.map((w) => ({ pts: geo.water[w.key] as LL[], widthKm: w.km, lit: w.lit < 0 ? 0 : riverLit[w.lit] }));
  const regionK = ease(t, T_RIVERS + 1.9, T_RIVERS + 2.6) * (1 - 0.5 * ease(t, T_RECAP, T_RECAP + 0.6));
  const flood = ease(t, T2_CAL + 0.4, T2_BACK, (x) => x) * (1 - ease(t, T3 - 0.6, T3 + 0.4));
  const months = [{ label: "May", note: "Rains begin" }, { label: "Jun" }, { label: "Jul" }, { label: "Aug" }, { label: "Sep", note: "Water rises" }, { label: "Oct" }, { label: "Nov", note: "Peak" }];
  const monthP = 6 * ease(t, T2_CAL + 0.2, T2_BACK - 0.2, (x) => x);
  const level = clamp01((monthP - 3.6) / 2.4);

  // army: marches in on reason 1, holds, retreats as the flood peaks
  const armyIn = ease(t, T1_ARMY, T1_ARMY + 1.8);
  const armyBack = ease(t, T2_BACK + 0.2, T2_DONE + 0.4);
  const armyP = armyIn * (1 - 0.85 * armyBack);
  const armyPts = ARMY_PATH.map(xy), elePts = ELE_PATH.map(xy);
  const armyAt = along(armyPts, armyP).p, eleAt = along(elePts, clamp01(armyP - 0.05)).p;
  const armyOut = ease(t, T2_DONE, T2_DONE + 0.5);
  const armyK = ease(t, T1_ARMY - 0.2, T1_ARMY + 0.3);

  // rulers
  const isleScreen = ISLAND.map(xy);
  const perimP = ease(t, T1_RULER, T1_RULER + 2.0, (x) => x);
  const perimK = 1 - ease(t, T1_ARMY + 0.4, T1_ARMY + 0.9);
  const seaP = ease(t, T3_RULER, T3_RULER + 1.8);
  const seaK = 1 - ease(t, T_RECAP - 0.2, T_RECAP + 0.3);
  // wall: the island ring pulled 8 % toward its centre (the wall stood inside the river ring; drawn approximately)
  const c0 = xy(S.palace);
  const wallPts = isleScreen.map(([x, y]): P2 => [lerp(x, c0[0], 0.08), lerp(y, c0[1], 0.08)]);
  const wallP = ease(t, T1_RULER + 0.2, T1_RULER + 2.2, (x) => x);

  // ships up the river
  const routeScr = SHIP_ROUTE.map(xy);
  const routeCum = cumLen(routeScr);
  const ships = [0, 1].map((i) => {
    const p = ease(t, T3_SHIPS + i * 0.9, T_RECAP + 0.2 + i * 0.4, (x) => x) * 0.92;
    const a = along(routeScr, p, routeCum), b = along(routeScr, Math.min(1, p + 0.01), routeCum);
    return { at: a.p, face: (b.p[0] < a.p[0] ? -1 : 1) as 1 | -1, k: win(t, T3_SHIPS + i * 0.9, T_RECAP + 0.3) };
  });

  // checklist slots and chips
  const slotSize = (portrait ? 32 : 28) * u;
  const slot = (i: number): P2 => (portrait ? [40 * u, 196 * u + i * 76 * u] : [40 * u, 64 * u + i * 66 * u]);
  const recapSize = (portrait ? 56 : 50) * u;
  const recapW = Math.max(...NAMES.map((n) => textW(n, recapSize))) + recapSize * 3.6;
  const recapRow = (i: number): P2 => [W / 2 - recapW / 2, (portrait ? H * 0.36 : H * 0.36) + i * recapSize * 2.15];
  const reasonAt: LL[] = [S.palace, [100.598, 14.384], S.mouth];
  const markT = [T1, T2 + 0.2, T3 + 1.0];
  const doneT = [T1_DONE, T2_DONE, T3_DONE];
  const recapK = ease(t, T_RECAP, T_RECAP + 0.7, backOut);
  const shake = t > T_RECAP + 0.5 && t < T_RECAP + 0.85 ? Math.sin(t * 90) * 10 * u * (1 - (t - T_RECAP - 0.5) / 0.35) : 0;
  const mapDim = ease(t, T_RECAP, T_RECAP + 0.6) * 0.62;

  const chips = NAMES.map((name, i) => {
    const m = xy(reasonAt[i]);
    const appear = ease(t, markT[i] + 0.5, markT[i] + 0.9);
    const fly = ease(t, doneT[i], doneT[i] + 0.7);
    const nearW = textW(name, 44 * u) + 44 * u * 3.4;
    // chip beside its marker: reason 1 below (inside the island), 2 above (open plain), 3 below in the sea (portrait)
    // or right of the marker head (landscape, where the captions sit low)
    const near: P2 = i === 1 ? [m[0] - nearW / 2, m[1] - 210 * u] : i === 2 && !portrait ? [m[0] + 60 * u, m[1] - 80 * u] : [m[0] - nearW / 2, m[1] + 110 * u];
    const flown: P2 = [lerp(near[0], slot(i)[0], fly), lerp(near[1], slot(i)[1], fly)];
    const pos: P2 = [lerp(flown[0], recapRow(i)[0], recapK), lerp(flown[1], recapRow(i)[1], recapK)];
    const size = lerp(lerp(44 * u, slotSize, fly), recapSize, recapK);
    const tick = ease(t, doneT[i] + 0.6, doneT[i] + 0.9) * (recapK > 0 ? ease(t, T_RECAP + 0.9 + i * 0.35, T_RECAP + 1.2 + i * 0.35) : 1);
    return { name, pos, size, appear, tick, i };
  });
  const slotsK = ease(t, T_SLOTS, T_SLOTS + 0.5) * (1 - recapK);

  const titleK = ease(t, 0.15, 0.7);
  const titleOut = ease(t, T_FLY - 0.3, T_FLY + 0.2);
  const hookProps: { kind: PropKind; at: LL; t: number; label?: string }[] = [
    { kind: "pass", at: S.threePagodas, t: 0.7, label: "Three Pagodas Pass" },
    { kind: "jungle", at: [98.9, 14.15], t: 0.9 },
    { kind: "jungle", at: [99.15, 16.4], t: 1.05 },
    { kind: "river", at: [100.12, 15.7], t: 1.25, label: "Pak Nam Pho" },
    { kind: "rice", at: [100.25, 15.05], t: 1.4 },
    { kind: "rice", at: [99.95, 14.35], t: 1.55 },
    { kind: "ship", at: [100.75, 12.75], t: 1.75 },
    { kind: "wall", at: S.palace, t: 2.0, label: "Ayutthaya" },
  ];
  const hookOut = ease(t, T_FLY + 0.2, T_FLY + 0.9);
  const ayu = xy(S.palace);
  const fort = xy(S.phetFort);
  const mouth = xy(S.mouth);

  const capY = portrait ? H * 0.775 : H * 0.9;
  const statX = portrait ? 40 * u : W * 0.66;
  const coastAt = portrait ? xy([100.86, 13.4]) : xy([100.8, 13.47]);
  const statY = portrait ? H * 0.585 : H * 0.6;

  return (
    <AbsoluteFill style={{ background: WHY.seaDeep, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${shake}px, 0)` }}>
        <WhyMap W={W} H={H} cam={cam} proj={proj} scale={SCALE} land={geo.land as LL[][][]} rivers={geo.rivers as LL[][]} main={CP} wet={wet} wetK={wetK} region={ISLAND} regionK={regionK} flood={flood} t={t} />
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {/* overview labels and diorama props (hook) */}
          {hookOut < 1 && (
            <g opacity={1 - hookOut}>
              <Label x={xy([100.65, 12.45])[0]} y={xy([100.65, 12.45])[1]} text="Gulf of Thailand" size={38 * u} weight={400} fill={WHY.seaText} halo={WHY.sea} haloW={5} spacing={8 * u} />
              {!portrait && <Label x={xy([97.3, 13.4])[0]} y={xy([97.3, 13.4])[1]} text="Andaman Sea" size={34 * u} weight={400} fill={WHY.seaText} halo={WHY.sea} haloW={5} spacing={6 * u} />}
              <Label {...lbl(xy([101.25, 15.12]))} text="Chao Phraya floodplain" size={30 * u} fill={WHY.inkSoft} spacing={4 * u} op={ease(t, 1.2, 1.8)} />
              {hookProps.map((hp, i) => {
                const p = xy(hp.at);
                const k = ease(t, hp.t, hp.t + 0.45);
                return (
                  <g key={i}>
                    <Prop kind={hp.kind} x={p[0]} y={p[1]} size={propSize * (hp.kind === "wall" ? 0.95 : 0.85)} k={k} bob={hp.kind === "ship" ? t : undefined} />
                    {hp.label && <Label x={hp.kind === "wall" ? p[0] + 66 * u : p[0]} y={p[1] + (hp.kind === "wall" ? 10 : 42) * u} text={hp.label} size={(hp.kind === "wall" ? 36 : 28) * u} anchor={hp.kind === "wall" ? "start" : "middle"} op={ease(t, hp.t + 0.3, hp.t + 0.6)} />}
                  </g>
                );
              })}
            </g>
          )}
          {/* the target: Ayutthaya pulses while the camera flies in */}
          {t < T_RIVERS + 1.2 && (
            <g opacity={ease(t, 1.9, 2.3) * (1 - ease(t, T_RIVERS + 0.4, T_RIVERS + 1.2))}>
              {[0, 0.5].map((ph) => {
                const q = (t * 0.9 + ph) % 1;
                return <circle key={ph} cx={ayu[0]} cy={ayu[1]} r={(26 + 70 * q) * u} fill="none" stroke={WHY.red} strokeWidth={5 * u} opacity={1 - q} />;
              })}
              <circle cx={ayu[0]} cy={ayu[1]} r={12 * u} fill={WHY.red} stroke={WHY.paper} strokeWidth={4 * u} />
              {hookOut > 0 && <Label x={ayu[0] + 30 * u} y={ayu[1] - 26 * u} text="Ayutthaya" size={40 * u} anchor="start" op={hookOut} />}
            </g>
          )}
          {/* island zoom: river names, the island, the wall ring */}
          {wetK > 0.5 && t < T3 && (
            <g opacity={clamp01((wetK - 0.5) * 2) * (1 - ease(t, T3 - 0.8, T3 - 0.3))}>
              <Label {...lbl(xy([100.548, 14.3325]))} text="Chao Phraya River" size={34 * u} fill="#1F4E79" op={0.4 + 0.6 * riverLit[0] + ease(t, T_RIVERS + 2, T_RIVERS + 2.4)} />
              <Label {...lbl(xy([100.5935, 14.355]))} text="Pa Sak" size={34 * u} fill="#1F4E79" op={0.4 + 0.6 * riverLit[1] + ease(t, T_RIVERS + 2, T_RIVERS + 2.4)} />
              <Label {...lbl(xy([100.58, 14.392]))} text="Lopburi" size={34 * u} fill="#1F4E79" op={0.4 + 0.6 * riverLit[2] + ease(t, T_RIVERS + 2, T_RIVERS + 2.4)} />
              <Label {...lbl(xy([100.5655, 14.3652]))} text="Khlong Mueang" size={22 * u} fill="#1F4E79" op={Math.max(riverLit[2], 0.7 * ease(t, T_RIVERS + 2, T_RIVERS + 2.4) * (1 - ease(t, T1, T1 + 0.4)))} />
              <Label {...lbl(xy([100.563, 14.3465]))} text="City island" size={40 * u} fill={WHY.red} spacing={4 * u} op={regionK * (1 - ease(t, T1 - 0.2, T1 + 0.2))} />
              {wallP > 0 && <WallRing pts={wallPts} p={wallP} u={u} />}
              <Prop kind="fort" x={fort[0]} y={fort[1]} size={propSize * 0.8} k={ease(t, T1_ARMY + 0.2, T1_ARMY + 0.6)} />
              <Label x={fort[0] + 70 * u} y={fort[1] + 20 * u} text="Phet Fort" size={26 * u} anchor="start" op={ease(t, T1_ARMY + 0.5, T1_ARMY + 0.9)} />
              {RICE.map((r, i) => {
                const p = xy(r);
                return <Prop key={i} kind="rice" x={p[0]} y={p[1]} size={propSize * 0.72} k={ease(t, T2 + 0.4 + i * 0.12, T2 + 0.8 + i * 0.12)} wet={ease(t, T2_CAL + 0.8 + i * 0.15, T2_BACK - 0.2)} />;
              })}
              {flood > 0.3 && <Label {...lbl(xy([100.533, 14.346]))} text="Flooded fields (illustration)" size={28 * u} fill={WHY.paper} halo="#1F4E79" op={clamp01((flood - 0.3) * 3)} />}
              <Prop kind="elephants" x={eleAt[0]} y={eleAt[1]} size={propSize * 0.85} k={armyK} out={armyOut} face={armyBack > 0.02 ? -1 : 1} />
              <Prop kind="army" x={armyAt[0]} y={armyAt[1]} size={propSize * 0.85} k={armyK} out={armyOut} team="#7A3E9D" face={armyBack > 0.02 ? -1 : 1} />
              {armyK > 0 && <Label x={armyAt[0]} y={armyAt[1] + 40 * u} text="Besieging army" size={26 * u} op={armyK * (1 - armyOut) * (1 - ease(t, T2, T2 + 0.4))} />}
            </g>
          )}
          <Ruler pts={isleScreen} p={perimP} k={perimK} total={PERIM} decimals={1} sub="Measured along rivers around the island" size={44 * u} color={WHY.amber} cardAt={[ayu[0], ayu[1] + 290 * u]} tick={22 * u} />
          {/* reason 3: coast label, ships, the sea ruler */}
          {t > T3 - 0.6 && t < T_RECAP + 1 && (
            <g opacity={ease(t, T3 - 0.2, T3 + 0.4) * (1 - ease(t, T_RECAP, T_RECAP + 0.6))}>
              <Label x={xy([100.95, 13.2])[0]} y={xy([100.95, 13.2])[1]} text="Gulf of Thailand" size={40 * u} weight={400} fill={WHY.seaText} halo={WHY.sea} haloW={5} spacing={8 * u} />
              <Label {...lbl(coastAt)} text="Today's coastline" size={26 * u} weight={400} fill={WHY.seaText} halo={WHY.sea} haloW={5} anchor="start" />
              <Prop kind="wall" x={ayu[0]} y={ayu[1]} size={propSize * 0.9} k={ease(t, T3, T3 + 0.4)} />
              <Label x={ayu[0] + 60 * u} y={ayu[1] + 12 * u} text="Ayutthaya" size={34 * u} anchor="start" />
              {ships.map((s, i) => <Prop key={i} kind="ship" x={s.at[0]} y={s.at[1]} size={propSize * 1.0} k={s.k} face={s.face} bob={t + i} />)}
            </g>
          )}
          <Ruler pts={[ayu, mouth]} p={seaP} k={seaK} total={SEA_KM} sub="Straight line to today's mouth" size={46 * u} color={WHY.gold} cardAt={[lerp(ayu[0], mouth[0], 0.5) + (portrait ? 330 : 230) * u, lerp(ayu[1], mouth[1], 0.5)]} />
          {/* reason markers */}
          {reasonAt.map((ll, i) => {
            const p = xy(ll);
            // markers 1 and 2 stand on the island; they step aside when the camera pulls back to the Gulf
            const k = i < 2 ? 1 - ease(t, T3 - 0.8, T3 - 0.2) : 1;
            const shrink = 1 - 0.3 * ease(t, doneT[i] + 0.4, doneT[i] + 0.9);
            if (k <= 0) return null;
            return (
              <g key={i} opacity={k}>
                <ReasonMarker x={p[0]} y={p[1]} n={i + 1} p={ease(t, markT[i], markT[i] + 0.8, (x) => x)} t={t} color={REASON[i]} r={(portrait ? 36 : 32) * u * shrink} />
              </g>
            );
          })}
        </svg>
      </AbsoluteFill>
      {/* screen furniture */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <rect width={W} height={H} fill={WHY.seaDeep} opacity={mapDim} />
        <Compass x={W - 80 * u} y={portrait ? 230 * u : 90 * u} r={48 * u} t={t} />
        {/* the chapter card replaces the clip's own cards and checklist */}
        {card !== "chapter" && (
          <>
            <StatCard x={statX} y={statY} big={`BE ${RETREAT_BE}`} line="Besiegers **pulled back** as the rains neared" source="Sources: Thai–Burmese wars · en.wikipedia (war CE 1759–60)" k={win(t, T2_BACK + 0.2, T_REHOOK)} color={REASON[1]} size={56 * u} />
            <StatCard x={portrait ? W * 0.44 : statX} y={portrait ? H * 0.5 : H * 0.16} big="Trading port" line="Hub where **East met West**" source="Sources: UNESCO 576 · Baker & Phongpaichit 2017" k={win(t, 28.0, T_RECAP)} color={REASON[2]} size={(portrait ? 44 : 52) * u} />
            <StepCounter x={statX} y={portrait ? statY - 40 * u : statY - 120 * u} w={(portrait ? 640 : 600) * u} title="Flood calendar around the capital" steps={months} p={monthP} level={level} k={win(t, T2_CAL, T2_BACK + 0.1)} size={40 * u} />
            {/* checklist: empty slots, chips near their markers, then in their slots */}
            {NAMES.map((_, i) => <g key={i} opacity={slotsK}>{t < doneT[i] + 0.7 && <Chip x={slot(i)[0]} y={slot(i)[1]} n={i + 1} name="" color={REASON[i]} size={slotSize} empty w={300 * u} />}</g>)}
            {recapK > 0 && (
              <g transform={`translate(${W / 2} ${portrait ? H * 0.27 : H * 0.2}) scale(${lerp(2.4, 1, recapK).toFixed(3)})`} opacity={clamp01(recapK * 2)}>
                <text x={0} y={0} fontFamily={HEAD} fontSize={(portrait ? 104 : 96) * u} fontWeight={900} fill={WHY.paper} textAnchor="middle" stroke={WHY.black} strokeWidth={14 * u} style={{ paintOrder: "stroke" }}>
                  {"Recap: "}
                  <tspan fill={WHY.amber}>3</tspan>
                  {" reasons"}
                </text>
              </g>
            )}
            {chips.map((c) => c.appear > 0 && (
              <g key={c.i} transform={`translate(${c.pos[0]} ${c.pos[1]}) scale(${backOut(c.appear).toFixed(3)}) translate(${-c.pos[0]} ${-c.pos[1]})`}>
                <Chip x={c.pos[0]} y={c.pos[1]} n={c.i + 1} name={c.name} color={REASON[c.i]} size={c.size} done={c.tick} w={recapK > 0 ? lerp(textW(c.name, c.size) + c.size * 3.4, recapW, recapK) : textW(c.name, c.size) + c.size * 3.4} />
              </g>
            ))}
            {/* twist stamp on reason 2 */}
            {t > T_TWIST && (
              <g transform={`translate(${recapRow(1)[0] + recapW + 20 * u} ${recapRow(1)[1]}) rotate(-9) scale(${lerp(1.8, 1, ease(t, T_TWIST, T_TWIST + 0.3, backOut)).toFixed(3)})`} opacity={ease(t, T_TWIST, T_TWIST + 0.15)}>
                <rect x={-120 * u} y={-50 * u} width={240 * u} height={100 * u} rx={10 * u} fill={WHY.paper} stroke={WHY.red} strokeWidth={7 * u} />
                <text x={0} y={-6 * u} fontFamily={HEAD} fontSize={36 * u} fontWeight={900} fill={WHY.red} textAnchor="middle">{`BE ${FALL_BE}`}</text>
                <text x={0} y={34 * u} fontFamily={HEAD} fontSize={32 * u} fontWeight={700} fill={WHY.red} textAnchor="middle">Did not work</text>
              </g>
            )}
          </>
        )}
        <TitleBox x={portrait ? W / 2 : W * 0.3} y={portrait ? H * 0.2 : H * 0.36} kicker="Why-on-the-map diorama" lines={["Why Ayutthaya", "had to sit on an **island**?"]} k={titleK} out={titleOut} size={(portrait ? 104 : 96) * u} />
        <ReHookCard W={W} H={H} lines={["The last reason", "made Ayutthaya **rich**"]} next={3} k={card === "rehook" ? 1 : win(t, T_REHOOK, T3 - 0.1, 0.25)} t={t} />
        {card !== "chapter" && card !== "rehook" && <Captions t={t} beats={BEATS} x={W / 2} y={capY} maxW={portrait ? W * 0.9 : W * 0.7} size={(portrait ? 54 : 50) * u} />}
        <Credits lines={t >= T_ASK - 0.4 ? meta.credits : ["© OpenStreetMap contributors (ODbL) · Natural Earth"]} x={24 * u} y={portrait ? H - 150 * u : H - (t >= T_ASK - 0.4 ? 92 : 30) * u} size={(t >= T_ASK - 0.4 ? 17 : 16) * u} op={t >= T_ASK - 0.4 ? ease(t, T_ASK - 0.4, T_ASK) : wetK * (1 - mapDim)} />
        {card === "chapter" && <ChapterCard W={W} H={H} n={2} of={3} names={NAMES} question={QUESTION} timecode="04:12" k={1} />}
      </svg>
    </AbsoluteFill>
  );
};

/** Label position helper: centred text sits on its point. */
const lbl = (p: P2) => ({ x: p[0], y: p[1] });

/** Crenellated city wall drawn along screen points to fraction p (approximate line, see the scene comment). */
function WallRing({ pts, p, u }: { pts: P2[]; p: number; u: number }) {
  const d = lineD(partial(pts, p));
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke="#000" strokeWidth={22 * u} opacity={0.18} transform={`translate(${4 * u} ${6 * u})`} />
      <path d={d} stroke={PT.ink} strokeWidth={18 * u} />
      <path d={d} stroke={PT.stone} strokeWidth={12 * u} />
      <path d={d} stroke={PT.cream} strokeWidth={6 * u} strokeDasharray={`${7 * u} ${8 * u}`} opacity={0.85} />
    </g>
  );
}

/** The prop library on one sheet (input prop card = "props"). */
function PropSheet({ W, H, portrait }: { W: number; H: number; portrait: boolean }) {
  const kinds = Object.keys(PROP_EN) as PropKind[];
  const cols = portrait ? 2 : 5, rows = Math.ceil(kinds.length / cols);
  const u = Math.min(W, H) / 1080;
  const top = (portrait ? 260 : 190) * u, cw = W / cols, ch = (H - top - 40 * u) / rows;
  return (
    <AbsoluteFill style={{ background: WHY.sea }}>
      <svg width={W} height={H}>
        <text x={W / 2} y={top * 0.5} fontFamily={HEAD} fontSize={64 * u} fontWeight={900} fill={WHY.paper} textAnchor="middle">
          Why-on-the-map prop set
        </text>
        <text x={W / 2} y={top * 0.5 + 56 * u} fontFamily={HEAD} fontSize={30 * u} fill={WHY.amber} textAnchor="middle">
          Ink outlines, two-tone fills, ground shadow — same rig every shot
        </text>
        {kinds.map((k, i) => {
          const cx = cw * (i % cols) + cw / 2, cy = top + ch * Math.floor(i / cols) + ch * 0.62;
          return (
            <g key={k}>
              <rect x={cx - cw * 0.44} y={cy - ch * 0.56} width={cw * 0.88} height={ch * 0.9} rx={22 * u} fill={WHY.land} stroke={WHY.ink} strokeWidth={4} />
              <Prop kind={k} x={cx} y={cy + ch * 0.06} size={Math.min(cw, ch) * 0.5} k={1} team="#7A3E9D" />
              <text x={cx} y={cy + ch * 0.26} fontFamily={HEAD} fontSize={32 * u} fontWeight={700} fill={WHY.ink} textAnchor="middle">
                {PROP_EN[k]}
              </text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
}
