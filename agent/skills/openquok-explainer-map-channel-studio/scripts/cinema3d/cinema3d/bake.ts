// Terrain bake for one storyboard:  bun cinema3d/bake.ts <storyboard.json>
// Two nested height fields in the storyboard's local km frame (board.ts frameOf):
//   wide   close's surroundings at about 0.8 km: Terrain Tiles land + bathymetry, Natural Earth 10m coastline
//   close  the subject at 30 m: Copernicus GLO-30 with roofs and tree crowns filtered out, the OpenStreetMap coastline
//          (flood-filled from close.seaSeeds; thin modern piers and moles removed by an opening of close.openM metres),
//          Terrain Tiles seabed
// Heights are "display heights": metres x an exaggeration field (exaggeration[0] over the close box, rising to [1]
// 150 km away), so the baked sun shadows stay valid. Per field: <f>_h.bin (half float metres), <f>_aux.bin (RGBA8: soft
// sun shadow, ambient occlusion, vegetation from NASA Blue Marble, signed coast distance); wide_col.bin (Blue Marble
// RGBA8). Also terrain.json, credits.json (licence notices of exactly what was used, the date, the OSM data age), the
// land mask for units.ts (cache) and QA previews: out/cinema3d/<id>/qa/{preview_close,preview_wide,coast-check}.png.
import { mkdirSync } from "node:fs";
import { DataUtils } from "three";
import { NOTICES, SCREEN_CREDIT, dataDir, frameOf, sunOf, validate, type Storyboard } from "./board";
import {
  CACHE,
  ROOT,
  bilinear,
  blueMarble,
  boxBlur,
  cellLL,
  coastMask,
  copernicusGrid,
  downsample,
  edt,
  makeGrid,
  minFilter,
  neLand,
  osmCoastline,
  rasterPolys,
  terrariumGrid,
  writePng,
  type Grid,
} from "./geo";

const file = Bun.argv[2];
if (!file) throw new Error("usage: bun cinema3d/bake.ts <storyboard.json>");
const b = validate((await Bun.file(file).json()) as Storyboard);
const F = frameOf(b.origin);
const DATA = `${ROOT}public/${dataDir(b.id)}`;
const QA = `${ROOT}out/cinema3d/${b.id}/qa/`;
const PRIV = `${CACHE}${b.id}/`;
for (const d of [DATA, QA, PRIV]) mkdirSync(d, { recursive: true });
const SUN = sunOf(b);
const [EX_NEAR, EX_FAR] = b.exaggeration ?? [1.25, 2.0];
const close = makeGrid(F, b.close.bbox, (b.close.cellM ?? 30) / 1000);
const wide = makeGrid(F, b.wide.bbox, b.wide.cellKm ?? 0.8);
const SD_CLOSE = 4; // metres per code step in aux.a (close)
const SD_WIDE = 0.08; // km per code step in aux.a (wide)
const t00 = performance.now();
const lap = (s: string) => console.log(`${s} ${((performance.now() - t00) / 1000).toFixed(1)}s`);
console.log(`${b.id}: close ${close.nx}x${close.ny} (${(close.dx * 1000).toFixed(0)} m), wide ${wide.nx}x${wide.ny}, sun az ${SUN.az.toFixed(1)} el ${SUN.el.toFixed(1)}`);
if (SUN.el < 1) console.warn(`warning: the sun is ${SUN.el.toFixed(1)} degrees high (night or twilight); terrain shadows will cover almost everything`);

const smooth = (a: number, c: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (c - a)));
  return k * k * (3 - 2 * k);
};
const exagAt = (x: number, n: number) => {
  const dx = Math.max(close.x0 - x, 0, x - close.x1), dn = Math.max(close.n0 - n, 0, n - close.n1);
  return EX_NEAR + (EX_FAR - EX_NEAR) * smooth(15, 150, Math.hypot(dx, dn));
};

