// Copied for m58 from the stickbook kit (src/kit/stick.tsx); ours. Imports rewired to m58-* copies.
// The kit's one character: a white round-head stick figure (head r = 120 local units, feet at y = 0, ≈ 700 tall)
// inked with tapered brush strokes. IK arms/legs with real elbows and knees, spine lean/neck/tilt/arch, nine
// expressions, a mix-and-match outfit (hat / top / bottom / kerchief / moustache / eye patch, colours per channel),
// props in hand, costume slots (`held`, `heldFront`, `headwear`, `headBack`: drawn in the rig's own frame, mirrored
// and lit by the rig) and optional per-part 2D form light + rim via <Lit> (mode C). Without `lit` the figure is flat
// colour, which mode B needs: the plate's relight filter lights the whole cast. Poses are authored facing right;
// `dir = -1` mirrors. `bodyFrame(pose)` exposes the skeleton so costume overlays never copy the rig's numbers.
import { useContext, type ReactNode } from "react";
import { brushLoop, brushStroke } from "./m58-brush";
import { ellipsePts, lerp, lerpV, mix, noise1, poly, polys, rng, samplePath, spline, vadd, vlen, vnorm, vrot, vscale, vsub, type V } from "./m58-geom";
import { Lit, type Lit2D } from "./m58-light";
import { useSid } from "./m58-paint";
import { CastCtx } from "./m58-cast-context";

/** Character ink: a touch darker than the props' INK so the cast reads on top of painted sets. */
export const STICK_INK = "#1a120c";
/** Head radius in local units. */
export const HEAD_R = 120;
const INK = STICK_INK;
const R = HEAD_R;
const EYE = "#fbfaf6";

// ---------------------------------------------------------------- public types

/** Body pose in local units, authored facing right (x forward, y down, feet line y = 0). */
export type Pose = {
  /** Pelvis (local, feet line y = 0, up negative). */
  hip: V;
  /** Spine lean in degrees, + = toward facing direction. */
  lean: number;
  /** Extra neck lean, degrees. */
  neck?: number;
  /** Head tilt, degrees. */
  tilt?: number;
  /** Foot contact points [back, front]. */
  feet: [V, V];
  /** Hand targets [back arm, front arm]; the mitts land exactly here. */
  hands: [V, V];
  /** Elbow bend sign per arm (+1 = elbow down/back). */
  elbows?: [number, number];
  /** Spine curvature (px of belly bow). */
  arch?: number;
  /** Index finger extended on this hand (0 = back, 1 = front), pointing along the forearm (POSES.point / pointUp). */
  finger?: 0 | 1;
  /** Facing the viewer: face features centred on the head and the boots splayed (POSES.front). The body, hats and
   *  hand props stay the profile rig's (square-on enough with lean 0 / arch 0 and symmetric hands and feet). */
  front?: boolean;
};

/** Facial expression. */
export type Expr = "neutral" | "joy" | "angry" | "scared" | "sad" | "surprised" | "sly" | "disgust" | "thinking";
/** Every expression, in rig-sheet order. */
export const EXPRESSIONS: Expr[] = ["neutral", "joy", "angry", "scared", "sad", "surprised", "sly", "disgust", "thinking"];

/** Headwear (`curls` and `topknot` are hair; `hood` is a parka hood with a fur ruff round the face). */
export type Hat = "none" | "flatcap" | "cap" | "headcloth" | "curls" | "straw" | "crown" | "tricorn" | "bandana" | "hachimaki" | "topknot" | "sunhelmet" | "hood";
/** Upper body: `bare` = white torso. `coat` (open long coat with lapels), `parka` (puffy jacket), `happi` (hip-length
 *  jacket) and `kimono` (robe to the ankles) have full-length sleeves; happi and kimono sleeves are wide and straight-cut. */
export type Top = "bare" | "flannel" | "tunic" | "toga" | "coat" | "parka" | "happi" | "kimono";
/** Lower body: `bib-overalls` = denim bib + seat over bare stick legs; `overalls` = bib + shorts with patch and rolled cuffs. */
export type Bottom = "none" | "bib-overalls" | "overalls" | "kilt" | "trousers";
/** Recolourable channels. Each garment has its own authored default; overriding a channel recolours it and derives its shades.
 *  `shirt` is the main colour of every top (also the hood shell); `trim` = coat lining/shirt front and cuffs, parka
 *  cuffs, happi/kimono collar band; `fur` = the hood's ruff; `sash` = toga sash and happi/kimono obi. */
export type OutfitColor = "hat" | "hatBand" | "hair" | "shirt" | "toga" | "sash" | "denim" | "kilt" | "belt" | "trousers" | "kerchief" | "stache" | "boots" | "trim" | "fur";
/** What the figure wears. Every field is optional: `{}` is the plain white stick figure. */
export type Outfit = {
  hat?: Hat;
  top?: Top;
  bottom?: Bottom;
  /** Knotted red neckerchief with white dots. */
  neck?: "kerchief" | "none";
  /** Bushy walrus moustache over the mouth. */
  stache?: boolean;
  /** Black eye patch over the back eye (any expression), strap round the head. */
  patch?: boolean;
  colors?: Partial<Record<OutfitColor, string>>;
};

/** Ready-made outfits. Spread and override: `{ ...OUTFITS.peasant, colors: { shirt: "#3f5f8a" } }`. */
export const OUTFITS = {
  /** Plain white stick figure. */
  plain: {},
  /** Night-barn farmer: tweed flat cap, red flannel, denim bib overalls. */
  farmer: { hat: "flatcap", top: "flannel", bottom: "bib-overalls" },
  /** Daylight farmer: tweed cap with peak, denim overall shorts, kerchief, moustache. */
  farmerB: { hat: "cap", top: "bare", bottom: "overalls", neck: "kerchief", stache: true },
  /** Ancient Egyptian worker: striped headcloth, bare chest, linen kilt. */
  egyptian: { hat: "headcloth", top: "bare", bottom: "kilt" },
  /** Roman citizen: curly hair, toga with a red sash. */
  roman: { hat: "curls", top: "toga" },
  /** Field peasant: wide straw hat, belted tunic, trousers. */
  peasant: { hat: "straw", top: "tunic", bottom: "trousers" },
  /** King: gold crown, purple tunic, dark trousers. */
  king: { hat: "crown", top: "tunic", bottom: "trousers", colors: { shirt: "#6a2c62", trousers: "#2e2a3c", belt: "#c9a040" } },
  /** Ship's captain: tricorn, long navy coat, dark trousers. Add `patch: true` for the eye patch. */
  captain: { hat: "tricorn", top: "coat", bottom: "trousers", colors: { trousers: "#2e2a30" } },
  /** Explorer: sun helmet, khaki coat, trousers. */
  explorer: { hat: "sunhelmet", top: "coat", bottom: "trousers", colors: { shirt: "#a8915e", trousers: "#6b5a3e" } },
  /** Scientist: white lab coat over a dark shirt front. */
  scientist: { hat: "none", top: "coat", bottom: "trousers", colors: { shirt: "#ece6d4", trim: "#3a2e2c", trousers: "#3a3530" } },
  /** Polar explorer: parka with a fur-ruffed hood, trousers. */
  polar: { hat: "hood", top: "parka", bottom: "trousers", colors: { trousers: "#2a3448" } },
  /** Edo townsman: twisted headband, indigo happi with a sash, trousers. */
  edo: { hat: "hachimaki", top: "happi", bottom: "trousers", colors: { trousers: "#2e3446" } },
} satisfies Record<string, Outfit>;

/** Item in hand. Two-handed tools (pitchfork, shovel) run through both fists; the rest sit in `hand` (default 1 = front). */
export type HandProp = { kind: "pitchfork" | "shovel" | "staff" | "torch" | "lantern" | "cup" | "scroll" | "sword"; hand?: 0 | 1 };

/** Starter poses (facing right). Copy one and tweak hands/lean for a new beat. */
export const POSES = {
  /** Relaxed stand, arms hanging. */
  stand: { hip: [0, -296], lean: 2, neck: 2, feet: [[-46, 0], [44, 0]], hands: [[-34, -252], [46, -250]], elbows: [1, 1], arch: 6 },
  /** Two-handed tool held forward and low (the barn farmer's stance). */
  tool: { hip: [-30, -250], lean: 24, neck: 14, tilt: 6, feet: [[-130, 0], [120, 0]], hands: [[150, -360], [-10, -300]], elbows: [1, 1], arch: -8 },
  /** Front arm raised high (torch, sword, wave). */
  raise: { hip: [0, -292], lean: -4, neck: -4, tilt: -4, feet: [[-60, 0], [56, 0]], hands: [[-50, -266], [96, -660]], elbows: [1, -1], arch: 4 },
  /** Front hand under the chin, back hand propping the elbow (pair with face "thinking"). */
  think: { hip: [0, -292], lean: 4, neck: 6, tilt: -6, feet: [[-44, 0], [44, 0]], hands: [[84, -362], [96, -480]], elbows: [1, 1], arch: 6 },
  /** Front hand held out at chest height (cup, scroll, lantern). */
  present: { hip: [0, -294], lean: 4, neck: 4, feet: [[-48, 0], [48, 0]], hands: [[-36, -252], [150, -430]], elbows: [1, 1], arch: 6 },
  /** Seated on a seat about 0.45 m high (hip at y −184), shins vertical, hands on the lap. Put the seat under the hip. */
  sit: { hip: [0, -184], lean: 4, neck: 4, feet: [[120, 0], [150, 0]], hands: [[104, -214], [150, -204]], elbows: [1, 1], arch: 4 },
  /** Front arm straight out at shoulder height, index finger extended toward the facing side (`finger: 1`). */
  point: { hip: [0, -294], lean: 4, neck: 2, feet: [[-50, 0], [52, 0]], hands: [[-34, -254], [240, -478]], elbows: [1, 1], arch: 6, finger: 1 },
  /** Front forearm raised beside the face, index finger pointing up ("idea!", "look up there"); the arm stays clear
   *  of the head so the face still reads. */
  pointUp: { hip: [0, -294], lean: -2, neck: -4, tilt: -6, feet: [[-50, 0], [50, 0]], hands: [[-36, -254], [140, -612]], elbows: [1, 1], arch: 4, finger: 1 },
  /** Facing the viewer: square stance, feet apart and splayed, arms hanging at the sides, face centred (`front`). */
  front: { hip: [0, -298], lean: 0, neck: 0, feet: [[-60, 0], [60, 0]], hands: [[-92, -252], [92, -252]], elbows: [1, -1], arch: 0, front: true },
} satisfies Record<string, Pose>;

/** Props of <Stick>. Only x, y and pose are required: the defaults give a plain, flat, neutral white stick figure. */
export type StickProps = {
  /** Screen position of the feet line centre. */
  x: number;
  y: number;
  /** Scale (1 = head r 120 px). */
  s?: number;
  /** +1 faces right, −1 faces left (pose is authored facing right). */
  dir?: 1 | -1;
  /** Body pose (start from one of POSES). */
  pose: Pose;
  /** Expression (default "neutral"). */
  face?: Expr;
  /** Pupil offset −1..1: x toward (+) / away from (−) the facing direction, y down (+). */
  look?: V;
  /** 0 open .. 1 closed. */
  blink?: number;
  /** What the figure wears (default {} = plain white stick figure; see OUTFITS). */
  outfit?: Outfit;
  /** Built-in item in hand; the holding mitt(s) switch to the grip shape. */
  hold?: HandProp;
  /** Costume / prop layer between the clothes and the head (the back mitt then draws on top of it): local units,
   *  authored FACING RIGHT (bodyFrame(pose) gives the anchors); the rig mirrors it with `dir`. Unlit unless `heldLit`.
   *  A node that lights itself inside the mirror takes `localLit(lit, dir)`, never the screen-space light. */
  held?: ReactNode;
  /** Like `held` but drawn last, over the head, front arm and mitts (a spoon at the lips, a book held up high). */
  heldFront?: ReactNode;
  /** Light for `held` and `heldFront`, applied outside the mirror (e.g. `{ ...lit, band: 40 }`). */
  heldLit?: Lit2D;
  /** Custom hat / hair / glasses in head-local units (head centre origin, r = 120, authored facing right). Drawn inside
   *  the head transform (follows tilt), after the built-in hat and before the front arm, mirrored and lit with
   *  `litHead` by the rig. */
  headwear?: ReactNode;
  /** Same frame as `headwear`, drawn behind the head (hood shell, hair volume, helmet back). */
  headBack?: ReactNode;
  /** 2D form light + rim (mode C). Omit for flat colour (mode B: the plate relight lights the cast). */
  lit?: Lit2D;
  /** Head/hat light (defaults to `lit`); lets the face stay readable while clothes sit deeper in shadow. */
  litHead?: Lit2D;
  /** Hide everything below this local y (feet line 0, up negative), e.g. −240 for a figure standing in a boat or
   *  behind a counter. */
  clipBelow?: number;
  /** Head colour (default "#fdfcf8", the kit's white head). Only for non-human cast such as zombies, ghosts or aliens:
   *  the channel's hero and ordinary people keep the white head. Lit and shaded by `litHead` like the clothes. */
  skin?: string;
  /** Ink-weight multiplier for every ink line (match a painted plate's line thickness in mode B). Base widths in
   *  local units: limbs 10, head outline 7, clothes outlines 4–6. */
  lw?: number;
  /** Seconds, drives small idle motion in props (flames, lantern swing, disgust mouth, hat tails). */
  t?: number;
  /** Brush wobble seed: give each character its own so two figures never ink identically. */
  seed?: number;
};

// ---------------------------------------------------------------- skeleton
const SPINE = 190;
const NECK = 118;

/** The rig's skeleton for a pose: local units, facing right (unmirrored; the drawn figure multiplies x by `dir`). */
export type BodyFrame = {
  /** Pelvis; chest = top of the torso at the collar line (neck base, where a collar or tie knot sits); head centre. */
  hip: V;
  chest: V;
  head: V;
  /** Spine angle (lean) and neck angle (lean + neck), radians. */
  la: number;
  na: number;
  /** Unit axes: up the spine, toward the facing side across the spine, up the neck. */
  ax: V;
  nx: V;
  neckAx: V;
  /** Shoulder joints, elbows and hands [back, front] (hands = pose.hands). */
  shoulders: [V, V];
  elbows: [V, V];
  hands: [V, V];
  /** Hip joints, knees and ankles [back, front]. */
  hips: [V, V];
  knees: [V, V];
  ankles: [V, V];
  /** Point `o` units toward the front and `a` units up the spine from the pelvis (follows the lean). */
  fr: (o: number, a: number) => V;
};

/** Skeleton of a pose (exactly what <Stick> draws): anchor costume pieces to it instead of copying the rig's numbers. */
export function bodyFrame(P: Pose): BodyFrame {
  const la = (P.lean * Math.PI) / 180;
  const na = ((P.lean + (P.neck ?? 0)) * Math.PI) / 180;
  const hip = P.hip;
  const chest: V = [hip[0] + Math.sin(la) * SPINE, hip[1] - Math.cos(la) * SPINE];
  const head: V = [chest[0] + Math.sin(na) * NECK, chest[1] - Math.cos(na) * NECK];
  const ax = vnorm(vsub(chest, hip)), nx: V = [-ax[1], ax[0]];
  const shoulders: [V, V] = [vadd(chest, vrot([-14, 18], la)), vadd(chest, vrot([10, 22], la))];
  const elbows = [0, 1].map((i) => ik(shoulders[i], P.hands[i], 118, 112, P.elbows?.[i] ?? 1)) as [V, V];
  const hips: [V, V] = [vadd(hip, [-16, 22]), vadd(hip, [16, 22])];
  const knees = [0, 1].map((i) => ik(hips[i], P.feet[i], 138, 132, -1)) as [V, V];
  const ankles = P.feet.map((f) => vadd(f, [0, -26])) as [V, V];
  const fr = (o: number, a: number): V => vadd(vadd(hip, vscale(ax, a)), vscale(nx, o));
  return { hip, chest, head, la, na, ax, nx, neckAx: [Math.sin(na), -Math.cos(na)], shoulders, elbows, hands: P.hands, hips, knees, ankles, fr };
}

/** Screen point of a local rig point `q` (bodyFrame units) for a placed figure. */
export const stickPoint = (p: StickProps, q: V): V => {
  const { s = 1, dir = 1 } = p;
  return [p.x + q[0] * dir * s, p.y + q[1] * s];
};

/** Screen point of the head centre (anchor speech bubbles, gags, look-at targets). */
export const stickHead = (p: StickProps): V => stickPoint(p, bodyFrame(p.pose).head);

/** Screen point of hand `i` (0 = back, 1 = front): anchor props and gags to the fist. */
export const stickHand = (p: StickProps, i: 0 | 1): V => stickPoint(p, p.pose.hands[i]);

/** A screen-space light as seen inside the figure's facing-right frame (`held`, `headwear`): x mirrored for dir −1.
 *  Use it for a <Lit> or a brushLoop `light` inside those nodes. */
export const localLit = (l: Lit2D, dir: 1 | -1 = 1): Lit2D => (dir === 1 ? l : { ...l, dir: [-l.dir[0], l.dir[1]] });

const ik = (a: V, b: V, l1: number, l2: number, bend: number): V => {
  const d = vsub(b, a);
  const L = Math.min(vlen(d), l1 + l2 - 0.5);
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L || 1))));
  const base = Math.atan2(d[1], d[0]);
  const ang = base + bend * A;
  return [a[0] + Math.cos(ang) * l1, a[1] + Math.sin(ang) * l1];
};

