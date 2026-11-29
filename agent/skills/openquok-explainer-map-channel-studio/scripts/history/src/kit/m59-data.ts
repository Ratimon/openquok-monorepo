// m59 The Whole War, Day by Day: the demo war's dataset, shared by the bake (tools/bake/m59.ts) and the scene.
// Franco-Prussian War, 19 Jul 1870 (France declares war) to 10 May 1871 (Treaty of Frankfurt). Dates, places and
// figures with two sources each: src/kit/m59-research.md. Day 0 = 19 Jul 1870; days are fractional in the engine.
// The German-held zones (ZONES) are our schematic reading of documented town captures and siege lines, interpolated
// day by day; they are APPROXIMATE and the clip says so on screen.

export type LL = [lon: number, lat: number];

const D0 = Date.UTC(1870, 6, 19);
/** War day of an ISO date (1870-08-06 -> 18). */
export const dayOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - D0) / 86400000);
};
/** Calendar date of a war day (integer part). */
export const dateOf = (day: number) => {
  const dt = new Date(D0 + Math.floor(day) * 86400000);
  return { d: dt.getUTCDate(), m: dt.getUTCMonth() + 1, y: dt.getUTCFullYear() };
};
export const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "num" = 06/08/1870; "long" = 6 Aug 1870. BE = CE + 543. */
export type DateMode = "num" | "long";
export const fmtDate = (day: number, mode: DateMode) => {
  const { d, m, y } = dateOf(day);
  return { main: mode === "num" ? `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}` : `${d} ${EN_MONTHS[m - 1]} ${y}`, be: y + 543, ce: y };
};

export const ARMISTICE = dayOf("1871-01-28"); // 193
export const TREATY = dayOf("1871-05-10"); // 295
export const EMPIRE = dayOf("1871-01-18");

// ---------------------------------------------------------------- the 60 s clock (scene and sound cut share it)
/** Ticker starts at RUN, reaches the armistice at ARM at a constant rate, holds, races to the treaty, then the card. */
export const CLOCK = { RUN: 0.8, ARM: 46.0, SKIP0: 47.6, SKIP1: 49.0, RESULT: 49.4 };
export const RATE = dayOf("1871-01-28") / (CLOCK.ARM - CLOCK.RUN); // ~4.3 war days per second
/** Scene second of a war day (before the armistice). */
export const tOf = (day: number) => CLOCK.RUN + day / RATE;

