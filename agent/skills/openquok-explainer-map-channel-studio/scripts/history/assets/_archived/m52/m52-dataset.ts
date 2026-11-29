// m52 polity dataset: upper mainland Southeast Asia, Lan Na from Ngoenyang (1262) to Siam's thesaphiban (1899).
//
// How the geometry works (all borders are APPROXIMATE, "circa"):
//   1. ZONES are groups of HydroBASINS level-7 sub-basins (WWF HydroSHEDS v1, ~2,400 km² each). A basin joins the first
//      zone whose rule matches the basin's centroid (modern admin-1 unit from Natural Earth 10m, optionally cut by a
//      lon/lat box). Modern admin-1 units are only used to *pick* basins; the drawn borders are watershed lines, the
//      natural edges of the valley-based mueang polities (Lan Na was a league of river-basin towns).
//   2. EPOCHS assign each zone an owner polity (`own`, drawn as a solid fill) and optionally an overlord or sphere
//      (`over`, drawn as hatching): a vassal (Lan Na under Toungoo 1558) or a claimed / contested reach (Kengtung,
//      Chiang Hung). A zone with no owner is drawn as neutral land (hill country outside the lowland polities).
//   3. Epochs list only what changed from the previous one; tools/bake/m52.ts resolves them in order.
// Sources per epoch: `src` keys into SOURCES (two or more per claim; disagreements are noted in `note`).
// The style (src/styles/m52.tsx) morphs between epochs with signed distance fields, so borders slide, split and merge.

export type ZoneRule = { id: string; label: string; admin1?: string[]; country?: string; box?: [number, number, number, number] };

/** First match wins (centroid of each basin). `box` = [west, south, east, north] cut applied on top of admin1/country. */
export const ZONES: ZoneRule[] = [
  { id: "CMN", label: "Fang / Chiang Dao (upper Chiang Mai)", admin1: ["Chiang Mai"], box: [97, 19.3, 100, 21] },
  { id: "CM", label: "Ping basin (Chiang Mai)", admin1: ["Chiang Mai"] },
  { id: "LPN", label: "Lamphun", admin1: ["Lamphun"] },
  { id: "LPG", label: "Wang basin (Lampang)", admin1: ["Lampang"] },
  { id: "CR", label: "Kok basin (Chiang Rai / Chiang Saen)", admin1: ["Chiang Rai"] },
  { id: "PYO", label: "Ing basin (Phayao)", admin1: ["Phayao"] },
  { id: "PHR", label: "Yom basin (Phrae)", admin1: ["Phrae"] },
  { id: "NAN", label: "Nan basin", admin1: ["Nan"] },
  { id: "MHS", label: "Salween basin (Pai / Mae Sariang)", admin1: ["Mae Hong Son"] },
  { id: "TAK", label: "Tak", admin1: ["Tak"] },
  { id: "SUK", label: "Sukhothai / Phitsanulok", admin1: ["Sukhothai", "Uttaradit", "Phitsanulok", "Kamphaeng Phet", "Phichit"] },
  { id: "PBN", label: "Phetchabun / Loei", admin1: ["Phetchabun", "Loei"] },
  {
    id: "ISN",
    label: "Upper Isan",
    admin1: ["Nong Khai", "Bueng Kan", "Udon Thani", "Nong Bua Lam Phu", "Sakon Nakhon", "Nakhon Phanom", "Mukdahan", "Kalasin", "Khon Kaen"],
  },
  {
    id: "ISS",
    label: "Lower Isan",
    admin1: ["Nakhon Ratchasima", "Chaiyaphum", "Buri Ram", "Surin", "Si Sa Ket", "Ubon Ratchathani", "Yasothon", "Amnat Charoen", "Roi Et", "Maha Sarakham"],
  },
  { id: "CEN", label: "Chao Phraya plain", country: "THA" },
  { id: "KTG", label: "Kengtung / Yong (east Salween)", admin1: ["Shan"], box: [98.5, 19, 102, 22.2] },
  { id: "SHE", label: "Wa hills (NE Shan)", admin1: ["Shan"], box: [98.5, 22.2, 102, 25] },
  { id: "SHW", label: "Mongnai / Laika (S Shan)", admin1: ["Shan"], box: [94, 19, 98.5, 21.6] },
  { id: "SHN", label: "Hsipaw / Hsenwi (N Shan)", admin1: ["Shan"] },
  { id: "KAR", label: "Karen highlands", admin1: ["Kayah", "Kayin"] },
  { id: "LBU", label: "Lower Burma (Mon)", admin1: ["Bago", "Yangon", "Ayeyarwady", "Mon"] },
  { id: "TAN", label: "Tenasserim", admin1: ["Tanintharyi"] },
  { id: "UBU", label: "Upper Burma", country: "MMR" },
  { id: "BOK", label: "Bokeo / Luang Namtha", admin1: ["Bokeo", "Louang Namtha"] },
  { id: "ODX", label: "Oudomxai / Phongsali", admin1: ["Oudômxai", "Phôngsali"] },
  { id: "LPB", label: "Luang Prabang", admin1: ["Louangphrabang"] },
  { id: "XAY", label: "Xaignabouri", admin1: ["Xaignabouri"] },
  { id: "HPN", label: "Houaphan / Xiangkhoang", admin1: ["Houaphan", "Xiangkhoang"] },
  { id: "VTE", label: "Vientiane", admin1: ["Vientiane", "Vientiane [prefecture]", "Bolikhamxai"] },
  { id: "LAS", label: "Southern Laos", country: "LAO" },
  { id: "SPN", label: "Sipsongpanna", admin1: ["Yunnan"], box: [99.9, 21.0, 101.9, 22.65] },
  { id: "YUN", label: "Yunnan", country: "CHN" },
  { id: "TDM", label: "Dien Bien / Son La", admin1: ["Điện Biên", "Son La", "Lai Chau"] },
  { id: "VNN", label: "Northern Vietnam", country: "VNM", box: [100, 17.0, 110, 24] },
  { id: "VNC", label: "Central Vietnam (to Hai Van Pass)", country: "VNM", box: [100, 13.5, 110, 17.0] },
  { id: "VNS", label: "Southern Vietnam (Champa)", country: "VNM" },
  { id: "KHM", label: "Cambodia", country: "KHM" },
];

