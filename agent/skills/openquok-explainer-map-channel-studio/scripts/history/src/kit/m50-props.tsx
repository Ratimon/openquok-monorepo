// m50 prop library: one consistent set of flat "diorama" tokens for the Why-on-the-Map look.
// prop shares the same grammar so a channel never mixes styles shot to shot: ink outline, two flat tones (lit face +
// shade face), a cream top highlight, and a soft ground shadow. Local units: the prop stands on (0, 0), about 100 wide,
// growing up (negative y). <Prop> places one in SCREEN px on an exact map point and pops it in (k 0..1) with a small
// drop, an overshoot and a dust ring, so a prop can land on the spoken word.
// Military props carry plain banners only (no national, royal or religious emblems).
import type { ReactNode } from "react";
import { backOut, clamp01, easeOut, lerp } from "./core";

export type PropKind = "fort" | "wall" | "army" | "elephants" | "ship" | "aircraft" | "jungle" | "river" | "pass" | "rice";

export const PROP_EN: Record<PropKind, string> = {
  fort: "Fort",
  wall: "City wall",
  army: "Army",
  elephants: "War elephants",
  ship: "Junk",
  aircraft: "Aircraft",
  jungle: "Jungle",
  river: "River",
  pass: "Mountain pass",
  rice: "Rice paddy",
};

/** Shared tones. `team` colours (army banners) come from the scene. */
export const PT = {
  ink: "#241C14",
  cream: "#FFF4DC",
  brick: "#C98A5A",
  brickShade: "#9C6340",
  brickTop: "#E3AE7C",
  stone: "#B9A27E",
  stoneShade: "#8C7759",
  leaf: "#4E8B3A",
  leafShade: "#2F6128",
  leafLit: "#7DB356",
  rice: "#9CC95E",
  riceShade: "#6E9C3C",
  water: "#3E86C2",
  waterLit: "#9FD3F2",
  hull: "#7A4B2A",
  hullShade: "#55321B",
  sail: "#EAD6AA",
  sailShade: "#C9AE7C",
  grey: "#8F8B86",
  greyShade: "#6C6863",
  steel: "#B4C1CC",
  steelShade: "#7F8E9B",
  rock: "#A88E6A",
  rockShade: "#7B6448",
} as const;

const S = { stroke: PT.ink, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Fort() {
  return (
    <g>
      <path d="M-48 0L48 0L41 -40L-41 -40Z" fill={PT.brick} {...S} />
      <path d="M14 0L48 0L41 -40L12 -40Z" fill={PT.brickShade} />
      <path d="M-48 0L48 0L41 -40L-41 -40Z" fill="none" {...S} />
      {[-30, -18, -6].map((y) => <path key={y} d={`M${-44 + (y + 40) * -0.02} ${y}H${44}`} stroke={PT.brickTop} strokeWidth={1.6} opacity={0.55} />)}
      <path d="M-44 -40H44V-48H-44Z" fill={PT.brickTop} {...S} />
      {[-40, -24, -8, 8, 24].map((x) => <rect key={x} x={x} y={-56} width={10} height={9} fill={PT.brickTop} {...S} strokeWidth={2.4} />)}
      <path d="M-15 -48V-72H15V-48" fill={PT.brick} {...S} />
      <path d="M4 -48V-72H15V-48Z" fill={PT.brickShade} />
      <path d="M-15 -48V-72H15V-48" fill="none" {...S} />
      {[-17, -3, 9].map((x) => <rect key={x} x={x} y={-79} width={8} height={7} fill={PT.brickTop} {...S} strokeWidth={2.2} />)}
      <path d="M-9 0V-14A9 9 0 0 1 9 -14V0Z" fill={PT.ink} />
      <path d="M0 -79V-108" {...S} />
      <path d="M1 -107L26 -100L1 -93Z" fill="#D8442B" {...S} strokeWidth={2.4} />
    </g>
  );
}

function Wall() {
  return (
    <g>
      <path d="M-56 0H56V-26H-56Z" fill={PT.stone} {...S} />
      <path d="M-56 -8H56" stroke={PT.stoneShade} strokeWidth={2} opacity={0.6} />
      {[-52, -38, 26, 40].map((x) => <rect key={x} x={x} y={-34} width={10} height={8} fill={PT.stone} {...S} strokeWidth={2.4} />)}
      <path d="M-20 0V-46H20V0Z" fill={PT.stone} {...S} />
      <path d="M6 0V-46H20V0Z" fill={PT.stoneShade} />
      <path d="M-20 0V-46H20V0Z" fill="none" {...S} />
      {[-20, -6, 8].map((x) => <rect key={x} x={x} y={-54} width={10} height={8} fill={PT.stone} {...S} strokeWidth={2.4} />)}
      <path d="M-10 0V-18A10 10 0 0 1 10 -18V0Z" fill={PT.ink} />
    </g>
  );
}

/** A 3 x 5 block of spearmen on an isometric pad with a plain banner in the team colour. */
function Army({ team }: { team: string }) {
  const men: ReactNode[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      const x = -34 + c * 16 + r * 7, y = -6 - r * 9;
      men.push(
        <g key={`${r}-${c}`}>
          <path d={`M${x + 4} ${y - 14}L${x + 7} ${y - 34}`} stroke={PT.ink} strokeWidth={2} strokeLinecap="round" />
          <path d={`M${x - 4} ${y}V${y - 10}A4 4 0 0 1 ${x + 4} ${y - 10}V${y}Z`} fill={team} {...S} strokeWidth={2} />
          <circle cx={x} cy={y - 14} r={4.2} fill={PT.cream} {...S} strokeWidth={2} />
        </g>,
      );
    }
  }
  return (
    <g>
      <path d="M-50 2L38 2L52 -24L-36 -24Z" fill={team} opacity={0.22} stroke={team} strokeWidth={2.5} strokeDasharray="5 5" />
      <path d="M-44 -26V-80" {...S} />
      <path d="M-44 -80H-12V-60H-44Z" fill={team} {...S} strokeWidth={2.6} />
      <circle cx={-28} cy={-70} r={5} fill={PT.cream} />
      {men}
    </g>
  );
}

