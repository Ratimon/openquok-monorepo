// m50 Why-on-the-Map chrome (Why-on-the-Map diorama): the question title box, numbered reason markers that drop on the spoken
// place, a live ruler (straight or along a path) whose counter runs while it draws, stat cards with a source line, the
// reason checklist that fills slot by slot during the video and slams in as "N reasons summary" at the end, captions with
// highlighted words, and the long-form pieces (chapter card, re-hook card). Screen px everywhere; text is measured
// with the loaded fonts so cards fit their words.
import type { ReactNode } from "react";
import { backOut, clamp01, cumLen, easeOut, lerp, lineD, partial, type P2 } from "./core";
import { F } from "./fonts";
import { useClean } from "./clean";

export const WHY = {
  sea: "#0E1B2E",
  seaDeep: "#08111E",
  seaLine: "#24476B",
  seaText: "#86AED3",
  land: "#E9DCBC",
  landShade: "#D6C39A",
  landEdge: "#B79C6C",
  coast: "#3A2E20",
  river: "#3F86C4",
  riverLit: "#A8DBF7",
  ink: "#211A12",
  inkSoft: "#6B5A42",
  paper: "#FFF8E8",
  amber: "#F2A93B",
  red: "#E4572E",
  blue: "#2E9BD6",
  gold: "#E8B53A",
  black: "#0B0B0C",
  green: "#53B36A",
} as const;

/** Reason colours, in order. */
export const REASON = [WHY.red, WHY.blue, WHY.gold];

export const HEAD = F("Inter");
export const BODY = F("IBM Plex Sans");
export const NUM = F("Barlow Condensed");

let measureCtx: CanvasRenderingContext2D | null = null;
/** Advance of `s` in px with the real (loaded) font. */
export function textW(s: string, size: number, family = HEAD, weight = 700) {
  measureCtx ??= document.createElement("canvas").getContext("2d");
  if (!measureCtx) return s.length * size * 0.6;
  measureCtx.font = `${weight} ${size}px ${family}`;
  return measureCtx.measureText(s).width;
}

/** Map lettering with a halo; constant screen size. */
export function Label({ x, y, text, size = 30, weight = 700, fill = WHY.ink, halo = WHY.paper, haloW = 7, spacing = 0, op = 1, anchor = "middle", family = HEAD }: { x: number; y: number; text: string; size?: number; weight?: number; fill?: string; halo?: string; haloW?: number; spacing?: number; op?: number; anchor?: "start" | "middle" | "end"; family?: string }) {
  if (op <= 0.01) return null;
  return (
    <text x={x} y={y} fontFamily={family} fontSize={size} fontWeight={weight} fill={fill} stroke={halo} strokeWidth={haloW} strokeLinejoin="round" letterSpacing={spacing} textAnchor={anchor} opacity={op} style={{ paintOrder: "stroke" }}>
      {text}
    </text>
  );
}

/** Highlighted text: **word** spans take the accent colour. */
function Rich({ text, accent }: { text: string; accent: string }) {
  return (
    <>
      {text.split("**").map((part, i) => (
        <tspan key={i} fill={i % 2 ? accent : undefined}>
          {part}
        </tspan>
      ))}
    </>
  );
}
const plain = (s: string) => s.replaceAll("**", "");

