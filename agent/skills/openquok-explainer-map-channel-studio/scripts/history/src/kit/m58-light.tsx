// Copied for m58 from the stickbook kit (src/kit/light.tsx); ours. Imports rewired to m58-* copies.
// Lighting pass: deferred light map (ambient + point-light irradiance on real planes, cast shadows) multiplied over
// the albedo, 2D form/rim light for sprites, emissive glow, haze/dust/smoke, and a global grade.
import { useId, type ReactNode } from "react";
import { cross3, dot3, len3, norm3, rng, scale3, sub3, add3, noise1, f1, poly, type P3, type V } from "./m58-geom";
import { projPoly, type Cam, type PointLight } from "./m58-persp";

// React ids are base-32 counters (":r1:", ":r1b:"): keep a terminator so suffixed ids ("…b", "…c") can never collide.
const sid = (s: string) => `l${s.replace(/[^a-zA-Z0-9]/g, "_")}`;
export type RGB = [number, number, number];
export const rgbHex = (c: RGB) => `#${c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("")}`;
export const hexRgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;

// ---------------------------------------------------------------- light map
export type LightItem =
  /** Planar surface lit by irradiance rings (walls, floor, box faces). */
  | { surf: P3[]; rings?: number; blur?: number; key?: string }
  /** Removes direct light: screen polygon (or path) filled with the ambient value, optionally clipped to a receiver. */
  | { shadow: V[] | string; clip?: V[]; blur?: number; op?: number; key?: string }
  /** Uniform irradiance over a screen polygon/path (small props, sprites' light proxies). */
  | { flat: V[] | string; E: number; blur?: number; key?: string }
  | { node: ReactNode; key?: string };

export type LightRig = { cam: Cam; light: PointLight; amb: RGB };

export const lightColor = (rig: LightRig, E: number): string => rgbHex(rig.amb.map((a, i) => a + E * rig.light.color[i]) as RGB);

/** Irradiance falloff on a plane at in-plane distance ρ from the light's foot point (height h). */
const planeE = (L: PointLight, h: number, rho: number) => {
  const d2 = h * h + rho * rho;
  return (L.I * (h / Math.sqrt(d2))) / (1 + d2 / (L.r * L.r));
};

function Surface({ rig, surf, rings = 16, blur = 10 }: { rig: LightRig; surf: P3[]; rings?: number; blur?: number }) {
  const id = sid(useId());
  const { cam, light: L } = rig;
  const p0 = surf[0];
  let n = norm3(cross3(sub3(surf[1], p0), sub3(surf[2], p0)));
  if (dot3(n, sub3(cam.pos, p0)) < 0) n = scale3(n, -1);
  const scr = projPoly(cam, surf);
  if (scr.length < 3) return null;
  const h = dot3(n, sub3(L.p, p0));
  if (h <= 0.005) return <path d={poly(scr)} fill={lightColor(rig, 0)} />;
  const F = sub3(L.p, scale3(n, h));
  const e1 = norm3(sub3(surf[1], p0)), e2 = cross3(n, e1);
  const rmax = Math.max(...surf.map((q) => len3(sub3(q, F)))) * 1.02;
  const discs: ReactNode[] = [];
  const R = (k: number) => rmax * (k / rings) ** 1.8;
  for (let k = rings; k >= 1; k--) {
    const rho = R(k), mid = (R(k) + R(k - 1)) / 2;
    const ring: P3[] = Array.from({ length: 44 }, (_, i) => {
      const a = (i / 44) * Math.PI * 2;
      return add3(F, add3(scale3(e1, Math.cos(a) * rho), scale3(e2, Math.sin(a) * rho)));
    });
    const pp = projPoly(cam, ring);
    if (pp.length > 2) discs.push(<path key={k} d={poly(pp)} fill={lightColor(rig, planeE(L, h, k === rings ? rho : mid))} />);
  }
  return (
    <g>
      <clipPath id={`${id}c`}>
        <path d={poly(scr)} />
      </clipPath>
      <g clipPath={`url(#${id}c)`}>
        <path d={poly(scr)} fill={lightColor(rig, planeE(L, h, rmax))} />
        <g filter={blur ? `url(#${id}b)` : undefined}>{discs}</g>
        {blur ? (
          <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        ) : null}
      </g>
    </g>
  );
}

