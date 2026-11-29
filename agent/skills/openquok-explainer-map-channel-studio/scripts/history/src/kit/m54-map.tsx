// m54 map plate: a storybook atlas the cast can stand on. Mercator (conformal, so Brest and Bangkok keep their true
// shapes at any zoom), soft teal sea with engraved wave rows, cream land with an inked coast, era polity tints
// (historical-basemaps, hatched and dashed: "approximate depiction"), rivers, and the 10m close-up coast that fades in when
// the camera is near the ground. Routes, footprints, the ship and the fort are drawn in SCREEN px so the cast and
// the ink keep their size at every zoom.
import { geoMercator, type GeoPermissibleObjects } from "d3-geo";
import geo from "../../public/geo/m54.json";
import { clamp01, ease, lerp, lineD, pathOf, type LL, type P2 } from "./core";
import { C, FONT } from "./m54-actors";

// ---------------------------------------------------------------- projection + baked paths
/** Mercator, 20 000 plane units per radian (about 320 m per unit) so 1-decimal paths stay sharp at street zoom. */
export const proj = geoMercator().center([45, 15]).scale(20000).translate([0, 0]).precision(0.2);
const path = pathOf(proj);
type Poly = number[][][];
const mp = (p: unknown) => path({ type: "MultiPolygon", coordinates: p as Poly[] } as GeoPermissibleObjects) ?? "";
const ml = (l: unknown) => path({ type: "MultiLineString", coordinates: l as number[][][] } as GeoPermissibleObjects) ?? "";
const LAND = mp(geo.land);
const SEA_DETAIL = mp(geo.seaDetail);
const FR_DETAIL = mp(geo.frDetail);
const COAST = ml(geo.coast);
const RIVERS = [ml(geo.rivers.chao), ml(geo.rivers.loire), ml(geo.rivers.seine)];
const AYU = mp(geo.polity.ayutthaya);
const FRA = mp(geo.polity.france);
export const PLACES = geo.places as Record<keyof typeof geo.places, LL>;
export const ROUTES = geo.routes as { river: LL[]; sea: LL[]; land: LL[] };
export const P = (ll: LL) => proj(ll) as P2;
/** Plane units per km at the equator (Mercator scale 20 000 per radian); multiply by 1/cos(lat) off the equator. */
export const UPK = 20000 / 6371.0088;

const NS = { vectorEffect: "non-scaling-stroke" as const };

