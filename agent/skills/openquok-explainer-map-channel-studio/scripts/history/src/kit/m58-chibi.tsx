// m58 cast "chibi" (big-head figures): our own big-head cartoon people for the map-history cutaway scenes. About 2.2
// heads tall (head ≈ 46 % of the height), gumdrop head wider at the cheeks, tall oval eyes with a dark iris and one
// catch-light, short thick brows that carry the expression, flat fills + one cel tone + a warm ink outline that is a
// touch heavier along the bottom edges (an ink underlay dropped a few units). It plays the Stick's props: the stick
// skeleton (bodyFrame) is compressed into chibi proportions (chibiFrame), so every POSES entry still reads, and the
// period wardrobe comes from `who` (coat, band = side colour, hat, stache, beard, glasses). `talk` flaps the mouth.
// Local units, facing right, feet line y = 0; same overall size as the stick (head/hat top ≈ −700…−760).
import type { ReactNode } from "react";
import { clamp01, ellipsePts, hull, lerp, lerpV, mix, poly, spline, vadd, vlen, vnorm, vrot, vscale, vsub, type V } from "./m58-geom";
import { Lit } from "./m58-light";
import { useSid } from "./m58-paint";
import { bodyFrame, localLit, type Expr, type Pose, type Top } from "./m58-stick";
import { gearParts, hatParts, type Part, type Role } from "./m58-cast-shapes";
import { HAIR, SKIN } from "./m58-cast-flat-human";
import type { CastCoat, CastHat, CastMember, HairStyle, Who } from "./m58-cast-types";

/** Warm dark ink of the chibi outlines. */
export const CHIBI_INK = "#3a2118";
/** Head-local scale: the chibi head frame / the stick head (r = 120). Stick headwear authored at r = 120 fits ×this. */
export const CHIBI_HEAD_K = 1.38;
/** Side colours for `who.band` (hat band, collar tab, cuffs), shared with the m58 map fills and speech cards
 *  (src/kit/m58-chrome.tsx P): France blue, Britain red, Egypt sand gold. */
export const CHIBI_BAND = { fr: "#3466C9", eg: "#E3A43A", uk: "#D2433A", neutral: "#5f8f9a", sideA: "#b8862f", sideB: "#9a3a2e" } as const;

const INK = CHIBI_INK;
const K = CHIBI_HEAD_K;
const LW = 7;
const DROP = 2.8;
const SHADE = "#3b2a48";
const shade = (c: string, k = 0.22) => mix(c, SHADE, k);
const lite = (c: string, k = 0.14) => mix(c, "#fff8ea", k);
const E = (c: V, rx: number, ry: number, rot = 0, n = 32) => poly(ellipsePts(c[0], c[1], rx, ry, n, rot));
const n1 = (v: number) => v.toFixed(1);
const P2 = (p: V) => `${n1(p[0])} ${n1(p[1])}`;

// ---------------------------------------------------------------- skeleton (stick pose → chibi proportions)
const LEG1 = 66, LEG2 = 62, ANK = 18;
const SPINE_C = 205, NECK_C = 175;
const ARM1 = 70, ARM2 = 66;
const HEAD_RX = 122 * K, HEAD_RY = 120 * K;

/** The chibi skeleton for a pose: local units, facing right. Same fields as the stick's BodyFrame plus the feet and
 *  `sit` (0 standing .. 1 seated: the hip stays at the stick's seat height and the short legs dangle). */
export type ChibiFrame = {
  hip: V;
  chest: V;
  head: V;
  la: number;
  na: number;
  ax: V;
  nx: V;
  neckAx: V;
  shoulders: [V, V];
  elbows: [V, V];
  hands: [V, V];
  hips: [V, V];
  knees: [V, V];
  ankles: [V, V];
  feet: [V, V];
  fr: (o: number, a: number) => V;
  sit: number;
};

const ik = (a: V, b: V, l1: number, l2: number, bend: number): V => {
  const d = vsub(b, a);
  const L = Math.min(vlen(d), l1 + l2 - 0.5);
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L || 1))));
  const ang = Math.atan2(d[1], d[0]) + bend * A;
  return [a[0] + Math.cos(ang) * l1, a[1] + Math.sin(ang) * l1];
};
/** Stick spine distance (from the pelvis) → chibi spine distance: legs ×0.55, torso to the collar, neck to the
 *  head centre, then head units. */
const warpA = (a: number) =>
  a <= 0 ? a * 0.55 : a <= 190 ? (a * SPINE_C) / 190 : a <= 308 ? SPINE_C + ((a - 190) * NECK_C) / 118 : SPINE_C + NECK_C + (a - 308) * K;

/** Skeleton of a pose in chibi proportions (what <Chibi> draws): anchor costume pieces to it. */
export function chibiFrame(P: Pose): ChibiFrame {
  const S = bodyFrame(P);
  const sit = clamp01((P.hip[1] + 215) / 25);
  const hip: V = [P.hip[0] * 0.8, lerp((P.hip[1] * 150) / 296, P.hip[1], sit)];
  // a big head wants an upright body: the chibi leans 60 % of the stick's spine and half of its neck
  const la = S.la * 0.6, na = la + (S.na - S.la) * 0.5;
  const ax: V = [Math.sin(la), -Math.cos(la)], nx: V = [-ax[1], ax[0]], neckAx: V = [Math.sin(na), -Math.cos(na)];
  const fr = (o: number, a: number): V => vadd(vadd(hip, vscale(ax, a)), vscale(nx, o));
  const chest = fr(0, SPINE_C);
  const head = vadd(chest, vscale(neckAx, NECK_C));
  const front = !!P.front;
  const hips: [V, V] = [vadd(hip, [front ? -22 : -15, 10]), vadd(hip, [front ? 22 : 15, 10])];
  const ankles = ([0, 1] as const).map((i) => {
    const f = P.feet[i];
    const stand: V = [hip[0] + (f[0] - P.hip[0]) * 0.75, f[1] * 0.5 - ANK];
    const seated: V = vadd(hips[i], [LEG1 * 0.96 + i * 10, LEG2 * 0.94]);
    const want = lerpV(stand, seated, sit), d = vsub(want, hips[i]), l = vlen(d), L = (LEG1 + LEG2) * 0.985;
    return l > L ? vadd(hips[i], vscale(d, L / l)) : want;
  }) as [V, V];
  const knees = ([0, 1] as const).map((i) => ik(hips[i], ankles[i], LEG1, LEG2, -1)) as [V, V];
  const feet = ankles.map((a) => vadd(a, [0, ANK])) as [V, V];
  const shoulders: [V, V] = front ? [fr(-50, 168), fr(50, 168)] : [fr(-22, 166), fr(14, 170)];
  const inHead = (p: V) => ((p[0] - head[0]) / (HEAD_RX + 30)) ** 2 + ((p[1] - head[1]) / (HEAD_RY + 30)) ** 2 < 1 && p[1] < head[1] + HEAD_RY * 0.6;
  const hands = ([0, 1] as const).map((i) => {
    const d = vsub(P.hands[i], S.hip);
    const a = d[0] * ax[0] + d[1] * ax[1], o = d[0] * nx[0] + d[1] * nx[1];
    let oc = o * lerp(0.75, 1.25, clamp01((a - 190) / 118));
    if (front) oc = (oc < 0 || (oc === 0 && i === 0) ? -1 : 1) * Math.max(Math.abs(oc), 92);
    else oc += i ? 18 : -24;
    const sh = shoulders[i];
    const tgt = fr(oc, warpA(a));
    const v = vsub(tgt, sh), len = vlen(v), u = vnorm(v);
    const R = (ARM1 + ARM2) * 0.98 * (1 + 0.3 * Math.max(0, -u[1]));
    let h = len > R ? vadd(sh, vscale(u, R)) : tgt;
    if (i === 1 && !front && inHead(h)) {
      // the front mitt never covers the face: swing the arm forward round the head (the chin stays reachable)
      const L = vlen(vsub(h, sh));
      let th = Math.atan2(h[1] - sh[1], h[0] - sh[0]);
      for (let k = 0; k < 40 && inHead(h); k++) {
        th += th < 0 ? 0.05 : -0.05;
        h = vadd(sh, [Math.cos(th) * L, Math.sin(th) * L]);
      }
    }
    return h;
  }) as [V, V];
  const elbows = ([0, 1] as const).map((i) => {
    const k = Math.max(1, vlen(vsub(hands[i], shoulders[i])) / ((ARM1 + ARM2) * 0.995));
    return ik(shoulders[i], hands[i], ARM1 * k, ARM2 * k, P.elbows?.[i] ?? 1);
  }) as [V, V];
  return { hip, chest, head, la, na, ax, nx, neckAx, shoulders, elbows, hands, hips, knees, ankles, feet, fr, sit };
}