function Shadow({ rig, shape, clip, blur = 8, op = 0.88 }: { rig: LightRig; shape: V[] | string; clip?: V[]; blur?: number; op?: number }) {
  const id = sid(useId());
  const d = typeof shape === "string" ? shape : poly(shape);
  const body = (
    <g filter={blur ? `url(#${id}b)` : undefined} opacity={op}>
      <path d={d} fill={lightColor(rig, 0)} />
    </g>
  );
  return (
    <g>
      {blur ? (
        <filter id={`${id}b`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={blur} />
        </filter>
      ) : null}
      {clip ? (
        <>
          <clipPath id={`${id}c`}>
            <path d={poly(clip)} />
          </clipPath>
          <g clipPath={`url(#${id}c)`}>{body}</g>
        </>
      ) : (
        body
      )}
    </g>
  );
}

/** The light map: draw items back-to-front; the result multiplies everything under it in the same isolated group. */
export function LightMap({ rig, items }: { rig: LightRig; items: LightItem[] }) {
  return (
    <g style={{ mixBlendMode: "multiply" }}>
      {items.map((it, i) => {
        const k = it.key ?? i;
        if ("surf" in it) return <Surface key={k} rig={rig} surf={it.surf} rings={it.rings} blur={it.blur} />;
        if ("shadow" in it) return <Shadow key={k} rig={rig} shape={it.shadow} clip={it.clip} blur={it.blur} op={it.op} />;
        if ("flat" in it) {
          const d = typeof it.flat === "string" ? it.flat : poly(it.flat);
          return <path key={k} d={d} fill={lightColor(rig, it.E)} />;
        }
        return <g key={k}>{it.node}</g>;
      })}
    </g>
  );
}

/** Sprite silhouette flooded with a flat colour (for light proxies and cast shadows of 2D characters). */
export function Silhouette({ color, blur = 0, children, transform, op }: { color: string; blur?: number; children: ReactNode; transform?: string; op?: number }) {
  const id = sid(useId());
  return (
    <g transform={transform} opacity={op}>
      <filter id={id} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
        <feFlood floodColor={color} result="f" />
        <feComposite in="f" in2="SourceAlpha" operator="in" result="s" />
        {blur ? <feGaussianBlur in="s" stdDeviation={blur} /> : null}
      </filter>
      <g filter={`url(#${id})`}>{children}</g>
    </g>
  );
}

// ---------------------------------------------------------------- 2D form light + rim (any sprite group)
export type Lit2D = {
  /** Unit screen vector toward the light. */
  dir: V;
  /** Multiplier colour on the side away from the light. */
  amb: string;
  /** Multiplier colour on the lit side. */
  key: string;
  /** Rim colour (screen-blended on the light-facing edge). */
  rim?: string;
  /** Width of the lit band in px (≈ half the object's size for a broad key, small for a back light). */
  band?: number;
  /** Softness of the terminator. */
  soft?: number;
  /** Rim thickness px and strength 0..1. */
  rimW?: number;
  rimK?: number;
  /** Keep the rim this many px inside the silhouette so a dark ink outline stays dark (0 = rim lights the ink itself). */
  rimInset?: number;
};

/** Wrap any group: shades it from `key` (light side) to `amb` (far side) and adds a rim on the light-facing edge. */
export function Lit({ l, children }: { l: Lit2D; children: ReactNode }) {
  const id = sid(useId());
  const band = l.band ?? 40, soft = l.soft ?? band * 0.5, rimW = l.rimW ?? 4, rimK = l.rimK ?? 1, inset = l.rimInset ?? 0;
  const [dx, dy] = l.dir;
  return (
    <g>
      <filter id={id} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
        {/* lit band: pixels whose neighbour `band` px toward the light is outside the shape */}
        <feOffset in="SourceAlpha" dx={-dx * band} dy={-dy * band} result="away" />
        <feComposite in="SourceAlpha" in2="away" operator="out" result="litM" />
        <feGaussianBlur in="litM" stdDeviation={soft} result="litB" />
        <feFlood floodColor={l.key} result="kf" />
        <feComposite in="kf" in2="litB" operator="in" result="kM" />
        <feFlood floodColor={l.amb} result="af" />
        <feComposite in="kM" in2="af" operator="over" result="lightC" />
        <feBlend in="SourceGraphic" in2="lightC" mode="multiply" result="shaded" />
        <feComposite in="shaded" in2="SourceAlpha" operator="in" result="body" />
        {l.rim ? (
          <>
            {inset ? <feMorphology in="SourceAlpha" operator="erode" radius={inset} result="core" /> : null}
            <feOffset in={inset ? "core" : "SourceAlpha"} dx={-dx * rimW} dy={-dy * rimW} result="away2" />
            <feComposite in={inset ? "core" : "SourceAlpha"} in2="away2" operator="out" result="rimM" />
            <feGaussianBlur in="rimM" stdDeviation={rimW * 0.35} result="rimB" />
            <feFlood floodColor={l.rim} floodOpacity={rimK} result="rf" />
            <feComposite in="rf" in2="rimB" operator="in" result="rimC" />
            <feComposite in="rimC" in2="SourceAlpha" operator="in" result="rimIn" />
            <feBlend in="rimIn" in2="body" mode="screen" />
          </>
        ) : null}
      </filter>
      <g filter={`url(#${id})`}>{children}</g>
    </g>
  );
}

// ---------------------------------------------------------------- emissive + atmosphere
export function Glow({ at, r, color, op = 1, core = 0.12, mode = "screen" }: { at: V; r: number; color: string; op?: number; core?: number; mode?: "screen" | "plus-lighter" | "normal" }) {
  const id = sid(useId());
  return (
    <g style={{ mixBlendMode: mode === "normal" ? undefined : mode }} opacity={op}>
      <radialGradient id={id} cx={at[0]} cy={at[1]} r={r} gradientUnits="userSpaceOnUse">
        <stop offset={0} stopColor={color} stopOpacity={1} />
        <stop offset={core} stopColor={color} stopOpacity={0.75} />
        <stop offset={0.35} stopColor={color} stopOpacity={0.28} />
        <stop offset={0.7} stopColor={color} stopOpacity={0.07} />
        <stop offset={1} stopColor={color} stopOpacity={0} />
      </radialGradient>
      <circle cx={at[0]} cy={at[1]} r={r} fill={`url(#${id})`} />
    </g>
  );
}

/** Floating dust motes: bright only near the light (or inside a beam), drifting with time. */
export function Motes({ n = 80, box, t = 0, seed = 3, light, reach = 600, color = "#ffe2a8", size = 2.4 }: { n?: number; box: [number, number, number, number]; t?: number; seed?: number; light: V; reach?: number; color?: string; size?: number }) {
  const r = rng(seed);
  const nz = noise1(seed);
  const dots: ReactNode[] = [];
  const [x0, y0, x1, y1] = box;
  for (let i = 0; i < n; i++) {
    const bx = x0 + r() * (x1 - x0), by = y0 + r() * (y1 - y0), ph = r() * 100, sp = 0.4 + r();
    const x = bx + nz(ph + t * 0.35 * sp) * 40 + t * 6 * sp;
    const y = by + nz(ph + 50 + t * 0.3 * sp) * 30 - t * 9 * sp;
    const d = Math.hypot(x - light[0], y - light[1]);
    const k = Math.max(0, 1 - d / reach) ** 1.4;
    if (k < 0.02) continue;
    const s = size * (0.5 + r() * 1.1);
    const tw = 0.6 + 0.4 * Math.sin(t * 3 * sp + ph);
    dots.push(<circle key={i} cx={f1(x)} cy={f1(y)} r={f1(s)} fill={color} opacity={(k * tw).toFixed(3)} />);
  }
  return <g style={{ mixBlendMode: "screen" }}>{dots}</g>;
}

/** Translucent soft smoke/dust wisps rising from `at` (screen-blended or normal, very low opacity per puff). */
export function Smoke({ at, t = 0, seed = 9, n = 14, rise = 520, spread = 90, color = "#d9dde6", op = 0.16, scale = 1 }: { at: V; t?: number; seed?: number; n?: number; rise?: number; spread?: number; color?: string; op?: number; scale?: number }) {
  const id = sid(useId());
  const r = rng(seed);
  const nz = noise1(seed + 5);
  const puffs: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const life = (i / n + t * 0.12 + r() * 0.05) % 1;
    const y = at[1] - life * rise;
    const x = at[0] + nz(i * 3.1 + life * 2 + t * 0.2) * spread * life + life * 40;
    const rad = (14 + life * 70 * (0.7 + r() * 0.6)) * scale;
    const a = op * Math.sin(Math.PI * Math.min(1, life * 1.4)) * (1 - life * 0.5);
    puffs.push(<ellipse key={i} cx={f1(x)} cy={f1(y)} rx={f1(rad * 1.2)} ry={f1(rad)} fill={color} opacity={a.toFixed(3)} />);
  }
  return (
    <g filter={`url(#${id})`}>
      <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={2} seed={seed} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={60 * scale} xChannelSelector="R" yChannelSelector="G" result="d" />
        <feGaussianBlur in="d" stdDeviation={10 * scale} />
      </filter>
      {puffs}
    </g>
  );
}

