// Copied for m58 from the stickbook kit (src/kit/cast/index.tsx); ours. Imports rewired to m58-* copies.
// The cast system: who plays the story. Every cast draws the Stick's props on the Stick's skeleton, so a scene
// written once with <Stick> (poses, beats, anchors, shadows, costume slots) plays with any cast:
//   <CastProvider cast="flat-human"><GasStationNight.Scene … /></CastProvider>
// A channel sets its cast once in src/channel.ts (CAST); Root wraps every view in <ChannelCast>. KIT.md "Cast".
import { useContext, useMemo, type ReactNode } from "react";
import { StickFigure, type StickProps } from "./m58-stick";
import { CastCtx, type CastDraw } from "./m58-cast-context";
import { FLAT_HEAD_K, FlatHuman, HAIR, SKIN } from "./m58-cast-flat-human";
import { Mannequin, MANNEQUIN_FINISH, MANNEQUIN_HEAD_K } from "./m58-cast-mannequin";
import { SIL_HEAD_K, SIL_INK, SilhouetteFigure } from "./m58-cast-silhouette";
import { Chibi, CHIBI_BAND, CHIBI_HEAD_K } from "./m58-chibi";
import type { CastId, CastMember, Who } from "./m58-cast-types";

export { useHeadK } from "./m58-cast-context";
export { Worn } from "./m58-cast-worn";
export { FlatHuman, HAIR, SKIN } from "./m58-cast-flat-human";
export { Mannequin, MANNEQUIN_FINISH } from "./m58-cast-mannequin";
export { SIL_INK, SilhouetteFigure } from "./m58-cast-silhouette";
export { EXPR_HEAD } from "./m58-cast-body";
export { Chibi, CHIBI_BAND, CHIBI_HEAD_K, CHIBI_INK, chibiFrame, chibiHead, chibiTop, type ChibiFrame } from "./m58-chibi";
export type { CastCoat, CastHat, CastId, CastMember, HairStyle, Who } from "./m58-cast-types";

/** One registered cast. `headK` = its head frame / the stick head (r = 120): head-local nodes scale by it. `ink` =
 *  silhouette casts: the colour scene overlays wrapped in <Worn> flood to. */
export type CastDef = { id: CastId; nameEn: string; headK: number; ink?: string; Figure: (p: CastMember) => ReactNode };

export const CASTS: Record<CastId, CastDef> = {
  stick: { id: "stick", nameEn: "Stick figure (white dot head)", headK: 1, Figure: (p) => <StickFigure {...p} /> },
  "flat-human": { id: "flat-human", nameEn: "Flat vector human", headK: FLAT_HEAD_K, Figure: (p) => <FlatHuman {...p} /> },
  silhouette: { id: "silhouette", nameEn: "Backlit silhouette", headK: SIL_HEAD_K, ink: SIL_INK, Figure: (p) => <SilhouetteFigure {...p} /> },
  mannequin: { id: "mannequin", nameEn: "Wooden mannequin", headK: MANNEQUIN_HEAD_K, Figure: (p) => <Mannequin {...p} /> },
  chibi: { id: "chibi", nameEn: "Chibi (big head)", headK: CHIBI_HEAD_K, Figure: (p) => <Chibi {...p} /> },
};

