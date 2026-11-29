// m56 Strategy-board kit (strategy board): a lacquered board-game map lying on a walnut table. Relief-shaded land under
// saturated faction tiles that FLIP (scaleX through zero, like a tile turned over) when a place is conquered; banner
// tokens (a surname or realm glyph on a war banner, never a portrait) slide along roads on "march troops"; a battle badge
// ignites with a troop counter; a twisted alliance rope ties two tokens and can snap; a game-score panel counts each
// faction's tiles live; a lacquer year plaque. Long-form chrome: hook plaque, dialogue-box captions with
// faction-coloured cue words, palace-door chapter card (re-hook line + banner stepper), recap card.
// Everything readable is drawn in SCREEN px at constant size; board pieces in plane units live in the scene.
import type React from "react";
import { along, backOut, clamp01, cumLen, ease, easeOut, lerp, lineD, partial, rand, typed, type P2 } from "./core";
import { F } from "./fonts";

// ---------------------------------------------------------------- palette + type
export const BOARD = {
  table: "#24160F",
  tableHi: "#4A2C1B",
  lacquer: "#8E2219",
  lacquerDk: "#5C130E",
  gold: "#E0B14A",
  goldDk: "#9A7024",
  ink: "#1D1712",
  paper: "#F5EAD0",
  paperDk: "#E3D1A8",
  sea: "#2A6A80",
  river: "#3F8DB0",
  fire: "#FF8A1E",
} as const;

export type FactionId = "cao" | "sun" | "liu" | "jing" | "other" | "wild";
export const FACTION: Record<FactionId, { color: string; dark: string; light: string }> = {
  cao: { color: "#2E63C8", dark: "#163777", light: "#9DB9F0" },
  sun: { color: "#D4372A", dark: "#7E1A12", light: "#F3A79C" },
  liu: { color: "#2E9C4E", dark: "#145A27", light: "#9ADBA9" },
  jing: { color: "#8C68BE", dark: "#4B3175", light: "#CDB9EA" },
  other: { color: "#9C9584", dark: "#5A5446", light: "#D8D2C2" },
  wild: { color: "#000000", dark: "#3A2F22", light: "#FFFFFF" },
};

export const FONT = {
  title: F("Oswald"),
  ui: F("Inter"),
  body: F("Source Sans 3"),
  num: F("Barlow Condensed"),
  han: `"Noto Serif TC", "Songti TC", "Songti SC", "Hiragino Mincho ProN", serif`,
};

/** Fade in over [a, a + r] and out over [b - r, b]: like core win() but always fades out at b (no stay-on rule). */
export const span = (t: number, a: number, b: number, r = 0.4) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));

// ---------------------------------------------------------------- table
/** Walnut table under the board: warm grain, lamp pool in the middle, dark corners. Static (cheap to encode). */
export function Table({ W, H }: { W: number; H: number }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="m56-lamp" cx="50%" cy="46%" r="78%">
          <stop offset="0" stopColor="#5A3622" />
          <stop offset="0.55" stopColor={BOARD.tableHi} />
          <stop offset="1" stopColor="#140B07" />
        </radialGradient>
        <filter id="m56-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.09" numOctaves={3} seed={7} />
          <feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.07  0 0 0 0 0.04  0 0 0 1.1 -0.35" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#m56-lamp)" />
      <rect width={W} height={H} filter="url(#m56-grain)" opacity={0.85} />
    </svg>
  );
}

/** Vignette + faint print grain over everything (static). */
export function TopGrain({ W, H }: { W: number; H: number }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="m56-vig" cx="50%" cy="50%" r="72%">
          <stop offset="0.6" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.45} />
        </radialGradient>
        <filter id="m56-print" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={1} seed={3} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#m56-vig)" />
      <rect width={W} height={H} filter="url(#m56-print)" opacity={0.05} style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}

// ---------------------------------------------------------------- plane-space board pieces
/**
 * Lacquer frame around the board rectangle [x0, y0, x1, y1] (plane units), with a cast shadow on the table, a gold
 * double trim, and corner cloud-scroll studs. `f` = frame width in plane units.
 */
export function BoardFrame({ x0, y0, x1, y1, f }: { x0: number; y0: number; x1: number; y1: number; f: number }) {
  const w = x1 - x0, h = y1 - y0;
  return (
    <g>
      <rect x={x0 - f + f * 0.5} y={y0 - f + f * 0.7} width={w + 2 * f} height={h + 2 * f} rx={f * 0.4} fill="#000" opacity={0.45} filter="url(#m56-soft)" />
      <rect x={x0 - f} y={y0 - f} width={w + 2 * f} height={h + 2 * f} rx={f * 0.35} fill={BOARD.lacquer} />
      <rect x={x0 - f} y={y0 - f} width={w + 2 * f} height={h + 2 * f} rx={f * 0.35} fill="url(#m56-lacq)" />
      <rect x={x0 - f * 0.62} y={y0 - f * 0.62} width={w + f * 1.24} height={h + f * 1.24} fill="none" stroke={BOARD.gold} strokeWidth={f * 0.07} />
      <rect x={x0 - f * 0.18} y={y0 - f * 0.18} width={w + f * 0.36} height={h + f * 0.36} fill="none" stroke={BOARD.goldDk} strokeWidth={f * 0.12} />
      {[[x0 - f * 0.62, y0 - f * 0.62], [x1 + f * 0.62, y0 - f * 0.62], [x1 + f * 0.62, y1 + f * 0.62], [x0 - f * 0.62, y1 + f * 0.62]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r={f * 0.3} fill={BOARD.gold} />
          <circle r={f * 0.2} fill="none" stroke={BOARD.lacquerDk} strokeWidth={f * 0.05} />
          <path d={`M${-f * 0.12} 0 Q0 ${-f * 0.16} ${f * 0.12} 0 Q0 ${f * 0.16} ${-f * 0.12} 0`} fill={BOARD.lacquerDk} />
        </g>
      ))}
    </g>
  );
}