const ageK = (who?: Who) => (who?.age === "child" ? 0.8 : who?.age === "teen" ? 0.92 : 1);

/** Hat top above the head centre, head units (r = 120 frame). */
const HAT_TOP: Partial<Record<CastHat, number>> = {
  none: 136, kepi: 160, bicorne: 178, tophat: 208, fez: 200, navalcap: 164, pith: 198, "helmet-brodie": 166, "helmet-round": 172, turban: 196,
  keffiyeh: 150, bonnet: 170, boater: 150, beanie: 142, curls: 150, topknot: 164, crown: 196, tricorn: 170, straw: 170, sunhelmet: 176, fedora: 176,
};

/** Screen point of the head centre (speech-bubble anchor). Stand pose: local (≈ 0, −530) × s. */
export function chibiHead(p: CastMember): V {
  const F = chibiFrame(p.pose);
  const s = (p.s ?? 1) * ageK(p.who), dir = p.dir ?? 1;
  return [p.x + F.head[0] * dir * s, p.y + F.head[1] * s];
}

/** Screen point of the top of the hat (or hair): put a bubble's tail tip just above it. */
export function chibiTop(p: CastMember): V {
  const F = chibiFrame(p.pose);
  const s = (p.s ?? 1) * ageK(p.who), dir = p.dir ?? 1;
  const hat = p.who?.hat ?? p.outfit?.hat ?? "none";
  const up = vrot([0, -(HAT_TOP[hat] ?? 176) * K], ((p.pose.tilt ?? 0) * Math.PI) / 180);
  const q = vadd(F.head, up);
  return [p.x + q[0] * dir * s, p.y + q[1] * s];
}

// ---------------------------------------------------------------- drawing helpers
/** Filled shape with the warm ink outline; the ink underlay dropped by `drop` makes bottom edges a touch heavier. */
function ink(k: string, d: string, fill: string, w = LW, drop = DROP, op?: number): ReactNode {
  return (
    <g key={k} opacity={op}>
      <path d={d} fill={INK} stroke={INK} strokeWidth={w} strokeLinejoin="round" transform={`translate(0 ${n1(drop)})`} />
      <path d={d} fill={fill} stroke={INK} strokeWidth={w} strokeLinejoin="round" />
    </g>
  );
}
const line = (k: string, d: string, w: number, c = INK, op?: number): ReactNode => (
  <path key={k} d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={op} />
);

/** One closed outline round a limb through `pts` with round caps (no inner seams under an ink stroke). */
function tube(pts: V[], w: (k: number) => number): string {
  const c = spline(pts, false, 4, 0.55);
  const n = c.length;
  if (n < 2) return "";
  const Ls: V[] = [], Rs: V[] = [], tans: V[] = [], hws: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = vnorm(vsub(c[Math.min(n - 1, i + 1)], c[Math.max(0, i - 1)]));
    const nn: V = [-t[1], t[0]], hw = w(i / (n - 1)) / 2;
    Ls.push(vadd(c[i], vscale(nn, hw)));
    Rs.push(vadd(c[i], vscale(nn, -hw)));
    tans.push(t);
    hws.push(hw);
  }
  const cap = (p: V, t: V, hw: number, sgn: 1 | -1): V[] => {
    const nn: V = [-t[1], t[0]];
    return Array.from({ length: 7 }, (_, j) => {
      const a = ((j + 1) / 8) * Math.PI;
      return vadd(p, vadd(vscale(nn, sgn * Math.cos(a) * hw), vscale(t, sgn * Math.sin(a) * hw)));
    });
  };
  return poly([...Ls, ...cap(c[n - 1], tans[n - 1], hws[n - 1], 1), ...Rs.reverse(), ...cap(c[0], tans[0], hws[0], -1)]);
}

/** Chunky rounded boot at foot `f` (toe toward +x; `flip` = the splayed back foot of the front pose). */
function bootD(f: V, flip: boolean): string {
  const sx = flip ? -1 : 1;
  const pts: V[] = [[-22, 2], [-25, -18], [-14, -34], [8, -35], [22, -26], [40, -21], [52, -9], [48, 3]];
  return poly(spline(pts.map(([x, y]) => [f[0] + sx * x, f[1] + y] as V), true, 3, 0.6));
}

// ---------------------------------------------------------------- head pieces (head frame: r = 120, facing right)
const HEAD_D = "M 0 -120 C 66 -120 108 -82 116 -22 C 124 36 114 92 66 112 C 34 124 -34 124 -66 112 C -114 92 -124 36 -116 -22 C -108 -82 -66 -120 0 -120 Z";
const HAIR_CAP = "M 118 -30 C 116 -96 66 -138 -4 -136 C -78 -134 -130 -84 -126 -4 C -124 36 -114 62 -100 76 C -94 52 -86 30 -76 16 C -70 -4 -62 -20 -44 -30 C -20 -42 6 -46 24 -62 C 40 -46 66 -42 92 -44 C 102 -40 112 -36 118 -30 Z";
const HAIR_CAP_F = "M -124 10 C -130 -86 -72 -138 0 -138 C 72 -138 130 -86 124 10 C 116 -30 96 -54 64 -58 C 40 -46 16 -52 0 -66 C -16 -52 -40 -46 -64 -58 C -96 -54 -116 -30 -124 10 Z";
const EAR_P: V = [-54, 22];

type Piece = { d: string; fill?: string; line?: string; w?: number; noInk?: boolean; op?: number };
type HatShape = { back: Piece[]; front: Piece[] };

const HAT_C: Partial<Record<CastHat, string>> = {
  kepi: "#2f3d6b", bicorne: "#221c20", tophat: "#262024", fez: "#b0302c", navalcap: "#1f2a44", pith: "#e6dcc2", "helmet-brodie": "#6f6a3e", "helmet-round": "#646a5e",
  turban: "#efe8d8", keffiyeh: "#f0ece2", bonnet: "#e7c9a4", boater: "#e2c27a", beanie: "#f1ece0", cap: "#2f4a6e", flatcap: "#6b5a48", straw: "#e2c27a", tricorn: "#211b1d",
  sunhelmet: "#cdb88a", bandana: "#b8322a", hachimaki: "#f2efe6", headcloth: "#e8d9a8", fedora: "#3a3430",
};
const GOLD = "#e0b24a";
const BLACK = "#1d1614";