/** Ready chibi identities for the Suez demo (roles, never likenesses). `band` = side colour (CHIBI_BAND). */
export const CHIBI_LOOKS = {
  /** 1799 French army engineer: bicorne, navy tunic, France-blue band with white piping. */
  surveyorFR: { tone: SKIN.light, hair: "short", hairColor: HAIR.brown, hat: "bicorne", coat: "tunic", shirt: "#26386a", pants: "#ece4d0", shoes: "#1f1a1c", band: CHIBI_BAND.fr },
  /** Egyptian canal worker: light robe, turban. */
  labourer: { tone: SKIN.brown, hairColor: HAIR.black, hat: "turban", coat: "robe", shirt: "#ddd2b6", beard: "stubble", band: CHIBI_BAND.eg },
  /** Egyptian canal worker: pale blue-grey robe, white cap, deeper tone. */
  labourerB: { tone: SKIN.deep, hairColor: HAIR.black, hat: "beanie", hatColor: "#f1ece0", coat: "robe", shirt: "#b9c6c8", stache: "thin", band: CHIBI_BAND.eg },
  /** 1859 French canal promoter: frock coat, top hat, grey walrus moustache. */
  promoterFR: { tone: SKIN.light, hair: "short", hairColor: HAIR.grey, age: "elder", hat: "tophat", coat: "frock", shirt: "#2c2a30", pants: "#5a5650", stache: "walrus", band: CHIBI_BAND.fr },
  /** Egyptian official: fez, dark frock coat. */
  officialEG: { tone: SKIN.tan, hairColor: HAIR.black, hat: "fez", coat: "frock", shirt: "#26283a", pants: "#26283a", stache: "thin", band: CHIBI_BAND.eg },
  /** British naval captain: navy tunic, naval cap, beard. */
  captainUK: { tone: SKIN.light, hairColor: HAIR.auburn, hat: "navalcap", coat: "tunic", shirt: "#1d2a4a", pants: "#1d2a4a", beard: "beard", band: CHIBI_BAND.uk },
  /** Lady guest at the opening: long dress, bonnet. */
  guest: { gender: "f", tone: SKIN.porcelain, hair: "bun", hairColor: HAIR.brown, hat: "bonnet", coat: "dress", shirt: "#6d5a9a", band: CHIBI_BAND.neutral },
  /** 1875 British politician: frock coat, curled moustache, goatee, no hat. */
  politicianUK: { tone: SKIN.light, hair: "side", hairColor: HAIR.black, hat: "none", coat: "frock", shirt: "#2a2a30", pants: "#6a6460", stache: "curl", beard: "goatee", band: CHIBI_BAND.uk },
  /** Banker: top hat, waistcoat, spectacles. */
  bankerUK: { tone: SKIN.porcelain, hair: "short", hairColor: HAIR.grey, hat: "tophat", coat: "vest", shirt: "#5a4632", pants: "#3a3836", glasses: true, build: "heavy", band: CHIBI_BAND.uk },
  /** Generic WWI-era soldier, side A: flat brimmed helmet, khaki. */
  soldierA: { tone: SKIN.tan, hairColor: HAIR.brown, hat: "helmet-brodie", coat: "tunic", shirt: "#7a7148", pants: "#6e6642", shoes: "#4a3424", band: CHIBI_BAND.sideA },
  /** Generic WWI-era soldier, side B: round helmet, field grey. */
  soldierB: { tone: SKIN.light, hairColor: HAIR.blond, hat: "helmet-round", coat: "tunic", shirt: "#6b7266", pants: "#5a6058", shoes: "#2a2622", band: CHIBI_BAND.sideB },
} satisfies Record<string, Who>;

/** English role labels for CHIBI_LOOKS (cast sheets, name tags). */
export const CHIBI_LOOK_EN: Record<keyof typeof CHIBI_LOOKS, string> = {
  surveyorFR: "French engineer",
  labourer: "Canal labourer",
  labourerB: "Another labourer",
  promoterFR: "French promoter",
  officialEG: "Egyptian official",
  captainUK: "British captain",
  guest: "Opening guest",
  politicianUK: "British politician",
  bankerUK: "Banker",
  soldierA: "Soldier side A",
  soldierB: "Soldier side B",
};

/** A student's own drawing as a cast member: the image stands on the feet line, faces with `dir`, bobs with the
 *  pose's hip and leans with its spine, so every beat written for the rig still reads. `h` = drawn height in local
 *  units (the rig is about 700 tall). Use the result like a CastDef Figure: `drawnMember(href)(props)`. */
export function drawnMember(href: string, aspect = 0.62, h = 700) {
  return (p: CastMember): ReactNode => {
    const s = p.s ?? 1, dir = p.dir ?? 1;
    const bob = (p.pose.hip[1] + 296) * s;
    const w = h * aspect;
    return (
      <g transform={`translate(${p.x.toFixed(1)} ${(p.y + bob).toFixed(1)}) rotate(${((p.pose.lean - 2) * 0.5 * dir).toFixed(2)}) scale(${(s * dir).toFixed(4)} ${s.toFixed(4)})`}>
        <image href={href} x={-w / 2} y={-h} width={w} height={h} preserveAspectRatio="xMidYMax meet" />
      </g>
    );
  };
}

