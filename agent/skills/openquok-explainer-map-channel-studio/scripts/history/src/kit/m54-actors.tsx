// m54 cast + verbs on the map. A recurring cast stands ON the map and acts out the narration:
// walk a route, plant a flag on a gain, get pushed off on a loss, argue in a speech bubble, stamp a treaty, bow in a
// room scene. Every figure is a CastMember (the stickbook rig's props: x, y, s, dir, pose, face, outfit, headwear …),
// so the default white stick cast can be swapped for any other cast (CastProvider in m54-cast.tsx) or for a
// student's own drawing (imageMember) without touching a beat. Poses are authored facing right, local units
// (head r = 120, feet line y = 0, about 700 tall); everything readable sits in SCREEN px.
import type { ReactNode } from "react";
import { backOut, clamp01, ease, easeOut, lerp } from "./core";
import type { CastMember } from "./m54-cast-types";
import { POSES, Stick, type Outfit, type Pose } from "./m54-stick";
import type { V } from "./m54-geom";
import { F } from "./fonts";

// ---------------------------------------------------------------- palette + type (shared by every m54 module)
export const C = {
  sea: "#8FC3CB",
  seaDeep: "#6FA8B4",
  seaLine: "#5E95A2",
  land: "#F4E8C8",
  landShade: "#E6D6AE",
  coast: "#3B2F2A",
  river: "#5F9AAE",
  ink: "#2B211C",
  inkSoft: "#6E5A4A",
  paper: "#FFF8E8",
  siam: "#C8402F",
  siamTint: "#E0805A",
  france: "#2F5FA8",
  franceTint: "#4F86D9",
  gold: "#D9A53A",
  hi: "#FFD45C",
  velvet: "#8E1D25",
} as const;
export const FONT = {
  title: F("Montserrat"),
  body: F("DM Sans"),
  hand: F("Sriracha"),
  num: F("Oswald"),
};

/** Fade in over [a, a + r] and out over [b - r, b]: like core win() but always fades out at b (no stay-on rule). */
export const span = (t: number, a: number, b: number, r = 0.35) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

// ---------------------------------------------------------------- the cast interface
/**
 * One member of the recurring cast. `look` is everything the rig draws (outfit, hat, colours, identity for people
 * casts); `draw` replaces the whole figure (a student's drawing, another rig) and receives the same CastMember
 * props every beat already computes, so walk, bow, plant and push still read.
 */
export type Actor = {
  id: string;
  nameEn: string;
  side: "siam" | "france" | "crowd";
  look: Pick<CastMember, "outfit" | "headwear" | "headBack" | "who" | "seed" | "skin" | "lw" | "hold">;
  draw?: (p: CastMember) => ReactNode;
};

/** Lomphok: the envoys' tall white cone with gold rings (head-local, r = 120, facing right). */
export const LOMPHOK = (
  <g>
    <path d="M-114 -58 Q-98 -170 -42 -330 Q-8 -440 8 -486 Q24 -440 56 -330 Q104 -170 118 -58 Q0 -36 -114 -58Z" fill="#FBF7EC" stroke="#1a120c" strokeWidth={9} strokeLinejoin="round" />
    <path d="M-20 -110 Q-4 -300 8 -470 M40 -110 Q34 -280 14 -440" fill="none" stroke="#C9BFA6" strokeWidth={6} strokeLinecap="round" />
    <path d="M-112 -60 Q0 -38 116 -60 L110 -104 Q0 -84 -106 -104Z" fill="#D7A43B" stroke="#1a120c" strokeWidth={7} strokeLinejoin="round" />
    <path d="M-92 -142 Q2 -124 98 -142" fill="none" stroke="#D7A43B" strokeWidth={12} strokeLinecap="round" />
    <path d="M-62 -232 Q4 -218 70 -232" fill="none" stroke="#D7A43B" strokeWidth={9} strokeLinecap="round" />
  </g>
);

const envoy = (trim: string, seed: number): Actor["look"] => ({
  outfit: { hat: "none", top: "kimono", colors: { shirt: "#F3EEDF", sash: trim, trim } } satisfies Outfit,
  headwear: LOMPHOK,
  seed,
});

