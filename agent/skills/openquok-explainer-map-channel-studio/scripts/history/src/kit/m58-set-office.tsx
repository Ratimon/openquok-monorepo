// m58 set: a London government office about 1875 ("office") and a dark war room ("warroom"), painted in code as
// layered 2.5D planes. Back = window view, papered wall, wainscot, floor, shelves, wall map; Front = the desk / map
// table that hides the cast's lower legs, then the mood grade. Contract: src/kit/m58-set-kit.tsx.
import { Layer, MoodGrade, SetDefs, Sky, SP, stageFor, type Mood, type SetDef, type SetProps } from "./m58-set-kit";

const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const f = (n: number) => n.toFixed(1);
const pts = (p: [number, number][]) => p.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");

/** Smooth wobbly closed coastline around (cx, cy): quadratic curves through the edge midpoints. */
function blob(cx: number, cy: number, rx: number, ry: number, seed: number, n = 40) {
  const p: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.78 + [2, 3, 5, 8, 13].reduce((s, h, j) => s + (0.16 / (j + 1)) * Math.sin(a * h + rnd(seed * 7 + j) * 6.28), 0) + 0.1 * (rnd(seed * 31 + i) - 0.5);
    p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const mid = (i: number) => {
    const [a, b] = [p[i % n], p[(i + 1) % n]];
    return `${f((a[0] + b[0]) / 2)},${f((a[1] + b[1]) / 2)}`;
  };
  return `M${mid(0)} ${p.map((_, i) => `Q${f(p[(i + 1) % n][0])},${f(p[(i + 1) % n][1])} ${mid(i + 1)}`).join(" ")}Z`;
}

/** Shared room geometry, laid out from W, H and the cast height u. */
function room(W: number, H: number) {
  const { floorY: fy, s } = stageFor(W, H);
  const u = s * 720;
  const portrait = H > W;
  const wallBase = fy - 0.3 * u;
  const wainTop = wallBase - 0.36 * u;
  return { fy, u, portrait, wallBase, wainTop };
}

/** Light per mood: window light colour, interior lamp glow, wall shade. */
function lightOf(mood: Mood) {
  if (mood === "night") return { win: "#7f9cc6", sun: 0.12, lamp: 1, wall: 0.55 };
  if (mood === "day") return { win: "#fff1d2", sun: 0.5, lamp: 0.35, wall: 0.15 };
  return { win: "#ffc77a", sun: 0.62, lamp: 0.7, wall: 0.3 };
}

/** Framed map of invented coastlines (no text): paper, sea wash, land blobs, graticule. */
function WallMap({ x, y, w, h, seed, frame, paper }: { x: number; y: number; w: number; h: number; seed: number; frame: string; paper: string }) {
  const b = Math.max(8, w * 0.04);
  return (
    <g>
      <rect x={x - b + 6} y={y - b + 10} width={w + 2 * b} height={h + 2 * b} fill={SP.ink} opacity={0.35} />
      <rect x={x - b} y={y - b} width={w + 2 * b} height={h + 2 * b} fill={frame} />
      <rect x={x - b} y={y - b} width={w + 2 * b} height={b * 0.45} fill={SP.ochreLt} opacity={0.5} />
      <rect x={x} y={y} width={w} height={h} fill={paper} />
      <rect x={x} y={y} width={w} height={h} fill={SP.sea} opacity={0.32} />
      <clipPath id={`m58o-map${seed}-${Math.round(x)}-${Math.round(w)}`}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <g clipPath={`url(#m58o-map${seed}-${Math.round(x)}-${Math.round(w)})`}>
        {[[0.08, 0.5, 0.26, 0.55], [0.7, 0.28, 0.22, 0.24], [0.6, 0.76, 0.12, 0.13], [0.9, 0.64, 0.07, 0.09], [0.38, 0.86, 0.05, 0.06], [0.42, 0.2, 0.04, 0.05]].map(([cx, cy, rx, ry], i) => {
          const d = blob(x + w * cx, y + h * cy, w * rx, h * ry, seed + i * 2.3, 30);
          return (
            <g key={i}>
              <path d={d} fill="none" stroke={SP.seaDk} strokeWidth={w * 0.03} opacity={0.18} />
              <path d={d} fill={i % 2 ? SP.sand : SP.ochreLt} stroke={SP.sandDk} strokeWidth={1.6} />
              <path d={blob(x + w * cx, y + h * cy, w * rx * 0.45, h * ry * 0.4, seed + i * 5.1)} fill={SP.sandDk} opacity={0.25} />
            </g>
          );
        })}
      </g>
      {[1, 2, 3, 4].map((i) => (
        <g key={i} stroke={SP.seaDk} strokeWidth={0.8} opacity={0.35}>
          <line x1={x + (w * i) / 5} y1={y} x2={x + (w * i) / 5} y2={y + h} />
          {i < 4 && <line x1={x} y1={y + (h * i) / 4} x2={x + w} y2={y + (h * i) / 4} />}
        </g>
      ))}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={SP.ink} strokeWidth={2} opacity={0.5} />
    </g>
  );
}

