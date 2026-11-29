// m52 "map shifts by year": Lan Na border timelapse data. Reads the polity dataset (assets/_archived/m52/m52-dataset.ts: zones of
// HydroBASINS level-7 sub-basins, epochs that assign zones to polities), rasterises the zones on a 0.05° lon/lat lattice
// and writes public/geo/m52.json (zone raster as runs, resolved epochs, seats, km² stats, Natural Earth land / lakes /
// rivers / modern borders / today's eight upper-northern Thai provinces) plus public/geo/m52-relief.jpg (shaded
// relief for the parchment land). Also exports the dataset as GeoJSON for reuse: assets/_archived/m52/m52-polities.geojson
// (one feature per epoch x polity x status, contoured from the lattice, so edges are good to ~5 km and APPROXIMATE).
// Sources: HydroBASINS (WWF HydroSHEDS v1, licence statement in tools/manifest.ts), Natural Earth (public domain),
// Terrain Tiles (AWS Open Data). Run: bun tools/bake/m52.ts
import { contours } from "d3-contour";
import { geoArea } from "d3-geo";
import { blur, demGrid, dp, hillshade, lines, ne, polys, round, writeJson, writePng, type BBox, type Feature, type Pt } from "../lib";
import { CACHE_B, inPolys, inRing, readDbf, readShp } from "../lib-b";
import { EPOCHS, POLITIES, SOURCES, ZONES, type PolityId } from "../../assets/_archived/m52/m52-dataset";

const ROOT = new URL("../..", import.meta.url).pathname;
const BB: BBox = [91.5, 11.5, 109, 27];
const STEP = 0.05;
const GW = Math.round((BB[2] - BB[0]) / STEP), GH = Math.round((BB[3] - BB[1]) / STEP);
const LAT0 = 19.5; // eqc standard parallel used by the style
const R_KM = 6371.0088;

// ---------------------------------------------------------------- admin-1 lookup (Natural Earth 10m)
type A1 = { name: string; a3: string; polys: Pt[][][]; box: BBox };
const a1: A1[] = [];
for (const f of (await ne("ne_10m_admin_1_states_provinces")).features) {
  const g = f.geometry;
  const ps = (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []) as Pt[][][];
  const xs = ps.flatMap((p) => p[0].map((q) => q[0])), ys = ps.flatMap((p) => p[0].map((q) => q[1]));
  const box: BBox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  if (box[2] < BB[0] - 1 || box[0] > BB[2] + 1 || box[3] < BB[1] - 1 || box[1] > BB[3] + 1) continue;
  a1.push({ name: String(f.properties.name), a3: String(f.properties.adm0_a3), polys: ps, box });
}
for (const z of ZONES) for (const n of z.admin1 ?? []) if (!a1.some((u) => u.name === n)) throw new Error(`m52: zone ${z.id} admin-1 "${n}" not in Natural Earth`);
const adminAt = (p: Pt) => a1.find((u) => p[0] >= u.box[0] && p[0] <= u.box[2] && p[1] >= u.box[1] && p[1] <= u.box[3] && inPolys(p, u.polys));

