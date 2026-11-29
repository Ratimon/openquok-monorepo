// m57 Inkwash long-listen (ink-wash documentary): the paper-tone outline map of Thailand and its neighbours, every
// province line of Thailand, and the Nong Khai / Bueng Kan close-up of the demo chapter ("stop 1 Bueng Kan").
//   land, coast, country lines, rivers      Natural Earth 10m (public domain)
//   province + district lines, districts    geoBoundaries gbOpen THA ADM2 (2019; Royal Thai Survey Department and
//                                            OCHA ROAP, CC BY 3.0 IGO), cached in cache/m57
// Province lines are not taken from a second dataset: they are the district edges whose two sides lie in different
// provinces (district -> province by Natural Earth admin-1 point-in-polygon), so the national view and the close-up
// share one geometry. History sources: src/kit/m57-research.md.
import { geoArea, geoCentroid, geoContains, type GeoPermissibleObjects } from "d3-geo";
import { CACHE, dp, fixWinding, ne, lines, polys, round, writeJson, type BBox, type Feature, type Geom, type Poly, type Pt } from "../lib";

const BOX: BBox = [90, 0, 116, 26];
const NEAR: BBox = [101.6, 16.9, 104.9, 18.75]; // Nong Khai + Bueng Kan close-up

// ---------------------------------------------------------------- Natural Earth base
const land = polys((await ne("ne_10m_land")).features.map((f) => f.geometry), BOX, 0.02, 0.01);
const A0 = ["THA", "LAO", "KHM", "MMR", "VNM", "MYS", "CHN"];
const cs = (await ne("ne_10m_admin_0_countries")).features.filter((f) => A0.includes(String(f.properties.ADM0_A3)));
const tha = polys(cs.filter((f) => f.properties.ADM0_A3 === "THA").map((f) => f.geometry), BOX, 0.008, 0.0005, false);

const k6 = (p: Pt) => p[0].toFixed(6) + "," + p[1].toFixed(6);
const ringsOf = (g: Geom): Pt[][] => (g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : []);
/** Edges shared by two different owners, keyed undirected; returns the owners per edge. */
function edgeOwners(items: { id: number; g: Geom }[]) {
  const m = new Map<string, { a: Pt; b: Pt; ids: number[] }>();
  for (const it of items)
    for (const r of ringsOf(it.g))
      for (let i = 1; i < r.length; i++) {
        const ka = k6(r[i - 1]), kb = k6(r[i]);
        if (ka === kb) continue;
        const k = ka < kb ? ka + "|" + kb : kb + "|" + ka;
        const e = m.get(k);
        if (e) {
          if (!e.ids.includes(it.id)) e.ids.push(it.id);
        } else m.set(k, { a: r[i - 1], b: r[i], ids: [it.id] });
      }
  return [...m.values()];
}
/** Join undirected segments into the longest polylines (walk from ends, then close the loops). */
function chainSegs(segs: [Pt, Pt][]): Pt[][] {
  const adj = new Map<string, { p: Pt; n: { k: string; p: Pt; e: number }[] }>();
  segs.forEach(([a, b], e) => {
    for (const [x, y] of [[a, b], [b, a]] as [Pt, Pt][]) {
      const kx = k6(x);
      if (!adj.has(kx)) adj.set(kx, { p: x, n: [] });
      adj.get(kx)!.n.push({ k: k6(y), p: y, e });
    }
  });
  const used = new Set<number>();
  const out: Pt[][] = [];
  const walk = (k0: string) => {
    const line: Pt[] = [adj.get(k0)!.p];
    let k = k0;
    for (;;) {
      const next = adj.get(k)!.n.find((x) => !used.has(x.e));
      if (!next) break;
      used.add(next.e);
      line.push(next.p);
      k = next.k;
    }
    if (line.length > 1) out.push(line);
  };
  for (const [k, v] of adj) if (v.n.length !== 2) while (v.n.some((x) => !used.has(x.e))) walk(k);
  for (const [k, v] of adj) while (v.n.some((x) => !used.has(x.e))) walk(k);
  return out;
}
const simplify = (ls: Pt[][], tol: number) => ls.map((l) => dp(l, tol).map(round)).filter((l) => l.length > 1);

// country land borders around Thailand (faint paper lines)
const cOwners = edgeOwners(cs.map((f, id) => ({ id, g: f.geometry })));
const countryLines = simplify(chainSegs(cOwners.filter((e) => e.ids.length >= 2).map((e) => [e.a, e.b])), 0.012);

const RIVERS = ["Mekong", "Chao Phraya", "Mun", "Chi", "Ping", "Nan", "Yom", "Salween", "Songkhram", "Pa Sak"];
const rv = (await ne("ne_10m_rivers_lake_centerlines")).features.filter((f) => RIVERS.includes(String(f.properties.name)));
const rivers = rv.map((f) => ({ n: String(f.properties.name), l: lines([f.geometry], BOX, 0.012, 0.2) })).filter((r) => r.l.length);
const mekongNear = lines(rv.filter((f) => f.properties.name === "Mekong").map((f) => f.geometry), NEAR, 0.002);

