// Copied for m58 from the stickbook kit (src/kit/persp.ts); ours. Imports rewired to m58-* copies.
// Pinhole camera + planar geometry for perspective-correct props, textures, light and cast shadows.
// World: metres, x right, y up, z away from the camera. Screen: px, y down.
import { add3, cross3, dot3, hull, len3, lerp3, norm3, scale3, sub3, type P3, type V } from "./m58-geom";

export type Cam = { f: number; cx: number; cy: number; pos: P3; /** radians, + turns the view right */ yaw?: number };

export function camSpace(c: Cam, p: P3): P3 {
  const d = sub3(p, c.pos);
  const a = c.yaw ?? 0, co = Math.cos(a), si = Math.sin(a);
  return [d[0] * co - d[2] * si, d[1], d[0] * si + d[2] * co];
}

/** Inverse of camSpace. */
export function worldFromCam(c: Cam, q: P3): P3 {
  const a = c.yaw ?? 0, co = Math.cos(a), si = Math.sin(a);
  return add3(c.pos, [q[0] * co + q[2] * si, q[1], -q[0] * si + q[2] * co]);
}

/** Near plane in metres (camera space). A point closer than this (or behind the camera) has no sane screen position:
 *  `project` clamps its depth, so it lands 1e5-1e7 px away and every brush stroke through it gets millions of samples
 *  (20 s frames). The kit's solids, textures and contact shadows cull or clip at NEAR; guard hand-built props with `inView`. */
export const NEAR = 0.12;

export function project(c: Cam, p: P3): V {
  const q = camSpace(c, p);
  const z = Math.max(q[2], 1e-3);
  return [c.cx + (c.f * q[0]) / z, c.cy - (c.f * q[1]) / z];
}

/** True when every point sits at least `near` m in front of the camera, i.e. safe to `project`. Use it to skip a
 *  prop, mark or stroke that the camera has passed (dolly-ins, a camera inside a room's clutter, props near the lens). */
export function inView(c: Cam, pts: P3[], near = NEAR): boolean {
  return pts.every((p) => camSpace(c, p)[2] >= near);
}

/** True when some point is in front of the near plane AND the projected points overlap the frame grown by `margin`
 *  px (default 1080x1920). Use it to cull props that are off-frame or wholly behind the camera before building them. */
export function onScreen(c: Cam, pts: P3[], margin = 200, w = 1080, h = 1920): boolean {
  const s = pts.filter((p) => camSpace(c, p)[2] >= NEAR).map((p) => project(c, p));
  if (!s.length) return false;
  const xs = s.map((p) => p[0]), ys = s.map((p) => p[1]);
  return Math.max(...xs) >= -margin && Math.min(...xs) <= w + margin && Math.max(...ys) >= -margin && Math.min(...ys) <= h + margin;
}

/** Pixels per metre at a world point (for stroke widths, sprite scale). */
export const pxPerM = (c: Cam, p: P3) => c.f / Math.max(camSpace(c, p)[2], 1e-3);

/** Screen point → world point on the camera-parallel plane at camera depth z. */
export function unproject(c: Cam, s: V, z: number): P3 {
  return worldFromCam(c, [((s[0] - c.cx) * z) / c.f, (-(s[1] - c.cy) * z) / c.f, z]);
}

/** Clip a 3D polygon against the near plane (camera space z >= near), then project. */
export function projPoly(c: Cam, poly: P3[], near = NEAR): V[] {
  const q = poly.map((p) => camSpace(c, p));
  const out: P3[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    const ina = a[2] >= near, inb = b[2] >= near;
    if (ina) out.push(a);
    if (ina !== inb) out.push(lerp3(a, b, (near - a[2]) / (b[2] - a[2])));
  }
  return out.map((p) => [c.cx + (c.f * p[0]) / p[2], c.cy - (c.f * p[1]) / p[2]]);
}

