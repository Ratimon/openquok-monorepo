// Skins for the satellite family (m28-m43): one scene, many looks, so no two channels built from the same template look
// alike. A skin swaps the basemap grade (WebGL shader), the colour roles, the type pairing, the badge shape, the caption
// box, the sticker border and the guide mascot. Every kit component reads the active skin through useSkin(); colours
// written as SF.* constants in a style are remapped by role (SF.violet -> a1, SF.cyan -> a2 ...), so styles need no
// changes. The default skin is the original "Satellite Fact" look. Skin data: src/kit/skins.ts.
import { createContext, useContext } from "react";
import { F } from "./fonts";

export type Grade = "natural" | "night" | "duotone" | "paper" | "relief" | "mono";
export type BadgeShape = "hex" | "circle" | "square" | "diamond" | "shield" | "ticket";
export type CaptionBox = "glass" | "bar" | "outline" | "tape" | "underline" | "bubble";
export type MascotKind = "pin" | "compass" | "sat" | "drop" | "grain" | "doi";
/** Basemap rendering. "satellite" = the NASA imagery with the skin's grade; the others are map looks drawn by the globe
 * shader from the same baked land / elevation / depth data (public/sat/<name>.look.jpg). */
export type Base = "satellite" | "pastel" | "vivid" | "clay" | "kawaii" | "crayon" | "lowpoly" | "pixel" | "comic" | "glass" | "cloud" | "felt" | "contour" | "notebook";
/** How Region fills a place: tinted glow, pastel flat, its flag, extruded clay, sticker, crayon hatch, faceted, pixel,
 * comic halftone, frosted glass, felt with stitches, or a single accent line. */
export type RegionStyle = "glow" | "pastel" | "flag" | "clay" | "sticker" | "crayon" | "facet" | "pixel" | "comic" | "glass" | "felt" | "line";
/** Label chips and cards. */
export type ChipStyle = "glass" | "pill" | "sticker" | "comic" | "frost" | "felt" | "line" | "pixel" | "paper";
/** Arrows and route lines: dashed glow, bold solid with a white rim, hand-drawn, or stepped pixels. */
export type ArrowStyle = "dash" | "bold" | "hand" | "pixel";
/** Colour roles. a1..a4 = fills/accents (default violet, cyan, rose, lime), muted = earlier/inactive, key = keyword marker. */
export type Role = "a1" | "a2" | "a3" | "a4" | "muted" | "key" | "keyText" | "ink" | "glass" | "text";
/** Basemap colours for the map looks: land low/high, sea shallow/deep, coast edge, line ink, space behind the globe. */
export type MapColors = { land: string; land2: string; sea: string; sea2: string; edge: string; ink: string; space: string };

export type Skin = {
  id: string;
  nameEn: string;
  grade: Grade;
  /** Duotone shadow/highlight, paper tint or mono accent (hex). */
  gradeA: string;
  gradeB: string;
  /** Imagery brightness (1 = as baked). */
  dark: number;
  colors: Record<Role, string>;
  font: { label: string; cap: string };
  badge: BadgeShape;
  caption: CaptionBox;
  sticker: { border: string; width: number; shadow: boolean };
  mascot: MascotKind;
  /** Corner radius scale for cards and chips (1 = default). */
  round: number;
  /** Map look (default: satellite imagery, glow fills, glass chips, dashed arrows). */
  base?: Base;
  map?: MapColors;
  region?: RegionStyle;
  chip?: ChipStyle;
  arrow?: ArrowStyle;
  /** Edge vignette strength scale (0 for light looks). */
  vignette?: number;
};

/** The original Satellite Fact values the styles were written with (role -> hex). */
export const BASE: Record<Role, string> = {
  a1: "#8B5CF6",
  a2: "#22CBEE",
  a3: "#F0468E",
  a4: "#A6E03A",
  muted: "#94A3B8",
  key: "#6EF2D0",
  keyText: "#05201B",
  ink: "#070B10",
  glass: "rgba(7,11,16,0.66)",
  text: "#F7FAFC",
};

export const DEFAULT_SKIN: Skin = {
  id: "fact",
  nameTh: "ดาวเทียมสีจริง (ค่าเริ่มต้น)",
  nameEn: "Satellite Fact",
  descTh: "ภาพดาวเทียมสีจริง สีม่วง ฟ้า ชมพู ป้ายกระจกเข้ม คำเน้นสีมิ้นต์",
  grade: "natural",
  gradeA: "#000000",
  gradeB: "#FFFFFF",
  font: { label: "Barlow Condensed", cap: "IBM Plex Sans" },
  colors: BASE,
  font: { label: "Chakra Petch", cap: "IBM Plex Sans Thai" },
  badge: "hex",
  caption: "glass",
  sticker: { border: "#FFFFFF", width: 1, shadow: true },
  mascot: "pin",
  round: 1,
};

const Ctx = createContext<Skin>(DEFAULT_SKIN);
export const SkinProvider = Ctx.Provider;

const ROLE_OF: Record<string, Role> = Object.fromEntries(Object.entries(BASE).map(([role, hex]) => [hex.toLowerCase(), role as Role]));
/** Map colours of the satellite look (unused by its shader path; overlays read edge/ink). */
const SAT_MAP: MapColors = { land: "#3E4F3B", land2: "#6B6A55", sea: "#1F6369", sea2: "#0F344B", edge: "#FFFFFF", ink: "#05080D", space: "#05080D" };
/** The active skin with every look field resolved, plus helpers. */
export type SkinApi = Skin & {
  base: Base;
  map: MapColors;
  region: RegionStyle;
  chip: ChipStyle;
  arrow: ArrowStyle;
  vignette: number;
  /** True when the UI text is dark (a light look: light cards, no dark vignette). */
  light: boolean;
  /** Maps an SF/base colour to this skin's colour for the same role; other colours pass through. */
  c: (hex: string) => string;
  /** CSS font stacks for labels/numbers and for captions. */
  fl: string;
  fc: string;
};
export function useSkin(): SkinApi {
  const s = useContext(Ctx);
  const n = parseInt(s.colors.text.slice(1, 7), 16);
  const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 128;
  return {
    ...s,
    base: s.base ?? "satellite",
    map: s.map ?? SAT_MAP,
    region: s.region ?? "glow",
    chip: s.chip ?? "glass",
    arrow: s.arrow ?? "dash",
    vignette: s.vignette ?? 1,
    light,
    c: (hex) => {
      const r = ROLE_OF[hex.toLowerCase()];
      return r ? s.colors[r] : hex;
    },
    fl: F(s.font.label),
    fc: F(s.font.cap),
  };
}

/** "#RRGGBB" at opacity a as rgba(); other colour strings pass through unchanged. */
export function alpha(hex: string, a: number) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