/** Light beam (moonlight through a window / gap): soft translucent quad from source polygon to floor polygon. */
export function Beam({ quad, color = "#a9c4ff", op = 0.22, blur = 16 }: { quad: V[]; color?: string; op?: number; blur?: number }) {
  const id = sid(useId());
  const [a, b, c, d] = quad;
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={op}>
      <linearGradient id={`${id}g`} x1={(a[0] + b[0]) / 2} y1={(a[1] + b[1]) / 2} x2={(c[0] + d[0]) / 2} y2={(c[1] + d[1]) / 2} gradientUnits="userSpaceOnUse">
        <stop offset={0} stopColor={color} stopOpacity={1} />
        <stop offset={0.6} stopColor={color} stopOpacity={0.5} />
        <stop offset={1} stopColor={color} stopOpacity={0.15} />
      </linearGradient>
      <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation={blur} />
      </filter>
      <path d={poly(quad)} fill={`url(#${id}g)`} filter={`url(#${id}b)`} />
    </g>
  );
}

// ---------------------------------------------------------------- global grade
/** Vignette, film grain, paper mottling and an optional colour wash that ties code-drawn layers together. */
export function Grade({ w, h, vignette = 0.55, vigColor = "#0b0d16", grain = 0.07, mottle = 0.1, tint, tintOp = 0.12, center = [0.5, 0.45] }: { w: number; h: number; vignette?: number; vigColor?: string; grain?: number; mottle?: number; tint?: string; tintOp?: number; center?: [number, number] }) {
  const id = sid(useId());
  return (
    <g pointerEvents="none">
      <radialGradient id={`${id}v`} cx={center[0]} cy={center[1]} r="0.78">
        <stop offset="0.42" stopColor={vigColor} stopOpacity={0} />
        <stop offset="0.8" stopColor={vigColor} stopOpacity={vignette * 0.6} />
        <stop offset="1" stopColor={vigColor} stopOpacity={vignette} />
      </radialGradient>
      <filter id={`${id}g`} filterUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={4} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 2.4 -0.7" />
      </filter>
      <filter id={`${id}m`} filterUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.006" numOctaves={4} seed={21} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.25  -2.4 0 0 0 1.4" />
      </filter>
      {tint ? <rect width={w} height={h} fill={tint} opacity={tintOp} style={{ mixBlendMode: "soft-light" }} /> : null}
      {mottle ? <rect width={w} height={h} filter={`url(#${id}m)`} opacity={mottle} style={{ mixBlendMode: "multiply" }} /> : null}
      <rect width={w} height={h} fill={`url(#${id}v)`} />
      {grain ? <rect width={w} height={h} filter={`url(#${id}g)`} opacity={grain} style={{ mixBlendMode: "overlay" }} /> : null}
    </g>
  );
}

/** Affine matrix that lays a sprite flat on the ground under a directional (sun) light:
 *  a point h px above `groundY` lands at (x + sx·h, groundY + sy·h). Use inside <Silhouette transform>. */
export const groundShadowMatrix = (groundY: number, sx: number, sy: number) => `matrix(1 0 ${-sx} ${-sy} ${sx * groundY} ${(1 + sy) * groundY})`;

/** Slow lantern "breathing": three detuned sines, 1 ± ~9 %, never strobes. Use it to drive a mode B plate's glow,
 *  the cast's key gain and shadow strength together (flicker() is the jumpier choice for mode C open flames). */
export const flickerSlow = (t: number) =>
  1 + 0.045 * Math.sin(t * 2 * Math.PI * 2.1) + 0.03 * Math.sin(t * 2 * Math.PI * 3.7 + 1.3) + 0.02 * Math.sin(t * 2 * Math.PI * 6.3 + 0.4);

/** Flicker multiplier for flames: 1 ± a few % with occasional dips. */
export function flicker(t: number, seed = 1) {
  const n = noise1(seed);
  return 1 + 0.06 * n(t * 7) + 0.04 * n(t * 17 + 40) - 0.08 * Math.max(0, n(t * 2.3 + 90)) ** 3;
}
