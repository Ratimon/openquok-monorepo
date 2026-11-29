// m55 Then-over-Now (two-layer map): bun tools/bake/m55.ts -> public/geo/m55.json + public/geo/m55-old.jpg +
// public/sat/m55-plain.jpg. One lon/lat box over the lower Central Plain and the upper Gulf of Thailand, two layers:
//   NOW  Landsat Global WELD 2000 over Blue Marble colour (NASA/USGS, public domain) via tools/lib-sat bakeSat, with
//        today's coastline from the OSM land mask (GIBS render, © OpenStreetMap contributors, ODbL).
//   OLD  our own hand-tinted survey sheet: paper + sepia hill relief from Terrain Tiles (SRTM et al., AWS Open Data).
// Old seas (all APPROXIMATE, labelled on screen):
//   - Holocene maximum (~8,400-7,000 cal BP): the low plain connected to the Gulf below a blurred DEM level. Takaya
//     (1969) drew the "Bangkok Lowland" edge at about +4 m MSL and Somboon & Thiramongkol (1992) found the highstand
//     limit follows it; SRTM reads ~4-6 m high over fields and towns here, so the 10 m level of the 2x3-cell blurred
//     DEM is used and checked against the dated pins (Wat Khok Yai Ket inside its edge, Lopburi / U Thong outside).
//   - later shorelines: lines through the dated "shoreline pins" of Hutangkura (2557, SAC; Damrong 13.1, 2014), one
//     per stage, W->E across the box, resampled to the same point count so the scene can morph between them.
// Distances (km) are measured here so the captions use numbers the geometry actually shows.
import { contours } from "d3-contour";
import { geoDistance } from "d3-geo";
import { fbm } from "../lib-a";
import { bakeSat, landMask } from "../lib-sat";
import { CACHE, blur, demGrid, dp, dpRing, hillshade, lines, round, writeJson, writePng, type BBox, type Geom, type Pt, type Ring } from "../lib";

const BBOX: BBox = [99.0, 12.8, 101.9, 15.15];
const [W0, S0, E0, N0] = BBOX;
const kmBetween = (a: Pt, b: Pt) => geoDistance(a, b) * 6371.0088;

// ---------------------------------------------------------------- NOW: satellite (plain ~95 m/px, Bang Khun Thian ~30 m/px)
await bakeSat("m55-plain", BBOX, 3072, { layer: "weld", year: 2000 }, { zmax: 10, relief: 0.25, exag: 2 });
const BKT_BOX: BBox = [100.3, 13.4, 100.6, 13.65];
await bakeSat("m55-bkt", BKT_BOX, 1100, { layer: "weld", year: 2000 }, { zmax: 12, relief: 0.15, exag: 2 });

// ---------------------------------------------------------------- DEM + old sea at the Holocene maximum
const raw = await demGrid(BBOX, 10, 1700);
const dem = blur(blur(raw, 3), 3);
const { w, h } = dem;
const idx = ([lon, lat]: Pt) => Math.round(((N0 - lat) / (N0 - S0)) * h - 0.5) * w + Math.round(((lon - W0) / (E0 - W0)) * w - 0.5);
const LEVEL = 10;
// flood fill from the open Gulf through cells below LEVEL: pockets not joined to the sea stay land
const sea = new Uint8Array(w * h);
const stack = [idx([100.6, 13.0])];
while (stack.length) {
  const k = stack.pop()!;
  if (sea[k] || dem.e[k] >= LEVEL) continue;
  sea[k] = 1;
  const i = k % w, j = (k - i) / w;
  if (i > 0) stack.push(k - 1);
  if (i < w - 1) stack.push(k + 1);
  if (j > 0) stack.push(k - w);
  if (j < h - 1) stack.push(k + w);
}
// fill land "islands" inside the old sea smaller than ~60 km² (towns and embankments that read high in SRTM)
const seen = new Uint8Array(w * h);
const cellKm2 = ((E0 - W0) / w) * 111.32 * Math.cos((14 * Math.PI) / 180) * (((N0 - S0) / h) * 110.57);
for (let s = 0; s < w * h; s++) {
  if (sea[s] || seen[s]) continue;
  const comp: number[] = [];
  let edge = false;
  const st = [s];
  seen[s] = 1;
  while (st.length) {
    const k = st.pop()!;
    comp.push(k);
    const i = k % w, j = (k - i) / w;
    if (i === 0 || j === 0 || i === w - 1 || j === h - 1) edge = true;
    for (const n of [i > 0 ? k - 1 : -1, i < w - 1 ? k + 1 : -1, j > 0 ? k - w : -1, j < h - 1 ? k + w : -1])
      if (n >= 0 && !sea[n] && !seen[n]) { seen[n] = 1; st.push(n); }
  }
  if (!edge && comp.length * cellKm2 < 60) for (const k of comp) sea[k] = 1;
}
const toLL = (g: { w: number; h: number }, [x, y]: Pt): Pt => [W0 + (x / g.w) * (E0 - W0), N0 - (y / g.h) * (N0 - S0)];
/** Rings (lon/lat) of the 0.5 level of a 0..1 field, simplified; drops tiny rings. */
function rings01(v: Float32Array, gw: number, gh: number, tol: number, minPts: number): Ring[] {
  const mp = contours().size([gw, gh]).thresholds([0.5])(Array.from(v))[0];
  return mp.coordinates.flat().map((r) => dpRing(r.map((p) => toLL({ w: gw, h: gh }, p as Pt)), tol).map(round)).filter((r) => r.length >= minPts);
}
/** Open shorelines: the edges of water rings that are not on the box frame. */
function openCoast(rings: Ring[]): Pt[][] {
  const onFrame = (p: Pt) => p[0] <= W0 + 0.003 || p[0] >= E0 - 0.003 || p[1] <= S0 + 0.003 || p[1] >= N0 - 0.003;
  return rings.flatMap((r) => {
    const out: Pt[][] = [];
    let cur: Pt[] = [];
    for (const p of r) {
      if (onFrame(p)) {
        if (cur.length > 2) out.push(cur);
        cur = [];
      } else cur.push(p);
    }
    if (cur.length > 2) out.push(cur);
    return out;
  });
}
const seaF = blur(blur({ ...dem, e: Float32Array.from(sea) }, 4), 3).e;
const oldSea = rings01(seaF, w, h, 0.005, 10);
const oldCoast = openCoast(oldSea).filter((l) => l.length > 40);
const inOld = (p: Pt) => sea[idx(p)] === 1;

