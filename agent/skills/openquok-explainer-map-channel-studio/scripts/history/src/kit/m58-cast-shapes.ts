// Copied for m58 from the stickbook kit (src/kit/cast/shapes.ts); ours. Imports rewired to m58-* copies.
// Shape library shared by the casts: hair, hats and hand items as plain geometry with a paint ROLE per part. Each
// cast paints the roles its own way (flat-human: colours; silhouette: black with glowing flames; mannequin: colours
// on wood). Head pieces are in the STICK HEAD FRAME (head centre origin, the stick's r = 120 units, facing right, y
// down); a cast scales that frame to its own head (CastDef.headK), so stick headwear fits every cast too.
import { ellipsePts, lerp, poly, vadd, vnorm, vscale, vsub, type V } from "./m58-geom";
import type { HandProp } from "./m58-stick";
import type { CastHat, HairStyle } from "./m58-cast-types";

/** Paint roles. `hair` takes the hair colour, `main`/`band`/`brim` the hat colours, `glow` parts are emissive. */
export type Role = "hair" | "hairDk" | "main" | "mainDk" | "band" | "brim" | "gold" | "fur" | "straw" | "wood" | "metal" | "metalHi" | "paper" | "cloth" | "dark" | "glow" | "flame" | "core";
export type Part = { d: string; role: Role; op?: number };
/** `back` draws behind the head (or behind the arm for hand items), `front` over it. */
export type Parts = { back: Part[]; front: Part[] };

const E = (cx: number, cy: number, rx: number, ry: number, rot = 0) => poly(ellipsePts(cx, cy, rx, ry, 40, rot));

// ---------------------------------------------------------------- skull
/** The people casts' skull in the stick head frame (centre 0, ~104 × 118, chin toward the front-bottom). */
export const SKULL = "M 0 -118 C 62 -118 106 -78 106 -18 C 106 30 96 70 74 96 C 54 116 22 122 -6 118 C -54 112 -98 72 -104 8 C -110 -62 -64 -118 0 -118 Z";
/** Skull facing the viewer (POSES.front). */
export const SKULL_FRONT = "M 0 -118 C 66 -118 104 -76 104 -16 C 104 42 74 104 0 118 C -74 104 -104 42 -104 -16 C -104 -76 -66 -118 0 -118 Z";

// ---------------------------------------------------------------- hair (people casts)
/** Curly mop: overlapping curls along an arc. */
function curls(r0: number, a0: number, a1: number, n: number, cy = -8): string {
  const out: string[] = [];
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n);
    const rr = 26 + (i % 3) * 5;
    out.push(E(Math.cos(a) * r0, cy + Math.sin(a) * (r0 + 10), rr, rr));
  }
  return out.join(" ");
}

/** Three-quarter hairlines (head facing right): the hair stops at the forehead, comes down at the temple into a
 *  sideburn in front of the ear (ear at [-56, 10]) and wraps behind the ear to the nape. */
const SHORT = "M -96 40 C -116 -20 -98 -106 -20 -128 C 42 -138 102 -112 112 -64 C 92 -76 60 -82 28 -72 C 6 -64 -16 -54 -28 -36 L -32 2 L -42 6 C -46 -18 -64 -24 -72 -8 C -78 12 -84 34 -96 40 Z";
const FRONT_CAP = "M -106 -2 C -114 -74 -66 -128 0 -130 C 66 -128 114 -74 106 -2 C 96 -46 72 -70 40 -76 C 18 -68 -18 -68 -40 -76 C -72 -70 -96 -46 -106 -2 Z";
/** Ear centre in the three-quarter head frame (drawn over short hair, under long hair). */
export const EAR: V = [-56, 10];

/** Hair in the stick head frame. `front` covers the skull top (drawn over the head), `back` falls behind it;
 *  `coversEar` = the hair hangs over the ear (long, bob), so the ear draws under it. */