// ---------------------------------------------------------------- close field
const osm = await osmCoastline(b.close.bbox);
const ss = 2;
const land2 = coastMask(close, osm.ways, b.close.seaSeeds, ss);
lap("coast mask");
{
  // opening (erode, then dilate) removes land thinner than 2 x openM: piers, moles, breakwaters
  const W = close.nx * ss, H = close.ny * ss;
  const r = (b.close.openM ?? 45) / ((close.dx * 1000) / ss);
  if (r > 0.5) {
    const dSea = edt((k) => land2[k] === 1, W, H);
    const core = new Uint8Array(W * H);
    for (let k = 0; k < core.length; k++) core[k] = dSea[k] > r ? 1 : 0;
    const back = edt((k) => core[k] === 0, W, H);
    for (let k = 0; k < land2.length; k++) land2[k] = back[k] <= r + 0.2 ? 1 : 0;
  }
}
lap("opening");
const landC = downsample(land2, close.nx * ss, close.ny * ss, ss);
const NC = close.nx * close.ny;
let landShare = 0;
for (const v of landC) landShare += v;
landShare /= NC;
if (landShare > 0.97) throw new Error(`close field is ${(landShare * 100).toFixed(0)} % land: a sea seed is on land or the coastline leaks; move close.seaSeeds into open water`);
const sdC = new Float32Array(NC); // signed coast distance, km (+ land)
{
  const dToSea = edt((k) => landC[k] >= 0.5, close.nx, close.ny);
  const dToLand = edt((k) => landC[k] < 0.5, close.nx, close.ny);
  for (let k = 0; k < NC; k++) sdC[k] = (landC[k] >= 0.5 ? dToSea[k] - 0.5 : -(dToLand[k] - 0.5)) * close.dx;
}
const cop = await copernicusGrid(close);
lap("copernicus");
// GLO-30 is a surface model: a 2-cell min filter + mean removes roofs and tree crowns
const bare = boxBlur(minFilter(cop.h, close.nx, close.ny, 2), close.nx, close.ny, 1);
const bathyC = await terrariumGrid(close, 10);
lap("bathymetry");
let filled = 0;
const hC = new Float32Array(NC); // metres, real
for (let k = 0; k < NC; k++) {
  const sd = sdC[k];
  // land without a public GLO-30 tile: Terrain Tiles height instead (coarser, and said in the bake log)
  if (sd > 0 && !cop.covered[k]) (bare[k] = Math.max(bathyC[k], 1)), filled++;
  if (sd > 0) hC[k] = Math.max(bare[k], Math.min(0.8 + 25 * sd, 3));
  else hC[k] = -Math.min(2 + 80 * -sd, Math.max(-bathyC[k], 3));
}

// ---------------------------------------------------------------- wide field
const NW = wide.nx * wide.ny;
const neW = await neLand(b.wide.bbox);
const landW = rasterPolys(wide, neW, 3);
lap("natural earth");
const sdW = new Float32Array(NW);
{
  const dToSea = edt((k) => landW[k] >= 0.5, wide.nx, wide.ny);
  const dToLand = edt((k) => landW[k] < 0.5, wide.nx, wide.ny);
  for (let k = 0; k < NW; k++) sdW[k] = (landW[k] >= 0.5 ? dToSea[k] - 0.5 : -(dToLand[k] - 0.5)) * wide.dx;
}
const zWide = Math.min(10, Math.max(5, Math.round(Math.log2((40075 * Math.cos((F.LAT0 * Math.PI) / 180)) / (256 * wide.dx)))));
const demW = await terrariumGrid(wide, zWide);
lap("terrarium wide");
const hW = new Float32Array(NW);
for (let k = 0; k < NW; k++) {
  const sd = sdW[k];
  hW[k] = sd > 0 ? Math.max(demW[k], Math.min(2 + 15 * sd, 8)) : -Math.min(5 + 40 * -sd, Math.max(-demW[k], 5));
}

// ---------------------------------------------------------------- display heights (exaggerated)
const gx = (g: Grid, i: number) => g.x0 + (i + 0.5) * g.dx;
const gn = (g: Grid, j: number) => g.n0 + (j + 0.5) * g.dn;
const dispC = new Float32Array(NC), dispW = new Float32Array(NW);
for (let j = 0; j < close.ny; j++) for (let i = 0; i < close.nx; i++) dispC[j * close.nx + i] = hC[j * close.nx + i] * (hC[j * close.nx + i] > 0 ? exagAt(gx(close, i), gn(close, j)) : 1);
for (let j = 0; j < wide.ny; j++) for (let i = 0; i < wide.nx; i++) dispW[j * wide.nx + i] = hW[j * wide.nx + i] * (hW[j * wide.nx + i] > 0 ? exagAt(gx(wide, i), gn(wide, j)) : 1);
const heightAt = (x: number, n: number) => {
  const fx = (x - close.x0) / close.dx - 0.5, fy = (n - close.n0) / close.dn - 0.5;
  if (fx >= 0 && fy >= 0 && fx < close.nx - 1 && fy < close.ny - 1) return bilinear(dispC, close.nx, close.ny, fx, fy);
  return bilinear(dispW, wide.nx, wide.ny, (x - wide.x0) / wide.dx - 0.5, (n - wide.n0) / wide.dn - 0.5);
};

