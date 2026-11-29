// m60 inset stage: a small painted set for 1785 mainland Southeast Asia (a fourth set on the m58 set contract,
// src/kit/m58-set-kit.tsx: Back / Front / stage, Sky, Layer, MoodGrade) played by the m58 chibi cast (m58-cast.tsx).
// The stage always draws at STAGE_W x STAGE_H (16:9) and the HUD's StageFrame scales it into the panel, so one blocking
// fits 9:16 and 16:9. Roles only: soldiers, officers, porters, townspeople. No king, prince or named hero is drawn.
//   camp     army camp at night: ridge line, tents, banners on poles, a campfire
//   hall     timber pavilion for a war council: posts, hanging map, lamp, table with a map
//   jungle   forest trail at dawn in mist (supply line)
//   wall     town palisade of pointed logs at sunset, wall walk (Thalang)
//   pass     mountain pass at dusk, the trail winding back west
import type { ReactNode } from "react";
import { CastProvider, Cast } from "./m58-cast";
import { HAIR, SKIN } from "./m58-cast-flat-human";
import type { Who } from "./m58-cast-types";
import { Layer, MoodGrade, SetDefs, Sky, SP, stageFor, type Mood, type SetDef, type SetProps } from "./m58-set-kit";
import { POSES, type Pose } from "./m58-stick";
import { STAGE_SIDE } from "./m60-hud";

export const STAGE_W = 1280, STAGE_H = 720;

// ---------------------------------------------------------------- the set
const DEFAULT_MOOD: Record<string, Mood> = { camp: "night", hall: "warm", jungle: "fog", wall: "warm", pass: "dust" };

function Ridge({ W, y, amp, seed, fill }: { W: number; y: number; amp: number; seed: number; fill: string }) {
  const pts: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * W * 1.2 - W * 0.1;
    const h = Math.sin(i * 0.9 + seed) * 0.5 + Math.sin(i * 2.3 + seed * 2) * 0.3 + Math.sin(i * 0.31 + seed * 5) * 0.6;
    pts.push(`${x.toFixed(0)} ${(y - amp * (0.6 + h * 0.5)).toFixed(0)}`);
  }
  return <path d={`M${-W * 0.1} ${y + 400} L${pts.join(" L")} L${W * 1.1} ${y + 400}Z`} fill={fill} />;
}

function Tent({ x, y, w, c }: { x: number; y: number; w: number; c: string }) {
  return (
    <g>
      <path d={`M${x - w / 2} ${y} L${x} ${y - w * 0.62} L${x + w / 2} ${y}Z`} fill={c} />
      <path d={`M${x} ${y - w * 0.62} L${x + w * 0.12} ${y} L${x - w * 0.08} ${y}Z`} fill="#000" opacity={0.25} />
      <line x1={x} y1={y - w * 0.62} x2={x} y2={y - w * 0.8} stroke={SP.woodDk} strokeWidth={4} />
    </g>
  );
}

function Banner({ x, y, h, c, t, seed }: { x: number; y: number; h: number; c: string; t: number; seed: number }) {
  const wv = Math.sin(t * 3 + seed) * 8;
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - h} stroke={SP.woodDk} strokeWidth={5} />
      <path d={`M${x} ${y - h} Q${x + 40} ${y - h + 8 + wv} ${x + 78} ${y - h + wv} L${x + 70} ${y - h + 40 + wv} Q${x + 36} ${y - h + 48 - wv} ${x} ${y - h + 44}Z`} fill={c} />
    </g>
  );
}

