// m58 map devices (chibi map), drawn over the kit's satellite globe (src/kit/satellite.tsx SatGlobe + satProj):
// country fills (flag cloth or side colour) whose white edge draws in, shipping routes that draw with a steamship at
// the head, a red front line with ticks, campaign arrows, pins with a pulse ring, and tiny cast/props standing ON the
// map. Screen px in, screen px out: the scene projects lon/lat with satProj(view) and passes points/paths here.
import { useId } from "react";
import { staticFile } from "remotion";
import { arrowGeom, cumLen, ease, easeOut, lineD, partial, along, type P2 } from "./core";
import { P, FONT } from "./m58-chrome";
import { SvgImage } from "./ui";

/** Screen bbox of absolute-coordinate path data. */
function pathBox(d: string): [number, number, number, number] {
  const n = d.match(/-?\d+(\.\d+)?/g) ?? [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, +n[i]); y0 = Math.min(y0, +n[i + 1]); x1 = Math.max(x1, +n[i]); y1 = Math.max(y1, +n[i + 1]);
  }
  return [x0, y0, x1, y1];
}

/**
 * Country fill: `flag` "fr" (tricolour drawn in code) or "gb" (public/flags/gb.svg) clipped to the shape, else the side
 * colour. k 0..1: the white edge draws over the first 60 %, the cloth fades in after; `op` scales the cloth.
 */
export function CountryFill({ d, color, k, flag, op = 0.72 }: { d: string; color: string; k: number; flag?: "fr" | "gb"; op?: number }) {
  const id = useId().replace(/:/g, "");
  if (k <= 0 || !d) return null;
  const draw = Math.min(1, k / 0.6), fk = Math.max(0, (k - 0.35) / 0.65);
  const [x0, y0, x1, y1] = pathBox(d);
  const w = x1 - x0, h = y1 - y0;
  return (
    <g>
      <clipPath id={`cf${id}`}>
        <path d={d} />
      </clipPath>
      <g clipPath={`url(#cf${id})`} opacity={op * fk}>
        {flag === "fr" ? (
          <>
            <rect x={x0} y={y0} width={w / 3 + 1} height={h} fill="#1F4FB4" />
            <rect x={x0 + w / 3} y={y0} width={w / 3 + 1} height={h} fill="#F6F3EA" />
            <rect x={x0 + (2 * w) / 3} y={y0} width={w / 3} height={h} fill="#D8323A" />
          </>
        ) : flag === "gb" ? (
          <SvgImage href={staticFile("flags/gb.svg")} x={x0} y={y0} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
        ) : (
          <rect x={x0} y={y0} width={w} height={h} fill={color} />
        )}
        {/* soft inner shade so the cloth reads as laid on the land */}
        <path d={d} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={14} filter="url(#m58-blur)" />
      </g>
      <path d={d} fill="none" stroke={P.white} strokeWidth={3.2} strokeLinejoin="round" pathLength={1} strokeDasharray={`${draw} 1`} />
    </g>
  );
}

/** SVG defs used by the map devices (put once inside the overlay <svg>). */
export function MapDefs() {
  return (
    <defs>
      <filter id="m58-blur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <filter id="m58-glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
      <filter id="m58-shadow" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#000" floodOpacity="0.5" />
      </filter>
    </defs>
  );
}

/** Shipping route that draws to p (0..1): dark under-stroke, colour line (dashed when `dashed`), glowing head. */
export function RouteLine({ pts, p, color, w = 5, dashed = false, op = 1, ship = 0, t = 0, shipColor = P.paper }: { pts: P2[]; p: number; color: string; w?: number; dashed?: boolean; op?: number; ship?: number; t?: number; shipColor?: string }) {
  if (p <= 0 || pts.length < 2) return null;
  const cum = cumLen(pts);
  const part = partial(pts, p, cum);
  const head = along(pts, p, cum);
  const d = lineD(part);
  return (
    <g opacity={op}>
      <path d={d} fill="none" stroke="#071418" strokeOpacity={0.55} strokeWidth={w + 5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? `${w * 2.4} ${w * 2}` : undefined} />
      {p < 1 && <circle cx={head.p[0]} cy={head.p[1]} r={w * 2.4} fill={color} opacity={0.5} filter="url(#m58-glow)" />}
      {ship > 0 && <Steamer x={head.p[0]} y={head.p[1]} angle={(head.a * 180) / Math.PI} s={ship} t={t} band={shipColor} />}
    </g>
  );
}

