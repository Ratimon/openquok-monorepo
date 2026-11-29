// m57 demo episode "Where Thailand's province lines came from": the cold open, chapter 1
// (stop 1 Bueng Kan, the newest line) and the contents page with all 24 chapters of the full ~52 min episode, which walks
// back from the newest line to the oldest. Timings are estimated narration (no TTS). Every claim: m57-research.md.
// Pure data: the scene (src/styles/m57.tsx) draws it, tools/m57-long.ts plans the cheap render from MOTION.
import { clock, type Win } from "./m57-cheap";

export const SECONDS = 40;

/** Every animation window of the scene, in seconds. The frame is still outside these (audited by tools/m57-long.ts). */
export const T = {
  provDraw: [0.3, 3.6] as Win,
  titleOut: [3.3, 3.8] as Win,
  docIn: [3.9, 4.4] as Win,
  docWrite: [4.3, 6.4] as Win,
  docHl: [6.5, 7.0] as Win,
  docOut: [9.7, 10.2] as Win,
  bkRing: [7.6, 8.5] as Win,
  bkTag: [8.2, 8.6] as Win,
  wipe1: { a: 10.2, b: 14.6 }, // page wipe in at a, lifts off by b (windows below)
  camCut: 12.0,
  reveal: [13.85, 15.6] as Win, // ink-wash reveal of the close-up from Bueng Kan
  tab: [14.7, 15.1] as Win,
  mekong: [14.5, 15.3] as Win,
  oldNk: [14.3, 15.9] as Win,
  oldNkFill: [15.0, 16.2] as Win,
  dry: [15.4, 16.8] as Win, // the wet place wash dries to its resting tone
  nkLabel: [16.2, 16.6] as Win,
  nkSubOut: [22.3, 22.7] as Win,
  boxes: [18.5, 19.1, 19.7, 20.3],
  districtLines: [19.1, 20.4] as Win,
  camPush: [22.4, 23.8] as Win,
  bkDistrict0: 22.9, // + 0.3 per district, 0.4 each
  card: [23.2, 23.7] as Win,
  cardWrite: [23.5, 25.0] as Win,
  cardOut: [29.9, 30.4] as Win,
  bkLabel: [25.5, 26.0] as Win,
  newLine: [26.8, 28.6] as Win,
  bold: [27.2, 27.7] as Win,
  annot: [28.4, 28.9] as Win,
  pond: [30.8, 31.8] as Win,
  stamp: [31.4, 31.75] as Win,
  pondNote: [31.8, 32.2] as Win,
  closeOut: [33.6, 34.0] as Win, // panels and labels leave before the index
  wipe2: 34.0,
  index: 34.45, // index page draws over [index, index + 3.0]
};

export type Cap = { a: number; b: number; text: string; hl?: [word: string, at: number][] };
export const CAPS: Cap[] = [
  { a: 0.3, b: 3.7, text: "Where did the 77 province borders on Thailand's map come from?", hl: [["77", 1.6]] },
  { a: 3.9, b: 7.1, text: "One answer hides in this line of law from BE 2554", hl: [["2554", 5.4]] },
  { a: 7.3, b: 10.1, text: "We'll walk back line by line, starting with the newest one drawn", hl: [["newest", 8.6]] },
  { a: 14.8, b: 18.3, text: "Before BE 2554 all of this area was Nong Khai province", hl: [["Nong Khai", 16.8]] },
  { a: 18.5, b: 22.3, text: "Provinces divide into districts, districts into subdistricts, subdistricts into villages" },
  { a: 22.5, b: 26.4, text: "The BE 2554 law split off eight eastern districts to form Bueng Kan province", hl: [["eight", 23.2], ["Bueng Kan", 25.2]] },
  { a: 26.6, b: 30.4, text: "The new provincial border follows existing district lines — so the new line is the old line", hl: [["old line", 28.4]] },
  { a: 30.6, b: 34.0, text: "The name Bueng Kan is said to come from a lake with dark water", hl: [["said to", 31.5]] },
  { a: 34.6, b: 38.6, text: "Next stop: BE 2536, when three new provinces appeared at once", hl: [["2536", 35.8]] },
];