// ---------------------------------------------------------------- basins -> zones
const dbf = await readDbf(CACHE_B + "hybas_as_lev07_v1c.dbf");
const shp = await readShp(CACHE_B + "hybas_as_lev07_v1c.shp");
const ringArea = (r: Pt[]) => {
  let a = 0;
  for (let i = 0; i < r.length; i++) a += r[i][0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * r[i][1];
  return a / 2;
};
type Basin = { id: number; rings: Pt[][]; box: BBox; zone: number; km2: number; a3: string };
const basins: Basin[] = [];
const missed: number[] = [];
for (let i = 0; i < shp.length; i++) {
  const rings = shp[i];
  const xs = rings.flatMap((r) => r.map((q) => q[0])), ys = rings.flatMap((r) => r.map((q) => q[1]));
  const box: BBox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  if (box[2] < BB[0] || box[0] > BB[2] || box[3] < BB[1] || box[1] > BB[3]) continue;
  // area-weighted centroid of the largest ring; fall back to its vertex mean when that lands outside every admin unit
  const big = rings.reduce((a, b) => (Math.abs(ringArea(b)) > Math.abs(ringArea(a)) ? b : a));
  let cx = 0, cy = 0, A = 0;
  for (let k = 0; k < big.length; k++) {
    const [x0, y0] = big[k], [x1, y1] = big[(k + 1) % big.length], c = x0 * y1 - x1 * y0;
    cx += (x0 + x1) * c; cy += (y0 + y1) * c; A += c;
  }
  const cand: Pt[] = [[cx / (3 * A), cy / (3 * A)], [big.reduce((s, q) => s + q[0], 0) / big.length, big.reduce((s, q) => s + q[1], 0) / big.length]];
  let unit: A1 | undefined, at: Pt = cand[0];
  for (const c of cand) if ((unit = adminAt(c))) { at = c; break; }
  let zone = -1;
  if (unit) {
    zone = ZONES.findIndex((z) => (z.admin1 ? z.admin1.includes(unit!.name) : z.country === unit!.a3) && (!z.box || (at[0] >= z.box[0] && at[0] <= z.box[2] && at[1] >= z.box[1] && at[1] <= z.box[3])));
  } else missed.push(Number(dbf.get(i, "HYBAS_ID")));
  basins.push({ id: Number(dbf.get(i, "HYBAS_ID")), rings, box, zone, km2: Number(dbf.get(i, "SUB_AREA")), a3: unit?.a3 ?? "" });
}
console.log(`basins ${basins.length}, unzoned ${basins.filter((b) => b.zone < 0).length} (no admin unit: ${missed.length})`);

// ---------------------------------------------------------------- lattice: cell -> zone (0 = sea / outside every zone)
const cell = new Uint8Array(GW * GH);
for (const b of basins) {
  if (b.zone < 0) continue;
  const i0 = Math.max(0, Math.floor((b.box[0] - BB[0]) / STEP)), i1 = Math.min(GW - 1, Math.ceil((b.box[2] - BB[0]) / STEP));
  const j0 = Math.max(0, Math.floor((BB[3] - b.box[3]) / STEP)), j1 = Math.min(GH - 1, Math.ceil((BB[3] - b.box[1]) / STEP));
  for (let j = j0; j <= j1; j++) {
    const lat = BB[3] - (j + 0.5) * STEP;
    for (let i = i0; i <= i1; i++) {
      const p: Pt = [BB[0] + (i + 0.5) * STEP, lat];
      let inside = false;
      for (const r of b.rings) if (inRing(p, r)) inside = !inside;
      if (inside) cell[j * GW + i] = b.zone + 1;
    }
  }
}
const runs: number[] = [];
for (let k = 0; k < cell.length; ) {
  let n = 1;
  while (k + n < cell.length && cell[k + n] === cell[k]) n++;
  runs.push(cell[k], n);
  k += n;
}

// ---------------------------------------------------------------- epochs (resolve the diffs in order)
const PIDS = Object.keys(POLITIES) as PolityId[];
const zoneKm2 = ZONES.map((_, z) => basins.filter((b) => b.zone === z).reduce((s, b) => s + b.km2, 0));
type Resolved = { ce: number; be: number; approx: boolean; event: string; own: number[]; over: number[]; seats: Record<string, [number, number, string]>; names: Record<string, string>; src: string[]; note?: string };
const resolved: Resolved[] = [];
let own: Record<string, PolityId | null> = {}, over: Record<string, PolityId | null> = {}, seats: Record<string, [number, number, string]> = {};
for (const e of EPOCHS) {
  own = { ...own, ...e.own };
  over = { ...over, ...e.over };
  seats = { ...seats, ...e.seat };
  for (const z of Object.keys({ ...e.own, ...e.over })) if (!ZONES.some((q) => q.id === z)) throw new Error(`m52: epoch ${e.ce} names unknown zone ${z}`);
  const ownIdx = ZONES.map((z) => (own[z.id] ? PIDS.indexOf(own[z.id]!) : -1));
  const overIdx = ZONES.map((z) => (over[z.id] && over[z.id] !== own[z.id] ? PIDS.indexOf(over[z.id]!) : -1));
  const present = new Set([...ownIdx, ...overIdx].filter((p) => p >= 0).map((p) => PIDS[p]));
  // a seat only shows while its polity holds land
  const liveSeats = Object.fromEntries(Object.entries(seats).filter(([p]) => present.has(p as PolityId)));
  const names = Object.fromEntries(
    PIDS.map((p) => {
      const by = POLITIES[p].byEpoch ?? {};
      const key = Object.keys(by).map(Number).filter((y) => y <= e.ce).sort((a, b) => b - a)[0];
      return [p, key === undefined ? POLITIES[p].en : by[key]];
    }),
  );
  for (const s of e.src) if (!SOURCES[s]) throw new Error(`m52: epoch ${e.ce} cites unknown source ${s}`);
  resolved.push({ ce: e.ce, be: e.be, approx: e.approx, event: e.event, own: ownIdx, over: overIdx, seats: liveSeats, names, src: e.src, note: e.note });
}

// ---------------------------------------------------------------- km² (HydroBASINS SUB_AREA, whole basins)
const km2Of = (ep: Resolved, p: number, status: "own" | "over") =>
  Math.round(ZONES.reduce((s, _, z) => s + ((status === "own" ? ep.own[z] : ep.own[z] === p ? -1 : ep.over[z]) === p ? zoneKm2[z] : 0), 0));
const LANNA = PIDS.indexOf("LANNA");
const peakEp = resolved.find((e) => e.ce === 1477)!;
const peakZones = ZONES.map((_, z) => z).filter((z) => peakEp.own[z] === LANNA || peakEp.over[z] === LANNA);
const countries = [...new Set(basins.filter((b) => peakZones.includes(b.zone)).map((b) => b.a3))];
const countryKm2 = Object.fromEntries(countries.map((c) => [c, Math.round(basins.filter((b) => peakZones.includes(b.zone) && b.a3 === c).reduce((s, b) => s + b.km2, 0))]));
const lannaKm2 = resolved.map((e) => ({ ce: e.ce, own: km2Of(e, LANNA, "own"), over: km2Of(e, LANNA, "over") }));
// today's eight upper-northern provinces (Natural Earth outlines; area on the sphere)
const NORTH8 = ["Chiang Mai", "Lamphun", "Lampang", "Chiang Rai", "Phayao", "Phrae", "Nan", "Mae Hong Son"];
const north8 = a1.filter((u) => u.a3 === "THA" && NORTH8.includes(u.name));
// Natural Earth winding varies; a ring set covering more than a hemisphere is the complement of the province
const sphArea = (p: Pt[][]) => {
  const a = geoArea({ type: "Polygon", coordinates: p });
  return a > 2 * Math.PI ? 4 * Math.PI - a : a;
};
const north8Km2 = Math.round(north8.reduce((s, u) => s + u.polys.reduce((t, p) => t + sphArea(p), 0) * R_KM * R_KM, 0));
console.log("Lan Na km² by epoch", lannaKm2.map((k) => `${k.ce}: ${k.own}+${k.over}`).join(", "));
console.log("peak zones", peakZones.map((z) => ZONES[z].id).join(" "), "countries", countryKm2, "north8", north8Km2);
if (north8Km2 < 80000 || north8Km2 > 92000) throw new Error(`m52: eight northern provinces ${north8Km2} km², expected ~85,850 (DOPA)`);

// ---------------------------------------------------------------- Natural Earth layers
const land = polys((await ne("ne_10m_land")).features.map((f) => f.geometry), BB, 0.008, 0.002);
// modern dams (Bhumibol, Sirikit, Ubolratna, Nam Ngum, Chao Nen, Kaptai) would be anachronistic on a historic map
// small Natural Earth lakes read as specks at this scale; keep the large natural ones only
const lakes = polys(
  (await ne("ne_10m_lakes")).features
    .filter((f) => Number(f.properties.scalerank) <= 5 && !/Reservoir|Dam|K\. K\.|Kaptai|Nam Ngum/.test(String(f.properties.name)))
    .map((f) => f.geometry),
  BB, 0.006, 0.02,
);
const rivFeat = (await ne("ne_10m_rivers_lake_centerlines")).features.filter((f) => Number(f.properties.scalerank) <= 9 && f.properties.featurecla === "River");
const rivers: { name: string; rank: number; l: Pt[][] }[] = [];
for (const f of rivFeat) {
  const l = lines([f.geometry], BB, 0.006, 0.05);
  if (l.length) rivers.push({ name: String(f.properties.name ?? ""), rank: Number(f.properties.scalerank), l });
}
const ADM0 = ["THA", "MMR", "LAO", "CHN", "VNM", "KHM", "IND", "BGD"];
const countriesNe = (await ne("ne_10m_admin_0_countries")).features.filter((f: Feature) => ADM0.includes(String(f.properties.ADM0_A3)));
const borders = countriesNe.map((f) => ({ a3: String(f.properties.ADM0_A3), p: polys([f.geometry], BB, 0.01, 0.01) }));
const north8Poly = north8.map((u) => polys([{ type: "MultiPolygon", coordinates: u.polys }], BB, 0.006, 0.001)).flat();

// ---------------------------------------------------------------- shaded relief (parchment) on the style's eqc lattice
const dem = await demGrid(BB, 7, 1750, LAT0);
const hs = hillshade(blur(dem, 1), 315, 42, 2.2);
const paper = [228, 214, 184];
await writePng("m52-relief.jpg", dem.w, dem.h, (i, j) => {
  const k = j * dem.w + i, e = dem.e[k];
  if (e <= 0) return [20, 16, 12, 255];
  const flat = Math.cos((48 * Math.PI) / 180);
  // flat ground = warm parchment; lit slopes stop short of white, shaded slopes go umber
  const s = Math.max(0.56, Math.min(1.0, 0.86 + (hs[k] - flat) * 0.8));
  const hi = Math.min(1, e / 2600) * 0.12;
  return [Math.round(paper[0] * s * (1 - hi * 0.35)), Math.round(paper[1] * s * (1 - hi * 0.6)), Math.round(paper[2] * s * (1 - hi)), 255];
});

// ---------------------------------------------------------------- dataset export (GeoJSON, lattice contours)
const toLL = (ring: number[][]): Pt[] => dp(ring.map(([x, y]) => [BB[0] + x * STEP, BB[3] - y * STEP] as Pt), 0.02).map(round);
const maskPolys = (test: (z: number) => boolean) => {
  const v = new Float64Array(GW * GH);
  for (let k = 0; k < v.length; k++) v[k] = cell[k] && test(cell[k] - 1) ? 1 : 0;
  return contours().size([GW, GH]).contour(Array.from(v), 0.5).coordinates.map((p) => p.map(toLL).filter((r) => r.length > 3));
};
const features: unknown[] = [];
for (const e of resolved) {
  for (const [pi, p] of PIDS.entries()) {
    for (const status of ["own", "over"] as const) {
      const zs = ZONES.map((_, z) => z).filter((z) => (status === "own" ? e.own[z] : e.over[z]) === pi);
      if (!zs.length) continue;
      features.push({
        type: "Feature",
        properties: {
          epoch_ce: e.ce, epoch_be: e.be, polity: p, name: e.names[p], status,
          zones: zs.map((z) => ZONES[z].id), km2: Math.round(zs.reduce((s, z) => s + zoneKm2[z], 0)),
          approximate: true, event: e.event, sources: e.src.map((s) => SOURCES[s]), note: e.note ?? null,
        },
        geometry: { type: "MultiPolygon", coordinates: maskPolys((z) => zs.includes(z)) },
      });
    }
  }
}
await Bun.write(
  ROOT + "assets/_archived/m52/m52-polities.geojson",
  JSON.stringify({
    type: "FeatureCollection",
    license: "Derived from HydroBASINS (WWF HydroSHEDS v1, see tools/manifest.ts) and Natural Earth (public domain); polity assignments by m52 (cite the sources per feature). Borders are approximate.",
    features,
  }),
);
console.log(`wrote assets/_archived/m52/m52-polities.geojson ${features.length} features`);

await writeJson("m52.json", {
  checked: "31 Oct 2026",
  bbox: BB, step: STEP, gw: GW, gh: GH, lat0: LAT0,
  zones: ZONES.map((z, i) => ({ id: z.id, label: z.label, km2: Math.round(zoneKm2[i]) })),
  runs,
  polities: PIDS,
  epochs: resolved,
  stats: { lannaKm2, peak: { ce: 1477, own: km2Of(peakEp, LANNA, "own"), over: km2Of(peakEp, LANNA, "over"), countries: countryKm2 }, north8Km2 },
  land, lakes, rivers, borders, north8: north8Poly,
});
