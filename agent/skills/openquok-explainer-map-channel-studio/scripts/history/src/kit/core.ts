// Shared map kit: timing, easing, projections, camera, line drawing, arrows.
import { geoDistance, geoInterpolate, geoPath, geoProjection, type GeoPermissibleObjects, type GeoProjection } from "d3-geo";
import { createContext, useContext } from "react";
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";

export const FPS = 30;
export const SECONDS = 15;
export const FRAMES = FPS * SECONDS;

export type LL = [lon: number, lat: number];
export type P2 = [x: number, y: number];

// ---------------------------------------------------------------- time + easing
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const cubic = Easing.inOut(Easing.cubic);
/** Eased 0..1 between seconds a and b (cubic in-out unless another easing is given). */
export const ease = (t: number, a: number, b: number, fn: (x: number) => number = cubic) => fn(clamp01((t - a) / (b - a)));
/** Linear 0..1 between seconds a and b. */
export const lin = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
/**
 * Clip end in scene seconds, recorded by useT() on every render (durationInFrames / fps, or the last TimeWarp
 * anchor's scene second in voiced/compressed cuts). Module-level on purpose: win() is a plain function, every scene
 * calls useT() before win() in the same render pass, and one render tab only ever shows one composition. Defaults
 * to SECONDS until a useT() has run, so a 15 s clip behaves exactly as before.
 */
