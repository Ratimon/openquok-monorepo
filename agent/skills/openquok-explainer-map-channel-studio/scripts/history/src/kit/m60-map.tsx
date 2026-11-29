// m60 map devices over the satellite globe (screen px, drawn in one SVG), in the active theme (m60-hud.tsx):
//   heritage: realms as flat period washes that spread out like ink from their middle, with a slightly irregular dark
//     ink border and a light inner rim; occupied ground as hatched ink blots that grow and recede; brush-edged army
//     arrows with a banner badge; map icons as engraved seals on paper; labels with an umber keyline. No glow.
//   neon: glowing realm fills with bright edges that draw in, glowing hatched zones, glowing arrows, ringed discs.
// Occupied ground is circles clipped to the defender's realm, so the border of what each side holds moves with the story.
import { useId } from "react";
import { along, arrowGeom, clamp01, ease, easeOut, lineD, smooth, type P2 } from "./core";
import { useM60 } from "./m60-hud";

export function MapDefs() {
  const { c } = useM60();
  return (
    <defs>
      <filter id="m60-glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation={9} />
      </filter>
      {/* hand-inked edge: a small fixed displacement, so lines wobble a little but never crawl */}
      <filter id="m60-rough" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency={0.045} numOctaves={2} seed={3} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={4} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      {/* ink spreading on paper: a ragged, blotchy front */}
      <filter id="m60-spread" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency={0.018} numOctaves={3} seed={11} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={60} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="m60-blot" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency={0.04} numOctaves={2} seed={5} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={16} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <pattern id="m60-hatch" patternUnits="userSpaceOnUse" width={12} height={12} patternTransform="rotate(40)">
        <rect width={4} height={12} fill={c.burma} fillOpacity={0.55} />
      </pattern>
      <pattern id="m60-hatch-ink" patternUnits="userSpaceOnUse" width={10} height={10} patternTransform="rotate(40)">
        <rect width={2} height={10} fill={c.border} fillOpacity={0.55} />
      </pattern>
    </defs>
  );
}

/** Realm fill that appears with k (0..1) and pulses with `emph`. `at` = [x, y, r] screen centre and reach of the realm:
 *  heritage spreads the wash out from there like ink and draws the ink border; neon fades in a glow and draws a bright edge. */
export function Realm({ d, fill, edge, k, emph = 0, op = 0.3, dashed = false, at }: { d: string; fill: string; edge: string; k: number; emph?: number; op?: number; dashed?: boolean; at?: [number, number, number] }) {
  const { c, glow } = useM60();
  const id = useId().replace(/:/g, "");
  if (k <= 0 || !d) return null;
  const draw = clamp01(k / 0.7), fk = clamp01((k - 0.3) / 0.7);
  if (glow)
    return (
      <g>
        <path d={d} fill={fill} fillOpacity={(op + 0.18 * emph) * fk} />
        {/* inner glow band: a wide blurred stroke clipped to the realm, so the edge reads lit from inside */}
        <clipPath id={`rg${id}`}>
          <path d={d} />
        </clipPath>
        <path d={d} fill="none" stroke={fill} strokeWidth={46} strokeOpacity={0.42 * fk} clipPath={`url(#rg${id})`} filter="url(#m60-glow)" />
        <path d={d} fill="none" stroke={fill} strokeWidth={10 + 8 * emph} strokeOpacity={0.5 * fk} filter="url(#m60-glow)" />
        <path d={d} fill="none" stroke={edge} strokeWidth={2.6} strokeLinejoin="round" pathLength={1} strokeDasharray={dashed ? undefined : `${draw} 1`} strokeOpacity={dashed ? 0.6 * fk : 1} />
        {dashed && <path d={d} fill="none" stroke={edge} strokeWidth={1.6} strokeDasharray="6 6" strokeOpacity={0.8 * fk} />}
      </g>
    );
  // heritage: ink wash that spreads from the realm's middle (k < 1) and recedes the same way when k falls
  const spread = ease(k, 0, 1, easeOut);
  return (
    <g>
      <clipPath id={`rg${id}`}>
        <path d={d} />
      </clipPath>
      {at && spread < 0.999 && (
        <mask id={`rm${id}`} maskUnits="userSpaceOnUse" x={-4000} y={-4000} width={12000} height={12000}>
          <circle cx={at[0]} cy={at[1]} r={at[2] * 1.25 * spread} fill="#fff" filter="url(#m60-spread)" />
        </mask>
      )}
      <g mask={at && spread < 0.999 ? `url(#rm${id})` : undefined} opacity={at ? 1 : fk}>
        <path d={d} fill={fill} fillOpacity={op + 0.14 * emph} />
        {!dashed && <path d={d} fill="none" stroke={edge} strokeWidth={10} strokeOpacity={0.4} clipPath={`url(#rg${id})`} />}
        {!dashed && <path d={d} fill="none" stroke={c.border} strokeWidth={24} strokeOpacity={0.16} clipPath={`url(#rg${id})`} />}
      </g>
      <path
        d={d}
        fill="none"
        stroke={dashed ? edge : c.border}
        strokeWidth={dashed ? 2 : 2.8 + 1.6 * emph}
        strokeLinejoin="round"
        pathLength={dashed ? undefined : 1}
        strokeDasharray={dashed ? "7 6" : `${draw} 1`}
        strokeOpacity={dashed ? 0.75 * fk : 0.92}
        filter="url(#m60-rough)"
      />
    </g>
  );
}

