// Demo on-screen copy: channel replaces with their language via a copied style file.
// m56 War-Board Epic: a lacquered board-game map of China in the winter of 208. Faction
// tiles flip on conquest words, banner tokens (surname glyphs, never portraits) slide along roads on march cues, an
// alliance rope ties Sun Quan and Liu Bei, the Red Cliffs battle badge counts both sides up and then ignites, a
// game-score panel counts tiles live, and after the chapter card the board fast-forwards to the Three Kingdoms of 229.
// Sources: src/kit/m56-research.md. Geometry and relief: tools/bake/m56.ts.
import type { GeoPermissibleObjects } from "d3-geo";
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m56.json";
import { useClean } from "../kit/clean";
import { along, backOut, camAt, clamp01, ease, eqc, lerp, lineD, lin, pathOf, rand, smooth, tiltPoint, toScreen, warpTime, planeTransform, useT, type CamKey, type LL, type P2 } from "../kit/core";
import {
  AllianceRope, BannerToken, BattleBadge, BOARD, BoardDefs, BoardFrame, Caption, Castle, ChapterCard, FACTION, FireBoat, Fleet, Fort, HookPlaque, MarchRoad, Note,
  PlaceTag, RealmName, RecapCard, ScorePanel, span, Table, TopGrain, YearPlaque, type Cap, type FactionId, type ScoreRow,
} from "../kit/m56-board";
import { Credits } from "../kit/slice-a";
import { CREDIT, GeoRaster, PlaneSvg, TiltPlane } from "../kit/ui";
import type { StyleMeta } from "./types";

export const meta: StyleMeta = {
  id: "m56",
  nameEn: "War-Board Epic",
  desc: "Lacquered game board on a table, real relief terrain, tiles flip on conquest cues, faction banners march on roads, battle badges count then ignite, alliance rope, live score panel.",
  niches: ["Three Kingdoms and Chinese history", "War history", "History through maps", "Daily EP series"],
  palette: [BOARD.table, BOARD.lacquer, BOARD.gold, FACTION.cao.color, FACTION.sun.color, FACTION.liu.color, BOARD.sea, BOARD.paper],
  story: "Winter 208 CE: Cao Cao marches south; Sun Quan and Liu Bei ally at Red Cliffs; fire ships burn the chained fleet; within 21 years China splits into three kingdoms.",
  credits: ["Map: Natural Earth (public domain)", "Elevation: SRTM / GMTED2010 / ETOPO1 via Terrain Tiles (AWS Open Data)", "Board tiles approximate; sources: Romance of the Three Kingdoms (Sanguozhi) and de Crespigny"],
  poster: 742,
  seconds: 40,
  tag: "New: history map",
};

// ---------------------------------------------------------------- geometry
const proj = eqc(111.5, geo.lat0);
const path = pathOf(proj);
type Poly = number[][][];
const P = (ll: LL | number[]) => proj(ll as LL) as P2;
const LAND = path({ type: "MultiPolygon", coordinates: geo.land as Poly[] } as GeoPermissibleObjects) ?? "";
const LAKES = path({ type: "MultiPolygon", coordinates: geo.lakes as Poly[] } as GeoPermissibleObjects) ?? "";
const RIVERS = geo.rivers.map((r) => ({ d: path({ type: "MultiLineString", coordinates: r.l } as GeoPermissibleObjects) ?? "", w: r.w }));
const BB = geo.bbox as [number, number, number, number];
const [bx0, by0] = P([BB[0], BB[3]]), [bx1, by1] = P([BB[2], BB[1]]);
const SEA = `M${bx0} ${by0}H${bx1}V${by1}H${bx0}Z ${LAND}`;
const UPD = P([111.5, 31])[1] - P([111.5, 30])[1]; // plane units per degree (negative: north is up)
const DEG = Math.abs(UPD);

type CellGeo = { id: string; ll: number[]; c: number[]; poly: number[][] };
const CELLS = (geo.cells as CellGeo[]).map((c) => ({ id: c.id, ll: c.ll as LL, c: P(c.c), seat: P(c.ll), d: lineD(c.poly.map(P)) + "Z" }));
const EDGES = (geo.edges as { a: string; b: string; l: number[][] }[]).map((e) => ({ a: e.a, b: e.b, d: lineD(e.l.map(P)) }));
const SEAT = Object.fromEntries(CELLS.map((c) => [c.id, c.ll])) as Record<string, LL>;
const CENTRE = P([111.5, 30.5]);
const CELL_C = Object.fromEntries(CELLS.map((c) => [c.id, c.c])) as Record<string, P2>;

