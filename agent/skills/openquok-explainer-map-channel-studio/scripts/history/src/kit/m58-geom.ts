// Copied for m58 from the stickbook kit (src/kit/geom.ts); ours. Imports rewired to m58-* copies.
// Core 2D/3D math shared by the kit: vectors, seeded noise, splines, SVG path sampling, polygon ops.
export type V = [number, number];
export type P3 = [number, number, number];

// ---------------------------------------------------------------- scalar
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerpV = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
export const smoothstep = (a: number, b: number, x: number) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
export const easeOut = (k: number) => 1 - (1 - k) ** 3;
/** Overshoot pop 0..1 → scale (peaks ~1.15). */
export const pop = (k: number) => {
  const c = clamp01(k);
  return c === 0 ? 0 : 1 + 2.7 * (c - 1) ** 3 + 1.7 * (c - 1) ** 2;
};
export const prog = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

/** Seeded PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 1D value noise in [-1, 1]; unit period ≈ 1 feature. */
export function noise1(seed: number) {
  const r = rng(seed * 7919 + 13);
  const tab = Float64Array.from({ length: 256 }, () => r() * 2 - 1);
  return (x: number) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return tab[i & 255] * (1 - u) + tab[(i + 1) & 255] * u;
  };
}

// ---------------------------------------------------------------- colour
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
export const mix = (a: string, b: string, k: number) => {
  const [x, y] = [hex(a), hex(b)];
  return toHex(x.map((v, i) => lerp(v, y[i], clamp01(k))));
};
/** Channel-wise multiply of two colours (a × b / 255). */
export const mul = (a: string, b: string) => {
  const [x, y] = [hex(a), hex(b)];
  return toHex(x.map((v, i) => (v * y[i]) / 255));
};
/** Scale a colour's channels by k (k>1 brightens, clamped). */
export const scaleC = (a: string, k: number) => toHex(hex(a).map((v) => v * k));

// ---------------------------------------------------------------- vectors
export const vadd = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
export const vsub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
export const vscale = (a: V, k: number): V => [a[0] * k, a[1] * k];
export const vlen = (a: V) => Math.hypot(a[0], a[1]);
export const vnorm = (a: V): V => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};
export const vdot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];
export const vrot = (a: V, rad: number): V => [a[0] * Math.cos(rad) - a[1] * Math.sin(rad), a[0] * Math.sin(rad) + a[1] * Math.cos(rad)];

