// m53 Mandala influence map: parchment land of mainland Southeast Asia, the big rivers, and the MODERN land borders
// (shared edges of Natural Earth 10m admin-0 polygons) that "snap" down in the finale, plus Thailand's outline.
// All geometry is Natural Earth (public domain). Halos, threads and towns are placed in the scene (see
// src/kit/m53-research.md for the history sources).
import { ne, polys, lines, round, writeJson, type BBox, type Geom, type Pt } from "../lib";

const BBOX: BBox = [88, -1, 114, 27.5];

const land = polys((await ne("ne_10m_land")).features.map((f) => f.geometry), BBOX, 0.03, 0.02);

const RIVERS = ["Mekong", "Chao Phraya", "Ayeyarwady", "Irrawaddy Delta", "Salween", "Hong", "Mun", "Chi", "Ping", "Yom", "Tonle Sap", "Chindwin", "Sittong", "Mae Klong", "Ou"];
const rv = (await ne("ne_10m_rivers_lake_centerlines")).features.filter((f) => RIVERS.includes(String(f.properties.name)));
const rivers = rv.map((f) => ({ name: String(f.properties.name), rank: Number(f.properties.scalerank), l: lines([f.geometry], BBOX, 0.02, 0.3) })).filter((r) => r.l.length);
const lakes = polys((await ne("ne_10m_lakes")).features.filter((f) => ["Tonle Sap", "Inle"].includes(String(f.properties.name))).map((f) => f.geometry), BBOX, 0.01);

// modern land borders = polygon edges shared by two countries (NE 10m admin-0 is topologically consistent)
const A0 = ["THA", "LAO", "KHM", "MMR", "VNM", "MYS", "CHN", "IND", "BGD"];
const cs = (await ne("ne_10m_admin_0_countries")).features.filter((f) => A0.includes(String(f.properties.ADM0_A3)));
const key = (p: Pt) => p[0].toFixed(5) + "," + p[1].toFixed(5);
const seen = new Map<string, number>();
const ringsOf = (g: Geom): Pt[][] => (g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : []);
for (const f of cs)
  for (const r of ringsOf(f.geometry))
    for (let i = 1; i < r.length; i++) {
      const a = key(r[i - 1]), b = key(r[i]);
      const k = a < b ? a + "|" + b : b + "|" + a;
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
// walk each ring once (first owner), keeping runs of shared edges inside the box
const done = new Set<string>();
const runs: Pt[][] = [];
for (const f of cs)
  for (const r of ringsOf(f.geometry)) {
    let cur: Pt[] = [];
    for (let i = 1; i < r.length; i++) {
      const a = key(r[i - 1]), b = key(r[i]);
      const k = a < b ? a + "|" + b : b + "|" + a;
      const shared = (seen.get(k) ?? 0) >= 2 && !done.has(k) && [r[i - 1], r[i]].every((p) => p[0] >= BBOX[0] && p[0] <= BBOX[2] && p[1] >= BBOX[1] && p[1] <= BBOX[3]);
      if (shared) {
        done.add(k);
        if (!cur.length) cur.push(r[i - 1]);
        cur.push(r[i]);
      } else if (cur.length) {
        runs.push(cur);
        cur = [];
      }
    }
    if (cur.length) runs.push(cur);
  }
const borders = lines(runs.map((c) => ({ type: "LineString", coordinates: c }) as Geom), BBOX, 0.015, 0.2);

const country = (a3: string) => polys(cs.filter((f) => f.properties.ADM0_A3 === a3).map((f) => f.geometry), BBOX, 0.02, 0.05, false);
const tha = country("THA");
console.log(`land ${land.length} polys, rivers ${rivers.map((r) => r.name).join(",")}, borders ${borders.length} runs, THA ${tha.length} polys`);
if (!tha.length || borders.length < 5) throw new Error("NE admin-0 extraction failed");

await writeJson("m53.json", {
  bbox: BBOX,
  land,
  lakes,
  rivers: rivers.map((r) => ({ n: r.name, r: r.rank, l: r.l.map((l) => l.map(round)) })),
  borders,
  tha,
  countries: Object.fromEntries(["LAO", "KHM", "MMR", "VNM", "MYS"].map((a) => [a, country(a)])),
});