export function hairParts(style: HairStyle, front = false): Parts & { coversEar?: boolean } {
  const cap = front ? FRONT_CAP : SHORT;
  switch (style) {
    case "bald":
      return { back: [], front: [{ d: front ? "M -104 10 C -108 -16 -100 -34 -90 -44 L -78 -30 C -84 -14 -84 4 -76 22 Z M 104 10 C 108 -16 100 -34 90 -44 L 78 -30 C 84 -14 84 4 76 22 Z" : "M -36 -40 C -56 -58 -90 -52 -104 -14 C -110 14 -104 36 -94 42 C -86 30 -82 8 -74 -6 C -64 -22 -50 -28 -36 -40 Z", role: "hair" }] };
    case "buzz":
      return { back: [], front: [{ d: front ? "M -104 -10 C -110 -76 -64 -122 0 -122 C 64 -122 110 -76 104 -10 C 94 -46 70 -66 0 -70 C -70 -66 -94 -46 -104 -10 Z" : "M -94 34 C -112 -26 -94 -104 -18 -122 C 40 -130 96 -106 106 -66 C 84 -74 56 -78 28 -70 C 6 -62 -14 -52 -26 -36 L -30 0 L -42 2 C -48 -16 -64 -22 -72 -8 C -78 8 -84 28 -94 34 Z", role: "hair", op: 0.9 }] };
    case "side":
      return {
        back: [],
        front: [
          { d: front ? "M -106 -2 C -118 -84 -64 -140 6 -138 C 76 -136 118 -84 106 -6 C 98 -54 76 -84 30 -90 C 0 -60 -40 -62 -66 -70 C -88 -56 -100 -34 -106 -2 Z" : "M -96 40 C -118 -24 -100 -116 -16 -138 C 54 -152 118 -118 122 -56 C 108 -62 96 -92 56 -94 C 26 -94 2 -70 -28 -36 L -32 2 L -42 6 C -46 -18 -64 -24 -72 -8 C -78 12 -84 34 -96 40 Z", role: "hair" },
          { d: front ? "M -40 -112 C 0 -128 50 -120 74 -96 C 40 -108 0 -110 -40 -112 Z" : "M -30 -124 C 12 -138 64 -128 100 -96 C 62 -116 16 -122 -30 -124 Z", role: "hairDk", op: 0.5 },
        ],
      };
    case "curly":
      return {
        back: [{ d: front ? curls(112, Math.PI * 0.75, Math.PI * 1.1, 3, -4) : curls(114, Math.PI * 0.82, Math.PI * 1.32, 4, -4), role: "hairDk" }],
        front: [
          { d: cap, role: "hair" },
          { d: front ? curls(104, Math.PI * 1.02, Math.PI * 1.98, 9) : curls(102, Math.PI * 0.8, Math.PI * 1.8, 10, -6), role: "hair" },
        ],
      };
    case "messy": {
      const spikes: V[] = [[-96, 40], [-120, 10], [-104, -14], [-128, -50], [-96, -70], [-104, -110], [-60, -108], [-50, -148], [-14, -126], [14, -156], [34, -124], [74, -140], [78, -104], [118, -96], [96, -76], [116, -58], [60, -80], [28, -72], [-6, -60], [-28, -36], [-32, 2], [-42, 6], [-46, -18], [-64, -24], [-72, -8], [-84, 34]];
      return { back: [], front: [{ d: front ? cap : poly(spikes), role: "hair" }] };
    }
    case "long":
      return {
        coversEar: true,
        back: [{ d: front ? "M -112 -40 C -134 60 -126 160 -96 200 L 96 200 C 126 160 134 60 112 -40 Z" : "M -60 -112 C -132 -70 -138 80 -112 178 L -14 188 C -36 130 -44 60 -40 0 Z", role: "hairDk" }],
        front: [{ d: front ? "M -110 60 C -124 -56 -70 -132 0 -132 C 70 -132 124 -56 110 60 C 100 0 98 -50 60 -80 C 30 -58 -30 -58 -60 -80 C -98 -50 -100 0 -110 60 Z" : "M -104 70 C -120 -30 -98 -112 -20 -130 C 44 -140 104 -112 112 -60 C 92 -76 58 -84 26 -74 C 2 -66 -20 -52 -30 -32 C -38 10 -34 60 -26 112 L -58 120 C -82 108 -98 92 -104 70 Z", role: "hair" }],
      };
    case "bob":
      return {
        coversEar: true,
        back: [{ d: front ? "M -114 -30 C -132 40 -120 104 -84 124 L 84 124 C 120 104 132 40 114 -30 Z" : "M -50 -116 C -124 -90 -136 50 -108 118 L -16 122 C -34 80 -40 40 -38 0 Z", role: "hairDk" }],
        front: [{ d: front ? "M -114 100 C -128 -40 -72 -132 0 -132 C 72 -132 128 -40 114 100 C 104 40 98 -30 70 -70 C 40 -50 -40 -50 -70 -70 C -98 -30 -104 40 -114 100 Z" : "M -110 96 C -124 -30 -98 -112 -20 -130 C 44 -140 104 -112 112 -60 C 92 -76 58 -84 26 -74 C 2 -66 -20 -52 -30 -32 C -38 10 -36 60 -30 100 C -50 112 -92 112 -110 96 Z", role: "hair" }],
      };
    case "bun":
      return { back: [{ d: front ? E(0, -142, 44, 40) : E(-74, -112, 40, 38), role: "hair" }], front: [{ d: cap, role: "hair" }] };
    case "ponytail":
      return {
        back: [{ d: front ? "M -30 -110 C -70 -120 -130 -60 -126 40 C -124 90 -110 130 -96 150 C -100 90 -96 20 -60 -60 Z" : "M -66 -100 C -128 -96 -152 -20 -144 50 C -138 104 -122 140 -104 162 C -114 104 -110 40 -86 -30 Z", role: "hair" }],
        front: [{ d: cap, role: "hair" }],
      };
    default:
      return { back: [], front: [{ d: cap, role: "hair" }] };
  }
}