export const add3 = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale3 = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot3 = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len3 = (a: P3) => Math.hypot(a[0], a[1], a[2]);
export const norm3 = (a: P3): P3 => scale3(a, 1 / (len3(a) || 1));
export const lerp3 = (a: P3, b: P3, k: number): P3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ---------------------------------------------------------------- SVG path strings
export const f1 = (n: number) => n.toFixed(1);
export const poly = (a: V[], close = true) => `M ${a.map((p) => `${f1(p[0])} ${f1(p[1])}`).join(" L ")}${close ? " Z" : ""}`;
export const polys = (a: V[][]) => a.filter((p) => p.length > 2).map((p) => poly(p)).join(" ");
export const ellipseD = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${f1(cx - rx)} ${f1(cy)} A ${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx + rx)} ${f1(cy)} A ${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx - rx)} ${f1(cy)} Z`;

/** Catmull-Rom spline through points as cubic béziers. */
export function smooth(p: V[], closed = true, tension = 1): string {
  const n = p.length;
  const at = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${f1(p[0][0])} ${f1(p[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1: V = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: V = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C ${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return closed ? `${d} Z` : d;
}

/** Dense polyline of the same Catmull-Rom curve `smooth` draws (for brushes and fills from one source). */
export function spline(p: V[], closed = false, step = 4, tension = 1): V[] {
  const n = p.length;
  if (n < 3) return n === 2 ? resample(p, step) : p.slice();
  const at = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  const out: V[] = [p[0]];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1: V = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: V = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    const seg = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 1; k <= seg; k++) out.push(cubicAt(p1, c1, c2, p2, k / seg));
  }
  return out;
}

const cubicAt = (a: V, b: V, c: V, d: V, k: number): V => {
  const u = 1 - k;
  return [u * u * u * a[0] + 3 * u * u * k * b[0] + 3 * u * k * k * c[0] + k * k * k * d[0], u * u * u * a[1] + 3 * u * u * k * b[1] + 3 * u * k * k * c[1] + k * k * k * d[1]];
};

/** Ribbon polygon around a centreline with a width profile (used for fronds, trunks, stench, rope). */
export function ribbon(c: V[], width: (k: number) => number): V[] {
  const L: V[] = [], R: V[] = [];
  c.forEach((p, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const w = width(i / (c.length - 1)) / 2;
    L.push([p[0] + nx * w, p[1] + ny * w]);
    R.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return [...L, ...R.reverse()];
}

/** Sample a quadratic bézier. */
export function quad(a: V, c: V, b: V, n: number): V[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n;
    return [(1 - k) ** 2 * a[0] + 2 * (1 - k) * k * c[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * (1 - k) * k * c[1] + k * k * b[1]] as V;
  });
}

export function ellipsePts(cx: number, cy: number, rx: number, ry: number, n = 64, rot = 0, a0 = 0, a1 = Math.PI * 2): V[] {
  const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const m = full ? n : n + 1;
  return Array.from({ length: m }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as V;
  });
}

const MAX_SAMPLES = 8000;

/** Re-sample a polyline at (roughly) uniform spacing. At most MAX_SAMPLES points: a polyline that runs 1e6 px
 *  off-frame (a point projected from behind the camera) gets a coarser step instead of millions of samples. */
export function resample(pts: V[], step: number, closed = false): V[] {
  const src = closed ? [...pts, pts[0]] : pts;
  if (src.length < 2) return src.slice();
  step = Math.max(step, arcLen(src) / MAX_SAMPLES);
  const out: V[] = [src[0]];
  let carry = 0;
  for (let i = 1; i < src.length; i++) {
    const a = src[i - 1], b = src[i];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l === 0) continue;
    let s = step - carry;
    while (s <= l) {
      out.push(lerpV(a, b, s / l));
      s += step;
    }
    carry = l - (s - step);
  }
  const end = src[src.length - 1];
  const lastOut = out[out.length - 1];
  if (Math.hypot(end[0] - lastOut[0], end[1] - lastOut[1]) > step * 0.25) out.push(end);
  if (closed) out.pop();
  return out;
}

export function arcLen(p: V[]) {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return s;
}

export function signedArea(p: V[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[i], r = p[(i + 1) % p.length];
    a += q[0] * r[1] - r[0] * q[1];
  }
  return a / 2;
}

export function bbox(p: V[]): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of p) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}

/** Convex hull (monotone chain), counter-clockwise in y-down screen space. */
export function hull(points: V[]): V[] {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o: V, a: V, b: V) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V[] = [], up: V[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/** Shrink a convex polygon toward its centroid by `d` px (cheap inset for bevels/panels). */
export function inset(p: V[], d: number): V[] {
  const c: V = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  return p.map((q) => {
    const v = vsub(q, c);
    const l = vlen(v) || 1;
    return vadd(c, vscale(v, Math.max(0, (l - d) / l)));
  });
}

// ---------------------------------------------------------------- SVG path → polylines
const TOK = /[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g;

/** Sample any SVG path string (M L H V Q T C S A Z, abs + rel) into polylines at ~`step` spacing. */
export function samplePath(d: string, step = 4): { pts: V[]; closed: boolean }[] {
  const toks = d.match(TOK) ?? [];
  const out: { pts: V[]; closed: boolean }[] = [];
  let i = 0, cmd = "", cx = 0, cy = 0, sx = 0, sy = 0;
  let lastC: V | null = null, lastQ: V | null = null;
  let cur: V[] = [];
  const num = () => parseFloat(toks[i++]);
  const flush = (closed: boolean) => {
    if (cur.length > 1) out.push({ pts: cur, closed });
    cur = [];
  };
  const start = () => {
    if (!cur.length) cur.push([cx, cy]);
  };
  const curve = (f: (k: number) => V, est: number) => {
    const n = Math.max(2, Math.ceil(est / step));
    for (let k = 1; k <= n; k++) cur.push(f(k / n));
  };
  while (i < toks.length) {
    if (/^[a-zA-Z]$/.test(toks[i])) {
      cmd = toks[i++];
      if (cmd === "Z" || cmd === "z") {
        if (cur.length) {
          if (Math.hypot(cur[cur.length - 1][0] - sx, cur[cur.length - 1][1] - sy) > 0.01) cur.push([sx, sy]);
          flush(true);
        }
        cx = sx; cy = sy;
        lastC = lastQ = null;
        continue;
      }
    }
    if (!cmd) break;
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? cx : 0, oy = rel ? cy : 0;
    switch (cmd.toUpperCase()) {
      case "M": {
        const x = num() + ox, y = num() + oy;
        flush(false);
        cx = sx = x; cy = sy = y;
        cur.push([x, y]);
        cmd = rel ? "l" : "L";
        lastC = lastQ = null;
        break;
      }
      case "L": {
        const x = num() + ox, y = num() + oy;
        start();
        curve((k) => [lerp(cx, x, k), lerp(cy, y, k)], Math.hypot(x - cx, y - cy));
        cx = x; cy = y; lastC = lastQ = null;
        break;
      }
      case "H": {
        const x = num() + ox;
        start();
        curve((k) => [lerp(cx, x, k), cy], Math.abs(x - cx));
        cx = x; lastC = lastQ = null;
        break;
      }
      case "V": {
        const y = num() + oy;
        start();
        curve((k) => [cx, lerp(cy, y, k)], Math.abs(y - cy));
        cy = y; lastC = lastQ = null;
        break;
      }
      case "Q":
      case "T": {
        const T = cmd.toUpperCase() === "T";
        const c: V = T ? (lastQ ? [2 * cx - lastQ[0], 2 * cy - lastQ[1]] : [cx, cy]) : [num() + ox, num() + oy];
        const e: V = [num() + ox, num() + oy];
        const a: V = [cx, cy];
        start();
        curve((k) => [(1 - k) ** 2 * a[0] + 2 * (1 - k) * k * c[0] + k * k * e[0], (1 - k) ** 2 * a[1] + 2 * (1 - k) * k * c[1] + k * k * e[1]], Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(e[0] - c[0], e[1] - c[1]));
        cx = e[0]; cy = e[1]; lastQ = c; lastC = null;
        break;
      }
      case "C":
      case "S": {
        const S = cmd.toUpperCase() === "S";
        const c1: V = S ? (lastC ? [2 * cx - lastC[0], 2 * cy - lastC[1]] : [cx, cy]) : [num() + ox, num() + oy];
        const c2: V = [num() + ox, num() + oy];
        const e: V = [num() + ox, num() + oy];
        const a: V = [cx, cy];
        start();
        curve((k) => cubicAt(a, c1, c2, e, k), Math.hypot(c1[0] - a[0], c1[1] - a[1]) + Math.hypot(c2[0] - c1[0], c2[1] - c1[1]) + Math.hypot(e[0] - c2[0], e[1] - c2[1]));
        cx = e[0]; cy = e[1]; lastC = c2; lastQ = null;
        break;
      }
      case "A": {
        const rx0 = num(), ry0 = num(), rot = num(), fa = num(), fs = num();
        const x = num() + ox, y = num() + oy;
        start();
        arcTo(cx, cy, rx0, ry0, rot, fa, fs, x, y, step, cur);
        cx = x; cy = y; lastC = lastQ = null;
        break;
      }
      default:
        i++;
    }
  }
  flush(false);
  return out;
}

function arcTo(x1: number, y1: number, rx: number, ry: number, rotDeg: number, fa: number, fs: number, x2: number, y2: number, step: number, out: V[]) {
  if (!rx || !ry) {
    out.push([x2, y2]);
    return;
  }
  const phi = (rotDeg * Math.PI) / 180, co = Math.cos(phi), si = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = co * dx + si * dy, yp = -si * dx + co * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  const lam = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam); ry *= Math.sqrt(lam);
  }
  const num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const den = rx * rx * yp * yp + ry * ry * xp * xp;
  const c = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (c * rx * yp) / ry, cyp = (-c * ry * xp) / rx;
  const cx = co * cxp - si * cyp + (x1 + x2) / 2, cy = si * cxp + co * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!fs && dt > 0) dt -= Math.PI * 2;
  if (fs && dt < 0) dt += Math.PI * 2;
  const n = Math.max(4, Math.ceil((Math.abs(dt) * Math.max(rx, ry)) / step));
  for (let k = 1; k <= n; k++) {
    const t = t1 + (dt * k) / n;
    out.push([cx + rx * co * Math.cos(t) - ry * si * Math.sin(t), cy + rx * si * Math.cos(t) + ry * co * Math.sin(t)]);
  }
}
