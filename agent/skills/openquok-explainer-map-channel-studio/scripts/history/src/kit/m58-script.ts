// m58 demo script: "Why the Suez Canal changed the world" (facts and sources: src/kit/m58-research.md). One narrator (Gemini
// Charon) and short character lines (Puck / Leda). tools/m58-vo.ts voices every line, measures it and writes
// src/kit/m58-timing.json (start + duration per line); without a voice take it writes estimated timings. The scene
// and the audio mix both read the timeline through `timeline()`, so every chip, stamp and cut fires on its word.
import timing from "./m58-timing.json";
import { P } from "./m58-chrome";

export type RoleId = "N" | "surveyor" | "labourer" | "guest" | "captain" | "politician";
export const ROLES: Record<RoleId, { name?: string; voice: string; color: string; style: string }> = {
  N: { voice: "Charon", color: P.sea, style: "narrator" },
  surveyor: { name: "French surveyor", voice: "Puck", color: P.fr, style: "char" },
  labourer: { name: "Canal digger", voice: "Puck", color: P.eg, style: "char" },
  guest: { name: "Guest at the ceremony", voice: "Leda", color: "#5f8f9a", style: "char" },
  captain: { name: "British sea captain", voice: "Puck", color: P.uk, style: "char" },
  politician: { name: "British politician", voice: "Puck", color: P.uk, style: "char" },
};

/** One spoken line. `hl` = keywords highlighted in the caption on their spoken time; `pause` = silence before it. */
export type LineDef = { id: string; who: RoleId; text: string; hl?: string[]; pause?: number };
export const LINES: LineDef[] = [
  { id: "n1", who: "N", text: "Ships from London to Bombay once had to round Africa — roughly 20,000 kilometres", hl: ["Africa", "20,000"], pause: 0.3 },
  { id: "n2", who: "N", text: "Until someone dug a shortcut through the desert — only 164 kilometres long", hl: ["shortcut", "164"] },
  { id: "c1", who: "surveyor", text: "You can't dig it. The Red Sea is almost ten metres higher.", pause: 0.35 },
  { id: "n3", who: "N", text: "That figure was wrong. This is the story of the canal that shrank the world", hl: ["wrong", "shrunk the world"] },
  { id: "n4", who: "N", text: "25 April 1859 — Egyptian peasants, about twenty thousand at a time, were corvée-laboured to dig by hand", hl: ["twenty thousand", "corvée"], pause: 0.7 },
  { id: "c2", who: "labourer", text: "Is the Red Sea going to flood us?", pause: 0.2 },
  { id: "n6", who: "N", text: "17 November 1869 — opening day. The French flagship led the procession", hl: ["opening day", "led"], pause: 0.7 },
  { id: "n7", who: "N", text: "But legend says that on the eve of the ceremony a British warship dimmed its lights and sneaked ahead to the front", hl: ["legend", "dimmed"], pause: 1.3 },
  { id: "c3", who: "guest", text: "Hey — who's blocking our bow?", pause: 0.3 },
  { id: "c4", who: "captain", text: "Sorry, chaps. Bit dark out." },
  { id: "n9", who: "N", text: "In 1875 Britain, which had opposed it, bought roughly 44 percent of the canal's shares", hl: ["opposed", "44"], pause: 1.2 },
  { id: "c5", who: "politician", text: "Buy first — let Parliament ratify later", pause: 0.2 },
  { id: "n10", who: "N", text: "The sea route from London to Bombay shrank by about 8,000 kilometres — and the Red Sea never flooded anyone", hl: ["8,000", "never flooded"], pause: 0.4 },
  { id: "n11", who: "N", text: "But in 1956 this canal would become a flashpoint for war", hl: ["1956", "flashpoint"], pause: 2.7 },
];

/** Estimated speaking rate in code points per second: the reference long form ran 11.9 while speaking; a
 *  Short runs brisker (~14), character lines a touch slower. */
export const EST_RATE = { N: 14, char: 12 };
/** Silence after a line: narrator breath, or the beat after a character line (music drops out there). */
export const GAP = { N: 0.22, char: 0.55 };
const TAIL = 2.4;

export type Timed = LineDef & { a: number; d: number; b: number };
type TimingFile = { voiced: boolean; lines: Record<string, number> };
/** The episode timeline: timed lines, lookup by id, word-time lookup, total seconds, and whether it is voiced. */
export type Timeline = { lines: Timed[]; by: Record<string, Timed>; at: (id: string, word?: string) => number; seconds: number; voiced: boolean };

/** The line timeline: measured durations from m58-timing.json (or estimates), pauses and gaps laid end to end. */
export function timeline(durations: Record<string, number> = (timing as TimingFile).lines): Timeline {
  let t = 0;
  const lines: Timed[] = LINES.map((l) => {
    const char = l.who !== "N";
    const d = durations[l.id] ?? l.text.replace(/\s/g, "").length / (char ? EST_RATE.char : EST_RATE.N);
    const a = t + (l.pause ?? 0);
    t = a + d + (char ? GAP.char : GAP.N);
    return { ...l, a, d, b: a + d };
  });
  const by = Object.fromEntries(lines.map((l) => [l.id, l])) as Record<string, Timed>;
  /** Spoken time of `word` inside line `id` (character-proportional estimate, 0.08 s lead). */
  const at = (id: string, word?: string) => {
    const l = by[id];
    if (!word) return l.a;
    const i = l.text.indexOf(word);
    if (i < 0) throw new Error(`m58 script: "${word}" not in ${id}`);
    return l.a + (l.d * i) / l.text.length - 0.08;
  };
  return { lines, by, at, seconds: t + TAIL, voiced: (timing as TimingFile).voiced };
}

export type Cutaway = { set: "survey" | "dig" | "quay" | "office"; a: number; b: number };
/** Cutaway windows (map elsewhere): the iris opens on a + 0..0.5 s and closes back onto the pin over b − 0.5..b. */
export function cutaways(tl: Timeline): Cutaway[] {
  const { by } = tl;
  return [
    { set: "survey", a: by.c1.a - 0.55, b: by.n3.a + 0.35 },
    { set: "dig", a: tl.at("n4", "corvée") - 0.3, b: by.c2.b + 0.5 },
    { set: "quay", a: by.c3.a - 0.6, b: by.c4.b + 1.55 },
    { set: "office", a: by.c5.a - 0.6, b: by.c5.b + 0.5 },
  ];
}