// ---------------------------------------------------------------- German-held zones in France (keyframes)
// One or more rings per date (lon/lat, any winding); cells inside are German-held at that date. Rings may spill into
// Germany / Belgium / Switzerland (only French cells count). Between keyframes the bake interpolates each cell's
// capture day from its distance to the old and the new line (a signed-distance morph).
export type Zone = { iso: string; note: string; rings: LL[][] };
const NORTH_SEP: LL[] = [[4.3, 49.7], [3.6, 49.6], [2.9, 49.45], [2.6, 49.3], [2.15, 49.1]];
export const ZONES: Zone[] = [
  { iso: "1870-08-03", note: "Before contact: German troops still on home soil", rings: [] },
  { iso: "1870-08-06", note: "Wissembourg 4 .. · Wörth + Spicheren 6 ..", rings: [[[7.55, 49.12], [8.3, 49.1], [8.3, 48.85], [7.75, 48.86], [7.6, 48.93]], [[6.7, 49.25], [7.1, 49.25], [7.1, 49.1], [6.75, 49.12]]] },
  { iso: "1870-08-12", note: "", rings: [[[6.25, 49.5], [8.3, 49.3], [8.3, 48.7], [7.75, 48.72], [7.35, 48.68], [7.0, 48.75], [6.5, 48.85], [6.3, 49.0], [6.35, 49.25]]] },
  { iso: "1870-08-19", note: "Gravelotte Metz  StrasbourgToul", rings: [[[5.75, 49.45], [8.3, 49.3], [8.3, 48.35], [7.55, 48.4], [7.1, 48.5], [6.7, 48.45], [6.2, 48.5], [5.85, 48.6], [5.75, 48.85]]] },
  { iso: "1870-08-26", note: "", rings: [[[5.0, 49.55], [5.5, 49.6], [8.3, 49.3], [8.3, 48.3], [7.1, 48.4], [6.0, 48.3], [5.0, 48.55], [4.5, 48.7], [4.4, 49.0], [4.7, 49.3]]] },
  { iso: "1870-09-02", note: "Sedan", rings: [[[4.75, 49.85], [5.3, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 48.3], [7.1, 48.35], [6.0, 48.25], [5.0, 48.5], [4.3, 48.75], [4.2, 49.2], [4.5, 49.6]]] },
  {
    iso: "1870-09-19",
    note: "Paris investment begins",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 48.4], [7.6, 48.42], [7.0, 48.45], [6.5, 48.5], [5.7, 48.32], [5.1, 48.42], [4.5, 48.52], [3.5, 48.45], [2.7, 48.48], [2.3, 48.55], [1.95, 48.62], [1.95, 48.95], ...NORTH_SEP.slice().reverse()]],
  },
  {
    iso: "1870-10-11",
    note: "Orléans 11 ..  12 ..",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 48.25], [7.6, 48.22], [7.05, 48.1], [6.45, 48.12], [5.6, 48.05], [5.1, 48.1], [4.1, 48.2], [3.3, 48.15], [2.6, 47.98], [2.15, 47.82], [1.85, 47.82], [1.65, 48.05], [1.55, 48.4], [1.45, 48.75], [1.7, 49.0], ...NORTH_SEP.slice().reverse()]],
  },
  {
    iso: "1870-10-31",
    note: "Metz surrenders 27 ..  31 .. Belfort",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.45], [6.3, 47.42], [5.5, 47.2], [5.0, 47.2], [4.7, 47.45], [4.2, 47.9], [3.3, 48.1], [2.6, 47.95], [2.15, 47.8], [1.8, 47.8], [1.35, 48.05], [1.3, 48.45], [1.35, 48.78], [1.6, 49.05], ...NORTH_SEP.slice().reverse()]],
  },
  {
    iso: "1870-11-08",
    note: "Coucy",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.45], [6.3, 47.42], [5.5, 47.2], [5.0, 47.2], [4.7, 47.45], [4.2, 47.9], [3.3, 48.1], [2.6, 47.95], [2.15, 47.8], [1.8, 47.8], [1.35, 48.05], [1.3, 48.45], [1.35, 48.78], [1.6, 49.05], ...NORTH_SEP.slice().reverse()]],
  },
  {
    iso: "1870-11-09",
    note: "Coucy: Orléans",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.45], [6.3, 47.42], [5.5, 47.2], [5.0, 47.2], [4.7, 47.45], [4.2, 47.9], [3.3, 48.1], [2.6, 47.98], [2.25, 48.08], [1.9, 48.2], [1.5, 48.3], [1.3, 48.5], [1.35, 48.78], [1.6, 49.05], ...NORTH_SEP.slice().reverse()]],
  },
  {
    iso: "1870-11-28",
    note: "Amiens 27-28 .. · Le Bourget 28 ..",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.45], [6.3, 47.42], [5.5, 47.2], [5.0, 47.2], [4.7, 47.45], [4.2, 47.9], [3.3, 48.05], [2.6, 47.95], [2.3, 48.03], [1.9, 48.15], [1.45, 48.28], [1.25, 48.5], [1.3, 48.8], [1.45, 49.15], [1.75, 49.55], [2.0, 49.92], [2.45, 50.0], [2.95, 49.92], [3.5, 49.78], [4.3, 49.75]]],
  },
  {
    iso: "1870-12-06",
    note: "Orléans falls a second time 4 ..  5 ..",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.45], [6.3, 47.42], [5.5, 47.2], [5.0, 47.2], [4.7, 47.45], [4.2, 47.9], [3.3, 47.95], [2.65, 47.68], [1.95, 47.78], [1.6, 47.76], [1.25, 48.05], [1.25, 48.4], [1.3, 48.7], [1.15, 49.05], [0.95, 49.35], [1.15, 49.6], [1.5, 49.85], [1.9, 49.95], [2.45, 50.0], [2.95, 49.92], [3.5, 49.78], [4.3, 49.75]]],
  },
  {
    iso: "1870-12-26",
    note: "16 ..",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.45], [6.3, 47.42], [5.5, 47.2], [5.0, 47.2], [4.7, 47.45], [4.2, 47.9], [3.3, 47.95], [2.65, 47.65], [1.95, 47.7], [1.4, 47.55], [1.0, 47.75], [0.95, 48.1], [1.1, 48.45], [1.15, 48.75], [1.0, 49.05], [0.85, 49.35], [1.1, 49.65], [1.45, 49.95], [1.9, 50.02], [2.45, 50.0], [2.95, 49.95], [3.5, 49.8], [4.3, 49.75]]],
  },
  {
    iso: "1870-12-31",
    note: "27 ..",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.5], [6.3, 47.55], [5.7, 47.75], [5.0, 47.85], [4.3, 47.95], [3.3, 47.95], [2.65, 47.65], [1.95, 47.7], [1.4, 47.55], [1.0, 47.75], [0.95, 48.1], [1.1, 48.45], [1.15, 48.75], [1.0, 49.05], [0.85, 49.35], [1.1, 49.65], [1.45, 49.95], [1.9, 50.02], [2.45, 50.0], [2.95, 49.95], [3.5, 49.8], [4.3, 49.75]]],
  },
  {
    iso: "1871-01-19",
    note: "Le Mans 12 ..  16 ..  19 .. Saint-Quentin 19 ..",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.5], [6.4, 47.45], [6.0, 47.3], [5.6, 47.25], [5.3, 47.5], [5.0, 47.75], [4.3, 47.9], [3.3, 47.9], [2.65, 47.6], [1.95, 47.62], [1.3, 47.4], [0.7, 47.3], [0.05, 47.62], [-0.3, 47.95], [-0.2, 48.35], [0.25, 48.7], [0.55, 49.1], [0.8, 49.4], [1.1, 49.7], [1.45, 49.97], [1.9, 50.05], [2.45, 50.03], [3.0, 50.0], [3.5, 49.85], [4.3, 49.75]]],
  },
  {
    iso: "1871-01-28",
    note: "Armistice: Paris surrenders; fighting in the east until 1 Feb",
    rings: [[[4.85, 49.85], [5.4, 49.75], [5.8, 49.55], [8.3, 49.3], [8.3, 47.55], [7.55, 47.5], [7.0, 47.5], [6.6, 47.45], [6.2, 47.33], [5.7, 47.0], [5.4, 47.05], [5.3, 47.45], [5.0, 47.75], [4.3, 47.9], [3.3, 47.9], [2.65, 47.6], [1.95, 47.62], [1.3, 47.4], [0.7, 47.3], [0.05, 47.62], [-0.3, 47.95], [-0.2, 48.35], [0.25, 48.7], [0.55, 49.1], [0.8, 49.4], [1.1, 49.7], [1.45, 49.97], [1.9, 50.05], [2.45, 50.03], [3.0, 50.0], [3.5, 49.85], [4.3, 49.75]]],
  },
];

