// m51 Frontline Every Day (daily front line): the Japanese landings in Thailand, 8 Dec 1941 (8 Dec BE 2484).
// Region layers from Natural Earth 10m (public domain): land, and the countries grouped as they stood in 1941
// (Thailand; British Burma; British Malaya + Singapore; French Indochina = Cambodia + Laos + Vietnam). Borders are the
// modern Natural Earth lines, used as a position reference only: Thailand's eastern border in Dec 1941 differs (the
// scene says so on screen).
// Prachuap Khiri Khan close-up from OpenStreetMap (ODbL, © OpenStreetMap contributors): coastline ways chained into the
// mainland + islands, the Wing 5 runway, the southern railway, peaks (Khao Lom Muak). Raw Overpass dump:
// cache/src/m51/prachuap-osm.json (fetched 31 Oct 2026).
// Sites and every number on screen are sourced in src/kit/m51-research.md.
import { geoArea, geoDistance } from "d3-geo";
import { chain, clipLine, dp, fixWinding, ne, polys, round, SRC, writeJson, type BBox, type Poly, type Pt } from "../lib";

const BB: BBox = [95, 0, 111, 22];
const TOL = 0.01;
const KM = 6371.0088;
const km = (a: Pt, b: Pt) => geoDistance(a, b) * KM;

const land = polys((await ne("ne_10m_land")).features.map((f) => f.geometry), BB, TOL, 0.0004);
const adm = (await ne("ne_10m_admin_0_countries")).features;
const group = (ids: string[]) => polys(adm.filter((f) => ids.includes(String(f.properties.ADM0_A3))).map((f) => f.geometry), BB, TOL, 0.0004);
const countries = {
  tha: group(["THA"]),
  bur: group(["MMR"]),
  mal: group(["MYS", "SGP"]),
  ind: group(["KHM", "LAO", "VNM"]),
};

// ---------------------------------------------------------------- the eight ways in (7 beaches + 1 land route)
// ll = the beach (or border crossing), sea = where the transports anchored (schematic, a few km offshore).
type Site = { id: string; label: string; short: string; en: string; ll: Pt; sea: Pt };
const sites: Site[] = [
  { id: "bangpu", label: "Bang Pu, Samut Prakan", short: "Bang Pu", en: "Bang Pu", ll: [100.664, 13.51], sea: [100.72, 13.28] },
  { id: "prachuap", label: "Prachuap Khiri Khan", short: "Prachuap", en: "Prachuap Khiri Khan", ll: [99.806, 11.79], sea: [100.02, 11.83] },
  { id: "chumphon", label: "Chumphon", short: "Chumphon", en: "Chumphon", ll: [99.255, 10.43], sea: [99.52, 10.48] },
  { id: "bandon", label: "Ban Don, Surat Thani", short: "Ban Don", en: "Ban Don, Surat Thani", ll: [99.37, 9.185], sea: [99.5, 9.42] },
  { id: "nakhon", label: "Nakhon Si Thammarat", short: "Nakhon Si", en: "Nakhon Si Thammarat", ll: [100.005, 8.55], sea: [100.26, 8.63] },
  { id: "songkhla", label: "Songkhla", short: "Songkhla", en: "Songkhla", ll: [100.596, 7.21], sea: [100.86, 7.36] },
  { id: "pattani", label: "Pattani", short: "Pattani", en: "Pattani", ll: [101.27, 6.92], sea: [101.47, 7.15] },
];
// land route from French Indochina (EN Wikipedia "Japanese invasion of Thailand"; The States Times 8 Dec 2022):
// Sisophon -> Aranyaprathet, then the road west toward Bangkok
const landRoute: Pt[] = [[103.2, 13.1], [102.97, 13.59], [102.51, 13.69], [101.95, 13.82], [101.37, 14.0], [100.95, 13.86]];
// where the convoy came from (it left Indochinese ports, Khaosod English 2018): enters the gulf from the south-east
const convoyFrom: Pt = [104.2, 9.2];
// objectives (TH/EN Wikipedia, The Standard: passage to British Malaya and Burma), schematic arrows
const toMalaya: Pt[] = [[100.596, 7.21], [100.47, 7.0], [100.42, 6.55], [100.45, 5.95]];
const toBurma: Pt[] = [[100.5, 13.75], [99.95, 14.55], [99.3, 15.25], [98.75, 15.6]];
const places = {
  bangkok: [100.494, 13.752] as Pt,
  aran: [102.51, 13.69] as Pt,
  sisophon: [102.97, 13.59] as Pt,
};