/** Limb: tapered brush along shoulder→elbow→hand with a rounded joint. */
const limb = (pts: V[], w0: number, w1: number, seed: number) =>
  brushStroke(spline(pts, false, 3, 0.6), { w: w0, seed, taper: [0.03, 0.08], taperPx: 14, tip: 0.55, press: 0.1, wob: 0.4, wAt: (k) => lerp(1, w1 / w0, k) });

const smoothClosed = (pts: V[]) => poly(spline(pts, true, 3, 0.55));

/** Every subpath of an SVG path string (author coords) as a polyline mapped through `m`. */
const pathPts = (d: string, m: (v: V) => V, step = 2): V[][] => samplePath(d, step).map((s) => s.pts.map(m));

/** Channel colour: the garment's authored `def` unless `colors` overrides the channel; then the override, shaded
 *  toward black (k < 0) or white (k > 0) for the garment's secondary tones. */
type Col = (ch: OutfitColor, def: string, k?: number) => string;
const palette =
  (colors: Outfit["colors"]): Col =>
  (ch, def, k = 0) => {
    const o = colors?.[ch];
    return o === undefined ? def : k === 0 ? o : mix(o, k < 0 ? "#000000" : "#ffffff", Math.abs(k));
  };

// ---------------------------------------------------------------- face
type FaceIn = { kind: Expr; look: V; blink: number; d: number; id: string; soft: string; seed: number; lw: number; t: number };

/** Shared pens for the expressions: author facing right in head-local units (eyes near [-18,-14] / [52,-16]). */
type FaceKit = {
  X: (x: number) => number;
  XV: (p: V) => V;
  nodes: ReactNode[];
  ink: V[][];
  thin: V[][];
  seed: number;
  lw: number;
  t: number;
  id: string;
  /** Pupil direction: `look` plus an expression bias, clamped to −1..1. */
  glance: (bias: V) => V;
  br: (pts: V[], w: number, sd: number, taper?: [number, number]) => V[];
  roundEye: (key: string, c: V, rx: number, ry: number, pr: number, g: V, sd: number) => void;
  lidEye: (key: string, c: V, rx: number, ry: number, pr: number, g: V, lid: V[], low: V[] | null, lidW: number, sd: number) => V[];
  blob: (key: string, pts: V[], fill: string, w: number, sd: number, tension?: number) => V[];
};

function Face({ kind, look, blink, d, id, soft, seed, lw, t }: FaceIn) {
  const X = (x: number) => x * d; // author facing right
  const XV = (p: V): V => [p[0] * d, p[1]];
  const fx = 22;
  const nodes: ReactNode[] = [];
  const ink: V[][] = [];
  const thin: V[][] = [];
  const br = (pts: V[], w: number, sd: number, taper: [number, number] = [0.25, 0.35]) => brushStroke(spline(pts.map(([x, y]) => [X(x), y] as V), false, 2), { w: w * lw, seed: seed + sd, taper, taperPx: 40, tip: 0.1, press: 0.18, wob: 0.3 });
  if (kind === "angry") {
    // eyes: far (author-left) slightly smaller; angry lids slope down to the nose; near eye squints
    const eyes = [
      { c: [fx - 44, -4] as V, s: 0.9, lid: [[-30, -18], [24, -2]] as V[], low: [[-24, 18], [22, 20]] as V[] },
      { c: [fx + 36, -8] as V, s: 1, lid: [[-24, -4], [28, -20]] as V[], low: [[-24, 13], [26, 9]] as V[] },
    ];
    eyes.forEach((e, i) => {
      const rx = 21 * e.s, ry = 25 * e.s * (1 - blink * 0.95);
      const shape = ellipsePts(X(e.c[0]), e.c[1], rx, ry, 36);
      const lidA = vadd(e.c, e.lid[0]), lidB = vadd(e.c, e.lid[1]);
      const lowA = vadd(e.c, e.low[0]), lowB = vadd(e.c, e.low[1]);
      // visible eye = between the lids
      const open: V[] = [[X(lidA[0] - 30), lidA[1] + (lidA[1] - lidB[1]) * 0.6], [X(lidB[0] + 30), lidB[1] - (lidA[1] - lidB[1]) * 0.6], [X(lowB[0] + 30), lowB[1]], [X(lowA[0] - 30), lowA[1]]];
      const cid = `${id}e${i}`;
      nodes.push(
        <g key={`e${i}`}>
          <clipPath id={cid}>
            <path d={poly(open)} />
          </clipPath>
          <g clipPath={`url(#${cid})`}>
            <path d={poly(shape)} fill={EYE} />
            {blink < 0.7 ? <circle cx={X(e.c[0] + look[0] * 9)} cy={e.c[1] + 4 + look[1] * 6} r={9.5 * e.s} fill={INK} /> : null}
            {blink < 0.5 ? <circle cx={X(e.c[0] + look[0] * 9) + 3} cy={e.c[1] + 1 + look[1] * 6} r={2.6} fill="#ffffff" /> : null}
            <path d={poly(shape)} fill="none" stroke={INK} strokeWidth={4.5 * lw} />
          </g>
        </g>,
      );
      ink.push(br([lidA, lerpV(lidA, lidB, 0.5), lidB], 7.5, i * 3, [0.15, 0.3]));
      thin.push(br([lowA, lerpV(lowA, lowB, 0.5).map((v, j) => v + (j ? 2 : 0)) as V, lowB], 3.2, i * 3 + 1));
    });
    // brows: heavy wedges, knitted; near brow arches higher (suspicion)
    ink.push(br([[fx - 82, -52], [fx - 52, -48], [fx - 20, -30]], 12, 11, [0.45, 0.12]));
    ink.push(br([[fx + 6, -36], [fx + 38, -50], [fx + 70, -58]], 12, 12, [0.12, 0.45]));
    // furrows between the brows + squint creases
    thin.push(br([[fx - 12, -58], [fx - 8, -44], [fx - 10, -34]], 3, 13));
    thin.push(br([[fx - 2, -62], [fx + 1, -50]], 2.6, 14));
    thin.push(br([[fx + 56, 22], [fx + 66, 16], [fx + 72, 6]], 2.6, 15));
    thin.push(br([[fx - 74, 20], [fx - 82, 12]], 2.4, 16));
    // mouth: gritted teeth in a lopsided snarl, corner pulled down on the far side
    const top: V[] = [[fx - 44, 62], [fx - 14, 50], [fx + 14, 49], [fx + 38, 54]];
    const bot: V[] = [[fx + 38, 54], [fx + 18, 70], [fx - 14, 74], [fx - 44, 62]];
    const mouth = spline([...top, ...bot.slice(1, -1)].map(([x, y]) => [X(x), y] as V), true, 2);
    nodes.push(
      <g key="m">
        <path d={poly(mouth)} fill="#f6f2ea" />
        <path d={poly(mouth)} fill="none" stroke="#9aa0ad" strokeWidth={6} opacity={0.35} />
      </g>,
    );
    thin.push(br([[fx - 40, 62], [fx - 10, 61], [fx + 34, 56]], 2.6, 20, [0.1, 0.1]));
    for (const tx of [-28, -12, 4, 20]) thin.push(br([[fx + tx, 52 - (tx > 0 ? 1 : 0)], [fx + tx + 1, 71 - Math.abs(tx) * 0.05]], 2.2, 21 + tx, [0.2, 0.2]));
    for (const p of brushLoop(mouth, { w: 5 * lw, seed: seed + 30, parts: 2 })) ink.push(p);
    thin.push(br([[fx - 50, 56], [fx - 46, 66], [fx - 48, 74]], 3, 31));
    thin.push(br([[fx + 44, 50], [fx + 48, 58]], 2.8, 32));
    // stubble
    const r = rng(seed + 40);
    const dots: V[][] = [];
    for (let i = 0; i < 46; i++) {
      const a = Math.PI * (0.18 + r() * 0.62), rr = R * (0.72 + r() * 0.24);
      const p: V = [Math.cos(a) * rr + X(fx * 0.4), Math.sin(a) * rr * 0.95 + 4];
      if (p[1] < 46 || Math.hypot(p[0], p[1]) > R - 6) continue;
      dots.push(ellipsePts(p[0], p[1], 1.6 + r() * 0.8, 1.6, 6));
    }
    nodes.push(<path key="st" d={polys(dots)} fill="#3c4250" opacity={0.42} />);
  } else if (kind === "joy") {
    // big eyes looking up, arched brows, laughing mouth with teeth + tongue.
    // These features aren't mirrored, only shifted toward the facing side.
    const jx = d * 16;
    const lk: V = [look[0] * d, look[1]];
    const big = 1.12;
    const eyes: V[] = [[-34 + jx, -14], [36 + jx, -16]];
    eyes.forEach((c, i) => {
      const shape = ellipsePts(c[0], c[1], 23 * big, 29 * big * (1 - blink * 0.92), 36);
      nodes.push(
        <g key={`j${i}`}>
          <path d={poly(shape)} fill={EYE} />
          {blink < 0.6 ? <circle cx={c[0] + lk[0] * 9} cy={c[1] + lk[1] * 10} r={11.5 * big * (1 - blink)} fill={INK} /> : null}
          {blink < 0.4 ? <circle cx={c[0] + lk[0] * 9 + 4} cy={c[1] + lk[1] * 10 - 4} r={3.4} fill="#ffffff" /> : null}
        </g>,
      );
      for (const p of brushLoop(shape, { w: 5.5 * lw, seed: seed + i, parts: 2 })) ink.push(p);
    });
    const [e1, e2] = eyes;
    const brow = (pts: V[], sd: number) => brushStroke(spline(pts, false, 2), { w: 6.5 * lw, seed: seed + sd, taper: [0.3, 0.35], taperPx: 30, tip: 0.15, press: 0.15 });
    ink.push(brow([[e1[0] - 26, e1[1] - 46], [e1[0], e1[1] - 60], [e1[0] + 22, e1[1] - 48]], 50));
    ink.push(brow([[e2[0] - 22, e2[1] - 50], [e2[0], e2[1] - 62], [e2[0] + 26, e2[1] - 48]], 51));
    const mouthD = `M ${-46 + jx} 26 Q ${jx + 6} 44 ${66 + jx} 18 Q ${64 + jx} 104 ${10 + jx} 110 Q ${-40 + jx} 106 ${-46 + jx} 26 Z`;
    const teethD = `M ${-60 + jx} 20 Q ${jx + 6} 40 ${80 + jx} 12 L ${80 + jx} 36 Q ${jx + 6} 60 ${-60 + jx} 42 Z`;
    const mouth = samplePath(mouthD, 2)[0].pts;
    const cid = `${id}mo`;
    nodes.push(
      <g key="jm">
        <clipPath id={cid}>
          <path d={mouthD} />
        </clipPath>
        <path d={mouthD} fill="#5b1a12" />
        <g clipPath={`url(#${cid})`}>
          <ellipse cx={14 + jx} cy={104} rx={40} ry={26} fill="#ef7f86" stroke={INK} strokeWidth={3.5 * lw} />
          <path d={`M ${14 + jx} 86 v 14`} stroke="#b84a52" strokeWidth={3} strokeLinecap="round" />
          <path d={teethD} fill="#ffffff" stroke={INK} strokeWidth={3 * lw} />
        </g>
        <g filter={soft} opacity={0.55}>
          <ellipse cx={-70 + jx} cy={34} rx={22} ry={13} fill="#ff8f86" />
          <ellipse cx={84 + jx} cy={26} rx={20} ry={12} fill="#ff8f86" />
        </g>
      </g>,
    );
    for (const p of brushLoop(mouth, { w: 6.5 * lw, seed: seed + 60, parts: 2 })) ink.push(p);
    thin.push(brushStroke(samplePath(`M ${-56 + jx} 20 q 6 -4 12 2`, 2)[0].pts, { w: 4.5 * lw, seed: 61, taper: [0.3, 0.3] }));
    thin.push(brushStroke(samplePath(`M ${74 + jx} 12 q 4 -6 10 -2`, 2)[0].pts, { w: 4.5 * lw, seed: 62, taper: [0.3, 0.3] }));
  } else {
    const ext = (pts: V[], px: number): V[] => {
      const u0 = vnorm(vsub(pts[0], pts[1])), u1 = vnorm(vsub(pts[pts.length - 1], pts[pts.length - 2]));
      return [vadd(pts[0], vscale(u0, px)), ...pts, vadd(pts[pts.length - 1], vscale(u1, px))];
    };
    const pupil = (key: string, c: V, rx: number, h: number, pr: number, g: V, hide: number) =>
      blink < hide ? (
        <g key={key}>
          <circle cx={X(c[0] + g[0] * (rx - pr) * 0.6)} cy={c[1] + g[1] * Math.max(0, h - pr) * 0.6} r={pr * (1 - blink * 0.5)} fill={INK} />
          {pr > 7 && blink < 0.4 ? <circle cx={X(c[0] + g[0] * (rx - pr) * 0.6) + pr * 0.32} cy={c[1] + g[1] * Math.max(0, h - pr) * 0.6 - pr * 0.32} r={pr * 0.28} fill="#ffffff" /> : null}
        </g>
      ) : null;
    const k: FaceKit = {
      X,
      XV,
      nodes,
      ink,
      thin,
      seed,
      lw,
      t,
      id,
      glance: (b) => [Math.max(-1, Math.min(1, look[0] + b[0])), Math.max(-1, Math.min(1, look[1] + b[1]))],
      br,
      roundEye: (key, c, rx, ry, pr, g, sd) => {
        const h = ry * (1 - blink * 0.92);
        const shape = ellipsePts(X(c[0]), c[1], rx, h, 36);
        nodes.push(
          <g key={key}>
            <path d={poly(shape)} fill={EYE} />
            {pupil("p", c, rx, h, pr, g, 0.6)}
          </g>,
        );
        ink.push(...brushLoop(shape, { w: 5.5 * lw, seed: seed + sd, parts: 2 }));
      },
      lidEye: (key, c, rx, ry, pr, g, lid, low, lidW, sd) => {
        const h = ry * (1 - blink * 0.95);
        const shape = ellipsePts(X(c[0]), c[1], rx, h, 36);
        const top = ext(lid.map((q) => vadd(c, q)), 30);
        const bot = low ? ext(low.map((q) => vadd(c, q)), 30) : ([[c[0] - rx - 40, c[1] + ry + 30], [c[0] + rx + 40, c[1] + ry + 30]] as V[]);
        const open = [...top, ...bot.slice().reverse()].map(XV);
        const cid = `${id}${key}`;
        nodes.push(
          <g key={key}>
            <clipPath id={cid}>
              <path d={poly(open)} />
            </clipPath>
            <g clipPath={`url(#${cid})`}>
              <path d={poly(shape)} fill={EYE} />
              {pupil("p", c, rx, h, pr, g, 0.7)}
              <path d={polys(brushLoop(shape, { w: 4.5 * lw, seed: seed + sd, parts: 2 }))} fill={INK} />
            </g>
          </g>,
        );
        ink.push(br(lid.map((q) => vadd(c, q)), lidW, sd + 1, [0.15, 0.3]));
        if (low) thin.push(br(low.map((q) => vadd(c, q)), 3.2, sd + 2));
        return shape;
      },
      blob: (key, pts, fill, w, sd, tension = 0.6) => {
        const sh = spline(pts.map(XV), true, 2, tension);
        nodes.push(<path key={key} d={poly(sh)} fill={fill} />);
        ink.push(...brushLoop(sh, { w: w * lw, seed: seed + sd, parts: 2 }));
        return sh;
      },
    };
    EXPR[kind](k);
  }
  return (
    <g>
      {nodes}
      <path d={polys(thin)} fill={INK} opacity={0.85} />
      <path d={polys(ink)} fill={INK} />
    </g>
  );
}

const TEAR = "#a9dcf2";