/** The demo cast (1686-1688). Envoys are roles, not portraits: no royal person is ever drawn. */
export const CAST = {
  rachathut: { id: "rachathut", nameEn: "Royal envoy", side: "siam", look: envoy("#C9A040", 3) },
  uppathut: { id: "uppathut", nameEn: "Envoy", side: "siam", look: envoy("#B5442E", 5) },
  trithut: { id: "trithut", nameEn: "Third-rank envoy", side: "siam", look: envoy("#4F7F5A", 8) },
  khunnang: { id: "khunnang", nameEn: "Siamese courtier", side: "siam", look: envoy("#7A5A9A", 27) },
  soldier: { id: "soldier", nameEn: "French soldier", side: "france", look: { outfit: { hat: "tricorn", top: "coat", bottom: "trousers", colors: { shirt: "#DCD6C6", trim: "#2F5FA8", trousers: "#3A3A46", hat: "#1E1E24" } }, seed: 11, hold: { kind: "staff" } } },
  courtier: { id: "courtier", nameEn: "French courtier", side: "france", look: { outfit: { hat: "curls", top: "coat", bottom: "trousers", colors: { shirt: "#2F5FA8", trim: "#E9D9A6", trousers: "#2E2A30", hair: "#6B4426" } }, seed: 13 } },
  bearer: { id: "bearer", nameEn: "Porter", side: "france", look: { outfit: { hat: "flatcap", top: "tunic", bottom: "trousers", colors: { shirt: "#B03A2E", trousers: "#2E3A6A", hat: "#1E1E24", belt: "#E9C46A" } }, seed: 17 } },
  local: { id: "local", nameEn: "Townsperson", side: "crowd", look: { outfit: { hat: "tricorn", top: "coat", bottom: "trousers", colors: { shirt: "#7E6A52", trousers: "#3B3530" } }, seed: 21 } },
  localB: { id: "localB", nameEn: "Townsperson", side: "crowd", look: { outfit: { hat: "straw", top: "tunic", bottom: "trousers", colors: { shirt: "#5C7A8C", trousers: "#3B3530" } }, seed: 23 } },
} satisfies Record<string, Actor>;

// ---------------------------------------------------------------- poses (facing right, local units)
const mixV = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** Blend two poses (every joint target, lean, neck, tilt, arch). */
export function mixPose(a: Pose, b: Pose, k: number): Pose {
  return {
    hip: mixV(a.hip, b.hip, k),
    lean: lerp(a.lean, b.lean, k),
    neck: lerp(a.neck ?? 0, b.neck ?? 0, k),
    tilt: lerp(a.tilt ?? 0, b.tilt ?? 0, k),
    feet: [mixV(a.feet[0], b.feet[0], k), mixV(a.feet[1], b.feet[1], k)],
    hands: [mixV(a.hands[0], b.hands[0], k), mixV(a.hands[1], b.hands[1], k)],
    elbows: k < 0.5 ? a.elbows : b.elbows,
    arch: lerp(a.arch ?? 6, b.arch ?? 6, k),
    finger: k < 0.5 ? a.finger : b.finger,
  };
}

/** Walk cycle at phase `ph` (radians; one stride per π). */
export function walkPose(ph: number): Pose {
  const s = Math.sin(ph), c = Math.cos(ph);
  return { hip: [0, -292 + Math.abs(s) * 10], lean: 8, neck: 2, feet: [[-60 * s, -Math.max(0, c) * 34], [60 * s, -Math.max(0, -c) * 34]], hands: [[50 * s - 10, -258], [-50 * s + 20, -258]], elbows: [1, 1], arch: 6 };
}

/** Bearer: walking with both fists on a carrying pole that rests on the shoulder (local y -500). */
export function carryPose(ph: number): Pose {
  const w = walkPose(ph);
  const b = Math.abs(Math.sin(ph)) * 8;
  return { ...w, lean: 2, hands: [[-30, -500 + b], [26, -500 + b]], elbows: [1, 1] };
}

const KNEEL_BOW: Pose = { hip: [-80, -150], lean: 74, neck: 16, tilt: 8, feet: [[-176, 0], [36, 0]], hands: [[176, -12], [214, -10]], elbows: [1, 1], arch: -4 };
const STAND_BOW: Pose = { hip: [-14, -290], lean: 46, neck: 14, tilt: 6, feet: [[-46, 0], [44, 0]], hands: [[70, -250], [96, -246]], elbows: [1, 1], arch: -2 };
/** Bow: k 0 stand > 1 kneeling with palms on the floor (court prostration), or a standing bow (curtain call). */
export const bowPose = (k: number, kneel = true): Pose => mixPose(POSES.stand, kneel ? KNEEL_BOW : STAND_BOW, k);