// ---------------------------------------------------------------- soft sun shadow (height-field ray march)
const sx = Math.sin((SUN.az * Math.PI) / 180), sn = Math.cos((SUN.az * Math.PI) / 180), tanEl = Math.tan((Math.max(SUN.el, 0.5) * Math.PI) / 180);
const K = 1 / Math.tan((1.6 * Math.PI) / 180); // penumbra: 1.6 degrees of soft edge
function shadowField(g: Grid, disp: Float32Array, maxKm: number, hMax: number) {
  const out = new Float32Array(g.nx * g.ny);
  const step0 = g.dx * 0.7;
  for (let j = 0; j < g.ny; j++)
    for (let i = 0; i < g.nx; i++) {
      const x = gx(g, i), n = gn(g, j);
      const h0 = Math.max(disp[j * g.nx + i], 0) + 3;
      let res = 1;
      for (let t = step0; t < maxKm; t += Math.max(step0, t * 0.035)) {
        const ray = h0 + t * 1000 * tanEl;
        if (ray > hMax) break;
        const d = ray - heightAt(x + sx * t, n + sn * t);
        res = Math.min(res, (K * d) / (t * 1000));
        if (res <= 0) break;
      }
      out[j * g.nx + i] = Math.max(0, res);
    }
  return out;
}
let hMaxC = 0, hMaxW = 0;
for (const v of dispC) hMaxC = Math.max(hMaxC, v);
for (const v of dispW) hMaxW = Math.max(hMaxW, v);
const shC = shadowField(close, dispC, 45, Math.max(hMaxC, 2500) + 50);
lap("close shadow");
const shW = shadowField(wide, dispW, 90, hMaxW + 50);
lap("wide shadow");

// ---------------------------------------------------------------- ambient occlusion (concavity at two scales)
function aoField(g: Grid, disp: Float32Array, r1: number, s1: number, r2: number, s2: number) {
  const b1 = boxBlur(disp, g.nx, g.ny, r1), b2 = boxBlur(disp, g.nx, g.ny, r2);
  const out = new Float32Array(g.nx * g.ny);
  for (let k = 0; k < out.length; k++) {
    const c = 0.55 * Math.tanh((b1[k] - Math.max(disp[k], 0)) / s1) + 0.45 * Math.tanh((b2[k] - Math.max(disp[k], 0)) / s2);
    out[k] = Math.min(1, Math.max(0, 0.82 - 0.6 * c));
  }
  return out;
}
const aoC = aoField(close, dispC, 4, 25, 20, 90);
const aoW = aoField(wide, dispW, 2, 120, 8, 400);
lap("ao");

// ---------------------------------------------------------------- vegetation + colour from NASA Blue Marble NG
async function bmngOn(g: Grid, w: number) {
  const box = g.bbox;
  const h = Math.round((w * (box[3] - box[1])) / (box[2] - box[0]));
  const ch = await blueMarble(box, w, h);
  const veg = new Float32Array(g.nx * g.ny), col = new Uint8Array(g.nx * g.ny * 4);
  for (let j = 0; j < g.ny; j++)
    for (let i = 0; i < g.nx; i++) {
      const [lon, lat] = cellLL(g, i, j);
      const fx = ((lon - box[0]) / (box[2] - box[0])) * w - 0.5, fy = ((box[3] - lat) / (box[3] - box[1])) * h - 0.5;
      const [r, gg, bl] = ch.map((a) => bilinear(a, w, h, fx, fy));
      const vari = (gg - r) / Math.max(0.02, gg + r - bl);
      const k = j * g.nx + i;
      veg[k] = smooth(-0.12, 0.18, vari) * smooth(0.75, 0.25, r + gg + bl); // green and not bright
      col[k * 4] = r * 255;
      col[k * 4 + 1] = gg * 255;
      col[k * 4 + 2] = bl * 255;
      col[k * 4 + 3] = 255;
    }
  return { veg, col };
}
const bmC = await bmngOn(close, 1024);
const bmW = await bmngOn(wide, Math.min(4096, Math.max(1024, wide.nx * 2)));
lap("blue marble");