// ---------------------------------------------------------------- fortresses under siege
// r in degrees of latitude (Paris: the investment line ran ~15-20 km from the centre). to = surrender day (null =
// never taken in this war; `lifted` = the day the siege ended anyway). The bake keeps every cell inside r French
// until `to`, then closes the pocket inward.
export type Siege = { id: string; label: string; ll: LL; r: number; from: string; to: string | null; lifted?: string; icon: boolean };
export const SIEGES: Siege[] = [
  { id: "strasbourg", label: "Strasbourg", ll: [7.75, 48.58], r: 0.11, from: "1870-08-14", to: "1870-09-28", icon: true },
  { id: "toul", label: "Toul", ll: [5.89, 48.68], r: 0.07, from: "1870-08-16", to: "1870-09-23", icon: false },
  { id: "metz", label: "Metz", ll: [6.18, 49.12], r: 0.15, from: "1870-08-19", to: "1870-10-27", icon: true },
  { id: "paris", label: "Paris", ll: [2.35, 48.86], r: 0.14, from: "1870-09-19", to: "1871-01-28", icon: true },
  { id: "soissons", label: "Soissons", ll: [3.32, 49.38], r: 0.06, from: "1870-09-24", to: "1870-10-16", icon: false },
  { id: "verdun", label: "Verdun", ll: [5.38, 49.16], r: 0.07, from: "1870-08-24", to: "1870-11-08", icon: false },
  { id: "thionville", label: "Thionville", ll: [6.17, 49.36], r: 0.06, from: "1870-11-13", to: "1870-11-24", icon: false },
  { id: "phalsbourg", label: "Phalsbourg", ll: [7.26, 48.77], r: 0.05, from: "1870-08-10", to: "1870-12-12", icon: false },
  { id: "mezieres", label: "Mézières", ll: [4.72, 49.77], r: 0.06, from: "1870-12-20", to: "1871-01-02", icon: false },
  { id: "peronne", label: "Perronne", ll: [2.93, 49.93], r: 0.06, from: "1870-12-27", to: "1871-01-09", icon: false },
  { id: "longwy", label: "Longwy", ll: [5.76, 49.52], r: 0.05, from: "1871-01-16", to: "1871-01-25", icon: false },
  { id: "belfort", label: "Belfort", ll: [6.86, 47.64], r: 0.11, from: "1870-11-03", to: null, lifted: "1871-02-18", icon: true },
  { id: "bitche", label: "Bitche", ll: [7.43, 49.05], r: 0.05, from: "1870-08-08", to: null, icon: false },
  { id: "langres", label: "Langres", ll: [5.33, 47.86], r: 0.06, from: "1870-11-01", to: null, icon: false },
];

