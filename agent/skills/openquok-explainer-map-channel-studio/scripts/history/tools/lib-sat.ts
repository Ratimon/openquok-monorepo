// Satellite basemap bakes for the satellite Shorts styles (m28-m32). Every pixel is public-domain NASA imagery fetched
// from NASA GIBS (WMS, EPSG:4326), regraded into our own look:
//   land  NASA Blue Marble Next Generation (MODIS, 500 m), or for close-ups the Landsat Global WELD annual composite
//         (30 m, NASA/USGS). Landsat detail is laid over Blue Marble colour (ratio detail transfer), which hides the
//         brightness seams between Landsat scenes while keeping the 30 m field/forest texture.
//   sea   drawn by us: a depth ramp + bathymetric relief from Terrain Tiles (ETOPO1/GEBCO via AWS Open Data).
//   coast the OSM land mask rendered by GIBS (© OpenStreetMap contributors, ODbL), sharpened with SRTM inside the
//         coastal band, so polders below sea level stay land.
// Output: public/sat/<name>.jpg, a plain lon/lat (equirectangular) raster over `bbox`; src/kit/satellite.tsx samples
// it by lon/lat in a WebGL orthographic globe. Fetches are cached under cache/sat.
import { mkdirSync } from "node:fs";
import { CACHE, ROOT, blur, demGrid, hillshade, type BBox, type Grid } from "./lib";

export const SAT = ROOT + "public/sat/";
const DIR = CACHE + "sat/";
mkdirSync(DIR, { recursive: true });
mkdirSync(SAT, { recursive: true });

const WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:4326&STYLES=";
export type Source = { layer: "bmng" } | { layer: "weld"; year: number };
const LAYERS = { bmng: "BlueMarble_NextGeneration", weld: "Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual", osm: "OSM_Land_Mask" };

const run = (args: string[]) => {
  const p = Bun.spawnSync(args, { stdout: "pipe", stderr: "pipe" });
  if (p.exitCode !== 0) throw new Error(`${args[0]} failed: ${p.stderr.toString()}`);
  return p.stdout;
};

/** One GIBS GetMap request, cached by its parameters. */
async function getMap(layer: string, bbox: BBox, w: number, h: number, fmt: "jpeg" | "png", time?: string): Promise<string> {
  const [W, S, E, N] = bbox;
  const key = `${layer}_${time ?? "x"}_${bbox.join("_")}_${w}x${h}.${fmt === "jpeg" ? "jpg" : "png"}`;
  const file = DIR + key;
  if (await Bun.file(file).exists()) return file;
  const url = `${WMS}&LAYERS=${layer}&FORMAT=image/${fmt}&BBOX=${S},${W},${N},${E}&WIDTH=${w}&HEIGHT=${h}${time ? `&TIME=${time}` : ""}`;
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url);
    const type = r.headers.get("content-type") ?? "";
    if (r.ok && type.startsWith("image/")) {
      await Bun.write(file, await r.arrayBuffer());
      console.log(`gibs ${layer}${time ? " " + time : ""} ${w}x${h}`);
      return file;
    }
    if (attempt > 3) throw new Error(`GIBS ${layer} ${r.status} ${type}: ${(await r.text()).slice(0, 300)}`);
    await Bun.sleep(1500 * (attempt + 1));
  }
}

/** RGB bytes (w*h*3) of a source over bbox. */
export async function imagery(src: Source, bbox: BBox, w: number, h: number): Promise<Uint8Array> {
  const file = await getMap(LAYERS[src.layer], bbox, w, h, "jpeg", src.layer === "weld" ? `${src.year}-12-01` : undefined);
  return new Uint8Array(run(["magick", file, "-depth", "8", "RGB:-"]));
}

/** OSM land mask 0..1 (w*h). */
export async function landMask(bbox: BBox, w: number, h: number): Promise<Float32Array> {
  const file = await getMap(LAYERS.osm, bbox, w, h, "png");
  const a = new Uint8Array(run(["magick", file, "-alpha", "extract", "-depth", "8", "GRAY:-"]));
  const m = new Float32Array(w * h);
  for (let i = 0; i < m.length; i++) m[i] = a[i] / 255;
  return m;
}