/** The chibi's own period hats; null = fall back to the shared people-cast hats (hatParts). */
function chibiHat(hat: CastHat, c: string, band: string, front: boolean): HatShape | null {
  const dk = shade(c, 0.28), lt = lite(c, 0.18);
  switch (hat) {
    case "kepi":
      return {
        back: [],
        front: [
          { d: "M -96 -62 C -100 -100 -92 -138 -84 -152 C -30 -160 30 -158 70 -146 C 84 -120 96 -92 104 -66 C 40 -76 -40 -74 -96 -62 Z", fill: c },
          { d: E([-7, -151], 77, 10, -0.05), fill: lt },
          { d: "M -97 -62 C -40 -74 40 -76 104 -66 L 100 -90 C 40 -98 -40 -96 -97 -86 Z", fill: band },
          { d: "M 76 -70 C 110 -72 140 -66 158 -52 C 130 -46 100 -50 74 -56 Z", fill: BLACK },
          { d: E([94, -80], 7, 7), fill: GOLD },
        ],
      };
    case "bicorne":
      return {
        back: [],
        front: [
          { d: "M -132 -62 C -126 -136 -68 -178 0 -178 C 68 -178 126 -136 132 -62 C 76 -84 -76 -84 -132 -62 Z", fill: c },
          { d: "M -120 -72 C -112 -128 -62 -166 0 -166 C 62 -166 112 -128 120 -72", line: GOLD, w: 7 },
          { d: E([46, -118], 22, 22), fill: band },
          { d: E([46, -118], 13, 13), fill: "#f4efe4", noInk: true },
          { d: E([46, -118], 6, 6), fill: "#2f4f8f", noInk: true },
        ],
      };
    case "tophat":
      return {
        back: [],
        front: [
          { d: "M -130 -76 C -110 -98 -40 -94 0 -94 C 40 -94 116 -98 136 -78 C 120 -60 60 -70 0 -70 C -60 -70 -116 -60 -130 -76 Z", fill: dk },
          { d: "M -74 -84 L -80 -200 C -30 -208 34 -208 80 -200 L 76 -84 C 30 -90 -30 -90 -74 -84 Z", fill: c },
          { d: "M -74 -84 L -76 -116 C -30 -122 30 -122 78 -116 L 76 -84 C 30 -90 -30 -90 -74 -84 Z", fill: band },
          { d: E([0, -202], 80, 11), fill: lt },
          { d: "M -40 -186 L -38 -130", line: lite(c, 0.25), w: 8, op: 0.5 },
        ],
      };
    case "fez":
      return {
        back: [{ d: "M -98 -132 L -76 -130 L -80 -88 L -102 -90 Z", fill: BLACK }],
        front: [
          { d: "M -74 -74 L -58 -190 C -20 -198 26 -198 60 -192 L 76 -78 C 30 -88 -30 -88 -74 -74 Z", fill: c },
          { d: E([1, -192], 59, 9), fill: dk },
          { d: "M 0 -196 C -40 -204 -80 -180 -88 -132", line: BLACK, w: 6 },
          { d: "M -36 -180 L -30 -90", line: lite(c, 0.3), w: 8, op: 0.4 },
        ],
      };
    case "navalcap":
      return {
        back: [],
        front: [
          { d: "M -104 -90 C -134 -110 -120 -150 -60 -158 C 0 -164 80 -160 120 -140 C 140 -124 124 -102 102 -96 C 40 -104 -40 -102 -104 -90 Z", fill: "#f2efe6" },
          { d: "M -100 -60 C -40 -72 40 -74 104 -64 L 102 -96 C 40 -104 -40 -102 -100 -92 Z", fill: c },
          { d: "M 78 -66 C 110 -68 138 -60 156 -46 C 128 -42 98 -48 74 -54 Z", fill: BLACK },
          { d: E([84, -82], 14, 10), fill: GOLD },
        ],
      };
    case "pith":
      return {
        back: [],
        front: [
          { d: "M -110 -64 C -114 -150 -60 -190 0 -190 C 64 -190 114 -150 112 -64 Z", fill: c },
          { d: "M -110 -64 L -110 -86 C -40 -96 40 -96 112 -86 L 112 -64 Z", fill: band },
          { d: "M -172 -58 C -130 -82 -40 -74 0 -74 C 50 -74 150 -82 186 -56 C 150 -38 60 -48 0 -48 C -60 -48 -150 -38 -172 -58 Z", fill: shade(c, 0.12) },
          { d: E([0, -192], 13, 8), fill: c },
        ],
      };
    case "helmet-brodie":
      return {
        back: [],
        front: [
          { d: "M -84 -76 C -86 -136 -44 -164 4 -164 C 54 -164 92 -136 90 -76 Z", fill: c },
          { d: "M -170 -78 C -130 -94 -40 -88 0 -88 C 50 -88 140 -94 178 -76 C 150 -60 60 -66 0 -66 C -60 -66 -142 -60 -170 -78 Z", fill: shade(c, 0.15) },
          { d: E([2, -164], 8, 6), fill: dk },
          { d: "M -40 -150 C -60 -130 -66 -110 -64 -92", line: lite(c, 0.3), w: 7, op: 0.6 },
        ],
      };
    case "helmet-round":
      return {
        back: [],
        front: [
          { d: "M -122 34 C -138 -40 -122 -132 -40 -160 C 30 -178 106 -142 116 -62 C 118 -52 114 -46 108 -44 C 70 -56 20 -58 -20 -50 C -50 -42 -66 -16 -72 16 C -90 20 -106 26 -122 34 Z", fill: c },
          { d: "M 108 -44 C 70 -56 20 -58 -20 -50 C -50 -42 -66 -16 -72 16 C -90 20 -106 26 -122 34", line: dk, w: 6 },
          { d: E([-44, -92], 10, 10), fill: dk },
          { d: "M -60 -140 C -20 -156 30 -158 70 -140", line: lite(c, 0.3), w: 7, op: 0.6 },
        ],
      };
    case "turban":
      return {
        back: [],
        front: [
          { d: "M -116 -36 C -138 -120 -90 -192 -6 -196 C 80 -198 134 -130 118 -42 C 70 -60 -60 -58 -116 -36 Z", fill: c },
          { d: "M -110 -60 C -40 -112 40 -132 110 -112", line: shade(c, 0.25), w: 6 },
          { d: "M -98 -104 C -40 -146 20 -168 74 -168", line: shade(c, 0.25), w: 6 },
          { d: "M -104 -44 C -20 -84 60 -94 116 -70", line: shade(c, 0.25), w: 6 },
        ],
      };
    case "keffiyeh":
      return {
        back: front ? [] : [{ d: "M -40 -130 C -130 -110 -152 -10 -150 80 C -150 140 -132 190 -110 222 L -20 204 C -40 150 -60 60 -50 -40 Z", fill: shade(c, 0.08) }],
        front: [
          front
            ? { d: "M -130 70 C -142 -70 -80 -152 0 -152 C 80 -152 142 -70 130 70 L 106 64 C 106 0 100 -40 84 -60 C 40 -70 -40 -70 -84 -60 C -100 -40 -106 0 -106 64 Z", fill: c }
            : { d: "M -124 34 C -136 -70 -90 -148 0 -150 C 80 -150 130 -102 126 -38 C 118 -42 108 -46 98 -48 C 60 -62 0 -64 -40 -52 C -70 -32 -86 0 -92 44 Z", fill: c },
          { d: "M -100 -20 L -60 -100 M -70 10 L -20 -110 M -30 -60 L 30 -130 M 40 -70 L 80 -120", line: band, w: 4, op: 0.55 },
          { d: "M -112 -84 C -40 -112 50 -114 114 -90", line: BLACK, w: 12 },
          { d: "M -110 -102 C -40 -130 50 -132 112 -108", line: BLACK, w: 9 },
        ],
      };
    case "bonnet":
      return {
        back: [],
        front: [
          front
            ? { d: "M -134 10 C -150 -100 -80 -168 0 -168 C 80 -168 150 -100 134 10 C 140 50 126 80 108 96 L 92 70 C 110 30 108 -40 70 -80 C 30 -110 -30 -110 -70 -80 C -108 -40 -110 30 -92 70 L -108 96 C -126 80 -140 50 -134 10 Z", fill: c }
            : { d: "M 104 -60 C 120 -124 60 -172 -20 -168 C -112 -162 -148 -82 -134 0 C -128 40 -112 70 -94 88 L -70 60 C -90 20 -92 -40 -66 -80 C -30 -114 40 -112 80 -64 Z", fill: c },
          { d: front ? "M -96 80 C -70 118 -24 132 0 132 M 96 80 C 70 118 24 132 0 132" : "M -70 62 C -50 92 -10 112 30 124", line: band, w: 12 },
          { d: front ? `${E([-14, 134], 14, 9, -0.4)} ${E([14, 134], 14, 9, 0.4)}` : `${E([28, 124], 14, 9, -0.5)} ${E([46, 118], 14, 9, 0.5)}`, fill: band },
          { d: E([-74, -120], 18, 18), fill: band },
          { d: E([-74, -120], 7, 7), fill: GOLD, noInk: true },
        ],
      };
    case "boater":
      return {
        back: [],
        front: [
          { d: "M -150 -70 C -110 -88 -40 -84 0 -84 C 50 -84 130 -88 160 -70 C 130 -56 60 -60 0 -60 C -60 -60 -120 -56 -150 -70 Z", fill: c },
          { d: "M -86 -76 L -86 -142 C -30 -150 30 -150 90 -142 L 90 -76 C 30 -84 -30 -84 -86 -76 Z", fill: c },
          { d: "M -86 -76 L -86 -100 C -30 -108 30 -108 90 -100 L 90 -76 C 30 -84 -30 -84 -86 -76 Z", fill: band },
          { d: E([2, -144], 88, 10), fill: lt },
        ],
      };
    case "beanie":
      return {
        back: [],
        front: [
          { d: "M -112 -38 C -118 -110 -60 -142 0 -142 C 64 -142 118 -110 114 -44 C 50 -58 -50 -58 -112 -38 Z", fill: c },
          { d: "M -100 -66 C -40 -84 40 -86 108 -72", line: band, w: 5, op: 0.7 },
        ],
      };
    default:
      return null;
  }
}

