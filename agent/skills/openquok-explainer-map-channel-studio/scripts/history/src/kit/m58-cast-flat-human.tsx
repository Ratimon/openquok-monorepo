// Copied for m58 from the stickbook kit (src/kit/cast/flat-human.tsx); ours. Imports rewired to m58-* copies.
// Cast "flat-human": flat-vector people (no ink outlines, flat fills, the far side one tone darker) with real faces,
// hair styles, skin tones, outfits, ages and builds. It plays the Stick's props: same Pose and skeleton, the scene's
// `outfit` becomes real clothes (cap + parka stays cap + parka), `hold` items, costume slots, `lit` relight + rim.
// Upgraded from the flat-zombie shorts' person rig (src/flat/person.tsx in kit-tmp/flat-zombie).
import type { ReactNode } from "react";
import { ellipsePts, mix, poly, spline, vadd, vnorm, vscale, vsub, type V } from "./m58-geom";
import { Glow, Lit, type Lit2D } from "./m58-light";
import { useSid } from "./m58-paint";
import { bodyFrame, localLit, type Expr, type OutfitColor, type Top } from "./m58-stick";
import { alongLimb, buildOf, handD, limbD, shoePts, skirtPts, torsoPts } from "./m58-cast-body";
import { EAR, gearParts, hairParts, hatParts, SKULL, SKULL_FRONT, type Part, type Role } from "./m58-cast-shapes";
import type { CastMember, HairStyle, Who } from "./m58-cast-types";

/** Head-local scale of flat-human (its head frame / the stick head's r = 120 frame). */
export const FLAT_HEAD_K = 0.7;
/** Six skin tones (Who.tone). */
export const SKIN = { porcelain: "#f3d6c1", light: "#eabd9b", tan: "#d29d74", brown: "#ab704a", deep: "#7d4c31", ebony: "#56331f" } as const;
/** Hair colours (Who.hairColor). */
export const HAIR = { black: "#1d1714", brown: "#4a2f1f", auburn: "#7a3a22", blond: "#c9a35a", grey: "#b9b5ae", white: "#e8e4dc" } as const;

const LINE = "#2a1c18";
const FAR = "#121624";
const far = (c: string) => mix(c, FAR, 0.3);
const E = (c: V, rx: number, ry: number, rot = 0) => poly(ellipsePts(c[0], c[1], rx, ry, 28, rot));

/** Default garment colours (the stick's palette, so a scene's costume keeps its colours across casts). */
const TOP_DEF: Partial<Record<Top, string>> = { flannel: "#a6342a", tunic: "#7b8550", coat: "#34405a", parka: "#b8442c", happi: "#2f4f7a", kimono: "#5b4a68", toga: "#efe7d4" };
const HAT_DEF: Record<string, string> = { cap: "#2f4a6e", flatcap: "#6b5a48", straw: "#e2c27a", tricorn: "#211b1d", sunhelmet: "#cdb88a", bandana: "#b8322a", hachimaki: "#f2efe6", headcloth: "#e8d9a8", beanie: "#8a2f2f", fedora: "#3a3430", hood: "#b8442c" };

type Look = { kind: Expr; look: V; blink: number; front: boolean; undead: boolean; tone: string; who: Who; id: string; t: number; patch: boolean; stache: boolean; hairC: string };

/** Eye: sclera, iris + pupil (following `look`), catchlight, lid cover (blink / half-lid / slant) and the lash line. */
function Eye({ c, rx, ry, look, cover, slant, pupil, lash, undead, tone, iris, id }: { c: V; rx: number; ry: number; look: V; cover: number; slant: number; pupil: number; lash: boolean; undead: boolean; tone: string; iris: string; id: string }) {
  if (cover >= 0.92) return <path d={`M ${c[0] - rx} ${c[1] + 2} Q ${c[0]} ${c[1] + ry * 0.45} ${c[0] + rx} ${c[1] + 2}`} stroke={LINE} strokeWidth={6} fill="none" strokeLinecap="round" />;
  const ic: V = [c[0] + look[0] * rx * 0.42, c[1] + look[1] * ry * 0.34 + 2];
  const ir = Math.min(rx, ry) * 0.72;
  const lidY = c[1] - ry + 2 * ry * cover;
  const lid: V[] = [[c[0] - rx - 4, c[1] - ry - 8], [c[0] + rx + 4, c[1] - ry - 8], [c[0] + rx + 4, lidY - slant], [c[0] - rx - 4, lidY + slant]];
  return (
    <g>
      <clipPath id={id}>
        <path d={E(c, rx, ry)} />
      </clipPath>
      <path d={E(c, rx, ry)} fill={undead ? "#d9d7a4" : "#fbf8f1"} />
      <g clipPath={`url(#${id})`}>
        {undead ? (
          <circle cx={ic[0]} cy={ic[1]} r={ir * 0.32} fill="#3a2a20" />
        ) : (
          <>
            <circle cx={ic[0]} cy={ic[1]} r={ir} fill={iris} />
            <circle cx={ic[0]} cy={ic[1]} r={ir * 0.5 * pupil} fill="#120c0a" />
            <circle cx={ic[0] - ir * 0.35} cy={ic[1] - ir * 0.38} r={ir * 0.24} fill="#ffffff" />
          </>
        )}
        <path d={E([c[0], c[1] - ry * 0.9], rx * 1.3, ry * 0.5)} fill="#000000" opacity={0.08} />
        {cover > 0.02 ? <path d={poly(lid)} fill={tone} /> : null}
      </g>
      {cover > 0.02 ? (
        <path d={`M ${c[0] - rx - 2} ${lidY + slant} L ${c[0] + rx + 2} ${lidY - slant}`} stroke={LINE} strokeWidth={6} strokeLinecap="round" />
      ) : (
        <path d={`M ${c[0] - rx - 1} ${c[1] - 2} C ${c[0] - rx * 0.8} ${c[1] - ry * 1.15} ${c[0] + rx * 0.8} ${c[1] - ry * 1.15} ${c[0] + rx + 1} ${c[1] - 4}`} stroke={LINE} strokeWidth={6} fill="none" strokeLinecap="round" />
      )}
      {lash ? <path d={`M ${c[0] + rx - 2} ${c[1] - ry * 0.55 + (cover > 0.02 ? 2 * ry * cover : 0)} l 10 -8`} stroke={LINE} strokeWidth={4.5} strokeLinecap="round" /> : null}
    </g>
  );
}

