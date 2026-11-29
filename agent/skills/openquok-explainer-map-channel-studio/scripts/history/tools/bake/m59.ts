// m59 The Whole War, Day by Day (one-minute war atlas): Franco-Prussian War 1870-1871 data.
// - Day field: a 0.05° lon/lat lattice; every cell gets the days (fractional) on which it changes hands. Keyframe zones
//   (src/kit/m59-data.ts ZONES) are rasterised and morphed with signed distances: a cell gained between keyframes p
//   and q flips at p + (q - p) * a / (a + b), a = its distance to the old German line, b = to the new one (exact EDT,
//   Felzenszwalb & Huttenlocher). Sieges (SIEGES) keep their pocket French until the surrender day, then close inward.
//   Sea and neutral cells copy their nearest French / German cell, so the front never runs along a coast or border.
// - Token slots: a staggered 0.2° grid over France and the German border strip, jittered.
// - Base layers from Natural Earth 10m (public domain): land, countries, Alsace-Moselle departments, rivers, lakes.
// - public/geo/m59-relief.jpg: soft terrain from Terrain Tiles (SRTM / GMTED2010 / ETOPO1, AWS Open Data).
// Run: bun tools/bake/m59.ts
import { EVENTS, SIEGES, ZONES, dayOf, type LL } from "../../src/kit/m59-data";
import { blur, demGrid, hillshade, lines, ne, polys, ramp, writeJson, writePng, type BBox, type Geom, type Poly, type Pt } from "../lib";

const BB: BBox = [-5.6, 41.9, 10.0, 51.6]; // lattice
const RB: BBox = [-9, 38.5, 13.5, 55]; // relief + base layers (the 9:16 frame sees far above and below France)
const STEP = 0.05;
const GW = Math.round((BB[2] - BB[0]) / STEP), GH = Math.round((BB[3] - BB[1]) / STEP);
const LAT0 = 46.5;
const KX = Math.cos((LAT0 * Math.PI) / 180); // lattice cells are STEP x STEP degrees; x distances shrink by cos(lat0)
const N = GW * GH;
const cellLL = (k: number): Pt => [BB[0] + ((k % GW) + 0.5) * STEP, BB[3] - (Math.floor(k / GW) + 0.5) * STEP];

// ---------------------------------------------------------------- point in polygon (even-odd over all rings)
function inRings(p: Pt, rings: Pt[][]) {
  let inside = false;
  for (const r of rings)
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
    }
  return inside;
}
const polyRings = (ps: Poly[]) => ps.flat();

// ---------------------------------------------------------------- countries -> cell class
const adm = (await ne("ne_10m_admin_0_countries")).features;
const country = (a3: string[], bb = RB, tol = 0.006) => polys(adm.filter((f) => a3.includes(String(f.properties.ADM0_A3))).map((f) => f.geometry), bb, tol, 0.002);
const FRA = country(["FRA"]), DEU = country(["DEU"]);
const fraR = polyRings(FRA), deuR = polyRings(DEU);
const landR = polyRings(polys((await ne("ne_10m_land")).features.map((f) => f.geometry), BB, 0.01, 0.002));
/** 0 sea, 1 France, 2 Germany, 3 other land */
const cls = new Uint8Array(N);
for (let k = 0; k < N; k++) {
  const p = cellLL(k);
  cls[k] = inRings(p, fraR) ? 1 : inRings(p, deuR) ? 2 : inRings(p, landR) ? 3 : 0;
}
const count = (c: number) => cls.reduce((s, v) => s + (v === c ? 1 : 0), 0);
console.log(`lattice ${GW}x${GH}: France ${count(1)} Germany ${count(2)} other ${count(3)} sea ${count(0)}`);

// ---------------------------------------------------------------- exact Euclidean distance transform
const INF = 1e20;
function dt1(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array, w2: number) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + w2 * q * q - (f[v[k]] + w2 * v[k] * v[k])) / (2 * w2 * (q - v[k]));
    while (s <= z[k]) {
      k--;
      s = (f[q] + w2 * q * q - (f[v[k]] + w2 * v[k] * v[k])) / (2 * w2 * (q - v[k]));
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = w2 * (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}
/** Distance (in lattice rows, x scaled by cos(lat0)) from every cell to the nearest cell where `on` is true. */
function edt(on: (k: number) => boolean): Float64Array {
  const g = new Float64Array(N);
  for (let k = 0; k < N; k++) g[k] = on(k) ? 0 : INF;
  const n = Math.max(GW, GH);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < GW; x++) {
    for (let y = 0; y < GH; y++) f[y] = g[y * GW + x];
    dt1(f, GH, d, v, z, 1);
    for (let y = 0; y < GH; y++) g[y * GW + x] = d[y];
  }
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) f[x] = g[y * GW + x];
    dt1(f, GW, d, v, z, KX * KX);
    for (let x = 0; x < GW; x++) g[y * GW + x] = Math.sqrt(d[x]);
  }
  return g;
}