/** The seven expressions drawn with the shared FaceKit (angry and joy keep their hand-tuned code above). */
const EXPR: Record<Exclude<Expr, "angry" | "joy">, (k: FaceKit) => void> = {
  neutral: (k) => {
    const g = k.glance([0, 0]);
    k.roundEye("n0", [-18, -12], 21, 26, 10.5, g, 1);
    k.roundEye("n1", [52, -14], 22, 27, 11, g, 2);
    k.ink.push(k.br([[-40, -54], [-18, -62], [4, -56]], 7, 11, [0.3, 0.35]));
    k.ink.push(k.br([[30, -60], [54, -68], [78, -60]], 7, 12, [0.3, 0.35]));
    k.ink.push(k.br([[4, 46], [26, 54], [48, 45]], 6.5, 20, [0.3, 0.3]));
  },
  scared: (k) => {
    // wide eyes with pinprick pupils, brows pushed up in the middle, wavy clenched grimace, gloom lines on the brow
    const g = k.glance([0, 0]);
    k.roundEye("s0", [-20, -16], 25, 31, 6.5, g, 1);
    k.roundEye("s1", [54, -18], 26, 32, 7, g, 2);
    k.ink.push(k.br([[-50, -56], [-28, -62], [-10, -72], [6, -84]], 8, 11, [0.15, 0.3]));
    k.ink.push(k.br([[28, -86], [44, -76], [62, -68], [86, -60]], 8, 12, [0.3, 0.15]));
    const top: V[] = [[-20, 54], [-4, 45], [12, 53], [28, 45], [44, 53], [60, 45], [74, 52]];
    const bot: V[] = [[68, 68], [52, 76], [36, 68], [20, 76], [4, 68], [-10, 76], [-22, 66]];
    k.blob("sm", [...top, ...bot], "#f6f2ea", 5.5, 30, 0.5);
    k.thin.push(k.br([[-14, 61], [2, 62], [18, 60], [34, 62], [50, 60], [66, 61]], 2.6, 31, [0.1, 0.1]));
    for (const x of [4, 20, 36, 52]) k.thin.push(k.br([[x, 53], [x + 1, 69]], 2.2, 32 + x, [0.2, 0.2]));
    const gloom = [-30, -12, 6, 24, 42].map((x, i) => k.br([[x, -114 + (i % 2) * 6], [x + 1, -92 + (i % 2) * 6]], 3.4, 40 + i, [0.3, 0.3]));
    k.nodes.push(<path key="gl" d={polys(gloom)} fill="#4f5f8c" opacity={0.6} />);
  },
  sad: (k) => {
    // lids drooping at the outer corners, pupils down, worried brows, frown, wet eyes and a tear down the near cheek
    const g = k.glance([0, 0.6]);
    const eyes: [V, number, number, V[]][] = [
      [[-18, -10], 21, 25, [[-28, -2], [0, -14], [26, -22]]],
      [[52, -12], 22, 26, [[-26, -22], [0, -14], [28, -2]]],
    ];
    const wet: V[][] = [];
    eyes.forEach(([c, rx, ry, lid], i) => {
      k.lidEye(`d${i}`, c, rx, ry, 10.5, g, lid, null, 6.5, 1 + i * 3);
      wet.push(brushStroke(ellipsePts(k.X(c[0]), c[1], rx * 0.8, ry * 0.78, 24, 0, Math.PI * 0.18, Math.PI * 0.82), { w: 4.5, seed: k.seed + 70 + i, taper: [0.35, 0.35] }));
    });
    k.nodes.push(<path key="wet" d={polys(wet)} fill={TEAR} opacity={0.9} />);
    k.ink.push(k.br([[-46, -44], [-24, -52], [0, -66]], 8, 11, [0.3, 0.15]));
    k.ink.push(k.br([[30, -68], [56, -54], [80, -46]], 8, 12, [0.15, 0.3]));
    k.ink.push(k.br([[2, 72], [14, 59], [30, 55], [44, 59], [54, 72]], 7, 20, [0.3, 0.3]));
    const streak = brushStroke([[72, 8], [76, 26], [75, 46]].map((q) => k.XV(q as V)), { w: 6, seed: k.seed + 72, taper: [0.4, 0.2] });
    k.nodes.push(<path key="str" d={poly(streak)} fill={TEAR} opacity={0.8} />);
    k.blob("tear", [[75, 42], [83, 58], [80, 68], [70, 68], [67, 58]], TEAR, 3.2, 73, 0.6);
    k.nodes.push(<circle key="tg" cx={k.X(72)} cy={60} r={2.6} fill="#ffffff" />);
  },
  surprised: (k) => {
    // round eyes, brows shot up high, open O mouth
    const g = k.glance([0, 0]);
    k.roundEye("u0", [-20, -18], 24, 30, 9, g, 1);
    k.roundEye("u1", [54, -20], 25, 31, 9.5, g, 2);
    k.ink.push(k.br([[-44, -66], [-22, -86], [0, -74]], 8, 11, [0.3, 0.3]));
    k.ink.push(k.br([[30, -78], [54, -96], [78, -80]], 8, 12, [0.3, 0.3]));
    const o = ellipsePts(k.X(28), 64, 17, 24, 40);
    const cid = `${k.id}uo`;
    k.nodes.push(
      <g key="uo">
        <clipPath id={cid}>
          <path d={poly(o)} />
        </clipPath>
        <path d={poly(o)} fill="#5b1a12" />
        <ellipse cx={k.X(30)} cy={84} rx={15} ry={10} fill="#ef7f86" clipPath={`url(#${cid})`} />
      </g>,
    );
    k.ink.push(...brushLoop(o, { w: 6 * k.lw, seed: k.seed + 30, parts: 2 }));
  },
  sly: (k) => {
    // heavy half lids, pupils slid toward the facing side, one brow up, lopsided smirk
    const g = k.glance([0.8, 0.35]);
    k.lidEye("y0", [-18, -12], 21, 24, 10.5, g, [[-28, -8], [0, -5], [26, -9]], [[-24, 16], [0, 12], [24, 15]], 9, 1);
    k.lidEye("y1", [52, -14], 22, 25, 11, g, [[-26, -9], [0, -5], [28, -8]], [[-24, 15], [0, 12], [26, 16]], 9, 4);
    k.ink.push(k.br([[-44, -40], [-20, -44], [4, -38]], 8.5, 11, [0.3, 0.2]));
    k.ink.push(k.br([[30, -58], [54, -76], [82, -66]], 8.5, 12, [0.2, 0.3]));
    k.ink.push(k.br([[-2, 52], [20, 59], [42, 55], [60, 40]], 7, 20, [0.3, 0.12]));
    k.thin.push(k.br([[62, 30], [71, 41], [67, 54]], 3.4, 21));
  },
  disgust: (k) => {
    // ported from the hybrid rig: squeezed-shut far eye, wincing near eye, wavy open mouth with the tongue out
    const g = k.glance([0, 0.2]);
    k.ink.push(k.br([[-42, -30], [-10, -16]], 7.5, 1, [0.25, 0.05]));
    k.ink.push(k.br([[-10, -16], [-40, -2]], 7.5, 2, [0.05, 0.25]));
    k.lidEye("g1", [52, -14], 22, 22, 9, g, [[-28, -8], [0, -2], [28, -14]], null, 7, 4);
    k.ink.push(k.br([[-48, -58], [-24, -54], [-4, -40]], 8, 11, [0.3, 0.15]));
    k.ink.push(k.br([[36, -46], [60, -62], [84, -60]], 8, 12, [0.15, 0.3]));
    k.thin.push(k.br([[2, -62], [8, -66], [14, -62]], 3, 13, [0.3, 0.3]));
    k.thin.push(k.br([[4, -74], [10, -78], [16, -74]], 3, 14, [0.3, 0.3]));
    const wob = Math.sin(k.t * 9) * 2;
    const mouthD = `M -18 50 Q -2 ${34 + wob} 14 46 Q 30 ${58 - wob} 46 42 Q 62 32 70 48 Q 56 72 26 70 Q -8 72 -18 50 Z`;
    const mouth = pathPts(mouthD, k.XV)[0];
    const tongue = pathPts("M 8 64 Q 2 108 28 112 Q 52 110 44 64 Z", k.XV)[0];
    const teeth = pathPts("M -6 47 v 9 M 8 48 v 10 M 24 53 v 9 M 40 48 v 9 M 54 42 v 9", k.XV).map((s, i) => brushStroke(s, { w: 5, seed: k.seed + 90 + i, taper: [0.2, 0.2], tip: 0.5 }));
    k.nodes.push(
      <g key="gm">
        <path d={poly(mouth)} fill="#3e1810" />
        <path d={poly(tongue)} fill="#e58c86" />
        <path d={poly(brushStroke([k.XV([26, 74]), k.XV([26, 96])], { w: 3, seed: 5, taper: [0.3, 0.3] }))} fill="#b0545a" />
        <path d={polys(brushLoop(tongue, { w: 4.5 * k.lw, seed: k.seed + 80, parts: 2 }))} fill={INK} />
        <path d={polys(teeth)} fill="#ffffff" />
      </g>,
    );
    k.ink.push(...brushLoop(mouth, { w: 5.5 * k.lw, seed: k.seed + 81, parts: 2 }));
  },
  thinking: (k) => {
    // eyes rolled up toward the facing side, near brow raised high, far brow pressed down, mouth pushed to one side
    const g = k.glance([0.45, -0.8]);
    k.lidEye("k0", [-18, -12], 20, 24, 10, g, [[-28, -14], [0, -17], [26, -12]], null, 6.5, 1);
    k.roundEye("k1", [52, -16], 22, 28, 10.5, g, 2);
    k.ink.push(k.br([[-44, -42], [-20, -46], [4, -42]], 8.5, 11, [0.3, 0.2]));
    k.ink.push(k.br([[30, -74], [54, -94], [80, -82]], 8.5, 12, [0.2, 0.3]));
    k.ink.push(k.br([[-22, 62], [-6, 56], [12, 55], [24, 58]], 6.5, 20, [0.3, 0.3]));
    k.thin.push(k.br([[-30, 46], [-38, 57], [-32, 68]], 3.2, 21));
  },
};

// ---------------------------------------------------------------- hats
/** Pieces of a hat in head-local coords: `back` behind the head (unlit unless `backLit`), `shade` cast on the face
 *  (inside the head's light), `front` over the head (lit with band × `bandK`, or the head light itself when `bandK` is
 *  unset). */
type HatParts = { back?: ReactNode; backLit?: boolean; shade?: ReactNode; front?: ReactNode; bandK?: number };
type HatIn = { d: number; seed: number; lw: number; col: Col; id: string; soft: string; t: number };
/** Mirror a node authored facing right (head-local or body-local) for dir −1. */
const mir = (d: number, node: ReactNode) => (d === 1 ? node : <g transform="scale(-1 1)">{node}</g>);

function hatParts(hat: Hat, h: HatIn): HatParts {
  const brimShade = (y0: number, y1: number) => (
    <g filter={h.soft} opacity={0.5}>
      <path d={`M ${-R} ${y0} Q 0 ${y0 + 26} ${R} ${y0 - 8} L ${R} ${y1} L ${-R} ${y1} Z`} fill="#3a4258" />
    </g>
  );
  switch (hat) {
    case "flatcap":
      return {
        shade: (
          <g filter={h.soft} opacity={0.55}>
            <path d={`M ${-R} -40 Q 0 -10 ${R} -50 L ${R} -80 L ${-R} -80 Z`} fill="#3a4258" />
          </g>
        ),
        front: <FlatCap d={h.d} seed={h.seed + 300} lw={h.lw} col={h.col} />,
        bandK: 1.4,
      };
    case "headcloth":
      return Headcloth({ d: h.d, seed: h.seed, lw: h.lw, col: h.col });
    case "cap":
      return { shade: brimShade(-48, -90), front: <Cap {...h} seed={h.seed + 300} />, bandK: 1.4 };
    case "curls":
      return { front: <Curls {...h} seed={h.seed + 300} />, bandK: 1.4 };
    case "straw":
      return { shade: brimShade(-50, -96), front: <StrawHat {...h} seed={h.seed + 300} />, bandK: 1.4 };
    case "crown":
      return { shade: brimShade(-74, -110), front: <Crown {...h} seed={h.seed + 300} />, bandK: 1.4 };
    case "tricorn":
      return { shade: brimShade(-56, -120), front: mir(h.d, <Tricorn {...h} seed={h.seed + 300} />), bandK: 1.4 };
    case "bandana":
      return Bandana({ ...h, seed: h.seed + 300 });
    case "hachimaki":
      return Hachimaki({ ...h, seed: h.seed + 300 });
    case "topknot":
      return { front: mir(h.d, <Topknot {...h} seed={h.seed + 300} />), bandK: 1.4 };
    case "sunhelmet":
      return { shade: brimShade(-62, -130), front: <SunHelmet {...h} seed={h.seed + 300} />, bandK: 1.4 };
    case "hood":
      return Hood({ ...h, seed: h.seed + 300 });
    case "none":
      return {};
  }
}

function FlatCap({ d, seed, lw, col }: { d: number; seed: number; lw: number; col: Col }) {
  const X = (p: V): V => [p[0] * d, p[1]];
  const crown = spline(([[-118, -36], [-112, -88], [-66, -128], [6, -142], [78, -126], [124, -86], [126, -44], [80, -50], [10, -54], [-60, -48]] as V[]).map(X), true, 3);
  const brim = spline(([[96, -58], [150, -52], [186, -36], [176, -22], [128, -28], [96, -34]] as V[]).map(X), true, 2);
  const r = rng(seed);
  // herringbone tweed flecks
  const flecks: V[][] = [], flecks2: V[][] = [];
  for (let i = 0; i < 150; i++) {
    const p: V = [lerp(-110, 118, r()), lerp(-136, -50, r())];
    const inside = Math.hypot(p[0] / 124, (p[1] + 60) / 84) < 1;
    if (!inside) continue;
    const a = (i % 2 ? 0.6 : -0.6) + (r() - 0.5) * 0.3;
    const q: V = [p[0] + Math.cos(a) * 7, p[1] + Math.sin(a) * 7];
    (r() < 0.5 ? flecks : flecks2).push(brushStroke([X(p), X(q)], { w: 2.2, seed: i, taper: [0.3, 0.3], tip: 0.2 }));
  }
  const seams = [
    [[8, -140], [-40, -96], [-104, -50]],
    [[8, -140], [60, -98], [112, -54]],
  ].map((s, i) => brushStroke(spline((s as V[]).map(X), false, 3), { w: 2.6 * lw, seed: seed + i, taper: [0.2, 0.3] }));
  const brimC = col("hat", "#4a4038", -0.2);
  return (
    <g>
      <path d={poly(crown)} fill={col("hat", "#5e5348")} />
      <path d={polys(flecks)} fill={col("hat", "#3a322a", -0.45)} opacity={0.7} />
      <path d={polys(flecks2)} fill={col("hat", "#8e8070", 0.3)} opacity={0.6} />
      <path d={polys(seams)} fill={INK} opacity={0.55} />
      <path d={poly(brim)} fill={brimC} />
      <path d={polys(brushLoop(brim, { w: 5 * lw, seed: seed + 5, parts: 2 }))} fill={INK} />
      <path d={polys(brushLoop(crown, { w: 6 * lw, seed: seed + 6, parts: 3 }))} fill={INK} />
      <ellipse cx={8 * d} cy={-141} rx={10} ry={6} fill={brimC} stroke={INK} strokeWidth={3 * lw} />
    </g>
  );
}

function Headcloth({ d, seed, lw, col }: { d: number; seed: number; lw: number; col: Col }): HatParts {
  const X = (p: V): V => [p[0] * d, p[1]];
  const band = spline(([[-122, -64], [0, -110], [122, -64], [119, -20], [0, -66], [-119, -20]] as V[]).map(X), true, 2, 0.6);
  const tail = spline(([[-70, -40], [-132, 30], [-118, 150], [-70, 158], [-78, 60], [-30, 0]] as V[]).map(X), true, 3);
  const cloth2 = col("hat", "#efe6cf", -0.04);
  return {
    back: (
      <g>
        <path d={poly(tail)} fill={cloth2} />
        <path d={polys(brushLoop(tail, { w: 5 * lw, seed, parts: 2 }))} fill={INK} />
      </g>
    ),
    front: (
      <g>
        <path d={poly(band)} fill={col("hat", "#f4ecd6")} />
        <path d={polys([brushStroke(spline(([[-118, -50], [0, -95], [118, -50]] as V[]).map(X), false, 3), { w: 5, seed: seed + 1, taper: [0.05, 0.05] })])} fill={col("hatBand", "#b9473a")} />
        <path d={polys([brushStroke(spline(([[-118, -40], [0, -85], [118, -40]] as V[]).map(X), false, 3), { w: 3, seed: seed + 2, taper: [0.05, 0.05] })])} fill={col("hatBand", "#2f5d8a", -0.45)} />
        <path d={polys(brushLoop(band, { w: 5.5 * lw, seed: seed + 3, parts: 2 }))} fill={INK} />
        <g transform={`translate(${-d * 114} -30)`}>
          <path d={`M 0 0 q ${-d * 26} -18 ${-d * 34} 4 q ${d * 16} 14 ${d * 34} -4 Z`} fill={cloth2} stroke={INK} strokeWidth={4 * lw} strokeLinejoin="round" />
          <ellipse rx={15} ry={12} fill={cloth2} stroke={INK} strokeWidth={4 * lw} />
        </g>
      </g>
    ),
  };
}

/** Tweed cap with a short peak toward the facing side (from the hybrid rig, re-inked). */
function Cap({ d, seed, lw, col, id, soft }: HatIn) {
  const X = (p: V): V => [p[0] * d, p[1]];
  const crown = pathPts("M -124 -36 C -134 -110 -46 -160 22 -154 C 98 -150 138 -106 128 -46 Q 8 -76 -124 -36 Z", X, 3)[0];
  const peak = pathPts("M 36 -70 Q 140 -88 184 -52 Q 150 -30 58 -46 Z", X, 3)[0];
  const band = brushStroke(pathPts("M -122 -42 Q 8 -82 126 -52", X, 3)[0], { w: 10, seed: seed + 1, taper: [0.05, 0.05], tip: 0.6, press: 0.08 });
  const r = rng(seed);
  const dark: V[][] = [], light: V[][] = [];
  for (let row = 0; row < 6; row++) {
    for (let x = -116; x <= 116; x += 15) {
      const p: V = [x + (r() - 0.5) * 6, -140 + row * 17 + (row % 2) * 4];
      if (Math.hypot(p[0] / 128, (p[1] + 52) / 104) > 1) continue;
      (r() < 0.6 ? dark : light).push(brushStroke([X(p), X([p[0] + 7, p[1] + (row % 2 ? -6 : 6)])], { w: 2.2, seed: row * 40 + x, taper: [0.3, 0.3], tip: 0.2 }));
    }
  }
  const cid = `${id}cap`;
  return (
    <g>
      <clipPath id={cid}>
        <path d={poly(crown)} />
      </clipPath>
      <path d={poly(crown)} fill={col("hat", "#8d7a5a")} />
      <g clipPath={`url(#${cid})`}>
        <path d={polys(dark)} fill={col("hat", "#4a3c2a", -0.5)} opacity={0.5} />
        <path d={polys(light)} fill={col("hat", "#bba98a", 0.35)} opacity={0.5} />
        <path d={poly(brushStroke(pathPts("M -134 -58 Q -64 -150 30 -152", X, 3)[0], { w: 36, seed: seed + 2, taper: [0.2, 0.3] }))} fill={col("hat", "#3b3024", -0.6)} opacity={0.3} filter={soft} />
      </g>
      <path d={poly(band)} fill={col("hatBand", "#3e3426")} />
      <path d={polys(brushLoop(crown, { w: 6 * lw, seed: seed + 3, parts: 3 }))} fill={INK} />
      <path d={poly(peak)} fill={col("hat", "#5d4f3a", -0.35)} />
      <path d={poly(brushStroke(pathPts("M 60 -60 Q 130 -74 168 -52", X, 3)[0], { w: 2.4 * lw, seed: seed + 4, taper: [0.3, 0.3] }))} fill={INK} opacity={0.5} />
      <path d={polys(brushLoop(peak, { w: 5 * lw, seed: seed + 5, parts: 2 }))} fill={INK} />
      <ellipse cx={20 * d} cy={-152} rx={12} ry={7} fill={col("hat", "#6f5f45", -0.2)} stroke={INK} strokeWidth={3.5 * lw} />
    </g>
  );
}

