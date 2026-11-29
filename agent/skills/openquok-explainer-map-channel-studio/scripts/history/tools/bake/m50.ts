// m50 Why-on-the-Map (diorama Q&A): why Ayutthaya sat on an island. Bakes public/geo/m50.json.
// Overview (central plain + Gulf): Natural Earth 10m land and river centerlines (public domain), clipped and simplified.
// Island zoom: OpenStreetMap river centerlines (© OpenStreetMap contributors, ODbL 1.0), Overpass API, fetched
// 31 Oct 2026 and cached in cache/src/m50 (rivers.json = waterway=river ways in 14.20-14.55 N, 100.40-100.75 E;
// places.json = named sites). The island outline is the ring Khlong Mueang (the old Lopburi channel, north) >
// Lopburi River > Pa Sak (east) > Chao Phraya (south and west), cut at the junctions found below.
// Sites (OSM way/node centres): Wat Phra Si Sanphet, Phet Fort (ป้อมเพชร), Wat Phu Khao Thong, Portuguese Village,
// Japanese Village, Baan Hollanda. Chao Phraya mouth: Wikipedia coordinates (13.5403 N, 100.5897 E), today's coast.
// Facts and their two sources each: src/kit/m50-research.md.
import { geoDistance } from "d3-geo";
import { chain, dp, lines, MEDIA, ne, polys, round, writeJson, type Pt } from "../lib";

const KM = 6371.0088;
const km = (a: Pt, b: Pt) => geoDistance(a, b) * KM;
const lenKm = (l: Pt[]) => l.slice(1).reduce((s, p, i) => s + km(l[i], p), 0);

// ---------------------------------------------------------------- overview (Natural Earth)
const BBOX: [number, number, number, number] = [96.0, 8.8, 105.4, 19.6];
const land = polys((await ne("ne_10m_land")).features.map((f) => f.geometry), BBOX, 0.006, 0.0004);
const neRivers = (await ne("ne_10m_rivers_lake_centerlines")).features.filter((f) => f.properties.featurecla === "River");
const rivers = lines(neRivers.map((f) => f.geometry), BBOX, 0.004, 0.3);
const cpNe = neRivers.find((f) => f.properties.name === "Chao Phraya");
if (!cpNe || cpNe.geometry.type !== "MultiLineString") throw new Error("NE Chao Phraya not found");
const cpMain = (cpNe.geometry.coordinates as Pt[][]).reduce((a, b) => (b.length > a.length ? b : a));
const chaoPhraya = (cpMain[0][1] > cpMain[cpMain.length - 1][1] ? cpMain : [...cpMain].reverse()).map(round);

// ---------------------------------------------------------------- island (OpenStreetMap)
type El = { type: string; tags: Record<string, string>; geometry?: { lat: number; lon: number }[]; center?: { lat: number; lon: number }; lat?: number; lon?: number };
const osm = (await Bun.file(MEDIA + "src/m50/rivers.json").json()).elements as El[];
const river = (en: string): Pt[] => {
  const segs = osm.filter((e) => e.tags["name:en"] === en && e.geometry).map((e) => e.geometry!.map((g) => [g.lon, g.lat] as Pt));
  if (!segs.length) throw new Error(`OSM: no ${en}`);
  return chain(segs).reduce((a, b) => (lenKm(b) > lenKm(a) ? b : a));
};
const CP = river("Chao Phraya River"), PS = river("Pa Sak River"), LB = river("Lop Buri River"), KMU = river("Khlong Mueang");

/** Closest pair of vertices between two lines: indices and gap (km). */
function meet(a: Pt[], b: Pt[]) {
  let best = { i: 0, j: 0, d: Infinity };
  a.forEach((p, i) => b.forEach((q, j) => {
    const d = km(p, q);
    if (d < best.d) best = { i, j, d };
  }));
  return best;
}
/** a[i..j] in either direction. */
const span = (a: Pt[], i: number, j: number) => (i <= j ? a.slice(i, j + 1) : a.slice(j, i + 1).reverse());

const nw = meet(KMU, CP); // Khlong Mueang leaves the Chao Phraya at the island's north-west corner
const ne1 = meet(KMU, LB); // and runs into the Lopburi River
const ne2 = meet(LB, PS); // which meets the Pa Sak at the north-east corner (Hua Ro)
const se = meet(PS, CP); // the Pa Sak joins the Chao Phraya at the south-east corner (Phet Fort)
for (const [n, m] of Object.entries({ nw, ne1, ne2, se })) if (m.d > 0.15) throw new Error(`junction ${n} gap ${m.d.toFixed(2)} km`);
const ringRaw: Pt[] = [...span(KMU, nw.i, ne1.i), ...span(LB, ne1.j, ne2.i), ...span(PS, ne2.j, se.i), ...span(CP, se.j, nw.j)];
const island = dp(ringRaw, 0.00004).map(round);
island.push(island[0]);
const perimeterKm = lenKm(island);

// local river lines for the zoom (clipped, light simplification)
const LOCAL: [number, number, number, number] = [100.38, 14.18, 100.78, 14.58];
const local = (l: Pt[]) => lines([{ type: "LineString", coordinates: l } as never], LOCAL, 0.00008)[0] ?? [];
const water = {
  chaoPhraya: local(CP),
  paSak: local(PS),
  lopburi: local(LB),
  khlongMueang: local(KMU),
  noi: local(river("Noi River")),
};

// ---------------------------------------------------------------- sites
const places = (await Bun.file(MEDIA + "src/m50/places.json").json()).elements as El[];
const at = (name: string, kind?: string): Pt => {
  const e = places.find((p) => p.tags.name === name && (!kind || p.tags.historic === kind || p.type === kind));
  if (!e) throw new Error(`OSM place ${name}`);
  const c = e.center ?? { lat: e.lat!, lon: e.lon! };
  return round([c.lon, c.lat]);
};
const sites = {
  palace: at("วัดพระศรีสรรเพชญ์"),
  phetFort: at("ป้อมเพชร", "fort"),
  phuKhaoThong: at("วัดภูเขาทอง", "way"),
  portuguese: at("หมู่บ้านโปรตุเกส", "archaeological_site"),
  japanese: at("หมู่บ้านญี่ปุ่น", "way"),
  dutch: at("บ้านฮอลันดา"),
  mouth: [100.5897, 13.5403] as Pt,
  threePagodas: [98.4019, 15.3017] as Pt,
};
const seaKm = km(sites.palace, sites.mouth);

// sanity: the junction corners sit where the maps put them
if (Math.abs(sites.phetFort[0] - CP[se.j][0]) > 0.01 || Math.abs(sites.phetFort[1] - CP[se.j][1]) > 0.01) throw new Error("Phet Fort is not at the south-east junction");
if (perimeterKm < 9 || perimeterKm > 16) throw new Error(`island perimeter ${perimeterKm.toFixed(1)} km is off`);
if (seaKm < 80 || seaKm > 100) throw new Error(`palace to the mouth ${seaKm.toFixed(1)} km is off`);
console.log(`island ${island.length} pts, perimeter ${perimeterKm.toFixed(2)} km; palace to mouth ${seaKm.toFixed(1)} km; junction gaps`, [nw, ne1, ne2, se].map((m) => m.d.toFixed(3)));

await writeJson("m50.json", {
  checked: "2026-10-31",
  land,
  rivers,
  chaoPhraya,
  island,
  water,
  sites,
  perimeterKm: +perimeterKm.toFixed(2),
  seaKm: +seaKm.toFixed(2),
});