export type PolityId =
  | "LANNA" | "HARI" | "KHE" | "PHA" | "NAN" | "PHR" | "SUK" | "LAVO" | "SIAM" | "LXG" | "LPB" | "VTK"
  | "BUR" | "MON" | "SHAN" | "SPN" | "YUN" | "DVT" | "CHA" | "KHM" | "BRIT" | "FR";

/** Display names; `byEpoch` overrides the name for epochs from that CE year on (latest key <= epoch wins). */
export const POLITIES: Record<PolityId, { en: string; byEpoch?: Record<number, string> }> = {
  LANNA: { en: "Lan Na", byEpoch: { 1262: "Ngoenyang", 1292: "Lan Na" } },
  HARI: { en: "Hariphunchai" },
  KHE: { en: "Khelang (Lampang)" },
  PHA: { en: "Phayao" },
  NAN: { en: "Nan" },
  PHR: { en: "Phrae" },
  SUK: { en: "Sukhothai" },
  LAVO: { en: "Lavo" },
  SIAM: { en: "Ayutthaya / Siam", byEpoch: { 1360: "Ayutthaya", 1774: "Siam", 1899: "Siam" } },
  LXG: { en: "Muang Sua / Lan Xang", byEpoch: { 1262: "Muang Sua", 1360: "Lan Xang" } },
  LPB: { en: "Luang Prabang" },
  VTK: { en: "Vientiane" },
  BUR: { en: "Burma", byEpoch: { 1262: "Pagan", 1296: "Burma", 1449: "Ava", 1550: "Toungoo", 1774: "Burma" } },
  MON: { en: "Hanthawaddy (Mon)" },
  SHAN: { en: "Shan states" },
  SPN: { en: "Sipsongpanna" },
  YUN: { en: "Yuan / Ming / Qing", byEpoch: { 1262: "Yuan", 1360: "Ming", 1774: "Qing" } },
  DVT: { en: "Dai Viet" },
  CHA: { en: "Champa" },
  KHM: { en: "Khmer", byEpoch: { 1262: "Khmer", 1449: "Cambodia" } },
  BRIT: { en: "British Burma" },
  FR: { en: "French Indochina" },
};

