// Bake-time helpers: Natural Earth loading/clipping/simplifying and DEM rasters from Terrain Tiles.
// Everything here runs in Bun (bun tools/bake/mNN.ts); outputs land in public/geo/ for Remotion.
import { geoArea } from "d3-geo";
import { PNG } from "pngjs";

export const ROOT = new URL("..", import.meta.url).pathname;
/** Raw downloads and fetch caches live in cache/ next to this project (never commit or ship it): cache/src/ holds
 *  the raw sources a bake reads (Natural Earth GeoJSON, Overpass dumps); the bakes fill the rest of cache/ themselves. */
export const MEDIA = ROOT + "cache/";
export const SRC = MEDIA + "src/";
export const CACHE = MEDIA;
export const OUT = ROOT + "public/geo/";

export type Pt = [number, number];
export type BBox = [number, number, number, number]; // west, south, east, north
export type Ring = Pt[];
export type Poly = Ring[];

// ---------------------------------------------------------------- Natural Earth
// Natural Earth GeoJSON as shipped (property values are strings, numbers or null).
export type Props = Record<string, string | number | null>;
export type Geom =
  | { type: "Point"; coordinates: Pt }
  | { type: "LineString"; coordinates: Pt[] }
  | { type: "MultiLineString"; coordinates: Pt[][] }
  | { type: "Polygon"; coordinates: Poly }
  | { type: "MultiPolygon"; coordinates: Poly[] };
export type Feature = { properties: Props; geometry: Geom };
const neCache = new Map<string, { features: Feature[] }>();
/** Load a Natural Earth GeoJSON by base name, e.g. "ne_10m_land". */
export async function ne(name: string): Promise<{ features: Feature[] }> {
  if (!neCache.has(name)) neCache.set(name, await Bun.file(`${SRC}${name}.geojson`).json());
  return neCache.get(name)!;
}

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
export const round = (p: Pt): Pt => [r4(p[0]), r4(p[1])];

/** Douglas-Peucker on an open polyline (tolerance in degrees). */
export function dp(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3 || tol <= 0) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const st: [number, number][] = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop()!;
    let md = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) {
      const d = L === 0 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol && mi > 0) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
/** Simplify a closed ring (split in two halves so the closing point survives). */
export function dpRing(r: Ring, tol: number): Ring {
  if (r.length < 8) return r;
  const m = Math.floor(r.length / 2);
  const out = [...dp(r.slice(0, m + 1), tol).slice(0, -1), ...dp(r.slice(m), tol)];
  return out;
}