/** Defs the board plane needs once: lacquer sheen, soft shadow, printed sea waves, tile hatch for minor powers. */
export function BoardDefs({ wave }: { wave: number }) {
  return (
    <defs>
      <linearGradient id="m56-lacq" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} />
        <stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
      </linearGradient>
      <filter id="m56-soft" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation={wave * 0.6} />
      </filter>
      <pattern id="m56-waves" patternUnits="userSpaceOnUse" width={wave * 2} height={wave * 1.2}>
        <path d={`M0 ${wave * 0.6} q${wave * 0.5} ${-wave * 0.45} ${wave} 0 M${wave} ${wave * 1.2} q${wave * 0.5} ${-wave * 0.45} ${wave} 0`} fill="none" stroke="#CFE8EE" strokeWidth={wave * 0.07} strokeLinecap="round" opacity={0.55} />
      </pattern>
      <pattern id="m56-hatch" patternUnits="userSpaceOnUse" width={wave * 0.55} height={wave * 0.55} patternTransform="rotate(45)">
        <rect width={wave * 0.55} height={wave * 0.55} fill={FACTION.other.color} />
        <rect width={wave * 0.18} height={wave * 0.55} fill={FACTION.other.dark} opacity={0.45} />
      </pattern>
    </defs>
  );
}

/**
 * Big curved realm name along a plane-space polyline (grand-strategy style); scales with the board. Each Thai
 * grapheme cluster is placed and turned on its own, so wide tracking never tears a vowel or tone mark off its base.
 */