let clipEnd = SECONDS;
/** Fade in at a, out at b (seconds) with ramp r. b >= the clip's end (see clipEnd) stays on to the end. */
export const win = (t: number, a: number, b: number, r = 0.4) => Math.min(ease(t, a, a + r), b >= clipEnd ? 1 : 1 - ease(t, b - r, b));
export const easeOut = Easing.out(Easing.cubic);
export const backOut = Easing.out(Easing.back(1.6));
/** Deterministic pseudo-random 0..1. */
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Piecewise-linear map through monotonic [x, y] anchors (clamped to the first and last anchor). */
export function warpTime(anchors: [number, number][], x: number) {
  if (x <= anchors[0][0]) return anchors[0][1];
  for (let i = 1; i < anchors.length; i++) {
    const [x0, y0] = anchors[i - 1];
    const [x1, y1] = anchors[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return anchors[anchors.length - 1][1];
}

/**
 * Voiced cuts (src/vo/<id>.timing.json): [real second, scene second] anchors that stretch or squeeze the silent scene
 * so each caption beat starts on its spoken line. Scenes read the warped time through useT and need no changes.
 */
export const TimeWarp = createContext<[number, number][] | null>(null);

/** Seconds (scene time, warped in voiced cuts), frame and frame size for the current composition. Also records the
 *  clip's end in scene seconds for win(). */
export function useT() {
  const f = useCurrentFrame();
  const { width: W, height: H, fps, durationInFrames } = useVideoConfig();
  const warp = useContext(TimeWarp);
  clipEnd = warp ? warp[warp.length - 1][1] : durationInFrames / fps;
  return { t: warp ? warpTime(warp, f / fps) : f / fps, f, W, H, portrait: H > W };
}

// ---------------------------------------------------------------- projections
const RAD = Math.PI / 180;
/**
 * Plate carree with a standard parallel (x = lon * cos(lat0)). A lon/lat raster baked by tools/lib demGrid
 * over the same lat0 maps linearly onto this plane, so DEM PNGs line up exactly. (lon0, lat0) -> (0, 0).
 */
export function eqc(lon0: number, lat0: number, scale = 1000): GeoProjection {
  const c = Math.cos(lat0 * RAD);
  const raw = (l: number, p: number): [number, number] => [l * c, p];
  raw.invert = (x: number, y: number): [number, number] => [x / c, y];
  return geoProjection(raw).rotate([-lon0, 0]).center([0, lat0]).scale(scale).translate([0, 0]).precision(0.1);
}

/** geoPath with 1-decimal output (plane units are ~px at zoom 1). */
export const pathOf = (proj: GeoProjection) => geoPath(proj).digits(1);

/** Project a lon/lat polyline to plane points (skips points the projection clips). */
export function projLine(proj: GeoProjection, coords: LL[]): P2[] {
  const out: P2[] = [];
  for (const c of coords) {
    const p = proj(c);
    if (p) out.push([p[0], p[1]]);
  }
  return out;
}

/** Great-circle polyline between two lon/lat points (n segments). */
export function gc(a: LL, b: LL, n = 64): LL[] {
  const f = geoInterpolate(a, b);
  return Array.from({ length: n + 1 }, (_, i) => f(i / n) as LL);
}

/** Great-circle distance in km. */
export const km = (a: LL, b: LL) => geoDistance(a, b) * 6371.0088;

/** Bounding box of a GeoJSON object in plane coordinates. */
export const planeBounds = (proj: GeoProjection, obj: GeoPermissibleObjects) => geoPath(proj).bounds(obj);

// ---------------------------------------------------------------- camera
/**
 * Camera key. `span` = degrees of latitude visible across the frame's shorter side, so the same keys
 * frame a 1080 px square in both 16:9 and 9:16. `d` = seconds to travel from the previous key.
 * `tilt` (deg) leans the plane back via TiltPlane; `rot` (deg) rotates the map in-plane.
 */
export type CamKey = { t: number; at: LL; span: number; d?: number; tilt?: number; rot?: number; fly?: boolean; ease?: (x: number) => number };
export type Cam = { x: number; y: number; k: number; tilt: number; rot: number };

/** Plane units per degree latitude near a point (for span -> zoom). */
function unitsPerDeg(proj: GeoProjection, at: LL) {
  const a = proj([at[0], at[1] - 0.25]), b = proj([at[0], at[1] + 0.25]);
  return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.5 : 1;
}

export function camAt(keys: CamKey[], t: number, proj: GeoProjection, W: number, H: number): Cam {
  const m = Math.min(W, H);
  const pt = (k: CamKey): Cam => {
    const p = proj(k.at) ?? [0, 0];
    return { x: p[0], y: p[1], k: m / (k.span * unitsPerDeg(proj, k.at)), tilt: k.tilt ?? 0, rot: k.rot ?? 0 };
  };
  let cur = pt(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    const key = keys[i];
    if (t < key.t) break;
    const to = pt(key);
    const e = ease(t, key.t, key.t + (key.d ?? 1.6), key.ease);
    if (key.fly) {
      // van Wijk & Nuij smooth zoom: pulls back mid-flight when the hop is long relative to the view.
      const w0 = W / cur.k, w1 = W / to.k;
      const dx = to.x - cur.x, dy = to.y - cur.y, d = Math.hypot(dx, dy);
      const rho = 1.4;
      if (d < 1e-6) {
        cur = { ...cur, k: Math.exp(lerp(Math.log(cur.k), Math.log(to.k), e)) };
      } else {
        const b0 = (w1 * w1 - w0 * w0 + rho ** 4 * d * d) / (2 * w0 * rho * rho * d);
        const b1 = (w1 * w1 - w0 * w0 - rho ** 4 * d * d) / (2 * w1 * rho * rho * d);
        const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
        const S = (r1 - r0) / rho;
        const s = e * S;
        const coshr0 = Math.cosh(r0);
        const u = (w0 / (rho * rho * d)) * (coshr0 * Math.tanh(rho * s + r0) - Math.sinh(r0));
        const w = (w0 * coshr0) / Math.cosh(rho * s + r0);
        cur = { x: cur.x + u * dx, y: cur.y + u * dy, k: W / w, tilt: lerp(cur.tilt, to.tilt, e), rot: lerp(cur.rot, to.rot, e) };
      }
    } else {
      cur = {
        x: lerp(cur.x, to.x, e),
        y: lerp(cur.y, to.y, e),
        // zoom in log space so push-ins feel linear
        k: Math.exp(lerp(Math.log(cur.k), Math.log(to.k), e)),
        tilt: lerp(cur.tilt, to.tilt, e),
        rot: lerp(cur.rot, to.rot, e),
      };
    }
  }
  return cur;
}

/** SVG transform taking plane coords to screen for camera `c`. */
export const planeTransform = (c: Cam, W: number, H: number) => `translate(${W / 2} ${H / 2}) rotate(${c.rot}) scale(${c.k}) translate(${-c.x} ${-c.y})`;

/** Plane point -> screen (no tilt). */
export function toScreen(c: Cam, p: P2, W: number, H: number): P2 {
  const dx = (p[0] - c.x) * c.k, dy = (p[1] - c.y) * c.k;
  const r = c.rot * RAD;
  return [W / 2 + dx * Math.cos(r) - dy * Math.sin(r), H / 2 + dx * Math.sin(r) + dy * Math.cos(r)];
}

/** Lon/lat -> screen through projection + camera (+ tilt if the plane is inside TiltPlane). */
export function llScreen(c: Cam, proj: GeoProjection, ll: LL, W: number, H: number, tiltOpts?: TiltOpts): P2 {
  const p = proj(ll) ?? [0, 0];
  const s = toScreen(c, [p[0], p[1]], W, H);
  return c.tilt ? tiltPoint(s, c.tilt, W, H, tiltOpts) : s;
}

/** TiltPlane geometry: CSS perspective distance and the pivot row (fraction of H). */
export type TiltOpts = { persp?: number; originY?: number };
export const tiltDefaults = (W: number, H: number, o?: TiltOpts) => ({ persp: o?.persp ?? Math.max(W, H) * 1.1, oy: H * (o?.originY ?? 0.62) });

/** Where a flat screen point lands after TiltPlane's perspective(…) rotateX(tilt). */
export function tiltPoint([x, y]: P2, tilt: number, W: number, H: number, o?: TiltOpts): P2 {
  const { persp, oy } = tiltDefaults(W, H, o);
  const a = tilt * RAD, d = y - oy;
  const yz = d * Math.cos(a), z = d * Math.sin(a);
  const s = persp / (persp - z);
  return [W / 2 + (x - W / 2) * s, oy + yz * s];
}

// ---------------------------------------------------------------- polylines
export const lineD = (pts: P2[]) => (pts.length ? "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") : "");

/** Cumulative lengths of a polyline. */
export function cumLen(pts: P2[]) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

/** First fraction p (0..1, by length) of a polyline, ending exactly at the interpolated head. */
export function partial(pts: P2[], p: number, cum = cumLen(pts)): P2[] {
  if (pts.length < 2 || p <= 0) return [];
  const L = cum[cum.length - 1], d = clamp01(p) * L;
  const out: P2[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] <= d) out.push(pts[i]);
    else {
      const u = (d - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]);
      out.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]);
      break;
    }
  }
  return out;
}

