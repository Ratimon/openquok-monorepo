// Bake-time geo helpers (Bun only; never imported by scenes). Every download is cached under <project>/cache/cinema3d/,
// so a second bake of the same place needs no network. Sources and licences: board.ts NOTICES.
//   Copernicus DEM GLO-30   AWS Open Data COG, read by window (only the bytes of the box)
//   Terrain Tiles           terrarium PNG tiles, land + bathymetry
//   NASA GIBS               Blue Marble Next Generation, WMS PNG on a lon/lat grid
//   OpenStreetMap           natural=coastline ways through Overpass (3 mirrors, polite back-off)
//   Natural Earth           ne_10m_land GeoJSON (downloaded once)
import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fromUrl } from "geotiff";
import { PNG } from "pngjs";
import type { BBox, Frame, LL } from "./board";

export const ROOT = process.cwd() + "/";
export const CACHE = ROOT + "cache/cinema3d/";
const ensureDir = (f: string) => mkdirSync(dirname(f), { recursive: true });

/** A regular grid over a lon/lat box in the km frame: cell centres, row 0 = south (texture v = 0). */
export type Grid = { bbox: BBox; nx: number; ny: number; x0: number; x1: number; n0: number; n1: number; dx: number; dn: number; f: Frame };
export function makeGrid(f: Frame, bbox: BBox, cellKm: number): Grid {
  const [x0, n0] = f.toXN(bbox[0], bbox[1]);
  const [x1, n1] = f.toXN(bbox[2], bbox[3]);
  const nx = Math.round((x1 - x0) / cellKm), ny = Math.round((n1 - n0) / cellKm);
  return { bbox, nx, ny, x0, x1, n0, n1, dx: (x1 - x0) / nx, dn: (n1 - n0) / ny, f };
}
/** lon/lat of the centre of cell (i, j). */
export const cellLL = (g: Grid, i: number, j: number) => g.f.toLL(g.x0 + (i + 0.5) * g.dx, g.n0 + (j + 0.5) * g.dn);

/** Bilinear sample of a w x h float field at fractional cell coordinates (clamped). */
export function bilinear(a: Float32Array, w: number, h: number, fx: number, fy: number) {
  fx = Math.min(w - 1.0001, Math.max(0, fx));
  fy = Math.min(h - 1.0001, Math.max(0, fy));
  const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const i = y0 * w + x0;
  return (a[i] * (1 - tx) + a[i + 1] * tx) * (1 - ty) + (a[i + w] * (1 - tx) + a[i + w + 1] * tx) * ty;
}

async function fetchRetry(url: string, init: RequestInit | undefined, what: string, ok: (r: Response) => boolean = (r) => r.ok) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, init).catch((e: unknown) => e as Error);
    if (!(r instanceof Error) && ok(r)) return r;
    const why = r instanceof Error ? r.message : `HTTP ${r.status}`;
    if ((!(r instanceof Error) && r.status === 429) || attempt >= 3) throw new Error(`${what}: ${why} (${url.slice(0, 160)})`);
    await Bun.sleep(1500 * (attempt + 1));
  }
}

// ---------------------------------------------------------------- Copernicus DEM GLO-30 (AWS open data, COG)
const copUrl = (lat: number, lon: number) => {
  const ns = `${lat >= 0 ? "N" : "S"}${String(Math.abs(lat)).padStart(2, "0")}_00`;
  const ew = `${lon >= 0 ? "E" : "W"}${String(Math.abs(lon)).padStart(3, "0")}_00`;
  const id = `Copernicus_DSM_COG_10_${ns}_${ew}_DEM`;
  return `https://copernicus-dem-30m.s3.amazonaws.com/${id}/${id}.tif`;
};
type Raster = { w: number; h: number; west: number; south: number; east: number; north: number; v: Float32Array };
/** The window of one 1x1 degree GLO-30 tile that covers bbox (cached as raw float32). Open-ocean tiles do not exist:
 *  they read as sea level. */