// ---------------------------------------------------------------- today's coast (OSM land mask)
const mw = 1600, mh = Math.round((mw * (N0 - S0)) / (E0 - W0));
const land = await landMask(BBOX, mw, mh);
const landS = blur({ w: mw, h: mh, bbox: BBOX, e: land }, 1).e;
const seaNow = Float32Array.from(landS, (v) => 1 - v);
// keep only the open-Gulf water body (drop inland reservoirs / fish ponds that the mask may carry)
const nowRings = rings01(seaNow, mw, mh, 0.0025, 12).filter((r) => r.length > 40);
const coast = openCoast(nowRings);
const nearest = (p: Pt, ls: Pt[][]) => {
  let best = Infinity, q: Pt = p;
  for (const l of ls) for (const c of l) { const d = kmBetween(p, c); if (d < best) { best = d; q = c; } }
  return { km: best, at: q };
};

// ---------------------------------------------------------------- later shorelines (control points W -> E)
// Stage dates and places: Hutangkura (BE 2557, Sirindhorn Anthropological Centre, palaeovegetation geography paper) pp. 15-19 and
// Damrong Journal 13.1 (2014) abstract; cross-checked with Tanabe et al. (2003, QSR 22:789) as summarised there.
const STAGES: { id: string; ago: number; pts: Pt[] }[] = [
  // 7,000-5,000 cal BP: shoreline in Pathum Thani; Wat Chedi Hoi giant oysters (tidal flat) 6,562-6,182 cal BP
  { id: "s1", ago: 6400, pts: [[99.35, 14.3], [99.8, 14.23], [100.1, 14.18], [100.39, 14.155], [100.62, 14.17], [100.85, 14.11], [101.1, 14.02], [101.35, 13.95], [101.6, 13.9]] },
  // 5,000-3,000: Nonthaburi (site 63, 5,313-4,826) and east Bangkok (site 67, 4,428-4,064)
  { id: "s2", ago: 4200, pts: [[99.35, 14.02], [99.8, 13.96], [100.1, 13.93], [100.35, 13.9], [100.5, 13.875], [100.75, 13.8], [101.0, 13.75], [101.3, 13.68], [101.6, 13.62]] },
  // 3,000-2,000: north Bangkok (Sena Nivet mangrove, site 64, 2,735-1,949)
  { id: "s3", ago: 2500, pts: [[99.35, 13.86], [99.8, 13.8], [100.1, 13.765], [100.35, 13.76], [100.6, 13.79], [100.8, 13.73], [101.0, 13.67], [101.3, 13.6], [101.6, 13.55]] },
  // 2,000-1,000 (Dvaravati): Ban Phaeo / Krathum Baen, south Bangkok, Phra Pradaeng / north Samut Prakan
  { id: "s4", ago: 1500, pts: [[99.35, 13.71], [99.8, 13.665], [100.05, 13.635], [100.2, 13.612], [100.3, 13.625], [100.45, 13.645], [100.55, 13.635], [100.7, 13.6], [100.9, 13.56], [101.1, 13.52], [101.35, 13.46], [101.6, 13.4]] },
];
/** Catmull-Rom through control points, resampled to n points evenly by length. */
function smoothN(ctrl: Pt[], n: number): Pt[] {
  const dense: Pt[] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let s = 0; s < 24; s++) {
      const t = s / 24, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)) as Pt);
    }
  }
  dense.push(ctrl[ctrl.length - 1]);
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const L = cum[cum.length - 1];
  return Array.from({ length: n }, (_, k) => {
    const d = (k / (n - 1)) * L;
    let i = cum.findIndex((c) => c >= d);
    if (i <= 0) return round(dense[Math.max(0, i)]);
    const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return round([dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f, dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f]);
  });
}
const NPTS = 96;
// control lines run frame to frame; a small seeded wobble keeps them from reading as ruled lines
const stages = STAGES.map((s, si) => {
  const pts = s.pts.map((p, i) => (i === 0 ? [W0, p[1]] : i === s.pts.length - 1 ? [E0, p[1]] : p) as Pt);
  const line = smoothN(pts, NPTS).map(([lon, lat], i) => round([lon, i === 0 || i === NPTS - 1 ? lat : lat + 0.011 * Math.sin(lon * 21 + si * 1.7) + 0.006 * Math.sin(lon * 53 + si * 4.1)]));
  return { ...s, line };
});
// the part of each stage line that lies in the old sea (drawn as red ink); land parts stay hidden
const inked = (l: Pt[]) => {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (const p of l) {
    if (inOld(p)) cur.push(p);
    else { if (cur.length > 1) out.push(cur); cur = []; }
  }
  if (cur.length > 1) out.push(cur);
  return out;
};