const hex = (s: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as [number, number, number];
/** Our sea: depth (m, positive down) -> RGB. Darker and greener than the classic Blue Marble bathymetry blue. */
const SEA: [number, [number, number, number]][] = ([
  [0, "#27716F"], [25, "#1F6369"], [120, "#195566"], [600, "#14465A"], [2500, "#0F344B"], [6000, "#0A2438"],
] as [number, string][]).map(([d, c]) => [d, hex(c)]);
function seaRGB(d: number): [number, number, number] {
  if (d <= SEA[0][0]) return SEA[0][1];
  for (let i = 1; i < SEA.length; i++)
    if (d <= SEA[i][0]) {
      const [d0, a] = SEA[i - 1], [d1, b] = SEA[i];
      const k = Math.log1p(d - d0) / Math.log1p(d1 - d0);
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
  return SEA[SEA.length - 1][1];
}

/** Separable box blur of one float channel (two passes = soft triangle kernel). */
function blurF(v: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return v;
  const g: Grid = { w, h, bbox: [0, 0, 1, 1], e: v };
  return blur(blur(g, r), r).e;
}

/** Terrain-tile zoom whose pixel is close to `mpp` metres at latitude `lat` (capped for tile count). */
const zoomFor = (mpp: number, lat: number, max = 11) => Math.max(3, Math.min(max, Math.round(Math.log2((40075016 * Math.cos((lat * Math.PI) / 180)) / (256 * mpp)))));

export type BakeOpts = {
  /** Land darkening (1 = untouched). */
  land?: number;
  /** Hillshade strength on land (0..1). */
  relief?: number;
  /** Relief exaggeration for the hillshade. */
  exag?: number;
  /** Max terrain-tile zoom. */
  zmax?: number;
};

/**
 * Bake public/sat/<name>.jpg over bbox, `w` px wide (height keeps square ground pixels at the mid latitude).
 * Returns the raster size for the style's satellite layer list.
 */
export async function bakeSat(name: string, bbox: BBox, w: number, src: Source, o: BakeOpts = {}) {
  const [W, S, E, N] = bbox;
  const lat0 = (S + N) / 2;
  const world = E - W >= 359;
  const h = world ? w / 2 : Math.round((w * (N - S)) / ((E - W) * Math.cos((lat0 * Math.PI) / 180)));
  const mpp = ((E - W) / w) * 111320 * Math.cos((lat0 * Math.PI) / 180);
  const t0 = performance.now();

  const base = await imagery({ layer: "bmng" }, bbox, w, h);
  const detail = src.layer === "weld" ? await imagery(src, bbox, w, h) : null;
  const mask = await landMask(bbox, w, h);
  // elevation on the same lon/lat grid (demGrid rows follow lat linearly; Mercator tiles stop at ±85°)
  const z = zoomFor(Math.max(mpp, 30), world ? 0 : lat0, o.zmax ?? 11);
  const demBox: BBox = [W, Math.max(S, -85), E, Math.min(N, 85)];
  const dem = await demGrid(demBox, z, Math.min(w, 4096), world ? 0 : lat0);
  // bathymetry is coarse (ETOPO1): smooth it hard so the sea has no terraces
  const demSea = blur(blur(dem, 3), 3);
  const shadeLand = hillshade(blur(dem, 1), 315, 42, o.exag ?? 1.6);
  const shadeSea = hillshade(demSea, 315, 42, (o.exag ?? 1.6) * 4);
  // lon/lat pixel -> DEM grid (bilinear)
  const at = (g: Float32Array, i: number, j: number) => {
    const lat = N - ((j + 0.5) / h) * (N - S);
    const x = ((i + 0.5) / w) * dem.w - 0.5;
    const y = ((demBox[3] - Math.min(demBox[3], Math.max(demBox[1], lat))) / (demBox[3] - demBox[1])) * dem.h - 0.5;
    const x0 = Math.max(0, Math.min(dem.w - 2, Math.floor(x))), y0 = Math.max(0, Math.min(dem.h - 2, Math.floor(y)));
    const fx = Math.min(1, Math.max(0, x - x0)), fy = Math.min(1, Math.max(0, y - y0));
    const k = y0 * dem.w + x0;
    return (g[k] * (1 - fx) + g[k + 1] * fx) * (1 - fy) + (g[k + dem.w] * (1 - fx) + g[k + dem.w + 1] * fx) * fy;
  };

  // land weight: the OSM mask (GIBS renders it at 250 m, so soften its blocky edge into a band) decided by SRTM
  // inside that band
  const maskS = blurF(mask, w, h, Math.max(1, Math.round(220 / mpp)));
  const land = new Float32Array(w * h);
  const depth = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i, m = maskS[k];
      depth[k] = Math.max(0, -at(demSea.e, i, j));
      land[k] = m > 0.97 || m < 0.03 ? m : at(dem.e, i, j) > 0.5 ? 0.88 + 0.12 * m : 0.12 * m;
    }
  const landS = blurF(land, w, h, 1);
  // coastal glow on the sea side (shallow-water halo)
  const glow = blurF(land, w, h, Math.max(2, Math.round(2500 / mpp)));

  // ratio detail transfer: Blue Marble low-pass colour x (Landsat / Landsat low-pass)
  let low: Float32Array[] | null = null, dlow: Float32Array[] | null = null;
  if (detail) {
    const r = Math.max(2, Math.round(1500 / mpp));
    const ch = (px: Uint8Array, c: number) => {
      const v = new Float32Array(w * h);
      for (let k = 0; k < v.length; k++) v[k] = px[k * 3 + c];
      return v;
    };
    low = [0, 1, 2].map((c) => blurF(ch(base, c), w, h, r));
    dlow = [0, 1, 2].map((c) => blurF(ch(detail, c), w, h, r));
  }

  const landK = o.land ?? 1, relief = o.relief ?? 0.3;
  const out = new Uint8Array(w * h * 3);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      const live = detail && low && dlow && detail[k * 3] + detail[k * 3 + 1] + detail[k * 3 + 2] > 12;
      // land colour
      let r: number, g: number, b: number;
      if (live) {
        const q = (c: number) => Math.min(1.9, Math.max(0.45, (detail[k * 3 + c] + 4) / (dlow![c][k] + 4)));
        r = low![0][k] * q(0); g = low![1][k] * q(1); b = low![2][k] * q(2);
      } else {
        r = base[k * 3]; g = base[k * 3 + 1]; b = base[k * 3 + 2];
      }
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      // more saturation, lifted midtones, soft hillshade
      const sat = 1.14;
      r = lum + (r - lum) * sat; g = lum + (g - lum) * sat; b = lum + (b - lum) * sat;
      r = 255 * Math.pow(Math.max(0, r) / 255, 0.9); g = 255 * Math.pow(Math.max(0, g) / 255, 0.9); b = 255 * Math.pow(Math.max(0, b) / 255, 0.9);
      const lk = landK * (1 - relief + relief * (0.55 + at(shadeLand, i, j) * 0.8));
      r *= lk; g *= lk; b *= lk;
      // sea colour: depth ramp, bathymetric relief, coastal glow, and (close-ups) the imagery's own wave texture
      const sc = seaRGB(depth[k]);
      let sk = 0.92 + 0.3 * (at(shadeSea, i, j) - 0.62) + 0.16 * Math.max(0, glow[k] - land[k]);
      if (live) {
        const L = detail[k * 3] + detail[k * 3 + 1] + detail[k * 3 + 2], Ll = dlow![0][k] + dlow![1][k] + dlow![2][k];
        sk *= Math.min(1.15, Math.max(0.88, (L + 6) / (Ll + 6)));
      }
      const a = landS[k];
      out[k * 3] = Math.max(0, Math.min(255, r * a + sc[0] * sk * (1 - a)));
      out[k * 3 + 1] = Math.max(0, Math.min(255, g * a + sc[1] * sk * (1 - a)));
      out[k * 3 + 2] = Math.max(0, Math.min(255, b * a + sc[2] * sk * (1 - a)));
    }
  const tmp = `${DIR}tmp-${name}.rgb`;
  await Bun.write(tmp, out);
  run(["magick", "-size", `${w}x${h}`, "-depth", "8", `RGB:${tmp}`, "-quality", "88", "-sampling-factor", "4:2:0", SAT + name + ".jpg"]);
  const kb = (Bun.file(SAT + name + ".jpg").size / 1024).toFixed(0);
  console.log(`wrote public/sat/${name}.jpg ${w}x${h} ${kb} KB (${Math.round(mpp)} m/px, dem z${z}) ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  // map-look data for the non-satellite looks (src/kit/skin.tsx): R = land 0..1, G = sqrt(elevation / 6000 m),
  // B = sqrt(depth / 6000 m). Same grid as the imagery; 4:4:4 so the channels never bleed into each other.
  const look = new Uint8Array(w * h * 3);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      look[k * 3] = Math.round(255 * Math.min(1, Math.max(0, landS[k])));
      look[k * 3 + 1] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, at(dem.e, i, j)) / 6000)));
      look[k * 3 + 2] = Math.round(255 * Math.sqrt(Math.min(1, depth[k] / 6000)));
    }
  await Bun.write(tmp, look);
  run(["magick", "-size", `${w}x${h}`, "-depth", "8", `RGB:${tmp}`, "-quality", "92", "-sampling-factor", "1x1", SAT + name + ".look.jpg"]);
  return { name, bbox, w, h };
}