// ---------------------------------------------------------------- reason marker
/** Numbered reason marker whose tip touches (x, y): falls from above, bounces, rings, then keeps a slow pulse. */
export function ReasonMarker({ x, y, n, p, t, color, r = 34 }: { x: number; y: number; n: number; p: number; t: number; color: string; r?: number }) {
  if (p <= 0) return null;
  const fall = clamp01(p / 0.4);
  const dy = -(1 - easeOut(fall)) * 260;
  const k = fall < 1 ? 1 : backOut(clamp01((p - 0.4) / 0.6)) * 0.12 + 0.88;
  const ring = clamp01((p - 0.4) / 0.6);
  const pulse = (t * 0.8) % 1;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r * 0.9} ry={r * 0.3} fill="#000" opacity={0.3 * fall} />
      {ring > 0 && ring < 1 && <ellipse cx={x} cy={y} rx={r * (1 + 3 * ring)} ry={r * (0.35 + 1.1 * ring)} fill="none" stroke={color} strokeWidth={5} opacity={1 - ring} />}
      {p >= 1 && <ellipse cx={x} cy={y} rx={r * (0.9 + 1.6 * pulse)} ry={r * (0.32 + 0.55 * pulse)} fill="none" stroke={WHY.paper} strokeWidth={3} opacity={0.7 * (1 - pulse)} />}
      <g transform={`translate(${x} ${y + dy}) scale(${k.toFixed(3)})`} opacity={Math.min(1, fall * 3)}>
        <path d={`M0 0L${-r * 0.42} ${-r * 1.35}H${r * 0.42}Z`} fill={WHY.ink} />
        <circle cx={0} cy={-r * 2.2} r={r + 5} fill={WHY.paper} stroke={WHY.ink} strokeWidth={4} />
        <circle cx={0} cy={-r * 2.2} r={r - 2} fill={color} />
        <text x={0} y={-r * 2.2 + r * 0.42} fontFamily={NUM} fontSize={r * 1.25} fontWeight={700} fill={WHY.paper} textAnchor="middle" stroke={WHY.ink} strokeWidth={3} style={{ paintOrder: "stroke" }}>
          {n}
        </text>
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- live ruler
/**
 * Measuring tape along screen points `pts` (2 points = straight). It draws to fraction p with ticks every `tick` px
 * and a counter card at the head that runs 0 -> `total` (a number the scene computed from the data). `unit` follows
 * the number, `sub` sits under it.
 */