/** Curly hair: scalloped hairline over the top of the head and a lock at the back temple (from the hybrid rig, re-inked). */
function Curls({ d, seed, lw, col }: HatIn) {
  const X = (p: V): V => [p[0] * d, p[1]];
  const arcs = Array.from({ length: 12 }, (_, i) => {
    const a = Math.PI * (1.1 + (i + 1) * 0.067);
    return `A 18 18 0 0 1 ${(Math.cos(a) * 124).toFixed(1)} ${(Math.sin(a) * 124).toFixed(1)}`;
  }).join(" ");
  const hair = pathPts(`M -116 -24 ${arcs} Q 60 -64 0 -70 Q -70 -60 -116 -24 Z`, X, 2)[0];
  const curls = pathPts("M -80 -76 q 10 -8 20 0 M -30 -96 q 10 -8 20 0 M 20 -98 q 10 -8 20 0 M 64 -84 q 10 -8 20 0 M -56 -50 q 8 -8 18 -2 M 36 -62 q 10 -6 18 2", X).map((s, i) => brushStroke(s, { w: 3.2 * lw, seed: seed + i, taper: [0.3, 0.3] }));
  const lock = brushStroke(pathPts("M -112 -14 q -10 12 -4 30", X)[0], { w: 15, seed: seed + 20, taper: [0.1, 0.5], tip: 0.3 });
  const c = col("hair", "#4a2e1c");
  return (
    <g>
      <path d={poly(lock)} fill={c} />
      <path d={polys(brushLoop(lock, { w: 3 * lw, seed: seed + 21, parts: 1 }))} fill={INK} />
      <path d={poly(hair)} fill={c} />
      <path d={polys(curls)} fill={col("hair", "#2a180c", -0.5)} opacity={0.85} />
      <path d={polys(brushLoop(hair, { w: 5.5 * lw, seed: seed + 22, parts: 3 }))} fill={INK} />
    </g>
  );
}

/** Wide-brimmed straw hat with a ribbon band. */
function StrawHat({ d, seed, lw, col, id }: HatIn) {
  const X = (p: V): V => [p[0] * d, p[1]];
  const nz = noise1(seed);
  const brim = ellipsePts(10, -90, 198, 36, 72, 0.06).map(([x, y], i) => X([x, y + nz(i * 0.35) * 4]));
  const crown = spline(([[-86, -86], [-90, -134], [-62, -172], [8, -184], [72, -170], [98, -132], [96, -90], [8, -80]] as V[]).map(X), true, 3, 0.8);
  const rings = [0.8, 0.6].map((k, i) => brushStroke(ellipsePts(10, -90, 198 * k, 36 * k, 60, 0.06, Math.PI * 0.02, Math.PI * 0.98).map(X), { w: 2.4 * lw, seed: seed + i, taper: [0.2, 0.2] }));
  const r = rng(seed + 5);
  const ticks: V[][] = [];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, k = 0.42 + r() * 0.55;
    const p: V = [10 + Math.cos(a) * 198 * k, -90 + Math.sin(a) * 36 * k];
    ticks.push(brushStroke([X(p), X([p[0] + Math.cos(a) * 14, p[1] + Math.sin(a) * 3])], { w: 2, seed: i, taper: [0.3, 0.3] }));
  }
  const weave: V[][] = [];
  for (let row = 0; row < 5; row++) {
    const y = -172 + row * 18;
    weave.push(brushStroke([X([-100, y + 6]), X([8, y - 4]), X([110, y + 4])], { w: 2.2, seed: seed + 30 + row, taper: [0.1, 0.1] }));
  }
  const band = brushStroke(spline(([[-90, -102], [6, -94], [98, -106]] as V[]).map(X), false, 3), { w: 20, seed: seed + 8, taper: [0.02, 0.02], tip: 0.8, press: 0.05 });
  const cid = `${id}straw`;
  const straw = col("hat", "#e0bb68");
  return (
    <g>
      <path d={poly(brim)} fill={straw} />
      <path d={polys(rings)} fill={col("hat", "#9c7a36", -0.4)} opacity={0.55} />
      <path d={polys(ticks)} fill={col("hat", "#a8823a", -0.35)} opacity={0.5} />
      <path d={polys(brushLoop(brim, { w: 5.5 * lw, seed: seed + 6, parts: 3 }))} fill={INK} />
      <clipPath id={cid}>
        <path d={poly(crown)} />
      </clipPath>
      <path d={poly(crown)} fill={col("hat", "#e8c87c", 0.15)} />
      <g clipPath={`url(#${cid})`}>
        <path d={polys(weave)} fill={col("hat", "#9c7a36", -0.4)} opacity={0.5} />
      </g>
      <path d={poly(band)} fill={col("hatBand", "#8a3b2c")} />
      <path d={polys(brushLoop(band, { w: 3 * lw, seed: seed + 9, parts: 2 }))} fill={INK} />
      <path d={polys(brushLoop(crown, { w: 5.5 * lw, seed: seed + 7, parts: 3 }))} fill={INK} />
    </g>
  );
}

/** Gold crown: curved band with five points, orbs on the tips and jewels along the band. */
function Crown({ d, seed, lw, col }: HatIn) {
  const X = (p: V): V => [p[0] * d, p[1]];
  const tips = [-90, -46, 2, 52, 100];
  const tipY = [-156, -166, -180, -166, -156];
  const out: V[] = [[-96, -80], [-46, -92], [4, -96], [54, -94], [102, -82]];
  for (let i = tips.length - 1; i >= 0; i--) {
    out.push([tips[i], tipY[i]]);
    if (i > 0) out.push([(tips[i] + tips[i - 1]) / 2, -124]);
  }
  const shape = out.map(X);
  const band = brushStroke(spline(([[-96, -96], [4, -108], [102, -98]] as V[]).map(X), false, 3), { w: 14, seed: seed + 1, taper: [0.02, 0.02], tip: 0.8, press: 0.05 });
  const gold = col("hat", "#e2b23a");
  return (
    <g>
      <path d={poly(shape)} fill={gold} />
      <path d={poly(band)} fill={col("hat", "#b07c1c", -0.35)} />
      <path d={poly(brushStroke(spline(([[-88, -116], [-44, -122], [4, -126], [54, -124], [96, -116]] as V[]).map(X), false, 3), { w: 4, seed: seed + 2, taper: [0.3, 0.3] }))} fill={col("hat", "#fff0b4", 0.6)} opacity={0.7} />
      <path d={polys(brushLoop(shape, { w: 5 * lw, seed: seed + 3, parts: 3 }))} fill={INK} />
      {tips.map((x, i) => (
        <circle key={`o${i}`} cx={X([x, 0])[0]} cy={tipY[i] - 6} r={8} fill={gold} stroke={INK} strokeWidth={3.5 * lw} />
      ))}
      {[-46, 4, 54].map((x, i) => (
        <ellipse key={`j${i}`} cx={X([x, 0])[0]} cy={-100 - (i === 1 ? 4 : 0)} rx={9} ry={11} fill={i === 1 ? col("hatBand", "#c0392b") : "#2f6fb0"} stroke={INK} strokeWidth={3 * lw} />
      ))}
    </g>
  );
}

/** Captain's tricorn (authored facing right): black felt, three upturned brims, gold braid, a short plume (`t` sways). */
function Tricorn({ seed, lw, col, t }: HatIn) {
  const w = Math.sin(t * 4) * 4;
  const brim = spline([[-168, -112], [-120, -84], [-40, -76], [50, -80], [128, -92], [178, -126], [150, -140], [96, -168], [30, -190], [-40, -192], [-108, -168], [-150, -140]], true, 3, 0.55);
  const crown: V[] = [...spline([[-84, -150], [-70, -205], [-10, -232], [56, -214], [84, -160]], false, 3), [70, -150], [-70, -150]];
  const braid = brushStroke(spline([[-160, -122], [-108, -160], [-40, -182], [30, -180], [96, -158], [168, -128]], false, 3), { w: 9, seed: seed + 3, taper: [0.08, 0.08], tip: 0.6, press: 0.1 });
  const fold = brushStroke(spline([[-112, -102], [-40, -112], [40, -112], [120, -106]], false, 3), { w: 4, seed: seed + 5, taper: [0.3, 0.3] });
  const plume = spline([[-70, -196], [-110, -226 + w], [-150, -228 + w * 1.5], [-176, -212 + w * 2], [-140, -210 + w], [-104, -204]], true, 3, 0.7);
  const gold = col("hatBand", "#c99a44");
  return (
    <g transform="translate(0 14) scale(0.9)">
      <path d={poly(plume)} fill="#a8a196" />
      <path d={polys(brushLoop(plume, { w: 4 * lw, seed: seed + 9, parts: 2 }))} fill={INK} />
      <path d={poly(crown)} fill={col("hat", "#2a2226")} />
      <path d={polys(brushLoop(crown, { w: 6 * lw, seed: seed + 7, parts: 2 }))} fill={INK} />
      <path d={poly(brim)} fill={col("hat", "#352a2e", 0.08)} />
      <path d={poly(fold)} fill="#120d0e" opacity={0.7} />
      <path d={poly(braid)} fill={gold} />
      <path d={polys(brushLoop(braid, { w: 2.4 * lw, seed: seed + 4, parts: 2 }))} fill={col("hatBand", "#5a3e18", -0.55)} />
      <path d={polys(brushLoop(brim, { w: 7 * lw, seed: seed + 6, parts: 3 }))} fill={INK} />
      <circle cx={96} cy={-150} r={13} fill={gold} stroke={INK} strokeWidth={4 * lw} />
    </g>
  );
}

/** Knotted bandana (red, white dots) with two tails hanging from the knot at the back; `t` sways the tails. */
function Bandana({ d, seed, lw, col, id, t }: HatIn): HatParts {
  const c = col("hat", "#b8362c");
  const cap = spline([...ellipsePts(0, 0, R + 5, R + 5, 40, 0, Math.PI * 1.06, Math.PI * 1.94), [92, -86], [40, -100], [-30, -92], [-96, -60], [-125, -20]], true, 3, 0.5);
  const tail = (dy: number, ph: number, len: number): V[] => {
    const cc: V[] = [0, 0.25, 0.5, 0.75, 1].map((k) => [-126 - k * len * 0.5 + Math.sin(t * 3 + ph + k * 3) * 5 * k, -30 + dy + k * len * 0.72]);
    const L: V[] = [], Rr: V[] = [];
    cc.forEach((p, i) => {
      const w = 15 * (1 - (i / 4) * 0.55);
      L.push([p[0] - w, p[1]]);
      Rr.push([p[0] + w, p[1]]);
    });
    return spline([...L, ...Rr.reverse()], true, 3, 0.5);
  };
  const tails = [tail(-6, 0, 110), tail(10, 1.7, 84)];
  const knot = ellipsePts(-122, -30, 20, 18, 16);
  const dots: V[] = [[-60, -100], [0, -114], [56, -104], [-96, -80], [-20, -82], [40, -88], [-70, -58], [90, -92]];
  const cid = `${id}bd`;
  return {
    back: mir(
      d,
      <g>
        {tails.map((tl, i) => (
          <g key={i}>
            <path d={poly(tl)} fill={mix(c, "#000000", 0.18 * (i + 1))} />
            <path d={polys(brushLoop(tl, { w: 4.5 * lw, seed: seed + 10 + i, parts: 2 }))} fill={INK} />
          </g>
        ))}
      </g>,
    ),
    front: mir(
      d,
      <g>
        <clipPath id={cid}>
          <path d={poly(cap)} />
        </clipPath>
        <path d={poly(cap)} fill={c} />
        <g clipPath={`url(#${cid})`}>
          {dots.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={7} fill="#f3e9da" opacity={0.9} />
          ))}
          <path d={poly(brushStroke(spline([[-110, -50], [-40, -84], [40, -92], [96, -80]], false, 3), { w: 10, seed: seed + 6, taper: [0.2, 0.2] }))} fill={mix(c, "#000000", 0.5)} opacity={0.5} />
        </g>
        <path d={polys(brushLoop(cap, { w: 6.5 * lw, seed: seed + 7, parts: 3 }))} fill={INK} />
        <path d={poly(knot)} fill={mix(c, "#000000", 0.1)} />
        <path d={polys(brushLoop(knot, { w: 4.5 * lw, seed: seed + 8, parts: 2 }))} fill={INK} />
      </g>,
    ),
    backLit: true,
    bandK: 1.4,
  };
}

/** Twisted cloth headband (hachimaki) above the brows, knotted at the back with two tails (`t` flaps them). */
function Hachimaki({ d, seed, lw, col, id, t }: HatIn): HatParts {
  const cloth = col("hat", "#eef0f2"), twist = col("hatBand", "#2e4370");
  const ribbon = brushStroke(spline([[-128, -60], [-70, -86], [0, -96], [70, -90], [128, -70]], false, 3), { w: 30, seed: seed + 3, taper: [0.02, 0.02], tip: 0.9, press: 0.05 });
  const flap = Math.sin(t * 5) * 6;
  const tails = [spline([[-120, -66], [-160, -84 + flap], [-196, -70 + flap]], false, 3), spline([[-120, -60], [-168, -50 - flap], [-198, -26 - flap]], false, 3)].map((q, i) => brushStroke(q, { w: 20, seed: seed + 20 + i, taper: [0.1, 0.5], tip: 0.35 }));
  const twists = [-100, -64, -28, 8, 44, 80, 114].map((x, i) => brushStroke([[x, -104 + Math.abs(x) * 0.12], [x + 20, -82 + Math.abs(x) * 0.12]], { w: 7, seed: seed + 5 + i, taper: [0.2, 0.2] }));
  const knot = ellipsePts(-118, -64, 16, 14, 16);
  const cid = `${id}hm`;
  return {
    back: mir(
      d,
      <g>
        <path d={polys(tails)} fill={cloth} />
        <path d={polys(tails.flatMap((q, i) => brushLoop(q, { w: 4 * lw, seed: seed + 30 + i, parts: 1 })))} fill={INK} />
      </g>,
    ),
    front: mir(
      d,
      <g>
        <clipPath id={cid}>
          <circle r={134} />
        </clipPath>
        <g clipPath={`url(#${cid})`}>
          <path d={poly(ribbon)} fill={cloth} />
          <path d={polys(twists)} fill={twist} />
          <path d={polys(brushLoop(ribbon, { w: 4.5 * lw, seed: seed + 9, parts: 2 }))} fill={INK} />
        </g>
        <path d={poly(knot)} fill={cloth} />
        <path d={poly(brushStroke([[-128, -70], [-108, -58]], { w: 6, seed: seed + 2, taper: [0.2, 0.2] }))} fill={twist} />
        <path d={polys(brushLoop(knot, { w: 4 * lw, seed: seed + 12, parts: 1 }))} fill={INK} />
      </g>,
    ),
    backLit: true,
    bandK: 1.4,
  };
}

/** Edo topknot (chonmage, authored facing right): an oiled queue folded forward over the crown, tied with a white cord. */
function Topknot({ seed, lw, col }: HatIn) {
  const knot = spline([[-34, -112], [-20, -136], [24, -148], [58, -140], [62, -126], [26, -126], [-10, -114]], true, 3);
  const base = spline([[-60, -104], [-40, -122], [-4, -124], [-8, -108], [-40, -96]], true, 3);
  return (
    <g>
      <path d={poly(base)} fill={col("hair", "#1e1a1c", -0.2)} />
      <path d={poly(knot)} fill={col("hair", "#262224")} />
      <path d={poly(brushStroke([[-6, -132], [40, -140]], { w: 5, seed: seed + 3, taper: [0.2, 0.3] }))} fill={col("hair", "#6a6870", 0.4)} opacity={0.8} />
      <path d={poly(brushStroke([[-22, -110], [-18, -138]], { w: 8, seed: seed + 4, taper: [0.1, 0.1], tip: 0.8 }))} fill="#f4f0e8" />
      <path d={polys([...brushLoop(knot, { w: 4.5 * lw, seed: seed + 5, parts: 2 }), ...brushLoop(base, { w: 4 * lw, seed: seed + 6, parts: 1 })])} fill={INK} />
    </g>
  );
}

