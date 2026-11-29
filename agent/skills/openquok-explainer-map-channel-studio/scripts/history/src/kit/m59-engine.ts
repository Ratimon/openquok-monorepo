// m59 day engine. public/geo/m59.json holds, for every 0.05° lattice cell, the fractional war days on which it changes
// hands (tools/bake/m59.ts). For a day D each cell gets a signed time margin g = ±(days to its nearest change), positive
// = German-held; g is continuous in space and time, so one d3-contour at 0 gives the occupied area and the front for
// any fractional day, and a token slot's own g says whether it just flipped (and how long ago).
import { contours } from "d3-contour";
import type { GeoProjection } from "d3-geo";
import geo from "../../public/geo/m59.json";

export const GW = geo.gw, GH = geo.gh, STEP = geo.step;
export const BB = geo.bbox as [number, number, number, number];
const N = GW * GH;
const KX = Math.cos((geo.lat0 * Math.PI) / 180);
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const CLS = bytes(geo.cls); // 0 sea, 1 France, 2 Germany, 3 other land
const INIT = bytes(geo.init);
const FIRST = new Uint16Array(bytes(geo.first).buffer);
const EXTRA = new Map<number, number[]>((geo.extra as number[][]).map(([k, ...ts]) => [k, ts.map((x) => x / 20)]));
/** France dilated by one cell: front segments outside it (sea, neutral land, deep Germany) are not a front. */
const NEAR_FR = new Uint8Array(N);
for (let k = 0; k < N; k++) {
  if (CLS[k] !== 1) continue;
  const x = k % GW, y = (k - x) / GW;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < GW && y + dy >= 0 && y + dy < GH) NEAR_FR[(y + dy) * GW + x + dx] = 1;
}
const FR_W = (() => {
  let s = 0;
  for (let k = 0; k < N; k++) if (CLS[k] === 1) s += Math.cos((BB[3] - (Math.floor(k / GW) + 0.5) * STEP) * (Math.PI / 180));
  return s;
})();

const BIG = 40;
export type Day = {
  D: number;
  g: Float64Array;
  /** Occupied area (lattice units, rings closed) and the front as open polylines (lattice units). */
  zone: number[][][][];
  front: [number, number][][];
  /** Share of France (by area) German-held. */
  occ: number;
  /** Distance (degrees of latitude) and direction from a lon/lat point to the nearest front point. */
  near: (lon: number, lat: number) => { d: number; vx: number; vy: number };
  /** Signed time margin at a lon/lat point (bilinear). */
  at: (lon: number, lat: number) => number;
};

