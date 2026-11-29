// m58 Chibi Map History (chibi map): Suez Canal demo geometry.
//   countries  Natural Earth 50m admin-0 (public domain): Egypt, United Kingdom, France, India. Modern outlines used as
//              approximate 1869-1875 shapes (on screen: "approximate borders").
//   land       Natural Earth 50m land: every sea waypoint below is checked to sit off land.
//   routes     London (Thames mouth) to Bombay, round the Cape and through Suez: schematic shipping lanes, our own
//              waypoints; distances = great-circle sums along them (src/kit/m58-research.md compares them with the
//              period figures).
//   canal      Port Said > El Qantara > Lake Timsah > Great/Little Bitter Lakes > Suez: waypoints along today's canal
//              (Wikipedia / OSM coordinates of the named points).
//   imagery    satellite patch "m58-suez" (NASA Blue Marble NG via GIBS, public domain) for the close-ups.
// Usage: bun tools/bake/m58.ts [--sat]
import { geoContains, geoDistance } from "d3-geo";
import { SAT_PATCHES } from "../../src/kit/sat-patches";
import { bakeSat } from "../lib-sat";
import { ne, polys, round, writeJson, type BBox, type Pt } from "../lib";


const adm = (await ne("ne_50m_admin_0_countries")).features;
// each country clipped to its home box, so overseas territories (Réunion, Falklands…) never stretch a flag fill
const country = (a3: string, box: BBox) => {
  const f = adm.filter((x) => x.properties.ADM0_A3 === a3);
  if (!f.length) throw new Error(`no ${a3}`);
  return polys(f.map((x) => x.geometry), box, 0.03, 0.02, false);
};
const countries = {
  egypt: country("EGY", [24, 21, 37.5, 32.5]),
  britain: country("GBR", [-9, 49.5, 2.5, 61]),
  france: country("FRA", [-5.5, 41, 10, 51.5]),
  india: country("IND", [67, 6, 98, 37]),
};

const land = (await ne("ne_50m_land")).features;

// ---- places (Wikipedia coordinates)
const places = {
  london: [-0.1276, 51.5072],
  thames: [1.45, 51.46],
  portSaid: [32.3019, 31.2653],
  ismailia: [32.2715, 30.5965],
  suez: [32.5498, 29.9668],
  cairo: [31.2357, 30.0444],
  alexandria: [29.9187, 31.2001],
  bombay: [72.8777, 19.076],
  cape: [18.4733, -34.3568],
  paris: [2.3522, 48.8566],
  gibraltar: [-5.3536, 36.1408],
  aden: [45.0187, 12.7855],
} satisfies Record<string, Pt>;

// ---- the canal, north to south
const canal: Pt[] = [
  [32.3075, 31.255], [32.318, 31.05], [32.3175, 30.86], [32.3, 30.69], [32.285, 30.6], [32.33, 30.55], [32.345, 30.43],
  [32.38, 30.36], [32.42, 30.3], [32.47, 30.22], [32.53, 30.11], [32.57, 29.98], [32.565, 29.93],
];

// ---- shipping lanes (sea waypoints, London first)
const channel: Pt[] = [places.thames, [1.6, 51.1], [1.0, 50.7], [-1.5, 50.3], [-5.5, 49.4], [-9.5, 45.0], [-10.6, 40.0], [-10.2, 37.0]];
const capeRoute: Pt[] = [
  ...channel, [-13.5, 30.5], [-17.8, 22.0], [-19.5, 14.5], [-16.0, 6.0], [-6.0, 0.0], [4.0, -10.0], [10.5, -22.0], [15.5, -31.5],
  [18.3, -35.0], [20.0, -35.6], [26.0, -34.6], [32.0, -31.5], [37.0, -25.0], [42.0, -19.0], [44.5, -13.5], [48.0, -8.0], [55.0, 0.0], [63.0, 10.0], [70.0, 16.5], [72.6, 18.85],
];
const suezRoute: Pt[] = [
  ...channel, [-7.5, 36.1], [-5.6, 35.96], [-3.0, 36.2], [3.0, 37.6], [9.5, 37.8], [11.8, 37.3], [14.4, 35.6], [20.0, 34.3], [26.0, 33.3], [31.0, 31.75],
  [32.3075, 31.32], ...canal, [32.75, 29.4], [33.6, 28.0], [34.6, 26.6], [36.2, 24.0], [38.6, 20.6], [41.3, 16.0], [42.9, 13.4], [43.5, 12.6], [45.5, 12.4],
  [52.0, 14.0], [60.0, 16.5], [68.0, 18.6], [72.6, 18.85],
];
// sea legs must stay off land (the canal itself and the two ends are exempt)
const exempt = new Set([...canal, places.thames, [72.6, 18.85] as Pt].map((p) => p.join()));
for (const [name, r] of [["cape", capeRoute], ["suez", suezRoute]] as const) {
  const bad = r.filter((p) => !exempt.has(p.join()) && land.some((f) => geoContains(f.geometry as never, p)));
  if (bad.length) throw new Error(`${name} route waypoints on land: ${JSON.stringify(bad)}`);
}
const lenKm = (r: Pt[]) => r.slice(1).reduce((s, p, i) => s + geoDistance(r[i], p) * 6371.0088, 0);
const capeKm = lenKm(capeRoute), suezKm = lenKm(suezRoute), canalKm = lenKm(canal);
console.log(`cape ${capeKm.toFixed(0)} km, suez ${suezKm.toFixed(0)} km, saving ${(capeKm - suezKm).toFixed(0)} km (${(((capeKm - suezKm) / capeKm) * 100).toFixed(0)} %), canal ${canalKm.toFixed(0)} km`);

// Le Père's 1799 survey line: Suez to the Mediterranean shore at Pelusium (old Tineh), the line his levelling followed
const survey: Pt[] = [places.suez, [32.35, 30.6], [32.55, 31.04]];

await writeJson("m58.json", {
  countries,
  places,
  canal: canal.map(round),
  routes: { cape: capeRoute.map(round), suez: suezRoute.map(round) },
  survey: survey.map(round),
  km: { cape: Math.round(capeKm), suez: Math.round(suezKm), canal: Math.round(canalKm) },
});

if (process.argv.includes("--sat")) {
  const box: BBox = [29.0, 28.6, 35.0, 32.6];
  if (JSON.stringify(SAT_PATCHES["m58-suez"]) !== JSON.stringify(box)) throw new Error("SAT_PATCHES m58-suez differs from the bake box");
  await bakeSat("m58-suez", box, 3072, { layer: "bmng" }, { zmax: 9, exag: 3 });
}