/** Point and heading (radians) at fraction p along a polyline. */
export function along(pts: P2[], p: number, cum = cumLen(pts)): { p: P2; a: number } {
  const L = cum[cum.length - 1], d = clamp01(p) * L;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < d) i++;
  const u = (d - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]);
  const a = pts[i - 1], b = pts[i];
  return { p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

/** Catmull-Rom through control points, sampled `per` points per segment. */
export function smooth(pts: P2[], per = 16): P2[] {
  if (pts.length < 3) {
    if (pts.length < 2) return pts;
    return Array.from({ length: per + 1 }, (_, i) => [lerp(pts[0][0], pts[1][0], i / per), lerp(pts[0][1], pts[1][1], i / per)] as P2);
  }
  const out: P2[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < per; s++) {
      const u = s / per, u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3)) as P2);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Hand-drawn wobble: offsets each point perpendicular by seeded noise (amp in the points' units). */
export function wobble(pts: P2[], amp: number, seed = 1, freq = 0.08): P2[] {
  const cum = cumLen(pts);
  return pts.map((p, i) => {
    const a = i < pts.length - 1 ? Math.atan2(pts[i + 1][1] - p[1], pts[i + 1][0] - p[0]) : Math.atan2(p[1] - pts[i - 1][1], p[0] - pts[i - 1][0]);
    const s = cum[i] * freq;
    const n = Math.sin(s + seed * 3.1) * 0.6 + Math.sin(s * 2.3 + seed * 7.7) * 0.4;
    return [p[0] - Math.sin(a) * n * amp, p[1] + Math.cos(a) * n * amp];
  });
}

export type ArrowGeom = { body: string; head: string; tip: P2; dir: number; len: number };

/** Tapered campaign arrow along screen points drawn to progress p (0..1); head grows over the last 10%. */
export function arrowGeom(screenPts: P2[], p: number, w0 = 28, w1 = 12, headW = 54, headL = 48): ArrowGeom | null {
  const s = smooth(screenPts);
  const cum = cumLen(s);
  const L = cum[cum.length - 1];
  if (p <= 0.001 || L < 2) return null;
  const at = (k: number) => along(s, k, cum).p;
  const hk = clamp01((p - 0.9) / 0.1);
  const hl = headL * hk;
  const endD = Math.max(0, p * L - hl * 0.6);
  const left: P2[] = [], right: P2[] = [];
  const N = Math.max(8, Math.ceil(endD / 8));
  for (let i = 0; i <= N; i++) {
    const d = (endD * i) / N;
    const [x, y] = at(d / L);
    const [x2, y2] = at(Math.min(L, d + 2) / L);
    const [x0, y0] = at(Math.max(0, d - 2) / L);
    const a = Math.atan2(y2 - y0, x2 - x0);
    const w = lerp(w0, w1, d / L) / 2;
    left.push([x + Math.cos(a + Math.PI / 2) * w, y + Math.sin(a + Math.PI / 2) * w]);
    right.push([x - Math.cos(a + Math.PI / 2) * w, y - Math.sin(a + Math.PI / 2) * w]);
  }
  const body = lineD([...left, ...right.reverse()]) + "Z";
  const tip = at(p);
  const back = at(Math.max(0, p - 3 / L));
  const dir = Math.atan2(tip[1] - back[1], tip[0] - back[0]);
  let head = "";
  if (hk > 0) {
    const hw = (headW / 2) * hk;
    const bx = tip[0] - Math.cos(dir) * hl, by = tip[1] - Math.sin(dir) * hl;
    const px = Math.cos(dir + Math.PI / 2) * hw, py = Math.sin(dir + Math.PI / 2) * hw;
    head = lineD([tip, [bx + px, by + py], [bx - px, by - py]]) + "Z";
  }
  return { body, head, tip, dir, len: L };
}

/** Thai-safe typewriter: first fraction p of grapheme clusters (never splits a vowel/tone mark from its base). */
export function typed(s: string, p: number) {
  const seg = [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(s)].map((x) => x.segment);
  return seg.slice(0, Math.round(clamp01(p) * seg.length)).join("");
}

/** Count-up number formatted with thousands separators. */
export const countUp = (t: number, a: number, b: number, to: number, from = 0, decimals = 0) =>
  lerp(from, to, ease(t, a, b, easeOut)).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