function Tree({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return (
    <g>
      <rect x={x - 6 * s} y={y - 120 * s} width={12 * s} height={120 * s} fill={SP.woodDk} />
      <ellipse cx={x} cy={y - 150 * s} rx={70 * s} ry={58 * s} fill={c} />
      <ellipse cx={x - 40 * s} cy={y - 120 * s} rx={46 * s} ry={36 * s} fill={c} />
      <ellipse cx={x + 42 * s} cy={y - 118 * s} rx={44 * s} ry={34 * s} fill={c} />
    </g>
  );
}

function Back({ W, H, t, push = 0, variant = "camp", mood: m, flags }: SetProps) {
  const banner = flags?.[0]?.[0] ?? STAGE_SIDE.burma;
  const mood = m ?? DEFAULT_MOOD[variant] ?? "day";
  const id = `m60s-${variant}-${mood}`;
  const floor = stageFor(W, H).floorY;
  const night = mood === "night";
  const ground = variant === "pass" ? "#9c7a4e" : variant === "jungle" ? "#4d6b45" : variant === "hall" ? SP.wood : night ? "#2c3b2e" : "#7d8a52";
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <SetDefs id={id} />
      <Layer W={W} H={H} push={push} depth={0}>
        <Sky W={W} h={H * 0.75} mood={mood} id={id} />
        {night && Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 337) % W} cy={(i * 97) % (H * 0.45)} r={i % 5 ? 1.4 : 2.4} fill="#fff" opacity={0.35 + 0.3 * Math.sin(t * 2 + i)} />)}
        {(mood === "warm" || mood === "dust") && variant !== "hall" && <circle cx={W * 0.72} cy={H * 0.34} r={46} fill="#ffe2a8" opacity={0.85} />}
        {night && <circle cx={W * 0.8} cy={H * 0.16} r={30} fill="#eef3ff" opacity={0.9} />}
      </Layer>
      {variant !== "hall" && (
        <Layer W={W} H={H} push={push} depth={0.25} filter={`${id}-far`}>
          <Ridge W={W} y={H * 0.56} amp={120} seed={1} fill={night ? "#1d2b40" : variant === "pass" ? "#b48d64" : "#6f8c86"} />
          <Ridge W={W} y={H * 0.64} amp={80} seed={4} fill={night ? "#16202e" : variant === "pass" ? "#9a7550" : "#557466"} />
        </Layer>
      )}
      <Layer W={W} H={H} push={push} depth={0.55} filter={`${id}-mid`}>
        {variant === "hall" ? (
          <>
            <rect x={0} y={0} width={W} height={floor} fill="#5a3b24" />
            <rect x={0} y={0} width={W} height={70} fill="#7a2e22" />
            <path d={`M0 70 ${Array.from({ length: 17 }, (_, i) => `Q${i * 80 + 40} 110 ${(i + 1) * 80} 70`).join(" ")}`} fill="#7a2e22" />
            {[0.08, 0.36, 0.64, 0.92].map((f) => (
              <rect key={f} x={W * f - 16} y={60} width={32} height={floor - 60} fill={SP.woodDk} />
            ))}
            <rect x={W * 0.4} y={H * 0.2} width={W * 0.28} height={H * 0.3} fill="#e8d7ae" stroke={SP.woodDk} strokeWidth={8} />
            <path d={`M${W * 0.43} ${H * 0.42} Q${W * 0.5} ${H * 0.26} ${W * 0.56} ${H * 0.4} T${W * 0.65} ${H * 0.3}`} fill="none" stroke={SP.brick} strokeWidth={5} strokeDasharray="10 8" />
            <circle cx={W * 0.25} cy={H * 0.3} r={16} fill="#ffd27a" />
            <circle cx={W * 0.25} cy={H * 0.3} r={60} fill="#ffd27a" opacity={0.18 + 0.04 * Math.sin(t * 6)} />
          </>
        ) : variant === "wall" ? (
          <>
            <rect x={0} y={H * 0.42} width={W} height={floor - H * 0.42} fill="#6a4a2e" />
            {Array.from({ length: 26 }, (_, i) => (
              <path key={i} d={`M${i * 52} ${floor} L${i * 52} ${H * 0.36} L${i * 52 + 26} ${H * 0.3} L${i * 52 + 52} ${H * 0.36} L${i * 52 + 52} ${floor}Z`} fill={i % 2 ? "#7c5634" : "#8a6240"} stroke={SP.woodDk} strokeWidth={3} />
            ))}
            <rect x={0} y={H * 0.6} width={W} height={14} fill={SP.woodDk} />
          </>
        ) : variant === "camp" ? (
          <>
            <Tent x={W * 0.12} y={floor - 40} w={200} c="#6a5a7a" />
            <Tent x={W * 0.9} y={floor - 30} w={240} c="#5a4a6e" />
            <Tent x={W * 0.7} y={floor - 70} w={150} c="#4a3e5e" />
            <Banner x={W * 0.3} y={floor - 30} h={260} c={banner} t={t} seed={1} />
            <Banner x={W * 0.58} y={floor - 60} h={230} c={banner} t={t} seed={2} />
          </>
        ) : variant === "jungle" ? (
          <>
            {[0.05, 0.22, 0.78, 0.95].map((f, i) => (
              <Tree key={f} x={W * f} y={floor - 20} s={1.3 + (i % 2) * 0.3} c={i % 2 ? "#2f5a3a" : "#3a6b42"} />
            ))}
            <path d={`M${W * 0.3} ${floor} Q${W * 0.5} ${floor - 90} ${W * 0.62} ${H * 0.62}`} fill="none" stroke="#a98a5a" strokeWidth={60} opacity={0.6} />
          </>
        ) : (
          <>
            <path d={`M${W * 0.1} ${floor} Q${W * 0.35} ${H * 0.66} ${W * 0.55} ${H * 0.62} T${W * 0.95} ${H * 0.56}`} fill="none" stroke="#c9a06a" strokeWidth={40} opacity={0.7} />
            <Tree x={W * 0.08} y={floor - 10} s={1.1} c="#5a6a3a" />
          </>
        )}
      </Layer>
      <Layer W={W} H={H} push={push} depth={0.8} filter={`${id}-near`}>
        <rect x={-W * 0.1} y={floor - 12} width={W * 1.2} height={H - floor + 20} fill={ground} />
      </Layer>
    </svg>
  );
}