async function copWindow(tlat: number, tlon: number, b: BBox): Promise<Raster | null> {
  const W = Math.max(b[0], tlon), E = Math.min(b[2], tlon + 1), S = Math.max(b[1], tlat), N = Math.min(b[3], tlat + 1);
  const key = `${CACHE}cop/${tlat}_${tlon}_${W}_${S}_${E}_${N}`;
  if (existsSync(key + ".none")) return null;
  if (existsSync(key + ".json")) {
    const m = await Bun.file(key + ".json").json();
    return { ...m, v: new Float32Array(await Bun.file(key + ".f32").arrayBuffer()) };
  }
  const url = copUrl(tlat, tlon);
  const head = await fetch(url, { method: "HEAD" });
  if (head.status === 404 || head.status === 403) {
    ensureDir(key);
    await Bun.write(key + ".none", url);
    console.log(`copernicus ${url.split("/").pop()}: no tile (open sea)`);
    return null;
  }
  const tiff = await fromUrl(url);
  const img = await tiff.getImage();
  const [west, south, east, north] = img.getBoundingBox();
  const IW = img.getWidth(), IH = img.getHeight();
  const px = (lon: number) => ((lon - west) / (east - west)) * IW;
  const py = (lat: number) => ((north - lat) / (north - south)) * IH;
  const win = [Math.max(0, Math.floor(px(W)) - 2), Math.max(0, Math.floor(py(N)) - 2), Math.min(IW, Math.ceil(px(E)) + 2), Math.min(IH, Math.ceil(py(S)) + 2)];
  const [raw] = (await img.readRasters({ window: win })) as unknown as Float32Array[];
  const r: Raster = {
    w: win[2] - win[0],
    h: win[3] - win[1],
    west: west + (win[0] / IW) * (east - west),
    east: west + (win[2] / IW) * (east - west),
    north: north - (win[1] / IH) * (north - south),
    south: north - (win[3] / IH) * (north - south),
    v: Float32Array.from(raw),
  };
  ensureDir(key);
  await Bun.write(key + ".f32", r.v);
  await Bun.write(key + ".json", JSON.stringify({ ...r, v: undefined, url }));
  console.log(`copernicus ${url.split("/").pop()} window ${r.w}x${r.h}`);
  return r;
}
/** GLO-30 heights (m) on grid g from every 1-degree tile the box touches (sea = 0 in GLO-30). `covered` = 1 where a
 *  tile exists: open-ocean tiles do not exist, and a few land tiles are not public (GLO-30 Public), so the bake fills
 *  uncovered land from Terrain Tiles. */
export async function copernicusGrid(g: Grid): Promise<{ h: Float32Array; covered: Uint8Array }> {
  const rasters: Raster[] = [];
  for (let la = Math.floor(g.bbox[1]); la < g.bbox[3]; la++)
    for (let lo = Math.floor(g.bbox[0]); lo < g.bbox[2]; lo++) {
      const r = await copWindow(la, lo, g.bbox);
      if (r) rasters.push(r);
    }
  const h = new Float32Array(g.nx * g.ny), covered = new Uint8Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++)
    for (let i = 0; i < g.nx; i++) {
      const [lon, lat] = cellLL(g, i, j);
      const r = rasters.find((q) => lon >= q.west && lon < q.east && lat >= q.south && lat < q.north);
      if (!r) continue;
      const fx = ((lon - r.west) / (r.east - r.west)) * r.w - 0.5, fy = ((r.north - lat) / (r.north - r.south)) * r.h - 0.5;
      h[j * g.nx + i] = bilinear(r.v, r.w, r.h, fx, fy);
      covered[j * g.nx + i] = 1;
    }
  return { h, covered };
}