export type Epoch = {
  ce: number;
  /** Buddhist Era year as Thai sources print it (old Thai years began in April, so Jan 1775 CE = BE 2317). */
  be: number;
  approx: boolean;
  event: string;
  /** zone -> owner (null = neutral). */
  own: Record<string, PolityId | null>;
  /** zone -> hatch polity (vassal of / claimed by); null clears an inherited hatch. */
  over: Record<string, PolityId | null>;
  /** polity -> [lon, lat, seat label]. */
  seat: Partial<Record<PolityId, [number, number, string]>>;
  src: string[];
  note?: string;
};

const LANNA_ZONES = ["CR", "CMN", "CM", "LPN", "LPG", "PYO", "PHR", "NAN", "MHS"];
const all = (zones: string[], v: PolityId | null) => Object.fromEntries(zones.map((z) => [z, v]));

export const EPOCHS: Epoch[] = [
  {
    ce: 1262, be: 1805, approx: false, event: "Mangrai founds Chiang Rai",
    own: {
      CR: "LANNA", CMN: null, CM: "HARI", LPN: "HARI", LPG: "KHE", PYO: "PHA", PHR: "PHR", NAN: "NAN", MHS: null, TAK: "SUK", SUK: "SUK",
      PBN: null, ISN: null, ISS: "KHM", CEN: "LAVO", KTG: null, SHE: null, SHW: "SHAN", SHN: "SHAN", KAR: null, LBU: "BUR", TAN: null,
      UBU: "BUR", BOK: null, ODX: null, LPB: "LXG", XAY: null, HPN: null, VTE: null, LAS: "KHM", SPN: "SPN", YUN: "YUN", TDM: null,
      VNN: "DVT", VNC: "CHA", VNS: "CHA", KHM: "KHM",
    },
    over: { PHR: "SUK", ISN: "KHM" },
    seat: {
      LANNA: [99.83, 19.91, "Chiang Rai"], HARI: [99.01, 18.58, "Lamphun"], KHE: [99.49, 18.29, "Lampang"], PHA: [99.9, 19.17, "Phayao"],
      NAN: [100.91, 19.18, "Pua"], PHR: [100.14, 18.14, "Phrae"], SUK: [99.7, 17.02, "Sukhothai"], LAVO: [100.61, 14.8, "Lavo"],
      LXG: [102.13, 19.89, "Chiang Dong Chiang Thong"], BUR: [94.86, 21.17, "Pagan"], SPN: [100.8, 22.0, "Chiang Rung"], KHM: [103.87, 13.41, "Angkor"],
      DVT: [105.85, 21.03, "Thang Long"], YUN: [102.71, 25.04, "Kunming"],
    },
    src: ["thwiki-mangrai", "enwiki-lanna"],
    note: "Ngoenyang (Chiang Saen) is the earlier base; Fang (founded c. 1273) is not counted yet; Phrae under Sukhothai per enwiki-lanna",
  },
  {
    ce: 1292, be: 1835, approx: true, event: "Conquest of Hariphunchai",
    own: { CM: "LANNA", LPN: "LANNA", CMN: "LANNA" },
    over: {},
    seat: {},
    src: ["enwiki-hariphunchai", "thwiki-mangrai", "enwiki-lanna"],
    note: "Dates disagree: Chiang Mai chronicle c. 1281; Jinakalamali BE 1835 (CE 1292, enwiki-hariphunchai)",
  },
  {
    ce: 1296, be: 1839, approx: false, event: "Chiang Mai founded; Khelang taken",
    own: { LPG: "LANNA", LBU: "MON" },
    over: { KTG: "LANNA", SPN: "LANNA" },
    seat: { LANNA: [98.99, 18.79, "Chiang Mai"], MON: [97.6, 16.53, "Martaban"] },
    src: ["thwiki-mangrai", "enwiki-lanna", "enwiki-kengtung", "enwiki-hanthawaddy"],
    note: "Hatched reach to Kengtung and Chiang Rung = tribute missions, not direct rule",
  },
  {
    ce: 1338, be: 1881, approx: true, event: "Phayao absorbed",
    own: { PYO: "LANNA" },
    over: {},
    seat: {},
    src: ["thwiki-khamfu", "thwiki-phayao"],
    note: "Dates disagree: c. 1334–1338 under Phaya Kham Fu (thwiki); enwiki-lanna gives Tilokarat taking Phayao 1456",
  },
  {
    ce: 1360, be: 1903, approx: true, event: "Ayutthaya and Lan Xang emerge",
    own: { CEN: "SIAM", XAY: "LXG", VTE: "LXG", HPN: null },
    over: { HPN: "LXG", ISN: "LXG" },
    seat: { SIAM: [100.57, 14.35, "Ayutthaya"], LXG: [102.13, 19.89, "Xiang Thong"] },
    src: ["enwiki-ayutthaya", "thwiki-ayutthaya", "enwiki-lanxang", "thwiki-lanxang"],
  },
  {
    ce: 1449, be: 1992, approx: true, event: "Tilokarat's golden age; Phrae and Nan united",
    own: { PHR: "LANNA", NAN: "LANNA", MHS: "LANNA", SUK: "SIAM", TAK: "SIAM", PBN: "SIAM" },
    over: { PHR: null, SHW: "LANNA", ISS: "SIAM" },
    seat: { BUR: [95.98, 21.86, "Ava"], MON: [96.48, 17.34, "Pegu"] },
    src: ["thwiki-tilok", "enwiki-tilok", "enwiki-sukhothai", "thwiki-sukhothai"],
    note: "enwiki-tilok: Nan and Phrae taken, campaigns to Chiang Rung and Shan states without holding them; thwiki-tilok claims reach to Chiang Rung and Shan (to Hsipaw) — hatch only Kengtung, Mongnai, Laika, Sipsongpanna (uncertain), not N Shan",
  },
  {
    ce: 1477, be: 2020, approx: false, event: "Eighth Buddhist council at Wat Chet Yot",
    own: {},
    over: {},
    seat: {},
    src: ["thwiki-tilok", "thwiki-lanna", "enwiki-lanna"],
  },
  {
    ce: 1550, be: 2093, approx: true, event: "Lan Na weakens; Toungoo expands",
    own: { LBU: "BUR", VNC: "DVT" },
    over: { KTG: null, SPN: null, SHW: null, SHN: null },
    seat: { BUR: [96.48, 17.34, "Pegu"] },
    src: ["enwiki-hanthawaddy", "thwiki-hanthawaddy", "enwiki-champa", "enwiki-champa-1471", "thwiki-lanna"],
    note: "1471 Dai Viet annexed central Champa to Hai Van Pass; southern Champa remained (enwiki-champa-1471)",
  },
  {
    ce: 1558, be: 2101, approx: false, event: "Bayinnaung takes Chiang Mai",
    own: {},
    over: { ...all(LANNA_ZONES, "BUR"), KTG: "BUR", SHW: "BUR", SHN: "BUR" },
    seat: {},
    src: ["enwiki-bayinnaung", "enwiki-lanna", "thwiki-lanna"],
    note: "Mekuti surrendered 2 Apr 1558 (enwiki-bayinnaung); Lan Na a Burmese vassal BE 2101–2317 (thwiki-lanna)",
  },
  {
    ce: 1775, be: 2317, approx: false, event: "Lan Na lords join Siam; Chiang Mai taken",
    own: { CR: null, PYO: null, MHS: null, XAY: "LPB", LPB: "LPB", VTE: "VTK", ISN: "VTK", HPN: null, ISS: "SIAM", VNS: "DVT" },
    over: { ...all(["CMN", "CM", "LPN", "LPG", "PHR", "NAN"], "SIAM"), CR: "BUR", PYO: "BUR", MHS: null, HPN: "VTK", ISS: null, ISN: null },
    seat: { SIAM: [100.49, 13.74, "Thonburi"], BUR: [95.98, 21.86, "Ava"], LPB: [102.13, 19.89, "Luang Prabang"], VTK: [102.6, 17.97, "Vientiane"] },
    src: ["enwiki-1775", "enwiki-lanna", "thwiki-lanna"],
    note: "15 Jan 1775 (enwiki-lanna) = BE 2317 old style; Chiang Saen with Burma until c. 1804 — hatch Kok basin and Phayao to Burma (approx.)",
  },
  {
    ce: 1899, be: 2442, approx: false, event: "Lan Na under Siam's provincial administration",
    own: {
      ...all([...LANNA_ZONES, "XAY"], "SIAM"),
      ...all(["KTG", "SHE", "SHW", "SHN", "KAR", "LBU", "TAN", "UBU"], "BRIT"),
      ...all(["BOK", "ODX", "LPB", "HPN", "VTE", "LAS", "TDM", "VNN", "VNC", "VNS", "KHM"], "FR"),
      SPN: "YUN", ISN: "SIAM",
    },
    over: { ...all(["CMN", "CM", "LPN", "LPG", "PHR", "NAN", "CR", "PYO", "KTG", "SHW", "SHN", "HPN"], null) },
    seat: { SIAM: [100.5, 13.75, "Bangkok"], LPB: [102.13, 19.89, "Luang Prabang"] },
    src: ["enwiki-lanna", "enwiki-nakhon-cm", "thwiki-phayap"],
    note: "enwiki-lanna: thesaphiban from 1899; thwiki-phayap: Monthon Lao Kiang 1894, named Monthon Phayap 30 Jun 1900; Xaignabouri Siam until treaty 1904",
  },
];