// ---------------------------------------------------------------- factions over time
const OWN0: Record<FactionId, string> = {
  cao: "xu ye luo chg tai ji zs py lz xp sc rn wan cl sd hd gl xh ly hf bh lj yy",
  jing: "xy jl wl cs ll gy",
  liu: "xk",
  sun: "wu kj dy yz cha ja lh lul",
  other: "cd ba nz yx bd zk hz ts jc ad ww pyu cw jz yl hp ld",
  wild: "q1 q2 q3 n1 n2 q4 tw",
};
const FLIPS: Record<string, [number, FactionId][]> = {};
for (const [f, ids] of Object.entries(OWN0) as [FactionId, string][]) for (const id of ids.split(" ")) FLIPS[id] = [[-1, f]];
const flip = (t0: number, step: number, to: FactionId, ids: string) => ids.split(" ").forEach((id, i) => FLIPS[id].push([t0 + i * step, to]));
flip(10.8, 0.15, "cao", "xy jl wl cs ll gy"); // 208: Liu Cong surrenders Jing
flip(30.95, 0, "sun", "jl"); // 209: Zhou Yu takes Jiangling
flip(31.05, 0.07, "liu", "wl cs ll gy"); // 209: Liu Bei takes the four southern commanderies
flip(31.35, 0.06, "sun", "pyu cw yl hp jz"); // 210: Shi Xie submits to Sun Quan
flip(31.38, 0, "liu", "jl"); // 210: Sun Quan lends Nan commandery (Jiangling) to Liu Bei
flip(31.5, 0.06, "cao", "ts ad jc ww"); // 211-214: Cao Cao takes Liang
flip(31.72, 0.06, "liu", "bd ba cd zk yx nz"); // 214: Liu Bei takes Yi
flip(31.8, 0, "sun", "lj"); // 214: Sun Quan takes Wan (Lujiang)
flip(32.2, 0, "cao", "hz"); // 215: Cao Cao takes Hanzhong
flip(32.2, 0.07, "sun", "xk cs gy"); // 215: border treaty on the Xiang river
flip(32.6, 0.07, "sun", "jl wl ll"); // 219: Lü Meng takes the rest of Jing
flip(32.66, 0, "liu", "hz"); // 219: Liu Bei takes Hanzhong
const FLIP_D = 0.5;
function owner(id: string, t: number) {
  const fl = FLIPS[id];
  let i = 0;
  while (i + 1 < fl.length && t >= fl[i + 1][0]) i++;
  if (i === 0) return { show: fl[0][1], k: 1, sx: 1 };
  const k = clamp01((t - fl[i][0]) / FLIP_D);
  return { show: k < 0.5 ? fl[i - 1][1] : fl[i][1], k, sx: Math.max(0.02, Math.abs(Math.cos(Math.PI * k))) };
}
const YEARS: [number, number][] = [[30.6, 208], [30.95, 209], [31.35, 210], [31.5, 211], [31.72, 214], [32.2, 215], [32.6, 219], [33.0, 220], [33.3, 221], [33.8, 229]];

// ---------------------------------------------------------------- routes (plane)
const R = geo.routes as Record<string, number[][]>;
const off = (ll: number[], dx: number, dy: number): LL => [ll[0] + dx, ll[1] + dy];
const CAMP = off(geo.wulin, -0.12, 0.5); // Cao Cao's camp at Wulin, north bank
const SUNP = off(geo.chibi, -0.55, -0.24); // allied ships under the cliffs, south bank
const LIUP = off(geo.chibi, 0.55, -0.2);
const RIVERPT: LL = [(geo.chibi[0] + geo.wulin[0]) / 2, (geo.chibi[1] + geo.wulin[1]) / 2];
const planeRoute = (ll: (number[] | LL)[], soft = false) => {
  const p = ll.map(P);
  return soft ? smooth(p, 8) : p;
};
const ROUTE = {
  caoMarch: planeRoute(R.caoMarch, true),
  caoRiver: planeRoute([...R.caoRiver, CAMP]),
  sunRiver: planeRoute([...R.sunRiver, SUNP]),
  liuRiver: planeRoute([...R.liuRiver, LIUP]),
  retreat: planeRoute([CAMP, ...R.retreat.slice(1)], true),
  sunWest: planeRoute([SUNP, [113.1, 30.0], [112.6, 30.25], [112.19, 30.35]], true),
  liuWest: planeRoute([LIUP, [112.9, 30.0], [112.19, 30.35], [111.3, 30.75], [109.5, 31.0], [107.6, 30.2], [106.55, 29.56], [104.07, 30.67]], true),
  caoCapital: planeRoute([SEAT.xu, SEAT.luo]),
  sunCapital: planeRoute([[112.19, 30.35], [114.3, 30.55], [116.2, 29.9], [117.6, 30.9], [118.78, 32.06]], true),
};
type Leg = { a: number; b: number; r: P2[]; to?: number };
/** Token position on a schedule of legs (plane), with a hop while it moves. */
function onLegs(t: number, start: P2, legs: Leg[]): { p: P2; hop: number } {
  let p = start, hop = 0;
  for (const g of legs) {
    if (t < g.a) break;
    const u = ease(t, g.a, g.b) * (g.to ?? 1);
    p = along(g.r, u).p;
    if (t < g.b) hop = Math.sin(lin(t, g.a, g.b) * Math.PI) * 0.9 + 0.1;
  }
  return { p, hop };
}