// ---------------------------------------------------------------- Terrain Tiles (terrarium, AWS open data)
const TILE = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
async function terrTile(z: number, x: number, y: number): Promise<Float32Array> {
  const path = `${CACHE}terrarium/${z}/${x}/${y}.png`;
  let buf: Buffer;
  if (existsSync(path)) buf = Buffer.from(await Bun.file(path).arrayBuffer());
  else {
    buf = Buffer.from(await (await fetchRetry(`${TILE}/${z}/${x}/${y}.png`, undefined, `terrarium ${z}/${x}/${y}`)).arrayBuffer());
    ensureDir(path);
    await Bun.write(path, buf);
  }
  const png = PNG.sync.read(buf);
  const e = new Float32Array(256 * 256);
  for (let i = 0; i < e.length; i++) e[i] = png.data[i * 4] * 256 + png.data[i * 4 + 1] + png.data[i * 4 + 2] / 256 - 32768;
  return e;
}
/** Terrarium elevation (m, sea negative) on grid g at zoom z (at most 16 requests at once). */
export async function terrariumGrid(g: Grid, z: number): Promise<Float32Array> {
  const n = 2 ** z;
  const mx = (lon: number) => ((lon + 180) / 360) * n * 256;
  const my = (lat: number) => {
    const r = (lat * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n * 256;
  };
  const tx0 = Math.floor(mx(g.bbox[0]) / 256), tx1 = Math.floor(mx(g.bbox[2]) / 256);
  const ty0 = Math.floor(my(g.bbox[3]) / 256), ty1 = Math.floor(my(g.bbox[1]) / 256);
  const tiles = new Map<string, Float32Array>();
  const jobs: [number, number][] = [];
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) jobs.push([tx, ty]);
  for (let k = 0; k < jobs.length; k += 16) await Promise.all(jobs.slice(k, k + 16).map(async ([tx, ty]) => tiles.set(`${tx},${ty}`, await terrTile(z, tx, ty))));
  console.log(`terrarium z${z}: ${jobs.length} tiles`);
  const at = (px: number, py: number) => {
    const tx = Math.min(tx1, Math.max(tx0, Math.floor(px / 256))), ty = Math.min(ty1, Math.max(ty0, Math.floor(py / 256)));
    const t = tiles.get(`${tx},${ty}`)!;
    const ix = Math.min(255, Math.max(0, Math.floor(px - tx * 256))), iy = Math.min(255, Math.max(0, Math.floor(py - ty * 256)));
    return t[iy * 256 + ix];
  };
  const out = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++)
    for (let i = 0; i < g.nx; i++) {
      const [lon, lat] = cellLL(g, i, j);
      const px = mx(lon) - 0.5, py = my(lat) - 0.5;
      const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0;
      out[j * g.nx + i] = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
    }
  return out;
}

// ---------------------------------------------------------------- NASA GIBS (WMS 1.3.0, EPSG:4326)
const WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:4326&STYLES=";
/** RGB floats 0..1 (3 planes, row 0 = north) of NASA Blue Marble Next Generation over a box, w x h pixels. */
export async function blueMarble(b: BBox, w: number, h: number): Promise<Float32Array[]> {
  const file = `${CACHE}gibs/bmng_${b.join("_")}_${w}x${h}.png`;
  if (!existsSync(file)) {
    // WMS 1.3.0 EPSG:4326 wants the box as south, west, north, east
    const url = `${WMS}&LAYERS=BlueMarble_NextGeneration&FORMAT=image/png&BBOX=${b[1]},${b[0]},${b[3]},${b[2]}&WIDTH=${w}&HEIGHT=${h}`;
    const r = await fetchRetry(url, undefined, "GIBS BlueMarble_NextGeneration", (x) => x.ok && (x.headers.get("content-type") ?? "").startsWith("image/"));
    ensureDir(file);
    await Bun.write(file, await r.arrayBuffer());
    console.log(`gibs BlueMarble_NextGeneration ${w}x${h}`);
  }
  const png = PNG.sync.read(Buffer.from(await Bun.file(file).arrayBuffer()));
  return [0, 1, 2].map((c) => {
    const a = new Float32Array(png.width * png.height);
    for (let k = 0; k < a.length; k++) a[k] = png.data[k * 4 + c] / 255;
    return a;
  });
}