/** Bookshelf against the wall from y0 to y1: shelves of coloured spines. */
function Shelf({ x, w, y0, y1, seed }: { x: number; w: number; y0: number; y1: number; seed: number }) {
  const rows = Math.max(3, Math.round((y1 - y0) / (w * 0.42)));
  const rh = (y1 - y0) / rows;
  const cols = [SP.brick, SP.tealDk, SP.ochre, SP.seaDk, SP.brickDk, SP.sandDk, "#5b6b3a", SP.cream, "#6b3f5a"];
  const books = [];
  for (let r = 0; r < rows - 1; r++) {
    let bx = x + w * 0.06;
    for (let k = 0; bx < x + w * 0.92; k++) {
      const q = seed + r * 40 + k;
      const bw = w * (0.035 + rnd(q) * 0.05);
      const bh = rh * (0.58 + rnd(q + 7) * 0.3);
      const lean = rnd(q + 3) > 0.93;
      books.push(<rect key={`${r}-${k}`} x={bx} y={y0 + (r + 1) * rh - bh} width={bw} height={bh} fill={cols[Math.floor(rnd(q + 1) * cols.length)]} transform={lean ? `rotate(8 ${bx} ${y0 + (r + 1) * rh})` : undefined} />);
      if (rnd(q + 5) > 0.6) books.push(<rect key={`b${r}-${k}`} x={bx} y={y0 + (r + 1) * rh - bh * 0.8} width={bw} height={bh * 0.06} fill={SP.ochreLt} opacity={0.6} />);
      bx += bw + (rnd(q + 11) > 0.85 ? w * 0.06 : 1);
    }
  }
  return (
    <g>
      <rect x={x} y={y0} width={w} height={y1 - y0} fill={SP.ink} />
      {books}
      {Array.from({ length: rows }, (_, r) => (
        <rect key={r} x={x} y={y0 + (r + 1) * rh - 2} width={w} height={rh * 0.08} fill={SP.wood} />
      ))}
      <rect x={x} y={y0 - 14} width={w} height={22} fill={SP.wood} />
      <rect x={x} y={y0} width={w * 0.06} height={y1 - y0} fill={SP.wood} />
      <rect x={x} y={y0} width={w} height={y1 - y0} fill="url(#m58o-shelfShade)" />
    </g>
  );
}

/** Heavy drape hanging beside a window edge at x, gathered by a tie-back; dir −1 hangs left of x, +1 right. */
function Curtain({ x, top, bot, w, dir, tie }: { x: number; top: number; bot: number; w: number; dir: 1 | -1; tie: number }) {
  const o = x - dir * w * 0.25;
  const a = o + dir * w * 1.0, n = o + dir * w * 0.55, b = o + dir * w * 1.15;
  return (
    <g>
      <path d={`M${o + dir * 10},${top + 14} L${o},${top} L${a},${top} Q${a + dir * w * 0.05},${(top + tie) / 2} ${a},${tie} Q${b},${(tie + bot) / 2} ${b},${bot} L${o - dir * w * 0.12},${bot} Q${n},${(tie + bot) / 2 + (tie - top) * 0.1} ${n},${tie} Q${o + dir * w * 0.1},${(top + tie) / 2} ${o + dir * 10},${top + 14}Z`} fill="url(#m58o-drape)" stroke={SP.ink} strokeWidth={2} strokeOpacity={0.4} />
      <ellipse cx={(a + n) / 2} cy={tie} rx={Math.abs(a - n) * 0.6} ry={w * 0.06} fill={SP.ochre} />
      <ellipse cx={(a + n) / 2} cy={tie - w * 0.02} rx={Math.abs(a - n) * 0.4} ry={w * 0.02} fill={SP.ochreLt} opacity={0.7} />
    </g>
  );
}