// ---------------------------------------------------------------- face
type EyeX = { kind?: "open" | "happy" | "shut"; cover: number; slant: number; sy: number; iris: number; bias: V; low?: number };
type MouthKind = "smile" | "grin" | "grit" | "wobble" | "frown" | "o" | "smirk" | "tongue" | "hmm";
type FaceX = { eyes: [EyeX, EyeX]; brows: [[number, number], [number, number]]; mouth: MouthKind; extra?: "sweat" | "tear" | "vein" };
const OPEN: EyeX = { cover: 0, slant: 0, sy: 1, iris: 0.84, bias: [0, 0] };
/** Per expression: [near, far] eyes, [near, far] brows [lift, inner-end-down degrees], mouth, extra mark. */
const FACE: Record<Expr, FaceX> = {
  neutral: { eyes: [OPEN, OPEN], brows: [[0, 0], [0, 0]], mouth: "smile" },
  joy: { eyes: [{ ...OPEN, kind: "happy" }, { ...OPEN, kind: "happy" }], brows: [[12, -10], [12, -10]], mouth: "grin" },
  angry: { eyes: [{ ...OPEN, cover: 0.36, slant: 20, sy: 0.95, iris: 0.8 }, { ...OPEN, cover: 0.36, slant: 20, sy: 0.95, iris: 0.8 }], brows: [[-8, 28], [-8, 28]], mouth: "grit", extra: "vein" },
  scared: { eyes: [{ ...OPEN, sy: 1.14, iris: 0.5 }, { ...OPEN, sy: 1.14, iris: 0.5 }], brows: [[14, -26], [14, -26]], mouth: "wobble", extra: "sweat" },
  sad: { eyes: [{ ...OPEN, cover: 0.3, slant: -18, sy: 0.95, iris: 0.8, bias: [0, 0.7] }, { ...OPEN, cover: 0.3, slant: -18, sy: 0.95, iris: 0.8, bias: [0, 0.7] }], brows: [[6, -24], [6, -24]], mouth: "frown", extra: "tear" },
  surprised: { eyes: [{ ...OPEN, sy: 1.18, iris: 0.62 }, { ...OPEN, sy: 1.18, iris: 0.62 }], brows: [[26, -4], [26, -4]], mouth: "o" },
  sly: { eyes: [{ ...OPEN, cover: 0.5, slant: 4, sy: 0.95, bias: [0.85, 0.2] }, { ...OPEN, cover: 0.5, slant: 4, sy: 0.95, bias: [0.85, 0.2] }], brows: [[-4, 12], [14, -12]], mouth: "smirk" },
  disgust: { eyes: [{ ...OPEN, cover: 0.48, low: 0.3, slant: 10, bias: [0, 0.2] }, { ...OPEN, kind: "shut" }], brows: [[-6, 20], [-2, 16]], mouth: "tongue" },
  thinking: { eyes: [{ ...OPEN, cover: 0.12, slant: -4, iris: 0.8, bias: [0.45, -0.85] }, { ...OPEN, cover: 0.12, slant: -4, iris: 0.8, bias: [0.45, -0.85] }], brows: [[16, -8], [-4, 12]], mouth: "hmm" },
};

const MOUTH_IN = "#5b1e1a";
const TONGUE = "#de7a60";
const SCLERA = "#fffaf0";

type FaceIn = { kind: Expr; look: V; blink: number; talk: number; front: boolean; tone: string; who: Who; uid: string; hairC: string; stache: NonNullable<Who["stache"]> };