// ---------------------------------------------------------------- realm names (plane paths)
const arc = (pts: LL[]) => smooth(pts.map(P), 12);
const REALMS: { id: string; text: string; d: P2[]; size: number; color: string; a: number; b: number }[] = [
  { id: "r-cao", text: "Cao Cao's sphere", d: arc([[106.8, 36.2], [112.2, 37.7], [117.6, 36.6]]), size: 1.75 * DEG, color: FACTION.cao.light, a: 1.8, b: 32.9 },
  { id: "r-sun", text: "Jiangdong", d: arc([[115.6, 27.1], [117.9, 28.4], [120.0, 30.2]]), size: 1.25 * DEG, color: FACTION.sun.light, a: 2.0, b: 33.7 },
  { id: "r-jing", text: "Jing Province", d: arc([[109.5, 27.3], [111.3, 27.95], [113.0, 27.4]]), size: 1.0 * DEG, color: FACTION.jing.light, a: 2.2, b: 11.4 },
  { id: "r-wei", text: "Wei", d: arc([[106.8, 36.2], [112.2, 37.7], [117.6, 36.6]]), size: 2.0 * DEG, color: FACTION.cao.light, a: 33.1, b: 99 },
  { id: "r-shu", text: "Shu", d: arc([[101.6, 28.4], [104.6, 29.9], [107.8, 28.9]]), size: 1.45 * DEG, color: FACTION.liu.light, a: 33.4, b: 99 },
  { id: "r-wu", text: "Wu", d: arc([[111.4, 25.9], [115.6, 27.9], [119.7, 27.4]]), size: 1.7 * DEG, color: FACTION.sun.light, a: 33.9, b: 99 },
];

// ---------------------------------------------------------------- places (screen tags + icons)
type Icon = { id: string; kind: "castle" | "capital" | "fort" };
const ICONS: Icon[] = [
  { id: "xu", kind: "capital" }, { id: "wu", kind: "capital" }, { id: "cd", kind: "capital" }, { id: "luo", kind: "castle" }, { id: "chg", kind: "castle" },
  { id: "xy", kind: "castle" }, { id: "jl", kind: "castle" }, { id: "xk", kind: "fort" }, { id: "hz", kind: "fort" }, { id: "hf", kind: "fort" }, { id: "cs", kind: "fort" },
];
// tag: seat id or lon/lat, display name, optional sub, shown when the camera zoom ratio is within [zMin, zMax] and t in [a, b]
type Tag = { at: string | LL; label: string; sub?: string; zMin: number; zMax: number; a: number; b: number; dy: number; dark?: boolean };
const TAGS: Tag[] = [
  { at: "xu", label: "Xuchang", sub: "Han court", zMin: 0, zMax: 9, a: 1.4, b: 32.9, dy: 30 },
  { at: "luo", label: "Luoyang", zMin: 0, zMax: 2.2, a: 1.6, b: 32.9, dy: 30 },
  { at: "chg", label: "Chang'an", zMin: 0, zMax: 2.2, a: 1.6, b: 99, dy: 30 },
  { at: "cd", label: "Sichuan", zMin: 0, zMax: 9, a: 1.6, b: 99, dy: 30 },
  { at: "hz", label: "Hanzhong", zMin: 0, zMax: 2.2, a: 1.6, b: 99, dy: 28 },
  { at: "xy", label: "Xiangyang", zMin: 1.8, zMax: 9, a: 0, b: 99, dy: 30 },
  { at: "jl", label: "Jiangling", sub: "Fleet base", zMin: 1.8, zMax: 9, a: 0, b: 99, dy: -78 },
  { at: "xk", label: "Xiakou", zMin: 1.8, zMax: 9, a: 0, b: 99, dy: 28 },
  { at: "cs", label: "Changsha", zMin: 1.8, zMax: 4.5, a: 0, b: 99, dy: 28 },
  { at: [116.0, 29.7], label: "Chaisang", sub: "Sun Quan's camp", zMin: 2.5, zMax: 4.5, a: 12.6, b: 17.4, dy: 30 },
  { at: [116.9, 30.9], label: "Yangtze River", zMin: 2.5, zMax: 5, a: 12.8, b: 17.4, dy: 0, dark: true },
  { at: [112.75, 29.62], label: "Yangtze River", zMin: 4, zMax: 12, a: 17.2, b: 25, dy: 0, dark: true },
  { at: [112.85, 30.0], label: "Huarong", sub: "Approximate site", zMin: 1.8, zMax: 9, a: 28.6, b: 30.8, dy: -34 },
];