function Back({ W, H, t, push = 0, variant = "office", mood = "warm" }: SetProps) {
  const id = `m58o-${variant}-${mood}`;
  const r = room(W, H);
  const L = lightOf(mood);
  const war = variant === "warroom";
  const P = r.portrait;
  const wx = W * 0.05, ww = W * (P ? 0.3 : 0.17), wy = H * (P ? 0.07 : 0.1), wh = r.wainTop - wy;
  const vp: [number, number] = [W * 0.5, r.wallBase - r.u * 1.4];
  const shaft: [number, number] = [ww * (P ? 1.1 : 1.9), r.wallBase + r.u * 0.25 - wy - wh * 0.15];
  const mapX = W * (P ? 0.43 : 0.56), mapW = W * (P ? 0.32 : 0.2), mapY = H * (P ? 0.09 : 0.1);
  const bx = W * (P ? 0.8 : 0.85);
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <SetDefs id={id} />
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={war ? "#141e20" : SP.tealDk} />
          <stop offset="1" stopColor={war ? "#26332f" : "#4d8c86"} />
        </linearGradient>
        <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SP.woodDk} />
          <stop offset="1" stopColor={SP.wood} />
        </linearGradient>
        <radialGradient id={`${id}-winGlow`} cx={wx + ww / 2} cy={wy + wh * 0.5} r={Math.max(W, H) * 0.45} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={L.win} stopOpacity={L.sun * 0.55} />
          <stop offset="1" stopColor={L.win} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-shaft`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={L.win} stopOpacity={L.sun * 0.55} />
          <stop offset="1" stopColor={L.win} stopOpacity={0} />
        </linearGradient>
        <linearGradient id="m58o-shelfShade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SP.ink} stopOpacity={0} />
          <stop offset="1" stopColor={SP.ink} stopOpacity={0.45} />
        </linearGradient>
        <pattern id={`${id}-paper`} width={P ? 40 : 46} height={P ? 54 : 62} patternUnits="userSpaceOnUse">
          <path d="M23,6 L31,20 L23,34 L15,20Z M23,40 v16 M0,31 h6 M40,31 h6" fill="none" stroke={war ? SP.stone : SP.tealLt} strokeWidth={2} />
          <circle cx={23} cy={20} r={3} fill={war ? SP.stone : SP.ochreLt} />
        </pattern>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={Math.min(W, H) * 0.012} />
        </filter>
        <linearGradient id={`${id}-ceil`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SP.ink} stopOpacity={0.55} />
          <stop offset="0.35" stopColor={SP.ink} stopOpacity={0} />
          <stop offset="0.8" stopColor={SP.ink} stopOpacity={0} />
          <stop offset="1" stopColor={SP.ink} stopOpacity={0.4} />
        </linearGradient>
        <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SP.ink} stopOpacity={war ? 0.5 : 0.1} />
          <stop offset="0.4" stopColor={SP.ink} stopOpacity={0} />
          <stop offset="1" stopColor={SP.ink} stopOpacity={0.45} />
        </linearGradient>
        <linearGradient id="m58o-drape" x1="0" y1="0" x2="1" y2="0">
          {[SP.brickDk, SP.brick, SP.brickDk, "#c0654a", SP.brickDk, SP.brick, "#5e2a1d"].map((c, i) => (
            <stop key={i} offset={i / 6} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id="m58o-globeShade" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff4dd" stopOpacity={0.35} />
          <stop offset="0.6" stopColor={SP.ink} stopOpacity={0} />
          <stop offset="1" stopColor={SP.ink} stopOpacity={0.6} />
        </radialGradient>
      </defs>
      {/* far: sky and London roofs beyond the window */}
      <Layer W={W} H={H} push={push} depth={0.05} filter={`${id}-far`}>
        <Sky W={W} h={H} mood={mood} id={id} />
        {!war && (
          <g>
            <path d={`M${-W * 0.1},${wy + wh * 0.56} ${Array.from({ length: 12 }, (_, i) => `H${f(wx - ww * 0.2 + i * ww * 0.12)} V${f(wy + wh * (0.47 + rnd(i + 30) * 0.08))}`).join(" ")} H${W * 1.1} V${H} H${-W * 0.1}Z`} fill={mood === "night" ? "#2d4262" : SP.stone} opacity={0.4} />
            <path d={`M${wx + ww * 0.62},${wy + wh * 0.56} l${ww * 0.04},${-wh * 0.2} l${ww * 0.04},${wh * 0.2}Z`} fill={mood === "night" ? "#2d4262" : SP.stone} opacity={0.5} />
            <path d={`M${-W * 0.1},${wy + wh * 0.66} ${Array.from({ length: 14 }, (_, i) => `H${f(wx - ww * 0.3 + i * ww * 0.13)} V${f(wy + wh * (0.56 + rnd(i) * 0.08))} h${f(ww * 0.03)} V${f(wy + wh * (0.6 + rnd(i + 3) * 0.05))}`).join(" ")} H${W * 1.1} V${H} H${-W * 0.1}Z`} fill={mood === "night" ? "#1a2638" : SP.stoneDk} opacity={0.7} />
            {mood === "night" && Array.from({ length: 10 }, (_, i) => <rect key={i} x={wx + rnd(i + 50) * ww} y={wy + wh * (0.68 + rnd(i + 51) * 0.25)} width={6} height={9} fill={SP.ochreLt} opacity={0.7} />)}
          </g>
        )}
      </Layer>
      {/* mid: the room shell, wall map, shelves */}
      <Layer W={W} H={H} push={push} depth={0.35} filter={`${id}-mid`}>
        <path fillRule="evenodd" d={`M${-W * 0.1},-20 H${W * 1.1} V${r.wallBase} H${-W * 0.1}Z ${war ? "" : `M${wx},${wy} h${ww} v${wh} h${-ww}Z`}`} fill={`url(#${id}-wall)`} />
        <path fillRule="evenodd" d={`M${-W * 0.1},${H * 0.05} H${W * 1.1} V${r.wainTop} H${-W * 0.1}Z ${war ? "" : `M${wx},${wy} h${ww} v${wh} h${-ww}Z`}`} fill={`url(#${id}-paper)`} opacity={war ? 0.06 : 0.14} />
        {!war && <rect x={-W * 0.1} y={-20} width={W * 1.2} height={r.wallBase + 20} fill={`url(#${id}-winGlow)`} />}
        <rect x={-W * 0.1} y={-20} width={W * 1.2} height={H * 0.05 + 20} fill={war ? "#0f1617" : SP.woodDk} />
        <rect x={-W * 0.1} y={H * 0.05} width={W * 1.2} height={8} fill={war ? SP.stoneDk : SP.sandDk} opacity={0.6} />
        {/* wainscot: rail, panels, skirting */}
        <rect x={-W * 0.1} y={r.wainTop} width={W * 1.2} height={r.wallBase - r.wainTop} fill={war ? "#2a1a12" : SP.woodDk} />
        <rect x={-W * 0.1} y={r.wainTop - 6} width={W * 1.2} height={14} fill={SP.wood} />
        {Array.from({ length: Math.ceil(W / (r.u * 0.42)) + 1 }, (_, i) => (
          <g key={i}>
            <rect x={i * r.u * 0.42 + r.u * 0.05} y={r.wainTop + r.u * 0.06} width={r.u * 0.32} height={r.wallBase - r.wainTop - r.u * 0.14} fill={SP.ink} opacity={0.3} />
            <rect x={i * r.u * 0.42 + r.u * 0.05} y={r.wainTop + r.u * 0.06} width={r.u * 0.32} height={4} fill={SP.ochreLt} opacity={0.25} />
          </g>
        ))}
        <rect x={-W * 0.1} y={r.wallBase - r.u * 0.05} width={W * 1.2} height={r.u * 0.05} fill={SP.ink} opacity={0.6} />
        {/* floor: planks converging on the vanishing point, a rug */}
        <rect x={-W * 0.1} y={r.wallBase} width={W * 1.2} height={H - r.wallBase + 20} fill={`url(#${id}-floor)`} />
        {Array.from({ length: 23 }, (_, i) => {
          const xb = -W * 0.6 + (i * W * 2.2) / 22;
          const k = (r.wallBase - vp[1]) / (H - vp[1]);
          return <line key={i} x1={vp[0] + (xb - vp[0]) * k} y1={r.wallBase} x2={xb} y2={H} stroke={SP.ink} strokeWidth={2} opacity={0.3} />;
        })}
        <polygon points={pts([[W * 0.12, r.wallBase + r.u * 0.08], [W * 0.88, r.wallBase + r.u * 0.08], [W * 1.02, H], [-W * 0.02, H]])} fill={war ? "#3b2620" : SP.brickDk} />
        <polygon points={pts([[W * 0.15, r.wallBase + r.u * 0.11], [W * 0.85, r.wallBase + r.u * 0.11], [W * 0.98, H], [W * 0.02, H]])} fill="none" stroke={SP.ochre} strokeWidth={5} opacity={0.45} />
        {!war && (
          <>
            {/* sash window: architrave, sashes, glazing bars, sill */}
            <rect x={wx - 16} y={wy - 16} width={ww + 32} height={wh + 16} fill="none" stroke={SP.cream} strokeWidth={14} opacity={0.85} />
            <g stroke={SP.cream} strokeWidth={6} opacity={0.9}>
              <line x1={wx + ww / 2} y1={wy} x2={wx + ww / 2} y2={wy + wh} />
              <line x1={wx} y1={wy + wh / 3} x2={wx + ww} y2={wy + wh / 3} />
              <line x1={wx} y1={wy + (wh * 2) / 3} x2={wx + ww} y2={wy + (wh * 2) / 3} />
            </g>
            <rect x={wx} y={wy + wh / 2 - 7} width={ww} height={14} fill={SP.cream} />
            <rect x={wx - 30} y={wy + wh - 4} width={ww + 60} height={18} fill={SP.stone} />
            <Curtain x={wx} top={wy - r.u * 0.1} bot={r.wallBase - 4} w={ww * 0.42} dir={-1} tie={wy + wh * 0.62} />
            <Curtain x={wx + ww} top={wy - r.u * 0.1} bot={r.wallBase - 4} w={ww * 0.42} dir={1} tie={wy + wh * 0.62} />
            <rect x={wx - ww * 0.3} y={wy - r.u * 0.16} width={ww * 1.6} height={r.u * 0.08} fill={SP.brickDk} />
            <rect x={wx - ww * 0.3} y={wy - r.u * 0.09} width={ww * 1.6} height={r.u * 0.014} fill={SP.ochre} opacity={0.8} />
            <WallMap x={mapX} y={mapY} w={mapW} h={mapW * 0.7} seed={4} frame={SP.ochre} paper={SP.cream} />
            <Shelf x={bx} w={W * 1.02 - bx} y0={H * (P ? 0.12 : 0.1)} y1={r.wallBase} seed={2} />
          </>
        )}
        {war && (
          <>
            {/* war room: pinned map board with strings, a chalk board of arrows, a wall clock */}
            <rect x={W * 0.06} y={H * (P ? 0.06 : 0.07)} width={W * (P ? 0.6 : 0.4)} height={H * (P ? 0.16 : 0.33)} fill="#6b4a2c" />
            <WallMap x={W * 0.08} y={H * (P ? 0.06 : 0.07) + W * 0.02} w={W * (P ? 0.56 : 0.36)} h={H * (P ? 0.16 : 0.33) - W * 0.04} seed={9} frame="#3a2617" paper={SP.cream} />
            {(() => {
              const bx0 = W * 0.08, by0 = H * (P ? 0.06 : 0.07) + W * 0.02, bw = W * (P ? 0.56 : 0.36), bh = H * (P ? 0.16 : 0.33) - W * 0.04;
              const pins = [0.18, 0.4, 0.62, 0.78, 0.3, 0.7].map((k, i) => [bx0 + bw * k, by0 + bh * (0.25 + rnd(i + 70) * 0.55)]);
              return (
                <g>
                  <polyline points={pts(pins.slice(0, 4) as [number, number][])} fill="none" stroke={SP.brick} strokeWidth={2.5} />
                  <polyline points={pts([pins[4], pins[1], pins[5]] as [number, number][])} fill="none" stroke={SP.brickDk} strokeWidth={2} strokeDasharray="8 6" />
                  {pins.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={W * 0.005} fill={i % 3 ? SP.brick : SP.tealDk} stroke={SP.ink} strokeWidth={1} />)}
                </g>
              );
            })()}
            {!P && (
              <g>
                <rect x={W * 0.64} y={H * 0.09} width={W * 0.24} height={H * 0.26} fill="#2a2f2a" stroke="#5a3a22" strokeWidth={14} />
                <g fill="none" stroke={SP.cream} strokeWidth={3} opacity={0.45} strokeLinecap="round">
                  <path d={`M${W * 0.67},${H * 0.3} Q${W * 0.73},${H * 0.15} ${W * 0.8},${H * 0.2}`} />
                  <path d={`M${W * 0.8},${H * 0.2} l-18,-4 M${W * 0.8},${H * 0.2} l-10,14`} />
                  <circle cx={W * 0.83} cy={H * 0.28} r={W * 0.02} />
                  <path d={`M${W * 0.68},${H * 0.13} h${W * 0.06} M${W * 0.68},${H * 0.16} h${W * 0.04}`} />
                </g>
              </g>
            )}
            <circle cx={W * (P ? 0.84 : 0.585)} cy={H * (P ? 0.12 : 0.15)} r={r.u * 0.09} fill={SP.cream} stroke={SP.ochre} strokeWidth={8} opacity={0.75} />
            <path d={`M${W * (P ? 0.84 : 0.585)},${H * (P ? 0.12 : 0.15)} v${-r.u * 0.06} M${W * (P ? 0.84 : 0.585)},${H * (P ? 0.12 : 0.15)} h${r.u * 0.04}`} stroke={SP.ink} strokeWidth={4} opacity={0.75} />
          </>
        )}
        {/* room shading: ceiling shadow, far corners, night dimming */}
        <rect x={-W * 0.1} y={-20} width={W * 1.2} height={H + 40} fill={`url(#${id}-ceil)`} />
        <rect x={-W * 0.1} y={-20} width={W * 1.2} height={H + 40} fill={`url(#${id}-side)`} />
        {L.wall > 0 && <rect x={-W * 0.1} y={-20} width={W * 1.2} height={H + 40} fill="#0b1220" opacity={L.wall * 0.6} />}
      </Layer>
      {war && (
        <Layer W={W} H={H} push={push} depth={0.6} filter={`${id}-mid`}>
          {/* globe on a floor stand, behind the table at the right */}
          {(() => {
            const gx = W * (P ? 0.9 : 0.91), gr = r.u * 0.13, gy = r.wallBase - r.u * 0.02 - gr * 1.9;
            return (
              <g>
                <ellipse cx={gx} cy={r.wallBase + r.u * 0.05} rx={gr * 0.9} ry={gr * 0.15} fill={SP.ink} opacity={0.4} />
                <path d={`M${gx - gr * 0.7},${r.wallBase + r.u * 0.05} L${gx},${gy + gr * 1.1} L${gx + gr * 0.7},${r.wallBase + r.u * 0.05}`} fill="none" stroke={SP.woodDk} strokeWidth={gr * 0.12} />
                <circle cx={gx} cy={gy} r={gr} fill={SP.sea} />
                <path d={blob(gx - gr * 0.25, gy - gr * 0.1, gr * 0.45, gr * 0.6, 3)} fill={SP.sand} />
                <path d={blob(gx + gr * 0.55, gy + gr * 0.35, gr * 0.25, gr * 0.3, 6)} fill={SP.ochreLt} />
                <circle cx={gx} cy={gy} r={gr} fill="url(#m58o-globeShade)" />
                <circle cx={gx} cy={gy} r={gr * 1.12} fill="none" stroke={SP.ochre} strokeWidth={gr * 0.07} />
              </g>
            );
          })()}
        </Layer>
      )}
      {!war && (
        <Layer W={W} H={H} push={push} depth={0.5}>
          {/* light shafts with dust motes */}
          <polygon filter={`url(#${id}-blur)`} style={{ mixBlendMode: "screen" }} fill={`url(#${id}-shaft)`} points={pts([[wx, wy], [wx + ww, wy], [wx + ww + shaft[0], wy + shaft[1]], [wx + ww + shaft[0], wy + wh * 0.15 + shaft[1]], [wx + shaft[0], wy + wh * 0.15 + shaft[1]], [wx, wy + wh]])} />
          {Array.from({ length: 60 }, (_, i) => {
            const a = rnd(i * 3 + 1), b = rnd(i * 3 + 2), c = rnd(i * 3 + 3);
            const x = wx + a * ww + c * shaft[0] + Math.sin(t * 0.7 + i) * 8;
            const y = wy + b * wh * 0.8 + c * shaft[1] + Math.cos(t * 0.5 + i * 1.3) * 10 - ((t * 6 + i * 13) % 40);
            return <circle key={i} cx={x} cy={y} r={1 + rnd(i + 99) * 2.4} fill={SP.cream} opacity={L.sun * (0.4 + rnd(i + 7) * 0.6) * (1 - c * 0.7)} />;
          })}
        </Layer>
      )}
    </svg>
  );
}

