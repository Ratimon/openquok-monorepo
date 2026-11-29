// m52 border morph engine. Polities live on a lon/lat lattice of zones (public/geo/m52.json: each cell holds a zone,
// each epoch maps zones to an owner and a hatch polity). For a polity and a pair of epochs we build signed distance
// fields (exact Euclidean transform, Felzenszwalb & Huttenlocher), lerp them and trace the zero level with d3-contour:
// a border slides from its old line to its new one, a territory that splits pinches apart, two that merge flow
// together, and a polity that is born grows out of its seat (or shrinks back into it when it ends). Paths come out in
// lattice units (cell i spans [i, i + 1]); the caller maps them to the plane with one affine transform.
import { contours } from "d3-contour";

export type Lattice = { gw: number; gh: number; cells: Uint8Array };
/** Per epoch, per zone: polity index or -1. */
export type EpochAssign = { own: number[]; over: number[] };
export type Layer = "own" | "over";
type Box = [x0: number, y0: number, x1: number, y1: number];
type Mask = { bits: Uint8Array; box: Box | null; n: number };
/** Label frame in lattice units: anchor (deepest interior point), axis angle (rad) and inner length along the axis. */
export type LabelGeo = { x: number; y: number; ang: number; len: number; depth: number; n: number };

const INF = 1e20;

/** Run-length runs [value, count, value, count, …] back to a byte lattice. */
export function decodeRuns(runs: number[], size: number): Uint8Array {
  const out = new Uint8Array(size);
  let k = 0;
  for (let i = 0; i < runs.length; i += 2) {
    out.fill(runs[i], k, k + runs[i + 1]);
    k += runs[i + 1];
  }
  if (k !== size) throw new Error(`m52-morph: runs cover ${k} cells, lattice has ${size}`);
  return out;
}

// 1-D squared distance transform of sampled function f (lower envelope of parabolas)
function dt1(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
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
}

/** In place: g holds 0 on feature cells and INF elsewhere; afterwards the squared distance to the nearest feature. */
function edt(g: Float64Array, w: number, h: number) {
  const n = Math.max(w, h);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    dt1(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[y * w + x];
    dt1(f, w, d, v, z);
    for (let x = 0; x < w; x++) g[y * w + x] = d[x];
  }
}