// ---------------------------------------------------------------- districts -> provinces
const GB = "https://github.com/wmgeolab/geoBoundaries/raw/9469f09/releaseData/gbOpen/THA/ADM2/geoBoundaries-THA-ADM2_simplified.geojson";
const gbFile = `${CACHE}m57/adm2-simplified.geojson`;
if (!(await Bun.file(gbFile).exists())) await Bun.write(gbFile, await (await fetch(GB)).text());
const adm2 = ((await Bun.file(gbFile).json()) as { features: Feature[] }).features;
if (adm2.length !== 928) throw new Error(`geoBoundaries THA ADM2 has ${adm2.length} districts, want 928`);
const adm1 = (await ne("ne_10m_admin_1_states_provinces")).features.filter((f) => f.properties.adm0_a3 === "THA");
if (adm1.length !== 77) throw new Error(`NE Thai provinces ${adm1.length}`);
// both sources wind exteriors counter-clockwise (RFC 7946); d3 reads that as "the rest of the sphere"
for (const f of [...adm1, ...adm2]) {
  const g = f.geometry;
  if (g.type === "Polygon") g.coordinates = fixWinding(g.coordinates);
  else if (g.type === "MultiPolygon") g.coordinates = g.coordinates.map((p: Poly) => fixWinding(p));
}

/** A point inside the polygon: centroid if it is inside, else the inside lattice point nearest the centroid. */
function inside(g: Geom): Pt {
  const obj = g as GeoPermissibleObjects;
  const c = geoCentroid(obj) as Pt;
  if (geoContains(obj, c)) return c;
  const pts = ringsOf(g).flat();
  const [w, s, e, n] = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
  let best: Pt = c, bd = Infinity;
  for (let i = 1; i < 24; i++)
    for (let j = 1; j < 24; j++) {
      const p: Pt = [w + ((e - w) * i) / 24, s + ((n - s) * j) / 24];
      const d = Math.hypot(p[0] - c[0], p[1] - c[1]);
      if (d < bd && geoContains(obj, p)) (best = p), (bd = d);
    }
  return best;
}
const provOf = adm2.map((d) => {
  const p = inside(d.geometry);
  let hit = adm1.findIndex((f) => geoContains(f.geometry as GeoPermissibleObjects, p));
  if (hit < 0) {
    // coastal slivers: nearest province centroid
    const ds = adm1.map((f) => {
      const c = geoCentroid(f.geometry as GeoPermissibleObjects);
      return Math.hypot(c[0] - p[0], c[1] - p[1]);
    });
    hit = ds.indexOf(Math.min(...ds));
  }
  return hit;
});
const count = new Map<number, number>();
provOf.forEach((p) => count.set(p, (count.get(p) ?? 0) + 1));
if (count.size !== 77) throw new Error(`districts land in ${count.size} provinces, want 77`);
const pName = (i: number) => String(adm1[provOf[i]].properties.name);
const dName = (i: number) => String(adm2[i].properties.shapeName);

const BK_TH: Record<string, string> = {
  "Mueang Bueng Kan": "เมืองบึงกาฬ", Seka: "เซกา", "So Phisai": "โซ่พิสัย", "Bung Khla": "บุ่งคล้า",
  "Bueng Khong Long": "บึงโขงหลง", "Pak Khat": "ปากคาด", "Phon Charoen": "พรเจริญ", "Si Wilai": "ศรีวิไล",
};
const NK_TH: Record<string, string> = {
  "Mueang Nong Khai": "เมืองหนองคาย", "Tha Bo": "ท่าบ่อ", "Phon Phisai": "โพนพิสัย", "Si Chiang Mai": "ศรีเชียงใหม่",
  Sangkhom: "สังคม", Sakhrai: "สระใคร", "Fao Rai": "เฝ้าไร่", Rattanawapi: "รัตนวาปี", "Pho Tak": "โพธิ์ตาก",
};
const bkIdx = adm2.map((_, i) => i).filter((i) => pName(i) === "Bueng Kan");
const nkIdx = adm2.map((_, i) => i).filter((i) => pName(i) === "Nong Khai");
const bkNames = bkIdx.map(dName).sort().join(",");
if (bkNames !== Object.keys(BK_TH).sort().join(",")) throw new Error(`Bueng Kan districts: ${bkNames}`);
if (nkIdx.map(dName).sort().join(",") !== Object.keys(NK_TH).sort().join(",")) throw new Error(`Nong Khai districts: ${nkIdx.map(dName).join(",")}`);

// ---------------------------------------------------------------- edge classes
const owners = edgeOwners(adm2.map((d, id) => ({ id, g: d.geometry })));
const seg = (e: { a: Pt; b: Pt }) => [e.a, e.b] as [Pt, Pt];
const diffProv = owners.filter((e) => e.ids.length >= 2 && provOf[e.ids[0]] !== provOf[e.ids[1]]);
const provLines = simplify(chainSegs(diffProv.map(seg)), 0.004);

