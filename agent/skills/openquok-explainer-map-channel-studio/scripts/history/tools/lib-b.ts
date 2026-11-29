// Slice B bake helpers (m08-m14): ESRI shapefile reader (HydroSHEDS), contour polygons from DEM grids,
// point-in-polygon. Runs in Bun only.
import { contours } from "d3-contour";
import { CACHE, type Grid, type Pt } from "./lib";

export const CACHE_B = CACHE + "b/";

export type DbfField = { name: string; type: string; len: number; dec: number; off: number };
export type DbfTable = { n: number; fields: DbfField[]; get(i: number, name: string): string | number };

/** Read a dBASE III table (attributes of a shapefile). Values are parsed lazily per record. */
export async function readDbf(path: string): Promise<DbfTable> {
  const buf = Buffer.from(await Bun.file(path).arrayBuffer());
  const n = buf.readUInt32LE(4), hlen = buf.readUInt16LE(8), rlen = buf.readUInt16LE(10);
  const fields: DbfField[] = [];
  let off = 1;
  for (let p = 32; buf[p] !== 0x0d; p += 32) {
    const name = buf.toString("latin1", p, p + 11).replace(/\0.*$/, "");
    const f = { name, type: String.fromCharCode(buf[p + 11]), len: buf[p + 16], dec: buf[p + 17], off };
    fields.push(f);
    off += f.len;
  }
  const byName = new Map(fields.map((f) => [f.name, f]));
  return {
    n,
    fields,
    get(i, name) {
      const f = byName.get(name);
      if (!f) throw new Error(`dbf: no field ${name}`);
      const s = buf.toString("latin1", hlen + i * rlen + f.off, hlen + i * rlen + f.off + f.len).trim();
      return f.type === "N" || f.type === "F" ? Number(s) : s;
    },
  };
}

/** Read polyline (3) / polygon (5) shapes: each record is a list of parts (lon/lat rings or lines). */
export async function readShp(path: string): Promise<Pt[][][]> {
  const buf = Buffer.from(await Bun.file(path).arrayBuffer());
  const out: Pt[][][] = [];
  let p = 100;
  while (p < buf.length) {
    const clen = buf.readInt32BE(p + 4) * 2;
    const c = p + 8;
    const type = buf.readInt32LE(c);
    if (type === 3 || type === 5) {
      const nParts = buf.readInt32LE(c + 36), nPts = buf.readInt32LE(c + 40);
      const parts: number[] = [];
      for (let k = 0; k < nParts; k++) parts.push(buf.readInt32LE(c + 44 + k * 4));
      const pb = c + 44 + nParts * 4;
      const rec: Pt[][] = [];
      for (let k = 0; k < nParts; k++) {
        const a = parts[k], b = k + 1 < nParts ? parts[k + 1] : nPts;
        const line: Pt[] = [];
        for (let q = a; q < b; q++) line.push([buf.readDoubleLE(pb + q * 16), buf.readDoubleLE(pb + q * 16 + 8)]);
        rec.push(line);
      }
      out.push(rec);
    } else out.push([]);
    p = c + clen;
  }
  return out;
}

/** Parse only the given record indices of a polyline/polygon shapefile, located through its .shx index. */
export async function readShpAt(shpPath: string, indices: number[]): Promise<Map<number, Pt[][]>> {
  const shx = Buffer.from(await Bun.file(shpPath.replace(/\.shp$/, ".shx")).arrayBuffer());
  const buf = Buffer.from(await Bun.file(shpPath).arrayBuffer());
  const out = new Map<number, Pt[][]>();
  for (const i of indices) {
    const c = shx.readInt32BE(100 + i * 8) * 2 + 8;
    if (buf.readInt32LE(c) === 0) continue;
    const nParts = buf.readInt32LE(c + 36), nPts = buf.readInt32LE(c + 40);
    const pb = c + 44 + nParts * 4;
    const rec: Pt[][] = [];
    for (let k = 0; k < nParts; k++) {
      const a = buf.readInt32LE(c + 44 + k * 4), b = k + 1 < nParts ? buf.readInt32LE(c + 48 + k * 4) : nPts;
      const line: Pt[] = [];
      for (let q = a; q < b; q++) line.push([buf.readDoubleLE(pb + q * 16), buf.readDoubleLE(pb + q * 16 + 8)]);
      rec.push(line);
    }
    out.set(i, rec);
  }
  return out;
}

/**
 * Filled contour bands of a DEM grid as lon/lat MultiPolygons (d3-contour on the raster lattice, then
 * mapped to the grid bbox). Each entry holds the area at or above `threshold` metres.
 */
export function bands(g: Grid, thresholds: number[], round = 4): { v: number; p: Pt[][][] }[] {
  const [W, S, E, N] = g.bbox;
  const k = 10 ** round;
  const map = ([x, y]: number[]): Pt => [Math.round((W + (x / g.w) * (E - W)) * k) / k, Math.round((N - (y / g.h) * (N - S)) * k) / k];
  return contours()
    .size([g.w, g.h])
    .thresholds(thresholds)(Array.from(g.e))
    .map((c) => ({ v: c.value, p: c.coordinates.map((poly) => poly.map((ring) => ring.map(map))) }));
}

/** Ray-casting point in ring test (lon/lat, planar). */
export function inRing([x, y]: Pt, r: Pt[]) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Point inside a polygon list (outer ring minus holes). */
export const inPolys = (p: Pt, polys: Pt[][][]) => polys.some((poly) => inRing(p, poly[0]) && !poly.slice(1).some((h) => inRing(p, h)));