// ---------------------------------------------------------------- hats (people casts)
/** Hat parts in the stick head frame (facing right). Built-in stick hats that are really hair (`curls`, `topknot`)
 *  come back as hair. `hood` returns its shell in `back` and the rim round the face in `front`. */
export function hatParts(hat: CastHat): Parts & { hair?: HairStyle; topknot?: boolean } {
  switch (hat) {
    case "none":
      return { back: [], front: [] };
    case "curls":
      return { back: [], front: [], hair: "curly" };
    case "topknot":
      return { back: [], front: [{ d: "M -40 -114 C -40 -150 20 -164 40 -140 C 62 -112 40 -96 10 -104 C -10 -108 -26 -104 -40 -114 Z", role: "hair" }, { d: "M -14 -116 L 6 -112 L 4 -98 L -14 -102 Z", role: "paper" }], hair: "bald", topknot: true };
    case "cap":
      return {
        back: [],
        front: [
          { d: "M -108 -20 C -114 -96 -60 -140 4 -140 C 70 -140 112 -98 110 -34 C 60 -44 -40 -40 -108 -20 Z", role: "main" },
          { d: "M 70 -46 C 120 -50 168 -44 190 -30 C 170 -16 120 -18 76 -26 Z", role: "brim" },
          { d: "M -20 -138 C -2 -150 14 -150 24 -138 Z", role: "mainDk" },
          { d: "M -108 -20 C -40 -40 60 -44 110 -34 L 110 -26 C 60 -36 -40 -32 -106 -10 Z", role: "mainDk", op: 0.6 },
        ],
      };
    case "flatcap":
      return {
        back: [],
        front: [
          { d: "M -110 -22 C -116 -84 -70 -126 10 -124 C 80 -124 132 -88 150 -50 C 120 -40 60 -42 -110 -22 Z", role: "main" },
          { d: "M 96 -50 C 130 -54 150 -50 160 -42 C 140 -36 116 -38 96 -40 Z", role: "brim" },
          { d: "M -110 -22 C -20 -40 80 -46 150 -50 L 150 -42 C 80 -36 -20 -30 -108 -12 Z", role: "mainDk", op: 0.7 },
        ],
      };
    case "beanie":
      return {
        back: [],
        front: [
          { d: "M -110 -34 C -118 -110 -60 -150 4 -150 C 70 -150 118 -110 110 -36 Z", role: "main" },
          { d: "M -116 -54 C -40 -66 40 -66 116 -56 L 114 -26 C 40 -36 -40 -36 -114 -22 Z", role: "mainDk" },
          { d: E(-6, -156, 22, 20), role: "band" },
        ],
      };
    case "fedora":
      return {
        back: [],
        front: [
          { d: "M -84 -64 C -90 -120 -70 -172 -10 -176 C 20 -164 30 -164 50 -174 C 90 -170 96 -118 88 -66 Z", role: "main" },
          { d: "M -84 -84 C -30 -96 40 -96 90 -86 L 88 -64 C 40 -72 -30 -72 -84 -64 Z", role: "band" },
          { d: "M -176 -66 C -150 -82 -60 -74 0 -72 C 70 -72 150 -86 186 -64 C 150 -44 80 -52 0 -52 C -70 -52 -150 -46 -176 -66 Z", role: "brim" },
        ],
      };
    case "straw":
      return {
        back: [],
        front: [
          { d: "M -86 -60 C -92 -130 -50 -170 4 -170 C 60 -170 96 -130 90 -60 Z", role: "straw" },
          { d: "M -86 -80 C -30 -90 40 -90 90 -80 L 90 -62 C 40 -70 -30 -70 -86 -62 Z", role: "band" },
          { d: "M -214 -50 C -170 -80 -60 -76 0 -76 C 70 -76 180 -80 222 -50 C 180 -28 80 -40 0 -40 C -80 -40 -180 -28 -214 -50 Z", role: "straw" },
        ],
      };
    case "crown":
      return {
        back: [],
        front: [
          { d: "M -92 -74 L -102 -170 L -60 -122 L -30 -186 L 6 -126 L 44 -186 L 70 -122 L 106 -170 L 96 -74 C 30 -84 -30 -84 -92 -74 Z", role: "gold" },
          { d: E(-30, -190, 10, 10) + " " + E(44, -190, 10, 10) + " " + E(-102, -174, 8, 8) + " " + E(106, -174, 8, 8), role: "gold" },
          { d: E(6, -100, 12, 10) + " " + E(-56, -98, 9, 8) + " " + E(66, -98, 9, 8), role: "band" },
        ],
      };
    case "tricorn":
      return {
        back: [],
        front: [
          { d: "M -150 -60 C -150 -110 -120 -150 -40 -150 C 0 -170 40 -170 80 -150 C 140 -150 170 -110 160 -60 C 120 -84 40 -90 0 -86 C -50 -88 -110 -84 -150 -60 Z", role: "main" },
          { d: "M -150 -60 C -110 -84 -50 -88 0 -86 C 40 -90 120 -84 160 -60 L 156 -48 C 120 -72 40 -78 0 -74 C -50 -76 -110 -72 -146 -48 Z", role: "gold" },
        ],
      };
    case "sunhelmet":
      return {
        back: [],
        front: [
          { d: "M -100 -62 C -108 -140 -56 -176 6 -176 C 70 -176 112 -140 104 -62 Z", role: "main" },
          { d: "M -100 -84 C -30 -96 40 -96 104 -84 L 104 -66 C 40 -76 -30 -76 -100 -66 Z", role: "band" },
          { d: "M -176 -54 C -130 -76 -40 -70 0 -70 C 50 -70 140 -76 186 -54 C 150 -36 60 -44 0 -44 C -60 -44 -150 -36 -176 -54 Z", role: "mainDk" },
        ],
      };
    case "hood":
      return {
        back: [{ d: "M -20 -150 C -110 -150 -156 -80 -150 10 C -146 90 -110 150 -40 168 L 60 150 C 20 100 -20 40 -20 -150 Z", role: "main" }],
        front: [
          { d: "M 40 -142 C -40 -170 -132 -120 -134 -10 C -134 70 -100 130 -40 160 L -20 140 C -70 110 -104 60 -104 -10 C -100 -100 -40 -138 40 -120 Z", role: "main" },
          { d: "M 40 -142 C -40 -170 -132 -120 -134 -10 C -134 70 -100 130 -40 160 L -30 150 C -90 120 -122 70 -122 -10 C -120 -110 -50 -152 40 -132 Z", role: "fur" },
        ],
      };
    case "bandana":
      return {
        back: [{ d: "M -100 -50 C -130 -40 -150 -10 -160 20 C -140 10 -124 -6 -110 -20 C -120 10 -126 40 -120 66 C -108 30 -96 0 -90 -30 Z", role: "main" }],
        front: [
          { d: "M -110 -30 C -118 -100 -64 -140 4 -138 C 70 -136 114 -96 110 -40 C 60 -58 -40 -56 -110 -30 Z", role: "main" },
          { d: E(-40, -110, 6, 6) + " " + E(10, -120, 6, 6) + " " + E(60, -100, 6, 6) + " " + E(-80, -74, 6, 6) + " " + E(30, -80, 6, 6) + " " + E(80, -64, 5, 5), role: "paper", op: 0.9 },
        ],
      };
    case "hachimaki":
      return {
        back: [{ d: "M -100 -70 C -130 -66 -156 -40 -170 -20 C -150 -30 -130 -40 -116 -50 C -130 -20 -140 10 -140 30 C -122 6 -108 -20 -98 -50 Z", role: "paper" }],
        front: [
          { d: "M -110 -50 C -40 -76 40 -82 110 -70 L 110 -44 C 40 -56 -40 -50 -108 -26 Z", role: "paper" },
          { d: "M -110 -40 C -40 -64 40 -70 110 -58 L 110 -54 C 40 -64 -40 -58 -110 -34 Z", role: "band", op: 0.7 },
        ],
      };
    case "headcloth":
      return {
        back: [{ d: "M -60 -110 C -130 -90 -150 0 -140 120 L -40 130 C -60 60 -60 0 -40 -60 Z", role: "main" }],
        front: [
          { d: "M -112 -10 C -118 -100 -60 -140 6 -136 C 72 -132 112 -96 110 -40 C 60 -56 -40 -50 -96 -6 Z", role: "main" },
          { d: "M -112 -10 C -116 -50 -110 -80 -96 -100 L -88 -90 C -100 -60 -102 -30 -98 -6 Z M -60 -128 L -50 -118 C -70 -84 -82 -40 -84 0 L -94 0 C -92 -50 -80 -96 -60 -128 Z", role: "band", op: 0.8 },
        ],
      };
    default:
      return { back: [], front: [] };
  }
}

