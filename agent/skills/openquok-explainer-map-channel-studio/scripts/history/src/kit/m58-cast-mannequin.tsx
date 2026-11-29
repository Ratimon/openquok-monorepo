// Copied for m58 from the stickbook kit (src/kit/cast/mannequin.tsx); ours. Imports rewired to m58-* copies.
// Cast "mannequin": the artist's wooden lay figure. Faceless egg head, carved spindle limbs on ball joints,
// wood grain and a varnish highlight. Why this one: it is nothing like a round white head, it needs no face (so the
// expression lives in the pose and the head, which trains good body acting), every student can vary it by finish,
// hat, scarf and props, and it suits explainers (history, psychology, money, "how it works") where an everyman fits
// better than a cartoon. Same Stick props; the scene's outfit becomes a hat + a scarf in the shirt colour.
import type { ReactNode } from "react";
import { ellipsePts, mix, poly, rng, spline, vadd, vnorm, vscale, vsub, type V } from "./m58-geom";
import { Lit, type Lit2D } from "./m58-light";
import { useSid } from "./m58-paint";
import { bodyFrame, localLit, type OutfitColor } from "./m58-stick";
import { handD, poseWithExpr, spindle } from "./m58-cast-body";
import { gearParts, hatParts, type Part, type Role } from "./m58-cast-shapes";
import type { CastMember, Who } from "./m58-cast-types";

/** Head-local scale of the mannequin cast. */
export const MANNEQUIN_HEAD_K = 0.5;
/** Wood finishes (Who.finish). */
export const MANNEQUIN_FINISH = { beech: "#d9b388", walnut: "#8f5d3b", ebony: "#3b302c", gesso: "#ebe5d8", lacquer: "#b33a30", sage: "#9db398" } as const;

const EGG = "M 0 -118 C 62 -118 98 -64 98 -6 C 98 50 82 92 52 112 C 30 124 -6 124 -30 116 C -70 104 -96 60 -96 -2 C -96 -66 -60 -118 0 -118 Z";
const HAT_DEF: Record<string, string> = { cap: "#2f4a6e", flatcap: "#6b5a48", straw: "#e2c27a", tricorn: "#211b1d", sunhelmet: "#cdb88a", bandana: "#b8322a", hachimaki: "#f2efe6", headcloth: "#e8d9a8", beanie: "#8a2f2f", fedora: "#3a3430" };