// ---------------------------------------------------------------- OpenStreetMap coastline (Overpass)
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
/** natural=coastline ways touching the box, as lon/lat polylines (land on the left of the way direction). */
export async function osmCoastline(b: BBox): Promise<{ ways: LL[][]; osmBase?: string }> {
  const file = `${CACHE}osm/coastline_${b.join("_")}.json`;
  if (!existsSync(file)) {
    const q = `[out:json][timeout:120];way["natural"="coastline"](${b[1]},${b[0]},${b[3]},${b[2]});out geom;`;
    let json: { elements: { geometry?: { lat: number; lon: number }[] }[]; osm3s?: { timestamp_osm_base?: string } } | undefined;
    let last = "";
    for (let attempt = 0; attempt < 6 && !json; attempt++) {
      const url = OVERPASS[attempt % OVERPASS.length];
      try {
        const res = await fetch(url, { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": "openquok-explainer-map-channel-studio cinema3d bake" } });
        if (res.ok) json = await res.json();
        else last = `${url} ${res.status}`;
      } catch (e) {
        last = `${url}: ${e}`;
      }
      if (!json) await Bun.sleep(5000 * 2 ** Math.floor(attempt / OVERPASS.length));
    }
    if (!json) throw new Error(`Overpass failed: ${last}`);
    ensureDir(file);
    await Bun.write(file, JSON.stringify({ osmBase: json.osm3s?.timestamp_osm_base, ways: json.elements.map((e) => (e.geometry ?? []).map((p) => [p.lon, p.lat])) }));
    console.log(`overpass coastline: ${json.elements.length} ways`);
  }
  return Bun.file(file).json();
}

// ---------------------------------------------------------------- Natural Earth 10m land
const NE_LAND = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson";
type Ring = LL[];
/** Natural Earth 10m land polygons (outer + holes) whose box hits bbox. */
export async function neLand(b: BBox): Promise<Ring[][]> {
  const file = `${CACHE}ne/ne_10m_land.geojson`;
  if (!existsSync(file)) {
    const r = await fetchRetry(NE_LAND, undefined, "Natural Earth ne_10m_land");
    ensureDir(file);
    await Bun.write(file, await r.arrayBuffer());
  }
  const j = (await Bun.file(file).json()) as { features: { geometry: { type: string; coordinates: unknown } }[] };
  const out: Ring[][] = [];
  for (const f of j.features) {
    const polys = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) as Ring[][];
    for (const p of polys) {
      let w = 180, e = -180, s = 90, n = -90;
      for (const [x, y] of p[0]) (w = Math.min(w, x)), (e = Math.max(e, x)), (s = Math.min(s, y)), (n = Math.max(n, y));
      if (e >= b[0] && w <= b[2] && n >= b[1] && s <= b[3]) out.push(p);
    }
  }
  return out;
}

// ---------------------------------------------------------------- raster ops
/** Even-odd scanline fill of polygons (lon/lat rings) into a coverage mask on grid g, ss x ss supersampled. */
export function rasterPolys(g: Grid, polys: Ring[][], ss = 3): Float32Array {
  const W = g.nx * ss, H = g.ny * ss;
  const hit = new Uint8Array(W * H);
  const fx = (lon: number) => ((g.f.toXN(lon, g.f.LAT0)[0] - g.x0) / g.dx) * ss;
  const fy = (lat: number) => ((g.f.toXN(g.f.LON0, lat)[1] - g.n0) / g.dn) * ss;
  const xs: number[] = [];
  for (const p of polys) {
    const rings = p.map((r) => r.map(([lo, la]) => [fx(lo), fy(la)] as [number, number]));
    let ymin = Infinity, ymax = -Infinity;
    for (const r of rings) for (const [, y] of r) (ymin = Math.min(ymin, y)), (ymax = Math.max(ymax, y));
    for (let row = Math.max(0, Math.floor(ymin)); row <= Math.min(H - 1, Math.ceil(ymax)); row++) {
      const yc = row + 0.5;
      xs.length = 0;
      for (const r of rings)
        for (let k = 0; k < r.length - 1; k++) {
          const [x1, y1] = r[k], [x2, y2] = r[k + 1];
          if (y1 <= yc !== y2 <= yc) xs.push(x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1));
        }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
        for (let c = a; c <= b; c++) hit[row * W + c] ^= 1;
      }
    }
  }
  return downsample(hit, W, H, ss);
}

/** Box-average an ss-supersampled 0/1 mask down to coverage 0..1. */
export function downsample(m: Uint8Array, W: number, H: number, ss: number): Float32Array {
  const w = W / ss, h = H / ss;
  const out = new Float32Array(w * h);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) out[Math.floor(j / ss) * w + Math.floor(i / ss)] += m[j * W + i];
  for (let k = 0; k < out.length; k++) out[k] /= ss * ss;
  return out;
}

/** Land mask from coastline polylines: draw them, flood-fill the sea from seed points (4-connected), rest = land.
 *  Seeds must sit in open water; a coastline gap lets the flood run inland (the bake reports the land share). */
