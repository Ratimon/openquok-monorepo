// Slice A bake helpers (m02-m07): raster masks from polygons, line rasterising, distance fields.
import type { BBox, Poly, Pt } from "./lib";

export type Lattice = { w: number; h: number; bbox: BBox };

/** Lon/lat -> fractional pixel on a plate carree lattice over bbox (pixel centres at +0.5). */
const toPx = (g: Lattice, [lon, lat]: Pt): Pt => [((lon - g.bbox[0]) / (g.bbox[2] - g.bbox[0])) * g.w, ((g.bbox[3] - lat) / (g.bbox[3] - g.bbox[1])) * g.h];

/** 1 where a pixel centre lies inside any polygon (even-odd per polygon, holes respected). */
export function maskPolys(g: Lattice, ps: Poly[]): Uint8Array {
  const m = new Uint8Array(g.w * g.h);
  for (const poly of ps) {
    const rings = poly.map((r) => r.map((p) => toPx(g, p)));
    let y0 = Infinity, y1 = -Infinity;
    for (const r of rings) for (const p of r) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let j = Math.max(0, Math.floor(y0)); j <= Math.min(g.h - 1, Math.ceil(y1)); j++) {
      const y = j + 0.5;
      const xs: number[] = [];
      for (const r of rings)
        for (let i = 0; i < r.length; i++) {
          const a = r[i], b = r[(i + 1) % r.length];
          if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil(xs[k] - 0.5)), i1 = Math.min(g.w - 1, Math.floor(xs[k + 1] - 0.5));
        for (let i = i0; i <= i1; i++) m[j * g.w + i] ^= 1;
      }
    }
  }
  return m;
}

/** Point-in-polygons test in lon/lat (even-odd per polygon). */
export function inPolys(ps: Poly[], [x, y]: Pt): boolean {
  for (const poly of ps) {
    let inside = false;
    for (const r of poly)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi, yi] = r[i], [xj, yj] = r[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
    if (inside) return true;
  }
  return false;
}

/**
 * Euclidean-ish distance (pixels, 8-neighbour chamfer) from every pixel to the nearest line pixel,
 * plus the id of that nearest seed (index into the returned seed list, which follows line order).
 */
export function lineField(g: Lattice, ls: Pt[][]) {
  const N = g.w * g.h;
  const dist = new Float32Array(N).fill(Infinity);
  const near = new Int32Array(N).fill(-1);
  const seeds: number[] = [];
  for (const l of ls)
    for (let i = 1; i < l.length; i++) {
      const a = toPx(g, l[i - 1]), b = toPx(g, l[i]);
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
      for (let s = 0; s <= n; s++) {
        const x = Math.floor(a[0] + ((b[0] - a[0]) * s) / n), y = Math.floor(a[1] + ((b[1] - a[1]) * s) / n);
        if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
        const k = y * g.w + x;
        if (dist[k] !== 0) { dist[k] = 0; near[k] = k; seeds.push(k); }
      }
    }
  // two-pass chamfer (3-4 weights / 3) propagating the nearest seed pixel
  const D1 = 1, D2 = Math.SQRT2;
  const relax = (k: number, k2: number, d: number) => {
    if (dist[k2] + d < dist[k]) { dist[k] = dist[k2] + d; near[k] = near[k2]; }
  };
  for (let j = 0; j < g.h; j++)
    for (let i = 0; i < g.w; i++) {
      const k = j * g.w + i;
      if (i > 0) relax(k, k - 1, D1);
      if (j > 0) {
        relax(k, k - g.w, D1);
        if (i > 0) relax(k, k - g.w - 1, D2);
        if (i < g.w - 1) relax(k, k - g.w + 1, D2);
      }
    }
  for (let j = g.h - 1; j >= 0; j--)
    for (let i = g.w - 1; i >= 0; i--) {
      const k = j * g.w + i;
      if (i < g.w - 1) relax(k, k + 1, D1);
      if (j < g.h - 1) {
        relax(k, k + g.w, D1);
        if (i < g.w - 1) relax(k, k + g.w + 1, D2);
        if (i > 0) relax(k, k + g.w - 1, D2);
      }
    }
  return { dist, near };
}

/** Smooth value noise 0..1 (seeded), for organic tint variation in bakes. */
export function noise2(x: number, y: number, seed = 1) {
  const h = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}

/** Fractal value noise 0..1. */
export const fbm = (x: number, y: number, oct = 4, seed = 1) => {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) { s += noise2(x * f, y * f, seed + o) * a; n += a; a *= 0.5; f *= 2; }
  return s / n;
};
