// m54 Cast on the Map (characters walk the map): the half-world the Siamese embassy of 1685-1686 crossed.
//   world   Natural Earth 50m land (public domain) from the Atlantic to the South China Sea
//   detail  Natural Earth 10m land + coastline for the two close-ups (lower Chao Phraya, western France)
//   rivers  NE 10m Chao Phraya, Loire, Seine
//   polity  historical-basemaps world_1700 (GPL-3.0, github.com/aourednik/historical-basemaps): Ayutthaya, France,
//           drawn as approximate tints ("approximate depiction")
//   routes  the sea route (schematic waypoints, checked to stay off NE 50m land), the river leg Ayutthaya to the
//           river mouth (the NE Chao Phraya line itself), the land leg Brest > Nantes > Loire > Orleans > Paris >
//           Versailles (Smithies, JSS 86, 1998: "by land from Brest to Nantes and up the Loire valley to Orleans")
// Sources for every place and date: src/kit/m54-research.md.
import { geoContains } from "d3-geo";
import { CACHE, chain, lines, ne, polys, round, writeJson, type BBox, type Feature, type Pt } from "../lib";

const WORLD: BBox = [-40, -50, 135, 66];
const SEA_BOX: BBox = [96.5, 10.0, 104.5, 17.5];
const FR_BOX: BBox = [-7.5, 44.5, 5.5, 51.8];

const land50 = (await ne("ne_50m_land")).features;
const land = polys(land50.map((f) => f.geometry), WORLD, 0.06, 0.15);
const land10 = (await ne("ne_10m_land")).features.map((f) => f.geometry);
const seaDetail = polys(land10, SEA_BOX, 0.004, 0.0004);
const frDetail = polys(land10, FR_BOX, 0.004, 0.0004);
// the close-up coast is stroked from NE 10m coastline LINES, so the detail boxes never show their clip edges
const coast10 = (await ne("ne_10m_coastline")).features.map((f) => f.geometry);
const seaCoast = lines(coast10, SEA_BOX, 0.004, 0.01);
const frCoast = lines(coast10, FR_BOX, 0.004, 0.01);

// ---- rivers
const rv = (await ne("ne_10m_rivers_lake_centerlines")).features;
const river = (name: string, box: BBox) => chain(lines(rv.filter((f) => f.properties.name === name).map((f) => f.geometry), box, 0.002)).sort((a, b) => b.length - a.length);
const chao = river("Chao Phraya", SEA_BOX);
const loire = river("Loire", FR_BOX);
const seine = river("Seine", FR_BOX);

// ---- polities, about 1700 (closest historical-basemaps slice to 1686)
const hb = (await Bun.file(CACHE + "hb_world_1700.geojson").json()) as { features: Feature[] };
const polity = (name: string, box: BBox) => polys(hb.features.filter((f) => f.properties.NAME === name).map((f) => f.geometry), box, 0.03, 0.02, false);
const ayutthaya = polity("Ayutthaya", WORLD);
const france = polity("France", [-8, 40, 10, 52]);
if (!ayutthaya.length || !france.length) throw new Error("historical-basemaps 1700: Ayutthaya / France missing");

// ---- places (Wikipedia coordinates)
const P = {
  ayutthaya: [100.5689, 14.3532],
  lopburi: [100.6534, 14.7995],
  bangkokFort: [100.4925, 13.7445],
  paknam: [100.5998, 13.5990],
  brest: [-4.4861, 48.3904],
  nantes: [-1.5536, 47.2184],
  orleans: [1.9093, 47.9029],
  paris: [2.3522, 48.8566],
  versailles: [2.1301, 48.8049],
  cape: [18.4733, -34.3568],
} satisfies Record<string, Pt>;

// river leg: the NE Chao Phraya centreline from the point nearest Ayutthaya down to its mouth
const main = chao[0];
const near = (line: Pt[], p: Pt) => line.reduce((b, q, i) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(line[b][0] - p[0], line[b][1] - p[1]) ? i : b), 0);

const southward = main[0][1] > main[main.length - 1][1] ? main : [...main].reverse();
const ja = near(southward, P.ayutthaya as Pt);
const riverLeg = [P.ayutthaya as Pt, ...southward.slice(ja + 1)];
console.log(`Chao Phraya chain ${main.length} pts, river leg ${riverLeg.length} pts ends ${riverLeg[riverLeg.length - 1]}`);

// land leg in France: Brest > across Brittany > Nantes, the Loire upstream to Orleans, then Paris and Versailles
const lmain = loire[0];
const lUp = lmain[0][0] < lmain[lmain.length - 1][0] ? lmain : [...lmain].reverse(); // west to east
const iN = near(lUp, P.nantes as Pt), iO = near(lUp, P.orleans as Pt);
const landLeg: Pt[] = [P.brest as Pt, [-3.6, 48.15], [-2.75, 47.75], [-2.05, 47.42], P.nantes as Pt, ...lUp.slice(iN + 1, iO), P.orleans as Pt, [2.15, 48.4], P.paris as Pt, P.versailles as Pt];

// sea leg: Chao Phraya bar > Gulf of Siam > Sunda Strait > Indian Ocean > Cape > Atlantic > Brest (schematic)
const seaWay: Pt[] = [
  [100.56, 13.42], [100.75, 12.5], [101.9, 10.2], [103.9, 7.2], [105.4, 3.6], [106.6, 0.2], [106.8, -2.2], [106.2, -4.6], [105.75, -5.9], [104.95, -6.3],
  [104.3, -7.4], [92, -15.5], [72, -27], [50, -36.8], [32, -38.6], [20, -37.6], [14.5, -32.5], [6, -22], [-6, -10], [-20, 1.5],
  [-29, 14], [-31, 28], [-25, 40], [-14, 46], [-7.2, 48.25], [-5.2, 48.33], [-4.55, 48.37],
];
// Catmull-Rom in lon/lat, then check the open-sea part never touches 50m land
const cr = (pts: Pt[], per = 10): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)) as Pt);
    }
  }
  out.push(pts[pts.length - 1]);
  return out.map(round);
};
const seaLeg = cr(seaWay);
const landColl = { type: "FeatureCollection", features: land50 } as unknown as Parameters<typeof geoContains>[0];
const wet = seaLeg.slice(3, -4).filter((p) => geoContains(landColl, p));
if (wet.length) throw new Error(`sea route crosses land at ${wet.slice(0, 5).map((p) => p.join(",")).join(" ")}`);

// ---- bake
await writeJson("m54.json", {
  land,
  seaDetail,
  frDetail,
  coast: [...seaCoast, ...frCoast],
  boxes: { sea: SEA_BOX, fr: FR_BOX },
  rivers: { chao: chao.map((l) => l.map(round)), loire: loire.map((l) => l.map(round)), seine: seine.map((l) => l.map(round)) },
  polity: { ayutthaya, france },
  places: P,
  routes: { river: riverLeg.map(round), sea: seaLeg, land: landLeg.map(round) },
});
console.log(`land ${land.length}, SEA detail ${seaDetail.length}, FR detail ${frDetail.length}, sea leg ${seaLeg.length} pts (dry), land leg ${landLeg.length} pts`);