/** Every source cited above, checked 31 Oct 2026. */
export const SOURCES: Record<string, string> = {
  "enwiki-lanna": "https://en.wikipedia.org/wiki/Lan_Na",
  "thwiki-lanna": "https://th.wikipedia.org/wiki/อาณาจักรล้านนา",
  "thwiki-mangrai": "https://th.wikipedia.org/wiki/พญามังราย",
  "thwiki-tilok": "https://th.wikipedia.org/wiki/พระเจ้าติโลกราช",
  "enwiki-tilok": "https://en.wikipedia.org/wiki/Tilokaraj",
  "enwiki-hariphunchai": "https://en.wikipedia.org/wiki/Hariphunchai",
  "thwiki-khamfu": "https://th.wikipedia.org/wiki/พญาคำฟู",
  "thwiki-phayao": "https://th.wikipedia.org/wiki/นครรัฐพะเยา",
  "enwiki-kengtung": "https://en.wikipedia.org/wiki/Kengtung_State",
  "enwiki-hanthawaddy": "https://en.wikipedia.org/wiki/Hanthawaddy_kingdom",
  "enwiki-ayutthaya": "https://en.wikipedia.org/wiki/Ayutthaya_Kingdom",
  "enwiki-lanxang": "https://en.wikipedia.org/wiki/Lan_Xang",
  "enwiki-sukhothai": "https://en.wikipedia.org/wiki/Sukhothai_Kingdom",
  "enwiki-champa": "https://en.wikipedia.org/wiki/Champa",
  "enwiki-champa-1471": "https://en.wikipedia.org/wiki/Champa–Đại_Việt_War_(1471)",
  "thwiki-hanthawaddy": "https://th.wikipedia.org/wiki/อาณาจักรหงสาวดี",
  "thwiki-ayutthaya": "https://th.wikipedia.org/wiki/อาณาจักรอยุธยา",
  "thwiki-lanxang": "https://th.wikipedia.org/wiki/อาณาจักรล้านช้าง",
  "thwiki-sukhothai": "https://th.wikipedia.org/wiki/อาณาจักรสุโขทัย",
  "enwiki-bayinnaung": "https://en.wikipedia.org/wiki/Bayinnaung",
  "enwiki-1775": "https://en.wikipedia.org/wiki/Siamese_conquest_of_Lanna_(1774–1775)",
  "enwiki-nakhon-cm": "https://en.wikipedia.org/wiki/Nakhon_Chiang_Mai_(1775–1899)",
  "thwiki-phayap": "https://th.wikipedia.org/wiki/มณฑลพายัพ",
};