// ---------------------------------------------------------------- hand items (body-local, facing right)
const quadAround = (c: V, u: V, n: V, a0: number, a1: number, w0: number, w1: number): V[] => [vadd(c, vadd(vscale(u, a0), vscale(n, -w0 / 2))), vadd(c, vadd(vscale(u, a1), vscale(n, -w1 / 2))), vadd(c, vadd(vscale(u, a1), vscale(n, w1 / 2))), vadd(c, vadd(vscale(u, a0), vscale(n, w0 / 2)))];
const FLAME = (b: V, h: number, t: number, k = 1): string => {
  const sw = Math.sin(t * 11) * 6 * k + Math.sin(t * 17 + 1) * 3 * k;
  return `M ${b[0] - 22 * k} ${b[1]} C ${b[0] - 30 * k} ${b[1] - h * 0.5} ${b[0] - 6 * k + sw} ${b[1] - h * 0.7} ${b[0] + sw * 1.4} ${b[1] - h} C ${b[0] + 14 * k + sw} ${b[1] - h * 0.6} ${b[0] + 30 * k} ${b[1] - h * 0.4} ${b[0] + 22 * k} ${b[1]} Z`;
};

/** Hand item geometry for `hold`, body-local facing right. `hands` = pose.hands, `elbows` = bodyFrame elbows.
 *  `back` sits behind the holding arm, `front` over it; `light` = the flame/glass centre (for a Glow). */