// ---------------------------------------------------------------- places + measured distances
const PLACES: Record<string, Pt> = {
  home: [100.5383, 13.7649], // Victory Monument, the "your home" pin
  khokyaiket: [99.9667, 14.3772], // Wat Khok Yai Ket, U Thong (core SB, ~8,400 cal BP, edge of the maximum sea) - OSM
  angthong: [100.34, 14.59], // Wiset Chai Chan district (core AT at Wat Bang Chak, mangrove 7,957-7,675 cal BP) - district seat, approx
  chedihoi: [100.385, 14.1146], // Wat Chedi Hoi, Lat Lum Kaeo (giant oyster bed, 6,562-6,182 cal BP) - OSM
  whale: [100.199, 13.613], // Khlong Am Phaeng, Ban Phaeo (Am Phaeng whale, 3,380 years) - OSM, find spot approx
  uthong: [99.888, 14.375], // U Thong ancient town
  nakhonpathom: [100.0603, 13.8197], // Phra Pathom Chedi (ancient Nakhon Pathom)
  ayutthaya: [100.567, 14.355],
  bkt: [100.445, 13.505], // Bang Khun Thian sea front
  lopburi: [100.616, 14.8],
  suphan: [100.117, 14.474],
  nakhonnayok: [101.213, 14.205],
  chachoengsao: [101.07, 13.69],
  samutsakhon: [100.274, 13.547],
  samutprakan: [100.597, 13.599],
  ratchaburi: [99.817, 13.536],
  bangkok: [100.5018, 13.7563],
};
for (const [n, p] of Object.entries(PLACES)) console.log(`${n.padEnd(13)} dem ${dem.e[idx(p)].toFixed(1).padStart(5)}  oldSea ${inOld(p) ? "yes" : "no"}`);
const ruler = (from: Pt, l: Pt[][]) => {
  const n = nearest(from, l);
  return { from, to: n.at, km: Math.round(n.km * 10) / 10 };
};
const measures = {
  // how far the sea has gone from the 8,000-year mangroves of Ang Thong, at each stage and today
  retreat: [...stages.map((s) => ruler(PLACES.angthong, inked(s.line))), ruler(PLACES.angthong, coast)],
  whaleToSea: ruler(PLACES.whale, coast),
  uthongToS4: ruler(PLACES.uthong, inked(stages[3].line)),
  nakhonpathomToS4: ruler(PLACES.nakhonpathom, inked(stages[3].line)),
  homeToSea: ruler(PLACES.home, coast),
};
console.log("retreat km", measures.retreat.map((r) => r.km).join(" / "), "| whale->sea", measures.whaleToSea.km, "| U Thong->S4", measures.uthongToS4.km, "| NPT->S4", measures.nakhonpathomToS4.km, "| home->sea", measures.homeToSea.km);

