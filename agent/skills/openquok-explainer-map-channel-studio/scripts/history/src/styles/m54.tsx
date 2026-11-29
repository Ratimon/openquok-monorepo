// Demo on-screen copy: channel replaces with their language via a copied style file.
// m54 Cast on the Map: a recurring stick cast stands ON true geography and acts out the
// narration. Envoys walk the river, sail the half-world, plant a pennant at Brest, the camera dives through a gilt
// portal into the Hall of Mirrors (same cast, room scale), comes back out, and the French garrison plants a flag at
// Bangkok, a treaty gets stamped, the same envoy argues at the fort and the garrison is pushed back to its ship.
// Story: the Siamese embassy to France 1685-1686 and the Bangkok fort 1687-1688, told neutrally (no monarch drawn).
// Sources: src/kit/m54-research.md. Geometry: tools/bake/m54.ts. Cast rig: src/kit/m54-stick.tsx (+ m54-cast*).
import { AbsoluteFill } from "remotion";
import { useClean } from "../kit/clean";
import { backOut, camAt, clamp01, ease, lerp, lin, toScreen, useT, type CamKey, type LL, type P2 } from "../kit/core";
import {
  ActorFigure, arguePose, bowPose, Bubble, C, CAST, carryPose, cheerPose, Exclaim, Flag, FONT, plantPose, presentPose, pushedPose, span, stampPose, TreatyStamp, walkPose, type Actor,
} from "../kit/m54-actors";
import { Calendar, Caption, CurtainCall, HookTitle, Playbill, type Cap, type DateChip } from "../kit/m54-chrome";
import { at, cum, Footprints, Fort, MapPlate, MapTop, P, Place, PLACES, proj, Route, ROUTES, Ship } from "../kit/m54-map";
import { Butsabok, Chandeliers, hallFrame, HallOfMirrors, Motes, RoomPortal } from "../kit/m54-room";
import { POSES } from "../kit/m54-stick";
import { Credits } from "../kit/slice-a";
import { CREDIT } from "../kit/ui";
import type { StyleMeta } from "./types";

export const meta: StyleMeta = {
  id: "m54",
  nameEn: "Cast on the Map",
  desc: "The same cast on real geography: walk routes, sail, plant flags, get pushed back, argue in speech bubbles, stamp treaties, and dive into a room scene with the same cast before zooming back out. Calendar chips date every beat. Good for travel and negotiation stories.",
  niches: ["Thai and world history", "History through maps", "Social-studies teaching", "Serialized documentary with recurring cast"],
  palette: [C.sea, C.land, C.siam, C.france, C.gold, C.velvet, C.ink],
  story: "BE 2228: three Siamese envoys sail to France, land at Brest, enter the Hall of Mirrors at Versailles; France asks for troops in Bangkok; by BE 2231 French troops leave after talks.",
  credits: [
    "Map: Natural Earth (public domain)",
    "Approximate realm colours c. 1700 CE: historical-basemaps (GPL-3.0)",
    "Event order: Smithies (JSS 86, 1998) · Château de Versailles · Wikipedia checked 31 Oct 2025",
  ],
  poster: 387,
  seconds: 40,
  tag: "New: history map",
};

// ---------------------------------------------------------------- beats (scene seconds)
const T = {
  pop: 0.3, walkA: 3.5, walkB: 6.2, hop: 6.25, sailA: 7.0, sailB: 10.6, land: 10.85, plant: 11.5, crowd: 12.2,
  roadA: 14.0, roadB: 16.5, portalA: 16.75, portalB: 17.45, procA: 17.45, procB: 19.9, bowA: 20.0, bowB: 21.4,
  ask: 21.9, wow: 23.3, portalC: 24.75, portalD: 25.3, chapA: 25.0, chapB: 28.1,
  fortWalkA: 28.3, fortWalkB: 29.3, fortPlant: 29.35, stamp: 30.0, envoyA: 31.5, envoyB: 32.6, argue: 32.7,
  siege: 34.6, push: 35.3, sailOff: 36.3, recap: 37.4,
};

const CAPS: Cap[] = [
  { a: 0.2, b: 3.4, text: "BE 2228: three Siamese envoys were tasked to cross half the world", hl: [["three", 1.2], ["half the world", 2.5]] },
  { a: 3.5, b: 6.8, text: "They travelled the Chao Phraya, then boarded two French ships", hl: [["Chao Phraya", 4.4], ["two French", 5.9]] },
  { a: 6.9, b: 10.7, text: "The ships rounded the Cape of Good Hope — roughly six months at sea", hl: [["Cape of Good Hope", 8.3], ["six months", 9.7]] },
  { a: 10.8, b: 13.9, text: "18 June BE 2229: they landed at Brest as crowds came to watch", hl: [["Brest", 11.6], ["crowds", 12.6]] },
  { a: 14.0, b: 16.9, text: "They followed the Loire valley to Versailles", hl: [["Loire", 14.9], ["Versailles", 16.1]] },
  { a: 17.0, b: 21.4, text: "1 September: the envoys entered the Hall of Mirrors and bowed three times", hl: [["envoys", 18.0], ["Hall of Mirrors", 19.0], ["three times", 20.3]] },
  { a: 21.5, b: 24.8, text: "In talks France asked for troops in Bangkok — the lead envoy was stunned", hl: [["troops", 22.4], ["stunned", 23.5]] },
  { a: 28.2, b: 31.4, text: "BE 2230: French troops garrisoned Bangkok Fort with a trade treaty", hl: [["Bangkok Fort", 29.3], ["trade treaty", 30.3]] },
  { a: 31.5, b: 34.5, text: "BE 2231: a new Siamese reign; the same envoy negotiated at the fort", hl: [["new Siamese", 32.2], ["same envoy", 33.2]] },
  { a: 34.6, b: 37.4, text: "After a four-month siege they agreed; French troops boarded ship home", hl: [["four-month", 35.0], ["boarded ship", 36.3]] },
];