/** Morph engine over one lattice and its epochs; every result is cached (static frames cost a lookup). */
export function createMorph(lat: Lattice, epochs: EpochAssign[]) {
  const { gw, gh, cells } = lat;
  const masks = new Map<string, Mask>();
  const fields = new Map<string, Float32Array>();
  const paths = new Map<string, string>();
  const labels = new Map<string, LabelGeo | null>();

  /** Cells of polity p in a layer at epoch e; `p < 0` with layer "over" = union of own + over of -p - 1 (peak ghost). */
  function mask(e: number, layer: Layer | "any", p: number): Mask {
    const key = `${e}|${layer}|${p}`;
    const hit = masks.get(key);
    if (hit) return hit;
    const { own, over } = epochs[e];
    const bits = new Uint8Array(gw * gh);
    let n = 0, x0 = gw, y0 = gh, x1 = -1, y1 = -1;
    for (let k = 0; k < cells.length; k++) {
      const z = cells[k] - 1;
      if (z < 0) continue;
      const on = layer === "own" ? own[z] === p : layer === "over" ? over[z] === p : own[z] === p || over[z] === p;
      if (!on) continue;
      bits[k] = 1;
      n++;
      const x = k % gw, y = (k - x) / gw;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const m: Mask = { bits, n, box: n ? [x0, y0, x1 + 1, y1 + 1] : null };
    masks.set(key, m);
    return m;
  }

  /** Signed distance (cells; negative inside) of a mask over window w, lightly box-blurred so contours run smooth. */
  function sdf(m: Mask, key: string, win: Box): Float32Array {
    const fk = `${key}@${win.join(",")}`;
    const hit = fields.get(fk);
    if (hit) return hit;
    const [x0, y0, x1, y1] = win, w = x1 - x0, h = y1 - y0;
    const din = new Float64Array(w * h), dout = new Float64Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const on = m.bits[(y + y0) * gw + x + x0] === 1;
        din[y * w + x] = on ? 0 : INF;
        dout[y * w + x] = on ? INF : 0;
      }
    edt(din, w, h);
    edt(dout, w, h);
    const raw = new Float32Array(w * h);
    for (let i = 0; i < raw.length; i++) raw[i] = din[i] === 0 ? 0.5 - Math.sqrt(dout[i]) : Math.sqrt(din[i]) - 0.5;
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            s += raw[yy * w + xx];
            c++;
          }
        out[y * w + x] = s / c;
      }
    if (fields.size > 400) fields.clear();
    fields.set(fk, out);
    return out;
  }

  function seedField(sx: number, sy: number, win: Box): Float32Array {
    const [x0, y0, x1, y1] = win, w = x1 - x0, h = y1 - y0;
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = Math.hypot(x + x0 + 0.5 - sx, y + y0 + 0.5 - sy) - 0.6;
    return out;
  }

  const PAD = 5;
  const grow = (b: Box | null, x: number, y: number): Box => (b ? [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + 1), Math.max(b[3], y + 1)] : [x, y, x + 1, y + 1]);

  /**
   * SVG path (lattice units) of polity p in `layer` between epochs a and b at k (0..1). `seed` = lattice point the
   * polity grows from / shrinks into when it is missing at one end. Null when the polity is absent at both ends.
   */
  function shape(layer: Layer | "any", p: number, a: number, b: number, k: number, seed?: [number, number]): string | null {
    if (a === b || k <= 0) k = 0;
    if (k >= 1) [a, k] = [b, 0];
    const ma = mask(a, layer, p), mb = mask(b, layer, p);
    if (k === 0 && !ma.n) return null;
    if (k > 0 && !ma.n && !mb.n) return null;
    const q = Math.round(k * 200) / 200;
    const pk = `${layer}|${p}|${a}|${b}|${q}`;
    const cached = paths.get(pk);
    if (cached !== undefined) return cached;
    let win: Box | null = null;
    for (const m of q === 0 ? [ma] : [ma, mb]) if (m.box) win = win ? [Math.min(win[0], m.box[0]), Math.min(win[1], m.box[1]), Math.max(win[2], m.box[2]), Math.max(win[3], m.box[3])] : [...m.box];
    if (seed && q > 0 && (!ma.n || !mb.n)) win = grow(win, Math.floor(seed[0]), Math.floor(seed[1]));
    if (!win) return null;
    win = [Math.max(0, win[0] - PAD), Math.max(0, win[1] - PAD), Math.min(gw, win[2] + PAD), Math.min(gh, win[3] + PAD)];
    const [x0, y0, x1, y1] = win, w = x1 - x0, h = y1 - y0;
    const fa = ma.n ? sdf(ma, `${a}|${layer}|${p}`, win) : seed ? seedField(seed[0], seed[1], win) : null;
    const fb = q === 0 ? null : mb.n ? sdf(mb, `${b}|${layer}|${p}`, win) : seed ? seedField(seed[0], seed[1], win) : null;
    const vals = new Float64Array(w * h);
    for (let i = 0; i < vals.length; i++) {
      const A = fa ? fa[i] : 40, B = fb ? fb[i] : 40;
      vals[i] = -(fb ? A + (B - A) * q : A);
    }
    const geo = contours().size([w, h]).contour(vals as unknown as number[], 0);
    let d = "";
    for (const poly of geo.coordinates)
      for (const ring of poly) {
        if (ring.length < 4) continue;
        d += "M" + ring.map(([x, y]) => `${(x + x0).toFixed(2)} ${(y + y0).toFixed(2)}`).join("L") + "Z";
      }
    if (paths.size > 3000) paths.clear();
    paths.set(pk, d);
    return d;
  }

  /** Where to letter a polity's name at epoch e: its deepest interior cell, the main axis (clamped near horizontal). */
  function label(e: number, p: number, maxTilt = 0.42): LabelGeo | null {
    const key = `${e}|${p}|${maxTilt}`;
    if (labels.has(key)) return labels.get(key)!;
    const m = mask(e, "own", p);
    let out: LabelGeo | null = null;
    if (m.n && m.box) {
      const win: Box = [Math.max(0, m.box[0] - 1), Math.max(0, m.box[1] - 1), Math.min(gw, m.box[2] + 1), Math.min(gh, m.box[3] + 1)];
      const f = sdf(m, `${e}|own|${p}`, win);
      const w = win[2] - win[0];
      let best = 0, bi = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
      for (let y = win[1]; y < win[3]; y++)
        for (let x = win[0]; x < win[2]; x++) {
          if (!m.bits[y * gw + x]) continue;
          sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
          const v = -f[(y - win[1]) * w + x - win[0]];
          if (v > best) { best = v; bi = y * gw + x; }
        }
      const n = m.n, mx = sx / n, my = sy / n;
      const cxx = sxx / n - mx * mx, cyy = syy / n - my * my, cxy = sxy / n - mx * my;
      const ang = Math.max(-maxTilt, Math.min(maxTilt, 0.5 * Math.atan2(2 * cxy, cxx - cyy)));
      const ax = (bi % gw) + 0.5, ay = Math.floor(bi / gw) + 0.5;
      // inner length: walk both ways along the axis until two consecutive cells fall outside
      const reach = (dir: number) => {
        let miss = 0, s = 0;
        for (let t = 0.5; t < 400; t += 0.5) {
          const x = Math.floor(ax + Math.cos(ang) * t * dir), y = Math.floor(ay + Math.sin(ang) * t * dir);
          const inside = x >= 0 && y >= 0 && x < gw && y < gh && m.bits[y * gw + x] === 1;
          if (inside) { miss = 0; s = t; } else if (++miss > 4) break;
        }
        return s;
      };
      const r1 = reach(1), r0 = reach(-1);
      // centre the label on the chord, not on the deepest cell
      const off = (r1 - r0) / 2;
      out = { x: ax + Math.cos(ang) * off, y: ay + Math.sin(ang) * off, ang, len: r0 + r1, depth: best, n };
    }
    labels.set(key, out);
    return out;
  }

  return { shape, label, mask };
}