// ---------------------------------------------------------------- write
async function writeField(name: string, g: Grid, disp: Float32Array, sh: Float32Array, ao: Float32Array, veg: Float32Array, sd: Float32Array, sdScale: number) {
  const n = g.nx * g.ny;
  const half = new Uint16Array(n);
  for (let k = 0; k < n; k++) half[k] = DataUtils.toHalfFloat(disp[k]);
  const aux = new Uint8Array(n * 4);
  for (let k = 0; k < n; k++) {
    aux[k * 4] = Math.round(Math.min(1, sh[k]) * 255);
    aux[k * 4 + 1] = Math.round(ao[k] * 255);
    aux[k * 4 + 2] = Math.round(veg[k] * 255);
    aux[k * 4 + 3] = Math.round(Math.min(255, Math.max(0, 128 + sd[k] / sdScale)));
  }
  await Bun.write(`${DATA}${name}_h.bin`, half);
  await Bun.write(`${DATA}${name}_aux.bin`, aux);
  await writePng(`${QA}preview_${name}.png`, g.nx, g.ny, (i, j) => {
    const k = j * g.nx + i;
    if (disp[k] <= 0) {
      const d = Math.min(1, -disp[k] / 400);
      return [20 + 40 * (1 - d), 60 + 80 * (1 - d), 100 + 60 * (1 - d)];
    }
    const s = 0.35 + 0.65 * sh[k] * ao[k];
    return [(150 - 70 * veg[k]) * s, (130 - 20 * veg[k]) * s, (95 - 40 * veg[k]) * s].map((v) => Math.min(255, v * 1.6)) as [number, number, number];
  });
}
await writeField("close", close, dispC, shC, aoC, bmC.veg, sdC.map((v) => v * 1000), SD_CLOSE);
await writeField("wide", wide, dispW, shW, aoW, bmW.veg, sdW, SD_WIDE);
await Bun.write(`${DATA}wide_col.bin`, bmW.col);
// the close land coverage is reused by units.ts to keep ships on water and armies on land
await Bun.write(`${PRIV}close_land.f32`, landC);
const field = (g: Grid, sdScale: number) => ({ nx: g.nx, ny: g.ny, x0: g.x0, x1: g.x1, n0: g.n0, n1: g.n1, sdScale, box: g.bbox });
await Bun.write(`${DATA}terrain.json`, JSON.stringify({ sun: SUN, close: field(close, SD_CLOSE), wide: field(wide, SD_WIDE), hMax: Math.max(hMaxC, hMaxW) }, null, 1));

// credits: the licence notice of every source this bake used, written for the description and DATA.md
const accessed = new Date().toISOString().slice(0, 10);
const credits = {
  screen: SCREEN_CREDIT,
  description: [
    `Terrain: Copernicus DEM GLO-30, ${NOTICES.copernicus}. Copernicus DEM was accessed on ${accessed} from https://registry.opendata.aws/copernicus-dem`,
    `Seabed and regional relief: ${NOTICES.terrarium}`,
    `Coastline: ${NOTICES.osm}${osm.osmBase ? ` (data as of ${osm.osmBase.slice(0, 10)})` : ""}; regional coastline: ${NOTICES.naturalEarth}`,
    `Colour and vegetation: ${NOTICES.gibs}`,
  ],
  accessed,
};
await Bun.write(`${DATA}credits.json`, JSON.stringify(credits, null, 1));

// geography check: OSM land (fill) against Natural Earth 10m (red outline) over the close box
{
  const neC = rasterPolys(close, neW, 1);
  const w = Math.min(1400, close.nx), h = Math.round((w * close.ny) / close.nx);
  await writePng(`${QA}coast-check.png`, w, h, (i, j) => {
    const ci = Math.floor((i / w) * close.nx), cj = Math.floor((j / h) * close.ny);
    const k = cj * close.nx + ci;
    const edge = neC[k] >= 0.5 && (neC[k - 1] < 0.5 || neC[k + 1] < 0.5 || neC[k - close.nx] < 0.5 || neC[k + close.nx] < 0.5);
    if (edge) return [230, 40, 40];
    return landC[k] >= 0.5 ? [205, 195, 170] : [28, 58, 92];
  });
}
if (filled) console.warn(`Copernicus GLO-30 has no public tile under ${((filled / NC) * 100).toFixed(1)} % of the close box (land): filled from Terrain Tiles; credit Terrain Tiles for that relief`);
console.log(`land ${(landShare * 100).toFixed(1)} % of the close box; max display height ${hMaxC.toFixed(0)} / ${hMaxW.toFixed(0)} m; terrarium wide z${zWide}`);
console.log(`wrote ${DATA} and ${QA}{preview_close,preview_wide,coast-check}.png`);
lap("done");