export function coastMask(g: Grid, lines: LL[][], seaSeeds: LL[], ss = 2): Uint8Array {
  const W = g.nx * ss, H = g.ny * ss;
  const st = new Uint8Array(W * H); // 0 unknown, 1 wall, 2 sea
  const px = (lon: number, lat: number): [number, number] => {
    const [x, n] = g.f.toXN(lon, lat);
    return [((x - g.x0) / g.dx) * ss, ((n - g.n0) / g.dn) * ss];
  };
  for (const l of lines)
    for (let k = 0; k < l.length - 1; k++) {
      const [ax, ay] = px(...l[k]), [bx, by] = px(...l[k + 1]);
      const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2) + 1;
      for (let s = 0; s <= steps; s++) {
        const x = Math.floor(ax + ((bx - ax) * s) / steps), y = Math.floor(ay + ((by - ay) * s) / steps);
        if (x >= 0 && y >= 0 && x < W && y < H) st[y * W + x] = 1;
      }
    }
  const stack = new Int32Array(W * H);
  let top = 0;
  for (const [lon, lat] of seaSeeds) {
    const [x, y] = px(lon, lat).map(Math.floor);
    if (x < 0 || y < 0 || x >= W || y >= H) throw new Error(`sea seed ${lon},${lat} is outside close.bbox`);
    if (st[y * W + x] === 0) {
      st[y * W + x] = 2;
      stack[top++] = y * W + x;
    }
  }
  while (top > 0) {
    const k = stack[--top];
    const x = k % W, y = (k - x) / W;
    if (x > 0 && st[k - 1] === 0) (st[k - 1] = 2), (stack[top++] = k - 1);
    if (x < W - 1 && st[k + 1] === 0) (st[k + 1] = 2), (stack[top++] = k + 1);
    if (y > 0 && st[k - W] === 0) (st[k - W] = 2), (stack[top++] = k - W);
    if (y < H - 1 && st[k + W] === 0) (st[k + W] = 2), (stack[top++] = k + W);
  }
  const land = new Uint8Array(W * H);
  for (let k = 0; k < land.length; k++) land[k] = st[k] === 2 ? 0 : 1;
  return land;
}

/** Exact Euclidean distance (in cells) to the nearest cell where `inside` is false (Felzenszwalb & Huttenlocher). */
export function edt(inside: (k: number) => boolean, w: number, h: number): Float32Array {
  const INF = 1e20;
  const f = new Float64Array(Math.max(w, h));
  const d = new Float64Array(Math.max(w, h));
  const v = new Int32Array(Math.max(w, h));
  const z = new Float64Array(Math.max(w, h) + 1);
  const grid = new Float64Array(w * h);
  for (let k = 0; k < w * h; k++) grid[k] = inside(k) ? INF : 0;
  const pass = (n: number) => {
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  };
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    pass(h);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    pass(w);
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
  }
  const out = new Float32Array(w * h);
  for (let k = 0; k < w * h; k++) out[k] = Math.sqrt(grid[k]);
  return out;
}

/** Separable box blur, radius r cells (edge-clamped average). */
export function boxBlur(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    let s = 0, c = 0;
    for (let i = -r; i < w; i++) {
      if (i + r < w) (s += a[j * w + i + r]), c++;
      if (i - r - 1 >= 0) (s -= a[j * w + i - r - 1]), c--;
      if (i >= 0) tmp[j * w + i] = s / c;
    }
  }
  for (let i = 0; i < w; i++) {
    let s = 0, c = 0;
    for (let j = -r; j < h; j++) {
      if (j + r < h) (s += tmp[(j + r) * w + i]), c++;
      if (j - r - 1 >= 0) (s -= tmp[(j - r - 1) * w + i]), c--;
      if (j >= 0) out[j * w + i] = s / c;
    }
  }
  return out;
}

/** Separable min filter, radius r cells (strips roofs and tree crowns from a surface model). */
export function minFilter(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let m = Infinity;
      for (let k = Math.max(0, i - r); k <= Math.min(w - 1, i + r); k++) m = Math.min(m, a[j * w + k]);
      tmp[j * w + i] = m;
    }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let m = Infinity;
      for (let k = Math.max(0, j - r); k <= Math.min(h - 1, j + r); k++) m = Math.min(m, tmp[k * w + i]);
      out[j * w + i] = m;
    }
  return out;
}

/** PNG of a field (row 0 of the data = south, so rows are flipped to put north up). */
export async function writePng(file: string, w: number, h: number, px: (i: number, j: number) => [number, number, number]) {
  const png = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [r, g, b] = px(x, h - 1 - y);
      const o = (y * w + x) * 4;
      png.data[o] = r;
      png.data[o + 1] = g;
      png.data[o + 2] = b;
      png.data[o + 3] = 255;
    }
  ensureDir(file);
  await Bun.write(file, PNG.sync.write(png));
}