function Face({ kind, look, blink, talk, front, tone, who, uid, hairC, stache }: FaceIn) {
  const X = FACE[kind];
  const out: ReactNode[] = [];
  const iris = who.eyes ?? "#3b2416";
  const browC = mix(hairC, INK, 0.45);
  const f = who.gender === "f";
  // [near, far] eye centres, size, inner-corner side (+1 = toward +x)
  const eyes: { c: V; rx: number; ry: number; inS: 1 | -1 }[] = front
    ? [{ c: [-40, 10], rx: 15, ry: 24, inS: 1 }, { c: [40, 10], rx: 15, ry: 24, inS: -1 }]
    : [{ c: [24, 10], rx: 15.5, ry: 25, inS: 1 }, { c: [88, 8], rx: 11.5, ry: 23, inS: -1 }];
  const nose: V = front ? [0, 38] : [68, 38];
  const m: V = front ? [0, 64] : [58, 66];
  const cl = (v: number) => Math.max(-1, Math.min(1, v));

  eyes.forEach((e, i) => {
    const x = X.eyes[i];
    const ry = e.ry * x.sy;
    const k = `e${i}`;
    const kind2 = blink > 0.85 && x.kind !== "happy" ? "blink" : x.kind ?? "open";
    if (kind2 === "happy") {
      out.push(line(k, `M ${P2(vadd(e.c, [-e.rx - 2, 6]))} Q ${P2(vadd(e.c, [0, -ry * 1.15]))} ${P2(vadd(e.c, [e.rx + 2, 6]))}`, 7.5));
      return;
    }
    if (kind2 === "shut") {
      out.push(line(k, `M ${P2(vadd(e.c, [-e.inS * e.rx, -ry * 0.55]))} L ${P2(vadd(e.c, [e.inS * e.rx * 0.8, 0]))} L ${P2(vadd(e.c, [-e.inS * e.rx, ry * 0.55]))}`, 6.5));
      return;
    }
    if (kind2 === "blink") {
      out.push(line(k, `M ${P2(vadd(e.c, [-e.rx - 2, 2]))} Q ${P2(vadd(e.c, [0, 10]))} ${P2(vadd(e.c, [e.rx + 2, 2]))}`, 5.5));
      return;
    }
    const g: V = [cl(look[0] + x.bias[0]), cl(look[1] + x.bias[1])];
    const cid = `${uid}${k}`;
    const ic = vadd(e.c, [g[0] * e.rx * 0.2, g[1] * ry * 0.16]);
    const eyeD = E(e.c, e.rx, ry, 0, 28);
    const cover = Math.max(x.cover, blink);
    const tn = Math.tan((x.slant * Math.PI) / 180) * e.rx;
    const yl = e.c[1] - ry + 2 * ry * cover;
    const lidIn: V = [e.c[0] + e.inS * (e.rx + 4), yl + tn];
    const lidOut: V = [e.c[0] - e.inS * (e.rx + 4), yl - tn];
    out.push(
      <g key={k}>
        <clipPath id={cid}>
          <path d={eyeD} />
        </clipPath>
        <path d={eyeD} fill={SCLERA} />
        <g clipPath={`url(#${cid})`}>
          <path d={E(ic, e.rx * x.iris, ry * x.iris * 1.02)} fill={iris} />
          <path d={E(vadd(ic, [0, ry * 0.08]), e.rx * x.iris * 0.55, ry * x.iris * 0.55)} fill="#140b08" />
          <path d={E(vadd(ic, [e.rx * 0.26, -ry * 0.3]), e.rx * 0.3, e.rx * 0.3)} fill="#ffffff" />
          {cover > 0.02 ? <path d={poly([[e.c[0] - 40, e.c[1] - 60], [e.c[0] + 40, e.c[1] - 60], lidIn[0] > lidOut[0] ? lidIn : lidOut, lidIn[0] > lidOut[0] ? lidOut : lidIn])} fill={tone} /> : null}
          {x.low ? <path d={poly([[e.c[0] - 40, e.c[1] + 60], [e.c[0] + 40, e.c[1] + 60], [e.c[0] + 40, e.c[1] + ry * (1 - 2 * x.low)], [e.c[0] - 40, e.c[1] + ry * (1 - 2 * x.low)]])} fill={tone} /> : null}
        </g>
        <path d={eyeD} fill="none" stroke={INK} strokeWidth={2.4} />
        {cover > 0.02
          ? line(`${k}l`, `M ${P2(lidOut)} L ${P2(lidIn)}`, 5)
          : line(`${k}l`, poly(ellipsePts(e.c[0], e.c[1], e.rx + 1, ry + 1, 16, 0, Math.PI * (e.inS > 0 ? 1.12 : 1.02), Math.PI * (e.inS > 0 ? 1.98 : 1.88)), false), 5)}
        {f && cover < 0.4 ? line(`${k}w`, `M ${P2(vadd(e.c, [-e.inS * e.rx * 0.85, -ry * 0.62]))} l ${n1(-e.inS * 9)} -7 M ${P2(vadd(e.c, [-e.inS * e.rx * 0.98, -ry * 0.35]))} l ${n1(-e.inS * 10)} -2`, 3.4) : null}
        {who.age === "elder" ? line(`${k}c`, `M ${P2(vadd(e.c, [-e.inS * (e.rx + 6), 4]))} l ${n1(-e.inS * 9)} -4 M ${P2(vadd(e.c, [-e.inS * (e.rx + 6), 12]))} l ${n1(-e.inS * 9)} 3`, 2.6, INK, 0.6) : null}
      </g>,
    );
  });

  // brows: short, thick, rounded; inner end down = angry, up = worried
  eyes.forEach((e, i) => {
    const [lift, ang] = X.brows[i];
    const L = e.rx * 2.3;
    const bc = vadd(e.c, [e.inS * 2, -e.ry - 18 - lift]);
    out.push(<rect key={`b${i}`} x={-L / 2} y={-6.5} width={L} height={13} rx={6.5} fill={browC} transform={`translate(${P2(bc)}) rotate(${n1(e.inS * ang)})`} />);
  });

  // nose: a tiny warm bump
  out.push(<path key="n" d={E(nose, front ? 8 : 9, 7)} fill={mix(tone, "#b4583a", 0.28)} />);
  out.push(line("n2", front ? `M ${nose[0] - 6} ${nose[1] + 7} Q ${nose[0]} ${nose[1] + 10} ${nose[0] + 6} ${nose[1] + 7}` : `M ${nose[0] - 2} ${nose[1] + 7} Q ${nose[0] + 6} ${nose[1] + 9} ${nose[0] + 10} ${nose[1] + 2}`, 2.6, INK, 0.7));

  // beard under the mouth
  const beard = who.beard ?? "none";
  const beardD = front
    ? "M -116 30 C -110 110 -50 140 0 140 C 50 140 110 110 116 30 C 100 70 60 90 30 86 C 10 92 -10 92 -30 86 C -60 90 -100 70 -116 30 Z"
    : "M -34 40 C -22 92 10 136 64 132 C 98 128 118 98 120 60 C 106 84 88 94 68 92 C 50 96 30 90 10 72 C -8 62 -22 50 -34 40 Z";
  if (beard === "beard") out.push(ink("bd", beardD, hairC, 3.5, 1.5));
  if (beard === "stubble") out.push(<path key="bd" d={beardD} fill={mix(tone, hairC, 0.3)} opacity={0.55} clipPath={`url(#${uid}hd)`} />);
  if (beard === "goatee") out.push(ink("bd", E([m[0], m[1] + 30], 12, 17), hairC, 3.5, 1.5));

  // mouth (talk flap replaces the expression's mouth)
  const [mx, my] = m;
  if (talk > 0.04) {
    const rx = 11 + 10 * talk, ry = 3 + 15 * talk;
    const dd = `M ${n1(mx - rx)} ${n1(my)} C ${n1(mx - rx)} ${n1(my - ry * 0.55)} ${n1(mx + rx)} ${n1(my - ry * 0.55)} ${n1(mx + rx)} ${n1(my)} C ${n1(mx + rx)} ${n1(my + ry * 1.7)} ${n1(mx - rx)} ${n1(my + ry * 1.7)} ${n1(mx - rx)} ${n1(my)} Z`;
    const mid = `${uid}mt`;
    out.push(
      <g key="m">
        <clipPath id={mid}>
          <path d={dd} />
        </clipPath>
        <path d={dd} fill={MOUTH_IN} />
        <g clipPath={`url(#${mid})`}>
          <path d={E([mx + rx * 0.1, my + ry * 1.25], rx * 0.62, ry * 0.6)} fill={TONGUE} />
          {talk > 0.4 ? <path d={poly([[mx - rx, my - ry], [mx + rx, my - ry], [mx + rx, my + ry * 0.12], [mx - rx, my + ry * 0.12]])} fill={SCLERA} /> : null}
        </g>
        <path d={dd} fill="none" stroke={INK} strokeWidth={3.6} strokeLinejoin="round" />
      </g>,
    );
  } else {
    const mid = `${uid}m`;
    switch (X.mouth) {
      case "smile":
        out.push(line("m", `M ${mx - 13} ${my - 2} Q ${mx} ${my + 9} ${mx + 13} ${my - 3}`, 4.6));
        break;
      case "frown":
        out.push(line("m", `M ${mx - 13} ${my + 6} Q ${mx} ${my - 6} ${mx + 13} ${my + 5}`, 4.6));
        break;
      case "smirk":
        out.push(line("m", `M ${mx - 12} ${my + 2} Q ${mx + 2} ${my + 6} ${mx + 16} ${my - 8}`, 4.6), line("m2", `M ${mx + 12} ${my - 12} L ${mx + 18} ${my - 3}`, 2.6));
        break;
      case "hmm":
        out.push(line("m", `M ${mx - 20} ${my + 4} Q ${mx - 10} ${my} ${mx - 2} ${my + 2}`, 4.6));
        break;
      case "tongue":
        out.push(
          ink("m2", `M ${mx + 2} ${my + 1} C ${mx + 2} ${my + 18} ${mx + 16} ${my + 20} ${mx + 16} ${my}`, TONGUE, 3, 1),
          line("m", `M ${mx - 16} ${my} Q ${mx - 8} ${my - 6} ${mx} ${my} Q ${mx + 8} ${my + 5} ${mx + 18} ${my - 2}`, 4.6),
        );
        break;
      case "o":
        out.push(ink("m", E([mx, my + 4], 9, 12), MOUTH_IN, 3.6, 1), <path key="m2" d={E([mx, my + 11], 5, 3.5)} fill={TONGUE} />);
        break;
      case "grin": {
        const dd = `M ${mx - 22} ${my - 6} Q ${mx} ${my - 1} ${mx + 22} ${my - 7} Q ${mx + 18} ${my + 26} ${mx} ${my + 26} Q ${mx - 18} ${my + 24} ${mx - 22} ${my - 6} Z`;
        out.push(
          <g key="m">
            <clipPath id={mid}>
              <path d={dd} />
            </clipPath>
            <path d={dd} fill={MOUTH_IN} />
            <path d={E([mx + 2, my + 22], 14, 9)} fill={TONGUE} clipPath={`url(#${mid})`} />
            <path d={dd} fill="none" stroke={INK} strokeWidth={3.6} strokeLinejoin="round" />
          </g>,
        );
        break;
      }
      case "grit": {
        const dd = poly(spline([[mx - 21, my + 6], [mx - 14, my - 5], [mx + 14, my - 5], [mx + 21, my + 6], [mx + 14, my + 12], [mx - 14, my + 12]], true, 3, 0.5));
        out.push(ink("m", dd, SCLERA, 3.6, 1), line("m2", `M ${mx - 18} ${my + 4} L ${mx + 18} ${my + 4} M ${mx - 6} ${my - 4} L ${mx - 6} ${my + 11} M ${mx + 6} ${my - 4} L ${mx + 6} ${my + 11}`, 2.2));
        break;
      }
      case "wobble": {
        const top: V[] = Array.from({ length: 7 }, (_, j) => [mx - 15 + j * 5, my - 2 + (j % 2 ? -3 : 2)] as V);
        const bot: V[] = Array.from({ length: 7 }, (_, j) => [mx + 15 - j * 5, my + 9 + (j % 2 ? 2 : -1)] as V);
        out.push(ink("m", poly([...top, ...bot]), MOUTH_IN, 3, 1));
        break;
      }
    }
  }

  // moustache over the mouth
  if (stache === "walrus") {
    const y = my - 4;
    out.push(
      ink(
        "st",
        `M ${mx - 34} ${y + 4} C ${mx - 32} ${y - 22} ${mx - 10} ${y - 24} ${mx} ${y - 17} C ${mx + 10} ${y - 24} ${mx + 32} ${y - 22} ${mx + 34} ${y + 4} C ${mx + 27} ${y + 10} ${mx + 22} ${y} ${mx + 16} ${y + 7} C ${mx + 10} ${y - 1} ${mx + 5} ${y + 8} ${mx} ${y + 2} C ${mx - 5} ${y + 8} ${mx - 10} ${y - 1} ${mx - 16} ${y + 7} C ${mx - 22} ${y} ${mx - 27} ${y + 10} ${mx - 34} ${y + 4} Z`,
        hairC,
        3.4,
        1.2,
      ),
    );
  } else if (stache === "curl") {
    const y = my - 9;
    const d = `M ${mx} ${y} C ${mx - 12} ${y - 5} ${mx - 22} ${y + 4} ${mx - 27} ${y - 6} C ${mx - 29} ${y - 13} ${mx - 23} ${y - 15} ${mx - 20} ${y - 10} M ${mx} ${y} C ${mx + 12} ${y - 5} ${mx + 22} ${y + 4} ${mx + 27} ${y - 6} C ${mx + 29} ${y - 13} ${mx + 23} ${y - 15} ${mx + 20} ${y - 10}`;
    out.push(line("st0", d, 9, INK), line("st", d, 5, hairC));
  } else if (stache === "thin") {
    const d = `M ${mx - 16} ${my - 8} Q ${mx} ${my - 13} ${mx + 16} ${my - 8}`;
    out.push(line("st0", d, 7.5, INK), line("st", d, 4, hairC));
  }

  if (who.glasses) {
    const [a, b] = eyes;
    out.push(
      <g key="gl">
        <path d={`${E(a.c, a.rx + 9, a.ry + 6)} ${E(b.c, b.rx + 8, b.ry + 6)}`} fill="#ffffff" opacity={0.18} />
        <path d={`${E(a.c, a.rx + 9, a.ry + 6)} ${E(b.c, b.rx + 8, b.ry + 6)}`} fill="none" stroke={INK} strokeWidth={3.6} />
        {line("gb", front ? `M ${a.c[0] + a.rx + 9} ${a.c[1] - 4} Q 0 ${a.c[1] - 12} ${b.c[0] - b.rx - 8} ${b.c[1] - 4}` : `M ${a.c[0] + a.rx + 9} ${a.c[1] - 4} Q ${(a.c[0] + b.c[0]) / 2 + 4} ${a.c[1] - 12} ${b.c[0] - b.rx - 8} ${b.c[1] - 4} M ${a.c[0] - a.rx - 9} ${a.c[1] - 2} L ${EAR_P[0] + 10} ${EAR_P[1] - 10}`, 3.6)}
      </g>,
    );
  }
  return <>{out}</>;
}