/** Ten everyday people (our own designs): the default identities when a scene's Stick has no `who`. */
export const TROUPE: Who[] = [
  { gender: "m", tone: SKIN.tan, hair: "short", hairColor: HAIR.black, shirt: "#3d6f8e", pants: "#2e3442" },
  { gender: "f", tone: SKIN.light, hair: "bob", hairColor: HAIR.brown, shirt: "#c4573a", pants: "#2f2d3a" },
  { gender: "m", tone: SKIN.brown, hair: "curly", hairColor: HAIR.black, beard: "stubble", shirt: "#6f8a4a", pants: "#3a3530" },
  { gender: "f", tone: SKIN.porcelain, hair: "ponytail", hairColor: HAIR.auburn, glasses: true, shirt: "#7a5a9a", pants: "#2a2e3a" },
  { gender: "m", tone: SKIN.deep, hair: "buzz", hairColor: HAIR.black, build: "broad", shirt: "#c9a24a", pants: "#33363e" },
  { gender: "f", tone: SKIN.tan, hair: "bun", hairColor: HAIR.black, skirt: true, shirt: "#2f6f6a", pants: "#4a3a52" },
  { gender: "m", tone: SKIN.light, hair: "side", hairColor: HAIR.blond, build: "slim", shirt: "#9a3a4a", pants: "#2c3340" },
  { gender: "f", tone: SKIN.ebony, hair: "long", hairColor: HAIR.black, shirt: "#e0a43a", pants: "#2a2a34" },
  { gender: "m", tone: SKIN.tan, hair: "bald", hairColor: HAIR.grey, age: "elder", glasses: true, beard: "beard", shirt: "#8a7a62", pants: "#3a3530" },
  { gender: "m", tone: SKIN.brown, hair: "short", hairColor: HAIR.black, build: "heavy", beard: "goatee", shirt: "#4a4a6a", pants: "#2e2a26" },
];

/** Default identity for a figure the scene did not cast: a creature (`skin` set) gets messy hair, everyone else a
 *  troupe member picked by its `seed`, so the same seed is the same person in every scene. */
export function autoWho(p: StickProps): Who {
  const seed = p.seed ?? 3;
  const base = TROUPE[(seed * 7 + 3) % TROUPE.length];
  return p.skin ? { ...base, hair: "messy", hairColor: "#2a2620", glasses: false, beard: "none", age: "adult" } : base;
}

/** A cast plus how its people are chosen: `who(p)` names a figure from its Stick props (seed, outfit, skin);
 *  return undefined to fall back to `autoWho`. */
export type CastChoice = { id: CastId; who?: (p: StickProps) => Who | undefined };

/** Puts a cast in charge of every <Stick> below it (and <Cast> without an explicit `cast`). */
export function CastProvider({ cast, children }: { cast: CastId | CastChoice; children: ReactNode }) {
  const id = typeof cast === "string" ? cast : cast.id;
  const pick = typeof cast === "string" ? undefined : cast.who;
  const value = useMemo<CastDraw | null>(() => {
    if (id === "stick") return null;
    const { Figure, headK, ink } = CASTS[id];
    return { id, headK, ink, draw: (p) => <Figure {...p} who={p.who ?? pick?.(p) ?? autoWho(p)} /> };
  }, [id, pick]);
  return <CastCtx.Provider value={value}>{children}</CastCtx.Provider>;
}

/** A figure with `who` typed: the cast in charge draws it, or the one named by `cast` (ignores the provider). */
export function Cast({ cast, ...p }: CastMember & { cast?: CastId }) {
  const ctx = useContext(CastCtx);
  if (cast) {
    const { Figure } = CASTS[cast];
    return <Figure {...p} who={p.who ?? autoWho(p)} />;
  }
  return ctx ? ctx.draw(p) : <StickFigure {...p} />;
}