const BK = new Set(bkIdx), NK = new Set(nkIdx);
const both = (e: { ids: number[] }, A: Set<number>, B: Set<number>) => e.ids.length === 2 && ((A.has(e.ids[0]) && B.has(e.ids[1])) || (B.has(e.ids[0]) && A.has(e.ids[1])));
const T = 0.0012;
const newLine = simplify(chainSegs(owners.filter((e) => both(e, BK, NK)).map(seg)), T);
const bkInner = simplify(chainSegs(owners.filter((e) => both(e, BK, BK)).map(seg)), T);
const nkInner = simplify(chainSegs(owners.filter((e) => both(e, NK, NK)).map(seg)), T);
const OLD = new Set([...bkIdx, ...nkIdx]);
const outer = owners.filter((e) => e.ids.some((i) => OLD.has(i)) && (e.ids.length === 1 || !e.ids.every((i) => OLD.has(i))));
const oldNkLand = simplify(chainSegs(outer.filter((e) => e.ids.length >= 2).map(seg)), T); // with other provinces
const oldNkRiver = simplify(chainSegs(outer.filter((e) => e.ids.length === 1).map(seg)), T); // Mekong / Laos side
const bkOuter = simplify(chainSegs(owners.filter((e) => e.ids.some((i) => BK.has(i)) && (e.ids.length === 1 || !e.ids.every((i) => BK.has(i))) && !both(e, BK, NK)).map(seg)), T);
if (newLine.length < 1 || newLine.length > 3) throw new Error(`Bueng Kan / Nong Khai line came out in ${newLine.length} pieces`);

const district = (i: number, th: string, prov: "bk" | "nk") => {
  const g = adm2[i].geometry;
  const p = polys([g], NEAR, 0.0012, 0, false);
  return { th, en: dName(i), prov, at: inside(g).map((v) => +v.toFixed(4)) as Pt, km2: Math.round((geoArea(g as GeoPermissibleObjects) * 6371.0088 ** 2)), p };
};
const districts = [...bkIdx.map((i) => district(i, BK_TH[dName(i)], "bk")), ...nkIdx.map((i) => district(i, NK_TH[dName(i)], "nk"))];
const bkKm2 = districts.filter((d) => d.prov === "bk").reduce((s, d) => s + d.km2, 0);

// ---------------------------------------------------------------- index places (chapter dots on the mini map)
const provAt = (name: string) => {
  const f = adm1.find((x) => x.properties.name === name);
  if (!f) throw new Error(`no NE province ${name}`);
  return inside(f.geometry).map((v) => +v.toFixed(3)) as Pt;
};
const distAt = (name: string, prov?: string) => {
  const i = adm2.findIndex((d, j) => dName(j) === name && (!prov || pName(j) === prov));
  if (i < 0) throw new Error(`no district ${name}`);
  return inside(adm2[i].geometry).map((v) => +v.toFixed(3)) as Pt;
};
const places: Record<string, Pt> = {
  buengkan: provAt("Bueng Kan"), sakaeo: provAt("Sa Kaeo"), nongbua: provAt("Nong Bua Lam Phu"), amnat: provAt("Amnat Charoen"),
  mukdahan: provAt("Mukdahan"), phayao: provAt("Phayao"), yasothon: provAt("Yasothon"), bangkok: provAt("Bangkok Metropolis"),
  kalasin: provAt("Kalasin"), nonthaburi: provAt("Nonthaburi"), nakhonnayok: provAt("Nakhon Nayok"),
  lomsak: distAt("Lom Sak"), takuapa: distAt("Takua Pa"), langsuan: distAt("Lang Suan"), saiburi: distAt("Sai Buri"), minburi: distAt("Min Buri"),
  nongkhai: distAt("Mueang Nong Khai"), buengkanTown: distAt("Mueang Bueng Kan"),
};

console.log(
  `land ${land.length}, THA ${tha.length}, country lines ${countryLines.length}, rivers ${rivers.map((r) => r.n).join(",")}`,
  `\nprovince lines ${provLines.length} chains / ${provLines.reduce((s, l) => s + l.length, 0)} pts`,
  `\nBK ${bkIdx.length} districts (${bkKm2} km2), NK ${nkIdx.length}; new line ${newLine.length} piece(s) ${newLine.map((l) => l.length)} pts; bkInner ${bkInner.length}, nkInner ${nkInner.length}, oldNK land ${oldNkLand.length} river ${oldNkRiver.length}`,
);

await writeJson("m57.json", {
  land,
  tha,
  countryLines,
  rivers,
  provLines,
  near: { bbox: NEAR, districts, newLine, bkInner, nkInner, oldNkLand, oldNkRiver, bkOuter, mekong: mekongNear, bkKm2 },
  places,
});