export function Ruler({ pts, p, total, unit = "km", sub, color = WHY.amber, decimals = 0, size = 44, cardAt, tick = 26, k = 1 }: { pts: P2[]; p: number; total: number; unit?: string; sub?: string; color?: string; decimals?: number; size?: number; cardAt?: P2; tick?: number; k?: number }) {
  if (p <= 0 || k <= 0 || pts.length < 2) return null;
  const cum = cumLen(pts);
  const drawn = partial(pts, p, cum);
  const L = cum[cum.length - 1] * clamp01(p);
  const head = drawn[drawn.length - 1];
  const ticks: ReactNode[] = [];
  for (let d = 0, i = 0; d <= L; d += tick, i++) {
    let j = 1;
    while (j < pts.length - 1 && cum[j] < d) j++;
    const u = (d - cum[j - 1]) / Math.max(1e-6, cum[j] - cum[j - 1]);
    const a = pts[j - 1], b = pts[j];
    const px = lerp(a[0], b[0], u), py = lerp(a[1], b[1], u);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
    const len = i % 5 === 0 ? 14 : 7;
    ticks.push(<path key={i} d={`M${px} ${py}L${px + Math.cos(ang) * len} ${py + Math.sin(ang) * len}`} stroke={WHY.ink} strokeWidth={2.4} />);
  }
  const val = (total * clamp01(p)).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const label = `${val} ${unit}`;
  const c = cardAt ?? head;
  const w = Math.max(textW(label, size, NUM), sub ? textW(sub, size * 0.5, BODY, 400) : 0) + 44;
  const h = size * 1.3 + (sub ? size * 0.68 : 0) + 14;
  return (
    <g opacity={k}>
      <path d={lineD(drawn)} fill="none" stroke={WHY.ink} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
      <path d={lineD(drawn)} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      {ticks}
      <circle cx={pts[0][0]} cy={pts[0][1]} r={9} fill={WHY.paper} stroke={WHY.ink} strokeWidth={3.5} />
      <circle cx={head[0]} cy={head[1]} r={10} fill={color} stroke={WHY.ink} strokeWidth={3.5} />
      <g transform={`translate(${c[0]} ${c[1]})`}>
        <rect x={-w / 2 + 5} y={-h / 2 + 7} width={w} height={h} rx={14} fill="#000" opacity={0.35} />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill={WHY.black} stroke={color} strokeWidth={4} />
        <text x={0} y={-h / 2 + 8 + size * 1.0} fontFamily={NUM} fontSize={size} fontWeight={700} fill={WHY.paper} textAnchor="middle">
          {label}
        </text>
        {sub && (
          <text x={0} y={-h / 2 + 8 + size * 1.25 + size * 0.5} fontFamily={BODY} fontSize={size * 0.5} fill={color} textAnchor="middle">
            {sub}
          </text>
        )}
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- stat card
/** Stat card: a big number line, a subtitle line, a source line; pops from its left edge. */
export function StatCard({ x, y, big, line, source, k, color = WHY.amber, size = 64, icon }: { x: number; y: number; big: string; line: string; source?: string; k: number; color?: string; size?: number; icon?: ReactNode }) {
  if (k <= 0) return null;
  const s = backOut(clamp01(k));
  const pad = size * 0.4;
  const iconW = icon ? size * 1.3 : 0;
  const w = Math.max(textW(big, size, NUM), textW(plain(line), size * 0.5, BODY, 600), source ? textW(source, size * 0.32, BODY, 400) : 0) + pad * 2 + iconW + 12;
  const h = size * 1.15 + size * 0.7 + (source ? size * 0.5 : 0) + pad;
  return (
    <g transform={`translate(${x} ${y}) scale(${s.toFixed(3)})`} opacity={clamp01(k * 3)}>
      <rect x={6} y={8} width={w} height={h} rx={18} fill="#000" opacity={0.35} />
      <rect x={0} y={0} width={w} height={h} rx={18} fill={WHY.paper} stroke={WHY.ink} strokeWidth={4} />
      <rect x={0} y={0} width={14} height={h} rx={7} fill={color} />
      {icon && <g transform={`translate(${pad + 12 + size * 0.55} ${h / 2})`}>{icon}</g>}
      <text x={pad + 12 + iconW} y={pad * 0.6 + size * 0.95} fontFamily={NUM} fontSize={size} fontWeight={700} fill={WHY.ink}>
        {big}
      </text>
      <text x={pad + 12 + iconW} y={pad * 0.6 + size * 1.15 + size * 0.5} fontFamily={BODY} fontSize={size * 0.5} fontWeight={600} fill={WHY.ink}>
        <Rich text={line} accent={WHY.red} />
      </text>
      {source && (
        <text x={pad + 12 + iconW} y={pad * 0.6 + size * 1.15 + size * 0.7 + size * 0.42} fontFamily={BODY} fontSize={size * 0.32} fill={WHY.inkSoft}>
          {source}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- checklist
/** One checklist chip (number disc + name + check). `done` 0..1 draws the tick; `struck` 0..1 stamps a red cross. */
export function Chip({ x, y, n, name, color, size, done = 0, empty = false, w, glow = 0 }: { x: number; y: number; n: number; name: string; color: string; size: number; done?: number; empty?: boolean; w?: number; glow?: number }) {
  const r = size * 0.62;
  const cw = w ?? textW(name, size) + r * 2 + size * 1.6;
  const h = size * 1.6;
  return (
    <g transform={`translate(${x} ${y})`}>
      {glow > 0 && <rect x={-8} y={-h / 2 - 8} width={cw + 16} height={h + 16} rx={h / 2 + 8} fill={color} opacity={0.35 * glow} />}
      <rect x={0} y={-h / 2} width={cw} height={h} rx={h / 2} fill={empty ? "rgba(8,17,30,0.55)" : WHY.paper} stroke={empty ? WHY.paper : WHY.ink} strokeWidth={empty ? 2.5 : 4} strokeDasharray={empty ? "8 7" : undefined} opacity={empty ? 0.75 : 1} />
      <circle cx={h / 2} cy={0} r={r} fill={empty ? "none" : color} stroke={empty ? WHY.paper : WHY.ink} strokeWidth={3} opacity={empty ? 0.7 : 1} />
      <text x={h / 2} y={r * 0.45} fontFamily={NUM} fontSize={r * 1.3} fontWeight={700} fill={WHY.paper} textAnchor="middle">
        {n}
      </text>
      {!empty && (
        <text x={h / 2 + r + size * 0.4} y={size * 0.36} fontFamily={HEAD} fontSize={size} fontWeight={700} fill={WHY.ink}>
          {name}
        </text>
      )}
      {empty && (
        <text x={h / 2 + r + size * 0.4} y={size * 0.36} fontFamily={HEAD} fontSize={size} fontWeight={400} fill={WHY.paper} opacity={0.6}>
          {"? ? ?"}
        </text>
      )}
      {done > 0 && (
        <path d={`M${cw - h * 0.78} ${-h * 0.02}l${h * 0.14} ${h * 0.16}l${h * 0.3} ${-h * 0.34}`} fill="none" stroke={WHY.green} strokeWidth={size * 0.22} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${clamp01(done)} 1`} />
      )}
    </g>
  );
}

// ---------------------------------------------------------------- title box (the question)
/** The question as a black title box with a kicker tab; `k` 0..1 in, `out` 0..1 away (shrinks upward). */
export function TitleBox({ x, y, kicker, lines, k, out = 0, size = 92, accent = WHY.amber }: { x: number; y: number; kicker: string; lines: string[]; k: number; out?: number; size?: number; accent?: string }) {
  const clean = useClean();
  if (clean || k <= 0 || out >= 1) return null;
  const s = backOut(clamp01(k)) * (1 - 0.3 * easeOut(clamp01(out)));
  const w = Math.max(...lines.map((l) => textW(plain(l), size, HEAD, 900))) + size * 0.9;
  const h = lines.length * size * 1.22 + size * 0.5;
  const kw = textW(kicker, size * 0.4, HEAD, 700) + size * 0.6;
  return (
    <g transform={`translate(${x} ${y - 60 * easeOut(clamp01(out))}) scale(${s.toFixed(3)})`} opacity={1 - clamp01(out)}>
      <rect x={-w / 2 + 10} y={-h / 2 + 12} width={w} height={h} rx={10} fill="#000" opacity={0.4} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={WHY.black} stroke={WHY.paper} strokeWidth={5} />
      <rect x={-w / 2 + size * 0.3} y={-h / 2 - size * 0.34} width={kw} height={size * 0.62} rx={size * 0.31} fill={accent} stroke={WHY.ink} strokeWidth={3} />
      <text x={-w / 2 + size * 0.3 + kw / 2} y={-h / 2 - size * 0.34 + size * 0.45} fontFamily={HEAD} fontSize={size * 0.4} fontWeight={700} fill={WHY.ink} textAnchor="middle">
        {kicker}
      </text>
      {lines.map((l, i) => (
        <text key={i} x={0} y={-h / 2 + size * 0.25 + (i + 0.82) * size * 1.22} fontFamily={HEAD} fontSize={size} fontWeight={900} fill={WHY.paper} textAnchor="middle">
          <Rich text={l} accent={accent} />
        </text>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------- captions
/** Bottom captions on [start, end, text] beats; **word** = highlight. Shrinks a line that would overflow maxW. */
export function Captions({ t, beats, x, y, maxW, size }: { t: number; beats: [number, number, string][]; x: number; y: number; maxW: number; size: number }) {
  const clean = useClean();
  const beat = beats.find(([a, b]) => t >= a && t < b);
  if (clean || !beat) return null;
  const [a, b, text] = beat;
  const kIn = clamp01((t - a) / 0.18), kOut = clamp01((b - t) / 0.12);
  const fs = Math.min(size, (size * (maxW - size)) / Math.max(1, textW(plain(text), size, HEAD, 700)));
  const w = textW(plain(text), fs, HEAD, 700) + fs * 1.1;
  const h = fs * 1.55;
  return (
    <g transform={`translate(${x} ${y}) scale(${(0.9 + 0.1 * backOut(kIn)).toFixed(3)})`} opacity={Math.min(kIn * 2, kOut)}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={16} fill="#000" opacity={0.4} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill={WHY.seaDeep} stroke={WHY.paper} strokeWidth={4} />
      <text x={0} y={fs * 0.36} fontFamily={HEAD} fontSize={fs} fontWeight={700} fill={WHY.paper} textAnchor="middle">
        <Rich text={text} accent={WHY.amber} />
      </text>
    </g>
  );
}

// ---------------------------------------------------------------- compass
export function Compass({ x, y, r = 54, t = 0 }: { x: number; y: number; r?: number; t?: number }) {
  const rot = 2 * Math.sin(t * 0.9);
  const pt = (ang: number, len: number, wid: number, side: 1 | -1) => {
    const a = (ang * Math.PI) / 180;
    const nx = Math.sin(a), ny = -Math.cos(a), sx = Math.cos(a) * side, sy = Math.sin(a) * side;
    return `M0 0L${nx * len} ${ny * len}L${sx * wid + nx * wid} ${sy * wid + ny * wid}Z`;
  };
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={WHY.seaDeep} opacity={0.65} />
      <circle r={r * 0.9} fill="none" stroke={WHY.paper} strokeWidth={2} opacity={0.8} />
      <g transform={`rotate(${rot.toFixed(2)})`}>
        {[0, 90, 180, 270].map((a) => (
          <g key={a}>
            <path d={pt(a, r * (a ? 0.72 : 0.92), r * 0.14, 1)} fill={a ? WHY.paper : WHY.red} stroke={WHY.ink} strokeWidth={1.2} />
            <path d={pt(a, r * (a ? 0.72 : 0.92), r * 0.14, -1)} fill={a ? "#AFA48F" : "#9E2F17"} stroke={WHY.ink} strokeWidth={1.2} />
          </g>
        ))}
      </g>
      <Label x={0} y={-r * 1.08} text="N" size={28} fill={WHY.paper} halo={WHY.seaDeep} haloW={6} />
    </g>
  );
}

// ---------------------------------------------------------------- long-form cards
/**
 * Long-form chapter card: the reason number, its name, "Reason n of N", the question as a kicker and the
 * checklist so far (earlier reasons ticked, later ones locked). Full frame over a dimmed map.
 */
export function ChapterCard({ W, H, n, of, names, question, timecode, k }: { W: number; H: number; n: number; of: number; names: string[]; question: string; timecode?: string; k: number }) {
  if (k <= 0) return null;
  const portrait = H > W;
  const u = Math.min(W, H) / 1080;
  const color = REASON[(n - 1) % REASON.length];
  const s = backOut(clamp01(k));
  const cx = W / 2, cy = portrait ? H * 0.4 : H * 0.42;
  const big = 150 * u;
  const listY = portrait ? H * 0.64 : H * 0.86;
  const chipSize = 46 * u;
  const chipW = Math.max(...names.map((nm) => textW(nm, chipSize))) + chipSize * 3.4;
  return (
    <g opacity={clamp01(k * 2)}>
      <rect x={0} y={0} width={W} height={H} fill={WHY.seaDeep} opacity={0.82} />
      <g transform={`translate(${cx} ${cy}) scale(${s.toFixed(3)})`}>
        <text x={0} y={-big * 1.55} fontFamily={HEAD} fontSize={42 * u} fontWeight={700} fill={WHY.amber} textAnchor="middle" letterSpacing={2 * u}>
          {question}
        </text>
        <circle cx={0} cy={-big * 0.62} r={big * 0.62} fill={color} stroke={WHY.paper} strokeWidth={8 * u} />
        <text x={0} y={-big * 0.62 + big * 0.28} fontFamily={NUM} fontSize={big * 0.8} fontWeight={700} fill={WHY.paper} textAnchor="middle">
          {n}
        </text>
        <text x={0} y={big * 0.55} fontFamily={HEAD} fontSize={44 * u} fontWeight={400} fill={WHY.paper} textAnchor="middle" opacity={0.85}>
          {`Chapter ${n} · Reason ${n} of ${of}`}
        </text>
        <text x={0} y={big * 0.55 + 118 * u} fontFamily={HEAD} fontSize={112 * u} fontWeight={900} fill={WHY.paper} textAnchor="middle">
          {names[n - 1]}
        </text>
        {timecode && (
          <g transform={`translate(0 ${big * 0.55 + 190 * u})`}>
            <rect x={-80 * u} y={-26 * u} width={160 * u} height={48 * u} rx={24 * u} fill={WHY.black} stroke={color} strokeWidth={3 * u} />
            <text x={0} y={10 * u} fontFamily={NUM} fontSize={30 * u} fontWeight={700} fill={WHY.paper} textAnchor="middle">
              {timecode}
            </text>
          </g>
        )}
      </g>
      {names.map((nm, i) => {
        const y = listY + (portrait ? i * chipSize * 2 : 0);
        const x = portrait ? cx - chipW / 2 : cx - (chipW * of + 30 * u * (of - 1)) / 2 + i * (chipW + 30 * u);
        return <Chip key={i} x={x} y={portrait ? y : listY} n={i + 1} name={i < n ? nm : "Not yet revealed"} color={REASON[i % REASON.length]} size={chipSize} w={chipW} done={i < n - 1 ? 1 : 0} empty={i >= n} glow={i === n - 1 ? 1 : 0} />;
      })}
    </g>
  );
}

/** Re-hook card: a tilted black band with the tease line (**word** in amber) and the next locked slot. */
export function ReHookCard({ W, H, lines, next, k, t }: { W: number; H: number; lines: string[]; next: number; k: number; t: number }) {
  const clean = useClean();
  if (clean || k <= 0) return null;
  const portrait = H > W;
  const u = Math.min(W, H) / 1080;
  const size = (portrait ? 84 : 92) * u;
  const s = backOut(clamp01(k));
  const bandH = lines.length * size * 1.25 + size * 1.1;
  const wob = Math.sin(t * 9) * 0.6;
  return (
    <g opacity={clamp01(k * 3)}>
      <rect x={0} y={0} width={W} height={H} fill="#000" opacity={0.45 * clamp01(k)} />
      <g transform={`translate(${W / 2} ${H * (portrait ? 0.42 : 0.47)}) rotate(${-4 + wob}) scale(${s.toFixed(3)})`}>
        <rect x={-W * 0.75} y={-bandH / 2} width={W * 1.5} height={bandH} fill={WHY.black} />
        <rect x={-W * 0.75} y={-bandH / 2} width={W * 1.5} height={10 * u} fill={WHY.amber} />
        <rect x={-W * 0.75} y={bandH / 2 - 10 * u} width={W * 1.5} height={10 * u} fill={WHY.amber} />
        {lines.map((l, i) => (
          <text key={i} x={0} y={-bandH / 2 + size * 0.55 + (i + 0.85) * size * 1.25} fontFamily={HEAD} fontSize={size} fontWeight={900} fill={WHY.paper} textAnchor="middle">
            <Rich text={l} accent={WHY.amber} />
          </text>
        ))}
      </g>
      <g transform={`translate(${W / 2} ${H * (portrait ? 0.42 : 0.47) + bandH / 2 + 120 * u}) scale(${s.toFixed(3)})`}>
        <circle r={56 * u} fill={WHY.black} stroke={REASON[(next - 1) % REASON.length]} strokeWidth={6 * u} strokeDasharray={`${14 * u} ${10 * u}`} />
        <text x={0} y={22 * u} fontFamily={NUM} fontSize={64 * u} fontWeight={700} fill={WHY.paper} textAnchor="middle">
          {next}
        </text>
        <path d={`M${-18 * u} ${-70 * u}h${36 * u}v${-20 * u}a${18 * u} ${18 * u} 0 0 0 ${-36 * u} 0Z`} fill="none" stroke={WHY.amber} strokeWidth={5 * u} />
      </g>
    </g>
  );
}

/**
 * Live step counter (months, travel days, reigns): a row of step labels with a cursor sliding to step `p` (float
 * index), the current step's label big with its note, and a level gauge (0..1) that fills beside it. Pops from its
 * top-left corner.
 */
export function StepCounter({ x, y, w, title, steps, p, level, k, color = WHY.blue, size = 40 }: { x: number; y: number; w: number; title: string; steps: { label: string; note?: string }[]; p: number; level: number; k: number; color?: string; size?: number }) {
  if (k <= 0) return null;
  const s = backOut(clamp01(k));
  const pad = size * 0.5;
  const cur = steps[Math.max(0, Math.min(steps.length - 1, Math.round(p)))];
  const gaugeW = size * 0.9;
  const rowY = pad + size * 0.9 + size * 1.5 + size * 0.75 + size * 0.4;
  const h = rowY + size * 1.1;
  const inner = w - pad * 3 - gaugeW;
  const step = inner / (steps.length - 1);
  const cx = pad + step * clamp01(p / (steps.length - 1)) * (steps.length - 1);
  const gaugeH = h - pad * 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${s.toFixed(3)})`} opacity={clamp01(k * 3)}>
      <rect x={6} y={8} width={w} height={h} rx={18} fill="#000" opacity={0.35} />
      <rect x={0} y={0} width={w} height={h} rx={18} fill={WHY.paper} stroke={WHY.ink} strokeWidth={4} />
      <text x={pad} y={pad + size * 0.6} fontFamily={HEAD} fontSize={size * 0.6} fontWeight={700} fill={WHY.inkSoft}>
        {title}
      </text>
      <text x={pad} y={pad + size * 0.9 + size * 1.25} fontFamily={HEAD} fontSize={size * 1.5} fontWeight={900} fill={WHY.ink}>
        {cur.label}
      </text>
      {cur.note && (
        <text x={pad + textW(cur.label, size * 1.5, HEAD, 900) + size * 0.4} y={pad + size * 0.9 + size * 1.2} fontFamily={HEAD} fontSize={size * 0.75} fontWeight={700} fill={color}>
          {cur.note}
        </text>
      )}
      <path d={`M${pad} ${rowY}H${pad + inner}`} stroke={WHY.landShade} strokeWidth={8} strokeLinecap="round" />
      <path d={`M${pad} ${rowY}H${cx}`} stroke={color} strokeWidth={8} strokeLinecap="round" />
      {steps.map((st, i) => (
        <g key={i}>
          <circle cx={pad + i * step} cy={rowY} r={7} fill={i <= p + 0.01 ? color : WHY.paper} stroke={WHY.ink} strokeWidth={2.5} />
          <text x={pad + i * step} y={rowY + size * 0.85} fontFamily={BODY} fontSize={size * 0.46} fontWeight={600} fill={WHY.ink} textAnchor="middle">
            {st.label}
          </text>
        </g>
      ))}
      <circle cx={cx} cy={rowY} r={13} fill={color} stroke={WHY.ink} strokeWidth={3.5} />
      <g transform={`translate(${w - pad - gaugeW} ${pad})`}>
        <rect x={0} y={0} width={gaugeW} height={gaugeH} rx={gaugeW / 2} fill={WHY.landShade} stroke={WHY.ink} strokeWidth={3} />
        <rect x={3} y={3 + (gaugeH - 6) * (1 - clamp01(level))} width={gaugeW - 6} height={(gaugeH - 6) * clamp01(level)} rx={(gaugeW - 6) / 2} fill={color} />
        {[0.25, 0.5, 0.75].map((q) => <path key={q} d={`M0 ${gaugeH * q}h${gaugeW * 0.35}`} stroke={WHY.ink} strokeWidth={2} />)}
      </g>
    </g>
  );
}

/** Small credits line (bottom-left), hidden in clean frames. */
export function Credits({ lines, x, y, size, op = 1 }: { lines: string[]; x: number; y: number; size: number; op?: number }) {
  if (useClean() || op <= 0) return null;
  return (
    <g opacity={op}>
      {lines.map((l, i) => (
        <text key={i} x={x} y={y + i * size * 1.3} fontFamily={BODY} fontSize={size} fill={WHY.paper} opacity={0.7} stroke={WHY.seaDeep} strokeWidth={3} style={{ paintOrder: "stroke" }}>
          {l}
        </text>
      ))}
    </g>
  );
}