// ---------------------------------------------------------------- the full episode's chapters (contents)
/** Chapter rows: place (or theme) of each stop, the year of its line event, a short theme, and the m57.json place. */
const ROWS: { place: string; year: string; theme: string; key?: string; nudge?: [number, number]; dur: number }[] = [
  { place: "Bueng Kan", year: "2554", theme: "The newest line", key: "buengkan", dur: 150 },
  { place: "Sa Kaeo", year: "2536", theme: "Split from Prachin Buri", key: "sakaeo", dur: 125 },
  { place: "Nong Bua Lam Phu", year: "2536", theme: "Split from Udon Thani", key: "nongbua", nudge: [-20, -14], dur: 110 },
  { place: "Amnat Charoen", year: "2536", theme: "Split from Ubon Ratchathani", key: "amnat", nudge: [18, 10], dur: 115 },
  { place: "Mukdahan", year: "2525", theme: "Split from Nakhon Phanom", key: "mukdahan", nudge: [18, -10], dur: 135 },
  { place: "Phayao", year: "2520", theme: "Split from Chiang Rai", key: "phayao", dur: 120 },
  { place: "Yasothon", year: "2515", theme: "Split from Ubon Ratchathani", key: "yasothon", nudge: [-16, 14], dur: 120 },
  { place: "Bangkok & Thon Buri", year: "2514", theme: "Two provinces merged into one", key: "bangkok", nudge: [-4, 20], dur: 150 },
  { place: "Kalasin", year: "2490", theme: "Restored as a province", key: "kalasin", nudge: [-18, -12], dur: 130 },
  { place: "Nonthaburi", year: "2489", theme: "Border returns after the war", key: "nonthaburi", nudge: [-20, -10], dur: 120 },
  { place: "Nakhon Nayok", year: "2486", theme: "Merged into Prachin Buri", key: "nakhonnayok", nudge: [16, -14], dur: 115 },
  { place: "Monthon abolished", year: "2476", theme: "Provinces become the top tier", dur: 160 },
  { place: "Lom Sak", year: "2475", theme: "Merged into Phetchabun", key: "lomsak", nudge: [-20, -8], dur: 110 },
  { place: "Takua Pa", year: "2475", theme: "Merged into Phang Nga", key: "takuapa", nudge: [-20, 0], dur: 105 },
  { place: "Lang Suan", year: "2475", theme: "Merged into Chumphon", key: "langsuan", nudge: [-20, -4], dur: 105 },
  { place: "Sai Buri", year: "2475", theme: "Abolished, divided between two provinces", key: "saiburi", nudge: [20, 4], dur: 110 },
  { place: "Min Buri", year: "2475", theme: "Merged into Bangkok", key: "minburi", nudge: [20, 6], dur: 110 },
  { place: "The word changwat", year: "2459", theme: "Head towns stop being called mueang", dur: 125 },
  { place: "Local administration", year: "2457", theme: "District, subdistrict, village law", dur: 135 },
  { place: "Village & tambon", year: "2440", theme: "RS 116", dur: 120 },
  { place: "Early monthon", year: "2437", theme: "Monthon thesaphiban", dur: 130 },
  { place: "Interior Ministry", year: "2435", theme: "Provincial work centralised", dur: 140 },
  { place: "Four-tier cities", year: "Before 2435", theme: "Ek, tho, tri, chatwa", dur: 135 },
  { place: "Cities without lines", year: "Before maps", theme: "Mandala power", dur: 175 },
];
export const COLD_OPEN = 100;
export const OUTRO = 70;
let at = COLD_OPEN;
export const CHAPTERS = ROWS.map((r, i) => {
  const row = { no: i + 1, place: r.place, year: r.year, theme: r.theme, key: r.key, nudge: r.nudge, start: clock(at), startS: at };
  at += r.dur;
  return row;
});
/** Whole episode length in minutes (cold open + chapters + outro). */
export const EPISODE_MIN = Math.round((at + OUTRO) / 60);

/** Motion windows of the picture: T entries, chapter card and index internals (captions excluded). */
export const MOTION_VISUAL: Win[] = [
  ...Object.values(T).filter((v): v is Win => Array.isArray(v) && v.length === 2),
  ...T.boxes.map((b) => [b, b + 0.95] as Win),
  [T.camCut - 0.05, T.camCut + 0.05],
  [T.bkDistrict0, T.bkDistrict0 + 0.3 * 8 + 0.5],
  [T.wipe1.a, T.wipe1.a + 2.2], // wipe in + card draws itself
  [T.wipe1.b - 0.8, T.wipe1.b],
  [T.wipe2, T.wipe2 + 0.8],
  [T.index, T.index + 3.3],
];
/** Caption fade and highlight windows (only when captions are burned in). */
export const MOTION_CAPS: Win[] = CAPS.flatMap((c) => [[c.a, c.a + 0.3], [c.b - 0.2, c.b], ...(c.hl ?? []).map(([, h]) => [h, h + 0.3])] as Win[]);