// ---------------------------------------------------------------- keyframes -> per-cell toggle days
const masks: { day: number; m: Uint8Array }[] = [{ day: 0, m: Uint8Array.from(cls, (c) => (c === 2 ? 1 : 0)) }];
for (const z of ZONES) {
  const m = Uint8Array.from(cls, (c) => (c === 2 ? 1 : 0));
  const rings = z.rings as Pt[][];
  if (rings.length) for (let k = 0; k < N; k++) if (cls[k] === 1 && inRings(cellLL(k), rings)) m[k] = 1;
  masks.push({ day: dayOf(z.iso), m });
}
const toggles: number[][] = Array.from({ length: N }, () => []);
for (let i = 1; i < masks.length; i++) {
  const { day: p, m: a } = masks[i - 1], { day: q, m: b } = masks[i];
  if (q <= p) throw new Error(`m59: keyframes out of order at ${ZONES[i - 1].iso}`);
  const dOldOn = edt((k) => a[k] === 1), dNewOff = edt((k) => b[k] === 0);
  const dOldOff = edt((k) => a[k] === 0), dNewOn = edt((k) => b[k] === 1);
  for (let k = 0; k < N; k++) {
    if (a[k] === b[k]) continue;
    const [u, w] = b[k] ? [dOldOn[k], dNewOff[k]] : [dOldOff[k], dNewOn[k]];
    toggles[k].push(p + ((q - p) * u) / (u + w));
  }
}
const initial = Uint8Array.from(cls, (c) => (c === 2 ? 1 : 0));
// sieges: the pocket stays French until the surrender, closing from the rim to the centre over the last ~1.5 days
const stateAt = (k: number, x: number) => toggles[k].reduce((s, t) => (t <= x ? 1 - s : s), initial[k]);
let pocketCells = 0;
for (const s of SIEGES) {
  const to = s.to ? dayOf(s.to) : Infinity;
  for (let k = 0; k < N; k++) {
    if (cls[k] !== 1) continue;
    const p = cellLL(k);
    const r = Math.hypot((p[0] - s.ll[0]) * KX, p[1] - s.ll[1]);
    if (r > s.r) continue;
    pocketCells++;
    const fall = to - 1.5 * (r / s.r);
    const times = [...toggles[k], fall].filter((t) => Number.isFinite(t)).sort((x, y) => x - y);
    const out: number[] = [];
    let prev = 0;
    for (const t of times) {
      const st = t >= fall && stateAt(k, t) ? 1 : 0;
      if (st !== prev) out.push(t);
      prev = st;
    }
    toggles[k] = out;
  }
}
// sea + neutral cells copy the nearest French / German cell (front never runs along a coast or a border)
{
  const src = new Int32Array(N).fill(-1);
  const queue: number[] = [];
  for (let k = 0; k < N; k++) if (cls[k] === 1 || cls[k] === 2) (src[k] = k), queue.push(k);
  for (let h = 0; h < queue.length; h++) {
    const k = queue[h], x = k % GW, y = Math.floor(k / GW);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx;
      if (src[n] >= 0) continue;
      src[n] = src[k];
      queue.push(n);
    }
  }
  for (let k = 0; k < N; k++) if (cls[k] === 0 || cls[k] === 3) (toggles[k] = toggles[src[k]].slice()), (initial[k] = initial[src[k]]);
}

// ---------------------------------------------------------------- encode: first toggle (uint16, day x 20) + extras
const NONE = 65535;
const first = new Uint16Array(N).fill(NONE);
const extra: number[][] = [];
for (let k = 0; k < N; k++) {
  const t = toggles[k];
  if (!t.length) continue;
  first[k] = Math.round(t[0] * 20);
  if (t.length > 1) extra.push([k, ...t.slice(1).map((x) => Math.round(x * 20))]);
}
const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64");

// QA: probe days at known places
const cellOf = (ll: LL) => (Math.floor((BB[3] - ll[1]) / STEP)) * GW + Math.floor((ll[0] - BB[0]) / STEP);
const probe: Record<string, LL> = { Wissembourg: [7.94, 49.04], Nancy: [6.18, 48.69], MetzCentre: [6.18, 49.12], Sedan: [4.94, 49.7], Reims: [4.03, 49.26], Versailles: [2.13, 48.8], ParisCentre: [2.35, 48.86], Orleans: [1.91, 47.9], Amiens: [2.3, 49.89], Rouen: [1.1, 49.44], LeMans: [0.2, 48.0], Dijon: [5.04, 47.32], Belfort: [6.86, 47.64], Lyon: [4.83, 45.76], Strasbourg: [7.75, 48.58] };
console.log("toggle days:", Object.entries(probe).map(([n, ll]) => `${n} ${toggles[cellOf(ll)].map((x) => x.toFixed(1)).join("/") || "-"}`).join(" · "));
console.log(`pocket cells ${pocketCells}, multi-toggle cells ${extra.length}`);