/** Sutherland-Hodgman clip of a ring against a lon/lat box. */
export function clipRing(ring: Ring, [w, s, e, n]: BBox): Ring {
  const edges: [(p: Pt) => boolean, (a: Pt, b: Pt) => Pt][] = [
    [(p) => p[0] >= w, (a, b) => [w, a[1] + ((b[1] - a[1]) * (w - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= e, (a, b) => [e, a[1] + ((b[1] - a[1]) * (e - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= s, (a, b) => [a[0] + ((b[0] - a[0]) * (s - a[1])) / (b[1] - a[1]), s]],
    [(p) => p[1] <= n, (a, b) => [a[0] + ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]), n]],
  ];
  let out = ring;
  for (const [inside, inter] of edges) {
    const inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
      if (inside(cur)) {
        if (!inside(prev)) out.push(inter(prev, cur));
        out.push(cur);
      } else if (inside(prev)) out.push(inter(prev, cur));
    }
    if (!out.length) break;
  }
  return out;
}

/** Clip a polyline to a box, splitting where it leaves. */
export function clipLine(line: Pt[], [w, s, e, n]: BBox): Pt[][] {
  const inside = (p: Pt) => p[0] >= w && p[0] <= e && p[1] >= s && p[1] <= n;
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (let i = 0; i < line.length; i++) {
    const p = line[i];
    if (inside(p)) {
      if (!cur.length && i > 0) cur.push(line[i - 1]);
      cur.push(p);
    } else if (cur.length) {
      cur.push(p);
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

const ringsOf = (g: Geom): Poly[] => (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []);
const linesOf = (g: Geom): Pt[][] => (g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : []);

const ringArea = (r: Ring) => {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a / 2);
};

/**
 * Clip + simplify polygons to bbox. Returns d3-geo ready MultiPolygon coordinates
 * (winding fixed so d3 never fills the complement). minArea in square degrees.
 */
export function polys(geoms: Geom[], bbox: BBox, tol: number, minArea = 0, holes = true): Poly[] {
  const out: Poly[] = [];
  for (const g of geoms) {
    for (const poly of ringsOf(g)) {
      const rings: Ring[] = [];
      for (let ri = 0; ri < poly.length; ri++) {
        if (ri > 0 && !holes) break;
        const c = clipRing(poly[ri], bbox);
        if (c.length < 3) continue;
        const sR = dpRing(c, tol).map(round);
        if (sR.length < 3 || ringArea(sR) < (ri === 0 ? minArea : minArea * 2 + 1e-9)) continue;
        if (ri > 0 && !rings.length) break;
        sR.push(sR[0]);
        rings.push(sR);
      }
      if (rings.length) out.push(fixWinding(rings));
    }
  }
  return out;
}

/** d3-geo wants clockwise exteriors (spherical). Flip if the polygon covers > hemisphere. */
export function fixWinding(rings: Ring[]): Ring[] {
  const area = geoArea({ type: "Polygon", coordinates: rings });
  if (area > 2 * Math.PI) return rings.map((r) => [...r].reverse());
  return rings;
}

/** Clip + simplify lines to bbox. */
export function lines(geoms: Geom[], bbox: BBox, tol: number, minLen = 0): Pt[][] {
  const out: Pt[][] = [];
  for (const g of geoms) {
    for (const l of linesOf(g)) {
      for (const seg of clipLine(l, bbox)) {
        const s = dp(seg, tol).map(round);
        let len = 0;
        for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
        if (s.length > 1 && len >= minLen) out.push(s);
      }
    }
  }
  return out;
}

/** Order + join line segments of one river into longest chains (end-to-start matching). */
export function chain(segs: Pt[][]): Pt[][] {
  const key = (p: Pt) => p[0].toFixed(3) + "," + p[1].toFixed(3);
  const rest = segs.map((s) => [...s]);
  const out: Pt[][] = [];
  while (rest.length) {
    let cur = rest.shift()!;
    let grown = true;
    while (grown) {
      grown = false;
      for (let i = 0; i < rest.length; i++) {
        const s = rest[i];
        if (key(s[0]) === key(cur[cur.length - 1])) cur = [...cur, ...s.slice(1)];
        else if (key(s[s.length - 1]) === key(cur[0])) cur = [...s, ...cur.slice(1)];
        else if (key(s[s.length - 1]) === key(cur[cur.length - 1])) cur = [...cur, ...[...s].reverse().slice(1)];
        else if (key(s[0]) === key(cur[0])) cur = [...[...s].reverse(), ...cur.slice(1)];
        else continue;
        rest.splice(i, 1);
        grown = true;
        break;
      }
    }
    out.push(cur);
  }
  return out;
}

export const bboxHit = (g: Geom, [w, s, e, n]: BBox) => {
  const pts: Pt[] = [];
  const walk = (c: unknown): void => {
    if (!Array.isArray(c)) return;
    if (typeof c[0] === "number") pts.push(c as Pt);
    else c.forEach(walk);
  };
  walk(g.coordinates);
  return pts.some(([x, y]) => x >= w && x <= e && y >= s && y <= n);
};

export async function writeJson(name: string, data: unknown) {
  const s = JSON.stringify(data);
  await Bun.write(OUT + name, s);
  console.log(`wrote public/geo/${name} ${(s.length / 1024).toFixed(0)} KB`);
}

// ---------------------------------------------------------------- DEM (Terrain Tiles, terrarium encoding)
// Source: Mapzen Terrain Tiles on AWS Open Data (SRTM, GMTED2010, ETOPO1 and others).
const TILE = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
type Tile = { w: number; h: number; e: Float32Array };

async function tile(z: number, x: number, y: number): Promise<Tile> {
  const n = 2 ** z;
  x = ((x % n) + n) % n;
  const path = `${CACHE}terrarium/${z}/${x}/${y}.png`;
  const f = Bun.file(path);
  let buf: Buffer;
  if (await f.exists()) buf = Buffer.from(await f.arrayBuffer());
  else {
    for (let attempt = 0; ; attempt++) {
      const r = await fetch(`${TILE}/${z}/${x}/${y}.png`);
      if (r.ok) {
        buf = Buffer.from(await r.arrayBuffer());
        break;
      }
      if (attempt > 3) throw new Error(`tile ${z}/${x}/${y}: ${r.status}`);
      await Bun.sleep(500 * (attempt + 1));
    }
    await Bun.write(path, buf);
  }
  const png = PNG.sync.read(buf);
  const e = new Float32Array(png.width * png.height);
  for (let i = 0; i < e.length; i++) e[i] = png.data[i * 4] * 256 + png.data[i * 4 + 1] + png.data[i * 4 + 2] / 256 - 32768;
  return { w: png.width, h: png.height, e };
}

export type Grid = { w: number; h: number; bbox: BBox; e: Float32Array };

/**
 * Elevation grid (metres, ocean negative) on a plate carree lattice over bbox.
 * Pixel aspect is chosen so the raster lines up with kit eqc(lat0) projection: width w, height from cos(lat0).
 */
export async function demGrid(bbox: BBox, z: number, w: number, lat0 = (bbox[1] + bbox[3]) / 2): Promise<Grid> {
  const [W, S, E, N] = bbox;
  const h = Math.round((w * (N - S)) / ((E - W) * Math.cos((lat0 * Math.PI) / 180)));
  const n = 2 ** z;
  const mx = (lon: number) => ((lon + 180) / 360) * n * 256;
  const my = (lat: number) => {
    const r = (lat * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n * 256;
  };
  const tx0 = Math.floor(mx(W) / 256), tx1 = Math.floor(mx(E) / 256);
  const ty0 = Math.floor(my(N) / 256), ty1 = Math.floor(my(S) / 256);
  const tiles = new Map<string, Tile>();
  const jobs: [number, number][] = [];
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) jobs.push([tx, ty]);
  console.log(`dem z${z} ${jobs.length} tiles -> ${w}x${h}`);
  for (let i = 0; i < jobs.length; i += 16) {
    await Promise.all(jobs.slice(i, i + 16).map(async ([tx, ty]) => tiles.set(`${tx},${ty}`, await tile(z, tx, ty))));
  }
  const at = (px: number, py: number) => {
    const tx = Math.floor(px / 256), ty = Math.floor(py / 256);
    const t = tiles.get(`${Math.min(tx1, Math.max(tx0, tx))},${Math.min(ty1, Math.max(ty0, ty))}`)!;
    const ix = Math.min(255, Math.max(0, Math.floor(px - tx * 256))), iy = Math.min(255, Math.max(0, Math.floor(py - ty * 256)));
    return t.e[iy * 256 + ix];
  };
  const e = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    const lat = N - ((j + 0.5) / h) * (N - S);
    const py = my(lat) - 0.5;
    for (let i = 0; i < w; i++) {
      const lon = W + ((i + 0.5) / w) * (E - W);
      const px = mx(lon) - 0.5;
      const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0;
      e[j * w + i] = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
    }
  }
  return { w, h, bbox, e };
}

/** Box blur (radius r cells), returns a new grid. Tames SRTM speckle in flat deltas. */
export function blur(g: Grid, r: number): Grid {
  const { w, h } = g;
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    let s = 0, c = 0;
    for (let i = -r; i < w; i++) {
      if (i + r < w) { s += g.e[j * w + i + r]; c++; }
      if (i - r - 1 >= 0) { s -= g.e[j * w + i - r - 1]; c--; }
      if (i >= 0) tmp[j * w + i] = s / c;
    }
  }
  for (let i = 0; i < w; i++) {
    let s = 0, c = 0;
    for (let j = -r; j < h; j++) {
      if (j + r < h) { s += tmp[(j + r) * w + i]; c++; }
      if (j - r - 1 >= 0) { s -= tmp[(j - r - 1) * w + i]; c--; }
      if (j >= 0) out[j * w + i] = s / c;
    }
  }
  return { ...g, e: out };
}

/** Lambertian hillshade 0..1. az/alt in degrees (az from north, clockwise). exag multiplies relief. */
export function hillshade(g: Grid, az = 315, alt = 45, exag = 1): Float32Array {
  const { w, h, bbox } = g;
  const lat0 = ((bbox[1] + bbox[3]) / 2) * (Math.PI / 180);
  const dx = (((bbox[2] - bbox[0]) / w) * 111320 * Math.cos(lat0));
  const dy = ((bbox[3] - bbox[1]) / h) * 110540;
  const zen = ((90 - alt) * Math.PI) / 180, azr = ((360 - az + 90) * Math.PI) / 180;
  const out = new Float32Array(w * h);
  const E = (i: number, j: number) => g.e[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const dzdx = ((E(i + 1, j - 1) + 2 * E(i + 1, j) + E(i + 1, j + 1) - (E(i - 1, j - 1) + 2 * E(i - 1, j) + E(i - 1, j + 1))) / (8 * dx)) * exag;
      const dzdy = ((E(i - 1, j + 1) + 2 * E(i, j + 1) + E(i + 1, j + 1) - (E(i - 1, j - 1) + 2 * E(i, j - 1) + E(i + 1, j - 1))) / (8 * dy)) * exag;
      const slope = Math.atan(Math.hypot(dzdx, dzdy));
      const aspect = Math.atan2(dzdy, -dzdx);
      const v = Math.cos(zen) * Math.cos(slope) + Math.sin(zen) * Math.sin(slope) * Math.cos(azr - aspect);
      out[j * w + i] = Math.max(0, v);
    }
  return out;
}

export type RGBA = [number, number, number, number];
/**
 * Write a raster to public/geo/<name>. `.jpg` = opaque JPEG (q86, alpha dropped); `.png` = RGBA PNG,
 * quantised to 256 colours when `quantize` is set (keeps alpha, ~5-10x smaller for smooth relief).
 */
export async function writePng(name: string, w: number, h: number, px: (i: number, j: number) => RGBA, quantize = false) {
  const png = new PNG({ width: w, height: h });
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const c = px(i, j), k = (j * w + i) * 4;
      png.data[k] = c[0]; png.data[k + 1] = c[1]; png.data[k + 2] = c[2]; png.data[k + 3] = c[3];
    }
  const buf = PNG.sync.write(png, { colorType: 6 });
  const jpg = name.endsWith(".jpg");
  if (!jpg && !quantize) await Bun.write(OUT + name, buf);
  else {
    const tmp = `${CACHE}tmp-${name}.png`;
    await Bun.write(tmp, buf);
    const args = jpg ? [tmp, "-background", "black", "-flatten", "-quality", "86", OUT + name] : [tmp, "-colors", "256", `PNG8:${OUT + name}`];
    const p = Bun.spawnSync(["magick", ...args]);
    if (p.exitCode !== 0) throw new Error(`magick failed for ${name}: ${p.stderr.toString()}`);
  }
  console.log(`wrote public/geo/${name} ${w}x${h} ${(Bun.file(OUT + name).size / 1024).toFixed(0)} KB`);
}

/** Piecewise-linear colour ramp over elevation stops. */
export function ramp(stops: [number, string][]): (v: number) => [number, number, number] {
  const cs = stops.map(([v, hex]) => [v, parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
  return (v: number) => {
    if (v <= cs[0][0]) return [cs[0][1], cs[0][2], cs[0][3]];
    for (let i = 1; i < cs.length; i++)
      if (v <= cs[i][0]) {
        const k = (v - cs[i - 1][0]) / (cs[i][0] - cs[i - 1][0]);
        return [0, 1, 2].map((c) => Math.round(cs[i - 1][c + 1] + (cs[i][c + 1] - cs[i - 1][c + 1]) * k)) as [number, number, number];
      }
    const l = cs[cs.length - 1];
    return [l[1], l[2], l[3]];
  };
}

/** Downsample a grid to a coarse lattice (mean), for contours / blocks shipped as JSON. */
export function coarse(g: Grid, w: number): { w: number; h: number; bbox: BBox; v: number[] } {
  const h = Math.round((w * g.h) / g.w);
  const v: number[] = [];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x0 = Math.floor((i * g.w) / w), x1 = Math.floor(((i + 1) * g.w) / w);
      const y0 = Math.floor((j * g.h) / h), y1 = Math.floor(((j + 1) * g.h) / h);
      let s = 0, c = 0;
      for (let y = y0; y < Math.max(y1, y0 + 1); y++) for (let x = x0; x < Math.max(x1, x0 + 1); x++) { s += g.e[y * g.w + x]; c++; }
      v.push(Math.round(s / c));
    }
  return { w, h, bbox: g.bbox, v };
}

/** Grid lattice coords -> lon/lat (cell centres). */
export const gridLL = (g: { w: number; h: number; bbox: BBox }, x: number, y: number): Pt => [
  g.bbox[0] + (x / g.w) * (g.bbox[2] - g.bbox[0]),
  g.bbox[3] - (y / g.h) * (g.bbox[3] - g.bbox[1]),
];