function Front({ W, H, t, push = 0, variant = "camp", mood: m }: SetProps) {
  const mood = m ?? DEFAULT_MOOD[variant] ?? "day";
  const floor = stageFor(W, H).floorY;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Layer W={W} H={H} push={push} depth={1}>
        {variant === "camp" && (
          <g>
            <ellipse cx={W * 0.5} cy={floor + 24} rx={260} ry={60} fill="#ffb24a" opacity={0.16 + 0.05 * Math.sin(t * 9)} />
            <path d={`M${W * 0.5 - 40} ${floor + 30} L${W * 0.5} ${floor - 40 - 10 * Math.sin(t * 11)} L${W * 0.5 + 40} ${floor + 30}Z`} fill="#ff9a3a" />
            <path d={`M${W * 0.5 - 20} ${floor + 30} L${W * 0.5} ${floor - 10 - 8 * Math.sin(t * 13)} L${W * 0.5 + 20} ${floor + 30}Z`} fill="#ffe27a" />
          </g>
        )}
        {variant === "hall" && (
          <g>
            <rect x={W * 0.3} y={floor - 30} width={W * 0.4} height={40} fill={SP.woodDk} />
            <rect x={W * 0.32} y={floor - 44} width={W * 0.36} height={18} fill="#e8d7ae" />
          </g>
        )}
        {variant === "wall" && <rect x={0} y={floor - 92} width={W} height={H} fill="#5c3d24" stroke={SP.woodDk} strokeWidth={4} />}
        {variant === "jungle" && [0.0, 0.18, 0.84, 1.0].map((f) => <ellipse key={f} cx={W * f} cy={floor + 40} rx={140} ry={70} fill="#24432c" />)}
      </Layer>
      <MoodGrade W={W} H={H} t={t} mood={mood} />
    </svg>
  );
}

/** The m60 set on the m58 set contract (16:9 stage, floor at 86 %). */
export const SetSiam: SetDef = { Back, Front, stage: (W, H) => stageFor(W, H) };

