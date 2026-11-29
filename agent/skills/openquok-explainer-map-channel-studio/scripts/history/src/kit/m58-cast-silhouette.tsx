// Copied for m58 from the stickbook kit (src/kit/cast/silhouette.tsx); ours. Imports rewired to m58-* copies.
// Cast "silhouette": noir figures. Near-black bodies with real proportions, readable profiles (nose, chin, hat brims,
// coat flare), no faces; the scene's key light draws a hot rim on the edges that face it. Expressions become head
// posture (EXPR_HEAD). Flames and lantern glass in hand stay emissive, so a torch-lit silhouette carries its own light.
// For true crime, survival, war, horror and any story told in shadows.
import type { ReactNode } from "react";
import { ellipsePts, mix, poly, vadd, vnorm, vscale, vsub, type V } from "./m58-geom";
import { Glow, Lit, Silhouette, type Lit2D } from "./m58-light";
import { useSid } from "./m58-paint";
import { bodyFrame, localLit } from "./m58-stick";
import { alongLimb, buildOf, handD, limbD, poseWithExpr, shoePts, skirtPts, torsoPts } from "./m58-cast-body";
import { gearParts, hairParts, hatParts, type Part } from "./m58-cast-shapes";
import type { CastMember, HairStyle, Who } from "./m58-cast-types";

/** Head-local scale of the silhouette cast. */
export const SIL_HEAD_K = 0.46;
/** Default figure colour: a blue-black, never pure black (the kit's rule). */
export const SIL_INK = "#0e1017";

/** Profile skull with a nose and chin so the facing direction reads in pure silhouette (stick head frame). */
const SKULL_PROFILE = "M 0 -118 C 62 -118 104 -80 106 -26 C 108 -10 114 4 124 20 C 128 28 118 32 110 34 C 112 44 108 52 102 58 C 104 72 96 92 80 104 C 56 120 20 124 -6 118 C -54 112 -98 72 -104 8 C -110 -62 -64 -118 0 -118 Z";
const SKULL_ROUND = "M 0 -118 C 66 -118 104 -76 104 -16 C 104 42 74 104 0 118 C -74 104 -104 42 -104 -16 C -104 -76 -66 -118 0 -118 Z";