/** Per expression: eye cover (0 open), lid slant, eye size, pupil size, brow lift / slant, mouth. */
const EXPR: Record<Expr, { cover: number; slant: number; size: number; pupil: number; lift: number; bslant: number; front?: number }> = {
  neutral: { cover: 0.12, slant: 0, size: 1, pupil: 1, lift: 0, bslant: 0 },
  joy: { cover: 0.95, slant: 0, size: 1, pupil: 1, lift: -8, bslant: -2 },
  angry: { cover: 0.34, slant: 8, size: 0.95, pupil: 1, lift: 10, bslant: 12 },
  scared: { cover: 0, slant: 0, size: 1.22, pupil: 0.55, lift: -14, bslant: -10 },
  sad: { cover: 0.32, slant: -8, size: 1, pupil: 1, lift: -4, bslant: -12 },
  surprised: { cover: 0, slant: 0, size: 1.25, pupil: 0.7, lift: -22, bslant: 0 },
  sly: { cover: 0.48, slant: 0, size: 1, pupil: 1, lift: 2, bslant: 6, front: -10 },
  disgust: { cover: 0.42, slant: 4, size: 0.95, pupil: 1, lift: 6, bslant: 8, front: -6 },
  thinking: { cover: 0.16, slant: 0, size: 1, pupil: 1, lift: -4, bslant: 0, front: -12 },
};

