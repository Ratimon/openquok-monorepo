// m60 History HUD Map (history UI map): Nine Armies War BE 2328 demo geometry.
//   realms     historical-basemaps world_1783 (A. Ourednik, GPL-3.0), saved as cache/hb_world_1783.geojson
//              (https://github.com/aourednik/historical-basemaps): "Burma", and "Arakan" kept apart (annexed by Konbaung in
//              1784-1785, so the scene can recolour it on the spoken year); "Rattanakosin Kingdom" = siam; Cambodia, Đại Việt, Cochin China, Malaya and the
//              Qing Empire as neighbours. Approximate on screen ("approximate borders").
//   land       Natural Earth 10m land (public domain), clipped to the story box.
//   rivers     Natural Earth 10m rivers_lake_centerlines: Ayeyarwady (Irrawaddy), Salween, Sittaung, Chindwin, Chao
//              Phraya, Ping, Yom, Nan, Mae Klong, Mekong.
//   imagery    satellite patch "m60-mainland" (NASA Blue Marble NG via GIBS, public domain) under the existing
//              "thailand" and "m41-phuket" patches; bun tools/bake/m60.ts --sat re-bakes it.
// Places, army routes and fronts are data in src/kit/m60-data.ts (sources: src/kit/m60-research.md).
// Usage: bun tools/bake/m60.ts [--sat]
import { SAT_PATCHES } from "../../src/kit/sat-patches";
import { bakeSat } from "../lib-sat";
import { CACHE, lines, ne, polys, writeJson, type BBox, type Feature } from "../lib";

const BOX: BBox = [86, 2, 114, 30];

const hb = (await Bun.file(CACHE + "hb_world_1783.geojson").json()) as { features: Feature[] };
const realm = (names: string[], tol = 0.02) => {
  const f = hb.features.filter((x) => names.includes(String(x.properties.NAME)));
  if (f.length !== names.length) throw new Error(`historical-basemaps 1783: found ${f.map((x) => x.properties.NAME).join(",")} of ${names.join(",")}`);
  return polys(f.map((x) => x.geometry), BOX, tol, 0.01);
};
const realms = {
  burma: realm(["Burma"]),
  arakan: realm(["Arakan"]),
  siam: realm(["Rattanakosin Kingdom"]),
  cambodia: realm(["Cambodia"]),
  vietnam: realm(["Đại Việt", "Cochin China"]),
  malaya: realm(["Malaya"]),
  qing: realm(["Qing Empire"], 0.05),
};

const land = polys((await ne("ne_10m_land")).features.map((f) => f.geometry), BOX, 0.015, 0.004);

const RIVERS = ["Ayeyarwady", "Irrawaddy Delta", "Salween", "Sittong", "Chindwin", "Chao Phraya", "Ping", "Yom", "Nan", "Mae Klong", "Mekong"];
const rv = (await ne("ne_10m_rivers_lake_centerlines")).features.filter((f) => RIVERS.includes(String(f.properties.name)));
const rivers = lines(rv.map((f) => f.geometry), BOX, 0.01, 0.2);

const n = (p: unknown) => JSON.stringify(p).match(/\],\[/g)?.length ?? 0;
console.log(Object.entries(realms).map(([k, v]) => `${k} ${v.length} polys ${n(v)} pts`).join(" · "), `· land ${n(land)} pts · rivers ${rivers.length} lines`);
await writeJson("m60.json", { box: BOX, realms, land, rivers });

if (process.argv.includes("--sat")) {
  const box: BBox = [86, 2, 114, 30];
  if (JSON.stringify(SAT_PATCHES["m60-mainland"]) !== JSON.stringify(box)) throw new Error("SAT_PATCHES m60-mainland differs from the bake box");
  await bakeSat("m60-mainland", box, 3072, { layer: "bmng" }, { zmax: 8, exag: 3 });
}