/** Marks drawn over the hat: sweat drop, tear, anger vein. */
function extraMark(kind: FaceX["extra"], front: boolean): ReactNode {
  const drop = (c: V, r: number) => `M ${c[0]} ${c[1] - r * 2.2} C ${c[0] + r} ${c[1] - r * 0.6} ${c[0] + r * 1.2} ${c[1] + r * 0.6} ${c[0]} ${c[1] + r * 0.8} C ${c[0] - r * 1.2} ${c[1] + r * 0.6} ${c[0] - r} ${c[1] - r * 0.6} ${c[0]} ${c[1] - r * 2.2} Z`;
  if (kind === "sweat") return ink("x", drop(front ? [-96, -60] : [-104, -50], 11), "#bfe3f2", 3, 1);
  if (kind === "tear") return ink("x", drop(front ? [-34, 46] : [30, 48], 7), "#bfe3f2", 2.6, 0.8);
  if (kind === "vein") {
    const c: V = front ? [70, -70] : [-60, -66];
    return line("x", `M ${c[0] - 14} ${c[1] - 4} Q ${c[0] - 4} ${c[1] - 4} ${c[0] - 4} ${c[1] - 14} M ${c[0] + 4} ${c[1] - 14} Q ${c[0] + 4} ${c[1] - 4} ${c[0] + 14} ${c[1] - 4} M ${c[0] + 14} ${c[1] + 4} Q ${c[0] + 4} ${c[1] + 4} ${c[0] + 4} ${c[1] + 14} M ${c[0] - 4} ${c[1] + 14} Q ${c[0] - 4} ${c[1] + 4} ${c[0] - 14} ${c[1] + 4}`, 5, "#c8402f");
  }
  return null;
}

// ---------------------------------------------------------------- hair (head frame)
function hairPieces(style: HairStyle, front: boolean, c: string): { back: Piece[]; front: Piece[] } {
  const cap: Piece = { d: front ? HAIR_CAP_F : HAIR_CAP, fill: c };
  const dk = shade(c, 0.3);
  switch (style) {
    case "bald":
      return { back: [], front: front ? [{ d: `${E([-112, 4], 16, 34)} ${E([112, 4], 16, 34)}`, fill: c }] : [{ d: E([-88, 30], 26, 40, -0.2), fill: c }] };
    case "buzz":
      return { back: [], front: [{ ...cap, fill: mix(c, "#d6b39a", 0.35) }] };
    case "long":
      return { back: [{ d: front ? "M -128 -30 C -150 60 -140 150 -110 190 L 110 190 C 140 150 150 60 128 -30 Z" : "M -40 -124 C -134 -104 -156 40 -126 176 L -24 172 C -44 100 -60 20 -40 -124 Z", fill: dk }], front: [cap] };
    case "bob":
      return { back: [{ d: front ? "M -130 -30 C -146 40 -136 104 -100 120 L 100 120 C 136 104 146 40 130 -30 Z" : "M -40 -124 C -134 -104 -150 40 -122 118 L -30 120 C -48 70 -60 20 -40 -124 Z", fill: dk }], front: [cap] };
    case "bun":
      return { back: [{ d: front ? E([0, -146], 44, 38) : E([-96, -98], 40, 38), fill: c }], front: [cap] };
    case "ponytail":
      return { back: [{ d: front ? "M -40 -120 C -90 -120 -140 -60 -136 30 C -134 90 -120 130 -104 150 C -110 90 -104 20 -70 -60 Z" : "M -80 -96 C -140 -92 -164 -20 -156 50 C -150 104 -134 140 -116 162 C -126 104 -122 40 -98 -30 Z", fill: c }], front: [cap] };
    case "curly":
      return { back: [], front: [{ d: Array.from({ length: 9 }, (_, j) => E([Math.cos(Math.PI * (1.05 + j * 0.11)) * 118, -10 + Math.sin(Math.PI * (1.05 + j * 0.11)) * 126], 28, 28)).join(" "), fill: c }, cap] };
    case "messy":
      return { back: [], front: [{ d: "M -80 -110 L -70 -160 L -40 -128 L -10 -170 L 16 -130 L 54 -160 L 60 -116 Z", fill: c }, cap] };
    case "side":
      return { back: [], front: [cap, { d: front ? "M -30 -132 C 0 -110 40 -70 90 -56" : "M -20 -134 C 20 -120 60 -90 100 -50", line: dk, w: 6 }] };
    default:
      return { back: [], front: [cap] };
  }
}

// ---------------------------------------------------------------- the figure
type Garment = CastCoat | "plain";
const GARMENT_OF: Partial<Record<Top, Garment>> = { tunic: "tunic", coat: "frock", kimono: "robe", toga: "robe", happi: "tunic", parka: "frock", flannel: "plain", bare: "plain" };
const MAIN_DEF: Record<Garment, string> = { tunic: "#3f5a8a", frock: "#2e2c34", robe: "#e2d8bf", dress: "#7a5a9a", sailor: "#f2efe6", vest: "#5a4632", plain: "#5a86a8" };
const ROLE_FIXED: Partial<Record<Role, string>> = { gold: GOLD, fur: "#d9cbb0", wood: "#8b5e34", metal: "#9aa0aa", metalHi: "#e6e9ee", paper: "#efe6cf", cloth: "#c9b28a", dark: INK, glow: "#ffd98a", flame: "#ff9a3a", core: "#fff1c2" };