// ---------------------------------------------------------------- events (battle flashes + headline log)
// kind: battle = burst + name plate; siege = fortress falls (burst + plate); politics = headline only.
// wG / wF = the battle's killed + wounded (rounded, from its Wikipedia infobox) used ONLY as weights to shape the
// cumulative death curves; pG / pF = prisoners taken from that side, same use. Nothing per battle is shown as a fact.
export type Ev = {
  iso: string; days?: number; ll: LL; label: string; kick: string; head?: string; kind: "battle" | "siege" | "politics";
  win?: "de" | "fr"; wG?: number; wF?: number; pF?: number; dx?: number; dy?: number;
};
export const EVENTS: Ev[] = [
  { iso: "1870-07-19", ll: [2.35, 48.86], label: "France declares war", kick: "19 Jul 1870", head: "France declares war on Prussia", kind: "politics" },
  { iso: "1870-08-04", ll: [7.94, 49.04], label: "Wissembourg", kick: "First battle on French soil", kind: "battle", win: "de", wG: 1550, wF: 1300, pF: 1000, dy: -1 },
  { iso: "1870-08-06", ll: [7.74, 48.94], label: "Wörth", kick: "MacMahon's army retreats", head: "Two defeats in one day: Wörth and Spicheren", kind: "battle", win: "de", wG: 10640, wF: 11000, pF: 9200, dy: 1 },
  { iso: "1870-08-06", ll: [6.95, 49.2], label: "Spicheren", kick: "Lorraine opens", kind: "battle", win: "de", wG: 4870, wF: 4080, pF: 2000, dx: -1 },
  { iso: "1870-08-14", ll: [6.26, 49.12], label: "Borny", kick: "Outside Metz", kind: "battle", win: "de", wG: 5000, wF: 3600, dx: 1 },
  { iso: "1870-08-16", days: 1, ll: [5.88, 49.1], label: "Mars-la-Tour", kick: "Cuts retreat from Metz", kind: "battle", win: "de", wG: 15800, wF: 16000, pF: 1000, dy: -1 },
  { iso: "1870-08-18", days: 1, ll: [6.03, 49.15], label: "Gravelotte", kick: "The war's largest battle", head: "Gravelotte: main French army trapped in Metz", kind: "battle", win: "de", wG: 20160, wF: 12280, pF: 4420, dy: 1 },
  { iso: "1870-08-30", ll: [5.05, 49.55], label: "Beaumont", kick: "Relief column for Metz beaten", kind: "battle", win: "de", wG: 3500, wF: 4800, pF: 3000, dx: -1, dy: 1 },
  { iso: "1870-09-01", days: 1, ll: [4.94, 49.7], label: "Sedan", kick: "Emperor surrenders", head: "Sedan: Napoleon III captured, ~100,000 prisoners", kind: "battle", win: "de", wG: 9000, wF: 18000, pF: 125000, dy: -1 },
  { iso: "1870-09-04", ll: [2.35, 48.86], label: "Paris proclaims republic", kick: "Second Empire ends", head: "Paris proclaims Third Republic, fights on", kind: "politics" },
  { iso: "1870-09-19", ll: [2.22, 48.78], label: "Siege of Paris", kick: "Paris cut off", head: "Paris encircled", kind: "battle", win: "de", wG: 400, wF: 700, dy: 1 },
  { iso: "1870-09-28", ll: [7.75, 48.58], label: "Strasbourg falls", kick: "Besieged ~6 weeks", kind: "siege", win: "de", pF: 17000, dx: 1 },
  { iso: "1870-10-11", ll: [1.91, 47.9], label: "Orléans", kick: "Germans take it", kind: "battle", win: "de", wG: 900, wF: 2000, pF: 1800 },
  { iso: "1870-10-27", ll: [6.18, 49.12], label: "Metz surrenders", kick: "~170,000–190,000 prisoners", head: "Metz surrenders — largest prisoner haul", kind: "siege", win: "de", pF: 180000, dy: -1 },
  { iso: "1870-11-09", ll: [1.7, 47.93], label: "Coucy", kick: "French win, retake Orléans", head: "French victory at Coucy, Orléans retaken", kind: "battle", win: "fr", wG: 1300, wF: 1500, dy: 1 },
  { iso: "1870-11-27", ll: [2.42, 49.85], label: "Amiens", kick: "Northern front", kind: "battle", win: "de", wG: 1300, wF: 1400, dy: -1 },
  { iso: "1870-11-28", ll: [2.43, 48.07], label: "Le Bourget", kick: "Army of the Loire blocked", kind: "battle", win: "de", wG: 900, wF: 4000, pF: 1800, dy: 1 },
  { iso: "1870-11-30", days: 2, ll: [2.55, 48.8], label: "Champigny", kick: "Paris sortie fails", kind: "battle", win: "de", wG: 6200, wF: 9500, dx: 1 },
  { iso: "1870-12-02", ll: [1.73, 48.1], label: "Loigny", kick: "Army of the Loire broken", kind: "battle", win: "de", wG: 4100, wF: 7000, pF: 2500, dy: -1 },
  { iso: "1870-12-04", ll: [1.91, 47.9], label: "Orléans falls again", kick: "Germans retake", head: "Orléans falls a second time", kind: "battle", win: "de", wG: 1700, wF: 2000, pF: 18000, dy: 1 },
  { iso: "1870-12-23", ll: [2.45, 49.95], label: "Hallu", kick: "Northern front, inconclusive", kind: "battle", wG: 900, wF: 1000 },
  { iso: "1871-01-03", ll: [2.85, 50.1], label: "Bapaume", kick: "Northern army holds", kind: "battle", wG: 750, wF: 2100, dy: -1 },
  { iso: "1871-01-10", days: 2, ll: [0.2, 48.0], label: "Le Mans", kick: "Army of the Loire routed", kind: "battle", win: "de", wG: 3650, wF: 6200, pF: 20000 },
  { iso: "1871-01-15", days: 2, ll: [6.75, 47.58], label: "Lièpvre", kick: "Belfort relief fails", kind: "battle", win: "de", wG: 1900, wF: 4000, dy: 1 },
  { iso: "1871-01-18", ll: [2.13, 48.8], label: "German Empire", kick: "Proclaimed at Versailles", head: "German Empire proclaimed in Versailles palace", kind: "politics", dy: -1 },
  { iso: "1871-01-19", ll: [3.29, 49.85], label: "Saint-Quentin", kick: "Northern army broken", kind: "battle", win: "de", wG: 2400, wF: 3500, pF: 11000, dy: -1 },
  { iso: "1871-01-19", ll: [2.17, 48.84], label: "Buzenval", kick: "Paris's last sortie", kind: "battle", win: "de", wG: 700, wF: 4000, dx: -1, dy: 1 },
  { iso: "1871-01-28", ll: [2.35, 48.86], label: "Armistice", kick: "Paris surrenders", head: "Paris surrenders — armistice", kind: "politics" },
];