/** Green-shaded banker's lamp standing on the desk at (x, y); `glow` 0..1. */
function BankerLamp({ x, y, u, glow }: { x: number; y: number; u: number; glow: number }) {
  const w = u * 0.24, sh = y - u * 0.24;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={w * 0.42} ry={u * 0.018} fill={SP.ink} opacity={0.5} />
      <path d={`M${x - w * 0.36},${y} q0,${-u * 0.03} ${w * 0.36},${-u * 0.035} q${w * 0.36},0 ${w * 0.36},${u * 0.035}Z`} fill={SP.ochre} />
      <rect x={x - u * 0.008} y={sh} width={u * 0.016} height={y - sh - u * 0.03} fill={SP.sandDk} />
      <circle cx={x + w * 0.3} cy={sh + u * 0.07} r={u * 0.008} fill={SP.ochreLt} />
      <line x1={x + w * 0.3} y1={sh + u * 0.02} x2={x + w * 0.3} y2={sh + u * 0.07} stroke={SP.ochre} strokeWidth={2} />
      <ellipse cx={x} cy={sh + u * 0.035} rx={w * 0.62} ry={u * 0.022} fill="#fff1b8" opacity={0.4 + glow * 0.6} />
      <path d={`M${x - w * 0.62},${sh + u * 0.035} Q${x - w * 0.6},${sh - u * 0.06} ${x},${sh - u * 0.065} Q${x + w * 0.6},${sh - u * 0.06} ${x + w * 0.62},${sh + u * 0.035}Z`} fill="#2f7a4f" />
      <path d={`M${x - w * 0.45},${sh + u * 0.01} Q${x - w * 0.4},${sh - u * 0.045} ${x - w * 0.05},${sh - u * 0.055}`} fill="none" stroke="#a8e0b0" strokeWidth={u * 0.012} opacity={0.6} strokeLinecap="round" />
    </g>
  );
}