/** A chibi person. Same props as <Stick> plus `who` (wardrobe) and `talk` (0..1 mouth flap). */
export function Chibi(p: CastMember) {
  const uid = useSid();
  const { s = 1, dir = 1, face = "neutral", look = [0, 0], blink = 0, outfit = {}, hold, t = 0, talk = 0 } = p;
  const who: Who = p.who ?? {};
  const P = p.pose;
  const F = chibiFrame(P);
  const { fr } = F;
  const front = !!P.front;
  const f = who.gender === "f";
  const tone = p.skin ?? who.tone ?? SKIN.tan;
  const hairC = who.hairColor ?? (who.age === "elder" ? HAIR.grey : HAIR.black);
  const garment: Garment = who.coat ?? (outfit.top ? GARMENT_OF[outfit.top] : undefined) ?? (f && who.skirt ? "dress" : "plain");
  const main = outfit.colors?.shirt ?? who.shirt ?? MAIN_DEF[garment];
  const pants = outfit.colors?.trousers ?? who.pants ?? (garment === "sailor" ? "#24304e" : "#3d3a46");
  const band = who.band ?? outfit.colors?.trim ?? "#d9b25a";
  const boots = outfit.colors?.boots ?? who.shoes ?? (garment === "robe" ? "#7a5236" : "#33241c");
  const shirtW = "#f4efe4";
  const sleeveC = garment === "vest" || garment === "plain" ? (garment === "vest" ? shirtW : main) : garment === "sailor" ? shirtW : main;
  const stache = who.stache ?? (outfit.stache ? "walrus" : "none");

  // ---- build
  const build = who.build ?? "average";
  const bk = ({ slim: 62, average: 70, broad: 76, heavy: 78 } as const)[build] + (f ? 3 : 0);
  const fw = ({ slim: 64, average: 72, broad: 78, heavy: 80 } as const)[build];
  const belly = build === "heavy" ? 22 : build === "broad" ? 6 : 0;
  const arch = (P.arch ?? 6) * 0.5;
  const torsoD = poly(
    spline(
      [
        fr(-bk * 0.8, -22), fr(-bk, 14), fr(-bk * 0.94, 74), fr(-bk * 0.8, 136), fr(-bk * 0.64, 184), fr(-bk * 0.34, 228),
        fr(fw * 0.34, 228), fr(fw * 0.68, 186), fr(fw * 0.84 + arch, 138), fr(fw * 0.98 + belly, 74), fr(fw * 1.02 + belly * 0.7, 14), fr(fw * 0.8, -22), fr(0, -32),
      ],
      true,
      4,
      0.7,
    ),
  );
  const band4 = (o0: number, o1: number, a0: number, a1: number) => poly([fr(o0, a0), fr(o1, a0), fr(o1, a1), fr(o0, a1)]);

  // ---- legs + boots
  const farC = (c: string, i: number) => (i === 0 ? shade(c, 0.2) : c);
  const legs = ([0, 1] as const).map((i) => (
    <g key={`leg${i}`}>
      {ink(`lg${i}`, tube([F.hips[i], F.knees[i], F.ankles[i]], (k) => lerp(54, 42, k)), farC(pants, i))}
      {ink(`bt${i}`, bootD(F.feet[i], front && i === 0), farC(boots, i))}
      <path d={E(vadd(F.feet[i], [front && i === 0 ? -6 : 6, -24]), 10, 5, 0)} fill="#ffffff" opacity={0.18} />
    </g>
  ));

  // ---- long garments (frock tails to the knee, robe and dress to the ankle)
  const skirtPts = (k: number, flare: number): V[] => {
    const at = (i: 0 | 1) => (k <= 1 ? lerpV(F.hips[i], F.knees[i], k) : lerpV(F.knees[i], F.ankles[i], Math.min(1, k - 1)));
    const pts: V[] = [fr(-bk * 0.95, 40), fr(fw * 0.98, 40), fr(-bk * 1.02, -10), fr(fw * 1.04 + belly * 0.5, -10)];
    for (const i of [0, 1] as const) {
      const q = at(i);
      pts.push(vadd(q, [-flare - 8, 6]), vadd(q, [flare + 8, 6]));
    }
    return spline(hull(pts), true, 4, 0.35);
  };
  const skirtK = garment === "frock" ? 1.05 : garment === "robe" ? 1.86 : garment === "dress" ? 1.95 : 0;
  const skirtD = skirtK ? poly(skirtPts(skirtK, garment === "dress" ? 40 : garment === "robe" ? 24 : 16)) : null;
  const scid = `${uid}sk`;
  const skirt = skirtD ? (
    <g key="skirt">
      {ink("sk", skirtD, main)}
      <clipPath id={scid}>
        <path d={skirtD} />
      </clipPath>
      <g clipPath={`url(#${scid})`}>
        <path d={poly([fr(-300, 100), fr(-bk * 0.35, 100), fr(-bk * 0.35, -400), fr(-300, -400)])} fill={SHADE} opacity={0.16} />
        {garment === "frock" ? <path d={poly([fr(fw * 0.4, 60), fr(300, 60), fr(300, -400), fr(fw * 0.5, -400)])} fill={shade(main, 0.3)} /> : null}
        {garment === "frock" ? line("skl", `M ${P2(fr(fw * 0.45, 40))} L ${P2(fr(fw * 0.5, -300))}`, 4) : null}
        {garment === "robe" ? line("skl", `M ${P2(fr(fw * 0.5, 30))} L ${P2(fr(fw * 0.62, -300))}`, 3.5, INK, 0.45) : null}
        {garment === "dress" ? line("skl", `M ${P2(fr(-bk * 0.3, 20))} L ${P2(fr(-bk * 0.5, -300))} M ${P2(fr(fw * 0.3, 20))} L ${P2(fr(fw * 0.55, -300))}`, 3.5, INK, 0.35) : null}
      </g>
      <path d={skirtD} fill="none" stroke={INK} strokeWidth={LW} strokeLinejoin="round" />
    </g>
  ) : null;

  // ---- torso + its details
  const tcid = `${uid}tc`;
  const btn = (o: number, a: number, r = 6, c = GOLD) => <path key={`bn${o}_${a}`} d={E(fr(o, a), r, r)} fill={c} stroke={INK} strokeWidth={2.4} />;
  const details: ReactNode[] = [];
  const ofront = fw * 0.62;
  switch (garment) {
    case "plain":
      details.push(<path key="pa" d={band4(-300, 300, 24, -300)} fill={pants} />, <path key="bl" d={band4(-300, 300, 38, 22)} fill="#4a3322" />, <path key="bk" d={E(fr(fw * 0.7, 30), 9, 10)} fill={GOLD} />);
      break;
    case "tunic":
      details.push(
        <path key="bl" d={band4(-300, 300, 50, 28)} fill="#3a2a20" />,
        <path key="bk" d={poly([fr(fw * 0.55, 54), fr(fw * 0.95, 54), fr(fw * 0.95, 24), fr(fw * 0.55, 24)])} fill={GOLD} stroke={INK} strokeWidth={2.4} />,
        btn(ofront, 90), btn(ofront, 130), btn(ofront, 168),
        <path key="cl" d={band4(-300, 300, 230, 196)} fill={band} />,
        line("clp", `M ${P2(fr(-300, 197))} L ${P2(fr(300, 197))}`, 4, shirtW),
        line("hem", `M ${P2(fr(-bk, -4))} L ${P2(fr(fw * 1.1, -4))}`, 3, INK, 0.4),
      );
      break;
    case "frock":
      details.push(
        <path key="sf" d={poly([fr(fw * 0.18, 240), fr(fw * 1.3, 240), fr(fw * 1.3, 100), fr(fw * 0.6, 92)])} fill={shirtW} />,
        <path key="lp" d={poly([fr(fw * 0.18, 240), fr(fw * 0.42, 236), fr(fw * 0.6, 92), fr(fw * 0.4, 120)])} fill={shade(main, 0.35)} />,
        <path key="tie" d={poly([fr(fw * 0.5, 214), fr(fw * 1.0, 220), fr(fw * 0.82, 196), fr(fw * 0.96, 172), fr(fw * 0.56, 194)])} fill={band} stroke={INK} strokeWidth={2.4} />,
        btn(fw * 0.5, 70, 5.5, shade(main, 0.5)), btn(fw * 0.52, 40, 5.5, shade(main, 0.5)),
      );
      break;
    case "robe":
      details.push(line("sl", `M ${P2(fr(fw * 0.62, 228))} L ${P2(fr(fw * 0.72, 150))}`, 4), line("tr", `M ${P2(fr(fw * 0.5, 228))} L ${P2(fr(fw * 0.62, 150))} L ${P2(fr(fw * 0.86, 150))}`, 4, band, 0.9));
      break;
    case "dress":
      details.push(<path key="sh" d={band4(-300, 300, 64, 40)} fill={band} />, <path key="cl" d={band4(-300, 300, 232, 206)} fill={shirtW} />, btn(fw * 0.66, 110, 5, shirtW), btn(fw * 0.66, 150, 5, shirtW));
      break;
    case "sailor":
      details.push(
        <path key="pa" d={band4(-300, 300, -12, -300)} fill={pants} />,
        <path key="cf" d={poly([fr(-bk * 1.1, 232), fr(fw * 0.2, 232), fr(-bk * 0.15, 130), fr(-bk * 1.1, 130)])} fill="#24304e" />,
        line("cs", `M ${P2(fr(-bk * 1.1, 140))} L ${P2(fr(-bk * 0.22, 140))} L ${P2(fr(fw * 0.12, 220))}`, 3.5, shirtW),
        <path key="kn" d={poly([fr(fw * 0.4, 200), fr(fw * 1.0, 196), fr(fw * 0.72, 140)])} fill={band} stroke={INK} strokeWidth={2.4} />,
      );
      break;
    case "vest":
      details.push(
        <path key="vs" d={poly([fr(-300, 240), fr(fw * 0.3, 240), fr(fw * 0.62, 120), fr(fw * 1.3, 120), fr(fw * 1.3, -12), fr(-300, -12)])} fill={main} />,
        <path key="pa" d={band4(-300, 300, -12, -300)} fill={pants} />,
        <path key="tie" d={poly([fr(fw * 0.44, 226), fr(fw * 0.86, 230), fr(fw * 0.74, 150), fr(fw * 0.58, 150)])} fill={band} stroke={INK} strokeWidth={2.4} />,
        btn(fw * 0.72, 96, 5), btn(fw * 0.74, 60, 5), btn(fw * 0.76, 24, 5),
        line("ch", `M ${P2(fr(fw * 0.74, 60))} Q ${P2(fr(fw * 0.2, 36))} ${P2(fr(-bk * 0.1, 56))}`, 3, GOLD),
      );
      break;
  }
  const torso = (
    <g key="torso">
      {ink("to", torsoD, garment === "vest" || garment === "frock" ? (garment === "vest" ? shirtW : main) : main)}
      <clipPath id={tcid}>
        <path d={torsoD} />
      </clipPath>
      <g clipPath={`url(#${tcid})`}>
        {details}
        <path d={poly([fr(-300, 300), fr(-bk * 0.42, 300), fr(-bk * 0.5, -300), fr(-300, -300)])} fill={SHADE} opacity={0.17} />
      </g>
      <path d={torsoD} fill="none" stroke={INK} strokeWidth={LW} strokeLinejoin="round" />
    </g>
  );

  // ---- arms + mittens
  const busy = (i: 0 | 1) => !!hold && (hold.kind === "pitchfork" || hold.kind === "shovel" || (hold.hand ?? 1) === i);
  const armW = garment === "robe" ? [42, 46, 50] : garment === "dress" ? [42, 34, 32] : [40, 36, 33];
  const arm = (i: 0 | 1): ReactNode => {
    const far = i === 0 && !front;
    const [a, b, c] = [F.shoulders[i], F.elbows[i], F.hands[i]];
    const u = vnorm(vsub(c, b)), n: V = [-u[1], u[0]], r = 23;
    const at = (q: number, o: number): V => vadd(c, vadd(vscale(u, q), vscale(n, o)));
    const rot = Math.atan2(u[1], u[0]);
    const skin = far ? shade(tone, 0.2) : tone;
    const kind = busy(i) ? "fist" : P.finger === i ? "point" : "open";
    const mitt: ReactNode[] =
      kind === "open"
        ? [ink(`th${i}`, E(at(r * 0.15, -r * 0.88 * (front && i === 0 ? -1 : 1)), r * 0.52, r * 0.34, rot - 0.6, 18), skin), ink(`pm${i}`, E(at(r * 0.55, 0), r * 1.1, r * 0.95, rot, 24), skin)]
        : kind === "fist"
          ? [ink(`pm${i}`, E(at(r * 0.2, 0), r * 1.02, r, rot, 24), skin), line(`fl${i}`, `M ${P2(at(r * 0.7, -r * 0.6))} Q ${P2(at(r * 1.0, 0))} ${P2(at(r * 0.7, r * 0.6))}`, 2.6, INK, 0.6)]
          : [ink(`fg${i}`, tube([at(r * 0.4, -r * 0.4), at(r * 2.4, -r * 0.45)], () => r * 0.62), skin), ink(`pm${i}`, E(at(r * 0.15, 0), r * 1.02, r, rot, 24), skin)];
    const cuff = garment === "tunic" ? band : garment === "frock" || garment === "vest" ? shirtW : null;
    return (
      <g key={`arm${i}`}>
        {mitt}
        {ink(`sl${i}`, tube([a, b, alongArm(a, b, c, 0.8)], (k) => (k < 0.5 ? lerp(armW[0], armW[1], k * 2) : lerp(armW[1], armW[2], (k - 0.5) * 2))), far ? shade(sleeveC, 0.2) : sleeveC)}
        {cuff ? ink(`cf${i}`, tube([alongArm(a, b, c, 0.74), alongArm(a, b, c, 0.8)], () => armW[2] + 2), far ? shade(cuff, 0.2) : cuff, 4, 1) : null}
        {garment === "tunic" ? line(`cp${i}`, `M ${P2(vadd(alongArm(a, b, c, 0.74), vscale(n, armW[2] / 2 + 1)))} L ${P2(vadd(alongArm(a, b, c, 0.74), vscale(n, -armW[2] / 2 - 1)))}`, 3.5, far ? shade(shirtW, 0.2) : shirtW) : null}
        {garment === "dress" ? ink(`pf${i}`, E(vadd(a, vscale(F.ax, 6)), 30, 26), far ? shade(main, 0.2) : main) : null}
        {garment === "tunic" && !far ? ink(`ep${i}`, E(vadd(a, vscale(F.ax, 16)), 30, 12, -F.la), GOLD, 4, 1.4) : null}
      </g>
    );
  };

  // ---- head
  const hat: CastHat = who.hat ?? outfit.hat ?? "none";
  const hatC = who.hatColor ?? outfit.colors?.hat ?? HAT_C[hat] ?? "#3a3430";
  const custom = chibiHat(hat, hatC, band, front);
  const shared = custom ? null : hatParts(hat);
  const roleCol = (r: Role): string =>
    ROLE_FIXED[r] ?? (r === "hair" ? hairC : r === "hairDk" ? shade(hairC, 0.3) : r === "band" ? band : r === "brim" ? shade(hatC, 0.22) : r === "mainDk" ? shade(hatC, 0.3) : hatC);
  const sharedPieces = (parts: Part[]): Piece[] => parts.map((q) => (q.role === "dark" && !q.d.includes("Z") ? { d: q.d, line: INK, w: 5 } : { d: q.d, fill: roleCol(q.role), op: q.op, noInk: q.role === "glow" || q.role === "flame" || q.role === "core" }));
  const hatBack: Piece[] = custom?.back ?? sharedPieces(shared?.back ?? []);
  const hatFront: Piece[] = custom?.front ?? sharedPieces(shared?.front ?? []);
  const style: HairStyle = shared?.hair ?? who.hair ?? (f ? "long" : "short");
  const hair = hairPieces(style, front, hairC);
  /** Paint pieces with ink; `sc` = the frame's scale (head pieces K, hand items 1) so the ink stays the body's width. */
  const paint = (q: Piece[], k: string, sc = K) =>
    q.map((x, i) =>
      x.line ? line(`${k}${i}`, x.d, x.w ?? 5, x.line, x.op) : x.noInk ? <path key={`${k}${i}`} d={x.d} fill={x.fill} opacity={x.op} /> : ink(`${k}${i}`, x.d, x.fill ?? hatC, (x.w ?? LW) / sc, DROP / sc, x.op),
    );
  const hcid = `${uid}hd`;
  const earNode = front ? (
    <g key="ears">
      {ink("ea0", E([-116, 24], 17, 23), tone, LW / K, DROP / K)}
      {ink("ea1", E([116, 24], 17, 23), tone, LW / K, DROP / K)}
      <path d={`${E([-118, 26], 8, 12)} ${E([118, 26], 8, 12)}`} fill={shade(tone, 0.3)} />
    </g>
  ) : (
    <g key="ear">
      {ink("ea", E(EAR_P, 17, 23, -0.15), tone, LW / K, DROP / K)}
      <path d={`M ${EAR_P[0] + 6} ${EAR_P[1] - 10} C ${EAR_P[0] - 8} ${EAR_P[1] - 10} ${EAR_P[0] - 8} ${EAR_P[1] + 8} ${EAR_P[0] + 4} ${EAR_P[1] + 10}`} fill="none" stroke={shade(tone, 0.4)} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
  const tilt = P.tilt ?? 0;
  const headNode = (
    <g key="head" transform={`translate(${P2(F.head)}) rotate(${n1(tilt)}) scale(${K})`}>
      {p.headBack}
      {paint(hatBack, "hb")}
      {paint(hair.back, "rb")}
      {front ? earNode : null}
      {ink("sk", HEAD_D, tone, LW / K, DROP / K)}
      <clipPath id={hcid}>
        <path d={HEAD_D} />
      </clipPath>
      {/* cel tone: the whole head in shade, then the head shifted toward the light in skin on top (clipped) */}
      <g clipPath={`url(#${hcid})`}>
        <path d={HEAD_D} fill={mix(tone, SHADE, 0.16)} />
        <path d={HEAD_D} fill={tone} transform="translate(22 -16)" />
      </g>
      <path d={HEAD_D} fill="none" stroke={INK} strokeWidth={LW / K} />
      {paint(hair.front, "rf")}
      {front ? null : earNode}
      <Face kind={face} look={look} blink={blink} talk={talk} front={front} tone={tone} who={who} uid={uid} hairC={hairC} stache={stache} />
      {paint(hatFront, "hf")}
      {extraMark(FACE[face].extra, front)}
      {p.headwear}
    </g>
  );

  // ---- hand items
  const gear = hold ? gearParts(hold, F.hands, F.elbows, t) : null;
  const clipC = p.clipBelow === undefined ? undefined : p.clipBelow > P.hip[1] ? F.hip[1] + ((p.clipBelow - P.hip[1]) * -F.hip[1]) / (-P.hip[1] || 1) : F.hip[1] + ((p.clipBelow - P.hip[1]) * SPINE_C) / 190;

  const figure = (
    <>
      {front ? null : arm(0)}
      {legs}
      {skirt}
      {torso}
      {p.held}
      {/* a hand tool's shaft runs in front of the body, under the front arm and the head */}
      {gear ? <g key="gb">{paint(sharedPieces(gear.back), "gb", 1)}</g> : null}
      {headNode}
      {front ? arm(0) : null}
      {arm(1)}
      {gear ? <g key="gf">{paint(sharedPieces(gear.front), "gf", 1)}</g> : null}
      {p.heldFront}
    </>
  );
  const lit = p.lit ? <Lit l={localLit(p.lit, dir)}>{figure}</Lit> : figure;
  const k = s * ageK(who);
  return (
    <g transform={`translate(${n1(p.x)} ${n1(p.y)}) scale(${(k * dir).toFixed(4)} ${k.toFixed(4)})`}>
      {clipC === undefined ? (
        lit
      ) : (
        <>
          <clipPath id={`${uid}cb`}>
            <rect x={-5000} y={-5000} width={10000} height={Math.max(0, 5000 + clipC)} />
          </clipPath>
          <g clipPath={`url(#${uid}cb)`}>{lit}</g>
        </>
      )}
    </g>
  );
}

/** Point along shoulder→elbow→hand at fraction k of its length. */
function alongArm(a: V, b: V, c: V, k: number): V {
  const L1 = vlen(vsub(b, a)), L2 = vlen(vsub(c, b)), d = k * (L1 + L2);
  return d <= L1 ? vadd(a, vscale(vsub(b, a), d / (L1 || 1))) : vadd(b, vscale(vsub(c, b), (d - L1) / (L2 || 1)));
}