const CHIPS: DateChip[] = [
  { t: 0.5, month: "Dec", be: "2228", ce: "1685", note: "Departure" },
  { t: 10.85, day: "18", month: "Jun", be: "2229", ce: "1686" },
  { t: 17.4, day: "1", month: "Sep", be: "2229", ce: "1686" },
  { t: 28.2, month: "Oct", be: "2230", ce: "1687", note: "Troops arrive" },
  { t: 31.5, month: "Jun", be: "2231", ce: "1688", note: "Negotiations" },
  { t: 34.6, day: "13", month: "Nov", be: "2231", ce: "1688" },
];

// ---------------------------------------------------------------- routes in plane units (Mercator)
const RIVER = ROUTES.river.map(P);
const SEA = ROUTES.sea.map(P);
const ROAD = ROUTES.land.map(P);
const cRIVER = cum(RIVER), cSEA = cum(SEA), cROAD = cum(ROAD);
const FORT = P(PLACES.bangkokFort);
const iFort = RIVER.reduce((b, q, i) => (Math.hypot(q[0] - FORT[0], q[1] - FORT[1]) < Math.hypot(RIVER[b][0] - FORT[0], RIVER[b][1] - FORT[1]) ? i : b), 0);
const UP_TO_FORT = RIVER.slice(iFort).reverse(); // river mouth > fort
const DOWN_TO_FORT = RIVER.slice(0, iFort + 1); // Ayutthaya > fort
const cUP = cum(UP_TO_FORT), cDOWN = cum(DOWN_TO_FORT);
// ship 2 rides just off the river mouth (half way to the bar), then out to sea
const OUT_TO_SEA: P2[] = [[(RIVER[RIVER.length - 1][0] + SEA[0][0]) / 2, (RIVER[RIVER.length - 1][1] + SEA[0][1]) / 2], ...SEA.slice(2, 40)];
const cOUT = cum(OUT_TO_SEA);
const ENVOYS: Actor[] = [CAST.rachathut, CAST.uppathut, CAST.trithut];
/** 12 Siamese redoubts round the fort (Siege of Bangkok 1688), as a ring of small red pennants. */
const RING = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
const COURTIERS = Array.from({ length: 11 }, (_, i) => i);