// every beach must sit within 3 km of the Natural Earth coastline (point to segment, local flat metric) and every
// anchor 12-40 km offshore
const segKm = (p: Pt, a: Pt, b: Pt) => {
  const kx = 111.32 * Math.cos((p[1] * Math.PI) / 180), ky = 110.57;
  const ax = (a[0] - p[0]) * kx, ay = (a[1] - p[1]) * ky, bx = (b[0] - p[0]) * kx, by = (b[1] - p[1]) * ky;
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const u = L ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / L)) : 0;
  return Math.hypot(ax + u * dx, ay + u * dy);
};
for (const s of sites) {
  let d = Infinity;
  for (const p of land) for (const r of p) for (let i = 1; i < r.length; i++) d = Math.min(d, segKm(s.ll, r[i - 1], r[i]));
  if (d > 3) throw new Error(`${s.id}: beach ${d.toFixed(1)} km from the NE coastline`);
  if (km(s.ll, s.sea) < 12 || km(s.ll, s.sea) > 40) throw new Error(`${s.id}: anchor ${km(s.ll, s.sea).toFixed(1)} km offshore`);
}

// ---------------------------------------------------------------- Prachuap close-up (OSM)
type OsmEl = { type: string; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[]; lat?: number; lon?: number };
const osm = (await Bun.file(`${SRC}m51/prachuap-osm.json`).json()).elements as OsmEl[];
const geomOf = (e: OsmEl): Pt[] => (e.geometry ?? []).map((g) => [g.lon, g.lat]);
const PB: BBox = [99.6, 11.62, 99.98, 11.98];
const coast = chain(osm.filter((e) => e.tags?.natural === "coastline").map(geomOf));
const ring = coast.map((l) => km(l[0], l[l.length - 1]) < 0.01);
// OSM rings run counter-clockwise (land on the left); fixWinding turns them into d3 exteriors
const islands: Poly[] = coast.filter((_, i) => ring[i]).map((r) => fixWinding([dp(r, 0.00004).map(round)]));
const open = coast.filter((_, i) => !ring[i]);
// the mainland: the longest open chain clipped to the box; OSM coastlines keep land on the left, so this one runs
// south to north and the land polygon closes along the box's west edge
const main = open.reduce((a, b) => (b.length > a.length ? b : a));
const piece = clipLine(main, PB).reduce((a, b) => (b.length > a.length ? b : a));
const [w, s, e, n] = PB;
const [c0, c1] = [piece[0], piece[piece.length - 1]].map((p): Pt => [Math.min(e, Math.max(w, p[0])), Math.min(n, Math.max(s, p[1]))]);
if (!(Math.abs(c0[1] - s) < 1e-6 && Math.abs(c1[1] - n) < 1e-6)) throw new Error(`mainland coast should run south edge -> north edge, got ${c0} -> ${c1}`);
const mainland: Poly = fixWinding([[c0, ...dp(piece.slice(1, -1), 0.00004).map(round), c1, [w, n], [w, s], c0]]);
const rail = osm
  .filter((e) => e.tags?.railway === "rail")
  .flatMap((e) => clipLine(geomOf(e), PB))
  .map((l) => dp(l, 0.00005).map(round));
const runway = osm.filter((e) => e.tags?.aeroway === "runway").map((e) => geomOf(e).map(round));
const peaks = osm
  .filter((e) => e.tags?.natural === "peak" && (e.tags?.name || e.tags?.["name:en"]))
  .map((e) => ({ label: e.tags!["name:en"] ?? e.tags!.name, ll: round([e.lon!, e.lat!]) }));
const lomMuak = peaks.find((p) => p.label === "Khao Lom Muak" || /Lom Muak/i.test(p.label));
if (!lomMuak || !runway.length || !islands.length) throw new Error("Prachuap OSM layers missing (Lom Muak / runway / islands)");
// the close-up land must be a few hundred km², not the rest of the globe (winding check)
const landKm2 = geoArea({ type: "Polygon", coordinates: mainland }) * KM * KM;
if (landKm2 < 300 || landKm2 > 2000) throw new Error(`Prachuap mainland area ${landKm2.toFixed(0)} km² (winding?)`);
const town = osm.find((e) => e.tags?.place === "town" && e.tags?.["name:en"] === "Prachuap Khiri Khan");
if (!town) throw new Error("Prachuap town node missing");

await writeJson("m51.json", {
  checked: "31 Oct 2026",
  land,
  countries,
  sites,
  landRoute,
  convoyFrom,
  toMalaya,
  toBurma,
  places,
  prachuap: {
    bbox: PB,
    mainland: [mainland],
    islands,
    rail,
    runway,
    peaks,
    town: round([town.lon!, town.lat!]),
    lomMuak: lomMuak.ll,
  },
});
console.log(
  `land ${land.length} polys, sites ${sites.length}, islands ${islands.length}, rail ${rail.length}, peaks ${peaks.map((p) => p.label).join(" ")}`,
  sites.map((x) => `${x.id} anchor ${km(x.ll, x.sea).toFixed(0)} km`).join(", "),
);