/** Clip the segment a-b against the near plane, then project: null when it lies wholly behind it. Use it for edges and
 *  strokes of props that may reach past the lens (an edge behind the camera has no straight screen image otherwise). */
export function projSeg(c: Cam, a: P3, b: P3, near = NEAR): [V, V] | null {
  let qa = camSpace(c, a), qb = camSpace(c, b);
  if (qa[2] < near && qb[2] < near) return null;
  if (qa[2] < near) qa = lerp3(qa, qb, (near - qa[2]) / (qb[2] - qa[2]));
  else if (qb[2] < near) qb = lerp3(qb, qa, (near - qb[2]) / (qa[2] - qb[2]));
  return [qa, qb].map((p) => [c.cx + (c.f * p[0]) / p[2], c.cy - (c.f * p[1]) / p[2]]) as [V, V];
}

// ---------------------------------------------------------------- faces (planar quads with uv)
/** Planar quad: point(u,v) = o + u·U + v·V for u,v ∈ [0,1]. |U|, |V| are the face size in metres. */
export type Face = { o: P3; U: P3; V: P3 };
export const faceAt = (f: Face, u: number, v: number): P3 => add3(f.o, add3(scale3(f.U, u), scale3(f.V, v)));
export const faceCorners = (f: Face): P3[] => [faceAt(f, 0, 0), faceAt(f, 1, 0), faceAt(f, 1, 1), faceAt(f, 0, 1)];
export const faceNormal = (f: Face): P3 => norm3(cross3(f.U, f.V));
/** Sub-face spanning u0..u1, v0..v1 of the parent (planks, panels). */
export const subFace = (f: Face, u0: number, u1: number, v0: number, v1: number): Face => ({ o: faceAt(f, u0, v0), U: scale3(f.U, u1 - u0), V: scale3(f.V, v1 - v0) });
/** Is the face's front side (normal U×V) turned toward the camera? */
export const facesCam = (c: Cam, f: Face) => dot3(faceNormal(f), sub3(c.pos, faceAt(f, 0.5, 0.5))) > 0;

export type BoxFaces = Record<"front" | "back" | "left" | "right" | "top" | "bottom", Face>;

/** Six faces of the parallelepiped o + aX + bY + cZ (a,b,c ∈ [0,1]); X×Y must point along Z.
 *  Every face's U×V is its outward normal; side faces have v along Y, top/bottom have u along X. */
export function frameFaces(o: P3, X: P3, Y: P3, Z: P3): BoxFaces {
  const at = (a: number, b: number, c: number) => add3(o, add3(scale3(X, a), add3(scale3(Y, b), scale3(Z, c))));
  const nX = scale3(X, -1), nZ = scale3(Z, -1);
  return {
    front: { o: at(1, 0, 0), U: nX, V: Y },
    back: { o: at(0, 0, 1), U: X, V: Y },
    left: { o: at(0, 0, 0), U: Z, V: Y },
    right: { o: at(1, 0, 1), U: nZ, V: Y },
    top: { o: at(0, 1, 1), U: X, V: nZ },
    bottom: { o: at(0, 0, 0), U: X, V: Z },
  };
}

/** Box rotated about y by `rot`, anchored at the bottom centre; size = [width x, height y, depth z]. */
export function boxFaces(base: P3, size: P3, rot = 0): BoxFaces {
  const [w, h, d] = size;
  const co = Math.cos(rot), si = Math.sin(rot);
  const X: P3 = [co * w, 0, -si * w], Z: P3 = [si * d, 0, co * d], Y: P3 = [0, h, 0];
  return frameFaces(sub3(base, add3(scale3(X, 0.5), scale3(Z, 0.5))), X, Y, Z);
}

/** Beam from a to b (centre line) with a w × h cross-section; `up` orients the h side. Length runs along the frame's Z. */
export function beamFaces(a: P3, b: P3, w: number, h: number, up: P3 = [0, 1, 0]): BoxFaces {
  const Z = sub3(b, a);
  const zn = norm3(Z);
  const Yd = norm3(sub3(up, scale3(zn, dot3(up, zn))));
  const Xd = cross3(Yd, zn);
  const X = scale3(Xd, w), Y = scale3(Yd, h);
  return frameFaces(sub3(a, add3(scale3(X, 0.5), scale3(Y, 0.5))), X, Y, Z);
}