/** Occupied ground: union of circles (screen px radius each) clipped to `clip`; neon hatched glow, heritage ink blots. */
export function Zones({ clip, circles, color, edge }: { clip: string; circles: [x: number, y: number, r: number][]; color: string; edge: string }) {
  const { c, glow } = useM60();
  const id = useId().replace(/:/g, "");
  const live = circles.filter(([, , r]) => r > 0.5);
  if (!live.length || !clip) return null;
  return (
    <g>
      <clipPath id={`z${id}`}>
        <path d={clip} />
      </clipPath>
      <g clipPath={`url(#z${id})`}>
        <g filter={glow ? undefined : "url(#m60-blot)"}>
          <g opacity={glow ? 0.55 : 0.5}>
            {live.map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} fill={color} />
            ))}
          </g>
          {live.map(([x, y, r], i) => (
            <circle key={`h${i}`} cx={x} cy={y} r={r} fill={glow ? "url(#m60-hatch)" : "url(#m60-hatch-ink)"} />
          ))}
          {live.map(([x, y, r], i) => (
            <circle key={`e${i}`} cx={x} cy={y} r={r} fill="none" stroke={glow ? edge : c.border} strokeWidth={glow ? 2 : 2.4} strokeDasharray={glow ? "7 5" : "9 5"} opacity={0.85} />
          ))}
        </g>
      </g>
    </g>
  );
}

/** Army arrow along screen points, drawn to p; retreat = dashed ghost of the line with the head turned back.
 *  Heritage: brush-edged body with an ink outline and a swallowtail banner badge; neon: glowing body, boxed badge. */