export function RealmName({ pts, text, size, color, op, track = 1.25 }: { pts: P2[]; text: string; size: number; color: string; op: number; track?: number }) {
  if (op <= 0) return null;
  const parts = [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(text)].map((g) => g.segment);
  const cum = cumLen(pts);
  const L = cum[cum.length - 1];
  const step = size * track * 0.72;
  const start = (L - step * (parts.length - 1)) / 2;
  return (
    <g opacity={op}>
      {parts.map((g, i) => {
        const { p, a } = along(pts, clamp01((start + i * step) / L), cum);
        return (
          <text key={i} transform={`translate(${p[0]} ${p[1]}) rotate(${(a * 180) / Math.PI})`} textAnchor="middle" y={size * 0.35} fontFamily={FONT.title} fontSize={size} fill={color} stroke={BOARD.ink} strokeOpacity={0.55} strokeWidth={size * 0.07} paintOrder="stroke">
            {g}
          </text>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------- screen-space icons
/** Walled city with a two-tier gate tower (capital) or a single roof (city). */
export function Castle({ x, y, s = 1, color, k = 1, big = false }: { x: number; y: number; s?: number; color: string; k?: number; big?: boolean }) {
  if (k <= 0) return null;
  const z = s * lerp(0.4, 1, k);
  return (
    <g transform={`translate(${x} ${y}) scale(${z})`} opacity={clamp01(k * 2)}>
      <ellipse cx={3} cy={4} rx={34} ry={9} fill="#000" opacity={0.35} />
      {/* wall */}
      <path d="M-30 2 L-30 -16 L30 -16 L30 2 Z" fill="#E8DCC0" stroke={BOARD.ink} strokeWidth={2} />
      {[-26, -16, -6, 4, 14, 24].map((cx) => <rect key={cx} x={cx} y={-21} width={6} height={5} fill="#E8DCC0" stroke={BOARD.ink} strokeWidth={1.6} />)}
      <path d="M-7 2 L-7 -8 Q0 -14 7 -8 L7 2 Z" fill={BOARD.ink} />
      {/* tower */}
      <rect x={-13} y={-34} width={26} height={14} fill={color} stroke={BOARD.ink} strokeWidth={2} />
      <path d="M-24 -33 Q-12 -36 0 -44 Q12 -36 24 -33 Q12 -37 0 -37 Q-12 -37 -24 -33 Z" fill={BOARD.lacquerDk} stroke={BOARD.ink} strokeWidth={1.8} />
      {big && (
        <>
          <rect x={-9} y={-50} width={18} height={9} fill={color} stroke={BOARD.ink} strokeWidth={1.8} />
          <path d="M-19 -49 Q-9 -52 0 -60 Q9 -52 19 -49 Q9 -53 0 -53 Q-9 -53 -19 -49 Z" fill={BOARD.lacquerDk} stroke={BOARD.ink} strokeWidth={1.6} />
          <circle cx={0} cy={-62} r={2.6} fill={BOARD.gold} />
        </>
      )}
    </g>
  );
}

/** Timber stockade fort (frontier post / small base). */
export function Fort({ x, y, s = 1, color, k = 1 }: { x: number; y: number; s?: number; color: string; k?: number }) {
  if (k <= 0) return null;
  const z = s * lerp(0.4, 1, k);
  return (
    <g transform={`translate(${x} ${y}) scale(${z})`} opacity={clamp01(k * 2)}>
      <ellipse cx={2} cy={3} rx={24} ry={7} fill="#000" opacity={0.35} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${-20 + i * 5} 2 L${-20 + i * 5} -16 L${-17.5 + i * 5} -21 L${-15 + i * 5} -16 L${-15 + i * 5} 2 Z`} fill="#B98A52" stroke={BOARD.ink} strokeWidth={1.4} />
      ))}
      <rect x={-21} y={-11} width={42} height={4} fill={color} stroke={BOARD.ink} strokeWidth={1.2} />
    </g>
  );
}

/** Chained war-junk fleet (Cao Cao's linked ships); `burn` 0..1 chars the hulls and lights flames. */
export function Fleet({ x, y, s = 1, burn = 0, t, k = 1 }: { x: number; y: number; s?: number; burn?: number; t: number; k?: number }) {
  if (k <= 0) return null;
  const hull = burn > 0.3 ? "#3A2A20" : "#9B6A3A";
  return (
    <g transform={`translate(${x} ${y}) scale(${s * lerp(0.5, 1, k)})`} opacity={clamp01(k * 2)}>
      {[-46, -16, 14, 44].map((dx, i) => (
        <g key={i} transform={`translate(${dx} ${Math.sin(t * 2.2 + i) * 1.5 + (i % 2) * 6})`}>
          <path d="M-14 0 L14 0 L10 7 L-10 7 Z" fill={hull} stroke={BOARD.ink} strokeWidth={1.5} />
          <path d="M-2 0 L-2 -20 M-2 -18 L9 -10 L-2 -6" fill={burn > 0.3 ? "#2A1F18" : FACTION.cao.color} stroke={BOARD.ink} strokeWidth={1.4} />
          {i < 3 && <path d="M14 3 L32 3" stroke="#444" strokeWidth={1.8} strokeDasharray="3 2" />}
          {burn > 0 && <Flame x={0} y={-6} s={0.55 + 0.45 * burn + 0.15 * Math.sin(t * 9 + i)} t={t + i} />}
        </g>
      ))}
    </g>
  );
}

/** Flickering flame (three tongues). */
export function Flame({ x, y, s = 1, t }: { x: number; y: number; s?: number; t: number }) {
  const f = (i: number) => 1 + 0.18 * Math.sin(t * 17 + i * 2.1) + 0.1 * Math.sin(t * 29 + i);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M-10 6 Q-14 -8 -4 ${-22 * f(0)} Q-2 -10 2 -6 Q6 ${-26 * f(1)} 8 -14 Q16 -4 10 6 Z`} fill={BOARD.fire} opacity={0.92} />
      <path d={`M-5 6 Q-7 -4 0 ${-14 * f(2)} Q6 -4 5 6 Z`} fill="#FFE07A" />
    </g>
  );
}

/** Small fire boat (Huang Gai's squadron), heading right; `lit` lights it. */
export function FireBoat({ x, y, a, lit, t, s = 1 }: { x: number; y: number; a: number; lit: number; t: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI}) scale(${s})`}>
      <path d="M-13 -5 L11 -5 L16 0 L11 5 L-13 5 Z" fill="#7A4A26" stroke={BOARD.ink} strokeWidth={1.4} />
      <path d="M-8 -4 L6 -4 L6 4 L-8 4 Z" fill="#C9A15C" />
      {lit > 0 && (
        <g transform={`rotate(${(-a * 180) / Math.PI})`}>
          <Flame x={0} y={-2} s={0.5 + lit * 0.6} t={t} />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- banner token
/**
 * Faction banner token: a round wooden base with the faction rim, a pole, and a swallow-tailed war banner carrying
 * one glyph (surname before 220, realm after). `k` drops it onto the board, `hop` (0..1) lifts it while it slides,
 * `swap` (0..1) turns the banner over to `glyph2`, `dim` greys it (defeat), `pulse` rings the base.
 */
export function BannerToken({
  x, y, s = 1, faction, glyph, glyph2, swap = 0, label, k = 1, hop = 0, dim = 0, pulse = 0, t, labelBelow = true,
}: {
  x: number; y: number; s?: number; faction: FactionId; glyph: string; glyph2?: string; swap?: number; label?: string; k?: number; hop?: number; dim?: number; pulse?: number; t: number; labelBelow?: boolean;
}) {
  if (k <= 0) return null;
  const F0 = FACTION[faction];
  const drop = (1 - ease(k, 0, 1, backOut)) * -120;
  const lift = hop * 16;
  const wave = Math.sin(t * 5.2) * 3;
  const flip = swap < 0.5 ? 1 - swap * 2 : swap * 2 - 1;
  const g = swap < 0.5 ? glyph : glyph2 ?? glyph;
  const sat = `saturate(${1 - dim * 0.8}) brightness(${1 - dim * 0.25})`;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: clamp01(k * 3) }}>
      <svg width={160} height={210} viewBox="-80 -180 160 210" style={{ position: "absolute", left: -80 * s, top: -180 * s, width: 160 * s, height: 210 * s, overflow: "visible", filter: sat }}>
        <ellipse cx={4} cy={6} rx={30 - lift * 0.4} ry={10 - lift * 0.15} fill="#000" opacity={0.4 - lift * 0.01} />
        {pulse > 0 && <ellipse cx={0} cy={0} rx={30 + pulse * 40} ry={11 + pulse * 14} fill="none" stroke={F0.color} strokeWidth={4 * (1 - pulse)} opacity={1 - pulse} />}
        <g transform={`translate(0 ${drop - lift})`}>
          {/* base: wooden puck with faction rim */}
          <ellipse cx={0} cy={2} rx={28} ry={11} fill="#5C3A1E" />
          <rect x={-28} y={-6} width={56} height={8} fill="#7A5230" />
          <ellipse cx={0} cy={-6} rx={28} ry={11} fill={F0.color} stroke={BOARD.ink} strokeWidth={2} />
          <ellipse cx={0} cy={-6} rx={19} ry={7} fill={F0.dark} />
          {/* pole */}
          <rect x={-2.5} y={-150} width={5} height={146} fill="#3B2615" />
          <circle cx={0} cy={-154} r={5} fill={BOARD.gold} stroke={BOARD.ink} strokeWidth={1.5} />
          {/* banner */}
          <g transform={`translate(3 -146) scale(${Math.max(0.04, flip)} 1)`}>
            <path
              d={`M0 0 L58 ${wave * 0.3} L58 ${92 + wave} L46 ${80 + wave} L34 ${92 + wave * 0.6} L22 ${80 + wave * 0.4} L0 ${86} Z`}
              fill={F0.color}
              stroke={BOARD.ink}
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
            <path d={`M4 4 L54 ${4 + wave * 0.3} L54 ${14 + wave * 0.35} L4 14 Z`} fill={F0.dark} />
            <text x={28} y={58} textAnchor="middle" fontFamily={FONT.han} fontWeight={700} fontSize={42} fill={BOARD.paper} stroke={F0.dark} strokeWidth={1.2} paintOrder="stroke">
              {g}
            </text>
          </g>
        </g>
      </svg>
      {label && (
        <div style={{ position: "absolute", left: 0, top: labelBelow ? 18 * s : -200 * s, transform: "translateX(-50%)", whiteSpace: "nowrap", fontFamily: FONT.ui, fontWeight: 700, fontSize: 26 * s, lineHeight: 1.25, color: BOARD.paper, background: F0.dark, border: `2px solid ${BOARD.gold}`, borderRadius: 8, padding: `${2 * s}px ${12 * s}px ${4 * s}px`, boxShadow: "0 4px 10px rgba(0,0,0,0.45)", filter: sat }}>
          {label}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- roads + rope
/** March road (screen px) drawn to p: dark casing, faction dashes, chevrons pointing the way. */
export function MarchRoad({ pts, p, faction, op = 1, dashed = false }: { pts: P2[]; p: number; faction: FactionId; op?: number; dashed?: boolean }) {
  if (p <= 0 || op <= 0 || pts.length < 2) return null;
  const part = partial(pts, clamp01(p));
  const F0 = FACTION[faction];
  const d = lineD(part);
  const chevrons: React.ReactNode[] = [];
  for (let i = 1; i < part.length; i += 6) {
    const a = part[i - 1], b = part[i];
    const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    chevrons.push(<path key={i} d="M-6 -7 L4 0 L-6 7" transform={`translate(${b[0]} ${b[1]}) rotate(${ang})`} fill="none" stroke={BOARD.paper} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />);
  }
  return (
    <g opacity={op}>
      <path d={d} fill="none" stroke={BOARD.ink} strokeWidth={13} strokeOpacity={0.55} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={F0.color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? "14 10" : undefined} />
      {chevrons}
    </g>
  );
}

/**
 * Alliance rope between two screen points: two twisted strands (gold + the second ally's colour) sagging slightly,
 * drawn out from both ends to p; a seal "盟" stamps in the middle. `snap` (0..1) breaks it in the middle.
 */
export function AllianceRope({ a, b, p, t, seal, snap = 0, colors }: { a: P2; b: P2; p: number; t: number; seal: number; snap?: number; colors: [string, string] }) {
  if (p <= 0) return null;
  const n = 64, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
  const strand = (ph: number) => {
    const pts: P2[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const sag = Math.sin(u * Math.PI) * L * 0.12;
      const tw = Math.sin(u * L * 0.11 + ph + t * 3) * 3.5;
      pts.push([a[0] + (b[0] - a[0]) * u + nx * (sag + tw), a[1] + (b[1] - a[1]) * u + ny * (sag + tw)]);
    }
    return pts;
  };
  const half = clamp01(p) * 0.5;
  const cut = 0.5 - snap * 0.12;
  const draw = (pts: P2[]) => {
    const left = pts.slice(0, Math.round(n * Math.min(half, cut)) + 1);
    const right = pts.slice(Math.round(n * Math.max(1 - half, 1 - cut)));
    return [lineD(left), lineD(right)];
  };
  const s1 = draw(strand(0)), s2 = draw(strand(Math.PI));
  const mid = strand(0)[n / 2];
  const sk = ease(seal, 0, 1, backOut);
  return (
    <g opacity={1 - snap * 0.35}>
      {[...s1, ...s2].map((d, i) => (
        <path key={`c${i}`} d={d} fill="none" stroke={BOARD.ink} strokeWidth={8} strokeOpacity={0.6} strokeLinecap="round" />
      ))}
      {s1.map((d, i) => <path key={`a${i}`} d={d} fill="none" stroke={colors[0]} strokeWidth={4.5} strokeLinecap="round" />)}
      {s2.map((d, i) => <path key={`b${i}`} d={d} fill="none" stroke={colors[1]} strokeWidth={4.5} strokeLinecap="round" />)}
      {sk > 0 && snap < 1 && (
        <g transform={`translate(${mid[0]} ${mid[1]}) scale(${lerp(1.9, 1, clamp01(sk)) * (1 - snap)}) rotate(-6)`} opacity={clamp01(sk * 1.5) * (1 - snap)}>
          <rect x={-30} y={-30} width={60} height={60} rx={6} fill={BOARD.paper} stroke={BOARD.lacquer} strokeWidth={5} />
          <text y={15} textAnchor="middle" fontFamily={FONT.han} fontWeight={700} fontSize={42} fill={BOARD.lacquer}>
            盟
          </text>
        </g>
      )}
      {snap > 0 && (
        <g transform={`translate(${mid[0]} ${mid[1]})`} opacity={1 - ease(snap, 0.6, 1)}>
          {Array.from({ length: 8 }, (_, i) => {
            const ang = (i / 8) * Math.PI * 2 + 0.3;
            const r0 = 10 + snap * 30, r1 = 22 + snap * 46;
            return <line key={i} x1={Math.cos(ang) * r0} y1={Math.sin(ang) * r0} x2={Math.cos(ang) * r1} y2={Math.sin(ang) * r1} stroke={BOARD.gold} strokeWidth={4} strokeLinecap="round" />;
          })}
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- battle badge
/**
 * Battle badge: a starburst with crossed swords pops at the site; two counter plates count each side's strength up
 * (left/right, faction-coloured) and a ratio chip lands; `fire` (0..1) ignites the badge.
 */
export function BattleBadge({
  x, y, k, fire, t, left, right, ratio, count, s = 1,
}: {
  x: number; y: number; k: number; fire: number; t: number; left: { n: number; label: string; faction: FactionId }; right: { n: number; label: string; faction: FactionId }; ratio: { text: string; k: number }; count: number; s?: number;
}) {
  if (k <= 0) return null;
  const z = ease(k, 0, 1, backOut) * s;
  const fmt = (v: number) => Math.round(v / 1000) * 1000;
  const plate = (side: -1 | 1, v: { n: number; label: string; faction: FactionId }) => (
    <div style={{ position: "absolute", top: -26, [side < 0 ? "right" : "left"]: 78, transform: `translateX(${(1 - clamp01(count * 3)) * side * -30}px)`, opacity: clamp01(count * 3), background: FACTION[v.faction].dark, border: `3px solid ${BOARD.gold}`, borderRadius: 10, padding: "4px 14px 6px", textAlign: "center", boxShadow: "0 6px 16px rgba(0,0,0,0.5)", whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: 40, lineHeight: 1.05, color: BOARD.paper, fontVariantNumeric: "tabular-nums" }}>{fmt(v.n * clamp01(count)).toLocaleString("en-US")}</div>
      <div style={{ fontFamily: FONT.ui, fontSize: 21, color: FACTION[v.faction].light, lineHeight: 1.2 }}>{v.label}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
      <div style={{ position: "absolute", left: 0, top: 0, transform: `scale(${z})`, transformOrigin: "0 0" }}>
        <svg width={200} height={200} viewBox="-100 -100 200 200" style={{ position: "absolute", left: -100, top: -100, overflow: "visible" }}>
          {fire > 0 && (
            <g opacity={fire}>
              <circle r={70 + 8 * Math.sin(t * 7)} fill={BOARD.fire} opacity={0.28} />
              {Array.from({ length: 7 }, (_, i) => {
                const a = (i / 7) * Math.PI * 2 + t * 0.6;
                return <Flame key={i} x={Math.cos(a) * 52} y={Math.sin(a) * 40 - 6} s={0.9 + 0.3 * Math.sin(t * 5 + i)} t={t + i * 0.37} />;
              })}
            </g>
          )}
          <path
            d={Array.from({ length: 24 }, (_, i) => {
              const a = (i / 24) * Math.PI * 2, r = i % 2 ? 30 : 50 + 4 * rand(i);
              return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
            }).join("") + "Z"}
            fill={fire > 0.5 ? "#FFD25A" : BOARD.paper}
            stroke={BOARD.lacquer}
            strokeWidth={4}
          />
          <g stroke={BOARD.ink} strokeWidth={2} strokeLinejoin="round">
            <g transform="rotate(45)">
              <rect x={-3.5} y={-32} width={7} height={46} fill="#D8DEE6" />
              <rect x={-11} y={12} width={22} height={5} fill={BOARD.gold} />
              <rect x={-3} y={17} width={6} height={12} fill="#5C3A1E" />
            </g>
            <g transform="rotate(-45)">
              <rect x={-3.5} y={-32} width={7} height={46} fill="#D8DEE6" />
              <rect x={-11} y={12} width={22} height={5} fill={BOARD.gold} />
              <rect x={-3} y={17} width={6} height={12} fill="#5C3A1E" />
            </g>
          </g>
        </svg>
        {plate(-1, left)}
        {plate(1, right)}
        {ratio.k > 0 && (
          <div style={{ position: "absolute", left: 0, top: 64, transform: `translateX(-50%) scale(${lerp(1.7, 1, ease(ratio.k, 0, 1, backOut))}) rotate(-3deg)`, opacity: clamp01(ratio.k * 2), whiteSpace: "nowrap", fontFamily: FONT.ui, fontWeight: 700, fontSize: 32, color: BOARD.paper, background: BOARD.lacquer, border: `3px solid ${BOARD.gold}`, borderRadius: 8, padding: "2px 16px 4px", boxShadow: "0 6px 14px rgba(0,0,0,0.45)" }}>
            {ratio.text}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- HUD
export type ScoreRow = { faction: FactionId; glyph: string; name: string; tiles: number; troops?: string; troopsLost?: number; hot?: number };
/**
 * Game-score panel: one row per faction with banner chip, name, live tile count and a bar (out of `total`), an
 * optional troop line; `hot` (0..1) flashes a row when its name is spoken or its count changes.
 */
export function ScorePanel({ x, y, w, rows, total, k, title, size = 1 }: { x: number; y: number; w: number; rows: ScoreRow[]; total: number; k: number; title: string; size?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp01(k * 1.5), transform: `translateX(${(1 - ease(k, 0, 1, easeOut)) * -40}px)`, background: "linear-gradient(180deg, rgba(48,26,16,0.95), rgba(28,15,9,0.95))", border: `3px solid ${BOARD.gold}`, borderRadius: 14, boxShadow: "0 12px 30px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(0,0,0,0.6)", padding: `${10 * size}px ${16 * size}px ${12 * size}px` }}>
      <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 24 * size, letterSpacing: 1, color: BOARD.gold, lineHeight: 1.3, borderBottom: `2px solid rgba(224,177,74,0.4)`, paddingBottom: 4 * size, marginBottom: 4 * size }}>{title}</div>
      {rows.map((r) => {
        const F0 = FACTION[r.faction];
        const hot = r.hot ?? 0;
        return (
          <div key={r.faction} style={{ display: "flex", alignItems: "center", gap: 12 * size, padding: `${6 * size}px ${6 * size}px`, borderRadius: 8, background: `rgba(255,220,140,${0.16 * hot})`, boxShadow: hot > 0 ? `0 0 0 ${2 * hot}px ${F0.color}` : undefined }}>
            <div style={{ flex: "none", width: 46 * size, height: 54 * size, background: F0.color, border: `2px solid ${BOARD.ink}`, clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)", display: "flex", justifyContent: "center", paddingTop: 2 * size, fontFamily: FONT.han, fontWeight: 700, fontSize: 32 * size, color: BOARD.paper, lineHeight: 1.25 }}>{r.glyph}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 28 * size, color: BOARD.paper, lineHeight: 1.25, whiteSpace: "nowrap" }}>{r.name}</div>
                <div style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: 30 * size, color: F0.light, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>
                  {r.tiles}
                  <span style={{ fontFamily: FONT.ui, fontWeight: 400, fontSize: 18 * size, color: BOARD.paperDk, marginLeft: 4 }}>tiles</span>
                </div>
              </div>
              <div style={{ height: 9 * size, marginTop: 3 * size, background: "rgba(255,255,255,0.12)", borderRadius: 5, overflow: "hidden" }}>
                <div style={{ width: `${(100 * r.tiles) / total}%`, height: "100%", background: `linear-gradient(90deg, ${F0.dark}, ${F0.color})` }} />
              </div>
              {r.troops && (
                <div style={{ position: "relative", display: "inline-block", marginTop: 3 * size, fontFamily: FONT.ui, fontSize: 21 * size, color: (r.troopsLost ?? 0) > 0.5 ? "#FF9C7A" : BOARD.paperDk, lineHeight: 1.25, whiteSpace: "nowrap" }}>
                  {r.troops}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Lacquer year plaque: big CE year, BE under it, a short era/season line. */
export function YearPlaque({ x, y, w, ce, be, era, k, bump = 0, size = 1 }: { x: number; y: number; w: number; ce: string; be: string; era: string; k: number; bump?: number; size?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp01(k * 1.5), transform: `scale(${1 + bump * 0.06})`, transformOrigin: "0 0", background: `linear-gradient(160deg, ${BOARD.lacquer}, ${BOARD.lacquerDk})`, border: `3px solid ${BOARD.gold}`, outline: `2px solid ${BOARD.lacquerDk}`, borderRadius: 12, padding: `${8 * size}px ${18 * size}px ${10 * size}px`, boxShadow: "0 12px 26px rgba(0,0,0,0.5)" }}>
      <div style={{ fontFamily: FONT.num, fontWeight: 700, fontSize: 62 * size, lineHeight: 1.05, color: BOARD.paper, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{ce}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginTop: 2 * size }}>
        <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 23 * size, color: BOARD.gold, whiteSpace: "nowrap" }}>{era}</div>
        <div style={{ fontFamily: FONT.num, fontSize: 22 * size, color: BOARD.paperDk, whiteSpace: "nowrap" }}>{be}</div>
      </div>
    </div>
  );
}

/** Small screen label plaque for a place. */
export function PlaceTag({ x, y, label, sub, k = 1, size = 24, dy = 0, tone = "paper" }: { x: number; y: number; label: string; sub?: string; k?: number; size?: number; dy?: number; tone?: "paper" | "dark" }) {
  if (k <= 0) return null;
  const dark = tone === "dark";
  return (
    <div style={{ position: "absolute", left: x, top: y + dy, transform: `translate(-50%, -50%) scale(${lerp(0.85, 1, k)})`, opacity: k, whiteSpace: "nowrap", textAlign: "center", fontFamily: FONT.ui, fontWeight: 700, fontSize: size, lineHeight: 1.2, color: dark ? BOARD.paper : BOARD.ink, background: dark ? "rgba(29,23,18,0.86)" : "rgba(245,234,208,0.92)", border: `2px solid ${dark ? BOARD.gold : BOARD.ink}`, borderRadius: 6, padding: `1px ${size * 0.4}px 3px`, boxShadow: "0 3px 8px rgba(0,0,0,0.35)" }}>
      {label}
      {sub && <div style={{ fontWeight: 400, fontSize: size * 0.68, opacity: 0.85 }}>{sub}</div>}
    </div>
  );
}

/** Honesty tag ("Illustration; based on available evidence"). */
export function Note({ x, y, text, op, size = 20, anchor = "left" }: { x: number; y: number; text: string; op: number; size?: number; anchor?: "left" | "center" | "right" }) {
  if (op <= 0) return null;
  const tx = anchor === "center" ? "-50%" : anchor === "right" ? "-100%" : "0";
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translateX(${tx})`, opacity: op, whiteSpace: "nowrap", fontFamily: FONT.body, fontSize: size, color: BOARD.paperDk, background: "rgba(20,12,8,0.7)", border: "1.5px dashed rgba(224,177,74,0.7)", borderRadius: 6, padding: "2px 10px 4px" }}>
      {text}
    </div>
  );
}

// ---------------------------------------------------------------- captions
export type Cap = { a: number; b: number; text: string; hl?: [word: string, at: number, faction?: FactionId][] };

/** Dialogue-box caption (lacquer card, gold rim); cue words light up in their faction colour with an underline. */
export function Caption({ caps, t, W, bottom, size, maxW }: { caps: Cap[]; t: number; W: number; bottom: number; size: number; maxW: number }) {
  return (
    <>
      {caps.map((c) => {
        const op = Math.min(ease(t, c.a, c.a + 0.2), 1 - ease(t, c.b - 0.16, c.b));
        if (op <= 0) return null;
        const parts = c.text.split(" ").map((phrase, pi) => {
          const bits: React.ReactNode[] = [];
          let rest = phrase;
          for (const [w, at, fac] of c.hl ?? []) {
            const i = rest.indexOf(w);
            if (i < 0) continue;
            if (i > 0) bits.push(rest.slice(0, i));
            const k = ease(t, at, at + 0.22);
            const col = fac ? FACTION[fac].light : "#FFD66B";
            bits.push(
              <span key={w} style={{ position: "relative", display: "inline-block", color: k > 0.5 ? col : BOARD.paper, transform: `scale(${1 + 0.08 * Math.sin(clamp01(k) * Math.PI)})` }}>
                {w}
                <span style={{ position: "absolute", left: 0, bottom: "0.04em", height: "0.11em", width: `${k * 100}%`, background: fac ? FACTION[fac].color : BOARD.gold, borderRadius: 4 }} />
              </span>,
            );
            rest = rest.slice(i + w.length);
          }
          if (rest) bits.push(rest);
          return (
            <span key={pi} style={{ display: "inline-block", whiteSpace: "nowrap", marginRight: "0.3em" }}>
              {bits}
            </span>
          );
        });
        return (
          <div key={c.a} style={{ position: "absolute", left: (W - maxW) / 2, width: maxW, bottom, display: "flex", justifyContent: "center", opacity: op }}>
            <div style={{ transform: `translateY(${(1 - ease(t, c.a, c.a + 0.28, easeOut)) * 14}px)`, background: "linear-gradient(180deg, rgba(40,20,12,0.96), rgba(22,11,7,0.96))", border: `3px solid ${BOARD.gold}`, borderRadius: 14, padding: `${size * 0.16}px ${size * 0.6}px ${size * 0.26}px ${size * 0.9}px`, fontFamily: FONT.body, fontWeight: 600, fontSize: size, lineHeight: 1.4, color: BOARD.paper, textAlign: "center", boxShadow: "0 10px 26px rgba(0,0,0,0.5), inset 0 0 0 2px rgba(0,0,0,0.5)" }}>
              {parts}
            </div>
          </div>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- hook / chapter / recap
/** Hook plaque: the question types onto a lacquer plaque, then a gold answer ribbon slams under it. */
export function HookPlaque({ t, a, answerAt, out, q, answer, W, top, size }: { t: number; a: number; answerAt: number; out: number; q: string; answer: string; W: number; top: number; size: number }) {
  const op = 1 - ease(t, out - 0.35, out);
  if (t < a || op <= 0) return null;
  const k = ease(t, a, a + 0.4, backOut);
  const st = ease(t, answerAt, answerAt + 0.3, backOut);
  return (
    <div style={{ position: "absolute", left: 0, width: W, top, textAlign: "center", opacity: op }}>
      <div style={{ display: "inline-block", transform: `scale(${lerp(0.7, 1, clamp01(k))})`, background: `linear-gradient(160deg, ${BOARD.lacquer}, ${BOARD.lacquerDk})`, border: `4px solid ${BOARD.gold}`, outline: `3px solid ${BOARD.lacquerDk}`, borderRadius: 18, padding: `${size * 0.12}px ${size * 0.5}px ${size * 0.2}px`, boxShadow: "0 20px 40px rgba(0,0,0,0.55)", fontFamily: FONT.title, fontSize: size, lineHeight: 1.6, color: BOARD.paper, whiteSpace: "nowrap" }}>
        {typed(q, ease(t, a + 0.1, a + 1.2, (x) => x))}
      </div>
      {st > 0 && (
        <div style={{ marginTop: size * 0.2, display: "table", marginLeft: "auto", marginRight: "auto", transform: `rotate(-2deg) scale(${lerp(1.8, 1, clamp01(st))})`, opacity: clamp01(st * 1.4), background: BOARD.gold, border: `3px solid ${BOARD.ink}`, borderRadius: 10, padding: `${size * 0.02}px ${size * 0.34}px ${size * 0.08}px`, fontFamily: FONT.ui, fontWeight: 700, fontSize: size * 0.6, color: BOARD.ink, boxShadow: "0 10px 20px rgba(0,0,0,0.45)" }}>
          {answer}
        </div>
      )}
    </div>
  );
}

/**
 * Long-form chapter card (doubles as the Short's re-hook): two lacquer palace doors slide shut over the board, the
 * re-hook line, chapter number and title on a gold medallion, the era, and a banner-flag stepper (done, now, next);
 * the doors slide open again at b.
 */
export function ChapterCard({ t, a, b, W, H, portrait, rehook, no, title, era, chapters, current }: { t: number; a: number; b: number; W: number; H: number; portrait: boolean; rehook: string; no: string; title: string; era: string; chapters: string[]; current: number }) {
  const close = ease(t, a, a + 0.5, easeOut), open = ease(t, b - 0.5, b);
  const d = close * (1 - open);
  if (d <= 0) return null;
  const k = (dt: number) => ease(t, a + dt, a + dt + 0.35) * (1 - ease(t, b - 0.6, b - 0.35));
  const s = portrait ? 1 : 0.86;
  const door = (side: -1 | 1) => (
    <div style={{ position: "absolute", top: 0, height: H, width: W / 2 + 2, [side < 0 ? "left" : "right"]: 0, transform: `translateX(${(1 - d) * side * (W / 2 + 4)}px)`, background: `linear-gradient(${side < 0 ? 90 : 270}deg, ${BOARD.lacquerDk}, ${BOARD.lacquer} 70%, #A42A20)`, boxShadow: "0 0 40px rgba(0,0,0,0.6)" }}>
      <div style={{ position: "absolute", inset: 26, border: `4px solid ${BOARD.gold}`, borderRadius: 6 }} />
      <div style={{ position: "absolute", inset: 40, border: `1.5px solid ${BOARD.goldDk}`, borderRadius: 4 }} />
      {Array.from({ length: 5 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => (
          <div key={`${r}-${c}`} style={{ position: "absolute", width: 14, height: 14, borderRadius: 7, background: BOARD.gold, boxShadow: "inset -2px -2px 0 rgba(0,0,0,0.35)", top: `${14 + r * 18}%`, [side < 0 ? "left" : "right"]: `${14 + c * 20}%`, opacity: 0.75 }} />
        )),
      )}
    </div>
  );
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {door(-1)}
      {door(1)}
      <div style={{ position: "absolute", left: 0, width: W, top: H * (portrait ? 0.13 : 0.1), textAlign: "center", opacity: k(0.25), fontFamily: FONT.ui, fontWeight: 700, fontSize: 50 * s, color: BOARD.gold, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>{rehook}</div>
      <div style={{ position: "absolute", left: "50%", top: H * (portrait ? 0.42 : 0.47), transform: `translate(-50%, -50%) scale(${lerp(0.6, 1, ease(k(0.35), 0, 1, backOut))})`, opacity: k(0.35), width: (portrait ? 860 : 860) * s, padding: `${30 * s}px 0 ${36 * s}px`, textAlign: "center", background: "radial-gradient(circle at 50% 40%, #FBEFD2, #E9D3A2)", border: `5px solid ${BOARD.gold}`, outline: `3px solid ${BOARD.ink}`, borderRadius: 26, boxShadow: "0 24px 50px rgba(0,0,0,0.6)" }}>
        <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 40 * s, color: BOARD.lacquer, lineHeight: 1.2 }}>{no}</div>
        <div style={{ fontFamily: FONT.title, fontSize: 112 * s, lineHeight: 1.55, color: BOARD.ink }}>{title}</div>
        <div style={{ display: "inline-block", fontFamily: FONT.num, fontWeight: 700, fontSize: 38 * s, color: BOARD.ink, borderTop: `3px solid ${BOARD.lacquer}`, paddingTop: 6 }}>{era}</div>
      </div>
      <div style={{ position: "absolute", left: portrait ? 50 : W * 0.15, right: portrait ? 50 : W * 0.15, top: H * (portrait ? 0.66 : 0.76), display: "flex", justifyContent: "space-between", opacity: k(0.55) }}>
        {chapters.map((c, i) => {
          const state = i < current ? "done" : i === current ? "now" : "next";
          return (
            <div key={c} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
              {i > 0 && <div style={{ position: "absolute", top: 30, right: "50%", width: "100%", height: 4, background: i <= current ? BOARD.gold : "rgba(224,177,74,0.3)" }} />}
              <div style={{ position: "relative", width: 40, height: 52, background: state === "next" ? "rgba(245,234,208,0.25)" : state === "now" ? BOARD.gold : BOARD.paper, border: `3px solid ${BOARD.ink}`, clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)", transform: state === "now" ? `scale(${1.15 + 0.06 * Math.sin(t * 6)})` : undefined }} />
              <div style={{ marginTop: 10, fontFamily: FONT.ui, fontWeight: state === "now" ? 700 : 400, fontSize: portrait ? 26 : 24, color: state === "next" ? "rgba(245,234,208,0.6)" : BOARD.paper, whiteSpace: "nowrap" }}>{c}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type RecapRow = { kind: "army" | "rope" | "three"; text: string; at: number };
/** Recap card: "Summary" header and one row per lesson with its board icon and a tick that inks in. */
export function RecapCard({ t, a, W, H, portrait, title, rows, foot }: { t: number; a: number; W: number; H: number; portrait: boolean; title: string; rows: RecapRow[]; foot: string }) {
  const k = ease(t, a, a + 0.45, easeOut);
  if (k <= 0) return null;
  const w = portrait ? W - 100 : 1040;
  return (
    <div style={{ position: "absolute", left: (W - w) / 2, top: portrait ? H * 0.22 : H * 0.11, width: w, opacity: k, transform: `translateY(${(1 - k) * 40}px)`, background: "linear-gradient(180deg, #FBF0D6, #EBD6A8)", border: `4px solid ${BOARD.gold}`, outline: `3px solid ${BOARD.lacquerDk}`, borderRadius: 18, padding: portrait ? "30px 40px 28px" : "24px 46px 24px", boxShadow: "0 24px 50px rgba(0,0,0,0.6)" }}>
      <div style={{ fontFamily: FONT.title, fontSize: portrait ? 70 : 60, color: BOARD.lacquer, lineHeight: 1.5 }}>{title}</div>
      {rows.map((r) => {
        const rk = clamp01(ease(t, r.at, r.at + 0.35, backOut));
        return (
          <div key={r.text} style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 12, opacity: rk, transform: `translateX(${(1 - rk) * -24}px)` }}>
            <svg width={72} height={58} viewBox="0 0 72 58" style={{ flex: "none" }}>
              {r.kind === "army" && (
                <>
                  <path d="M10 50 L10 8 L40 8 L40 34 L25 28 L10 34" fill={FACTION.cao.color} stroke={BOARD.ink} strokeWidth={2.5} />
                  <path d="M44 52 Q50 40 58 46 Q62 30 66 50 Z" fill={BOARD.fire} />
                </>
              )}
              {r.kind === "rope" && (
                <>
                  <path d="M6 30 Q36 8 66 30" fill="none" stroke={FACTION.sun.color} strokeWidth={5} />
                  <path d="M6 30 Q36 20 66 30" fill="none" stroke={FACTION.liu.color} strokeWidth={5} />
                  <rect x={25} y={14} width={22} height={22} rx={3} fill={BOARD.paper} stroke={BOARD.lacquer} strokeWidth={3} />
                </>
              )}
              {r.kind === "three" &&
                (["cao", "liu", "sun"] as FactionId[]).map((f, i) => (
                  <path key={f} d={`M${6 + i * 22} 52 L${6 + i * 22} 8 L${24 + i * 22} 8 L${24 + i * 22} 34 L${15 + i * 22} 29 L${6 + i * 22} 34`} fill={FACTION[f].color} stroke={BOARD.ink} strokeWidth={2.2} />
                ))}
            </svg>
            <div style={{ flex: 1, fontFamily: FONT.body, fontWeight: 600, fontSize: portrait ? 38 : 34, lineHeight: 1.35, color: BOARD.ink }}>{r.text}</div>
            <svg width={44} height={44} style={{ flex: "none" }}>
              <path d="M8 24 L19 34 L38 10" fill="none" stroke={BOARD.lacquer} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${ease(t, r.at + 0.2, r.at + 0.5)} 1`} />
            </svg>
          </div>
        );
      })}
      <div style={{ marginTop: 18, paddingTop: 12, borderTop: `2px dashed ${BOARD.goldDk}`, fontFamily: FONT.body, fontSize: portrait ? 27 : 24, color: "#5A4630", opacity: ease(t, a + 1.4, a + 1.8) }}>{foot}</div>
    </div>
  );
}