export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const clean = useClean();

  // ---- ship 1 (the embassy): anchored off the river mouth, then the sea leg by plane length
  const sailK = ease(t, T.sailA, T.sailB, (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2));
  const ship = at(SEA, sailK, cSEA);
  const shipLL = proj.invert!(ship.pt) as LL;

  // ---- camera: keys, with the sail key following the ship
  const follow: LL = [shipLL[0], shipLL[1] - (portrait ? 4 : 6)]; // ship sits just above the caption band
  const KEYS: CamKey[] = [
    { t: 0, at: [100.57, 14.62], span: 1.3 },
    { t: 3.3, at: [100.6, 13.98], span: 1.3, d: 2.7 },
    { t: T.sailA, at: follow, span: portrait ? 60 : 70, d: 0.9 },
    { t: 10.0, at: [-4.25, 48.25], span: 2.4, d: 1.0 },
    { t: 13.9, at: [-1.15, 48.05], span: portrait ? 5.6 : 4.4, d: 1.0 },
    { t: 16.3, at: [2.13, 48.8], span: 1.6, d: 1.0 },
    { t: 25.7, at: portrait ? [100.56, 13.8] : [100.6, 13.73], span: portrait ? 0.75 : 0.8, d: 0.01 },
  ];
  const cam = camAt(KEYS, t, proj, W, H);
  const S = (p: P2) => toScreen(cam, p, W, H);
  const SL = (ll: LL) => S(P(ll));
  const PT = `translate(${W / 2} ${H / 2}) scale(${cam.k}) translate(${-cam.x} ${-cam.y})`;
  // degrees of latitude across the short side right now (Mercator: plane units per degree depend on latitude)
  const camLL = proj.invert!([cam.x, cam.y]) as LL;
  const upd = Math.abs(proj([camLL[0], camLL[1] - 0.25])![1] - proj([camLL[0], camLL[1] + 0.25])![1]) / 0.5;
  const spanNow = Math.min(W, H) / (cam.k * upd);
  const near = 1 - ease(spanNow, 5, 12);
  const fs = t > T.chapA ? (portrait ? 0.24 : 0.21) : portrait ? 0.19 : 0.16; // figure scale on the map (bigger in the Bangkok close-up)
  const inRoom = t > T.portalB && t < T.portalC;

  // ---- envoys on the map
  const walkP = ease(t, T.walkA, T.walkB, (x) => x);
  const roadP = ease(t, T.roadA, T.roadB, (x) => x);
  const mouth = S(RIVER[RIVER.length - 1]);
  const deckOffsets = [-62, -8, 46];
  const shipS = portrait ? 0.5 : 0.42;
  const shipDir: 1 | -1 = Math.cos(ship.ang) >= 0 ? 1 : -1;
  const shipScreen = S(ship.pt);
  const brest = SL(PLACES.brest);
  const landSpots: P2[] = [[brest[0] + 40, brest[1] + 6], [brest[0] + 95, brest[1] + 18], [brest[0] + 150, brest[1] + 4]];
  const envoyOnMap = (i: number) => {
    const a = ENVOYS[i];
    const lag = i * 0.07;
    if (t < T.walkA) {
      const p0 = S(RIVER[0]);
      return { a, x: p0[0] + (i - 1) * 46, y: p0[1] + (i === 1 ? 22 : 0), dir: 1 as const, pose: i === 0 ? cheerPose(t * 4) : POSES.stand, pop: ease(t, T.pop + i * 0.15, T.pop + i * 0.15 + 0.4, backOut), face: "joy" as const, op: 1 };
    }
    if (t < T.hop) {
      const h = at(RIVER, clamp01(walkP * (1 + 0.21) - lag), cRIVER);
      const p = S(h.pt);
      return { a, x: p[0], y: p[1], dir: (Math.cos(h.ang) >= 0 ? 1 : -1) as 1 | -1, pose: walkPose(t * 9 + i), pop: 1, face: "neutral" as const, op: 1 };
    }
    if (t < T.hop + 0.5) {
      // hop from the river mouth onto the anchored ship's deck
      const k = ease(t, T.hop + i * 0.08, T.hop + i * 0.08 + 0.35);
      const deck: P2 = [shipScreen[0] + deckOffsets[i] * shipS, shipScreen[1] - 10 * shipS];
      return { a, x: lerp(mouth[0], deck[0], k), y: lerp(mouth[1], deck[1], k) - Math.sin(k * Math.PI) * 40, dir: 1 as const, pose: cheerPose(1), pop: 1, face: "joy" as const, op: 1 - ease(k, 0.85, 1) };
    }
    if (t >= T.land && t < T.roadA) {
      const k = ease(t, T.land + i * 0.1, T.land + i * 0.1 + 0.4);
      const from: P2 = [shipScreen[0] + deckOffsets[i] * shipS, shipScreen[1] - 10 * shipS];
      const to = landSpots[i];
      const plant = i === 0 ? ease(t, T.plant, T.plant + 0.9) : 0;
      return { a, x: lerp(from[0], to[0], k), y: lerp(from[1], to[1], k) - Math.sin(k * Math.PI) * 36, dir: (i === 0 ? -1 : 1) as 1 | -1, pose: i === 0 && plant > 0 ? plantPose(plant) : i === 2 ? cheerPose(t * 5) : POSES.stand, pop: 1, face: "joy" as const, op: ease(k, 0, 0.1) };
    }
    if (t >= T.roadA && t < T.portalB) {
      const h = at(ROAD, clamp01(roadP * 1.12 - lag * 0.6), cROAD);
      const p = S(h.pt);
      return { a, x: p[0], y: p[1], dir: (Math.cos(h.ang) >= 0 ? 1 : -1) as 1 | -1, pose: roadP >= 1 ? POSES.stand : walkPose(t * 9 + i), pop: 1, face: "neutral" as const, op: 1 };
    }
    return null;
  };

  // ---- the 1687-1688 beats at Bangkok
  const ship2In = ease(t, T.chapB - 0.4, T.chapB);
  const ship2Out = ease(t, T.sailOff, T.recap, (x) => x * x);
  const ship2 = at(OUT_TO_SEA, ship2Out * 0.1, cOUT);
  const ship2Screen = S(ship2.pt);
  const fortS = S(FORT);
  const soldier = (() => {
    if (t < T.chapB - 0.2 || t > T.sailOff + 0.1) return null;
    const a = CAST.soldier;
    if (t < T.fortWalkA) return { a, x: ship2Screen[0] + 10, y: ship2Screen[1] - 10 * shipS, dir: -1 as const, pose: POSES.stand, face: "neutral" as const };
    if (t < T.fortWalkB) {
      const h = at(UP_TO_FORT, ease(t, T.fortWalkA, T.fortWalkB, (x) => x), cUP);
      const p = S(h.pt);
      return { a, x: p[0] + 26 * ease(t, T.fortWalkB - 0.3, T.fortWalkB), y: p[1], dir: (Math.cos(h.ang) >= 0 ? 1 : -1) as 1 | -1, pose: walkPose(t * 9), face: "neutral" as const };
    }
    if (t < T.push) {
      const plantK = ease(t, T.fortPlant, T.fortPlant + 0.8);
      const arguing = t > T.argue + 0.6 && t < T.siege;
      return { a, x: fortS[0] + 30, y: fortS[1], dir: -1 as const, pose: plantK < 1 ? plantPose(plantK) : arguing ? arguePose(t * 7) : POSES.stand, face: arguing ? ("angry" as const) : t > T.siege ? ("scared" as const) : ("neutral" as const) };
    }
    // pushed back down the river to the ship, then hops aboard
    const k = ease(t, T.push, T.sailOff - 0.15);
    const h = at(UP_TO_FORT, 1 - k, cUP);
    const p = S(h.pt);
    return { a, x: p[0] + 26 * (1 - k), y: p[1], dir: 1 as const, pose: pushedPose(1, t * 12), face: "scared" as const };
  })();
  const envoyBkk = (() => {
    if (t < T.envoyA || t > T.recap) return null;
    const a = CAST.rachathut;
    const h = at(DOWN_TO_FORT, ease(t, T.envoyA, T.envoyB, (x) => x), cDOWN);
    const p = S(h.pt);
    const stop = t >= T.envoyB;
    return { a, x: stop ? fortS[0] - (portrait ? 110 : 100) : p[0], y: stop ? fortS[1] + 4 : p[1], dir: 1 as const, pose: stop ? presentPose(ease(t, T.argue, T.argue + 0.4)) : walkPose(t * 9), face: "neutral" as const };
  })();

  // ---- treaty sheet (screen space, beside the fort)
  const treaty: P2 = [portrait ? W * 0.68 : W * 0.72, portrait ? H * 0.37 : H * 0.33];
  const treatyW = portrait ? 320 : 300;
  const stampK = lin(t, T.stamp, T.stamp + 1.3);

  // ---- room (Hall of Mirrors)
  const portal = Math.min(ease(t, T.portalA, T.portalB, (x) => x), 1 - ease(t, T.portalC, T.portalD, (x) => x));
  const vers = SL(PLACES.versailles);
  const room = (() => {
    if (portal <= 0) return null;
    const hf = hallFrame(W, H, portrait);
    const rs = portrait ? 0.4 : 0.42;
    const setW = hf.setW;
    const envoyStop = setW - (portrait ? 1080 : 1290);
    const bearStop = setW - (portrait ? 560 : 640);
    const procK = ease(t, T.procA - 0.1, T.procB, (x) => x);
    const bx = lerp(-260, bearStop, ease(t, T.procA - 0.1, T.procB + 0.3, (x) => x));
    const passT = (cx: number) => lerp(T.procA - 0.1, T.procB + 0.3, (cx + 260) / (bearStop + 260));
    const e1 = Math.min(envoyStop, lerp(-700, envoyStop, procK));
    const pan = clamp01((e1 - W * (portrait ? 0.3 : 0.34)) / (setW - W)) * (setW - W);
    const X = (sx: number) => sx - pan;
    const floor = hf.floor;
    const walking = procK < 1;
    const bowPh = lin(t, T.bowA, T.bowB);
    const bowK = bowPh > 0 && bowPh < 1 ? (1 - Math.cos(bowPh * Math.PI * 6)) / 2 : 0;
    const ministerK = ease(t, T.ask - 0.6, T.ask, (x) => x);
    const ministerX = lerp(envoyStop + (portrait ? 620 : 760), envoyStop + (portrait ? 290 : 330), ministerK);
    const sitBack = t > T.wow;
    return (
      <>
        <HallOfMirrors W={W} H={H} t={t} pan={pan} portrait={portrait} glare={1} />
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {/* courtiers lining the hall, turning as the letter passes */}
          {COURTIERS.map((i) => {
            const cx = 180 + i * (portrait ? 230 : 280);
            if (cx > setW - 700) return null;
            const passed = bx > cx;
            const a = i % 3 === 2 ? CAST.local : CAST.courtier;
            return (
              <g key={i}>
                <ActorFigure a={{ ...a, look: { ...a.look, seed: 30 + i } }} x={X(cx)} y={floor - 26} s={rs * 0.78} dir={passed ? 1 : -1} pose={i % 2 ? POSES.stand : POSES.think} face={passed ? "surprised" : "neutral"} t={t} op={0.92} shadow={false} />
                <Exclaim x={X(cx)} y={floor - 26 - 900 * rs * 0.78} k={i % 2 ? span(t, passT(cx), passT(cx) + 1.4, 0.2) : 0} size={44} />
              </g>
            );
          })}
          {/* bearers with the butsabok */}
          {[-1, 1].map((side) => (
            <ActorFigure key={side} a={CAST.bearer} x={X(bx + side * 135)} y={floor} s={rs} dir={1} pose={walking || t < T.procB + 0.3 ? carryPose(t * 9 + side) : carryPose(0)} t={t} face="neutral" />
          ))}
          <Butsabok x={X(bx)} y={floor - 500 * rs + (walking ? Math.abs(Math.sin(t * 9)) * 3 : 0)} s={rs * 1.5} t={t} pole={170} />
          {/* the three envoys */}
          {ENVOYS.map((a, i) => {
            const ex = e1 - i * (portrait ? 150 : 175);
            const wow = i === 0 && sitBack;
            const pose = walking ? walkPose(t * 8.5 + i) : bowK > 0 ? bowPose(bowK) : wow ? { ...POSES.stand, lean: -10, hands: [[-60, -330], [60, -380]] as [P2, P2], elbows: [1, -1] as [number, number] } : POSES.stand;
            return <ActorFigure key={a.id} a={a} x={X(ex)} y={floor} s={rs} dir={1} pose={pose} face={wow ? "surprised" : "neutral"} t={t} tag={span(t, T.procA + 0.3, T.bowA, 0.3)} tagSize={portrait ? 30 : 28} />;
          })}
          {/* the minister makes the request */}
          {ministerK > 0 && <ActorFigure a={CAST.courtier} x={X(ministerX)} y={floor} s={rs} dir={-1} pose={t > T.ask ? arguePose(t * 5, ease(t, T.ask, T.ask + 0.3)) : walkPose(t * 9)} face="sly" t={t} />}
          <Bubble x={X(ministerX) + (portrait ? 10 : 20)} y={floor - (portrait ? 1000 : 640) * rs} w={portrait ? 400 : 430} h={portrait ? 96 : 92} k={span(t, T.ask + 0.2, T.portalC, 0.25)} t={t} text="Request troops in Bangkok" kind="say" side={portrait ? -1 : 1} size={portrait ? 38 : 36} />
          <Bubble x={X(e1) - (portrait ? 40 : 10)} y={floor - 930 * rs} w={170} h={92} k={span(t, T.wow + 0.1, T.portalC, 0.2)} t={t} text="!?" kind="think" side={-1} size={54} color={C.siam} />
        </svg>
        <Chandeliers W={W} H={H} t={t} pan={pan} portrait={portrait} />
        <Motes W={W} H={H} t={t} k={1} />
        {!clean && (
          <div style={{ position: "absolute", right: portrait ? 30 : 40, top: portrait ? hf.top + 20 : 30, padding: "4px 14px 6px", background: "rgba(255,248,232,0.86)", border: `1.5px dashed ${C.inkSoft}`, fontFamily: FONT.body, fontStyle: "italic", fontSize: portrait ? 24 : 21, color: C.inkSoft }}>
            Staged scene per French records — not portraits
          </div>
        )}
      </>
    );
  })();

  // ---- labels
  const L = (ll: LL) => SL(ll);
  const ayu = L(PLACES.ayutthaya), bkk = fortS, pak = L(PLACES.paknam), cape = L(PLACES.cape);
  const nantes = L(PLACES.nantes), orl = L(PLACES.orleans), paris = L(PLACES.paris);
  const seaLabel = span(t, T.sailA + 0.6, T.sailB, 0.4);
  const sea = (t >= 0 && t < T.sailA + 0.4) || (t > T.chapA && t < T.recap);
  const fr = t > T.sailB - 0.3 && t < T.portalB;
  const capS = portrait ? 48 : 44;
  const noteText = t < T.sailA ? "Realm colours c. CE 1700 (approximate)" : t < T.sailB ? "Approximate sea route" : t < T.portalA ? "Land route per records via Nantes and the Loire" : "Approximate fort site";

  return (
    <AbsoluteFill style={{ background: C.sea, overflow: "hidden" }}>
      <MapPlate PT={PT} k={cam.k} W={W} H={H} near={near} tint={{ ayu: 1, fra: 1 }} t={t} />

      {/* map-level ink + cast */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {/* river leg (envoys) */}
        <Route pts={RIVER.map(S)} p={walkP} color={C.siam} ghost={span(t, 2.6, 7.0)} op={1 - ease(t, 7.0, 7.6)} w={5} arrow={false} />
        <Footprints pts={RIVER.map(S)} p={clamp01(walkP * 1.21 - 0.14)} op={1 - ease(t, 7.0, 7.6)} />
        {/* sea leg */}
        <Route pts={SEA.map(S)} p={sailK} color={C.siam} ghost={span(t, T.sailA - 0.4, 14.0)} op={span(t, 6.0, 14.0)} w={5} dash="16 10" />
        {/* land leg in France */}
        <Route pts={ROAD.map(S)} p={roadP} color={C.siam} ghost={span(t, T.roadA - 0.6, T.portalB)} op={span(t, T.roadA - 0.6, T.portalB)} w={5} arrow />
        <Footprints pts={ROAD.map(S)} p={clamp01(roadP * 1.12 - 0.08)} op={span(t, T.roadA, T.portalB)} />
        {/* Brest pennant (red, Siamese ships' flag of the period) */}
        <Flag x={brest[0] + 14} y={brest[1] + 10} h={portrait ? 92 : 80} k={t > T.plant && t < T.portalB ? ease(t, T.plant + 0.25, T.plant + 1.0) : 0} t={t} color={C.siam} />
        {/* Bangkok: fort, French flag, siege ring */}
        {t > T.chapA && t < T.recap + 0.5 && (
          <>
            <Fort x={fortS[0]} y={fortS[1]} r={portrait ? 66 : 58} k={ease(t, T.chapB - 0.3, T.chapB + 0.3)} />
            {RING.map((a, i) => {
              const k = ease(t, T.siege + i * 0.04, T.siege + i * 0.04 + 0.3, backOut);
              const rr = (portrait ? 200 : 190) * (1 - 0.2 * ease(t, T.push, T.push + 0.8));
              return <Flag key={i} x={fortS[0] + Math.cos(a) * rr} y={fortS[1] + Math.sin(a) * rr * 0.6} h={portrait ? 44 : 40} k={k > 0 ? clamp01(k) : 0} t={t + i} color={C.siam} size={0.7} />;
            })}
            <Flag x={fortS[0] + 4} y={fortS[1] - 8} h={portrait ? 120 : 108} k={ease(t, T.fortPlant + 0.35, T.fortPlant + 1.1)} t={t} color="#F7F4EA" edge={C.france} down={ease(t, T.push, T.push + 0.7)} />
          </>
        )}
        {/* the cast on the map */}
        {!inRoom &&
          [0, 1, 2].map((i) => {
            const e = envoyOnMap(i);
            if (!e) return null;
            return <ActorFigure key={e.a.id} a={e.a} x={e.x} y={e.y} s={fs} dir={e.dir} pose={e.pose} face={e.face} t={t} pop={e.pop} op={e.op} tag={span(t, T.pop + 0.4 + i * 0.15, T.walkA + 0.3, 0.3)} tagSize={portrait ? 26 : 22} />;
          })}
        {/* ship 1: anchored at the river mouth, sails, docks at Brest */}
        {t > 5.2 && t < T.roadA + 0.4 && (
          <g opacity={span(t, 5.2, T.roadA + 0.4, 0.4)}>
            <Ship x={shipScreen[0]} y={shipScreen[1]} s={shipS} dir={t < T.sailA ? 1 : shipDir} t={t} ensign={C.paper}>
              {t > T.hop + 0.3 &&
                t < T.land + 0.3 &&
                ENVOYS.map((a, i) => <ActorFigure key={a.id} a={a} x={deckOffsets[i]} y={-10} s={0.2} dir={1} pose={t < T.sailB ? (i === 1 ? cheerPose(t * 3) : POSES.stand) : cheerPose(t * 5)} face="joy" t={t} shadow={false} clipBelow={-120} op={1 - ease(t, T.land, T.land + 0.3)} />)}
            </Ship>
          </g>
        )}
        {/* crowd at Brest */}
        {t > T.crowd && t < T.roadA + 0.6 &&
          [
            [CAST.local, -70, 40, 1],
            [CAST.localB, 210, 34, -1],
            [CAST.local, 250, -24, -1],
            [CAST.localB, -40, -30, 1],
          ].map(([a, dx, dy, d], i) => {
            const k = ease(t, T.crowd + i * 0.12, T.crowd + i * 0.12 + 0.35, backOut);
            const x = brest[0] + (dx as number), y = brest[1] + (dy as number);
            return (
              <g key={i} opacity={1 - ease(t, T.roadA, T.roadA + 0.6)}>
                <ActorFigure a={{ ...(a as Actor), look: { ...(a as Actor).look, seed: 40 + i } }} x={x} y={y} s={fs * 0.92} dir={d as 1 | -1} pose={i % 2 ? POSES.pointUp : cheerPose(t * 4 + i)} face="surprised" t={t} pop={k} />
                <Exclaim x={x} y={y - 900 * fs * 0.92} k={ease(t, T.crowd + 0.3 + i * 0.15, T.crowd + 0.6 + i * 0.15)} text={i === 1 ? "?" : "!"} size={portrait ? 40 : 34} />
              </g>
            );
          })}
        <Bubble x={brest[0] + 210} y={brest[1] + 34 - 760 * fs} w={portrait ? 250 : 220} h={portrait ? 74 : 66} k={span(t, T.crowd + 0.5, T.roadA, 0.25)} t={t} text="From Siam!" kind="say" side={1} size={portrait ? 32 : 28} />

        {/* ship 2 (the French garrison, 1687) */}
        {t > T.chapB - 0.6 && t < T.recap + 0.2 && (
          <g opacity={ship2In * (1 - ease(t, T.recap - 0.5, T.recap))}>
            <Ship x={ship2Screen[0]} y={ship2Screen[1]} s={shipS * 0.9} dir={-1} t={t} ensign="#F7F4EA">
              {(t < T.fortWalkA || t > T.sailOff - 0.1) && <ActorFigure a={CAST.soldier} x={10} y={-10} s={0.2} dir={-1} pose={t > T.sailOff ? pushedPose(0.4, t * 6) : POSES.stand} face={t > T.sailOff ? "sad" : "neutral"} t={t} shadow={false} clipBelow={-120} />}
            </Ship>
          </g>
        )}
        {soldier && t > T.push && t < T.sailOff - 0.1 &&
          [0, 1, 2].map((i) => {
            const k = span(t, T.push, T.sailOff - 0.1, 0.15);
            const y = soldier.y - (120 + i * 70) * fs * 2.2;
            return <line key={i} x1={soldier.x - 40 - i * 8} y1={y} x2={soldier.x - 90 - i * 14 - Math.sin(t * 20 + i) * 8} y2={y - 8} stroke={C.ink} strokeWidth={4} strokeLinecap="round" opacity={0.55 * k} />;
          })}
        {soldier && t >= T.fortWalkA && t < T.sailOff - 0.1 && <ActorFigure a={soldier.a} x={soldier.x} y={soldier.y} s={fs} dir={soldier.dir} pose={soldier.pose} face={soldier.face} t={t} tag={span(t, T.fortWalkA, T.stamp + 0.6, 0.3)} tagSize={portrait ? 26 : 22} />}
        {envoyBkk && <ActorFigure a={envoyBkk.a} x={envoyBkk.x} y={envoyBkk.y} s={fs} dir={envoyBkk.dir} pose={envoyBkk.pose} face={envoyBkk.face} t={t} tag={span(t, T.envoyA, T.argue + 1.2, 0.3)} tagSize={portrait ? 26 : 22} op={1 - ease(t, T.recap - 0.3, T.recap)} />}
        {/* argument at the fort */}
        <Bubble x={fortS[0] - (portrait ? 110 : 120)} y={fortS[1] - (portrait ? 1050 : 760) * fs} w={portrait ? 330 : 300} h={portrait ? 80 : 72} k={span(t, T.argue + 0.15, T.siege, 0.25)} t={t} text="Hand over the fort as agreed" kind="say" side={portrait ? 1 : -1} size={portrait ? 32 : 29} />
        <Bubble x={fortS[0] + 50} y={fortS[1] - (portrait ? 620 : 700) * fs} w={portrait ? 210 : 190} h={portrait ? 92 : 84} k={span(t, T.argue + 0.75, T.siege, 0.2)} t={t} text="No way!" kind="argue" side={1} size={portrait ? 38 : 34} color={C.france} />
        {/* treaty stamp at Lopburi */}
        <g opacity={1 - ease(t, T.envoyA - 0.3, T.envoyA + 0.2)}>
          <TreatyStamp x={treaty[0]} y={treaty[1]} w={treatyW} k={stampK} t={t} title="Trade treaty" date="Lopburi Dec BE 2230" seals={[C.siam, C.france]} />
          {/* one official per side brings the seal down as its impression lands */}
          <ActorFigure a={CAST.khunnang} x={treaty[0] - treatyW * 0.5 - 50} y={treaty[1] + treatyW * 0.42} s={fs} dir={1} pose={stampPose(clamp01((stampK - 0.1) / 0.5))} t={t} pop={ease(t, T.stamp - 0.2, T.stamp + 0.2, backOut)} />
          <ActorFigure a={CAST.courtier} x={treaty[0] + treatyW * 0.5 + 50} y={treaty[1] + treatyW * 0.42} s={fs} dir={-1} pose={stampPose(clamp01((stampK - 0.3) / 0.5))} t={t} pop={ease(t, T.stamp, T.stamp + 0.4, backOut)} />
        </g>
      </svg>

      {/* place names */}
      {sea && t < T.sailA + 0.4 && (
        <>
          <Place x={ayu[0]} y={ayu[1]} label="Ayutthaya" k={ease(t, 0.2, 0.6)} size={portrait ? 34 : 30} color={C.siam} dy={52} />
          <Place x={pak[0]} y={pak[1]} label="River mouth" k={ease(t, 3.8, 4.2)} size={portrait ? 30 : 26} dy={-36} dot={false} />
        </>
      )}
      {seaLabel > 0 && (
        <>
          <Place x={cape[0]} y={cape[1]} label="Cape of Good Hope" k={ease(t, 8.0, 8.4) * seaLabel} size={portrait ? 32 : 28} dy={44} color={C.ink} />
          <Place x={SL([78, -12])[0]} y={SL([78, -12])[1]} label="Indian Ocean" k={seaLabel} size={portrait ? 30 : 26} dot={false} italic color={C.seaLine} dy={0} />
          <Place x={SL([-28, 8])[0]} y={SL([-28, 8])[1]} label="Atlantic Ocean" k={seaLabel} size={portrait ? 30 : 26} dot={false} italic color={C.seaLine} dy={0} />
          <Place x={ayu[0]} y={ayu[1]} label="Siam" k={seaLabel} size={portrait ? 34 : 30} color={C.siam} dot={false} dy={-40} />
          <Place x={SL([2.4, 46.6])[0]} y={SL([2.4, 46.6])[1]} label="France" k={seaLabel} size={portrait ? 34 : 30} color={C.france} dot={false} dy={0} />
          {(() => {
            const k = span(t, 9.4, T.sailB + 0.2, 0.3);
            return k > 0 ? <Place x={shipScreen[0]} y={shipScreen[1]} label="~six months at sea" k={k} size={portrait ? 30 : 26} color={C.siam} dot={false} dy={portrait ? 80 : 70} /> : null;
          })()}
        </>
      )}
      {fr && (
        <>
          <Place x={brest[0]} y={brest[1]} label="Brest" k={ease(t, T.sailB - 0.3, T.sailB + 0.1)} size={portrait ? 34 : 30} color={C.france} dy={52} />
          <Place x={nantes[0]} y={nantes[1]} label="Nantes" k={span(t, T.roadA + 0.3, T.portalB, 0.3)} size={portrait ? 28 : 24} dy={34} />
          <Place x={orl[0]} y={orl[1]} label="Orléans" k={span(t, T.roadA + 1.0, T.portalB, 0.3)} size={portrait ? 28 : 24} dy={34} />
          <Place x={paris[0]} y={paris[1]} label="Paris" k={span(t, T.roadA + 1.4, T.portalB, 0.3)} size={portrait ? 28 : 24} dy={-30} />
          <Place x={vers[0]} y={vers[1]} label="Versailles" k={span(t, T.roadA + 1.6, T.portalB, 0.3)} size={portrait ? 32 : 28} color={C.france} dy={40} />
          {(() => {
            const p = SL([0.4, 47.15]);
            return <Place x={p[0]} y={p[1]} label="Loire River" k={span(t, T.roadA + 0.6, T.portalB, 0.3)} size={portrait ? 26 : 22} dot={false} italic color={C.river} dy={0} />;
          })()}
        </>
      )}
      {sea && t > T.chapA && (
        <>
          <Place x={bkk[0] - (portrait ? 170 : 190)} y={bkk[1]} label="Bangkok Fort" k={ease(t, T.chapB, T.chapB + 0.4)} size={portrait ? 32 : 28} color={C.ink} dy={0} dot={false} />
          <Place x={pak[0] + 90} y={pak[1]} label="River mouth" k={ease(t, T.chapB, T.chapB + 0.4)} size={portrait ? 28 : 24} dot={false} dy={0} />
          {(() => {
            const k = span(t, T.siege + 0.2, T.recap, 0.3);
            return k > 0 ? <Place x={fortS[0] + (portrait ? 250 : 260)} y={fortS[1]} label="12 redoubts siege" k={k} size={portrait ? 30 : 28} color={C.siam} dot={false} dy={0} /> : null;
          })()}
        </>
      )}

      <MapTop W={W} H={H} />

      {/* zoom into the room and back out */}
      <RoomPortal x={vers[0]} y={vers[1]} k={portal} W={W} H={H}>
        {room}
      </RoomPortal>

      {!clean && (
        <>
          <HookTitle t={t} a={0.6} out={3.4} title="Siamese envoys cross the world" sub="From Ayutthaya to the Hall of Mirrors" W={W} top={portrait ? H * 0.17 : H * 0.12} size={portrait ? 104 : 96} />
          <Calendar chips={CHIPS} t={t} x={portrait ? 40 : 44} y={portrait ? 64 : 44} s={portrait ? 1.05 : 0.9} op={(1 - span(t, T.chapA, T.chapB, 0.4)) * (1 - ease(t, T.recap, T.recap + 0.4))} />
          <div style={{ position: "absolute", left: portrait ? 270 : 44, top: portrait ? 112 : 230, opacity: Math.max(span(t, 3.4, T.portalA, 0.4), span(t, T.chapB + 0.3, T.recap, 0.4)), padding: "4px 14px 6px", background: "rgba(255,248,232,0.86)", border: `1.5px dashed ${C.inkSoft}`, fontFamily: FONT.body, fontStyle: "italic", fontSize: portrait ? 24 : 21, color: C.inkSoft, whiteSpace: "nowrap" }}>
            {noteText}
          </div>
          <Caption caps={CAPS} t={t} W={W} bottom={portrait ? 230 : 76} size={capS} maxW={portrait ? 980 : 1560} />
          <Credits credits={meta.credits} portrait={portrait} color="rgba(43,33,28,0.78)" size={portrait ? 13 : 13} />
        </>
      )}

      <Playbill
        t={t} a={T.chapA} b={T.chapB} W={W} H={H} portrait={portrait}
        rehook="This demand changed everything" no="Act IV" title="Bangkok Fort" era="BE 2230–2231"
        acts={["Six months at sea", "Brest", "Hall of Mirrors", "Bangkok Fort", "Rue de Siam"]} current={3}
        cast={[CAST.rachathut, CAST.soldier]}
      />
      {!clean && (
        <CurtainCall
          t={t} a={T.recap} W={W} H={H} portrait={portrait} title="Story recap"
          rows={[
            { icon: "ship", text: "Siamese envoys sailed ~six months to France", at: T.recap + 0.4 },
            { icon: "mirror", text: "Received in the Hall of Mirrors at Versailles", at: T.recap + 0.8 },
            { icon: "fort", text: "Bangkok Fort ended in negotiation", at: T.recap + 1.2 },
          ]}
          foot="Today in Brest: Rue de Siam still bears the name"
          cast={[CAST.trithut, CAST.rachathut, CAST.soldier, CAST.uppathut]}
        />
      )}
    </AbsoluteFill>
  );
};