// Bang Khun Thian: today's coast between the Bangkok boundary canals (~4.7 km frontage); the eroded band (~1 km,
// BMA 2014: 800-1,000 m) is drawn in the scene seaward of this line
// the district front (~4.7 km between the Samut Sakhon and Samut Prakan boundary canals), traced from the same
// 30 m OSM land mask the close-up satellite patch was graded with, so the line sits on the visible shore
const [bw, bh] = [1100, 943];
const bMask = blur({ w: bw, h: bh, bbox: BKT_BOX, e: await landMask(BKT_BOX, bw, bh) }, 1).e;
const bRings = contours().size([bw, bh]).thresholds([0.5])(Array.from(bMask))[0].coordinates.flat();
const bktCoast = dp(
  bRings
    .flatMap((r) => r.map(([x, y]) => [BKT_BOX[0] + (x / bw) * (BKT_BOX[2] - BKT_BOX[0]), BKT_BOX[3] - (y / bh) * (BKT_BOX[3] - BKT_BOX[1])] as Pt))
    .filter((p) => p[0] >= 100.408 && p[0] <= 100.452 && p[1] < 13.54 && p[1] > 13.45)
    .sort((a, b) => a[0] - b[0]),
  0.0004,
);
console.log("bkt front", bktCoast.length, "pts,", kmBetween(bktCoast[0], bktCoast[bktCoast.length - 1]).toFixed(1), "km");

// ---------------------------------------------------------------- rivers for the old sheet (OSM, ODbL)
const DIR = CACHE + "osm/";
type OsmEl = { type: string; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[] };
async function overpass(name: string, q: string): Promise<{ elements: OsmEl[] }> {
  const f = Bun.file(DIR + name);
  if (await f.exists()) return JSON.parse(await f.text());
  for (const u of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"]) {
    const r = await fetch(u, { method: "POST", headers: { "User-Agent": "openquok-explainer-map-channel-studio/1.0" }, body: new URLSearchParams({ data: q }) }).catch(() => null);
    if (r?.ok) {
      const s = await r.text();
      await Bun.write(DIR + name, s);
      return JSON.parse(s);
    }
  }
  throw new Error(`overpass ${name}: all mirrors failed`);
}
const RIV = "เจ้าพระยา|ท่าจีน|สุพรรณบุรี|นครชัยศรี|ป่าสัก|ลพบุรี|บางปะกง|นครนายก|ปราจีนบุรี|แม่กลอง|น้อย";
const rv = (await overpass("m55-rivers.json", `[out:json][timeout:120];way["waterway"="river"]["name"~"^แม่น้ำ(${RIV})"](${S0},${W0},${N0},${E0});out geom tags;`)).elements;
const byName = new Map<string, Geom[]>();
for (const e of rv) {
  if (!e.geometry) continue;
  const n = e.tags!.name.replace(/^แม่น้ำ/, "").split(/\s/)[0];
  if (!byName.has(n)) byName.set(n, []);
  byName.get(n)!.push({ type: "LineString", coordinates: e.geometry.map((g) => [g.lon, g.lat] as Pt) });
}
const rivers = [...byName].map(([n, gs]) => ({ n, l: lines(gs, BBOX, 0.003, 0.01) })).filter((r) => r.l.length);
console.log("rivers", rivers.map((r) => `${r.n}:${r.l.length}`).join(" "));

// ---------------------------------------------------------------- OLD sheet raster: paper + sepia relief
const shade = hillshade(blur(raw, 1), 315, 40, 3);
await writePng("m55-old.jpg", w, h, (i, j) => {
  const k = j * w + i, e = raw.e[k];
  // relief only where the ground rises off the plain (flat fields stay clean paper); shadows in sepia, not grey
  const up = Math.min(1, Math.max(0, (dem.e[k] - 22) / 70));
  const dark = up * Math.max(0, 0.78 - shade[k]) * 1.25;
  const lit = up * Math.max(0, shade[k] - 0.85) * 0.6;
  const m = 0.975 + 0.05 * fbm(i / 140, j / 140, 4, 9);
  const tint = Math.min(1, Math.max(0, (e - 40) / 400)); // higher ground: a little more ochre, as on hand-coloured sheets
  const base = [246 - 8 * tint, 236 - 22 * tint, 212 - 44 * tint];
  const sepia = [0.62, 0.48, 0.32];
  return [0, 1, 2].map((c) => Math.min(255, (base[c] * (1 - dark * (1 - sepia[c])) + lit * 30) * m)).concat(255) as [number, number, number, number];
});

const lineOut = (l: Pt[]) => dp(l, 0.0015).map(round);
await writeJson("m55.json", {
  bbox: BBOX,
  level: LEVEL,
  oldSea,
  oldCoast: oldCoast.map(lineOut),
  bktBox: BKT_BOX,
  nowSea: nowRings,
  coast: coast.map(lineOut),
  stages: stages.map((s) => ({ id: s.id, ago: s.ago, line: s.line, ink: inked(s.line) })),
  rivers,
  places: PLACES,
  measures,
  bktCoast: lineOut(bktCoast),
});