function Elephant({ x, y, sc = 1 }: { x: number; y: number; sc?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${sc})`}>
      {[-12, -4, 6, 13].map((lx, i) => <rect key={lx} x={lx - 3} y={-14} width={6.5} height={14} rx={2} fill={i % 2 ? PT.greyShade : PT.grey} {...S} strokeWidth={2} />)}
      <ellipse cx={0} cy={-20} rx={18} ry={12} fill={PT.grey} {...S} />
      <path d="M8 -28C20 -34 30 -28 28 -17C27 -10 30 -4 33 -1" fill="none" stroke={PT.ink} strokeWidth={7.5} strokeLinecap="round" />
      <path d="M8 -28C20 -34 30 -28 28 -17C27 -10 30 -4 33 -1" fill="none" stroke={PT.grey} strokeWidth={3.5} strokeLinecap="round" />
      <ellipse cx={14} cy={-24} rx={6} ry={8} fill={PT.greyShade} {...S} strokeWidth={2} />
      <path d="M27 -14Q34 -14 36 -19" fill="none" stroke={PT.cream} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M-12 -30H6V-42H-12Z" fill="#C0392B" {...S} strokeWidth={2} />
      <path d="M-15 -42L-3 -50L9 -42Z" fill={PT.brickTop} {...S} strokeWidth={2} />
    </g>
  );
}

function Elephants() {
  return (
    <g>
      <Elephant x={-30} y={-14} sc={0.85} />
      <Elephant x={-4} y={-6} sc={0.92} />
      <Elephant x={24} y={2} />
    </g>
  );
}

function Ship() {
  return (
    <g>
      <path d="M-58 4Q-30 -4 0 4T58 4" fill="none" stroke={PT.waterLit} strokeWidth={3} opacity={0.9} />
      <path d="M-50 -16Q-44 0 0 0Q40 0 54 -20L40 -16L-38 -14Z" fill={PT.hull} {...S} />
      <path d="M-50 -16Q-44 0 0 0Q14 0 24 -2L20 -15L-38 -14Z" fill={PT.hullShade} opacity={0.5} />
      <path d="M-50 -16Q-44 0 0 0Q40 0 54 -20L40 -16L-38 -14Z" fill="none" {...S} />
      <path d="M-16 -15V-92M16 -15V-76" {...S} />
      <path d="M-40 -86H-16V-24H-46Z" fill={PT.sail} {...S} />
      <path d="M-14 -90H12L14 -26H-14Z" fill={PT.sailShade} {...S} />
      <path d="M18 -72H40L44 -26H18Z" fill={PT.sail} {...S} />
      {[-74, -60, -46, -34].map((y) => <path key={y} d={`M-44 ${y}H12M18 ${y + 4}H42`} stroke={PT.ink} strokeWidth={1.6} opacity={0.6} />)}
      <path d="M-16 -92L-4 -97L-16 -100Z" fill="#D8442B" {...S} strokeWidth={2} />
    </g>
  );
}

function Aircraft() {
  return (
    <g>
      <g transform="translate(0 -46)">
        <path d="M-52 -2L52 -8L52 2L-52 8Z" fill={PT.steel} {...S} />
        <path d="M-6 -30C2 -30 6 -10 6 10C6 26 2 34 -2 34C-6 34 -10 26 -10 10C-10 -10 -12 -30 -6 -30Z" fill={PT.steel} {...S} />
        <path d="M-2 -30C2 -26 6 -10 6 10C6 26 2 34 -2 34Z" fill={PT.steelShade} opacity={0.7} />
        <path d="M-20 28L16 26L16 33L-20 35Z" fill={PT.steel} {...S} />
        <path d="M-14 -34H2" stroke={PT.ink} strokeWidth={3.5} strokeLinecap="round" />
        <circle cx={-4} cy={-14} r={4} fill={PT.waterLit} {...S} strokeWidth={2} />
      </g>
    </g>
  );
}

function Tree({ x, y, r, tone = 0 }: { x: number; y: number; r: number; tone?: number }) {
  return (
    <g>
      <rect x={x - 3} y={y - r * 0.9} width={6} height={r * 0.9} fill={PT.hull} {...S} strokeWidth={2} />
      <circle cx={x} cy={y - r * 1.5} r={r} fill={tone ? PT.leafShade : PT.leaf} {...S} />
      <circle cx={x - r * 0.3} cy={y - r * 1.75} r={r * 0.45} fill={PT.leafLit} opacity={0.75} />
    </g>
  );
}

function Jungle() {
  return (
    <g>
      <Tree x={-26} y={-6} r={20} tone={1} />
      <path d="M28 -8Q24 -40 30 -64" fill="none" {...S} strokeWidth={4.5} />
      <path d="M28 -8Q24 -40 30 -64" fill="none" stroke={PT.hull} strokeWidth={2} />
      {[-150, -110, -60, -20, 20].map((a) => (
        <path key={a} d={`M30 -64Q${30 + 22 * Math.cos((a * Math.PI) / 180)} ${-64 + 22 * Math.sin((a * Math.PI) / 180) - 8} ${30 + 30 * Math.cos((a * Math.PI) / 180)} ${-64 + 30 * Math.sin((a * Math.PI) / 180) + 4}`} fill="none" stroke={PT.leaf} strokeWidth={6} strokeLinecap="round" />
      ))}
      <Tree x={4} y={2} r={23} />
    </g>
  );
}

function River() {
  return (
    <g>
      <path d="M-56 -22L0 -48L56 -22L0 4Z" fill="#E6D6AE" {...S} />
      <path d="M-56 -22L0 4L56 -22V-14L0 12L-56 -14Z" fill={PT.rock} {...S} />
      <path d="M-38 -30C-14 -30 -8 -16 10 -16C24 -16 30 -26 38 -32L46 -26C36 -18 26 -8 10 -8C-12 -8 -16 -20 -30 -18Z" fill={PT.water} {...S} strokeWidth={2.4} />
      <path d="M-24 -22Q-18 -25 -12 -21M8 -12Q14 -15 20 -12" fill="none" stroke={PT.waterLit} strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
}

function Pass() {
  return (
    <g>
      <path d="M-58 0L-26 -70L-6 -30L-2 0Z" fill={PT.rock} {...S} />
      <path d="M-26 -70L-6 -30L-2 0L-22 0Z" fill={PT.rockShade} />
      <path d="M-58 0L-26 -70L-6 -30L-2 0Z" fill="none" {...S} />
      <path d="M-4 0L24 -56L58 0Z" fill={PT.rock} {...S} />
      <path d="M24 -56L58 0H32Z" fill={PT.rockShade} />
      <path d="M-4 0L24 -56L58 0Z" fill="none" {...S} />
      <path d="M-34 -56L-26 -70L-18 -55L-24 -58Z" fill={PT.cream} opacity={0.8} />
      <path d="M2 4Q-8 -10 2 -20T0 -40" fill="none" stroke={PT.cream} strokeWidth={3.5} strokeDasharray="5 6" strokeLinecap="round" />
    </g>
  );
}

/** Paddy tile; `wet` 0..1 floods it (blue water rises over the rows, the tufts drown). */
function Rice({ wet = 0 }: { wet?: number }) {
  const rows = [-34, -26, -18, -10];
  return (
    <g>
      <path d="M-56 -20L0 -46L56 -20L0 6Z" fill={PT.rice} {...S} />
      <path d="M-56 -20L0 6L56 -20V-13L0 13L-56 -13Z" fill={PT.riceShade} {...S} />
      {rows.map((y, i) => <path key={y} d={`M${-40 + i * 6} ${y + 14 + i * 2}L${16 + i * 6} ${y - 12 + i * 2}`} stroke={PT.riceShade} strokeWidth={3} strokeLinecap="round" opacity={1 - wet} />)}
      {rows.map((y, i) => [0, 1, 2, 3].map((j) => {
        const x = -30 + i * 9 + j * 13, yy = y + 10 + i * 2 - j * 6;
        return <path key={`${i}${j}`} d={`M${x} ${yy}l-3 -8M${x} ${yy}l0 -10M${x} ${yy}l3 -8`} stroke={PT.leafShade} strokeWidth={2} strokeLinecap="round" opacity={1 - wet * 0.85} />;
      }))}
      {wet > 0 && (
        <g opacity={clamp01(wet * 1.4)}>
          <path d="M-56 -20L0 -46L56 -20L0 6Z" fill={PT.water} opacity={0.75} />
          <path d="M-30 -18Q-24 -21 -18 -18M6 -26Q12 -29 18 -26M-6 -6Q0 -9 6 -6" fill="none" stroke={PT.waterLit} strokeWidth={2.6} strokeLinecap="round" />
        </g>
      )}
      <path d="M-56 -20L0 -46L56 -20L0 6Z" fill="none" {...S} />
    </g>
  );
}

function Body({ kind, team, wet }: { kind: PropKind; team: string; wet: number }) {
  switch (kind) {
    case "fort": return <Fort />;
    case "wall": return <Wall />;
    case "army": return <Army team={team} />;
    case "elephants": return <Elephants />;
    case "ship": return <Ship />;
    case "aircraft": return <Aircraft />;
    case "jungle": return <Jungle />;
    case "river": return <River />;
    case "pass": return <Pass />;
    case "rice": return <Rice wet={wet} />;
  }
}

/**
 * One prop standing on screen point (x, y). `size` = drawn width in px. `k` 0..1 pops it in (drop + overshoot + dust
 * ring); `out` 0..1 shrinks it away. `bob` (seconds) gives ships and aircraft a slow idle sway. `face` -1 mirrors it.
 */
export function Prop({ kind, x, y, size, k, out = 0, team = "#D8442B", wet = 0, bob, face = 1, dim = 0 }: { kind: PropKind; x: number; y: number; size: number; k: number; out?: number; team?: string; wet?: number; bob?: number; face?: 1 | -1; dim?: number }) {
  if (k <= 0 || out >= 1) return null;
  const s = (size / 100) * backOut(clamp01(k)) * (1 - easeOut(clamp01(out)));
  const drop = -(1 - easeOut(clamp01(k / 0.6))) * size * 0.5;
  const ring = clamp01((k - 0.35) / 0.65);
  const sway = bob === undefined ? 0 : Math.sin(bob * 1.7) * (kind === "aircraft" ? 4 : 2);
  const lift = kind === "aircraft" ? -size * 0.25 : 0;
  return (
    <g opacity={clamp01(k * 3) * (1 - dim * 0.55)}>
      <ellipse cx={x} cy={y + 2} rx={size * 0.5 * clamp01(k) * (kind === "aircraft" ? 0.6 : 1)} ry={size * 0.13 * clamp01(k)} fill="#000" opacity={kind === "aircraft" ? 0.18 : 0.3} />
      {ring > 0 && ring < 1 && <ellipse cx={x} cy={y} rx={lerp(size * 0.3, size * 0.85, ring)} ry={lerp(size * 0.1, size * 0.28, ring)} fill="none" stroke={PT.cream} strokeWidth={3} opacity={0.8 * (1 - ring)} />}
      <g transform={`translate(${x.toFixed(1)} ${(y + drop + lift + sway).toFixed(1)}) scale(${(s * face).toFixed(4)} ${s.toFixed(4)})`}>
        <Body kind={kind} team={team} wet={wet} />
      </g>
    </g>
  );
}