const PLANT_UP: Pose = { hip: [0, -292], lean: -4, neck: -4, feet: [[-60, 0], [56, 0]], hands: [[60, -560], [96, -640]], elbows: [-1, -1], arch: 4 };
const PLANT_DOWN: Pose = { hip: [10, -270], lean: 18, neck: 6, feet: [[-80, 0], [80, 0]], hands: [[130, -330], [150, -380]], elbows: [1, 1], arch: 4 };
/** Plant a flag: lift (k < 0.45), drive it down (0.45 to 0.7), stand proud. Hands meet on the pole. */
export function plantPose(k: number): Pose {
  if (k < 0.45) return mixPose(POSES.stand, PLANT_UP, ease(k, 0, 0.45));
  if (k < 0.7) return mixPose(PLANT_UP, PLANT_DOWN, ease(k, 0.45, 0.7, easeOut));
  return mixPose(PLANT_DOWN, { ...POSES.stand, hands: [[-34, -252], [110, -420]] }, ease(k, 0.7, 1));
}

const PUSHED: Pose = { hip: [-30, -280], lean: -22, neck: -10, tilt: -12, feet: [[-110, 0], [60, -30]], hands: [[-150, -600], [80, -620]], elbows: [-1, -1], arch: 12 };
/** Pushed off: recoil backwards with arms up, wobbling (ph drives the stagger). */
export function pushedPose(k: number, ph: number): Pose {
  const p = mixPose(POSES.stand, PUSHED, clamp01(k * 1.6));
  const w = Math.sin(ph) * 14 * clamp01(k);
  return { ...p, lean: p.lean + w * 0.5, hands: [[p.hands[0][0] + w, p.hands[0][1] - w], [p.hands[1][0] - w, p.hands[1][1] + w]] };
}

/** Argue: point at the other side, the arm jabbing with the speech rhythm. */
export function arguePose(ph: number, k = 1): Pose {
  const j = Math.max(0, Math.sin(ph)) * 40;
  return mixPose(POSES.stand, { ...POSES.point, lean: 10, neck: 6, hands: [[-30, -300], [230 + j * 0.4, -470 - j]] }, k);
}

/** Present an open palm (calm side of a negotiation). */
export const presentPose = (k: number): Pose => mixPose(POSES.stand, { ...POSES.present, hands: [[-30, -256], [170, -420]] }, k);

const STAMP_UP: Pose = { hip: [0, -292], lean: -6, neck: -2, feet: [[-50, 0], [50, 0]], hands: [[-34, -260], [70, -680]], elbows: [1, -1], arch: 4 };
const STAMP_DOWN: Pose = { hip: [6, -270], lean: 26, neck: 10, feet: [[-60, 0], [70, 0]], hands: [[-30, -280], [190, -250]], elbows: [1, 1], arch: 0 };
/** Stamp a treaty: raise the seal (k < 0.5) and slam it down. */
export function stampPose(k: number): Pose {
  return k < 0.55 ? mixPose(POSES.stand, STAMP_UP, ease(k, 0, 0.55)) : mixPose(STAMP_UP, STAMP_DOWN, ease(k, 0.55, 0.7, easeOut));
}

/** Cheer / wave (arms up, alternating). */
export function cheerPose(ph: number): Pose {
  const s = Math.sin(ph);
  return { ...POSES.raise, hands: [[-120 - s * 20, -620 + s * 30], [130 + s * 20, -640 - s * 30]], elbows: [-1, -1] };
}

// ---------------------------------------------------------------- one figure
export type ActorProps = {
  a: Actor;
  x: number;
  y: number;
  s: number;
  dir?: 1 | -1;
  pose: Pose;
  face?: CastMember["face"];
  t: number;
  op?: number;
  /** Pop-in scale (0..1, back-out). */
  pop?: number;
  /** Hide everything below this local y (standing in a ship or behind a wall). */
  clipBelow?: number;
  /** Draw a soft ground shadow (map mode). */
  shadow?: boolean;
  /** Name tag above the head (0..1 visibility). */
  tag?: number;
  tagSize?: number;
};