/** The whole plate, in plane units under the camera transform `PT`. `near` (0..1) fades in the 10m close-up coast. */
export function MapPlate({ PT, k, W, H, near, tint, t }: { PT: string; k: number; W: number; H: number; near: number; tint: { ayu: number; fra: number }; t: number }) {
  // era tints read as a region at world scale; in close-ups every inch of land is inside them, so they fade back
  const ayu = tint.ayu * (1 - near * 0.8), fra = tint.fra * (1 - near * 0.8);
  const hatch = (rot: number) => `scale(${(1 / k).toFixed(5)}) rotate(${rot})`; // hatch spacing in SCREEN px
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="m54-sea" cx="50%" cy="45%" r="80%">
          <stop offset="0" stopColor="#A3CFD5" />
          <stop offset="0.75" stopColor={C.sea} />
          <stop offset="1" stopColor={C.seaDeep} />
        </radialGradient>
        <pattern id="m54-waves" width="64" height="34" patternUnits="userSpaceOnUse" patternTransform={`translate(${(t * 6) % 64} 0)`}>
          <path d="M4 18 q8 -7 16 0 t16 0" fill="none" stroke="#FFFFFF" strokeWidth={1.6} opacity={0.35} />
          <path d="M36 4 q6 -5 12 0" fill="none" stroke="#FFFFFF" strokeWidth={1.3} opacity={0.25} />
        </pattern>
        <pattern id="m54-hatch-ayu" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform={hatch(40)}>
          <line x1="0" y1="0" x2="0" y2="9" stroke={C.siam} strokeWidth={2.2} opacity={0.5} />
        </pattern>
        <pattern id="m54-hatch-fra" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform={hatch(-40)}>
          <line x1="0" y1="0" x2="0" y2="9" stroke={C.france} strokeWidth={2.2} opacity={0.5} />
        </pattern>
        <filter id="m54-paper" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={3} seed={4} />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.36  0 0 0 0 0.22  0 0 0 0.55 -0.2" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#m54-sea)" />
      <rect width={W} height={H} fill="url(#m54-waves)" />
      <g transform={PT}>
        {/* engraved water lines hugging every coast */}
        {[26, 15, 7].map((w, i) => (
          <path key={w} d={LAND} fill="none" stroke="#FFFFFF" strokeWidth={w} strokeOpacity={[0.12, 0.18, 0.28][i] * (1 - near)} strokeLinejoin="round" {...NS} />
        ))}
        <path d={LAND} fill={C.land} stroke={C.coast} strokeWidth={1.8} strokeOpacity={1 - near} strokeLinejoin="round" {...NS} />
        {near > 0 && (
          <g opacity={near}>
            {[26, 15, 7].map((w, i) => (
              <path key={w} d={COAST} fill="none" stroke="#FFFFFF" strokeWidth={w} strokeOpacity={[0.12, 0.18, 0.28][i]} strokeLinejoin="round" {...NS} />
            ))}
            <path d={SEA_DETAIL + FR_DETAIL} fill={C.land} />
            <path d={COAST} fill="none" stroke={C.coast} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" {...NS} />
          </g>
        )}
        {/* era tints: about 1700 (historical-basemaps), approximate on purpose */}
        <path d={AYU} fill={C.siamTint} fillOpacity={0.26 * ayu} />
        <path d={AYU} fill="url(#m54-hatch-ayu)" opacity={0.55 * ayu} />
        <path d={AYU} fill="none" stroke={C.siam} strokeWidth={2.4} strokeDasharray="9 7" strokeOpacity={0.8 * ayu} {...NS} />
        <path d={FRA} fill={C.franceTint} fillOpacity={0.3 * fra} />
        <path d={FRA} fill="url(#m54-hatch-fra)" opacity={0.55 * fra} />
        <path d={FRA} fill="none" stroke={C.france} strokeWidth={2.4} strokeDasharray="9 7" strokeOpacity={0.8 * fra} {...NS} />
        {RIVERS.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={C.river} strokeWidth={lerp(1.2, 3.2, near)} strokeLinecap="round" strokeLinejoin="round" {...NS} />
        ))}
      </g>
      <rect width={W} height={H} filter="url(#m54-paper)" opacity={0.35} style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}

/** Soft vignette + fibre over the map (static: animated grain eats bitrate). */
export function MapTop({ W, H }: { W: number; H: number }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="m54-vig" cx="50%" cy="50%" r="72%">
          <stop offset="0.6" stopColor="#1E3440" stopOpacity={0} />
          <stop offset="1" stopColor="#1E3440" stopOpacity={0.32} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#m54-vig)" />
    </svg>
  );
}

// ---------------------------------------------------------------- routes
/** Polyline length table for progress-by-length sampling. */
export function cum(pts: P2[]) {
  const c = [0];
  for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return c;
}
/** Point, heading and the drawn part of a polyline at length fraction p. */
export function at(pts: P2[], p: number, c = cum(pts)) {
  const L = c[c.length - 1] * clamp01(p);
  let i = 1;
  while (i < c.length - 1 && c[i] < L) i++;
  const f = (L - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]);
  const a = pts[i - 1], b = pts[i];
  const pt: P2 = [lerp(a[0], b[0], clamp01(f)), lerp(a[1], b[1], clamp01(f))];
  return { pt, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), part: [...pts.slice(0, i), pt] as P2[] };
}

