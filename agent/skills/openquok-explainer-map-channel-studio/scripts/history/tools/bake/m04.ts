// m04 border timelapse: Europe snapshots 1914 / 1920 / 1923 from historical-basemaps (A. Ourednik, GPL-3.0),
// renamed to stable entity ids; 1923 uses the 1930 layer (European borders unchanged 1923-1930 apart from Fiume)
// plus the Irish Free State (1922) from Natural Earth, whose border is the modern Republic of Ireland's.
import { CACHE, polys, ne, writeJson, type BBox, type Feature, type Poly } from "../lib";

const BB: BBox = [-26, 16, 66, 75];
const TOL = 0.03;
const URL = "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/";

async function load(year: number): Promise<Feature[]> {
  const f = Bun.file(`${CACHE}hb_world_${year}.geojson`);
  if (!(await f.exists())) await Bun.write(f, await (await fetch(`${URL}world_${year}.geojson`)).text());
  return (await f.json()).features;
}

// dataset name -> entity id (unlisted names keep their own name; null-named fragments are dropped)
const RENAME: Record<number, Record<string, string>> = {
  1914: { "Russian Empire": "RUS", Finland: "RUS", Georgia: "RUS", Armenia: "RUS", Azerbaijan: "RUS", "German Empire": "GER", "Austro-Hungarian Empire": "AUH", "Ottoman Empire": "OTT", "United Kingdom of Great Britain and Ireland": "GBR", "Kingdom of Italy": "ITA", Algeria: "France" },
  1920: { USSR: "RUS", "White Russia": "RUS", "South Russia": "RUS", Germany: "GER", "East Prussia": "GER", "Ottoman Sultanate": "OTT", "United Kingdom of Great Britain and Ireland": "GBR", Italy: "ITA", Austria: "AUT", Hungary: "HUN" },
  1930: { "White Russia": "SOV", Georgia: "SOV", Armenia: "SOV", Azerbaijan: "SOV", Ukraine: "SOV", Germany: "GER", "East Prussia": "GER", "Republic of Turkey": "TUR", Turkey: "TUR", "United Kingdom of Great Britain and Ireland": "GBR", Italy: "ITA", Austria: "AUT", Hungary: "HUN", "Dodecanese Islands": "ITA" },
};

async function snapshot(year: number) {
  const by = new Map<string, Poly[]>();
  for (const f of await load(year)) {
    const name = f.properties.NAME;
    if (!name) continue;
    const id = RENAME[year][String(name)] ?? String(name);
    const p = polys([f.geometry], BB, TOL, 0.004);
    if (p.length) by.set(id, [...(by.get(id) ?? []), ...p]);
  }
  return by;
}

const s1914 = await snapshot(1914), s1920 = await snapshot(1920), s1923 = await snapshot(1930);
// Irish Free State (Dec 1922): cut from the UK by drawing it on top
const irl = (await ne("ne_50m_admin_0_countries")).features.find((f) => f.properties.ADM0_A3 === "IRL")!;
s1923.set("IRL", polys([irl.geometry], BB, TOL, 0.004));

const out = (m: Map<string, Poly[]>) => [...m.entries()].map(([id, p]) => ({ id, p }));
for (const [y, m] of [[1914, s1914], [1920, s1920], [1923, s1923]] as const) console.log(y, [...m.keys()].join(", "));
await writeJson("m04.json", { bbox: BB, y1914: out(s1914), y1920: out(s1920), y1923: out(s1923) });