let memo: Day | null = null;
/** Everything the scene needs for war day D (memoised for the frame). */
export function dayState(D: number): Day {
  if (memo && memo.D === D) return memo;
  const g = new Float64Array(N);
  let occW = 0;
  for (let k = 0; k < N; k++) {
    const f = FIRST[k];
    if (f === 65535) {
      g[k] = INIT[k] ? BIG : -BIG;
    } else {
      let st = INIT[k];
      let best = Math.abs(D - f / 20);
      if (D >= f / 20) st = 1 - st;
      const ex = EXTRA.get(k);
      if (ex)
        for (const t of ex) {
          best = Math.min(best, Math.abs(D - t));
          if (D >= t) st = 1 - st;
        }
      g[k] = st ? Math.min(best, BIG) : -Math.min(best, BIG);
    }
    if (CLS[k] === 1 && g[k] > 0) occW += Math.cos((BB[3] - (Math.floor(k / GW) + 0.5) * STEP) * (Math.PI / 180));
  }
  const mp = contours().size([GW, GH]).contour(g as unknown as number[], 0);
  const zone = mp.coordinates as number[][][][];
  // front: contour edges inside (dilated) France, chained into polylines
  const front: [number, number][][] = [];
  for (const poly of zone)
    for (const ring of poly) {
      let cur: [number, number][] = [];
      for (let i = 1; i < ring.length; i++) {
        const a = ring[i - 1], b = ring[i];
        const cx = Math.floor((a[0] + b[0]) / 2), cy = Math.floor((a[1] + b[1]) / 2);
        const keep = cx >= 0 && cy >= 0 && cx < GW && cy < GH && NEAR_FR[cy * GW + cx] === 1;
        if (keep) {
          if (!cur.length) cur.push([a[0], a[1]]);
          cur.push([b[0], b[1]]);
        } else if (cur.length) {
          front.push(cur);
          cur = [];
        }
      }
      if (cur.length) front.push(cur);
    }
  // segment bins (degrees: x scaled by cos(lat0)) for nearest-front queries
  const BIN = 0.3;
  const bins = new Map<number, number[]>();
  const segs: number[] = [];
  for (const l of front)
    for (let i = 1; i < l.length; i++) {
      const ax = l[i - 1][0] * STEP * KX, ay = l[i - 1][1] * STEP, bx = l[i][0] * STEP * KX, by = l[i][1] * STEP;
      const s = segs.length / 4;
      segs.push(ax, ay, bx, by);
      const key = Math.floor((ax + bx) / 2 / BIN) * 1000 + Math.floor((ay + by) / 2 / BIN);
      const arr = bins.get(key);
      if (arr) arr.push(s);
      else bins.set(key, [s]);
    }
  const near = (lon: number, lat: number) => {
    const px = (lon - BB[0]) * KX, py = BB[3] - lat;
    const bx = Math.floor(px / BIN), by = Math.floor(py / BIN);
    let d2 = Infinity, vx = 0, vy = 0;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const arr = bins.get((bx + i) * 1000 + by + j);
        if (!arr) continue;
        for (const s of arr) {
          const ax = segs[s * 4], ay = segs[s * 4 + 1], ex = segs[s * 4 + 2] - ax, ey = segs[s * 4 + 3] - ay;
          const L = ex * ex + ey * ey;
          const u = L > 0 ? Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / L)) : 0;
          const qx = ax + u * ex - px, qy = ay + u * ey - py;
          const dd = qx * qx + qy * qy;
          if (dd < d2) (d2 = dd), (vx = qx / KX), (vy = -qy);
        }
      }
    return { d: Math.sqrt(d2), vx, vy };
  };
  const at = (lon: number, lat: number) => {
    const fx = (lon - BB[0]) / STEP - 0.5, fy = (BB[3] - lat) / STEP - 0.5;
    const x0 = Math.max(0, Math.min(GW - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(GH - 2, Math.floor(fy)));
    const tx = Math.min(1, Math.max(0, fx - x0)), ty = Math.min(1, Math.max(0, fy - y0));
    const k = y0 * GW + x0;
    return (g[k] * (1 - tx) + g[k + 1] * tx) * (1 - ty) + (g[k + GW] * (1 - tx) + g[k + GW + 1] * tx) * ty;
  };
  memo = { D, g, zone, front, occ: occW / FR_W, near, at };
  return memo;
}

/** Plane-space SVG path for lattice-unit rings / polylines (eqc is affine in lon/lat). */
export function latticePath(proj: GeoProjection, parts: number[][][], close: boolean) {
  const o = proj([BB[0], BB[3]]) as [number, number];
  const e = proj([BB[0] + STEP, BB[3] - STEP]) as [number, number];
  const sx = e[0] - o[0], sy = e[1] - o[1];
  let d = "";
  for (const r of parts) {
    if (r.length < 2) continue;
    d += "M" + r.map((p) => `${(o[0] + p[0] * sx).toFixed(1)} ${(o[1] + p[1] * sy).toFixed(1)}`).join("L") + (close ? "Z" : "");
  }
  return d;
}

/** Days since the lattice cell under a lon/lat point last changed hands (Infinity if never), and who holds it now. */
export function lastFlip(lon: number, lat: number, D: number) {
  const x = Math.max(0, Math.min(GW - 1, Math.floor((lon - BB[0]) / STEP))), y = Math.max(0, Math.min(GH - 1, Math.floor((BB[3] - lat) / STEP)));
  const k = y * GW + x;
  let st = INIT[k], last = -Infinity;
  if (FIRST[k] !== 65535)
    for (const t of [FIRST[k] / 20, ...(EXTRA.get(k) ?? [])])
      if (t <= D) (st = 1 - st), (last = t);
  return { age: D - last, de: st === 1 };
}

/** Token slots: [lon, lat, seed]. */
export const SLOTS = geo.slots as [number, number, number][];
