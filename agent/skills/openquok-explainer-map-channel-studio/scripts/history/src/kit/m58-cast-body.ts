// Copied for m58 from the stickbook kit (src/kit/cast/body.ts); ours. Imports rewired to m58-* copies.
// Body geometry shared by the casts. Everything is on the STICK'S SKELETON (bodyFrame(pose)): the same hip, chest,
// head centre, shoulders, elbows, hands, knees and ankles, so every pose, anchor (stickHead / stickHand), costume
// slot and cast shadow written for the stick works for every cast. Local units, facing right; the cast mirrors the
// whole figure with scale(dir, 1).
import { hull, lerp, poly, ribbon, signedArea, spline, vadd, vlen, vscale, vsub, ellipsePts, type V } from "./m58-geom";
import type { BodyFrame, Expr, Pose } from "./m58-stick";
import type { Who } from "./m58-cast-types";

/** Body proportions per build / gender (half-widths in local units across the spine: back side, front side). */
export type Build = { back: number; front: number; waist: number; hips: number; chest: number; shoulder: number; belly: number; limb: number };

export function buildOf(who: Who): Build {
  const f = who.gender === "f";
  const b: Build = f
    ? { back: 46, front: 44, waist: 0.84, hips: 1.12, chest: 1.04, shoulder: 0.9, belly: 0, limb: 0.88 }
    : { back: 50, front: 48, waist: 0.94, hips: 0.98, chest: 1.0, shoulder: 1.06, belly: 0, limb: 1 };
  if (who.build === "slim") return { ...b, back: b.back * 0.88, front: b.front * 0.88, limb: b.limb * 0.88 };
  if (who.build === "broad") return { ...b, back: b.back * 1.08, front: b.front * 1.06, shoulder: b.shoulder * 1.18, chest: b.chest * 1.08, limb: b.limb * 1.12 };
  if (who.build === "heavy") return { ...b, back: b.back * 1.14, front: b.front * 1.1, waist: 1.12, belly: 26, limb: b.limb * 1.14 };
  return b;
}

/** Same winding as ellipsePts: subpaths joined in one path must turn the same way, or (nonzero fill) their overlap
 *  cancels into a hole (a round cap over a limb showed the skin through the sleeve). */
const orient = (p: V[]): V[] => (signedArea(p) < 0 ? p.slice().reverse() : p);

/** Tapered limb through three joints (widths at each joint) with round ends where `caps` says (a sleeve: round at
 *  the shoulder, cut at the cuff; a trouser leg: cut at both ends): one closed path. */
export function limbD(a: V, b: V, c: V, w: [number, number, number], caps: "both" | "start" | "end" | "none" = "both"): string {
  const line = spline([a, b, c], false, 4, 0.55);
  const L1 = vlen(vsub(b, a)), L2 = vlen(vsub(c, b));
  const kb = L1 / (L1 + L2 || 1);
  const band = ribbon(line, (k) => (k < kb ? lerp(w[0], w[1], k / kb) : lerp(w[1], w[2], (k - kb) / (1 - kb || 1))));
  const start = caps === "both" || caps === "start" ? ` ${poly(ellipsePts(a[0], a[1], w[0] / 2, w[0] / 2, 20))}` : "";
  const end = caps === "both" || caps === "end" ? ` ${poly(ellipsePts(c[0], c[1], w[2] / 2, w[2] / 2, 20))}` : "";
  return poly(orient(band)) + start + end;
}

/** Spindle segment a→b (fat in the middle, like a carved limb): closed polygon. */
export function spindle(a: V, b: V, w0: number, wm: number, w1: number): V[] {
  const line = spline([a, b], false, 4);
  return ribbon(line, (k) => (k < 0.5 ? lerp(w0, wm, Math.sin(k * Math.PI)) : lerp(w1, wm, Math.sin(k * Math.PI))));
}

/** Point along the limb a→b→c at fraction k of its length (0 = a, 1 = c). */
export function alongLimb(a: V, b: V, c: V, k: number): V {
  const L1 = vlen(vsub(b, a)), L2 = vlen(vsub(c, b)), d = k * (L1 + L2);
  return d <= L1 ? vadd(a, vscale(vsub(b, a), d / (L1 || 1))) : vadd(b, vscale(vsub(c, b), (d - L1) / (L2 || 1)));
}

/** Torso outline (closed, smooth) around the spine, from the crotch to the collar line, for a build. `top` = how far
 *  above the collar line the shoulders' upper edge sits. */