/** A silhouette figure. Same props as <Stick> plus `who` (hair, hat, build, gender, skirt, pack shape the outline). */
export function SilhouetteFigure(p: CastMember) {
  const id = useSid();
  const { s = 1, dir = 1, outfit = {}, hold, t = 0 } = p;
  const who: Who = p.who ?? {};
  const P = poseWithExpr(p.pose, p.face);
  const F = bodyFrame(P);
  const B0 = buildOf(who);
  const B = { ...B0, back: B0.back * 0.92, front: B0.front * 0.92, hips: B0.hips * 0.94 };
  const ink = p.skin ? mix(SIL_INK, p.skin, 0.12) : SIL_INK;
  const age = who.age ?? "adult";
  const ageK = age === "child" ? 0.68 : age === "teen" ? 0.9 : 1;
  const K = SIL_HEAD_K * (age === "child" ? 1.3 : 1);
  const top = outfit.top;
  const bottom = outfit.bottom && outfit.bottom !== "none" ? outfit.bottom : who.skirt ? "skirt" : "trousers";
  const skirtK = top === "coat" ? 1.12 : top === "kimono" ? 2.0 : top === "tunic" ? 0.5 : top === "toga" ? 1.7 : top === "happi" ? 0.32 : top === "parka" ? 0.22 : 0;
  const bulk = top === "parka" ? 1.14 : top === "coat" ? 1.06 : 1;
  const Bt = { ...B, back: B.back * bulk, front: B.front * bulk };
  const lw = B.limb * 0.92;
  const armW: [number, number, number] = top === "parka" || top === "coat" ? [36, 30, 26] : [30 * lw, 25 * lw, 20 * lw];
  const legW: [number, number, number] = bottom === "kilt" || bottom === "skirt" || bottom === "overalls" ? [44 * lw, 32 * lw, 24 * lw] : [52 * lw, 42 * lw, 34 * lw];
  const busy = (i: 0 | 1) => !!hold && (hold.kind === "pitchfork" || hold.kind === "shovel" || (hold.hand ?? 1) === i);

  const L = p.lit ? localLit(p.lit, dir) : undefined;
  /** The noir rim: a hot edge at least 9 units wide (the scene's rim colour pushed toward white) whatever the scene's
   *  rimW; the body itself stays near black. */
  const rimOf = (l: Lit2D, band: number): Lit2D => ({ ...l, band: (l.band ?? band) * 0.35, soft: (l.soft ?? band * 0.5) * 0.4, rim: mix(l.rim ?? l.key, "#ffffff", 0.3), rimW: Math.max(9, (l.rimW ?? 4) * 1.6), rimK: 1, rimInset: 0 });
  const lit = (node: ReactNode, l: Lit2D | undefined, band: number, k: string) => (l ? <Lit key={k} l={rimOf(l, band)}>{node}</Lit> : <g key={k}>{node}</g>);

  const torso = torsoPts(F, P, Bt, top === "coat" || top === "parka" ? 26 : 16);
  const skirt = skirtK > 0 ? skirtPts(F, Bt, skirtK, top === "coat" ? 40 : top === "kimono" ? 18 : 30) : null;
  const lowerSkirt = bottom === "kilt" || bottom === "skirt" ? skirtPts(F, B, 0.95, 36) : null;
  const collar = top === "coat" || top === "parka" ? poly([F.fr(-B.back * 0.9, 182), vadd(F.chest, vadd(vscale(F.neckAx, 46), vscale(F.nx, -30))), vadd(F.chest, vadd(vscale(F.neckAx, 40), vscale(F.nx, 6))), F.fr(B.front * 0.4, 194)]) : null;
  const neckTop = vadd(F.chest, vscale(F.neckAx, 76));
  const legs = [0, 1].map((i) => (
    <g key={`l${i}`}>
      <path d={limbD(vadd(F.hip, [i ? 8 : -8, -6]), F.knees[i as 0 | 1], F.ankles[i as 0 | 1], legW, "none")} />
      <path d={poly(shoePts(P.feet[i as 0 | 1], !!P.front && i === 0, 0.95))} />
    </g>
  ));
  const arm = (i: 0 | 1) => (
    <g key={`a${i}`}>
      <path d={limbD(vadd(F.shoulders[i], vscale(F.ax, 22)), F.elbows[i], F.hands[i], [armW[0] * 1.3, armW[1], armW[2]], "both")} />
      {top === "happi" || top === "kimono" ? <path d={limbD(F.shoulders[i], F.elbows[i], alongLimb(F.shoulders[i], F.elbows[i], F.hands[i], 0.78), [44, 56, 60])} /> : null}
    </g>
  );
  const hand = (i: 0 | 1) => <path key={`h${i}`} d={handD(F.hands[i], vnorm(vsub(F.hands[i], F.elbows[i])), busy(i) ? "fist" : P.finger === i ? "point" : "open", 15 * lw)} />;
  const pack = who.pack ? <path d={poly([F.fr(-B.back + 4, 190), F.fr(-B.back - 64, 180), F.fr(-B.back - 76, 70), F.fr(-B.back - 8, 50)])} /> : null;

  /** Costume slots join the outline: flooded to the figure's ink, lit (rimmed) with the body. */
  const worn = (node: ReactNode, k: string) => (node == null ? null : <Silhouette key={k} color={ink}>{node}</Silhouette>);
  // head: profile skull + hair + hat, all one colour
  const hat = who.hat ?? outfit.hat ?? "none";
  const hp = hatParts(hat);
  const style: HairStyle = hp.hair ?? who.hair ?? (who.gender === "f" ? "long" : "short");
  const hair = hairParts(style, !!P.front);
  const parts = (q: Part[], k: string) => q.map((x, i) => (x.role === "dark" && !x.d.includes("Z") ? <path key={`${k}${i}`} d={x.d} fill="none" stroke={ink} strokeWidth={5} /> : <path key={`${k}${i}`} d={x.d} />));
  const head = (
    <g transform={`translate(${F.head[0].toFixed(1)} ${F.head[1].toFixed(1)}) rotate(${(P.tilt ?? 0).toFixed(1)}) scale(${K.toFixed(4)})`}>
      {worn(p.headBack, "hb0")}
      {parts(hp.back, "hb")}
      {parts(hair.back, "rb")}
      <path d={P.front ? SKULL_ROUND : SKULL_PROFILE} />
      {P.front ? <path d={`${poly(ellipsePts(-104, 6, 14, 24, 16))} ${poly(ellipsePts(104, 6, 14, 24, 16))}`} /> : null}
      {parts(hair.front, "rf")}
      {parts(hp.front, "hf")}
      {outfit.stache ? <path d="M 96 40 Q 112 36 118 48 Q 104 52 96 48 Z" /> : null}
      {worn(p.headwear, "hw")}
    </g>
  );

  const gear = hold ? gearParts(hold, P.hands, F.elbows, t) : null;
  const glowing = (q: Part) => q.role === "flame" || q.role === "core" || q.role === "glow";
  const glowCol: Record<string, string> = { flame: "#ff8a2a", core: "#fff0c0", glow: "#ffcf7a" };
  // One lit group = one outline and one rim: a silhouette has no inner edges. The front arm keeps a faint edge line
  // (a hair lighter than the ink) so an arm across the body still reads.
  const edge = mix(ink, "#5a6078", 0.35);
  const frontArm = (
    <g key="fa">
      {gear ? parts(gear.front.filter((q) => !glowing(q)), "gf") : null}
      <g stroke={edge} strokeWidth={3} strokeLinejoin="round">
        <path d={limbD(alongLimb(F.shoulders[1], F.elbows[1], F.hands[1], 0.3), F.elbows[1], F.hands[1], [armW[0] * 0.9, armW[1], armW[2]], "end")} />
        {busy(0) ? hand(0) : null}
        {hand(1)}
      </g>
      {arm(1)}
      {busy(0) ? hand(0) : null}
      {hand(1)}
    </g>
  );
  const figure = (
    <>
      {lit(
        <g fill={ink}>
          {gear ? parts(gear.back.filter((q) => !glowing(q)), "gb") : null}
          {pack}
          {arm(0)}
          {busy(0) ? null : hand(0)}
          {legs}
          <path d={limbD(vadd(F.chest, vscale(F.neckAx, -10)), vadd(F.chest, vscale(F.neckAx, 34)), neckTop, [44, 38, 34])} />
          <path d={poly(torso)} />
          {skirt ? <path d={poly(skirt)} /> : null}
          {lowerSkirt ? <path d={poly(lowerSkirt)} /> : null}
          {collar ? <path d={collar} /> : null}
          {worn(p.held, "held")}
          {head}
          {frontArm}
          {worn(p.heldFront, "heldF")}
        </g>,
        L,
        46,
        "body",
      )}
      {gear
        ? [...gear.back, ...gear.front].filter(glowing).map((q, i) => <path key={`g${i}`} d={q.d} fill={glowCol[q.role]} opacity={q.op} />)
        : null}
      {/* the flame's halo only with a key light: an unlit draw is a shadow / relight pass, where it would read as a blob */}
      {gear?.light && p.lit ? <Glow at={gear.light} r={140} color="#ffb060" op={0.55} /> : null}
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