/** Sun helmet (pith helmet): khaki dome with seams and a band over a wide flat brim. */
function SunHelmet({ d, seed, lw, col }: HatIn) {
  const X = (p: V): V => [p[0] * d, p[1]];
  const dome = spline(([[-112, -80], [-108, -140], [-58, -188], [14, -198], [84, -184], [118, -136], [116, -82], [4, -70]] as V[]).map(X), true, 3, 0.8);
  const brim = ellipsePts(6, -84, 176, 34, 64, 0.04).map(X);
  const brimTop = ellipsePts(6, -86, 150, 22, 48, 0.04, Math.PI * 1.02, Math.PI * 1.98).map(X);
  const band = brushStroke(spline(([[-112, -98], [0, -88], [116, -100]] as V[]).map(X), false, 3), { w: 20, seed: seed + 1, taper: [0.02, 0.02], tip: 0.8, press: 0.05 });
  const seams = [[[14, -196], [-40, -150], [-96, -104]], [[14, -196], [20, -150], [16, -104]], [[14, -196], [70, -150], [104, -106]]].map((s, i) => brushStroke(spline((s as V[]).map(X), false, 3), { w: 2.6 * lw, seed: seed + 10 + i, taper: [0.2, 0.3] }));
  const r = rng(seed);
  const dirt: V[][] = [];
  for (let i = 0; i < 26; i++) {
    const p: V = [lerp(-100, 110, r()), lerp(-185, -95, r())];
    if (Math.hypot(p[0] / 115, (p[1] + 90) / 105) > 1) continue;
    dirt.push(ellipsePts(p[0] * d, p[1], 2 + r() * 4, 1.5 + r() * 2, 8));
  }
  return (
    <g>
      <path d={poly(brim)} fill={col("hat", "#b9a678", -0.15)} />
      <path d={poly(brimTop)} fill={col("hat", "#8d7c55", -0.4)} opacity={0.6} />
      <path d={polys(brushLoop(brim, { w: 5.5 * lw, seed: seed + 2, parts: 3 }))} fill={INK} />
      <path d={poly(dome)} fill={col("hat", "#d9c894")} />
      <path d={poly(brushStroke(spline(([[60, -184], [108, -140], [110, -96]] as V[]).map(X), false, 3), { w: 34, seed: seed + 3, taper: [0.3, 0.3] }))} fill={col("hat", "#8f7c52", -0.4)} opacity={0.45} />
      <path d={poly(brushStroke(spline(([[-80, -150], [-30, -184], [10, -192]] as V[]).map(X), false, 3), { w: 14, seed: seed + 4, taper: [0.3, 0.3] }))} fill="#fff4cf" opacity={0.6} />
      <path d={polys(dirt)} fill="#7a6a44" opacity={0.5} />
      <path d={polys(seams)} fill={INK} opacity={0.5} />
      <path d={poly(band)} fill={col("hatBand", "#6a5432")} />
      <path d={polys(brushLoop(band, { w: 3 * lw, seed: seed + 5, parts: 2 }))} fill={INK} />
      <path d={polys(brushLoop(dome, { w: 6 * lw, seed: seed + 6, parts: 3 }))} fill={INK} />
      <ellipse cx={14 * d} cy={-197} rx={13} ry={7} fill={col("hat", "#c2ad78", -0.1)} stroke={INK} strokeWidth={3.5 * lw} />
    </g>
  );
}

/** Parka hood: shell behind the head (in the `shirt` colour, so it matches the parka) + a fur ruff ringing the face. */
function Hood({ d, seed, lw, col }: HatIn): HatParts {
  const rr = rng(seed);
  const c: V = [-d * R * 0.12, R * 0.06];
  const shell = spline(ellipsePts(c[0], c[1], R * 1.33, R * 1.3, 18).map(([x, y]): V => [x + (rr() - 0.5) * R * 0.05, y]), true, 4, 0.7);
  const fold = spline([vadd(c, [-d * R * 1.1, -R * 0.5]), vadd(c, [-d * R * 1.25, R * 0.1]), vadd(c, [-d * R * 1.0, R * 0.75])], false, 3);
  const n = 72;
  const outer: V[] = [], inner: V[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ro = R * (i % 2 ? 1.13 : 1.19 + rr() * 0.04), ri = R * (i % 2 ? 0.87 : 0.9 + rr() * 0.015);
    outer.push([Math.cos(a) * ro, Math.sin(a) * ro]);
    inner.push([Math.cos(a) * ri, Math.sin(a) * ri]);
  }
  const o = spline(outer, true, 3, 0.8), inn = spline(inner, true, 3, 0.8);
  const dark: V[][] = [], light: V[][] = [];
  for (let i = 0; i < 70; i++) {
    const a = rr() * Math.PI * 2, k0 = 0.9 + rr() * 0.12, k1 = k0 + 0.1 + rr() * 0.12;
    (i % 3 ? dark : light).push(brushStroke([[Math.cos(a) * R * k0, Math.sin(a) * R * k0], [Math.cos(a + 0.06) * R * k1, Math.sin(a + 0.06) * R * k1]], { w: R * 0.03, seed: i, taper: [0.2, 0.6], tip: 0.1 }));
  }
  return {
    back: (
      <g>
        <path d={poly(shell)} fill={col("shirt", "#b8442c")} />
        <path d={poly(brushStroke(fold, { w: 6, seed: seed + 2, taper: [0.3, 0.4] }))} fill={col("shirt", "#5a1c10", -0.55)} />
        <path d={polys(brushLoop(shell, { w: 7.8 * lw, seed: seed + 3 }))} fill={INK} />
      </g>
    ),
    front: (
      <g>
        <path d={`${poly(o)} ${poly([...inn].reverse())}`} fill={col("fur", "#d9c6a6")} fillRule="evenodd" />
        <path d={polys(dark)} fill={col("fur", "#8d7458", -0.45)} opacity={0.6} />
        <path d={polys(light)} fill="#fffaf0" opacity={0.8} />
        <path d={polys([...brushLoop(o, { w: 6 * lw, seed: seed + 7 }), ...brushLoop(inn, { w: 5.4 * lw, seed: seed + 8 })])} fill={INK} opacity={0.9} />
      </g>
    ),
    backLit: true,
    bandK: 1.4,
  };
}

/** Eye patch over the back eye with its strap (head-local, authored facing right). */
function EyePatch({ seed, lw }: { seed: number; lw: number }) {
  const patch = spline([[-54, -38], [10, -40], [16, 2], [-4, 26], [-36, 24], [-56, -6]], true, 3, 0.6);
  const straps = [spline([[-6, -36], [20, -80], [42, -114]], false, 3), spline([[-52, -10], [-90, -16], [-118, -26]], false, 3)].map((q, i) => brushStroke(q, { w: 9, seed: seed + i, taper: [0.05, 0.05], tip: 0.8 }));
  return (
    <g>
      <path d={polys(straps)} fill="#241a16" />
      <path d={poly(patch)} fill="#2b2220" />
      <path d={poly(brushStroke(spline([[-42, -26], [-20, -32], [0, -28]], false, 3), { w: 5, seed: seed + 4, taper: [0.3, 0.3] }))} fill="#6b5a52" opacity={0.8} />
      <path d={polys(brushLoop(patch, { w: 5 * lw, seed: seed + 5, parts: 2 }))} fill={INK} />
    </g>
  );
}

// ---------------------------------------------------------------- held items
type OneHanded = Exclude<HandProp["kind"], "pitchfork" | "shovel">;
/** Pitchfork and shovel run through both fists; every other item sits in one hand. */
const isTwoHanded = (k: HandProp["kind"]): k is "pitchfork" | "shovel" => k === "pitchfork" || k === "shovel";
const WOOD = "#8b5e34";

/** One-handed item at hand `h` (local, facing right) with forearm direction `fore`: `body` takes the figure's light,
 *  `glow` (flames, lit glass) stays unlit. */
function handItem(kind: OneHanded, h: V, fore: V, X: (v: V) => V, t: number, lw: number): { body: ReactNode; glow?: ReactNode } {
  const T = (q: V): V => X(vadd(h, q));
  const loop = (pts: V[], w: number, sd: number) => <path d={polys(brushLoop(pts, { w: w * lw, seed: sd, parts: 2 }))} fill={INK} />;
  const flame = (base: V, up: V, len: number, wid: number, sd: number) => {
    const n = noise1(sd);
    const sway = n(t * 3) * 0.35, lift = 1 + 0.12 * n(t * 7 + 20);
    const side: V = [-up[1], up[0]];
    const at = (a: number, o: number): V => X(vadd(base, vadd(vscale(up, a * len * lift), vscale(side, o * wid + sway * a * a * wid * 1.6))));
    const lick = (k: number) => spline([at(0, -0.5 * k), at(0.45, -0.62 * k), at(0.8, -0.2 * k), at(1.05 * k + (1 - k) * 0.5, 0), at(0.75, 0.3 * k), at(0.4, 0.62 * k), at(0, 0.5 * k), at(-0.12, 0)], true, 3, 0.7);
    return (
      <g>
        <path d={poly(lick(1))} fill="#ff7a22" />
        <path d={poly(lick(0.7))} fill="#ffb540" />
        <path d={poly(lick(0.4))} fill="#fff1c4" />
      </g>
    );
  };
  switch (kind) {
    case "torch": {
      const up = vrot([0, -1], 0.18);
      const a = vadd(h, vscale(up, -70)), b = vadd(h, vscale(up, 120));
      const stick = brushStroke([X(a), X(b)], { w: 15, seed: 21, taper: [0.05, 0.02], tip: 0.7, press: 0.05 });
      const side: V = [-up[1], up[0]];
      const rag = [vadd(vadd(b, vscale(up, -16)), vscale(side, 16)), vadd(vadd(b, vscale(up, 26)), vscale(side, 19)), vadd(vadd(b, vscale(up, 26)), vscale(side, -19)), vadd(vadd(b, vscale(up, -16)), vscale(side, -16))].map(X);
      const wraps = [-6, 6, 18].map((o, i) => brushStroke([X(vadd(vadd(b, vscale(up, o)), vscale(side, -18))), X(vadd(vadd(b, vscale(up, o + 6)), vscale(side, 18)))], { w: 2.4 * lw, seed: 30 + i, taper: [0.2, 0.2] }));
      return {
        body: (
          <g>
            <path d={poly(stick)} fill="#6b4524" />
            {loop(stick, 3.2, 22)}
            <path d={smoothClosed(rag)} fill="#4a3a2a" />
            <path d={polys(wraps)} fill={INK} opacity={0.7} />
            {loop(spline(rag, true, 3, 0.55), 3.6, 23)}
          </g>
        ),
        glow: flame(vadd(b, vscale(up, 22)), up, 96, 30, 5),
      };
    }
    case "lantern": {
      const sw = Math.sin(t * 2.1) * 0.06;
      const L = (q: V): V => X(vadd(h, vrot(q, sw)));
      const bail = brushStroke(spline(([[-24, 44], [-16, 10], [0, 0], [16, 10], [24, 44]] as V[]).map(L), false, 2), { w: 4.5 * lw, seed: 40, taper: [0.1, 0.1], tip: 0.6 });
      const cap = ([[-24, 40], [24, 40], [36, 58], [-36, 58]] as V[]).map(L);
      const base = ([[-36, 132], [36, 132], [30, 148], [-30, 148]] as V[]).map(L);
      const glass = ([[-28, 58], [28, 58], [30, 132], [-30, 132]] as V[]).map(L);
      const bars = [-29, 0, 29].map((x, i) => brushStroke([L([x, 58]), L([x * 1.04, 132])], { w: 4.5, seed: 41 + i, taper: [0.05, 0.05], tip: 0.7 }));
      return {
        body: (
          <g>
            <path d={poly(bail)} fill={INK} />
            <path d={poly(cap)} fill="#3b3631" />
            {loop(cap, 3.6, 44)}
            <path d={poly(base)} fill="#3b3631" />
            {loop(base, 3.6, 45)}
          </g>
        ),
        glow: (
          <g>
            <path d={poly(glass)} fill="#ffcf78" />
            {flame(vadd(h, vrot([0, 118], sw)), vrot([0, -1], sw), 40, 13, 7)}
            <path d={polys(bars)} fill="#2a2522" />
            {loop(glass, 3.4, 46)}
          </g>
        ),
      };
    }
    case "cup": {
      const body = spline(([[8, -38], [66, -38], [62, 28], [12, 28]] as V[]).map(T), true, 2, 0.25);
      const handle = brushStroke(spline(([[12, -22], [-16, -16], [-16, 10], [12, 14]] as V[]).map(T), false, 2), { w: 9, seed: 50, taper: [0.05, 0.05], tip: 0.7 });
      const rim = ellipsePts(T([37, -38])[0], T([37, -38])[1], 29, 8, 32);
      const ale = ellipsePts(T([37, -36])[0], T([37, -36])[1], 23, 5, 24);
      const bands = [-24, 16].map((y, i) => brushStroke([T([10, y]), T([64, y])], { w: 3, seed: 51 + i, taper: [0.1, 0.1] }));
      return {
        body: (
          <g>
            <path d={poly(handle)} fill="#a8794a" />
            {loop(handle, 2.8, 52)}
            <path d={poly(body)} fill="#b98a5a" />
            <path d={polys(bands)} fill="#7a5530" opacity={0.7} />
            <path d={poly(rim)} fill="#d8b088" />
            <path d={poly(ale)} fill="#f3e6c6" />
            {loop(body, 4, 53)}
            <path d={poly(rim)} fill="none" stroke={INK} strokeWidth={3 * lw} />
          </g>
        ),
      };
    }
    case "scroll": {
      const paper = spline(([[-18, 6], [86, 6], [88, 92], [84, 168], [-20, 168], [-16, 90]] as V[]).map(T), true, 3, 0.4);
      const rod = (y: number, sd: number) => brushStroke([T([-30, y]), T([100, y])], { w: 18, seed: sd, taper: [0.02, 0.02], tip: 0.85, press: 0.04 });
      const scrib = [34, 56, 78, 100, 122, 144].map((y, i) => brushStroke(spline([T([-4, y]), T([20, y - 3]), T([44, y + 2]), T([i % 3 === 2 ? 52 : 70, y - 1])], false, 2), { w: 3, seed: 60 + i, taper: [0.2, 0.3] }));
      const r1 = rod(0, 61), r2 = rod(172, 62);
      return {
        body: (
          <g>
            <path d={poly(paper)} fill="#f1e6c8" />
            <path d={polys(scrib)} fill="#7a6a52" opacity={0.75} />
            {loop(paper, 3.6, 63)}
            <path d={poly(r1)} fill="#cdb48a" />
            {loop(r1, 3.4, 64)}
            <path d={poly(r2)} fill="#cdb48a" />
            {loop(r2, 3.4, 65)}
          </g>
        ),
      };
    }
    case "sword": {
      // blade tips ≈ 52° up from the forearm, but never past ≈ 69° up-forward (a raised sword stays clear of the head)
      const ang = Math.max(-1.2, Math.atan2(fore[1], fore[0]) - 0.9);
      const S = (q: V): V => X(vadd(h, vrot(q, ang)));
      const blade = ([[26, -9], [230, -7], [266, 0], [230, 7], [26, 9]] as V[]).map(S);
      const grip = brushStroke([S([-24, 0]), S([20, 0])], { w: 13, seed: 70, taper: [0.05, 0.05], tip: 0.8 });
      const guard = brushStroke([S([22, -36]), S([24, 0]), S([22, 36])], { w: 11, seed: 71, taper: [0.15, 0.15], tip: 0.6 });
      const pom = S([-30, 0]);
      return {
        body: (
          <g>
            <path d={poly(grip)} fill="#3a2a20" />
            <path d={poly(blade)} fill="#d5dae2" />
            <path d={poly(brushStroke([S([34, 0]), S([214, 0])], { w: 3, seed: 72, taper: [0.1, 0.3] }))} fill="#8e96a6" />
            <path d={poly(brushStroke([S([34, -5]), S([226, -4])], { w: 2.4, seed: 73, taper: [0.1, 0.3] }))} fill="#ffffff" opacity={0.8} />
            {loop(blade, 3.8, 74)}
            <path d={poly(guard)} fill="#c9a040" />
            {loop(guard, 3.2, 75)}
            <circle cx={pom[0]} cy={pom[1]} r={9} fill="#c9a040" stroke={INK} strokeWidth={3.2 * lw} />
          </g>
        ),
      };
    }
    case "staff": {
      const foot: V = [h[0] + 26, Math.min(0, h[1] + 360)];
      const up = vnorm(vsub(h, foot));
      const side: V = [-up[1], up[0]];
      const top = vadd(h, vscale(up, 200));
      const shaft = brushStroke(spline([foot, vadd(lerpV(foot, top, 0.35), vscale(side, 4)), vadd(lerpV(foot, top, 0.7), vscale(side, -3)), top].map(X), false, 3), { w: 15, seed: 80, taper: [0.03, 0.03], tip: 0.75, press: 0.12 });
      const knob = spline([vadd(top, vscale(side, -10)), vadd(vadd(top, vscale(up, 18)), vscale(side, -14)), vadd(top, vscale(up, 34)), vadd(vadd(top, vscale(up, 20)), vscale(side, 14)), vadd(top, vscale(side, 10))].map(X), true, 3, 0.8);
      return {
        body: (
          <g>
            <path d={poly(shaft)} fill="#7a5530" />
            <path d={poly(brushStroke([X(vadd(foot, vscale(side, -3.5))), X(vadd(top, vscale(side, -3.5)))], { w: 3.4, seed: 81, taper: [0.2, 0.2] }))} fill="#c89a62" opacity={0.6} />
            {loop(shaft, 3.4, 82)}
            <path d={poly(knob)} fill="#6a4628" />
            {loop(knob, 3.6, 83)}
          </g>
        ),
      };
    }
  }
}

// ---------------------------------------------------------------- the figure
/** Default main colour per top (`colors.shirt` overrides it); tops not listed draw the white torso. */
const TOP_COLOR: Partial<Record<Top, string>> = { flannel: "#a6342a", tunic: "#7b8550", coat: "#34405a", parka: "#b8442c", happi: "#2f4f7a", kimono: "#5b4a68" };