// ---------------------------------------------------------------- token slots (staggered 0.2° grid, jittered)
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const dFra = edt((k) => cls[k] === 1);
const slots: [number, number, number][] = [];
for (let y = 2; y < GH; y += 4)
  for (let x = (y / 4) % 2 ? 4 : 2; x < GW; x += 4) {
    const k = y * GW + x;
    if (!(cls[k] === 1 || (cls[k] === 2 && dFra[k] < 14))) continue;
    const [lon, lat] = cellLL(k);
    const jx = (hash(k) - 0.5) * 0.12, jy = (hash(k + 7) - 0.5) * 0.12;
    slots.push([Math.round((lon + jx) * 1000) / 1000, Math.round((lat + jy) * 1000) / 1000, Math.round(hash(k + 13) * 1000) / 1000]);
  }
console.log(`slots ${slots.length}`);

// ---------------------------------------------------------------- base layers
const land = polys((await ne("ne_10m_land")).features.map((f) => f.geometry), RB, 0.008, 0.004);
const NEIGH: Record<string, string> = { BEL: "Belgium", LUX: "Luxembourg", CHE: "Switzerland", ITA: "Italy", ESP: "Spain", NLD: "Netherlands", GBR: "Britain", AUT: "Austria" };
const neigh = Object.keys(NEIGH).map((a3) => ({ a3, label: NEIGH[a3], p: country([a3], RB, 0.01) }));
const a1 = (await ne("ne_10m_admin_1_states_provinces")).features.filter((f) => ["FR-57", "FR-67", "FR-68"].includes(String(f.properties.iso_3166_2)));
if (a1.length !== 3) throw new Error(`m59: Alsace-Moselle departments ${a1.map((f) => f.properties.name)}`);
const annex = polys(a1.map((f) => f.geometry), RB, 0.004, 0.0005);
const RIV = /^(Seine|Loire|Rhine|Rhin|Meuse|Moselle|Marne|Somme|Rhône|Saône|Garonne|Oise|Aisne|Yonne|Sarthe|Dordogne|Doubs|Vienne)$/;
const rivers = (await ne("ne_10m_rivers_lake_centerlines")).features
  .filter((f) => RIV.test(String(f.properties.name)) && f.properties.featurecla === "River")
  .map((f) => ({ n: String(f.properties.name), l: lines([f.geometry as Geom], RB, 0.01, 0.1) }))
  .filter((r) => r.l.length);
const lakes = polys((await ne("ne_10m_lakes")).features.filter((f) => Number(f.properties.scalerank) <= 3).map((f) => f.geometry), RB, 0.01, 0.01);
console.log(`land ${land.length}, neighbours ${neigh.map((n) => `${n.a3}:${n.p.length}`).join(" ")}, annex ${annex.length}, rivers ${[...new Set(rivers.map((r) => r.n))].join(",")}, lakes ${lakes.length}`);

// ---------------------------------------------------------------- relief: pale atlas terrain, cool sea
const dem = await demGrid(RB, 7, 2200, LAT0);
const hs = hillshade(blur(dem, 1), 315, 42, 2.6);
const tint = ramp([[0, "#E9E0C8"], [150, "#E4DABD"], [500, "#DCCBA6"], [1200, "#CDB48D"], [2500, "#B9A184"], [3600, "#E6E0D6"], [4800, "#F7F4EE"]]);
const sea = ramp([[-4000, "#7E9DA6"], [-1000, "#8FAEB5"], [-150, "#A5C1C4"], [0, "#B6CFCD"]]);
const flat = Math.cos((42 * Math.PI) / 180);
await writePng("m59-relief.jpg", dem.w, dem.h, (i, j) => {
  const k = j * dem.w + i, e = dem.e[k];
  if (e <= 0) {
    const c = sea(e);
    return [c[0], c[1], c[2], 255];
  }
  const c = tint(e);
  const s = Math.max(0.55, Math.min(1.1, 0.95 + (hs[k] - flat) * 1.05));
  return [Math.min(255, Math.round(c[0] * s)), Math.min(255, Math.round(c[1] * s)), Math.min(255, Math.round(c[2] * s)), 255];
});

await writeJson("m59.json", {
  lat0: LAT0,
  bbox: BB,
  rbox: RB,
  step: STEP,
  gw: GW,
  gh: GH,
  cls: b64(cls),
  init: b64(initial),
  first: b64(first),
  extra,
  slots,
  land,
  fra: FRA,
  deu: DEU,
  neigh,
  annex,
  rivers,
  lakes,
  events: EVENTS.length,
});