// ---------------------------------------------------------------- lights
export type PointLight = { p: P3; color: [number, number, number]; I: number; /** falloff radius (m) */ r: number };

/** Direct irradiance at p with normal n (0..∞, ~1 = full). */
export function irradiance(L: PointLight, p: P3, n: P3): number {
  const d = sub3(L.p, p);
  const dl = len3(d) || 1e-6;
  const lam = Math.max(0, dot3(n, d) / dl);
  return (L.I * lam) / (1 + (dl / L.r) ** 2);
}

/** Project points from a point light onto a plane (p0, n); rays that miss are pushed far along their direction. */
export function shadowOnPlane(L: PointLight, pts: P3[], p0: P3, n: P3, far = 40): P3[] {
  return pts.map((q) => {
    const dir = sub3(q, L.p);
    const den = dot3(n, dir);
    const t = den !== 0 ? dot3(n, sub3(p0, L.p)) / den : -1;
    if (t >= 1 && t < far) return add3(L.p, scale3(dir, t));
    // misses (or hits behind): extend along the ray, then drop onto the plane
    const e = add3(L.p, scale3(norm3(dir), far));
    return sub3(e, scale3(n, dot3(n, sub3(e, p0))));
  });
}

/** Screen-space convex shadow outline for a convex caster on a plane. */
export function shadowHull(c: Cam, L: PointLight, pts: P3[], p0: P3, n: P3): V[] {
  const onPlane = shadowOnPlane(L, pts, p0, n);
  const scr: V[] = [];
  for (const q of onPlane) {
    const cq = camSpace(c, q);
    if (cq[2] > 0.15) scr.push([c.cx + (c.f * cq[0]) / cq[2], c.cy - (c.f * cq[1]) / cq[2]]);
  }
  return hull(scr);
}

/** SVG affine matrix that maps a flat (camera-parallel) sprite at depth z onto a plane, as seen from light L.
 *  `foot` = sprite contact point in screen px. Exact at three probe points, good enough across one figure. */
export function spriteShadowMatrix(c: Cam, L: PointLight, z: number, foot: V, p0: P3, n: P3, probe = 300): string {
  const A: V = foot, B: V = [foot[0], foot[1] - probe], C: V = [foot[0] + probe, foot[1] - probe];
  const src = [A, B, C];
  const dst = src.map((s) => {
    const w = unproject(c, s, z);
    const [q] = shadowOnPlane(L, [w], p0, n);
    const cq = camSpace(c, q);
    const zz = Math.max(cq[2], 0.2);
    return [c.cx + (c.f * cq[0]) / zz, c.cy - (c.f * cq[1]) / zz] as V;
  });
  // solve [a c e; b d f] · [x y 1]ᵀ for the three correspondences
  const [x1, y1] = src[0], [x2, y2] = src[1], [x3, y3] = src[2];
  const det = x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2);
  const solve = (k: 0 | 1) => {
    const [u1, u2, u3] = [dst[0][k], dst[1][k], dst[2][k]];
    const a = (u1 * (y2 - y3) + u2 * (y3 - y1) + u3 * (y1 - y2)) / det;
    const b = (x1 * (u2 - u3) + x2 * (u3 - u1) + x3 * (u1 - u2)) / det;
    const e = (x1 * (y2 * u3 - y3 * u2) + x2 * (y3 * u1 - y1 * u3) + x3 * (y1 * u2 - y2 * u1)) / det;
    return [a, b, e];
  };
  const [a, cc, e] = solve(0), [b, d, f] = solve(1);
  return `matrix(${[a, b, cc, d, e, f].map((v) => v.toFixed(4)).join(" ")})`;
}