export function ArmyArrow({ pts, p, color, edge, badge, u, retreat = 0 }: { pts: P2[]; p: number; color: string; edge: string; badge?: string; u: number; retreat?: number }) {
  const { c, font, glow } = useM60();
  if (p <= 0 || pts.length < 2) return null;
  const g = arrowGeom(pts, p * (1 - retreat * 0.999), 26 * u, 12 * u, 50 * u, 44 * u);
  if (!g) return null;
  const fade = 1 - retreat * 0.7;
  const at = badge && p > 0.15 ? along(smooth(pts), Math.max(0.08, p * 0.55)).p : null;
  return (
    <g opacity={fade}>
      {retreat > 0 && <path d={lineD(pts)} fill="none" stroke={glow ? edge : c.border} strokeWidth={3 * u} strokeDasharray={`${10 * u} ${8 * u}`} opacity={0.6 * retreat} />}
      {glow ? (
        <>
          <path d={g.body} fill={color} opacity={0.45} filter="url(#m60-glow)" />
          <path d={g.body} fill={color} fillOpacity={0.9} stroke={edge} strokeWidth={2} />
          {g.head && <path d={g.head} fill={edge} stroke={color} strokeWidth={2} />}
        </>
      ) : (
        <g filter="url(#m60-rough)">
          <path d={g.body} fill={color} fillOpacity={0.94} stroke={c.border} strokeWidth={2.4 * u} strokeLinejoin="round" />
          {g.head && <path d={g.head} fill={color} stroke={c.border} strokeWidth={2.6 * u} strokeLinejoin="round" />}
        </g>
      )}
      {at && (
        <g transform={`translate(${at.join(" ")})`} opacity={clamp01((p - 0.15) * 5)}>
          {glow ? (
            <rect x={-30 * u} y={-18 * u} width={60 * u} height={36 * u} rx={6 * u} fill={c.ink} stroke={color} strokeWidth={3 * u} />
          ) : (
            <path
              d={`M${-28 * u} ${-20 * u} H${28 * u} L${18 * u} 0 L${28 * u} ${20 * u} H${-28 * u}Z`}
              fill={c.paper}
              stroke={c.border}
              strokeWidth={2.4 * u}
              strokeLinejoin="round"
            />
          )}
          {!glow && <rect x={-28 * u} y={-20 * u} width={7 * u} height={40 * u} fill={color} />}
          <text x={glow ? 0 : 2 * u} y={9 * u} textAnchor="middle" fontFamily={font.num} fontWeight={700} fontSize={24 * u} fill={glow ? edge : c.paperInk}>
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}

export type IconKind = "swords" | "siege" | "camp" | "fire" | "flag" | "ship" | "win";

/** Map icon; `k` pops it in, `t` drives the idle motion. Neon: dark disc, coloured ring, pulse. Heritage: an engraved
 *  seal on paper (double ring in the side colour, glyph in ink), the siege ring turning slowly. */
export function MapIcon({ kind, x, y, k, t, u, color }: { kind: IconKind; x: number; y: number; k: number; t: number; u: number; color?: string }) {
  const { c, glow } = useM60();
  if (k <= 0) return null;
  const ring = color ?? c.hot;
  const s = (0.6 + 0.4 * ease(k, 0, 1, easeOut)) * u;
  const pulse = (t * 0.8) % 1;
  const fg = glow ? c.text : c.paperInk;
  const glyph = {
    swords: (
      <g stroke={fg} strokeWidth={5} strokeLinecap="round">
        <line x1={-14} y1={-14} x2={14} y2={14} />
        <line x1={14} y1={-14} x2={-14} y2={14} />
        <line x1={-18} y1={-6} x2={-6} y2={-18} stroke={glow ? c.accent : c.seal} />
        <line x1={18} y1={-6} x2={6} y2={-18} stroke={glow ? c.accent : c.seal} />
      </g>
    ),
    siege: (
      <g>
        <rect x={-12} y={-4} width={24} height={18} rx={3} fill={fg} />
        <path d="M-7 -4 V-11 A7 7 0 0 1 7 -11 V-4" fill="none" stroke={fg} strokeWidth={4} />
        <circle cx={0} cy={5} r={3} fill={glow ? c.ink : c.paper} />
      </g>
    ),
    camp: <path d="M-16 12 L0 -14 L16 12 Z M-4 12 L0 4 L4 12" fill={fg} stroke={fg} strokeWidth={2} strokeLinejoin="round" />,
    fire: (
      <g>
        <path d="M0 -16 C10 -4 12 4 8 12 C4 16 -4 16 -8 12 C-12 4 -6 -2 0 -16Z" fill={c.hot} />
        <path d="M0 -2 C5 4 5 8 3 12 C1 14 -1 14 -3 12 C-5 8 -3 4 0 -2Z" fill={glow ? c.accent : "#E7B04A"} />
      </g>
    ),
    flag: (
      <g>
        <line x1={-10} y1={16} x2={-10} y2={-16} stroke={fg} strokeWidth={4} />
        <path d="M-10 -16 L14 -10 L-10 -2Z" fill={ring} />
      </g>
    ),
    ship: <path d="M-16 4 L16 4 L10 12 L-10 12Z M-2 4 V-14 L10 0 H-2" fill={fg} />,
    win: <path d="M0 -16 L5 -5 L16 -4 L8 4 L10 15 L0 9 L-10 15 L-8 4 L-16 -4 L-5 -5Z" fill={glow ? c.accent : c.seal} />,
  }[kind];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(k * 3)}>
      {glow && (kind === "swords" || kind === "siege") && <circle r={26 + pulse * 30} fill="none" stroke={ring} strokeWidth={3} opacity={1 - pulse} />}
      {kind === "siege" && <circle r={38} fill="none" stroke={glow ? ring : c.border} strokeWidth={3} strokeDasharray="8 7" transform={`rotate(${t * (glow ? 40 : 14)})`} />}
      {glow ? (
        <circle r={26} fill={c.ink} fillOpacity={0.85} stroke={ring} strokeWidth={3.5} />
      ) : (
        <g>
          <circle r={28} fill={c.paper} stroke={c.border} strokeWidth={2} />
          <circle r={24.5} fill="none" stroke={ring} strokeWidth={3.2} />
          <circle r={20.5} fill="none" stroke={c.border} strokeWidth={0.9} strokeDasharray="2 2.4" />
        </g>
      )}
      {glyph}
    </g>
  );
}

/** Place label: dot + Thai name with a dark keyline (HTML, so Thai shaping is right). */
export function PlaceLabel({ x, y, label, u, k, big = false, dot = true, left = false, color }: { x: number; y: number; label: string; u: number; k: number; big?: boolean; dot?: boolean; left?: boolean; color?: string }) {
  const { c, font, glow } = useM60();
  if (k <= 0) return null;
  const col = color ?? c.text;
  const size = (big ? (glow ? 40 : 42) : 25) * u;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp01(k * 2), transform: `translate(${!dot ? 0 : left ? `calc(-100% - ${12 * u}px)` : `${12 * u}px`}, -50%)`, display: "flex", alignItems: "center", pointerEvents: "none" }}>
      {dot && (
        <div
          style={{
            position: "absolute",
            [left ? "right" : "left"]: -18 * u,
            width: 11 * u,
            height: 11 * u,
            borderRadius: "50%",
            background: col,
            boxShadow: glow ? `0 0 10px ${col}` : undefined,
            border: glow ? undefined : `${2 * u}px solid ${c.keyline}`,
          }}
        />
      )}
      <div
        style={{
          fontFamily: big ? font.title : font.body,
          fontWeight: big ? (glow ? 800 : 400) : glow ? 600 : 700,
          fontSize: size,
          color: col,
          letterSpacing: big ? 4 * u : 0.5,
          whiteSpace: "nowrap",
          WebkitTextStroke: `${(big ? 6 : 4.5) * u}px ${c.keyline}`,
          paintOrder: "stroke fill",
          transform: dot ? undefined : "translateX(-50%)",
        }}
      >
        {label}
      </div>
    </div>
  );
}