/** One cast member on screen: ground shadow, the figure (cast in charge, or the actor's own `draw`), name tag. */
export function ActorFigure({ a, x, y, s, dir = 1, pose, face = "neutral", t, op = 1, pop = 1, clipBelow, shadow = true, tag = 0, tagSize = 22 }: ActorProps) {
  if (op <= 0 || pop <= 0) return null;
  const k = Math.max(0.001, pop);
  const member: CastMember = { ...a.look, x: 0, y: 0, s, dir, pose, face, t, clipBelow, look: [0.3, 0] };
  const head = 960 * s; // tag height above the feet: lomphok tip clears 900
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`}>
      {shadow && <ellipse cx={0} cy={2 * s} rx={95 * s} ry={22 * s} fill="#2B211C" opacity={0.22} />}
      {a.draw ? a.draw(member) : <Stick {...member} />}
      {tag > 0 && (
        <g opacity={tag} transform={`translate(0 ${(-head - 10).toFixed(1)})`}>
          <rect x={-a.nameEn.length * tagSize * 0.3 - 12} y={-tagSize * 0.95} width={a.nameEn.length * tagSize * 0.6 + 24} height={tagSize * 1.45} rx={tagSize * 0.7} fill={a.side === "siam" ? C.siam : a.side === "france" ? C.france : C.inkSoft} stroke={C.paper} strokeWidth={2.5} />
          <text x={0} y={tagSize * 0.12} textAnchor="middle" fontFamily={FONT.body} fontWeight={600} fontSize={tagSize} fill={C.paper}>
            {a.nameEn}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * A student's own drawing as a cast member: the image stands on the feet line, faces with `dir`, bobs with the
 * pose's hip and leans with its spine, so every beat written for the rig still reads. `h` = drawn height in local
 * units (the rig is about 700 tall). Pass the result as an Actor's `draw`.
 */
export function imageMember(href: string, aspect = 0.62, h = 700) {
  return (p: CastMember) => {
    const s = p.s ?? 1, dir = p.dir ?? 1;
    const bob = (p.pose.hip[1] + 296) * s;
    const w = h * aspect;
    return (
      <g transform={`translate(${p.x} ${p.y + bob}) rotate(${(p.pose.lean - 4) * 0.5 * dir}) scale(${s * dir} ${s})`}>
        <image href={href} x={-w / 2} y={-h} width={w} height={h} preserveAspectRatio="xMidYMax meet" />
      </g>
    );
  };
}

// ---------------------------------------------------------------- verbs drawn around the cast
/** Flag on a pole: drops in from above, sticks with a dust puff, then the cloth unfurls and waves. */
export function Flag({ x, y, h, k, t, color, edge = C.ink, label, size = 1, down = 0 }: { x: number; y: number; h: number; k: number; t: number; color: string; edge?: string; label?: string; size?: number; down?: number }) {
  if (k <= 0) return null;
  const drop = ease(k, 0, 0.35, (v) => v * v);
  const fy = lerp(-h * 1.2, 0, drop);
  const unfurl = ease(k, 0.35, 0.8, easeOut) * (1 - down);
  const dust = k > 0.35 && k < 0.75 ? ease(k, 0.35, 0.75) : 0;
  const w = h * 0.62 * unfurl;
  const fh = h * 0.38;
  const top = y + fy - h * (1 - down * 0.85);
  const wave = (i: number) => Math.sin(t * 7 - i * 1.4) * fh * 0.08 * unfurl;
  const pts = Array.from({ length: 6 }, (_, i) => [x + (w * i) / 5, top + wave(i)] as V);
  const cloth = `M${x} ${top} ${pts.map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join(" ")} L${(x + w).toFixed(1)} ${(top + fh + wave(5)).toFixed(1)} ${[...pts].reverse().map(([px, py]) => `L${px.toFixed(1)} ${(py + fh).toFixed(1)}`).join(" ")} Z`;
  return (
    <g>
      {dust > 0 &&
        [-1, 1].map((d) => (
          <circle key={d} cx={x + d * (8 + dust * 26) * size} cy={y - 4 - dust * 8} r={(6 + dust * 10) * size} fill="#E6D6AE" opacity={0.8 * (1 - dust)} />
        ))}
      <ellipse cx={x} cy={y + 1} rx={10 * size} ry={3.5 * size} fill={C.ink} opacity={0.25 * drop} />
      <line x1={x} y1={y + fy} x2={x} y2={y + fy - h} stroke={C.ink} strokeWidth={4 * size} strokeLinecap="round" />
      <circle cx={x} cy={y + fy - h - 3 * size} r={5 * size} fill={C.gold} stroke={C.ink} strokeWidth={1.5} />
      {w > 1 && <path d={cloth} fill={color} stroke={edge} strokeWidth={2.2 * size} strokeLinejoin="round" />}
      {label && unfurl > 0.6 && (
        <text x={x + w / 2} y={top + fh * 0.66} textAnchor="middle" fontFamily={FONT.body} fontWeight={700} fontSize={fh * 0.5} fill={color === "#FFFFFF" || color === "#F7F4EA" ? C.france : C.paper} opacity={ease(unfurl, 0.6, 1)}>
          {label}
        </text>
      )}
    </g>
  );
}

/**
 * Speech bubble anchored at the speaker's mouth (tail tip at x, y). `kind`: "say" = round, "argue" = jagged and
 * shaking, "think" = cloud dots. Screen px; w/h are the bubble box; text is Sriracha hand lettering.
 */
export function Bubble({ x, y, w, h, k, t, text, kind = "say", side = 1, size = 30, color = C.ink, fill = "#FFFFFF", icon }: { x: number; y: number; w: number; h: number; k: number; t: number; text: string; kind?: "say" | "argue" | "think"; side?: 1 | -1; size?: number; color?: string; fill?: string; icon?: ReactNode }) {
  if (k <= 0) return null;
  const pop = backOut(clamp01(k));
  const shake = kind === "argue" ? Math.sin(t * 38) * 2.2 : 0;
  const bx = x + side * w * 0.12 - (side < 0 ? w : 0), by = y - h - 34;
  const cx = bx + w / 2, cy = by + h / 2;
  let body: ReactNode;
  if (kind === "argue") {
    const n = 22;
    const d = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const r = i % 2 ? 1 : 1.16;
      return `${i ? "L" : "M"}${(cx + Math.cos(a) * (w / 2) * r).toFixed(1)} ${(cy + Math.sin(a) * (h / 2) * r).toFixed(1)}`;
    }).join(" ") + " Z";
    body = <path d={d} fill={fill} stroke={color} strokeWidth={3.5} strokeLinejoin="round" />;
  } else {
    body = <rect x={bx} y={by} width={w} height={h} rx={Math.min(h / 2, 34)} fill={fill} stroke={color} strokeWidth={3} />;
  }
  const tail = kind === "think"
    ? [0.3, 0.6].map((f, i) => <circle key={i} cx={lerp(x, cx, 1 - f)} cy={lerp(y, by + h, 1 - f)} r={5 + i * 4} fill={fill} stroke={color} strokeWidth={2.5} />)
    : <path d={`M${(cx - side * w * 0.08).toFixed(1)} ${(by + h - 4).toFixed(1)} L${x} ${y} L${(cx + side * w * 0.12).toFixed(1)} ${(by + h - 4).toFixed(1)}`} fill={fill} stroke={color} strokeWidth={3} strokeLinejoin="round" />;
  return (
    <g transform={`translate(${(x + shake).toFixed(1)} ${y.toFixed(1)}) scale(${pop.toFixed(3)}) translate(${-x} ${-y})`} opacity={clamp01(k * 3)}>
      {kind !== "think" && tail}
      {body}
      {kind !== "think" && <path d={`M${(cx - side * w * 0.08 + side * 3).toFixed(1)} ${(by + h - 6).toFixed(1)} L${(cx + side * w * 0.12 - side * 3).toFixed(1)} ${(by + h - 6).toFixed(1)}`} stroke={fill} strokeWidth={5} />}
      {kind === "think" && tail}
      {icon && <g transform={`translate(${bx + 14} ${cy})`}>{icon}</g>}
      <text x={icon ? cx + 22 : cx} y={cy + size * 0.36} textAnchor="middle" fontFamily={FONT.hand} fontSize={size} fill={color}>
        {text}
      </text>
    </g>
  );
}

/**
 * Treaty stamp: a parchment sheet unrolls, two seal impressions land one after the other with an ink splash and a
 * jolt. `k` 0..1 over the beat. Screen px; (x, y) = sheet centre.
 */
export function TreatyStamp({ x, y, w, k, t, title, date, seals }: { x: number; y: number; w: number; k: number; t: number; title: string; date: string; seals: [string, string] }) {
  if (k <= 0) return null;
  const h = w * 0.8;
  const open = ease(k, 0, 0.3, easeOut);
  const st = [ease(k, 0.38, 0.5, (v) => v * v), ease(k, 0.58, 0.7, (v) => v * v)];
  const jolt = [0.5, 0.7].reduce((s, a) => s + (k > a && k < a + 0.08 ? Math.sin((k - a) * 160) * (1 - (k - a) / 0.08) * 3 : 0), 0);
  const sh = h * open;
  return (
    <g transform={`translate(${x} ${(y + jolt).toFixed(1)})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={sh} rx={6} fill={C.ink} opacity={0.18} />
      <rect x={-w / 2} y={-h / 2} width={w} height={sh} rx={6} fill="#FBF1D6" stroke={C.inkSoft} strokeWidth={2} />
      <rect x={-w / 2 - 6} y={-h / 2 - 10} width={w + 12} height={18} rx={9} fill="#D9C08A" stroke={C.inkSoft} strokeWidth={2} />
      <rect x={-w / 2 - 6} y={-h / 2 + sh - 8} width={w + 12} height={18} rx={9} fill="#D9C08A" stroke={C.inkSoft} strokeWidth={2} />
      {open > 0.7 && (
        <g opacity={ease(open, 0.7, 1)}>
          <text x={0} y={-h / 2 + w * 0.14} textAnchor="middle" fontFamily={FONT.title} fontWeight={700} fontSize={w * 0.1} fill={C.ink}>
            {title}
          </text>
          {[0.3, 0.38, 0.46].map((f, i) => (
            <path key={f} d={`M${-w * 0.36} ${-h / 2 + h * f} q ${w * 0.18} ${-4 - i} ${w * 0.36} 0 t ${w * 0.36} 0`} fill="none" stroke={C.inkSoft} strokeWidth={2} opacity={0.6} />
          ))}
          <text x={0} y={-h / 2 + h * 0.6} textAnchor="middle" fontFamily={FONT.body} fontWeight={600} fontSize={w * 0.075} fill={C.inkSoft}>
            {date}
          </text>
        </g>
      )}
      {st.map((s, i) => {
        if (s <= 0) return null;
        const sx = (i ? 1 : -1) * w * 0.24, sy = h * 0.32;
        const sc = lerp(2.4, 1, s);
        const splash = s >= 1 ? ease(k, i ? 0.7 : 0.5, (i ? 0.7 : 0.5) + 0.12) : 0;
        return (
          <g key={i} transform={`translate(${sx} ${sy}) rotate(${i ? 8 : -10}) scale(${sc})`} opacity={Math.min(1, s * 2)}>
            {splash > 0 &&
              Array.from({ length: 8 }, (_, j) => {
                const a = (j / 8) * Math.PI * 2 + i;
                return <circle key={j} cx={Math.cos(a) * w * 0.12 * (1 + splash * 0.4)} cy={Math.sin(a) * w * 0.12 * (1 + splash * 0.4)} r={3 * (1 - splash) + 1} fill={seals[i]} opacity={0.7 * (1 - splash * 0.6)} />;
              })}
            <circle r={w * 0.1} fill="none" stroke={seals[i]} strokeWidth={w * 0.022} opacity={0.9} />
            <circle r={w * 0.07} fill={seals[i]} opacity={0.82} />
            <path d={`M${-w * 0.035} 0 L0 ${-w * 0.04} L${w * 0.035} 0 L0 ${w * 0.04}Z`} fill="#FBF1D6" opacity={0.85} />
          </g>
        );
      })}
    </g>
  );
}

/** "!" / "?" pop over a head (crowd reactions). */
export function Exclaim({ x, y, k, text = "!", size = 34, color = C.siam }: { x: number; y: number; k: number; text?: string; size?: number; color?: string }) {
  if (k <= 0) return null;
  const p = backOut(clamp01(k));
  return (
    <text x={x} y={y} textAnchor="middle" fontFamily={FONT.num} fontSize={size * p} fill={color} stroke={C.paper} strokeWidth={size * 0.12} paintOrder="stroke" opacity={clamp01(k * 3)}>
      {text}
    </text>
  );
}