function Front({ W, H, t, push = 0, variant = "office", mood = "warm" }: SetProps) {
  const id = `m58o-${variant}-${mood}-f`;
  const r = room(W, H);
  const L = lightOf(mood);
  const war = variant === "warroom";
  const P = r.portrait, u = r.u;
  const x0 = W * (P ? 0.03 : 0.07), x1 = W * (P ? 0.97 : 0.93);
  const yb = r.fy - 0.22 * u, yf = r.fy + (war ? 0.05 : -0.08) * u, inset = (yf - yb) * 0.7;
  const top = pts([[x0 + inset, yb], [x1 - inset, yb], [x1, yf], [x0, yf]]);
  const edge = u * 0.05;
  const lx = P ? W * 0.95 : x1 - (x1 - x0) * 0.08;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <SetDefs id={id} />
      <defs>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SP.woodDk} />
          <stop offset="1" stopColor={SP.wood} />
        </linearGradient>
        <linearGradient id={`${id}-panel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SP.wood} />
          <stop offset="0.5" stopColor={SP.woodDk} />
          <stop offset="1" stopColor="#2a180d" />
        </linearGradient>
        <radialGradient id={`${id}-lampPool`}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity={0.9 * L.lamp} />
          <stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-lampHalo`}>
          <stop offset="0" stopColor="#ffe6a0" stopOpacity={0.7 * L.lamp} />
          <stop offset="1" stopColor="#ffe6a0" stopOpacity={0} />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <polygon points={top} />
        </clipPath>
        <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe2a0" stopOpacity={0.4 * L.lamp} />
          <stop offset="1" stopColor="#ffe2a0" stopOpacity={0.06 * L.lamp} />
        </linearGradient>
        <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={u * 0.03} />
        </filter>
      </defs>
      <Layer W={W} H={H} push={push} depth={1} filter={`${id}-near`}>
        {/* front panel: edge moulding, drawers, pedestals, brass pulls */}
        {war ? (
          <g>
            {/* table: apron, then shadowed floor between turned legs */}
            <rect x={x0} y={yf} width={x1 - x0} height={H - yf + 40} fill="#140d09" opacity={0.72} />
            <rect x={x0} y={yf + (H - yf) * 0.78} width={x1 - x0} height={u * 0.035} fill={SP.woodDk} />
            <rect x={x0} y={yf} width={x1 - x0} height={u * 0.14} fill={`url(#${id}-panel)`} />
            {[0.02, 0.5, 0.98].map((k, i) => (
              <g key={i}>
                <rect x={x0 + (x1 - x0) * k - u * 0.04} y={yf + u * 0.1} width={u * 0.08} height={H - yf} fill={SP.woodDk} />
                <rect x={x0 + (x1 - x0) * k - u * 0.03} y={yf + u * 0.1} width={u * 0.015} height={H - yf} fill={SP.wood} opacity={0.6} />
                <ellipse cx={x0 + (x1 - x0) * k} cy={yf + u * 0.22} rx={u * 0.055} ry={u * 0.025} fill={SP.wood} />
              </g>
            ))}
          </g>
        ) : (
          <rect x={x0} y={yf} width={x1 - x0} height={H - yf + 40} fill={`url(#${id}-panel)`} />
        )}
        <rect x={x0 - 6} y={yf} width={x1 - x0 + 12} height={edge} fill={SP.wood} />
        <rect x={x0 - 6} y={yf} width={x1 - x0 + 12} height={edge * 0.25} fill={SP.ochreLt} opacity={0.35} />
        {!war &&
          [0.02, 0.36, 0.64, 0.98].map((k, i) => (
            <rect key={i} x={x0 + (x1 - x0) * k - u * 0.03} y={yf + edge} width={u * 0.06} height={H - yf} fill={SP.ink} opacity={0.4} />
          ))}
        {!war &&
          Array.from({ length: Math.max(1, Math.floor((H - yf - edge) / (u * 0.19))) }, (_, j) =>
            [0.19, 0.5, 0.81].map((k, i) => {
              const dy = yf + edge * 1.6 + j * u * 0.19;
              const dx = x0 + (x1 - x0) * (k - 0.13), dw = (x1 - x0) * 0.26;
              if (j > 0 && i === 1) return <rect key={`${j}-${i}`} x={dx} y={dy - u * 0.04} width={dw} height={u * 0.24} fill="#140d09" opacity={0.85} />;
              return (
                <g key={`${j}-${i}`}>
                  <rect x={dx} y={dy} width={dw} height={u * 0.14} fill="none" stroke={SP.ink} strokeWidth={4} opacity={0.45} />
                  <rect x={dx} y={dy + u * 0.14} width={dw} height={3} fill={SP.ochreLt} opacity={0.25} />
                  <path d={`M${dx + dw * 0.1},${dy + u * 0.05} q${dw * 0.4},${-u * 0.03} ${dw * 0.8},${u * 0.01} M${dx + dw * 0.15},${dy + u * 0.1} q${dw * 0.35},${u * 0.02} ${dw * 0.7},${-u * 0.01}`} fill="none" stroke={SP.ink} strokeWidth={1.5} opacity={0.2} />
                  <ellipse cx={x0 + (x1 - x0) * k} cy={dy + u * 0.07} rx={u * 0.03} ry={u * 0.012} fill={SP.ochre} />
                </g>
              );
            }),
          )}
        {/* top */}
        <polygon points={top} fill={`url(#${id}-top)`} />
        {war ? (
          <g clipPath={`url(#${id}-clip)`}>
            <rect x={x0} y={yb} width={x1 - x0} height={yf - yb} fill={SP.cream} />
            <rect x={x0} y={yb} width={x1 - x0} height={yf - yb} fill={SP.sea} opacity={0.45} />
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} d={blob(x0 + (x1 - x0) * (0.12 + i * 0.19), yb + (yf - yb) * (0.35 + rnd(i + 40) * 0.35), (x1 - x0) * (0.06 + rnd(i + 41) * 0.06), (yf - yb) * (0.25 + rnd(i + 42) * 0.2), i + 20)} fill={i % 2 ? SP.sand : SP.ochreLt} stroke={SP.sandDk} strokeWidth={2} />
            ))}
            <rect x={x0} y={yb} width={x1 - x0} height={yf - yb} fill="none" stroke={SP.cream} strokeWidth={u * 0.05} />
          </g>
        ) : (
          <polygon points={pts([[x0 + inset + u * 0.05, yb + 6], [x1 - inset - u * 0.05, yb + 6], [x1 - u * 0.08, yf - 8], [x0 + u * 0.08, yf - 8]])} fill="#2f5a46" stroke={SP.ochre} strokeWidth={3} strokeOpacity={0.6} />
        )}
      </Layer>
      <Layer W={W} H={H} push={push} depth={1} filter={`${id}-near`}>
        {war ? (
          <g>
            {/* pins with shadows, wooden markers, dividers */}
            {Array.from({ length: 16 }, (_, i) => {
              const px = x0 + inset + (x1 - x0 - 2 * inset) * (0.04 + rnd(i + 60) * 0.92);
              const py = yb + (yf - yb) * (0.2 + rnd(i + 61) * 0.65);
              const c = [SP.brick, SP.tealDk, SP.ochre, SP.brickDk][i % 4];
              return (
                <g key={i}>
                  <line x1={px} y1={py} x2={px + u * 0.03} y2={py + u * 0.006} stroke={SP.ink} strokeWidth={3} opacity={0.35} />
                  <line x1={px} y1={py} x2={px} y2={py - u * 0.035} stroke={SP.stoneDk} strokeWidth={2} />
                  <circle cx={px} cy={py - u * 0.035} r={u * 0.012} fill={c} />
                  <circle cx={px - u * 0.004} cy={py - u * 0.039} r={u * 0.004} fill={SP.cream} opacity={0.7} />
                </g>
              );
            })}
            {[0.3, 0.55, 0.7].map((k, i) => (
              <g key={i}>
                <rect x={x0 + (x1 - x0) * k} y={yb + (yf - yb) * (0.4 + i * 0.12)} width={u * 0.06} height={u * 0.03} fill={i === 1 ? SP.brick : SP.wood} />
                <rect x={x0 + (x1 - x0) * k} y={yb + (yf - yb) * (0.4 + i * 0.12) - u * 0.014} width={u * 0.06} height={u * 0.016} fill={i === 1 ? "#c86a50" : SP.sandDk} />
              </g>
            ))}
            <path d={`M${x0 + (x1 - x0) * 0.2},${yf - u * 0.03} L${x0 + (x1 - x0) * 0.24},${yb + (yf - yb) * 0.3} L${x0 + (x1 - x0) * 0.27},${yf - u * 0.04}`} fill="none" stroke={SP.stone} strokeWidth={4} />
            <rect x={x0 + (x1 - x0) * 0.62} y={yf - u * 0.06} width={(x1 - x0) * 0.18} height={u * 0.022} fill={SP.sand} transform={`rotate(-4 ${x0 + (x1 - x0) * 0.62} ${yf})`} />
          </g>
        ) : (
          <g>
            {/* papers, books, inkwell + quill, banker's lamp */}
            {[0.3, 0.38, 0.55, 0.62].map((k, i) => {
              const px = x0 + (x1 - x0) * k, py = yb + (yf - yb) * (0.25 + (i % 2) * 0.2);
              const pw = u * 0.2, ph = (yf - yb) * 0.55;
              return (
                <g key={i} transform={`rotate(${(rnd(i + 80) - 0.5) * 14} ${px} ${py})`}>
                  <polygon points={pts([[px + ph * 0.3, py], [px + pw + ph * 0.3, py], [px + pw, py + ph], [px, py + ph]])} fill={i === 2 ? SP.ochreLt : SP.cream} />
                  {[0.25, 0.45, 0.65].map((q) => (
                    <line key={q} x1={px + ph * 0.3 * (1 - q) + pw * 0.12} y1={py + ph * q} x2={px + ph * 0.3 * (1 - q) + pw * 0.8} y2={py + ph * q} stroke={SP.stoneDk} strokeWidth={2} opacity={0.5} />
                  ))}
                </g>
              );
            })}
            {[0, 1, 2].map((i) => (
              <rect key={i} x={x0 + (x1 - x0) * 0.08 + i * 4} y={yb + (yf - yb) * 0.5 - (i + 1) * u * 0.04} width={u * 0.26 - i * 10} height={u * 0.04} fill={[SP.brickDk, SP.tealDk, SP.sandDk][i]} stroke={SP.cream} strokeWidth={1.5} strokeOpacity={0.4} />
            ))}
            <g transform={`translate(${x0 + (x1 - x0) * 0.47} ${yb + (yf - yb) * 0.55})`}>
              <path d={`M${-u * 0.035},0 h${u * 0.07} l${-u * 0.008},${-u * 0.06} h${-u * 0.054}Z`} fill="#1f2c3a" />
              <rect x={-u * 0.022} y={-u * 0.075} width={u * 0.044} height={u * 0.018} fill={SP.ochre} />
              <rect x={-u * 0.026} y={-u * 0.055} width={u * 0.01} height={u * 0.045} fill={SP.tealLt} opacity={0.5} />
              <path d={`M${u * 0.005},${-u * 0.07} Q${u * 0.06},${-u * 0.2} ${u * 0.16},${-u * 0.27} Q${u * 0.1},${-u * 0.16} ${u * 0.012},${-u * 0.07}Z`} fill={SP.cream} stroke={SP.stoneDk} strokeWidth={1.5} />
            </g>
            <BankerLamp x={lx} y={yb + (yf - yb) * 0.45} u={u} glow={L.lamp} />
          </g>
        )}
      </Layer>
      {!war && (
        <Layer W={W} H={H} push={push} depth={1}>
          <g style={{ mixBlendMode: "screen" }}>
            <ellipse cx={lx - u * 0.05} cy={yb + (yf - yb) * 0.6} rx={u * 0.6} ry={u * 0.12} fill={`url(#${id}-lampPool)`} />
            <circle cx={lx} cy={yb + (yf - yb) * 0.45 - u * 0.25} r={u * 0.5} fill={`url(#${id}-lampHalo)`} />
          </g>
        </Layer>
      )}
      {war && (
        <Layer W={W} H={H} push={push} depth={0.9}>
          {/* hanging lamp over the table with a soft cone of light and a pool on the map */}
          {(() => {
            const hx = W * 0.5, hy = H * (P ? 0.28 : 0.13), sw = u * 0.2;
            return (
              <g>
                <polygon points={pts([[hx - sw * 0.7, hy], [hx + sw * 0.7, hy], [x1 - inset * 2, yf], [x0 + inset * 2, yf]])} fill={`url(#${id}-cone)`} filter={`url(#${id}-soft)`} style={{ mixBlendMode: "screen" }} />
                <ellipse cx={hx} cy={(yb + yf) / 2} rx={(x1 - x0) * 0.36} ry={(yf - yb) * 0.7} fill={`url(#${id}-lampPool)`} style={{ mixBlendMode: "screen" }} />
                <line x1={hx} y1={-10} x2={hx} y2={hy - sw * 0.5} stroke={SP.ink} strokeWidth={4} />
                <path d={`M${hx - sw * 0.12},${hy - sw * 0.55} h${sw * 0.24} L${hx + sw},${hy} Q${hx},${hy + sw * 0.12} ${hx - sw},${hy}Z`} fill="#24443a" stroke={SP.ink} strokeWidth={2} />
                <path d={`M${hx - sw * 0.05},${hy - sw * 0.5} L${hx - sw * 0.75},${hy - sw * 0.05}`} stroke={SP.tealLt} strokeWidth={4} opacity={0.5} strokeLinecap="round" />
                <ellipse cx={hx} cy={hy + 2} rx={sw * 0.95} ry={sw * 0.09} fill="#fff1c0" opacity={0.6 + 0.4 * L.lamp} />
                <circle cx={hx} cy={hy + sw * 0.1} r={sw * 1.6} fill={`url(#${id}-lampHalo)`} style={{ mixBlendMode: "screen" }} />
              </g>
            );
          })()}
        </Layer>
      )}
      <MoodGrade W={W} H={H} t={t} mood={mood} />
    </svg>
  );
}

export const SetOffice: SetDef = { Back, Front, stage: stageFor };