/** Little steamship prop seen from above-front: hull, deck, funnel with a side-colour band, smoke puffs, wake. */
export function Steamer({ x, y, angle, s, t, band = P.paper, lights = false }: { x: number; y: number; angle: number; s: number; t: number; band?: string; lights?: boolean }) {
  const flip = Math.cos((angle * Math.PI) / 180) < 0 ? -1 : 1;
  const bob = Math.sin(t * 3.1 + x * 0.01) * 1.5;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s * flip} ${s})`} filter="url(#m58-shadow)">
      <path d="M-70 6 Q-90 10 -110 8" stroke="#E8F4F6" strokeOpacity={0.6} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M-46 -6 L52 -6 Q62 -6 58 4 L48 16 L-40 16 Q-50 10 -46 -6Z" fill="#2B2E35" stroke={P.ink} strokeWidth={3} />
      <rect x={-34} y={-18} width={60} height={13} rx={3} fill="#EFE6D2" stroke={P.ink} strokeWidth={2.5} />
      <rect x={-6} y={-42} width={14} height={26} rx={2} fill={band} stroke={P.ink} strokeWidth={2.5} />
      <rect x={-6} y={-42} width={14} height={7} fill="#1C1A17" />
      <path d="M-30 -18 L-30 -50 M30 -18 L30 -44" stroke={P.ink} strokeWidth={3} />
      {lights && [-24, -8, 10, 22].map((lx) => <circle key={lx} cx={lx} cy={-11} r={2.4} fill="#FFE29A" />)}
      {[0, 1, 2].map((i) => {
        const ph = (t * 0.9 + i / 3) % 1;
        return <circle key={i} cx={1 - ph * 30} cy={-48 - ph * 34} r={6 + ph * 10} fill="#E9E4DA" opacity={0.55 * (1 - ph)} />;
      })}
    </g>
  );
}

/** Pin: ink stem with a coloured head, a pulse ring for 1.2 s after `a`, and an optional label tag. */
export function Pin({ x, y, t, a, label, color = P.coral, size = 1, k = 1 }: { x: number; y: number; t: number; a: number; label?: string; color?: string; size?: number; k?: number }) {
  const drop = ease(t, a, a + 0.35, easeOut);
  if (drop <= 0 || k <= 0) return null;
  const ring = (t - a) % 1.6;
  return (
    <g opacity={k}>
      <circle cx={x} cy={y} r={10 * size + ring * 46 * size} fill="none" stroke={color} strokeWidth={4 * size} opacity={Math.max(0, 1 - ring / 1.2) * 0.9} />
      <g transform={`translate(${x} ${y - (1 - drop) * 60}) scale(${size})`}>
        <ellipse cx={0} cy={2} rx={8} ry={3} fill="#000" opacity={0.35} />
        <path d="M0 0 L0 -34" stroke={P.ink} strokeWidth={4} strokeLinecap="round" />
        <circle cx={0} cy={-42} r={13} fill={color} stroke={P.ink} strokeWidth={3} />
        <circle cx={-4} cy={-46} r={4} fill="#fff" opacity={0.7} />
      </g>
      {label && (
        <g transform={`translate(${x + 18 * size} ${y - 52 * size})`} opacity={drop}>
          <text fontFamily={FONT.head} fontWeight={600} fontSize={30 * size} fill={P.paper} stroke="#0B1A1E" strokeWidth={7 * size} strokeOpacity={0.75} style={{ paintOrder: "stroke" }}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

/** Front line that draws to p: glowing red line with short ticks on the attacker's side (`side` +1 / −1). */
export function FrontLine({ pts, p, side = 1, color = P.uk }: { pts: P2[]; p: number; side?: 1 | -1; color?: string }) {
  if (p <= 0) return null;
  const part = partial(pts, p);
  const d = lineD(part);
  const cum = cumLen(part);
  const L = cum[cum.length - 1];
  const ticks: string[] = [];
  for (let s = 14; s < L; s += 26) {
    const { p: q, a } = along(part, s / L, cum);
    const nx = -Math.sin(a) * side, ny = Math.cos(a) * side;
    ticks.push(`M${q[0].toFixed(1)} ${q[1].toFixed(1)}L${(q[0] + nx * 14).toFixed(1)} ${(q[1] + ny * 14).toFixed(1)}`);
  }
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth={14} strokeOpacity={0.5} filter="url(#m58-glow)" strokeLinecap="round" />
      <path d={ticks.join("")} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#FFE3D6" strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

/** Campaign arrow (tapered body + head) along screen points, drawn to p. */
export function Arrow({ pts, p, color, w = 1 }: { pts: P2[]; p: number; color: string; w?: number }) {
  const g = arrowGeom(pts, p, 30 * w, 14 * w, 58 * w, 50 * w);
  if (!g) return null;
  return (
    <g filter="url(#m58-shadow)">
      <path d={g.body + g.head} fill={color} stroke={P.ink} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

/** Night grade over the map (the Newport beat): cool dark wash, k 0..1. */
export function NightWash({ W, H, k }: { W: number; H: number; k: number }) {
  if (k <= 0) return null;
  return <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 70% 60% at 50% 50%, rgba(8,18,48,${0.45 * k}), rgba(2,6,20,${0.82 * k}))`, mixBlendMode: "multiply", width: W, height: H }} />;
}