export function torsoPts(F: BodyFrame, P: Pose, B: Build, top = 8): V[] {
  const fr = F.fr, arch = (P.arch ?? 6) * 0.6;
  const bk = B.back, fw = B.front;
  const pts: V[] = [
    fr(-bk * 0.92 * B.hips, -40),
    fr(-bk * 1.0 * B.hips, 0),
    fr(-bk * 0.9 * B.waist, 60),
    fr(-bk * 0.98 * B.chest, 124),
    fr(-bk * 1.0 * B.shoulder, 168),
    fr(-bk * 0.82 * B.shoulder, 186 + top * 0.6),
    fr(-bk * 0.36, 190 + top),
    fr(fw * 0.34, 190 + top),
    fr(fw * 0.8 * B.shoulder, 184 + top * 0.6),
    fr(fw * 1.04 * B.chest + (B.chest > 1.02 ? 6 : 0), 146),
    fr(fw * 0.94 * B.waist + arch + B.belly * 0.6, 98),
    fr(fw * 0.96 * B.waist + arch * 0.6 + B.belly, 52),
    fr(fw * 0.98 * B.hips + B.belly * 0.4, 8),
    fr(fw * 0.8 * B.hips, -40),
  ];
  return spline(pts, true, 4, 0.7);
}

/** Skirt / long garment hanging from the waist down to fraction `k` of the legs (0.5 ≈ mid-thigh, 1 ≈ knee,
 *  2 ≈ ankle), as the convex hull of the hips and the legs at that height, so it follows any stance. */
export function skirtPts(F: BodyFrame, B: Build, k: number, flare = 30): V[] {
  const at = (i: 0 | 1) => (k <= 1 ? vadd(F.hips[i], vscale(vsub(F.knees[i], F.hips[i]), k)) : vadd(F.knees[i], vscale(vsub(F.ankles[i], F.knees[i]), Math.min(1, k - 1))));
  const pts: V[] = [F.fr(-B.back * 1.02 * B.hips, 40), F.fr(B.front * 1.0 * B.hips, 40), F.fr(-B.back * 1.12 * B.hips, -10), F.fr(B.front * 1.1 * B.hips, -10)];
  for (const i of [0, 1] as const) {
    const q = at(i);
    pts.push(vadd(q, [-flare - 6, 6]), vadd(q, [flare + 6, 6]));
  }
  return spline(hull(pts), true, 4, 0.35);
}

/** Shoe outline at foot `f` (toe toward +x; `flip` turns it the other way for the splayed back foot). */
export function shoePts(f: V, flip = false, scale = 1): V[] {
  const sx = flip ? -1 : 1;
  const pts: V[] = [[-28, 2], [-30, -26], [-10, -38], [14, -34], [36, -22], [62, -14], [68, -2], [62, 4]];
  return spline(pts.map(([x, y]) => [f[0] + sx * x * scale, f[1] + y * scale] as V), true, 3, 0.6);
}

/** Hand outline at `h` with the forearm direction `u`: open mitt, fist (gripping) or index finger out. */
export function handD(h: V, u: V, kind: "open" | "fist" | "point", r = 17): string {
  const n: V = [-u[1], u[0]];
  const at = (a: number, o: number): V => vadd(h, vadd(vscale(u, a), vscale(n, o)));
  const rot = Math.atan2(u[1], u[0]);
  if (kind === "open") {
    const palm = ellipsePts(...at(r * 0.45, 0), r * 1.25, r * 0.92, 24, rot);
    const thumb = ellipsePts(...at(r * 0.1, -r * 0.85), r * 0.62, r * 0.36, 16, rot - 0.6);
    return `${poly(palm)} ${poly(thumb)}`;
  }
  const fist = ellipsePts(...at(r * 0.15, 0), r * 1.05, r * 1.0, 24, rot);
  const thumb = ellipsePts(...at(r * 0.55, -r * 0.82), r * 0.5, r * 0.34, 14, rot + 0.3);
  if (kind === "fist") return `${poly(fist)} ${poly(thumb)}`;
  const finger = ribbon([at(r * 0.4, -r * 0.45), at(r * 2.6, -r * 0.5)], () => r * 0.55);
  return `${poly(fist)} ${poly(orient(finger))} ${poly(ellipsePts(...at(r * 2.6, -r * 0.5), r * 0.28, r * 0.28, 12))}`;
}

/** Faceless casts show the expression with the head instead: extra neck lean and tilt (degrees) per expression. */
export const EXPR_HEAD: Record<Expr, [number, number]> = {
  neutral: [0, 0],
  joy: [-6, -8],
  angry: [10, 6],
  scared: [-8, 8],
  sad: [14, 12],
  surprised: [-10, -8],
  sly: [2, 10],
  disgust: [-6, 12],
  thinking: [0, -12],
};

/** The pose with the expression's head lean applied (faceless casts). */
export function poseWithExpr(P: Pose, face: Expr | undefined): Pose {
  const [dn, dt] = EXPR_HEAD[face ?? "neutral"];
  return dn || dt ? { ...P, neck: (P.neck ?? 0) + dn * 0.5, tilt: (P.tilt ?? 0) + dt } : P;
}