/** The character as the cast in charge draws it: the white round-head stick figure by default, another cast (flat
 *  human, silhouette, mannequin, src/kit/cast) inside a <CastProvider>. Same props, same skeleton, same anchors. */
export function Stick(p: StickProps) {
  const cast = useContext(CastCtx);
  return cast ? cast.draw(p) : <StickFigure {...p} />;
}

/** The white round-head stick figure itself. Local units: head r = 120, feet at y = 0; place with x/y/s, mirror with dir. */
export function StickFigure(p: StickProps) {
  const id = useSid();
  const { s = 1, dir = 1, face = "neutral", look = [0, 0], blink = 0, outfit = {}, hold, lw = 1, t = 0, seed = 3 } = p;
  const { hat = "none", top = "bare", bottom = "none", neck: neckWear = "none", stache = false } = outfit;
  const col = palette(outfit.colors);
  const soft = `url(#${id}soft)`;
  const P = p.pose;
  const X = (v: V): V => [v[0] * dir, v[1]];
  const tilt = P.tilt ?? 0;
  const hip = P.hip;
  const F = bodyFrame(P);
  const { la, chest, head } = F;
  const belly: V = vadd(lerpV(hip, chest, 0.5), vscale([Math.cos(la), Math.sin(la)], P.arch ?? 10));
  // legs
  const hipJ = F.hips, knee = F.knees, ankle = F.ankles;
  // arms
  const sh = F.shoulders, el = F.elbows;
  const L = p.lit;
  const LH = p.litHead ?? L;
  const wrap = (node: ReactNode, l: Lit2D | undefined, k: string) => (l ? <Lit key={k} l={l}>{node}</Lit> : <g key={k}>{node}</g>);
  const litBand = (band: number) => (L ? { ...L, band } : undefined);
  // Rim on the black parts is geometry, not a filter: a thin warm stroke nudged toward the light. (Per-limb <Lit>
  // filters made Chrome drop random limbs once a later filtered layer — smoke — was composited over them.)
  const rimLine = (pts: V[], w: number, sd: number) => {
    if (!L?.rim) return null;
    const off = vscale(L.dir, w * 0.32);
    const line = brushStroke(spline(pts, false, 3, 0.6).map((q) => vadd(q, off)), { w: 2.6, seed: sd, taper: [0.2, 0.3], tip: 0.1, press: 0.3 });
    return <path d={poly(line)} fill={L.rim} opacity={(L.rimK ?? 1) * 0.75} />;
  };

  // body frame: ax up the spine, nx toward the facing side; fr(o, a) = o toward the front, a up the spine from the pelvis
  const { ax, nx, fr } = F;
  /** SVG path authored around the pelvis (x toward the front, y down) → mirrored local polylines that follow the lean. */
  const onBody = (d: string, step = 3) => pathPts(d, ([o, y]) => X(fr(o, -y)), step);
  const ribbonPts = (c: V[], wf: (k: number) => number) => {
    const Lp: V[] = [], Rp: V[] = [];
    c.forEach((q, i) => {
      const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
      const n = vnorm([-(b[1] - a[1]), b[0] - a[0]]);
      const w = wf(i / (c.length - 1)) / 2;
      Lp.push(vadd(q, vscale(n, w)));
      Rp.push(vsub(q, vscale(n, w)));
    });
    return [...Lp, ...Rp.reverse()];
  };

  const boot = (i: number) => {
    const f = P.feet[i];
    // `front`: the back boot turns the other way (feet splayed toward the viewer)
    const sx = P.front && i === 0 ? -1 : 1;
    const B = (x: number, y: number): V => X([f[0] + sx * x, f[1] + y]);
    const pts: V[] = [[-30, -2], [-30, -30], [-12, -40], [10, -40], [22, -26], [52, -22], [64, -10], [60, 2], [-26, 4]].map(([x, y]) => B(x, y));
    const b = spline(pts, true, 3, 0.7);
    return (
      <g key={`b${i}`}>
        <path d={poly(b)} fill={col("boots", "#15100c")} />
        <path d={polys([brushStroke([B(-22, -30), B(8, -34), B(30, -22), B(50, -16)], { w: 4.5, seed: i, taper: [0.3, 0.3] })])} fill="#9aa0ae" opacity={0.75} />
        <path d={polys([brushStroke([B(-28, -1), B(58, -1)], { w: 5, seed: i + 4, taper: [0.1, 0.1] })])} fill={col("boots", "#3a2e24", 0.15)} />
      </g>
    );
  };

  // ---- torso: barrel-chested bean under shirts and jackets (the parka puffier), the slim torso bare
  const longSleeve = top === "coat" || top === "parka" || top === "happi" || top === "kimono";
  const wideSleeve = top === "happi" || top === "kimono";
  const barrel = top === "flannel" || top === "tunic" || longSleeve;
  const puff = top === "parka" ? 16 : 0;
  const torsoW = barrel ? (k: number) => 104 + puff + 34 * Math.exp(-(((k - 0.36) / 0.36) ** 2)) - (k > 0.82 ? (k - 0.82) * 90 : 0) : (k: number) => 100 + 6 * k - (k > 0.85 ? (k - 0.85) * 80 : 0);
  const torsoPts = spline([vadd(hip, vrot([0, 34], la)), ...spline([hip, belly, chest], false, 30), vadd(chest, vrot([0, -14], la))], false, 6);
  const torso = ribbonPts(torsoPts, torsoW).map(X);
  const torsoD = smoothClosed(torso);
  const tclip = `${id}t`;
  const topCol = TOP_COLOR[top];
  const shirt = topCol ? col("shirt", topCol) : "#fdfcf8";
  const shirtDk = col("shirt", mix(topCol ?? "#fdfcf8", "#000000", 0.35), -0.35);
  const trim = col("trim", top === "coat" ? "#ece6da" : top === "parka" ? "#3a3236" : "#efe8d6");
  const plaidDark = col("shirt", "#3d1210", -0.62);

  // flannel plaid inside the torso, aligned with the spine
  const plaid =
    top === "flannel"
      ? (() => {
          const g: ReactNode[] = [];
          const dark: V[][] = [], thin: V[][] = [];
          for (let k = -3; k <= 3; k++) {
            const o = k * 34;
            const a = vadd(vadd(hip, vscale(nx, o)), vscale(ax, -60)), b = vadd(vadd(chest, vscale(nx, o)), vscale(ax, 60));
            dark.push(brushStroke([X(a), X(b)], { w: 15, seed: k + 40, taper: [0.02, 0.02], tip: 0.8, press: 0.08, wob: 1 }));
            thin.push(brushStroke([X(vadd(a, vscale(nx, 12))), X(vadd(b, vscale(nx, 12)))], { w: 2.4, seed: k + 50, taper: [0.02, 0.02], tip: 0.8 }));
          }
          for (let k = -1; k <= 7; k++) {
            const c = vadd(hip, vscale(ax, k * 32 - 10));
            const a = vadd(c, vscale(nx, -90)), b = vadd(c, vscale(nx, 90));
            dark.push(brushStroke([X(a), X(b)], { w: 13, seed: k + 60, taper: [0.02, 0.02], tip: 0.8, press: 0.08, wob: 1 }));
            thin.push(brushStroke([X(vadd(a, vscale(ax, 11))), X(vadd(b, vscale(ax, 11)))], { w: 2.2, seed: k + 70, taper: [0.02, 0.02], tip: 0.8 }));
          }
          g.push(<path key="pd" d={polys(dark)} fill={plaidDark} opacity={0.55} />);
          g.push(<path key="pt" d={polys(thin)} fill={col("shirt", "#e6b27a", 0.55)} opacity={0.55} />);
          return g;
        })()
      : null;

  // ---- bib overalls (v2): bib on the chest + seat below the waistband (stick legs stay bare, genre convention)
  const waist = vadd(hip, vscale(ax, 22));
  const bibTop = vadd(chest, vscale(ax, -62));
  const denim = col("denim", "#4a6890"), denimDk = col("denim", "#2b3f5e", -0.4);
  const clothesInk: V[][] = [];
  const pushLoop = (pts: V[], w: number, sd: number) => clothesInk.push(...brushLoop(pts, { w: w * lw, seed: seed + sd, light: L?.dir, weight: 0.5 }));
  const bibOveralls = () => {
    const bib = [vadd(waist, vscale(nx, -56)), vadd(waist, vscale(nx, 58)), vadd(lerpV(waist, bibTop, 0.85), vscale(nx, 48)), vadd(bibTop, vscale(nx, 40)), vadd(bibTop, vscale(nx, -38)), vadd(lerpV(waist, bibTop, 0.85), vscale(nx, -46))].map(X);
    const strap = (side: number) => {
      const a = vadd(bibTop, vscale(nx, side * 28)), c = vadd(chest, vadd(vscale(nx, side * 38), vscale(ax, 16)));
      return brushStroke([X(a), X(lerpV(a, c, 0.5)), X(c)], { w: 15, seed: side + 80, taper: [0.02, 0.15], tip: 0.7, press: 0.06 });
    };
    const pocket = (k0: number, k1: number, w0: number) => [vadd(lerpV(waist, bibTop, k0), vscale(nx, -w0)), vadd(lerpV(waist, bibTop, k0), vscale(nx, w0)), vadd(lerpV(waist, bibTop, k1), vscale(nx, w0 - 2)), vadd(lerpV(waist, bibTop, k1), vscale(nx, 2 - w0))].map(X);
    pushLoop(bib, 4.5, 4);
    return (
      <g>
        <path d={smoothClosed(bib)} fill={denim} />
        <path d={polys(brushLoop(pocket(0.4, 0.78, 25), { w: 2.4, seed: 5 }))} fill="#d6b27a" opacity={0.8} />
        <path d={polys(brushLoop(pocket(0.37, 0.81, 29), { w: 3.4 * lw, seed: 6 }))} fill={INK} opacity={0.85} />
        <path d={polys([strap(-1), strap(1)])} fill={denimDk} />
        <path d={polys([...brushLoop(strap(-1), { w: 3 * lw, seed: 81 }), ...brushLoop(strap(1), { w: 3 * lw, seed: 82 })])} fill={INK} />
        {[-1, 1].map((side) => {
          const b = X(vadd(bibTop, vadd(vscale(nx, side * 28), vscale(ax, -10))));
          return <circle key={side} cx={b[0]} cy={b[1]} r={7.5} fill="#d9a84a" stroke={INK} strokeWidth={3 * lw} />;
        })}
        <path d={polys(clothesInk)} fill={INK} />
      </g>
    );
  };
  const bibSeat =
    bottom === "bib-overalls"
      ? (() => {
          const seat = [vadd(waist, vscale(nx, -80)), vadd(waist, vscale(nx, 80)), vadd(hip, vadd(vscale(nx, 80), vscale(ax, -60))), vadd(hip, vadd(vscale(nx, -80), vscale(ax, -60)))].map(X);
          const band = [vadd(waist, vscale(nx, -70)), vadd(waist, vscale(nx, 70)), vadd(vadd(waist, vscale(ax, 16)), vscale(nx, 70)), vadd(vadd(waist, vscale(ax, 16)), vscale(nx, -70))].map(X);
          return (
            <>
              <path d={smoothClosed(seat)} fill={denim} />
              <path d={poly(band)} fill={denimDk} />
              <path d={polys([brushStroke([X(vadd(waist, vscale(nx, -70))), X(vadd(waist, vscale(nx, 70)))], { w: 3.5 * lw, seed: 3 }), brushStroke([X(vadd(vadd(waist, vscale(ax, 16)), vscale(nx, -70))), X(vadd(vadd(waist, vscale(ax, 16)), vscale(nx, 70)))], { w: 3 * lw, seed: 4 })])} fill={INK} opacity={0.8} />
            </>
          );
        })()
      : null;

  // ---- overalls (hybrid): bib with straps + pocket, shorts with stitching, rolled cuffs and a knee patch
  const denimB = col("denim", "#52759f");
  const overallsBib = () => {
    const bib = onBody("M -42 -116 L 42 -120 L 50 6 L -50 6 Z")[0];
    const pocket = onBody("M -24 -98 L 26 -100 L 24 -62 Q 0 -54 -22 -62 Z")[0];
    const straps = onBody("M -34 -112 Q -46 -160 -44 -198 M 34 -116 Q 46 -160 44 -198").map((s, i) => brushStroke(s, { w: 17, seed: seed + 90 + i, taper: [0.02, 0.02], tip: 0.8, press: 0.05 }));
    const folds = onBody("M -36 -30 q 14 -10 26 -4 M 8 -22 q 14 -12 30 -8 M -30 -40 q 10 6 20 2 M 18 -50 q 8 8 18 6", 2).map((s, i) => brushStroke(s, { w: 2.4 * lw, seed: seed + 94 + i, taper: [0.3, 0.3] }));
    const stitch = onBody("M -36 -106 L 36 -110").map((s) => poly(s, false)).join(" ");
    return (
      <g>
        <path d={polys(straps)} fill={col("denim", "#46668e", -0.12)} />
        <path d={polys(straps.flatMap((s, i) => brushLoop(s, { w: 3 * lw, seed: seed + 92 + i, parts: 2 })))} fill={INK} />
        <path d={poly(bib)} fill={denimB} />
        <path d={poly(pocket)} fill={col("denim", "#4a6a90", -0.1)} />
        <path d={polys(brushLoop(pocket, { w: 3 * lw, seed: seed + 96, parts: 2 }))} fill={INK} />
        <path d={polys(folds)} fill="#1c2838" opacity={0.55} />
        <path d={stitch} stroke="#d9a55c" strokeWidth={2.2} strokeDasharray="6 5" fill="none" />
        <path d={polys(brushLoop(bib, { w: 4.5 * lw, seed: seed + 97, light: L?.dir, weight: 0.5 }))} fill={INK} />
        {[-1, 1].map((k) => {
          const b = X(fr(k * 34, 114 + (k > 0 ? 4 : 0)));
          return <circle key={k} cx={b[0]} cy={b[1]} r={8} fill="#c9a24a" stroke={INK} strokeWidth={3 * lw} />;
        })}
      </g>
    );
  };

  // ---- legwear tubes follow the IK legs (trousers to the ankle, overall shorts to mid-thigh); the seat covers their tops
  const legWear = (i: number) => {
    if (bottom !== "trousers" && bottom !== "overalls") return null;
    const shorts = bottom === "overalls";
    const c = shorts ? spline([hipJ[i], lerpV(hipJ[i], knee[i], 0.66)], false, 3) : spline([hipJ[i], knee[i], ankle[i]], false, 3, 0.6);
    const tube = ribbonPts(c, (k) => (shorts ? lerp(58, 52, k) : lerp(50, 38, k))).map(X);
    const fill = shorts ? denimB : col("trousers", "#55493c");
    const cuff = shorts ? ribbonPts(c.slice(Math.floor(c.length * 0.78)), () => 60).map(X) : null;
    const crease = shorts ? null : brushStroke(spline([lerpV(hipJ[i], knee[i], 0.75), knee[i], lerpV(knee[i], ankle[i], 0.2)].map(X), false, 2), { w: 2.4 * lw, seed: seed + 110 + i, taper: [0.4, 0.4] });
    const patch =
      shorts && i === 1
        ? (() => {
            const m = lerpV(c[0], c[c.length - 1], 0.5), u = vnorm(vsub(c[c.length - 1], c[0])), n: V = [-u[1], u[0]];
            const q = (a: number, o: number) => X(vadd(m, vadd(vscale(u, a), vscale(n, o))));
            return [q(-12, -8), q(-14, 16), q(14, 18), q(12, -6)];
          })()
        : null;
    return wrap(
      <g>
        <path d={smoothClosed(tube)} fill={fill} />
        {crease ? <path d={poly(crease)} fill={INK} opacity={0.5} /> : null}
        {patch ? (
          <>
            <path d={poly(patch)} fill="#8a6a44" />
            <path d={poly(patch)} fill="none" stroke="#e8d2a6" strokeWidth={2} strokeDasharray="4 4" transform={`translate(${((patch[0][0] + patch[2][0]) / 2).toFixed(1)} ${((patch[0][1] + patch[2][1]) / 2).toFixed(1)}) scale(0.72) translate(${(-(patch[0][0] + patch[2][0]) / 2).toFixed(1)} ${(-(patch[0][1] + patch[2][1]) / 2).toFixed(1)})`} />
            <path d={polys(brushLoop(patch, { w: 2.6 * lw, seed: seed + 120, parts: 2 }))} fill={INK} />
          </>
        ) : null}
        <path d={polys(brushLoop(spline(tube, true, 3, 0.55), { w: 4 * lw, seed: seed + 112 + i, parts: 2 }))} fill={INK} />
        {cuff ? (
          <>
            <path d={smoothClosed(cuff)} fill={col("denim", "#8fa9c7", 0.4)} />
            <path d={polys(brushLoop(spline(cuff, true, 3, 0.55), { w: 3.4 * lw, seed: seed + 114 + i, parts: 2 }))} fill={INK} />
          </>
        ) : null}
      </g>,
      L ? { ...L, band: 30 } : undefined,
      `lw${i}`,
    );
  };
  const seatNode = () => {
    const shorts = bottom === "overalls";
    const seat = onBody("M -60 -26 L 60 -26 Q 68 8 60 36 Q 30 50 0 52 Q -30 50 -60 36 Q -68 8 -60 -26 Z")[0];
    const edge = onBody("M -60 38 Q -68 8 -60 -26 L 60 -26 Q 68 8 60 38 M -16 46 Q 0 54 16 46")
      .map((s, i) => brushStroke(s, { w: 4.5 * lw, seed: seed + 130 + i, taper: [0.15, 0.15] }));
    return (
      <g>
        <path d={poly(seat)} fill={shorts ? denimB : col("trousers", "#55493c")} />
        <path d={polys(edge)} fill={INK} />
        {shorts ? (
          <path d={onBody("M -56 -12 L 56 -12 M 2 -10 L 2 40").map((s) => poly(s, false)).join(" ")} stroke="#d9a55c" strokeWidth={2.2} strokeDasharray="6 5" fill="none" />
        ) : (
          <>
            <path d={poly(onBody("M -62 -22 Q 0 -14 62 -22 L 62 -8 Q 0 0 -62 -8 Z")[0])} fill={col("belt", "#2e2118")} />
            <path d={poly(onBody("M 30 -24 L 52 -24 L 52 -6 L 30 -6 Z")[0])} fill="#c9a44a" stroke={INK} strokeWidth={3 * lw} />
          </>
        )}
      </g>
    );
  };

  // ---- tunic skirt + belt, toga drape + sash (drawn over the legs)
  const topLower = () => {
    if (top === "tunic") {
      const skirt = onBody("M -58 -24 L 60 -24 Q 76 40 88 106 Q 46 118 2 114 Q -42 118 -86 104 Q -74 40 -58 -24 Z")[0];
      const folds = onBody("M -30 -6 Q -40 50 -50 106 M 4 -4 L 4 108 M 34 -6 Q 46 50 56 104", 2).map((s, i) => brushStroke(s, { w: 2.6 * lw, seed: seed + 140 + i, taper: [0.3, 0.3] }));
      const belt = brushStroke(onBody("M -62 -20 Q 0 -12 64 -22")[0], { w: 14, seed: seed + 144, taper: [0.03, 0.03], tip: 0.8, press: 0.05 });
      const buckle = onBody("M 28 -26 L 46 -27 L 46 -9 L 28 -8 Z")[0];
      return (
        <g>
          <path d={poly(skirt)} fill={shirt} />
          <path d={polys(folds)} fill={INK} opacity={0.4} />
          <path d={polys(brushLoop(skirt, { w: 5 * lw, seed: seed + 145, light: L?.dir, weight: 0.5 }))} fill={INK} />
          <path d={poly(belt)} fill={col("belt", "#5a3a22")} />
          <path d={polys(brushLoop(belt, { w: 3 * lw, seed: seed + 146, parts: 2 }))} fill={INK} />
          <path d={poly(buckle)} fill="#c9a44a" stroke={INK} strokeWidth={3 * lw} />
        </g>
      );
    }
    if (top === "toga") {
      const body = onBody("M -50 -196 Q -64 -130 -66 0 Q -78 90 -90 134 Q 0 156 84 128 Q 70 60 50 -30 Q 30 -120 6 -160 Q -20 -184 -50 -196 Z")[0];
      const sash = onBody("M -52 -200 Q -8 -140 54 10 L 62 50 Q -20 -100 -64 -156 Z")[0];
      const folds = onBody("M 30 -10 Q 20 60 28 126 M -10 20 Q -4 80 -14 138 M -44 40 Q -40 90 -50 130 M 10 -110 Q -20 -70 -54 -90", 2).map((s, i) => brushStroke(s, { w: 2.6 * lw, seed: seed + 150 + i, taper: [0.3, 0.3] }));
      const sashFold = brushStroke(onBody("M -40 -180 Q 0 -126 50 30", 2)[0], { w: 2.2 * lw, seed: seed + 156, taper: [0.3, 0.3] });
      return (
        <g>
          <path d={poly(body)} fill={col("toga", "#f6f1e4")} />
          <path d={polys(folds)} fill={INK} opacity={0.45} />
          <path d={polys(brushLoop(body, { w: 5 * lw, seed: seed + 157, light: L?.dir, weight: 0.5 }))} fill={INK} />
          <path d={poly(sash)} fill={col("sash", "#b8433a")} />
          <path d={poly(sashFold)} fill={col("sash", "#5a1712", -0.55)} opacity={0.6} />
          <path d={polys(brushLoop(sash, { w: 4.5 * lw, seed: seed + 158, parts: 2 }))} fill={INK} />
        </g>
      );
    }
    if (top === "coat") {
      // knee-length skirts with an overlapping front panel, back vent and pocket flaps
      const skirt = onBody("M -66 -26 L 66 -26 Q 80 70 92 170 Q 46 182 4 178 Q -42 182 -94 168 Q -80 70 -66 -26 Z")[0];
      const panel = onBody("M 38 -26 L 66 -26 Q 80 70 92 170 Q 72 175 50 176 Q 44 80 38 -26 Z")[0];
      const lines = onBody("M 38 -24 Q 44 80 50 176 M -62 90 Q -66 130 -72 170", 2).map((s, i) => brushStroke(s, { w: (i ? 2.6 : 4) * lw, seed: seed + 210 + i, taper: [0.2, 0.3] }));
      const flaps = ["M -54 40 L -6 42 L -6 56 L -52 54 Z", "M 52 44 L 76 44 L 78 58 L 54 58 Z"].map((d) => onBody(d)[0]);
      return (
        <g>
          <path d={poly(skirt)} fill={shirt} />
          <path d={poly(panel)} fill={shirtDk} opacity={0.35} />
          {flaps.map((f, i) => (
            <path key={i} d={poly(f)} fill={shirtDk} opacity={0.6} />
          ))}
          <path d={polys([...lines, ...flaps.flatMap((f, i) => brushLoop(f, { w: 2.6 * lw, seed: seed + 214 + i, parts: 1 }))])} fill={INK} opacity={0.75} />
          <path d={polys(brushLoop(skirt, { w: 5 * lw, seed: seed + 213, light: L?.dir, weight: 0.5 }))} fill={INK} />
        </g>
      );
    }
    if (top === "parka") {
      // puffy hem just below the hips: dark elastic band, quilting seam, the zip runs to the hem
      const skirt = onBody("M -78 -26 L 80 -26 Q 92 22 88 66 Q 0 80 -90 66 Q -92 22 -78 -26 Z")[0];
      const band = onBody("M -90 48 Q 0 62 88 48 L 88 66 Q 0 80 -90 66 Z")[0];
      const seams = onBody("M -88 16 Q 0 26 88 16 M 32 -24 L 34 54", 2).map((s, i) => brushStroke(s, { w: (i ? 4 : 2.6) * lw, seed: seed + 220 + i, taper: [0.15, 0.15] }));
      return (
        <g>
          <path d={poly(skirt)} fill={shirt} />
          <path d={poly(band)} fill={trim} />
          <path d={polys(seams)} fill={INK} opacity={0.6} />
          <path d={polys(brushLoop(skirt, { w: 5.5 * lw, seed: seed + 223, light: L?.dir, weight: 0.5 }))} fill={INK} />
        </g>
      );
    }
    if (top === "happi" || top === "kimono") {
      // straight body (happi to the hip, kimono to the ankles), the collar band running down the overlap, a sash (obi)
      const robe = top === "kimono";
      const body = onBody(robe ? "M -64 -26 L 66 -26 Q 74 120 82 262 Q 0 276 -88 262 Q -76 120 -64 -26 Z" : "M -64 -26 L 68 -26 L 78 86 Q 0 96 -84 86 Z")[0];
      const edge = brushStroke(onBody(robe ? "M 50 -24 Q 42 120 34 266" : "M 52 -24 L 48 90")[0], { w: 18, seed: seed + 230, taper: [0.02, 0.02], tip: 0.9, press: 0.05 });
      const obi = onBody(robe ? "M -70 -50 Q 0 -42 72 -52 L 72 8 Q 0 16 -70 8 Z" : "M -68 -34 Q 0 -26 70 -36 L 70 -6 Q 0 2 -68 -6 Z")[0];
      const cord = brushStroke(onBody(robe ? "M -70 -20 Q 0 -12 72 -22" : "M -68 -20 Q 0 -12 70 -22")[0], { w: 5, seed: seed + 231, taper: [0.05, 0.05] });
      const bow = robe ? onBody("M -70 -40 Q -110 -60 -112 -18 Q -108 6 -70 -4 Z")[0] : null;
      const folds = onBody(robe ? "M -30 20 Q -40 140 -50 258 M 6 30 L 4 266" : "M -30 0 L -36 84 M 6 4 L 6 88", 2).map((s, i) => brushStroke(s, { w: 2.6 * lw, seed: seed + 232 + i, taper: [0.3, 0.3] }));
      const sash = col("sash", robe ? "#c9a040" : "#b8433a");
      return (
        <g>
          <path d={poly(body)} fill={shirt} />
          <path d={polys(folds)} fill={INK} opacity={0.4} />
          <path d={poly(edge)} fill={trim} />
          <path d={polys(brushLoop(edge, { w: 2.6 * lw, seed: seed + 234, parts: 2 }))} fill={INK} opacity={0.8} />
          <path d={polys(brushLoop(body, { w: 5 * lw, seed: seed + 235, light: L?.dir, weight: 0.5 }))} fill={INK} />
          {bow ? <path d={poly(bow)} fill={sash} /> : null}
          <path d={poly(obi)} fill={sash} />
          <path d={poly(cord)} fill={robe ? "#8a2a2a" : col("sash", "#5a1712", -0.55)} opacity={0.85} />
          <path d={polys([...brushLoop(obi, { w: 3.6 * lw, seed: seed + 236, parts: 2 }), ...(bow ? brushLoop(bow, { w: 3.2 * lw, seed: seed + 237, parts: 1 }) : [])])} fill={INK} />
        </g>
      );
    }
    return null;
  };

  // ---- kerchief knotted at the back of the neck
  const kerchief = () => {
    const tri = onBody("M -52 -200 Q 0 -184 54 -202 L 14 -124 Z")[0];
    const knot = onBody("M -40 -198 q -22 10 -30 34 q 18 -4 26 -26 Z")[0];
    const c = col("kerchief", "#b8423a");
    return (
      <g>
        <path d={poly(tri)} fill={c} />
        {([[-14, 8], [14, 6], [0, 26], [12, 40], [-26, -2], [28, -4], [6, 52]] as V[]).map(([o, y], i) => {
          const q = X(fr(o, 190 - y));
          return <circle key={i} cx={q[0]} cy={q[1]} r={3.4} fill="#f3e6d6" opacity={0.85} />;
        })}
        <path d={polys(brushLoop(tri, { w: 4.5 * lw, seed: seed + 160, parts: 2 }))} fill={INK} />
        <path d={poly(knot)} fill={col("kerchief", "#9a3028", -0.2)} />
        <path d={polys(brushLoop(knot, { w: 3.6 * lw, seed: seed + 161, parts: 1 }))} fill={INK} />
      </g>
    );
  };

  const legsNode = (i: number) => (
    <g key={`leg${i}`}>
      <path d={poly(limb([X(hipJ[i]), X(knee[i]), X(ankle[i])], 10 * lw, 8.5 * lw, seed + i))} fill={INK} />
      {rimLine([X(hipJ[i]), X(knee[i]), X(ankle[i])], 10 * lw, seed + 40 + i)}
      {legWear(i)}
      {boot(i)}
    </g>
  );
  const sleeve = (i: number) => {
    const tunic = top === "tunic";
    const a = sh[i], b = lerpV(sh[i], el[i], tunic ? 0.62 : 0.55);
    const d = vnorm(vsub(b, a)), n: V = [-d[1], d[0]];
    const tube = [vadd(vadd(a, vscale(d, -8)), vscale(n, 14)), vadd(b, vscale(n, 12)), vadd(b, vscale(n, -12)), vadd(vadd(a, vscale(d, -8)), vscale(n, -14))].map(X);
    if (tunic) {
      const wide = [vadd(vadd(a, vscale(d, -8)), vscale(n, 17)), vadd(b, vscale(n, 20)), vadd(b, vscale(n, -20)), vadd(vadd(a, vscale(d, -8)), vscale(n, -17))].map(X);
      return (
        <g key={`sl${i}`}>
          <path d={smoothClosed(wide)} fill={shirt} />
          <path d={polys(brushLoop(spline(wide, true, 3, 0.5), { w: 3.6 * lw, seed: i + 90 }))} fill={INK} />
        </g>
      );
    }
    const cuff = [vadd(b, vscale(n, 14)), vadd(vadd(b, vscale(d, -12)), vscale(n, 15)), vadd(vadd(b, vscale(d, -12)), vscale(n, -15)), vadd(b, vscale(n, -14))].map(X);
    const cl = `${id}sl${i}`;
    return (
      <g key={`sl${i}`}>
        <clipPath id={cl}>
          <path d={smoothClosed(tube)} />
        </clipPath>
        <path d={smoothClosed(tube)} fill={shirt} />
        <g clipPath={`url(#${cl})`}>
          <path d={polys([brushStroke([X(vadd(lerpV(a, b, 0.25), vscale(n, -30))), X(vadd(lerpV(a, b, 0.25), vscale(n, 30)))], { w: 8, seed: i, tip: 0.9 }), brushStroke([X(vadd(lerpV(a, b, 0.7), vscale(n, -30))), X(vadd(lerpV(a, b, 0.7), vscale(n, 30)))], { w: 7, seed: i + 2, tip: 0.9 }), brushStroke([X(a), X(b)], { w: 7, seed: i + 4, tip: 0.9 })])} fill={plaidDark} opacity={0.5} />
        </g>
        <path d={smoothClosed(cuff)} fill={col("shirt", "#b8483c", 0.1)} />
        <path d={polys([...brushLoop(spline(tube, true, 3, 0.5), { w: 3.6 * lw, seed: i + 90 }), ...brushLoop(spline(cuff, true, 3, 0.5), { w: 3.2 * lw, seed: i + 95 })])} fill={INK} />
      </g>
    );
  };
  // full-length sleeves (coat, parka) and wide straight-cut sleeves (happi, kimono): shoulder → elbow → forearm
  const fullSleeve = (i: number) => {
    const end = lerpV(el[i], P.hands[i], wideSleeve ? 0.5 : 0.8);
    const c = spline([vadd(sh[i], vscale(vnorm(vsub(sh[i], el[i])), 10)), el[i], end], false, 6, 0.6);
    const [w0, w1] = top === "parka" ? [56, 46] : wideSleeve ? [60, 76] : [40, 32];
    const tube = ribbonPts(c, (k) => lerp(w0, w1, k)).map(X);
    const cuff = wideSleeve ? null : ribbonPts(c.slice(Math.floor(c.length * (top === "parka" ? 0.86 : 0.8))), () => w1 + 4).map(X);
    const rings =
      top === "parka"
        ? [0.3, 0.6].map((k, j) => {
            const m = Math.round(k * (c.length - 1));
            const u = vnorm(vsub(c[Math.min(c.length - 1, m + 1)], c[m])), n: V = [-u[1], u[0]], w = lerp(w0, w1, k) / 2;
            return brushStroke([X(vadd(c[m], vscale(n, -w))), X(vadd(c[m], vscale(u, 6))), X(vadd(c[m], vscale(n, w)))], { w: 3 * lw, seed: seed + 240 + i * 2 + j, taper: [0.2, 0.2] });
          })
        : [];
    return (
      <g key={`sl${i}`}>
        <path d={wideSleeve ? poly(tube) : smoothClosed(tube)} fill={shirt} />
        {rings.length ? <path d={polys(rings)} fill={INK} opacity={0.5} /> : null}
        {cuff ? <path d={smoothClosed(cuff)} fill={top === "coat" ? shirtDk : trim} /> : null}
        <path d={polys([...brushLoop(wideSleeve ? tube : spline(tube, true, 3, 0.5), { w: 3.6 * lw, seed: seed + 246 + i }), ...(cuff ? brushLoop(spline(cuff, true, 3, 0.5), { w: 3 * lw, seed: seed + 248 + i }) : [])])} fill={INK} />
      </g>
    );
  };
  const armNode = (i: number) => (
    <g key={`arm${i}`}>
      <path d={poly(limb([X(sh[i]), X(el[i]), X(P.hands[i])], 9.5 * lw, 8 * lw, seed + 10 + i))} fill={INK} />
      {rimLine([X(sh[i]), X(el[i]), X(P.hands[i])], 9.5 * lw, seed + 50 + i)}
      {longSleeve ? wrap(fullSleeve(i), L, `sv${i}`) : barrel ? wrap(sleeve(i), L, `sv${i}`) : null}
    </g>
  );
  const mitt = (i: number, grip: boolean) => {
    const h = P.hands[i];
    const from = el[i];
    const a = Math.atan2(h[1] - from[1], h[0] - from[0]);
    const c = X(h);
    const ang = (Math.atan2(Math.sin(a), Math.cos(a) * dir) * 180) / Math.PI;
    return (
      <g transform={`translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${ang.toFixed(1)})`}>
        {grip ? (
          <>
            <path d="M -8 -18 Q 14 -24 24 -10 Q 30 6 18 18 Q 2 26 -10 16 Q -18 0 -8 -18 Z" fill={INK} />
            <path d="M 6 -18 Q 22 -30 30 -18 Q 30 -8 18 -6" fill={INK} />
            <path d="M 10 -6 Q 18 -2 20 6 M 4 4 Q 12 8 14 14" stroke="#4d4a52" strokeWidth={1.8} fill="none" strokeLinecap="round" />
          </>
        ) : P.finger === i ? (
          <>
            {/* pointing: closed fist, index finger out along the forearm, thumb tucked on top */}
            <path d="M -8 -16 Q 14 -22 22 -10 Q 28 6 16 16 Q 2 22 -10 14 Q -16 0 -8 -16 Z" fill={INK} />
            <path d="M 8 -19 L 54 -16 Q 68 -11 55 -3 L 14 -2 Z" fill={INK} />
            <path d="M -2 -15 Q 10 -27 22 -19" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
            <path d="M 14 -1 Q 20 0 24 4" stroke="#4d4a52" strokeWidth={1.8} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M -6 -14 Q 18 -20 24 -4 Q 26 12 6 16 Q -10 18 -10 4 Z" fill={INK} />
            <path d="M 4 -14 Q 10 -30 20 -24 Q 22 -16 14 -10" fill={INK} />
          </>
        )}
      </g>
    );
  };

  // ---- two-handed tools: shaft through both grips (front arm holds near the butt, back arm reaches forward)
  const toolKind = hold && isTwoHanded(hold.kind) ? hold.kind : null;
  const itemKind = hold && !isTwoHanded(hold.kind) ? hold.kind : null;
  const tool = toolKind
    ? (() => {
        const hb = P.hands[0], hf = P.hands[1];
        const u = vnorm(vsub(hb, hf));
        const butt = vsub(hf, vscale(u, 120)), collar = vadd(hb, vscale(u, 230));
        const nU: V = [-u[1], u[0]];
        const shaft = brushStroke([X(butt), X(collar)], { w: 15, seed: 3, taper: [0.02, 0.04], tip: 0.75, press: 0.05, wob: 0.3 });
        const hi = brushStroke([X(vadd(butt, vscale(nU, -3.5))), X(vadd(collar, vscale(nU, -3.5)))], { w: 3.5, seed: 4, taper: [0.2, 0.2] });
        const shaftNode = (
          <g>
            <path d={poly(shaft)} fill={WOOD} />
            <path d={poly(hi)} fill="#d8a46a" opacity={0.7} />
            <path d={polys(brushLoop(shaft, { w: 3.6 * lw, seed: 7, parts: 2 }))} fill={INK} />
          </g>
        );
        if (toolKind === "pitchfork") {
          const socket = vadd(collar, vscale(u, 44));
          const tines: V[][] = [];
          const crossA = vadd(socket, vscale(nU, -44)), crossB = vadd(socket, vscale(nU, 44));
          tines.push(brushStroke(spline([X(crossA), X(vadd(socket, vscale(u, -8))), X(crossB)], false, 2), { w: 11, seed: 5, taper: [0.1, 0.1], tip: 0.6 }));
          for (let k = 0; k < 4; k++) {
            const off = lerp(-42, 42, k / 3);
            const a = vadd(socket, vscale(nU, off));
            const pts: V[] = [a, vadd(a, vadd(vscale(u, 70), vscale(nU, off * 0.12))), vadd(a, vadd(vscale(u, 150), vscale(nU, off * 0.2 - 8))), vadd(a, vadd(vscale(u, 200), vscale(nU, off * 0.18 - 26)))];
            tines.push(brushStroke(spline(pts.map(X), false, 3), { w: 10, seed: 10 + k, taper: [0.02, 0.6], taperPx: 120, tip: 0.15, press: 0.1 }));
          }
          const sock = [vadd(collar, vscale(nU, 9)), vadd(socket, vscale(nU, 14)), vadd(socket, vscale(nU, -14)), vadd(collar, vscale(nU, -9))].map(X);
          return {
            back: shaftNode,
            front: (
              <g>
                <path d={polys(tines)} fill="#2b2a2e" />
                <path d={polys(tines.slice(1).map((_, k) => brushStroke([X(vadd(vadd(socket, vscale(nU, lerp(-42, 42, k / 3) - 2.5)), vscale(u, 20))), X(vadd(vadd(socket, vscale(nU, lerp(-42, 42, k / 3) * 1.1 - 4)), vscale(u, 130)))], { w: 2, seed: k, taper: [0.3, 0.3] })))} fill="#a9aab4" opacity={0.6} />
                <path d={poly(sock)} fill="#3a383c" stroke={INK} strokeWidth={3.5 * lw} strokeLinejoin="round" />
              </g>
            ),
          };
        }
        // shovel: T-grip at the butt, socket + spade blade past the back hand
        const socket = vadd(collar, vscale(u, 34));
        const B = (a: number, o: number) => X(vadd(socket, vadd(vscale(u, a), vscale(nU, o))));
        const blade = spline([B(-2, -26), B(10, -52), B(118, -56), B(166, -22), B(184, 0), B(166, 22), B(118, 56), B(10, 52), B(-2, 26)], true, 3, 0.35);
        const sock = [vadd(collar, vscale(nU, 9)), vadd(socket, vscale(nU, 13)), vadd(socket, vscale(nU, -13)), vadd(collar, vscale(nU, -9))].map(X);
        const grip = brushStroke([X(vadd(butt, vscale(nU, -26))), X(vadd(butt, vscale(nU, 26)))], { w: 13, seed: 8, taper: [0.05, 0.05], tip: 0.8 });
        return {
          back: (
            <g>
              {shaftNode}
              <path d={poly(grip)} fill={WOOD} />
              <path d={polys(brushLoop(grip, { w: 3.2 * lw, seed: 9, parts: 2 }))} fill={INK} />
            </g>
          ),
          front: (
            <g>
              <path d={poly(blade)} fill="#757983" />
              <path d={poly(brushStroke([B(14, -40), B(120, -42), B(160, -18)], { w: 5, seed: 12, taper: [0.2, 0.3] }))} fill="#c9ccd4" opacity={0.7} />
              <path d={poly(brushStroke([B(6, 0), B(150, 0)], { w: 3, seed: 13, taper: [0.1, 0.4] }))} fill="#3e4048" opacity={0.6} />
              <path d={polys(brushLoop(blade, { w: 4 * lw, seed: 14, parts: 2 }))} fill={INK} />
              <path d={poly(sock)} fill="#3a383c" stroke={INK} strokeWidth={3.5 * lw} strokeLinejoin="round" />
            </g>
          ),
        };
      })()
    : null;
  const itemHand = itemKind ? (hold?.hand ?? 1) : -1;
  // An empty back hand sits at the back arm's depth (behind the body); a busy one goes on top to grip its item.
  const backBusy = !!toolKind || itemHand === 0 || p.held != null;
  const item = (i: 0 | 1) => {
    if (!itemKind || itemHand !== i) return null;
    const h = P.hands[i];
    const it = handItem(itemKind, h, vnorm(vsub(h, el[i])), X, t, lw);
    return (
      <g key={`it${i}`}>
        {wrap(it.body, litBand(30), "itb")}
        {it.glow}
      </g>
    );
  };

  // ---- head + hat
  const hp = hatParts(hat, { d: dir, seed, lw, col, id, soft, t });
  const hatL = LH && hp.bandK ? { ...LH, band: (LH.band ?? 60) * hp.bandK } : LH;
  /** Light for `headwear` / `headBack` (the same band as the built-in hats). */
  const wearL = LH ? { ...LH, band: (LH.band ?? 60) * 1.4 } : undefined;
  const hc = X(head);
  const headD = ellipsePts(0, 0, R, R, 72);
  const stacheNode = stache
    ? (() => {
        const XV = (q: V): V => [q[0] * dir, q[1]];
        const sh2 = pathPts("M 14 26 C -14 14 -48 26 -54 64 C -42 56 -30 60 -20 56 C -6 60 8 54 18 46 C 28 54 44 60 58 56 C 70 60 82 56 90 64 C 86 24 48 12 20 26 Z", XV)[0];
        const strands = pathPts("M -34 50 q 8 -14 22 -18 M -18 50 q 6 -12 18 -16 M 0 44 q 4 -10 14 -12 M 36 44 q -4 -10 -14 -12 M 54 50 q -6 -12 -18 -16 M 70 52 q -8 -14 -22 -18", XV).map((q, i) => brushStroke(q, { w: 2.6 * lw, seed: seed + 170 + i, taper: [0.3, 0.3] }));
        return (
          <g>
            <path d={poly(sh2)} fill={col("stache", "#6e523c")} />
            <path d={polys(strands)} fill={col("stache", "#2e1e14", -0.6)} opacity={0.75} />
            <path d={polys(brushLoop(sh2, { w: 4.5 * lw, seed: seed + 180, parts: 2 }))} fill={INK} />
          </g>
        );
      })()
    : null;
  const headNode = (
    <g transform={`translate(${hc[0].toFixed(1)} ${hc[1].toFixed(1)}) rotate(${(tilt * dir).toFixed(1)})`}>
      {p.headBack != null ? wrap(mir(dir, p.headBack), wearL, "hb") : null}
      {hp.back && hp.backLit ? wrap(hp.back, hatL, "hback") : hp.back}
      {wrap(
        <g>
          <path d={poly(headD)} fill={p.skin ?? "#fdfcf8"} />
          {hp.shade}
          {(() => {
            const features = (
              <>
                <Face kind={face} look={look} blink={blink} d={dir} id={id} soft={soft} seed={seed + 100} lw={lw} t={t} />
                {stacheNode}
                {outfit.patch ? mir(dir, <EyePatch seed={seed + 330} lw={lw} />) : null}
              </>
            );
            // `front`: the profile face is authored ~20 units toward the facing side; centre it on the head
            return P.front ? <g transform={`translate(${-20 * dir} 0)`}>{features}</g> : features;
          })()}
          <path d={polys(brushLoop(headD, { w: 7 * lw, seed: seed + 200, light: L?.dir, weight: 0.55, parts: 3 }))} fill={INK} />
        </g>,
        LH ? { ...LH, band: LH.band ?? 70 } : undefined,
        "hd",
      )}
      {hp.front ? wrap(hp.front, hatL, "hat") : null}
      {p.headwear != null ? wrap(mir(dir, p.headwear), wearL, "hw") : null}
    </g>
  );

  // ---- torso node (shirt + whatever of the bottoms sits inside the torso outline)
  const abs: V[][] = ([[-22, 40, 14, 7], [8, 40, 14, 7], [6, 86, 6, 3], [-8, 112, 7, 3], [10, 112, 7, 3]] as const).map(([o, k, w, sag], i) => {
    const c = vadd(chest, vscale(ax, -k));
    const a = vadd(c, vscale(nx, o - w)), m = vadd(vadd(c, vscale(nx, o)), vscale(ax, -sag)), b = vadd(c, vscale(nx, o + w));
    return brushStroke([X(a), X(m), X(b)], { w: 3 * lw, seed: i + 7, taper: [0.35, 0.35] });
  });
  const topOver =
    top === "flannel" ? (
      <path d={poly(brushStroke([X(vadd(chest, vrot([-30, -10], la))), X(vadd(chest, vrot([0, 16], la))), X(vadd(chest, vrot([30, -10], la)))], { w: 5 * lw, seed: 9, taper: [0.2, 0.2] }))} fill={INK} />
    ) : top === "tunic" ? (
      <path d={polys(onBody("M 14 -200 L 22 -150 M -40 -120 Q -36 -60 -44 -20 M 40 -110 Q 46 -60 40 -20", 2).map((q, i) => brushStroke(q, { w: (i ? 2.4 : 4.5) * lw, seed: seed + 190 + i, taper: [0.2, 0.4] })))} fill={INK} opacity={0.6} />
    ) : top === "coat" ? (
      (() => {
        // open front: the shirt shows between the coat edge and the chest; a lapel folds back from the collar
        const lapel = onBody("M 20 -214 L 31 -118 L -16 -184 Z")[0];
        const edge = brushStroke(onBody("M 36 -20 Q 28 -120 20 -214")[0], { w: 4 * lw, seed: seed + 200, taper: [0.1, 0.1] });
        return (
          <>
            <path d={poly(onBody("M 20 -216 L 120 -216 L 120 -18 L 36 -18 Q 28 -120 20 -216 Z")[0])} fill={trim} />
            <path d={poly(lapel)} fill={shirtDk} />
            <path d={polys([edge, ...brushLoop(lapel, { w: 3.4 * lw, seed: seed + 201, parts: 2 })])} fill={INK} />
            {[54, 92, 130].map((a) => {
              const b = X(fr(36 - (16 * (a - 20)) / 194 - 9, a));
              return <circle key={a} cx={b[0]} cy={b[1]} r={5.5} fill={col("trim", "#c9a44a", -0.2)} stroke={INK} strokeWidth={2.4 * lw} />;
            })}
          </>
        );
      })()
    ) : top === "parka" ? (
      <>
        <path d={polys(onBody("M -120 -60 Q 0 -50 120 -60 M -120 -105 Q 0 -95 120 -105 M -120 -150 Q 0 -140 120 -150 M -120 -190 Q 0 -182 120 -190", 2).map((q, i) => brushStroke(q, { w: 2.6 * lw, seed: seed + 250 + i, taper: [0.1, 0.1] })))} fill={INK} opacity={0.45} />
        <path d={poly(brushStroke(onBody("M 30 -214 L 34 -20")[0], { w: 4 * lw, seed: seed + 255, taper: [0.05, 0.05] }))} fill={INK} opacity={0.7} />
      </>
    ) : wideSleeve ? (
      (() => {
        // crossed collar band from the back of the neck down to the waist at the front
        const collar = brushStroke(onBody("M -34 -220 Q 6 -160 34 -100 Q 46 -60 52 -20")[0], { w: 20, seed: seed + 261, taper: [0.02, 0.02], tip: 0.9, press: 0.05 });
        return (
          <>
            <path d={poly(collar)} fill={trim} />
            <path d={polys(brushLoop(collar, { w: 2.6 * lw, seed: seed + 260, parts: 2 }))} fill={INK} opacity={0.8} />
          </>
        );
      })()
    ) : null;
  const inTorso = plaid || bibSeat || topOver;
  const torsoNode = (
    <g>
      <clipPath id={tclip}>
        <path d={torsoD} />
      </clipPath>
      <path d={torsoD} fill={shirt} />
      {inTorso ? (
        <g clipPath={`url(#${tclip})`}>
          {plaid}
          {bibSeat}
          {topOver}
        </g>
      ) : null}
      {top === "bare" ? <path d={polys(abs)} fill={INK} opacity={0.6} /> : null}
      <path d={polys(brushLoop(torso, { w: 5.5 * lw, seed: seed + 20, light: L?.dir, weight: 0.5, parts: 3 }))} fill={INK} />
    </g>
  );

  const bottomNode =
    bottom === "bib-overalls" ? bibOveralls() : bottom === "kilt" ? <Kilt hip={hip} ax={ax} nx={nx} X={X} seed={seed} lw={lw} col={col} /> : bottom === "overalls" ? (
      <>
        {overallsBib()}
        {seatNode()}
      </>
    ) : bottom === "trousers" ? seatNode() : null;
  const lower = topLower();
  const neckNode = neckWear === "kerchief" ? kerchief() : null;
  const clothes =
    bottomNode || lower || neckNode ? (
      <g>
        {bottomNode}
        {lower}
        {neckNode}
      </g>
    ) : null;

  /** `held` / `heldFront`: authored facing right, mirrored by dir, lit outside the mirror by `heldLit`. */
  const heldLayer = (node: ReactNode, k: string) => (node == null ? null : p.heldLit ? <Lit key={k} l={p.heldLit}>{mir(dir, node)}</Lit> : mir(dir, node));
  const figure = (
    <>
      {tool?.back}
      {armNode(0)}
      {backBusy ? null : mitt(0, false)}
      {legsNode(0)}
      {wrap(torsoNode, litBand(46), "torso")}
      {legsNode(1)}
      {clothes ? wrap(clothes, litBand(50), "clothes") : null}
      {heldLayer(p.held, "held")}
      {item(0)}
      {headNode}
      {tool?.front}
      {armNode(1)}
      {item(1)}
      {backBusy ? mitt(0, !!toolKind || itemHand === 0) : null}
      {mitt(1, !!toolKind || itemHand === 1)}
      {heldLayer(p.heldFront, "heldF")}
    </>
  );
  const clip = p.clipBelow;
  return (
    <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${s.toFixed(4)})`}>
      <filter id={`${id}soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation={6} />
      </filter>
      {clip === undefined ? (
        figure
      ) : (
        <>
          <clipPath id={`${id}cb`}>
            <rect x={-5000} y={-5000} width={10000} height={Math.max(0, 5000 + clip)} />
          </clipPath>
          <g clipPath={`url(#${id}cb)`}>{figure}</g>
        </>
      )}
    </g>
  );
}