// ---------------------------------------------------------------- casualty model (cumulative, approximate)
// Totals: dead incl. disease. German 44,781 (Clodfelter via EN Wikipedia; FR Wikipedia: 45,000-51,000); French
// 138,871 (Clodfelter / Nolte via EN + DE Wikipedia; FR Wikipedia: 139,000-151,000). Battle deaths (German 28,306,
// French ~77,000) are spread over the battles by their casualty weights, each over its days; the rest (disease,
// missing, died in captivity) runs linearly from the first battle to the treaty. French prisoners (not interned):
// 383,860 (EN Wikipedia / Clodfelter; FR Wikipedia ~370,000), shaped by pF.
export const TOTAL = { deDead: 44781, frDead: 138871, deBattle: 28306, frBattle: 77000, frPow: 383860 };

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const evDays = EVENTS.map((e) => ({ e, a: dayOf(e.iso), b: dayOf(e.iso) + (e.days ?? 0) + 1 }));
const sumW = (k: "wG" | "wF" | "pF") => EVENTS.reduce((s, e) => s + (e[k] ?? 0), 0);
const W = { wG: sumW("wG"), wF: sumW("wF"), pF: sumW("pF") };
const BG0 = dayOf("1870-08-04");
const chunk = (day: number, k: "wG" | "wF" | "pF") => evDays.reduce((s, { e, a, b }) => s + (e[k] ?? 0) * smooth((day - a) / (b - a)), 0) / W[k];
const base = (day: number) => Math.min(1, Math.max(0, (day - BG0) / (TREATY - BG0)));
/** Cumulative dead (de, fr) and French prisoners at a fractional war day. */
export function losses(day: number) {
  return {
    de: TOTAL.deBattle * chunk(day, "wG") + (TOTAL.deDead - TOTAL.deBattle) * base(day),
    fr: TOTAL.frBattle * chunk(day, "wF") + (TOTAL.frDead - TOTAL.frBattle) * base(day),
    pow: TOTAL.frPow * chunk(day, "pF"),
  };
}

// ---------------------------------------------------------------- the peace
// Alsace-Moselle (Bas-Rhin, Haut-Rhin, Moselle = the 1871 Reichsland, 14,496 km², EN Wikipedia "Alsace-Lorraine").
export const ANNEX_KM2 = 14496;
export const ANNEX_POP_1866 = 1596198;