// ---------------------------------------------------------------- the cast (roles, not likenesses)
export const LOOKS = {
  siamSoldier: { tone: SKIN.tan, hair: "buzz", hairColor: HAIR.black, shirt: "#a8322c", pants: "#2c2a33", shoes: "#3a2a20", band: STAGE_SIDE.siam },
  siamSoldierB: { tone: SKIN.brown, hair: "buzz", hairColor: HAIR.black, shirt: "#7a2f4a", pants: "#3a3040", shoes: "#3a2a20", band: STAGE_SIDE.siam },
  siamOfficer: { tone: SKIN.tan, hair: "buzz", hairColor: HAIR.black, coat: "vest", shirt: "#c9a24a", pants: "#3a2a3a", stache: "thin", band: STAGE_SIDE.siam },
  burmaSoldier: { tone: SKIN.tan, hat: "turban", hatColor: "#efe6d2", hairColor: HAIR.black, shirt: "#3c5a3a", pants: "#5a2f4a", shoes: "#3a2a20", band: STAGE_SIDE.burma },
  burmaSoldierB: { tone: SKIN.brown, hat: "turban", hatColor: "#d8c8a8", hairColor: HAIR.black, shirt: "#4a4a2e", pants: "#3a2f5a", shoes: "#3a2a20", band: STAGE_SIDE.burma },
  burmaOfficer: { tone: SKIN.light, hat: "turban", hatColor: "#d9b45a", hairColor: HAIR.black, coat: "robe", shirt: "#5a2f5a", stache: "thin", band: STAGE_SIDE.burma },
  porter: { tone: SKIN.brown, hair: "short", hairColor: HAIR.black, shirt: "#c8b48a", pants: "#5a4a3a", band: STAGE_SIDE.burma },
  townsman: { tone: SKIN.tan, hair: "short", hairColor: HAIR.black, shirt: "#3d6f8e", pants: "#2e3442", band: STAGE_SIDE.siam },
  townswoman: { gender: "f", tone: SKIN.tan, hair: "bun", hairColor: HAIR.black, skirt: true, shirt: "#8a4a6a", pants: "#4a2f3a", band: STAGE_SIDE.siam },
  elder: { tone: SKIN.tan, hair: "short", hairColor: HAIR.grey, age: "elder", shirt: "#6a5a42", pants: "#3a3530", band: STAGE_SIDE.siam },
} satisfies Record<string, Who>;
type Look = keyof typeof LOOKS;

const blinkOf = (t: number, seed: number) => (((t + seed * 0.37) % 3.7) < 0.12 ? 1 : 0);
const breathe = (p: Pose, t: number, seed: number): Pose => ({ ...p, hip: [p.hip[0], p.hip[1] + Math.sin(t * 2.2 + seed) * 4] });
const walk = (t: number, seed: number): Pose => {
  const ph = Math.sin(t * 7 + seed);
  return { ...POSES.stand, hip: [0, -296 + Math.abs(ph) * -10], feet: [[-40 + ph * 50, 0], [40 - ph * 50, 0]], hands: [[-34 - ph * 30, -252], [46 + ph * 30, -250]] };
};

type Actor = { look: Look; slot: number; dir: 1 | -1; pose: (t: number) => Pose; face?: (t: number) => "neutral" | "joy" | "angry" | "scared" | "sad" | "surprised" | "sly" | "thinking"; hold?: "staff" | "sword" | "torch" | "scroll" | "lantern"; s?: number; dx?: (t: number) => number };
export type StageScene = { set: string; mood?: Mood; actors: Actor[] };