// ---------------------------------------------------------------- captions (estimated timing)
const CAPS: Cap[] = [
  { a: 0.3, b: 3.9, text: "CE 208: China nearly united again", hl: [["united", 1.7]] },
  { a: 4.0, b: 8.1, text: "Cao Cao held the north, Sun Quan the east, Liu Bei one foothold", hl: [["Cao Cao", 4.2, "cao"], ["Sun Quan", 5.5, "sun"], ["Liu Bei", 6.7, "liu"]] },
  { a: 8.2, b: 10.6, text: "Cao Cao marched south", hl: [["marched", 8.6, "cao"]] },
  { a: 10.6, b: 12.7, text: "He took Jing Province with little fighting", hl: [["Jing", 10.8, "cao"]] },
  { a: 12.8, b: 15.0, text: "Sun Quan and Liu Bei allied", hl: [["allied", 14.0]] },
  { a: 15.0, b: 17.0, text: "Together about 50,000 troops", hl: [["50,000", 15.5]] },
  { a: 17.1, b: 19.2, text: "Cao Cao's fleet sailed down the Yangtze", hl: [["Yangtze", 17.4, "cao"]] },
  { a: 19.2, b: 21.4, text: "They clashed at Red Cliffs — ~220,000 against 50,000", hl: [["Red Cliffs", 19.5]] },
  { a: 21.5, b: 23.1, text: "Zhou Yu sent a fake surrender message", hl: [["surrender", 22.3, "sun"]] },
  { a: 23.1, b: 25.0, text: "Then fire ships rammed the chained fleet", hl: [["fire ships", 23.4]] },
  { a: 28.5, b: 30.6, text: "Cao Cao retreated north through muddy Huarong", hl: [["retreated", 28.8, "cao"]] },
  { a: 30.7, b: 33.1, text: "Within ten years Liu Bei took Sichuan; Sun Quan took Jing", hl: [["Sichuan", 31.75, "liu"], ["Jing", 32.6, "sun"]] },
  { a: 33.2, b: 35.4, text: "China split into three kingdoms: Wei, Shu, Wu", hl: [["three kingdoms", 33.4], ["Wei", 33.9, "cao"], ["Shu", 34.2, "liu"], ["Wu", 34.5, "sun"]] },
];

const FIRE = 23.4; // fire ships: boats launch
const IGNITE = 24.05; // boats hit the chained fleet
const ROPE = 14.0; // alliance
const SNAP = 32.6; // 219: the alliance breaks over Jing
const BATTLE = 19.5; // Red Cliffs