export function gearParts(hold: HandProp, hands: [V, V], elbows: [V, V], t: number): Parts & { light?: V } {
  const back: Part[] = [], front: Part[] = [];
  if (hold.kind === "pitchfork" || hold.kind === "shovel") {
    const u = vnorm(vsub(hands[0], hands[1])), n: V = [-u[1], u[0]];
    const butt = vadd(hands[1], vscale(u, -90)), collar = vadd(hands[0], vscale(u, 150));
    back.push({ d: poly(quadAround(butt, u, n, 0, Math.hypot(...vsub(collar, butt)), 14, 13)), role: "wood" });
    if (hold.kind === "pitchfork") {
      const tines: string[] = [];
      for (let k = 0; k < 4; k++) {
        const o = lerp(-36, 36, k / 3);
        tines.push(poly(quadAround(vadd(collar, vscale(n, o)), u, n, 0, 170, 8, 4)));
      }
      front.push({ d: poly(quadAround(collar, u, n, -6, 10, 84, 84)), role: "metal" }, { d: tines.join(" "), role: "metal" });
    } else {
      const c = vadd(collar, vscale(u, 30));
      front.push({ d: poly(quadAround(collar, u, n, -10, 36, 22, 26)), role: "metal" }, { d: poly([vadd(c, vscale(n, -50)), vadd(vadd(c, vscale(u, 120)), vscale(n, -46)), vadd(c, vscale(u, 170)), vadd(vadd(c, vscale(u, 120)), vscale(n, 46)), vadd(c, vscale(n, 50))]), role: "metal" }, { d: poly(quadAround(vadd(c, vscale(n, -30)), u, n, 6, 120, 6, 4)), role: "metalHi", op: 0.7 });
      back.push({ d: poly(quadAround(butt, u, n, -6, 6, 60, 60)), role: "wood" });
    }
    return { back, front };
  }
  const i = hold.hand ?? 1;
  const h = hands[i];
  const fore = vnorm(vsub(h, elbows[i]));
  switch (hold.kind) {
    case "staff":
      back.push({ d: poly(quadAround([h[0] + 6, Math.min(-4, h[1] + 230)], vnorm([-0.04, -1]), [1, -0.04], 0, Math.min(h[1] + 230, -4) - h[1] + 300, 18, 14)), role: "wood" });
      front.push({ d: E(h[0] - 6, h[1] - 300 + 6, 22, 18), role: "wood" });
      return { back, front };
    case "torch": {
      const top: V = [h[0] + 8, h[1] - 130];
      back.push({ d: poly(quadAround([h[0] - 2, h[1] + 60], vnorm([0.06, -1]), [1, 0.06], 0, 190, 16, 22)), role: "wood" });
      front.push({ d: poly(quadAround(vadd(top, [0, 12]), [0, -1], [1, 0], -6, 30, 30, 34)), role: "cloth" });
      front.push({ d: FLAME(vadd(top, [0, -18]), 120, t), role: "flame" }, { d: FLAME(vadd(top, [0, -20]), 70, t + 0.2, 0.55), role: "core" });
      return { back, front, light: vadd(top, [0, -60]) };
    }
    case "lantern": {
      const c: V = [h[0], h[1] + 96];
      front.push({ d: `M ${h[0] - 24} ${h[1] + 46} Q ${h[0]} ${h[1] - 28} ${h[0] + 24} ${h[1] + 46}`, role: "dark" });
      front.push({ d: E(c[0], c[1] - 4, 27, 36), role: "glow" }, { d: FLAME([c[0], c[1] + 12], 34, t, 0.42), role: "core" });
      front.push({ d: `${poly([[c[0] - 34, c[1] - 40], [c[0] - 29, c[1] - 40], [c[0] - 29, c[1] + 38], [c[0] - 34, c[1] + 38]])} ${poly([[c[0] + 29, c[1] - 40], [c[0] + 34, c[1] - 40], [c[0] + 34, c[1] + 38], [c[0] + 29, c[1] + 38]])}`, role: "metal" });
      front.push({ d: poly([[c[0] - 36, c[1] - 40], [c[0] + 36, c[1] - 40], [c[0] + 22, c[1] - 56], [c[0] - 22, c[1] - 56]]), role: "metal" }, { d: E(c[0], c[1] - 58, 12, 6), role: "metalHi", op: 0.7 });
      front.push({ d: poly([[c[0] - 40, c[1] + 36], [c[0] + 40, c[1] + 36], [c[0] + 34, c[1] + 52], [c[0] - 34, c[1] + 52]]), role: "metal" });
      return { back, front, light: c };
    }
    case "cup":
      front.push({ d: poly([[h[0] - 4, h[1] - 50], [h[0] + 48, h[1] - 50], [h[0] + 44, h[1] + 10], [h[0], h[1] + 10]]), role: "cloth" }, { d: E(h[0] + 22, h[1] - 50, 26, 7), role: "mainDk" }, { d: `M ${h[0] + 46} ${h[1] - 38} C ${h[0] + 70} ${h[1] - 38} ${h[0] + 70} ${h[1] - 4} ${h[0] + 45} ${h[1] - 4}`, role: "dark" });
      return { back, front };
    case "scroll":
      front.push({ d: poly([[h[0] + 4, h[1] - 64], [h[0] + 96, h[1] - 74], [h[0] + 100, h[1] + 18], [h[0] + 8, h[1] + 26]]), role: "paper" }, { d: E(h[0] + 4, h[1] - 18, 13, 48), role: "paper" }, { d: E(h[0] + 100, h[1] - 28, 11, 48), role: "paper" }, { d: `M ${h[0] + 24} ${h[1] - 44} L ${h[0] + 84} ${h[1] - 50} M ${h[0] + 24} ${h[1] - 22} L ${h[0] + 84} ${h[1] - 28} M ${h[0] + 24} ${h[1]} L ${h[0] + 70} ${h[1] - 4}`, role: "dark", op: 0.4 });
      return { back, front };
    case "sword": {
      const u = vnorm(vadd(fore, [0, -1.6])), n: V = [-u[1], u[0]];
      front.push({ d: poly(quadAround(h, u, n, -40, 16, 14, 14)), role: "wood" }, { d: poly(quadAround(vadd(h, vscale(u, 20)), u, n, 0, 12, 76, 76)), role: "gold" });
      front.push({ d: poly([vadd(vadd(h, vscale(u, 32)), vscale(n, -12)), vadd(vadd(h, vscale(u, 290)), vscale(n, -8)), vadd(h, vscale(u, 330)), vadd(vadd(h, vscale(u, 290)), vscale(n, 8)), vadd(vadd(h, vscale(u, 32)), vscale(n, 12))]), role: "metal" });
      front.push({ d: poly(quadAround(vadd(h, vscale(n, -3)), u, n, 40, 290, 4, 3)), role: "metalHi", op: 0.8 });
      return { back, front };
    }
  }
  return { back, front };
}