const P = (p: Pose) => () => p;
/** Stage scenes by id. Times inside are seconds since the stage opened. */
export const SCENES: Record<string, StageScene> = {
  camp: {
    set: "camp",
    actors: [
      { look: "burmaSoldier", slot: 0, dir: 1, pose: P(POSES.stand), hold: "staff" },
      { look: "burmaOfficer", slot: 1, dir: 1, pose: (t) => (t > 1.2 ? POSES.point : POSES.stand), face: (t) => (t > 1.2 ? "sly" : "neutral") },
      { look: "burmaSoldierB", slot: 3, dir: -1, pose: P(POSES.raise), hold: "torch", face: () => "joy" },
    ],
  },
  march: {
    set: "pass",
    actors: [0, 1, 2, 3].map((i) => ({ look: (i % 2 ? "burmaSoldierB" : "burmaSoldier") as Look, slot: i, dir: 1 as const, pose: (t: number) => walk(t, i * 1.3), hold: "staff" as const, s: 0.92, dx: (t: number) => t * 26 })),
  },
  council: {
    set: "hall",
    actors: [
      { look: "siamOfficer", slot: 1, dir: 1, pose: (t) => (t > 0.8 ? POSES.point : POSES.think), face: (t) => (t > 0.8 ? "sly" : "thinking") },
      { look: "siamSoldier", slot: 0, dir: 1, pose: P(POSES.stand), hold: "staff" },
      { look: "elder", slot: 3, dir: -1, pose: P(POSES.think), face: () => "thinking" },
      { look: "siamSoldierB", slot: 2, dir: -1, pose: (t) => (t > 1.6 ? POSES.pointUp : POSES.stand), face: (t) => (t > 1.6 ? "joy" : "neutral") },
    ],
  },
  raid: {
    set: "jungle",
    actors: [
      { look: "porter", slot: 2, dir: -1, pose: (t) => walk(t * 1.6, 2), face: () => "scared", dx: (t) => t * 40 },
      { look: "porter", slot: 3, dir: -1, pose: (t) => walk(t * 1.6, 4), face: () => "scared", dx: (t) => t * 46 },
      { look: "siamSoldier", slot: 0, dir: 1, pose: P(POSES.raise), hold: "sword", face: () => "angry" },
      { look: "siamSoldierB", slot: 1, dir: 1, pose: P(POSES.raise), hold: "staff", face: () => "angry" },
    ],
  },
  wall: {
    set: "wall",
    actors: [
      { look: "townswoman", slot: 1, dir: 1, pose: (t) => (t > 1 ? POSES.raise : POSES.stand), hold: "staff", face: (t) => (t > 1 ? "angry" : "neutral") },
      { look: "townsman", slot: 0, dir: 1, pose: P(POSES.stand), hold: "staff" },
      { look: "elder", slot: 2, dir: 1, pose: P(POSES.point), face: () => "surprised" },
      { look: "townswoman", slot: 3, dir: -1, pose: P(POSES.stand), hold: "torch" },
    ],
  },
  retreat: {
    set: "pass",
    mood: "warm",
    actors: [0, 1, 2].map((i) => ({ look: (i === 1 ? "burmaOfficer" : "burmaSoldier") as Look, slot: i + 1, dir: -1 as const, pose: (t: number) => walk(t * 0.8, i), face: () => "sad" as const, hold: i === 1 ? undefined : ("staff" as const), dx: (t: number) => -t * 22 })),
  },
  victory: {
    set: "camp",
    mood: "day",
    actors: [
      { look: "siamSoldier", slot: 0, dir: 1, pose: P(POSES.raise), hold: "staff", face: () => "joy" },
      { look: "siamOfficer", slot: 1, dir: 1, pose: P(POSES.pointUp), face: () => "joy" },
      { look: "townswoman", slot: 2, dir: -1, pose: P(POSES.raise), face: () => "joy" },
      { look: "siamSoldierB", slot: 3, dir: -1, pose: P(POSES.raise), hold: "sword", face: () => "joy" },
    ],
  },
};

/** One stage scene at `t` seconds since it opened, drawn at STAGE_W x STAGE_H. */
export function StageView({ id, t }: { id: string; t: number }) {
  const sc = SCENES[id];
  if (!sc) throw new Error(`m60 stage: no scene ${id}`);
  const W = STAGE_W, H = STAGE_H;
  const st = SetSiam.stage(W, H);
  const push = Math.min(1, t / 8);
  const variant = id === "victory" ? "camp" : sc.set;
  const cast: ReactNode = (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <CastProvider cast="chibi">
        {sc.actors.map((a, i) => {
          const x = st.slots[a.slot] + (a.dx?.(t) ?? 0);
          const s = st.s * (a.s ?? 1);
          const seed = i * 5 + 3;
          return (
            <g key={i}>
              <ellipse cx={x} cy={st.floorY + 4 * s} rx={130 * s} ry={26 * s} fill="#0a0806" opacity={0.3} />
              <Cast x={x} y={st.floorY} s={s} dir={a.dir} pose={breathe(a.pose(t), t, seed)} face={a.face?.(t) ?? "neutral"} t={t} seed={seed} who={LOOKS[a.look]} hold={a.hold ? { kind: a.hold } : undefined} blink={blinkOf(t, seed)} />
            </g>
          );
        })}
      </CastProvider>
    </svg>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden" }}>
      <Back W={W} H={H} t={t} push={push} variant={variant} mood={sc.mood} flags={id === "victory" ? [[STAGE_SIDE.siam]] : undefined} />
      {cast}
      <Front W={W} H={H} t={t} push={push} variant={variant} mood={sc.mood} />
    </div>
  );
}