export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const clean = useClean();
  const KEYS: CamKey[] = [
    { t: 0, at: [111.6, 30.7], span: 25.5 },
    { t: 0.1, at: [111.5, 30.5], span: 23.4, d: 3.4 },
    { t: 8.2, at: [112.9, 31.5], span: 9.4, d: 1.4, tilt: 14 },
    { t: 12.6, at: portrait ? [114.3, 30.0] : [114.2, 30.1], span: portrait ? 7.0 : 6.2, d: 1.5, tilt: 18 },
    { t: 17.0, at: [113.72, 30.0], span: 3.9, d: 1.6, tilt: 24 },
    { t: 21.4, at: [113.62, 29.95], span: 3.0, d: 1.4, tilt: 28 },
    { t: 27.7, at: [112.9, 31.6], span: 8.8, d: 0.6, tilt: 12 },
    { t: 30.6, at: [111.5, 30.5], span: 23.4, d: 1.6, tilt: 0 },
  ];
  const cam0 = camAt(KEYS, t, proj, W, H);
  // fire jolt
  const sk = t > IGNITE && t < IGNITE + 0.6 ? Math.exp(-(t - IGNITE) * 7) : 0;
  const cam = { ...cam0, x: cam0.x + (Math.sin(t * 83) * sk * 8) / cam0.k, y: cam0.y + (Math.cos(t * 71) * sk * 8) / cam0.k };
  const k0 = Math.min(W, H) / (23.4 * DEG);
  const zoom = cam.k / k0; // 1 = whole board
  const SP = (p: P2): P2 => (cam.tilt ? tiltPoint(toScreen(cam, p, W, H), cam.tilt, W, H) : toScreen(cam, p, W, H));
  const S = (ll: LL) => SP(P(ll));
  const PT = planeTransform(cam, W, H);
  const tokS = (portrait ? 1 : 0.92) * Math.min(1.25, Math.max(0.78, 0.82 + 0.2 * Math.log2(zoom)));

  // ---- board setup: tiles fade in from the centre, icons pop, tokens drop
  const setup = (c: P2) => {
    const d = Math.hypot(c[0] - CENTRE[0], c[1] - CENTRE[1]) / (14 * DEG);
    return ease(t, 0.25 + d, 1.0 + d);
  };

  // ---- tiles + scores
  const own = Object.fromEntries(CELLS.map((c) => [c.id, owner(c.id, t)]));
  const count = (f: FactionId) => CELLS.filter((c) => own[c.id].show === f).length;
  const total = CELLS.filter((c) => own[c.id].show !== "wild").length;

  // ---- tokens
  const cao = onLegs(t, P(SEAT.xu), [
    { a: 8.6, b: 11.0, r: ROUTE.caoMarch },
    { a: 17.3, b: 19.2, r: ROUTE.caoRiver },
    { a: 28.7, b: 30.5, r: ROUTE.retreat },
    { a: 33.0, b: 33.6, r: ROUTE.caoCapital },
  ]);
  const sun = onLegs(t, P([116.0, 29.7]), [
    { a: 17.5, b: 19.4, r: ROUTE.sunRiver },
    { a: 30.6, b: 31.1, r: ROUTE.sunWest },
    { a: 33.8, b: 34.5, r: ROUTE.sunCapital },
  ]);
  const liu = onLegs(t, P(SEAT.xk), [
    { a: 17.6, b: 19.1, r: ROUTE.liuRiver },
    { a: 31.0, b: 31.95, r: ROUTE.liuWest },
  ]);
  const caoS = SP(cao.p), sunS = SP(sun.p), liuS = SP(liu.p);
  const dropK = (d: number) => ease(t, 1.6 + d, 2.3 + d);
  const caoDim = ease(t, IGNITE + 0.3, IGNITE + 1.0) * (1 - ease(t, 30.5, 31.0)) * 0.7;

  // ---- year
  const year = Math.floor(warpTime(YEARS, t) + 1e-6);
  const yearBump = Math.max(0, ...YEARS.map(([x]) => (t >= x && t < x + 0.35 ? 1 - (t - x) / 0.35 : 0)));
  const era = t < 17 ? "Late Han dynasty" : t < 28.4 ? "Winter, Battle of Red Cliffs" : t < 33.0 ? "Scramble for territory" : "Three Kingdoms era";

  // ---- names + glyphs (surname banners until each realm is proclaimed)
  const swapC = ease(t, 33.0, 33.4), swapL = ease(t, 33.3, 33.7), swapS = ease(t, 33.8, 34.2);
  const hot = (cues: number[]) => Math.max(0, ...cues.map((c) => (t >= c && t < c + 1.2 ? Math.sin(lin(t, c, c + 1.2) * Math.PI) : 0)));
  const troopsOn = t > 15.0 && t < 28.4;
  const rows: ScoreRow[] = [
    { faction: "cao", glyph: swapC < 0.5 ? "曹" : "魏", name: swapC < 0.5 ? "Cao Cao" : "Wei", tiles: count("cao"), troops: troopsOn ? (t < IGNITE + 0.4 ? "~220,000 troops" : "Heavy losses, retreat") : undefined, troopsLost: t < IGNITE + 0.4 ? 0 : 1, hot: hot([4.2, 8.6, 10.8, 33.0]) },
    { faction: "sun", glyph: swapS < 0.5 ? "孫" : "吳", name: swapS < 0.5 ? "Sun Quan" : "Wu", tiles: count("sun"), troops: troopsOn ? "~30,000 troops" : undefined, hot: hot([5.5, 14.0, 32.6, 33.8]) },
    { faction: "liu", glyph: swapL < 0.5 ? "劉" : "蜀", name: swapL < 0.5 ? "Liu Bei" : "Shu", tiles: count("liu"), troops: troopsOn ? "~20,000 troops" : undefined, hot: hot([6.7, 14.0, 31.75, 33.3]) },
    { faction: "other", glyph: "群", name: "Other warlords", tiles: count("other") + count("jing"), hot: 0 },
  ];

  // ---- battle + fire
  const battleK = span(t, BATTLE, 25.1, 0.35);
  const countK = lin(t, BATTLE + 0.2, BATTLE + 1.2);
  const ratioK = ease(t, 20.7, 21.0);
  const fireK = ease(t, IGNITE, IGNITE + 0.5);
  const R0 = S(RIVERPT);
  const badgeAt: P2 = portrait ? [W / 2, Math.max(500, R0[1] - 520)] : [Math.min(W - 330, R0[0] + 330), R0[1] - 190];
  const boats = [-0.06, -0.02, 0.02, 0.06, 0.1].map((d, i) => {
    const a = P(off(geo.chibi, d * 2.5 - 0.05, -0.16)), b = P(off(geo.wulin, d * 0.8 - 0.02, 0.01));
    const u = ease(t, FIRE + i * 0.06, IGNITE + i * 0.04, (x) => x);
    const p: P2 = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const sa = SP(a), sb = SP(b);
    return { s: SP(p), ang: Math.atan2(sb[1] - sa[1], sb[0] - sa[0]), lit: ease(t, FIRE + 0.25, FIRE + 0.6), on: span(t, FIRE, IGNITE + 0.5, 0.2) };
  });

  // ---- layout
  const capSize = portrait ? 48 : 44;
  const hud = !clean && t < 35.5;
  const setupDone = ease(t, 3.6, 4.2);

  return (
    <AbsoluteFill style={{ background: BOARD.table, overflow: "hidden" }}>
      <Table W={W} H={H} />
      <TiltPlane tilt={cam.tilt} W={W} H={H}>
        <PlaneSvg W={W} H={H} tilt={cam.tilt}>
          <BoardDefs wave={0.32 * DEG} />
          <defs>
            <clipPath id="m56-land">
              <path d={LAND} />
            </clipPath>
            <clipPath id="m56-board">
              <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} />
            </clipPath>
          </defs>
          <g transform={PT}>
            <BoardFrame x0={bx0} y0={by0} x1={bx1} y1={by1} f={0.75 * DEG} />
            <g clipPath="url(#m56-board)">
              <GeoRaster proj={proj} bbox={BB} file="m56-relief.jpg" />
              <path d={SEA} fill="url(#m56-waves)" fillRule="evenodd" opacity={0.8} />
              {/* tiles */}
              <g clipPath="url(#m56-land)">
                {CELLS.map((c) => {
                  const o = own[c.id];
                  const tr = o.sx < 1 ? `translate(${c.c[0]} ${c.c[1]}) scale(${o.sx} 1) translate(${-c.c[0]} ${-c.c[1]})` : undefined;
                  const k = setup(c.c);
                  if (o.show === "wild") return <path key={c.id} d={c.d} fill="#F4EEDD" fillOpacity={0.22 * k} />;
                  const fill = o.show === "other" ? "url(#m56-hatch)" : FACTION[o.show].color;
                  return (
                    <g key={c.id} transform={tr}>
                      <path d={c.d} fill={fill} fillOpacity={(o.show === "other" ? 0.42 : 0.56) * k} />
                      {o.k < 1 && <path d={c.d} fill="none" stroke={BOARD.gold} strokeWidth={6} strokeOpacity={Math.sin(o.k * Math.PI)} vectorEffect="non-scaling-stroke" />}
                    </g>
                  );
                })}
                {/* inner + faction borders */}
                {EDGES.map((e, i) => {
                  const a = own[e.a].show, b = own[e.b].show;
                  if (a === "wild" && b === "wild") return null;
                  const k = setup(CELL_C[e.a]);
                  if (a === b)
                    return <path key={i} d={e.d} fill="none" stroke={FACTION[a].dark} strokeWidth={1.3} strokeOpacity={0.55 * k} strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />;
                  return (
                    <g key={i} opacity={k}>
                      <path d={e.d} fill="none" stroke={BOARD.ink} strokeWidth={4.2} strokeOpacity={0.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                      <path d={e.d} fill="none" stroke="#FFF6DA" strokeWidth={1.2} strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />
                    </g>
                  );
                })}
              </g>
              {/* water on top of the tiles */}
              {RIVERS.map((r, i) => (
                <path key={i} d={r.d} fill="none" stroke={BOARD.river} strokeWidth={(r.w === 1 ? 3.6 : r.w === 2 ? 2.2 : 1.5) * Math.min(3, Math.sqrt(zoom))} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              ))}
              <path d={LAKES} fill={BOARD.river} stroke="#1E4E63" strokeWidth={1} vectorEffect="non-scaling-stroke" />
              <path d={LAND} fill="none" stroke={BOARD.ink} strokeWidth={1.8} strokeOpacity={0.8} vectorEffect="non-scaling-stroke" />
              {/* realm names fade when the camera is close */}
              {REALMS.map((r) => (
                <RealmName key={r.id} pts={r.d} text={r.text} size={r.size} color={r.color} op={span(t, r.a, r.b, 0.5) * (1 - ease(zoom, 1.5, 2.2, (x) => x)) * 0.92} />
              ))}
            </g>
          </g>
        </PlaneSvg>
      </TiltPlane>

      {/* roads */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <MarchRoad pts={ROUTE.caoMarch.map(SP)} p={ease(t, 8.6, 11.0)} faction="cao" op={1 - ease(t, 16.6, 17.2)} />
        <MarchRoad pts={ROUTE.caoRiver.map(SP)} p={ease(t, 17.3, 19.2)} faction="cao" op={1 - ease(t, 24.6, 25.0)} />
        <MarchRoad pts={ROUTE.sunRiver.map(SP)} p={ease(t, 17.5, 19.4)} faction="sun" op={1 - ease(t, 24.6, 25.0)} />
        <MarchRoad pts={ROUTE.liuRiver.map(SP)} p={ease(t, 17.6, 19.1)} faction="liu" op={1 - ease(t, 24.6, 25.0)} />
        <MarchRoad pts={ROUTE.retreat.map(SP)} p={ease(t, 28.7, 30.5)} faction="cao" op={1 - ease(t, 31.6, 32.2)} dashed />
        <MarchRoad pts={ROUTE.liuWest.map(SP)} p={ease(t, 31.0, 31.95)} faction="liu" op={1 - ease(t, 33.0, 33.5)} />
        {/* icons */}
        {ICONS.map((ic, i) => {
          const [x, y] = S(SEAT[ic.id]);
          const f = own[ic.id].show;
          const color = f === "other" || f === "wild" ? FACTION.other.color : FACTION[f].color;
          const k = ease(t, 1.0 + rand(i) * 0.8, 1.5 + rand(i) * 0.8, backOut);
          const s = (portrait ? 0.9 : 0.8) * Math.min(1.5, Math.max(0.8, 0.85 + 0.25 * Math.log2(zoom)));
          return ic.kind === "fort" ? <Fort key={ic.id} x={x} y={y} s={s} color={color} k={k} /> : <Castle key={ic.id} x={x} y={y} s={s} color={color} k={k} big={ic.kind === "capital"} />;
        })}
        {/* Cao Cao's chained fleet at Wulin, then the fire boats */}
        {(() => {
          const [x, y] = S(geo.wulin as LL);
          return <Fleet x={x} y={y} s={Math.min(1.3, 0.55 * Math.sqrt(zoom))} burn={fireK} t={t} k={span(t, 18.9, 28.4, 0.4)} />;
        })()}
        {boats.map((b, i) => b.on > 0 && <g key={i} opacity={b.on}><FireBoat x={b.s[0]} y={b.s[1]} a={b.ang} lit={b.lit} t={t + i} s={Math.min(1.4, 0.5 * Math.sqrt(zoom))} /></g>)}
        {/* alliance rope between the two allied tokens */}
        <AllianceRope a={[sunS[0], sunS[1] - 8]} b={[liuS[0], liuS[1] - 8]} p={ease(t, ROPE, ROPE + 0.8) * (1 - ease(t, 34.4, 34.9))} t={t} seal={lin(t, ROPE + 0.6, ROPE + 0.95) * (1 - ease(t, 18.0, 18.4))} snap={ease(t, SNAP, SNAP + 0.6)} colors={[BOARD.gold, FACTION.liu.color]} />
        {battleK > 0 && <line x1={R0[0]} y1={R0[1]} x2={badgeAt[0]} y2={badgeAt[1]} stroke={BOARD.paper} strokeWidth={3} strokeDasharray="6 6" opacity={battleK * 0.9} />}
        {battleK > 0 && <circle cx={R0[0]} cy={R0[1]} r={9} fill={BOARD.lacquer} stroke={BOARD.paper} strokeWidth={3} opacity={battleK} />}
      </svg>

      {/* place tags */}
      {TAGS.map((g, i) => {
        const k = span(t, g.a, g.b, 0.35) * Math.min(ease(zoom, g.zMin * 0.92, g.zMin * 1.08 + 0.01, (x) => x), 1 - ease(zoom, g.zMax * 0.92, g.zMax * 1.08, (x) => x));
        if (k <= 0) return null;
        const [x, y] = S(typeof g.at === "string" ? SEAT[g.at] : g.at);
        return <PlaceTag key={i} x={x} y={y} dy={g.dy} label={g.label} sub={g.sub} k={k} size={portrait ? 26 : 23} tone={g.dark ? "dark" : "paper"} />;
      })}
      {(() => {
        const k = span(t, BATTLE, 28.4, 0.35);
        if (k <= 0) return null;
        const [x, y] = S(off(geo.chibi, 0.0, -0.3));
        return <PlaceTag x={x} y={y} label="Red Cliffs (Chibi)" sub="Popular site, still debated" k={k} size={portrait ? 30 : 27} tone="dark" />;
      })()}

      {/* tokens */}
      <BannerToken x={caoS[0]} y={caoS[1]} s={tokS} faction="cao" glyph="曹" glyph2="魏" swap={swapC} label={swapC < 0.5 ? "Cao Cao" : "Wei"} k={dropK(0)} hop={cao.hop} dim={caoDim} pulse={hot([8.6, 28.8]) > 0 ? lin(t, t < 20 ? 8.6 : 28.8, (t < 20 ? 8.6 : 28.8) + 0.8) : 0} t={t} />
      <BannerToken x={liuS[0]} y={liuS[1]} s={tokS} faction="liu" glyph="劉" glyph2="蜀" swap={swapL} label={swapL < 0.5 ? "Liu Bei" : "Shu"} k={dropK(0.3)} hop={liu.hop} pulse={t > 6.7 && t < 7.5 ? lin(t, 6.7, 7.5) : 0} t={t + 1.3} />
      <BannerToken x={sunS[0]} y={sunS[1]} s={tokS} faction="sun" glyph="孫" glyph2="吳" swap={swapS} label={swapS < 0.5 ? "Sun Quan" : "Wu"} k={dropK(0.15)} hop={sun.hop} pulse={t > 5.5 && t < 6.3 ? lin(t, 5.5, 6.3) : 0} t={t + 2.1} />

      {/* rope seal caption + snap tag */}
      {(() => {
        const k = span(t, SNAP + 0.1, 34.2, 0.3);
        if (k <= 0) return null;
        const m: P2 = [(sunS[0] + liuS[0]) / 2, (sunS[1] + liuS[1]) / 2];
        return <PlaceTag x={m[0]} y={m[1]} dy={-60} label="CE 219: Alliance breaks" sub="Fight for Jing" k={k} size={portrait ? 26 : 23} tone="dark" />;
      })()}

      {/* battle badge */}
      <BattleBadge
        x={badgeAt[0]} y={badgeAt[1]} k={battleK} fire={fireK} t={t} count={countK} s={portrait ? 1 : 0.95}
        left={{ n: 220000, label: "Cao Cao's army", faction: "cao" }}
        right={{ n: 50000, label: "Allies", faction: "sun" }}
        ratio={{ text: t < IGNITE ? "~4 to 1" : "Fire ships sweep the fleet", k: ratioK }}
      />

      <TopGrain W={W} H={H} />

      {hud && (
        <>
          <HookPlaque t={t} a={0.15} answerAt={2.2} out={3.9} q="Why did China split into three kingdoms?" answer="One night on the Yangtze holds the answer" W={W} top={portrait ? H * 0.3 : H * 0.26} size={portrait ? 60 : 80} />
          <YearPlaque x={portrait ? 36 : 36} y={portrait ? 56 : 34} w={portrait ? 330 : 380} ce={`CE ${year}`} be={`BE ${year + 543}`} era={era} k={ease(t, 3.6, 4.1)} bump={yearBump} size={portrait ? 0.92 : 1} />
          <ScorePanel x={portrait ? 392 : 36} y={portrait ? 56 : 222} w={portrait ? 652 : 400} rows={rows} total={total} k={ease(t, 3.9, 4.5) * setupDone} title="Power board" size={portrait ? 0.84 : 1} />
          <Note x={portrait ? W / 2 : 36} y={portrait ? H - 470 : H - 240} anchor={portrait ? "center" : "left"} text="Board regions are approximate, based on available evidence" op={Math.max(span(t, 4.4, 12.6), span(t, 30.8, 35.4))} size={portrait ? 22 : 20} />
          <Note x={portrait ? W / 2 : 36} y={portrait ? H - 470 : H - 240} anchor={portrait ? "center" : "left"} text="Troop figures per Records of the Three Kingdoms (estimates)" op={span(t, 15.2, 25.0)} size={portrait ? 22 : 20} />
          <Note x={portrait ? W / 2 : 36} y={portrait ? H - 470 : H - 240} anchor={portrait ? "center" : "left"} text="Retreat route approximate" op={span(t, 28.6, 30.7)} size={portrait ? 22 : 20} />
          <Caption caps={CAPS} t={t} W={W} bottom={portrait ? 200 : 56} size={capSize} maxW={portrait ? 990 : 1500} />
        </>
      )}

      {!clean && <Credits credits={meta.credits} portrait={portrait} color="rgba(245,234,208,0.7)" />}
      <ChapterCard
        t={t} a={25.0} b={28.4} W={W} H={H} portrait={portrait}
        rehook="The fire is out — the land grab has just begun" no="Ch. 5" title="Carving up the land" era="CE 209–229"
        chapters={["Unite the north", "March south", "Alliance", "Red Cliffs", "Carve the land", "Three Kingdoms"]} current={4}
      />
      {!clean && (
        <RecapCard
          t={t} a={35.5} W={W} H={H} portrait={portrait} title="Recap"
          rows={[
            { kind: "army", text: "A huge northern army was weak on the water", at: 35.9 },
            { kind: "rope", text: "The smaller sides allied — and could fight", at: 36.4 },
            { kind: "three", text: "After Red Cliffs, China split into three kingdoms", at: 36.9 },
          ]}
          foot="Based on Records of the Three Kingdoms — not the novel"
        />
      )}
    </AbsoluteFill>
  );
};