/** A wooden mannequin. Same props as <Stick> plus `who` (finish, hat, build, age). */
export function Mannequin(p: CastMember) {
  const id = useSid();
  const { s = 1, dir = 1, outfit = {}, hold, t = 0, seed = 3 } = p;
  const who: Who = p.who ?? {};
  const P = poseWithExpr(p.pose, p.face);
  const F = bodyFrame(P);
  const wood = p.skin ? mix(who.finish ?? MANNEQUIN_FINISH.beech, p.skin, 0.65) : (who.finish ?? MANNEQUIN_FINISH.beech);
  const dk = mix(wood, "#2a1606", 0.3), joint = mix(wood, "#2a1606", 0.14), hi = mix(wood, "#ffffff", 0.5), grain = mix(wood, "#3a1e08", 0.45);
  const farW = (c: string) => mix(c, "#141826", 0.3);
  const age = who.age ?? "adult";
  const ageK = age === "child" ? 0.68 : age === "teen" ? 0.9 : 1;
  const K = MANNEQUIN_HEAD_K * (age === "child" ? 1.25 : 1);
  const bw = who.build === "heavy" ? 1.18 : who.build === "broad" ? 1.1 : who.build === "slim" ? 0.9 : who.gender === "f" ? 0.92 : 1;
  const col = (ch: OutfitColor, def: string) => outfit.colors?.[ch] ?? def;
  const r = rng(seed * 31 + 7);
  const busy = (i: 0 | 1) => !!hold && (hold.kind === "pitchfork" || hold.kind === "shovel" || (hold.hand ?? 1) === i);

  const L = p.lit ? localLit(p.lit, dir) : undefined;
  const LH = p.litHead ? localLit(p.litHead, dir) : L;
  const lit = (node: ReactNode, l: Lit2D | undefined, band: number, k: string) => (l ? <Lit key={k} l={{ ...l, band: (l.band ?? band) * (band / 46) }}>{node}</Lit> : <g key={k}>{node}</g>);

  /** One carved segment: spindle + grain + varnish highlight along its upper edge. */
  const seg = (a: V, b: V, w: [number, number, number], far: boolean, k: string) => {
    const pts = spindle(a, b, w[0], w[1], w[2]);
    const u = vnorm(vsub(b, a)), n: V = [-u[1], u[0]];
    const side = n[1] < 0 ? 1 : -1;
    const g1 = [0.25, 0.75].map((q) => vadd(vadd(a, vscale(vsub(b, a), q)), vscale(n, side * w[1] * 0.22 * (r() - 0.3))));
    const shine = [vadd(vadd(a, vscale(vsub(b, a), 0.22)), vscale(n, side * w[1] * 0.28)), vadd(vadd(a, vscale(vsub(b, a), 0.78)), vscale(n, side * w[1] * 0.24))];
    return (
      <g key={k}>
        <path d={poly(pts)} fill={far ? farW(wood) : wood} />
        <path d={`M ${g1[0][0].toFixed(1)} ${g1[0][1].toFixed(1)} L ${g1[1][0].toFixed(1)} ${g1[1][1].toFixed(1)}`} stroke={grain} strokeWidth={2.5} opacity={0.35} strokeLinecap="round" />
        <path d={`M ${shine[0][0].toFixed(1)} ${shine[0][1].toFixed(1)} L ${shine[1][0].toFixed(1)} ${shine[1][1].toFixed(1)}`} stroke={hi} strokeWidth={Math.max(3, w[1] * 0.14)} opacity={far ? 0.2 : 0.45} strokeLinecap="round" />
        <path d={poly(pts.slice(Math.floor(pts.length / 2)))} fill={dk} opacity={0.18} />
      </g>
    );
  };
  const ball = (c: V, rr: number, far: boolean, k: string) => (
    <g key={k}>
      <circle cx={c[0]} cy={c[1]} r={rr} fill={far ? farW(joint) : joint} />
      <circle cx={c[0] - rr * 0.3} cy={c[1] - rr * 0.35} r={rr * 0.32} fill={hi} opacity={far ? 0.15 : 0.45} />
    </g>
  );
  const wrist = (i: 0 | 1): V => vsub(F.hands[i], vscale(vnorm(vsub(F.hands[i], F.elbows[i])), 14));
  const arm = (i: 0 | 1) => {
    const far = i === 0;
    return (
      <g key={`a${i}`}>
        {seg(F.shoulders[i], F.elbows[i], [20 * bw, 28 * bw, 16 * bw], far, "u")}
        {seg(F.elbows[i], wrist(i), [16 * bw, 22 * bw, 12 * bw], far, "f")}
        {ball(F.shoulders[i], 21 * bw, far, "sb")}
        {ball(F.elbows[i], 14 * bw, far, "eb")}
      </g>
    );
  };
  const hand = (i: 0 | 1) => {
    const u = vnorm(vsub(F.hands[i], F.elbows[i]));
    return (
      <g key={`h${i}`}>
        {ball(wrist(i), 9 * bw, i === 0, "wb")}
        <path d={handD(vadd(F.hands[i], vscale(u, 4)), u, busy(i) ? "fist" : P.finger === i ? "point" : "open", 15 * bw)} fill={i === 0 ? farW(wood) : wood} />
      </g>
    );
  };
  const foot = (i: 0 | 1, far: boolean) => {
    const f = P.feet[i], a = F.ankles[i];
    const sx = P.front && i === 0 ? -1 : 1;
    const pts: V[] = [vadd(a, [-20 * sx, -2]), vadd(a, [18 * sx, -6]), [f[0] + 56 * sx, f[1] - 8], [f[0] + 60 * sx, f[1]], [f[0] - 24 * sx, f[1]], [f[0] - 26 * sx, f[1] - 14]];
    return <path key={`ft${i}`} d={poly(pts)} fill={far ? farW(wood) : wood} />;
  };
  const leg = (i: 0 | 1) => {
    const far = i === 0;
    return (
      <g key={`l${i}`}>
        {seg(F.hips[i], F.knees[i], [28 * bw, 40 * bw, 22 * bw], far, "t")}
        {seg(F.knees[i], F.ankles[i], [20 * bw, 30 * bw, 14 * bw], far, "s")}
        {foot(i, far)}
        {ball(F.hips[i], 22 * bw, far, "hb")}
        {ball(F.knees[i], 18 * bw, far, "kb")}
        {ball(F.ankles[i], 11 * bw, far, "ab")}
      </g>
    );
  };
  // trunk: pelvis block, waist ball, ribcage egg, neck peg
  const pelvis = poly(spline([F.fr(-34 * bw, 44), F.fr(34 * bw, 44), F.fr(48 * bw, 8), F.fr(36 * bw, -30), F.fr(-36 * bw, -30), F.fr(-48 * bw, 8)], true, 4, 0.8));
  const chestC = F.fr(2, 136);
  const chest = poly(ellipsePts(chestC[0], chestC[1], 54 * bw, 70, 40, Math.atan2(F.nx[1], F.nx[0])));
  const neckTop = vadd(F.chest, vscale(F.neckAx, 62));
  const neckSeg = seg(vadd(F.chest, vscale(F.neckAx, -8)), neckTop, [20, 22, 18], false, "nk");
  const trunk = (
    <g key="trunk">
      {neckSeg}
      {ball(F.fr(0, 66), 26 * bw, false, "wst")}
      <path d={pelvis} fill={wood} />
      <path d={chest} fill={wood} />
      <path d={poly(ellipsePts(chestC[0] - F.nx[0] * 26, chestC[1] - F.nx[1] * 26, 30 * bw, 62, 24, Math.atan2(F.nx[1], F.nx[0])))} fill={dk} opacity={0.2} />
      <path d={`M ${F.fr(30, 110).join(" ")} Q ${F.fr(40, 140).join(" ")} ${F.fr(26, 176).join(" ")}`} stroke={hi} strokeWidth={6} fill="none" opacity={0.45} strokeLinecap="round" />
      <path d={`M ${F.fr(-20, 96).join(" ")} Q ${F.fr(-6, 140).join(" ")} ${F.fr(-24, 180).join(" ")} M ${F.fr(-10, -10).join(" ")} Q ${F.fr(10, 10).join(" ")} ${F.fr(0, 30).join(" ")}`} stroke={grain} strokeWidth={2.5} fill="none" opacity={0.3} />
      {ball(F.fr(0, 196), 15, false, "nb")}
    </g>
  );
  // dress-up: the outfit's hat, a scarf in the shirt colour (any top) or the kerchief
  const hat = who.hat ?? outfit.hat ?? "none";
  const hp = hatParts(hat);
  const hatC = col("hat", HAT_DEF[hat] ?? "#3a3430");
  const roleCol = (q: Role): string =>
    ({ hair: "#2a2220", hairDk: "#1a1414", main: hatC, mainDk: mix(hatC, "#000000", 0.3), band: col("hatBand", mix(hatC, "#000000", 0.5)), brim: mix(hatC, "#000000", 0.2), gold: "#e0b24a", fur: "#d9cbb0", straw: hatC, wood: "#7a4e2a", metal: "#9aa0aa", metalHi: "#e6e9ee", paper: "#efe6cf", cloth: "#c9b28a", dark: "#2a2a2e", glow: "#ffd98a", flame: "#ff9a3a", core: "#fff1c2" })[q];
  const paint = (q: Part[], k: string) => q.map((x, i) => (x.role === "dark" && !x.d.includes("Z") ? <path key={`${k}${i}`} d={x.d} fill="none" stroke={roleCol("dark")} strokeWidth={5} /> : <path key={`${k}${i}`} d={x.d} fill={roleCol(x.role)} opacity={x.op} />));
  const scarfC = outfit.neck === "kerchief" ? col("kerchief", "#b8322a") : outfit.top && outfit.top !== "bare" ? col("shirt", "#b8442c") : null;
  const sway = Math.sin(t * 3) * 3;
  const scarf = scarfC ? (
    <g key="scarf">
      <path d={poly([F.fr(16, 200), F.fr(34, 196), F.fr(44 + sway, 104), F.fr(26 + sway, 100)])} fill={mix(scarfC, "#000000", 0.25)} />
      <path d={poly(spline([F.fr(-36, 214), F.fr(0, 224), F.fr(38, 212), F.fr(40, 190), F.fr(0, 184), F.fr(-36, 192)], true, 4, 0.7))} fill={scarfC} />
      <path d={poly([F.fr(4, 196), F.fr(22, 192), F.fr(30 + sway, 126), F.fr(10 + sway, 124)])} fill={scarfC} />
    </g>
  ) : null;
  const head = (
    <g transform={`translate(${F.head[0].toFixed(1)} ${F.head[1].toFixed(1)}) rotate(${(P.tilt ?? 0).toFixed(1)}) scale(${K.toFixed(4)})`}>
      {p.headBack}
      {paint(hp.back, "hb")}
      <clipPath id={`${id}egg`}>
        <path d={EGG} />
      </clipPath>
      <path d={EGG} fill={wood} />
      <g clipPath={`url(#${id}egg)`}>
        <path d="M -120 -20 C -100 70 -40 120 40 130 L -140 140 Z" fill={dk} opacity={0.3} />
        <path d="M -40 -96 C 0 -112 50 -100 70 -70" stroke={hi} strokeWidth={14} fill="none" opacity={0.5} strokeLinecap="round" />
        <path d="M -70 -40 C -60 20 -64 60 -40 96" stroke={grain} strokeWidth={4} fill="none" opacity={0.25} />
      </g>
      {hp.hair ? null : paint(hp.front, "hf")}
      {p.headwear}
    </g>
  );
  const gear = hold ? gearParts(hold, P.hands, F.elbows, t) : null;
  const glowing = (q: Part) => q.role === "flame" || q.role === "core" || q.role === "glow";
  const held = (node: ReactNode, k: string) => (node == null ? null : p.heldLit ? <Lit key={k} l={localLit(p.heldLit, dir)}>{node}</Lit> : <g key={k}>{node}</g>);
  const figure = (
    <>
      {gear ? lit(<g>{paint(gear.back.filter((q) => !glowing(q)), "gb")}</g>, L, 30, "gearB") : null}
      {lit(
        <g>
          {arm(0)}
          {busy(0) ? null : hand(0)}
          {leg(0)}
          {leg(1)}
          {trunk}
          {scarf}
        </g>,
        L,
        46,
        "body",
      )}
      {held(p.held, "held")}
      {lit(head, LH, 70 * K, "head")}
      {lit(
        <g>
          {gear ? paint(gear.front.filter((q) => !glowing(q)), "gf") : null}
          {arm(1)}
          {busy(0) ? hand(0) : null}
          {hand(1)}
        </g>,
        L,
        30,
        "front",
      )}
      {gear ? paint([...gear.back, ...gear.front].filter(glowing), "gg") : null}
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