function Kilt({ hip, ax, nx, X, seed, lw, col }: { hip: V; ax: V; nx: V; X: (v: V) => V; seed: number; lw: number; col: Col }) {
  const top = vadd(hip, vscale(ax, 22));
  const bot = vadd(hip, vscale(ax, -118));
  const shape = [vadd(top, vscale(nx, -52)), vadd(top, vscale(nx, 52)), vadd(bot, vscale(nx, 76)), vadd(bot, vscale(nx, -76))].map(X);
  const folds: V[][] = [-30, -10, 12, 34].map((o, i) => brushStroke([X(vadd(top, vscale(nx, o * 0.8))), X(vadd(bot, vscale(nx, o * 1.4)))], { w: 2.6 * lw, seed: seed + i, taper: [0.3, 0.3] }));
  const belt = brushStroke(spline([X(vadd(top, vscale(nx, -56))), X(vadd(vadd(top, vscale(ax, -8)), vscale(nx, 0))), X(vadd(top, vscale(nx, 56)))], false, 3), { w: 12, seed: seed + 9, taper: [0.05, 0.05], tip: 0.7 });
  return (
    <g>
      <path d={poly(spline(shape, true, 3, 0.3))} fill={col("kilt", "#f3ead6")} />
      <path d={polys(folds)} fill={INK} opacity={0.45} />
      <path d={poly(belt)} fill={col("belt", "#d2b07a")} />
      <path d={polys(brushLoop(belt, { w: 3 * lw, seed: seed + 10, parts: 2 }))} fill={INK} />
      <path d={polys(brushLoop(spline(shape, true, 3, 0.3), { w: 5 * lw, seed: seed + 11 }))} fill={INK} />
    </g>
  );
}