function mouth(kind: Expr, m: V, w: number, t: number, undead: boolean, f: boolean): ReactNode {
  const [x, y] = m;
  const stroke = { stroke: LINE, strokeWidth: 6, fill: "none", strokeLinecap: "round" as const };
  const inside = "#5a1f22";
  if (undead && (kind === "sad" || kind === "neutral" || kind === "scared")) return <path d={`M ${x - w * 0.5} ${y - 4} Q ${x} ${y - 10} ${x + w * 0.5} ${y - 2} Q ${x + w * 0.4} ${y + 26} ${x} ${y + 28} Q ${x - w * 0.45} ${y + 24} ${x - w * 0.5} ${y - 4} Z`} fill="#2a1414" />;
  switch (kind) {
    case "joy":
      return (
        <g>
          <path d={`M ${x - w * 0.6} ${y - 6} Q ${x} ${y - 2} ${x + w * 0.6} ${y - 8} Q ${x + w * 0.45} ${y + 30} ${x} ${y + 32} Q ${x - w * 0.5} ${y + 28} ${x - w * 0.6} ${y - 6} Z`} fill={inside} />
          <path d={`M ${x - w * 0.52} ${y - 4} Q ${x} ${y} ${x + w * 0.52} ${y - 6} L ${x + w * 0.46} ${y + 6} Q ${x} ${y + 9} ${x - w * 0.46} ${y + 6} Z`} fill="#f7f2e8" />
          <path d={E([x + 2, y + 24], w * 0.28, 8)} fill="#d0626a" />
        </g>
      );
    case "angry":
      return (
        <g>
          <path d={`M ${x - w * 0.55} ${y + 6} Q ${x} ${y - 6} ${x + w * 0.55} ${y + 8} L ${x + w * 0.5} ${y + 22} Q ${x} ${y + 14} ${x - w * 0.5} ${y + 20} Z`} fill="#f7f2e8" stroke={LINE} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M ${x - w * 0.5} ${y + 13} Q ${x} ${y + 5} ${x + w * 0.5} ${y + 15} M ${x - w * 0.2} ${y + 2} L ${x - w * 0.2} ${y + 20} M ${x + w * 0.18} ${y + 2} L ${x + w * 0.18} ${y + 20}`} stroke={LINE} strokeWidth={3} fill="none" />
        </g>
      );
    case "scared": {
      const o = 1 + Math.abs(Math.sin(t * 9)) * 0.12;
      return (
        <g>
          <path d={`M ${x - w * 0.42} ${y + 4} Q ${x - w * 0.2} ${y - 6} ${x} ${y} Q ${x + w * 0.2} ${y - 6} ${x + w * 0.42} ${y + 4} Q ${x + w * 0.36} ${y + 26 * o} ${x} ${y + 28 * o} Q ${x - w * 0.36} ${y + 26 * o} ${x - w * 0.42} ${y + 4} Z`} fill={inside} />
          <path d={`M ${x - w * 0.34} ${y + 2} Q ${x} ${y + 4} ${x + w * 0.34} ${y + 2} L ${x + w * 0.3} ${y + 8} Q ${x} ${y + 10} ${x - w * 0.3} ${y + 8} Z`} fill="#f7f2e8" />
        </g>
      );
    }
    case "sad":
      return <path d={`M ${x - w * 0.45} ${y + 12} Q ${x} ${y - 6} ${x + w * 0.45} ${y + 10}`} {...stroke} />;
    case "surprised":
      return <path d={E([x, y + 10], w * 0.24, 18)} fill={inside} />;
    case "sly":
      return <path d={`M ${x - w * 0.4} ${y + 4} Q ${x + w * 0.05} ${y + 10} ${x + w * 0.5} ${y - 8}`} {...stroke} />;
    case "disgust":
      return <path d={`M ${x - w * 0.45} ${y + 10} Q ${x - w * 0.22} ${y - 2} ${x} ${y + 6} Q ${x + w * 0.22} ${y + 14} ${x + w * 0.48} ${y - 2}`} {...stroke} />;
    case "thinking":
      return <path d={`M ${x - w * 0.05} ${y + 6} Q ${x + w * 0.2} ${y + 2} ${x + w * 0.42} ${y + 6}`} {...stroke} />;
    default:
      return <path d={`M ${x - w * 0.42} ${y + 2} Q ${x} ${y + (f ? 10 : 8)} ${x + w * 0.42} ${y}`} {...stroke} />;
  }
}

/** Face in the stick head frame (r = 120, facing right): eyes where the stick's eyes are, so eye overlays line up. */
function FaceParts({ L, id }: { L: Look; id: string }) {
  const { kind, front, who, tone, undead } = L;
  const X = EXPR[kind];
  const f = who.gender === "f";
  const child = who.age === "child";
  const elder = who.age === "elder";
  const shade = mix(tone, "#3a1c12", 0.3);
  const eyes: V[] = front ? [[-40, -12], [40, -12]] : [[-14, -10], [54, -12]];
  const sz = X.size * (child ? 1.22 : 1);
  const rxs = front ? [18, 18] : [18, 15];
  const closed = L.blink;
  const nodes: ReactNode[] = [];
  // brows
  eyes.forEach((c, i) => {
    const lift = X.lift + (i === 1 && X.front ? X.front : 0);
    const inner = front ? (i === 0 ? 1 : -1) : i === 0 ? 1 : -1;
    const bw = rxs[i] * 1.2;
    const y = c[1] - 36 * sz + lift;
    const sl = X.bslant * (front ? 1 : i === 0 ? 1 : 0.8);
    const a: V = [c[0] - bw, y - sl * inner * 0.5], b: V = [c[0] + bw, y + sl * inner * 0.5];
    nodes.push(<path key={`b${i}`} d={`M ${a[0]} ${a[1]} Q ${c[0]} ${y - 6 - Math.abs(sl) * 0.2} ${b[0]} ${b[1]}`} stroke={undead ? mix(L.hairC, tone, 0.4) : L.hairC === HAIR.white || L.hairC === HAIR.grey ? "#8a8580" : mix(L.hairC, LINE, 0.4)} strokeWidth={f ? 6 : 9} fill="none" strokeLinecap="round" />);
  });
  // eyes (+ sockets for the undead, crow's feet for elders)
  eyes.forEach((c, i) => {
    if (L.patch && i === 0) return;
    const inner = front ? (i === 0 ? 1 : -1) : i === 0 ? 1 : -1;
    if (undead) nodes.push(<path key={`so${i}`} d={E(c, rxs[i] * 1.6 * sz, 26 * sz)} fill="#2a2a1c" opacity={0.28} />);
    if (kind === "joy" && closed < 0.9) {
      nodes.push(<path key={`j${i}`} d={`M ${c[0] - rxs[i]} ${c[1] + 4} Q ${c[0]} ${c[1] - 16} ${c[0] + rxs[i]} ${c[1] + 4}`} stroke={LINE} strokeWidth={6} fill="none" strokeLinecap="round" />);
      return;
    }
    nodes.push(<Eye key={`e${i}`} c={c} rx={rxs[i] * sz} ry={22 * sz} look={L.look} cover={Math.max(X.cover, closed)} slant={X.slant * inner} pupil={X.pupil} lash={f} undead={undead} tone={tone} iris={who.eyes ?? "#4a2f22"} id={`${id}e${i}`} />);
    if (elder) nodes.push(<path key={`cf${i}`} d={front ? `M ${c[0] - inner * 26} ${c[1] - 2} l ${-inner * 10} -6 M ${c[0] - inner * 26} ${c[1] + 6} l ${-inner * 10} 4` : `M ${c[0] - 28} ${c[1] - 2} l -10 -6 M ${c[0] - 28} ${c[1] + 6} l -10 4`} stroke={shade} strokeWidth={3} strokeLinecap="round" />);
  });
  if (L.patch) {
    const c = eyes[0];
    nodes.push(<path key="pt" d={`M -96 -54 L ${c[0]} ${c[1] - 6} L 100 -40`} stroke="#1a1414" strokeWidth={5} fill="none" />, <path key="pc" d={E([c[0], c[1] + 2], 22, 20)} fill="#1a1414" />);
  }
  // nose
  nodes.push(
    front ? (
      <path key="n" d="M -8 26 Q 0 32 8 26" stroke={shade} strokeWidth={5} fill="none" strokeLinecap="round" />
    ) : (
      <g key="n">
        <path d="M 94 -18 C 104 -2 118 14 120 24 C 121 33 110 36 100 33 C 94 31 90 28 88 24 Z" fill={tone} />
        <path d="M 88 24 C 92 30 100 34 110 34 C 116 34 120 30 120 24 C 116 30 106 32 96 28 Z" fill={shade} opacity={0.7} />
        <circle cx={104} cy={28} r={3.5} fill={shade} />
      </g>
    ),
  );
  // cheeks
  if (f || child || kind === "joy") nodes.push(<path key="ck" d={front ? `${E([-50, 28], 16, 10)} ${E([50, 28], 16, 10)}` : `${E([-14, 32], 18, 11)} ${E([76, 28], 11, 10)}`} fill="#e8796a" opacity={0.28} />);
  if (elder) nodes.push(<path key="wr" d={front ? "M -30 -60 Q 0 -66 30 -60 M -24 -72 Q 0 -78 24 -72 M -26 40 Q -36 60 -26 76 M 26 40 Q 36 60 26 76" : "M 0 -64 Q 30 -70 60 -64 M 6 -76 Q 30 -82 56 -76 M 76 38 Q 64 56 72 74"} stroke={shade} strokeWidth={3.5} fill="none" strokeLinecap="round" opacity={0.8} />);
  // beard / stubble / moustache
  const beard = who.beard ?? "none";
  if (!child && beard === "stubble") nodes.push(<path key="st" d={front ? "M -80 40 C -70 100 -30 116 0 118 C 30 116 70 100 80 40 C 50 60 30 54 0 56 C -30 54 -50 60 -80 40 Z" : "M -20 52 C -10 96 20 120 50 116 C 76 108 92 80 98 46 C 70 56 50 50 40 46 C 20 52 0 56 -20 52 Z"} fill={mix(L.hairC, tone, 0.35)} opacity={0.35} />);
  if (!child && beard === "beard") nodes.push(<path key="bd" d={front ? "M -96 10 C -96 90 -50 136 0 140 C 50 136 96 90 96 10 C 80 60 50 50 30 56 C 10 50 -10 50 -30 56 C -50 50 -80 60 -96 10 Z" : "M -40 20 C -40 100 10 146 56 138 C 92 128 104 80 102 40 C 80 56 60 52 46 48 C 26 54 8 54 -8 50 C -20 44 -30 32 -40 20 Z"} fill={L.hairC} />);
  if (!child && beard === "goatee") nodes.push(<path key="gt" d={front ? "M -16 92 Q 0 128 16 92 Q 0 100 -16 92 Z" : "M 34 96 Q 50 132 70 94 Q 52 102 34 96 Z"} fill={L.hairC} />);
  if (L.stache) nodes.push(<path key="ms" d={front ? "M -40 50 Q -20 36 0 44 Q 20 36 40 50 Q 20 56 0 50 Q -20 56 -40 50 Z" : "M 20 48 Q 40 30 64 38 Q 88 30 98 46 Q 80 54 64 48 Q 40 56 20 48 Z"} fill={L.hairC} />);
  nodes.push(<g key="m">{mouth(kind, front ? [0, 64] : [48, 64], front ? 44 : 40, L.t, undead, f)}</g>);
  if (f && !undead && kind !== "joy" && kind !== "surprised" && kind !== "scared") nodes.push(<path key="lp" d={E(front ? [0, 70] : [50, 70], 12, 5)} fill="#c4504f" opacity={0.35} />);
  if (kind === "sad" && !undead) nodes.push(<path key="tr" d={`M ${eyes[0][0] + 6} ${eyes[0][1] + 22} q -6 14 0 22 q 6 -8 0 -22 Z`} fill="#9fd6f0" opacity={0.85} />);
  if (who.glasses) {
    nodes.push(
      <g key="gl" stroke="#1c1716" strokeWidth={5} fill="#cfe3ef" fillOpacity={0.12}>
        {eyes.map((c, i) => (
          <path key={i} d={E(c, rxs[i] * 1.55, 24)} />
        ))}
        <path d={`M ${eyes[0][0] + rxs[0] * 1.55} ${eyes[0][1] - 4} Q ${(eyes[0][0] + eyes[1][0]) / 2} ${eyes[0][1] - 12} ${eyes[1][0] - rxs[1] * 1.55} ${eyes[1][1] - 4}`} fill="none" />
        {front ? null : <path d={`M ${eyes[0][0] - rxs[0] * 1.55} ${eyes[0][1] - 4} L -50 -6`} fill="none" />}
      </g>,
    );
  }
  return <g>{nodes}</g>;
}

/** Paint a shape part in flat colours. */
function paint(parts: Part[], col: (r: Role) => string, k: string): ReactNode {
  return parts.map((q, i) => <path key={`${k}${i}`} d={q.d} fill={q.role === "dark" && !q.d.includes("Z") ? "none" : col(q.role)} stroke={q.role === "dark" && !q.d.includes("Z") ? col("dark") : undefined} strokeWidth={q.role === "dark" ? 5 : undefined} opacity={q.op} />);
}

/** A flat-vector person. Same props as <Stick> plus `who`. */
export function FlatHuman(p: CastMember) {
  const id = useSid();
  const { s = 1, dir = 1, face = "neutral", look = [0, 0], blink = 0, outfit = {}, hold, t = 0 } = p;
  const who: Who = p.who ?? {};
  const P = p.pose;
  const F = bodyFrame(P);
  const B = buildOf(who);
  const undead = p.skin != null;
  const tone = p.skin ?? who.tone ?? SKIN.tan;
  const col = (ch: OutfitColor, def: string) => outfit.colors?.[ch] ?? def;
  const age = who.age ?? "adult";
  const ageK = age === "child" ? 0.68 : age === "teen" ? 0.9 : 1;
  const K = FLAT_HEAD_K * (age === "child" ? 1.3 : age === "teen" ? 1.06 : 1);
  const hairStyle: HairStyle = who.hair ?? (undead ? "messy" : who.gender === "f" ? "long" : "short");
  const hairC = who.hairColor ?? (age === "elder" ? HAIR.grey : undead ? "#2a2620" : HAIR.black);

  // ---- clothes from the scene's outfit (stick vocabulary) or the person's everyday clothes
  const top: Top | "tee" = outfit.top ?? "tee";
  const bare = top === "bare" && who.gender !== "f";
  const bottom = outfit.bottom && outfit.bottom !== "none" ? outfit.bottom : who.skirt ? "skirt" : "trousers";
  const shirt = top === "tee" || (top === "bare" && !bare) ? (who.shirt ?? "#3d6f8e") : top === "toga" ? col("toga", TOP_DEF.toga!) : top === "bare" ? tone : col("shirt", TOP_DEF[top] ?? "#3d6f8e");
  const trim = col("trim", top === "coat" ? "#e9e3d6" : top === "parka" ? "#3a3236" : "#efe8d6");
  const sash = col("sash", "#a8322c");
  const denim = col("denim", "#4a6890");
  const pants = bottom === "kilt" ? col("kilt", "#f3ead6") : bottom === "overalls" || bottom === "bib-overalls" ? denim : col("trousers", who.pants ?? "#353a46");
  const shoes = col("boots", who.shoes ?? "#1f1b1d");
  const belt = col("belt", "#4a3322");
  const longSleeve = top === "flannel" || top === "coat" || top === "parka" || top === "happi" || top === "kimono";
  const wideSleeve = top === "happi" || top === "kimono";
  const shortSleeve = top === "tee" || top === "tunic" || (top === "bare" && !bare);
  const skirtK = top === "coat" ? 1.08 : top === "kimono" ? 2.0 : top === "tunic" ? 0.5 : top === "toga" ? 1.7 : top === "happi" ? 0.32 : top === "parka" ? 0.2 : 0;
  const legsBare = bottom === "kilt" || bottom === "skirt" || bottom === "overalls";
  const Bp = top === "parka" ? { ...B, back: B.back * 1.14, front: B.front * 1.12 } : B;

  // ---- light (inside the mirrored frame)
  const L = p.lit ? localLit(p.lit, dir) : undefined;
  const LH = p.litHead ? localLit(p.litHead, dir) : L;
  const lit = (node: ReactNode, l: Lit2D | undefined, band: number, k: string) => (l ? <Lit key={k} l={{ ...l, band: (l.band ?? band) * (band / 46) }}>{node}</Lit> : <g key={k}>{node}</g>);

  // ---- limbs
  const lw = B.limb;
  /** Legs start inside the pelvis (cut ends hidden by the torso) and end cut at the ankle (the shoe covers it). */
  const legD = (i: 0 | 1, w: [number, number, number]) => limbD(vadd(F.hip, [i ? 8 : -8, -6]), F.knees[i], F.ankles[i], w.map((v) => v * lw) as [number, number, number], "none");
  const busy = (i: 0 | 1) => !!hold && (hold.kind === "pitchfork" || hold.kind === "shovel" || (hold.hand ?? 1) === i);
  const leg = (i: 0 | 1) => {
    const sh = i === 0 ? far : (c: string) => c;
    const shorts = bottom === "overalls";
    return (
      <g key={`leg${i}`}>
        {legsBare || shorts ? <path d={legD(i, [50, 38, 28])} fill={sh(tone)} /> : null}
        {legsBare ? null : shorts ? <path d={limbD(vadd(F.hip, [i ? 8 : -8, -6]), alongLimb(F.hips[i], F.knees[i], F.ankles[i], 0.22), alongLimb(F.hips[i], F.knees[i], F.ankles[i], 0.42), [62 * lw, 58 * lw, 56 * lw], "none")} fill={sh(pants)} /> : <path d={legD(i, [62, 50, 44])} fill={sh(pants)} />}
        <path d={poly(shoePts(P.feet[i], !!P.front && i === 0, 1.0))} fill={sh(shoes)} />
        <path d={poly(shoePts(P.feet[i], !!P.front && i === 0, 1.0).slice(0, 4))} fill="#ffffff" opacity={0.06} />
      </g>
    );
  };
  const armW: [number, number, number] = [34 * lw, 28 * lw, 23 * lw];
  const arm = (i: 0 | 1) => {
    const sh = i === 0 ? far : (c: string) => c;
    const [a, b, c] = [vadd(F.shoulders[i], vscale(F.ax, 16)), F.elbows[i], F.hands[i]];
    const sleeved = longSleeve || shortSleeve;
    const sleeveEnd = longSleeve ? 0.9 : 0.4;
    return (
      <g key={`arm${i}`}>
        <path d={limbD(a, b, c, armW, sleeved ? "end" : "both")} fill={sh(tone)} />
        {longSleeve || shortSleeve ? (
          <path
            d={limbD(vadd(a, vscale(F.ax, 8)), sleeveEnd > 0.5 ? b : alongLimb(a, b, c, sleeveEnd * 0.6), alongLimb(a, b, c, sleeveEnd), wideSleeve ? [48, 54, 62] : top === "parka" ? [50, 46, 44] : longSleeve ? [46 * lw, 38 * lw, 32 * lw] : [46 * lw, 42 * lw, 42 * lw], "start")}
            fill={sh(shirt)}
          />
        ) : null}
        {top === "parka" || top === "coat" ? <path d={limbD(alongLimb(a, b, c, 0.86), alongLimb(a, b, c, 0.89), alongLimb(a, b, c, 0.93), [36, 35, 34], "none")} fill={sh(trim)} /> : null}
      </g>
    );
  };
  const hand = (i: 0 | 1) => {
    const u = vnorm(vsub(F.hands[i], F.elbows[i]));
    const kind = busy(i) ? "fist" : P.finger === i ? "point" : "open";
    return <path key={`h${i}`} d={handD(F.hands[i], u, kind, 16 * lw)} fill={i === 0 ? far(tone) : tone} />;
  };

  // ---- torso + garments
  const torso = torsoPts(F, P, Bp, top === "parka" ? 30 : 22);
  const torsoD = poly(torso);
  const waistA = 30;
  const below = [F.fr(-300, waistA), F.fr(300, waistA), F.fr(300, -300), F.fr(-300, -300)];
  const tclip = `${id}tc`;
  const skirt = skirtK > 0 ? skirtPts(F, Bp, skirtK, top === "kimono" ? 18 : top === "toga" ? 26 : 30) : null;
  const bottomSkirt = bottom === "kilt" || bottom === "skirt" ? skirtPts(F, B, bottom === "kilt" ? 0.85 : 0.95, 34) : null;
  const shade = <path d={poly([F.fr(-200, -60), F.fr(-B.back * 0.35, -60), F.fr(-B.back * 0.4, 260), F.fr(-200, 260)])} fill="#0b0d18" opacity={0.14} />;
  const plaid =
    top === "flannel" ? (
      <path
        d={[-60, -30, 0, 30, 60].map((o) => poly([F.fr(o - 7, -60), F.fr(o + 7, -60), F.fr(o + 7, 260), F.fr(o - 7, 260)])).join(" ") + " " + [0, 40, 80, 120, 160].map((a) => poly([F.fr(-200, a - 6), F.fr(200, a - 6), F.fr(200, a + 6), F.fr(-200, a + 6)])).join(" ")}
        fill={mix(shirt, "#1a0a08", 0.45)}
        opacity={0.45}
      />
    ) : null;
  const neckTop = vadd(F.chest, vscale(F.neckAx, 70));
  const neck = <path key="nk" d={limbD(vadd(F.chest, vscale(F.neckAx, -10)), vadd(F.chest, vscale(F.neckAx, 30)), neckTop, [56, 52, 50])} fill={mix(tone, "#2a1208", 0.12)} />;
  const torsoNode = (
    <g key="torso">
      <clipPath id={tclip}>
        <path d={torsoD} />
      </clipPath>
      <path d={torsoD} fill={shirt} />
      <g clipPath={`url(#${tclip})`}>
        {top === "tee" || top === "flannel" || top === "bare" || bare ? <path d={poly(below)} fill={pants} /> : null}
        {top === "tee" || top === "flannel" ? <path d={poly([F.fr(-300, waistA + 4), F.fr(300, waistA + 4), F.fr(300, waistA - 6), F.fr(-300, waistA - 6)])} fill={belt} /> : null}
        {plaid}
        {bare ? <path d={`M ${F.fr(10, 150).join(" ")} Q ${F.fr(30, 140).join(" ")} ${F.fr(44, 150).join(" ")} M ${F.fr(20, 80).join(" ")} L ${F.fr(20, 110).join(" ")}`} stroke={mix(tone, "#2a1208", 0.3)} strokeWidth={4} fill="none" /> : null}
        {top === "coat" ? <path d={poly([F.fr(14, 200), F.fr(200, 200), F.fr(200, -40), F.fr(30, -40), F.fr(22, 120)])} fill={trim} /> : null}
        {top === "coat" ? <path d={poly([F.fr(14, 198), F.fr(34, 120), F.fr(-10, 176)])} fill={mix(shirt, "#000000", 0.3)} /> : null}
        {top === "parka" ? <path d={[40, 90, 140].map((a) => poly([F.fr(-200, a - 2), F.fr(200, a - 2), F.fr(200, a + 2), F.fr(-200, a + 2)])).join(" ")} fill="#000000" opacity={0.2} /> : null}
        {top === "parka" ? <path d={poly([F.fr(28, 220), F.fr(34, 220), F.fr(34, -60), F.fr(28, -60)])} fill="#000000" opacity={0.3} /> : null}
        {wideSleeve ? <path d={poly([F.fr(-30, 210), F.fr(-6, 210), F.fr(56, 40), F.fr(36, 40)])} fill={trim} /> : null}
        {top === "toga" ? <path d={poly([F.fr(-70, 200), F.fr(-30, 210), F.fr(80, 20), F.fr(40, 0)])} fill={sash} /> : null}
        {bottom === "bib-overalls" || bottom === "overalls" ? <path d={poly([F.fr(-44, waistA), F.fr(48, waistA), F.fr(42, 130), F.fr(-36, 130)])} fill={denim} /> : null}
        {bottom === "bib-overalls" || bottom === "overalls" ? <path d={poly([F.fr(-40, 126), F.fr(-26, 126), F.fr(-30, 220), F.fr(-44, 220)]) + " " + poly([F.fr(28, 126), F.fr(42, 126), F.fr(46, 220), F.fr(32, 220)])} fill={mix(denim, "#000000", 0.15)} /> : null}
        {shade}
      </g>
    </g>
  );
  const garment = skirt ? (
    <g key="sk">
      <path d={poly(skirt)} fill={shirt} />
      {top === "coat" ? <path d={poly([F.fr(30, 30), F.fr(200, 30), F.fr(200, -400), F.fr(26, -400)])} fill={mix(shirt, "#000000", 0.25)} clipPath={`url(#${id}sc)`} /> : null}
      <clipPath id={`${id}sc`}>
        <path d={poly(skirt)} />
      </clipPath>
      <path d={poly([F.fr(-200, -400), F.fr(-B.back * 0.3, -400), F.fr(-B.back * 0.3, 40), F.fr(-200, 40)])} fill="#0b0d18" opacity={0.14} clipPath={`url(#${id}sc)`} />
      {top === "tunic" || top === "happi" || top === "kimono" ? <path d={poly([F.fr(-300, waistA + 12), F.fr(300, waistA + 12), F.fr(300, waistA - 10), F.fr(-300, waistA - 10)])} fill={top === "tunic" ? belt : sash} clipPath={`url(#${tclip})`} /> : null}
    </g>
  ) : null;
  const lowerSkirt = bottomSkirt ? (
    <g key="bs">
      <path d={poly(bottomSkirt)} fill={pants} />
      {bottom === "kilt" ? <path d={[-30, -8, 14, 36].map((o) => poly([F.fr(o, 30), F.fr(o + 3, 30), F.fr(o * 1.5 + 3, -120), F.fr(o * 1.5, -120)])).join(" ")} fill="#000000" opacity={0.18} /> : null}
      <path d={poly([F.fr(-300, waistA + 10), F.fr(300, waistA + 10), F.fr(300, waistA - 8), F.fr(-300, waistA - 8)])} fill={belt} clipPath={`url(#${tclip})`} />
    </g>
  ) : null;
  const kerchief = outfit.neck === "kerchief" ? <path key="kc" d={poly([F.fr(-30, 196), F.fr(48, 194), F.fr(20, 140)])} fill={col("kerchief", "#b8322a")} /> : null;
  const pack = who.pack ? (
    <g key="pk">
      <path d={poly(spline([F.fr(-B.back - 4, 186), F.fr(-B.back - 66, 176), F.fr(-B.back - 74, 70), F.fr(-B.back - 10, 54)], true, 4, 0.6))} fill="#4c5a3a" />
      <path d={poly([F.fr(-B.back - 70, 120), F.fr(-B.back - 20, 124), F.fr(-B.back - 22, 80), F.fr(-B.back - 66, 76)])} fill="#3c4a2e" />
    </g>
  ) : null;
  const strap = who.pack ? <path key="ps" d={poly([F.fr(-8, 196), F.fr(10, 196), F.fr(-10, 90), F.fr(-26, 92)])} fill="#3c4a2e" /> : null;

  // ---- head
  const hat = who.hat ?? outfit.hat ?? "none";
  const hp = hatParts(hat);
  const style: HairStyle = hp.hair ?? hairStyle;
  const hair = hairParts(style, !!P.front);
  const hatC = col("hat", HAT_DEF[hat] ?? (hat === "hood" ? shirt : "#3a3430"));
  const roleCol = (r: Role): string => {
    switch (r) {
      case "hair": return hairC;
      case "hairDk": return mix(hairC, "#000000", 0.28);
      case "main": return hat === "hood" ? shirt : hatC;
      case "mainDk": return mix(hat === "hood" ? shirt : hatC, "#000000", 0.3);
      case "band": return col("hatBand", hat === "straw" ? "#a8322c" : hat === "headcloth" ? "#2f4f8a" : mix(hatC, "#000000", 0.5));
      case "brim": return mix(hatC, "#000000", hat === "fedora" ? 0.15 : 0.22);
      case "gold": return "#e0b24a";
      case "fur": return col("fur", "#d9cbb0");
      case "straw": return hatC;
      case "wood": return "#8b5e34";
      case "metal": return "#9aa0aa";
      case "metalHi": return "#e6e9ee";
      case "paper": return "#efe6cf";
      case "cloth": return "#c9b28a";
      case "dark": return "#2a2a2e";
      case "glow": return "#ffd98a";
      case "flame": return "#ff9a3a";
      case "core": return "#fff1c2";
    }
  };
  const skull = P.front ? SKULL_FRONT : SKULL;
  const ear = P.front ? (
    <path d={`${E([-104, 6], 14, 24)} ${E([104, 6], 14, 24)}`} fill={tone} />
  ) : (
    <g>
      <path d={E(EAR, 16, 25, -0.15)} fill={tone} />
      <path d={E([EAR[0] + 3, EAR[1] + 2], 8, 15, -0.15)} fill={mix(tone, "#2a1208", 0.28)} />
    </g>
  );
  const tilt = P.tilt ?? 0;
  const look2: Look = { kind: face, look, blink, front: !!P.front, undead, tone, who, id, t, patch: !!outfit.patch, stache: !!outfit.stache, hairC };
  const headNode = (
    <g transform={`translate(${F.head[0].toFixed(1)} ${F.head[1].toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(${K.toFixed(4)})`}>
      {p.headBack}
      {paint(hp.back, roleCol, "hb")}
      {paint(hair.back, roleCol, "rb")}
      <clipPath id={`${id}sk`}>
        <path d={skull} />
      </clipPath>
      <path d={skull} fill={tone} />
      <path d={P.front ? "M -104 -20 C -104 60 -60 110 0 118 L -120 140 Z" : "M -110 -40 C -100 40 -60 100 0 120 L -140 140 L -140 -40 Z"} fill="#2a1208" opacity={0.1} clipPath={`url(#${id}sk)`} />
      {undead ? <path d="M -60 -50 L -10 -60 M -40 30 l 20 6" stroke="#4a2a24" strokeWidth={5} strokeDasharray="8 6" opacity={0.6} /> : null}
      {hair.coversEar ? ear : null}
      <FaceParts L={look2} id={id} />
      {paint(hair.front, roleCol, "rf")}
      {hair.coversEar ? null : ear}
      {hp.topknot ? paint(hp.front, roleCol, "tk") : null}
      {hp.topknot ? null : paint(hp.front, roleCol, "hf")}
      {p.headwear}
    </g>
  );

  // ---- items in hand
  const gear = hold ? gearParts(hold, P.hands, F.elbows, t) : null;
  const emissive = (q: Part) => q.role === "flame" || q.role === "core" || q.role === "glow";
  const gearNode = (parts: Part[], k: string) => paint(parts.filter((q) => !emissive(q)), roleCol, k);
  const gearGlow = gear ? paint([...gear.back, ...gear.front].filter(emissive), roleCol, "gg") : null;

  const held = (node: ReactNode, k: string) => (node == null ? null : p.heldLit ? <Lit key={k} l={localLit(p.heldLit, dir)}>{node}</Lit> : <g key={k}>{node}</g>);
  const figure = (
    <>
      {gear ? lit(<g>{gearNode(gear.back, "gb")}</g>, L, 30, "gearB") : null}
      {lit(
        <g>
          {pack}
          {arm(0)}
          {busy(0) ? null : hand(0)}
          {leg(0)}
          {leg(1)}
          {neck}
          {torsoNode}
          {lowerSkirt}
          {garment}
          {kerchief}
          {strap}
        </g>,
        L,
        46,
        "body",
      )}
      {held(p.held, "held")}
      {lit(headNode, LH, 70 * K, "head")}
      {lit(
        <g>
          {gear ? gearNode(gear.front, "gf") : null}
          {arm(1)}
          {busy(0) ? hand(0) : null}
          {hand(1)}
        </g>,
        // a narrow lit edge only: a wide key band on the arm alone reads as a pale patch on the torso behind it
        L ? { ...L, band: 8, soft: 6 } : undefined,
        46,
        "front",
      )}
      {gearGlow}
      {/* the flame's halo only with a key light: an unlit draw is a shadow / relight pass, where it would read as a blob */}
      {gear?.light && p.lit ? <Glow at={gear.light} r={150} color="#ffb060" op={0.5} /> : null}
      {held(p.heldFront, "heldF")}
    </>
  );
  const clip = p.clipBelow;
  return (
    <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(s * dir * ageK).toFixed(4)} ${(s * ageK).toFixed(4)})`}>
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