/** Route ink in screen px: a pale full track (`ghost`), the travelled part in ink, a moving arrow tip. */
export function Route({ pts, p, color, ghost = 0, dash = "14 10", w = 5, op = 1, arrow = true }: { pts: P2[]; p: number; color: string; ghost?: number; dash?: string; w?: number; op?: number; arrow?: boolean }) {
  if (op <= 0 || pts.length < 2) return null;
  const c = cum(pts);
  const h = at(pts, p, c);
  return (
    <g opacity={op}>
      {ghost > 0 && <path d={lineD(pts)} fill="none" stroke={color} strokeWidth={w * 0.6} strokeDasharray="3 9" strokeLinecap="round" opacity={0.45 * ghost} />}
      {p > 0 && (
        <>
          <path d={lineD(h.part)} fill="none" stroke="#FFFFFF" strokeWidth={w + 5} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
          <path d={lineD(h.part)} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {arrow && p > 0.01 && p < 0.995 && (
        <path d="M-12 -9 L8 0 L-12 9 Z" transform={`translate(${h.pt[0].toFixed(1)} ${h.pt[1].toFixed(1)}) rotate(${((h.ang * 180) / Math.PI).toFixed(1)})`} fill={color} stroke="#FFFFFF" strokeWidth={2} />
      )}
    </g>
  );
}

/** Footprints left behind a walker: alternating dots along the walked part, older ones fading. Screen px. */
export function Footprints({ pts, p, color = C.ink, gap = 16, op = 1 }: { pts: P2[]; p: number; color?: string; gap?: number; op?: number }) {
  if (p <= 0 || op <= 0) return null;
  const c = cum(pts);
  const L = c[c.length - 1] * clamp01(p);
  const n = Math.floor(L / gap);
  const dots = [];
  for (let i = 1; i <= n; i++) {
    const h = at(pts, (i * gap) / c[c.length - 1], c);
    const side = i % 2 ? 1 : -1;
    const nx = -Math.sin(h.ang) * 4 * side, ny = Math.cos(h.ang) * 4 * side;
    const age = clamp01((L - i * gap) / (gap * 30));
    dots.push(<ellipse key={i} cx={h.pt[0] + nx} cy={h.pt[1] + ny} rx={3.2} ry={2.2} transform={`rotate(${((h.ang * 180) / Math.PI).toFixed(0)} ${(h.pt[0] + nx).toFixed(1)} ${(h.pt[1] + ny).toFixed(1)})`} fill={color} opacity={0.6 * (1 - age * 0.7)} />);
  }
  return <g opacity={op}>{dots}</g>;
}

// ---------------------------------------------------------------- set pieces on the map (screen px)
/**
 * 17th-century ship (three masts, square sails, plain ensign) with its deck line at (x, y): the cast stands on the
 * deck (draw them after the hull with clipBelow so the bulwark hides their legs). `dir` flips the bow.
 */
export function Ship({ x, y, s, dir = 1, t, ensign = "#F7F4EA", children }: { x: number; y: number; s: number; dir?: 1 | -1; t: number; ensign?: string; children?: React.ReactNode }) {
  const bob = Math.sin(t * 2.6) * 2.5 * s;
  const roll = Math.sin(t * 2.1) * 2;
  return (
    <g transform={`translate(${x.toFixed(1)} ${(y + bob).toFixed(1)}) rotate(${roll.toFixed(2)})`}>
      <g transform={`scale(${(s * dir).toFixed(3)} ${s.toFixed(3)})`}>
        {/* wake */}
        <path d="M-120 28 q-40 10 -110 4 M-110 36 q-50 14 -130 14" fill="none" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
        {/* masts + sails */}
        {[-52, 6, 60].map((mx, i) => {
          const hgt = [150, 190, 140][i];
          const puff = 1 + Math.sin(t * 3 + i) * 0.04;
          return (
            <g key={mx}>
              <line x1={mx} y1={0} x2={mx} y2={-hgt} stroke="#3B2A1E" strokeWidth={5} />
              <path d={`M${mx - 36} ${-hgt + 22} Q${mx + 6 * puff} ${-hgt + 46 * puff} ${mx + 36} ${-hgt + 22} L${mx + 32} ${-hgt + 70} Q${mx + 6} ${-hgt + 90 * puff} ${mx - 32} ${-hgt + 70} Z`} fill="#FBF6E9" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
              <path d={`M${mx - 30} ${-hgt + 84} Q${mx + 6 * puff} ${-hgt + 108 * puff} ${mx + 30} ${-hgt + 84} L${mx + 28} ${-hgt + 128} Q${mx + 6} ${-hgt + 146 * puff} ${mx - 28} ${-hgt + 128} Z`} fill="#FBF6E9" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
            </g>
          );
        })}
        <path d={`M-52 -150 L-52 -170 L${-52 - 34} ${-166 + Math.sin(t * 6) * 3} L-52 -158`} fill={ensign} stroke={C.ink} strokeWidth={2} />
        <path d="M6 -190 L6 -212 L48 -205 L6 -198" fill={ensign} stroke={C.ink} strokeWidth={2} />
        {/* bowsprit */}
        <line x1={96} y1={-6} x2={150} y2={-34} stroke="#3B2A1E" strokeWidth={5} />
        {children}
        {/* hull (drawn over the cast's legs) */}
        <path d="M-118 -10 L112 -10 Q128 -10 140 -26 L132 4 Q112 34 70 38 L-96 38 Q-120 34 -128 4 L-136 -32 Q-128 -12 -118 -10 Z" fill="#7A4A2A" stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-122 6 L130 6" stroke="#D9A53A" strokeWidth={5} />
        {[-80, -40, 0, 40, 80].map((px) => (
          <rect key={px} x={px - 7} y={14} width={14} height={10} rx={2} fill="#2B1A10" />
        ))}
      </g>
    </g>
  );
}

/** Star-shaped bastion fort (the French-held fort at Bangkok, 1687-1688), screen px. */
export function Fort({ x, y, r, k }: { x: number; y: number; r: number; k: number }) {
  if (k <= 0) return null;
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.62 : r;
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.62] as P2;
  });
  return (
    <g opacity={clamp01(k * 2)} transform={`translate(${x} ${y}) scale(${lerp(0.6, 1, ease(k, 0, 1))}) translate(${-x} ${-y})`}>
      <ellipse cx={x} cy={y + r * 0.1} rx={r * 1.15} ry={r * 0.72} fill={C.ink} opacity={0.18} />
      <path d={lineD(pts) + "Z"} fill="#CDB98E" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d={lineD(pts.map(([px, py]) => [lerp(x, px, 0.7), lerp(y, py, 0.7) - r * 0.08] as P2)) + "Z"} fill="#E7D7AE" stroke={C.ink} strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

/** Place name with a paper halo; `dot` draws the town point. Screen px (HTML). */
export function Place({ x, y, label, sub, k = 1, size = 28, color = C.ink, dy = -30, dot = true, italic = false }: { x: number; y: number; label: string; sub?: string; k?: number; size?: number; color?: string; dy?: number; dot?: boolean; italic?: boolean }) {
  if (k <= 0) return null;
  return (
    <>
      {dot && <div style={{ position: "absolute", left: x - 7, top: y - 7, width: 14, height: 14, borderRadius: 7, background: C.paper, border: `3.5px solid ${color}`, opacity: k, transform: `scale(${lerp(0.4, 1, k)})` }} />}
      <div style={{ position: "absolute", left: x, top: y + dy, transform: `translate(-50%, -50%) scale(${lerp(0.85, 1, k)})`, opacity: k, textAlign: "center", whiteSpace: "nowrap", fontFamily: FONT.body, fontWeight: 700, fontStyle: italic ? "italic" : undefined, fontSize: size, lineHeight: 1.25, color, WebkitTextStroke: `${size * 0.22}px rgba(255,248,232,0.92)`, paintOrder: "stroke fill" }}>
        {label}
        {sub && <div style={{ fontWeight: 500, fontSize: size * 0.62, color: C.inkSoft }}>{sub}</div>}
      </div>
    </>
  );
}
