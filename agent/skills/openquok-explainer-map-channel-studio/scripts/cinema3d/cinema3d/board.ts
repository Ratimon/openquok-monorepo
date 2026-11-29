// Storyboard of one cinematic real-terrain clip (map style m49) and the helpers both sides share: the local km frame,
// the sun from a date, time references to narration lines. Pure TypeScript (no Node, no DOM): the Bun tools
// (bake, units, voice, audio, render) and the Remotion scene import it.
//
// The buyer's agent writes one storyboard JSON per clip (see examples/*.json):
//   place + era      title, era, origin, close/wide boxes, look, sun
//   units            sides, unit groups (ships, army blocks, markers), fx
//   camera beats     camera keys (one list, 9:16 overrides in `p`)
//   labels           pins, place names, unit tags, route arrows, the title card and the credits
//   narration        lines with their beat second, caption text and the spoken (TTS) text

export type LL = [lon: number, lat: number];
export type BBox = [west: number, south: number, east: number, north: number];

/** A time: seconds, or a narration line reference "@b2" (its start), "@b2.end", "@b2+0.4", "@b3.end-0.2". */
export type When = number | string;

export type Side = {
  id: string;
  /** On-screen name (Thai). */
  name: string;
  /** Tag stripe and route colour (sRGB hex). */
  color: string;
  /** Hull / upper-works paints, one picked per unit (sRGB hex). Default: a grey family for warships, `color` otherwise. */
  paint?: string[];
  /** Sail stripe colour for triremes (sRGB hex); omit for plain sails. */
  stripe?: string;
};

/** Parametric steel warship (metres). Use a preset name from WARSHIP_PRESETS or your own numbers. */
export type WarshipSpec = {
  length: number;
  beam: number;
  /** Deck height above the waterline amidships. */
  freeboard: number;
  /** Funnels: position along the hull (-1 stern .. 1 bow), height above deck, radius. */
  funnels: { z: number; h: number; r: number }[];
  /** Gun houses / turrets: position along the hull, barrels, barrel length, `aft` = trained astern at rest, `deck` = raised (superfiring) level. */
  turrets: { z: number; guns: number; len: number; size: number; aft?: boolean; deck?: number }[];
  /** Superstructure blocks: from z0 to z1 (-1..1), width share of the beam, height. */
  houses: { z0: number; z1: number; w: number; h: number }[];
  /** Masts: position along the hull and height above deck; `tripod` adds two legs. */
  masts: { z: number; h: number; tripod?: boolean }[];
  /** Raised forecastle: share of the length from the bow and its height. */
  forecastle?: { len: number; h: number };
};

export type UnitKind = "trireme" | "warship" | "army" | "marker";

export type UnitGroup = {
  /** Side id (colour, paint). */
  side: string;
  kind: UnitKind;
  /** kind "warship": a preset name or a full spec. */
  warship?: string | WarshipSpec;
  /** Anchor id for labels (tags can point at the group's centre with `unit`). */
  name?: string;
  /** One unit, or the centre of a block. */
  at?: LL;
  /** A line from A to B (ranks stack behind it, away from `face`). */
  line?: [LL, LL];
  /** A column along a route (the units stream along it, heading along the path). */
  path?: LL[];
  /** Units in the block / line / column (single = 1). */
  count?: number;
  ranks?: number;
  /** Metres between units (default by kind). */
  spacing?: number;
  /** Compass heading of the bow / front, degrees. Default: along the path, perpendicular to a line, else 0. */
  heading?: number;
  /** Metres per second along the heading (negative = backing water). */
  speed?: number;
  /** 0 .. 1 random spread in position and heading (default 0.3). */
  jitter?: number;
  /** Size multiplier (army blocks, markers). */
  scale?: number;
  /** Turret bearing relative to the bow, degrees (warships; + = starboard). */
  aim?: number;
  /** Seconds when the group fires (muzzle flash + gun smoke). */
  fire?: When[];
  /** From this second a smoke column rises (a hit ship, a burning village). */
  burning?: When;
  /** From this second the units settle lower and list over about 8 s (a ship that sank; show it as Illustration). */
  sink?: When;
  /** kind "trireme": share of ships with the sail set (0 .. 1). */
  sails?: number;
};

export type Fx = { kind: "splash" | "smoke" | "flash"; at: LL; times: When[]; /** metres */ spread?: number; /** metres */ size?: number; count?: number };

/** Camera key: look-at target (lon, lat, km above sea), distance (km), compass heading, pitch below the horizon,
 *  vertical field of view. `p` overrides for 9:16. Keys join with a monotone cubic; distance in log space. */
export type Key = { t: number; lon: number; lat: number; alt?: number; dist: number; heading: number; pitch: number; fov: number; p?: { dist?: number; pitch?: number; fov?: number; heading?: number } };

export type Label =
  | { type: "pin"; at: LL; text: string; t0: When; t1: When; side?: 1 | -1; stem?: number; stemP?: number }
  | { type: "place"; at: LL; text: string; t0: When; t1: When; size?: number; sizeP?: number; lift?: number }
  | { type: "tag"; unit?: string; at?: LL; text: string; sub?: string; side: string; t0: When; t1: When; d: [number, number]; dP?: [number, number] }
  | { type: "route"; path: LL[]; side: string; t0: When; t1: When; draw?: number };

/** A narration line: `at` = earliest start second (its beat), `cap` = burned-in caption ([word] = keyword marker),
 *  `tts` = the words as spoken in the take (numbers as words), `keep` = seconds of the line's cleaned audio to keep
 *  (drops a misread last word without a new TTS request; the caption must then match what remains). */
export type Line = { id: string; at: number; cap: string; tts: string; keep?: number };

export type Look = {
  preset?: "ancient" | "natural" | "tropical";
  sunColor?: [number, number, number];
  skyColor?: [number, number, number];
  fogDensity?: number;
  fogHeight?: number;
  exposure?: number;
  turbidity?: number;
  rayleigh?: number;
  waveSlope?: number;
  /** 0 .. 1: how much NASA Blue Marble colour shows near the subject (0 hides the modern landscape). */
  imageryNear?: number;
  imageryFar?: number;
  bloom?: number;
};

export type Storyboard = {
  /** Composition id prefix: <id> (16:9) and <id>-v (9:16). Letters and digits. */
  id: string;
  /** Title card (Thai): the event, the date line, the small chip shown after it. */
  title: string;
  era: string;
  chip?: string;
  seconds: number;
  /** Centre of the local km frame, near the subject. */
  origin: LL;
  /** 30 m detail: Copernicus GLO-30 + OpenStreetMap coastline. Keep under about 0.8 x 0.8 degrees. */
  close: { bbox: BBox; cellM?: number; seaSeeds: LL[]; /** metres; removes thin modern piers and moles */ openM?: number };
  /** Context: Terrain Tiles + Natural Earth 10m land at about 0.8 km. */
  wide: { bbox: BBox; cellKm?: number };
  /** Sun: compass azimuth + elevation, or a local date-time with its offset ("1941-01-17T06:50:00+07:00"). */
  sun: { az: number; el: number } | { at: string };
  look?: Look;
  /** Vertical exaggeration: near the subject, far away. Default [1.25, 2]. */
  exaggeration?: [number, number];
  /** Trees on land near the subject (instanced clumps). Default on. */
  trees?: { density?: number; within?: BBox } | false;
  sides: Side[];
  units: UnitGroup[];
  fx?: Fx[];
  camera: Key[];
  labels: Label[];
  narration: { lines: Line[]; voice?: string; style?: string; lang?: string };
  /** Sound bed: wind, sea, oars or engines, gunfire on the `fire` times, a drone in a key. */
  sound?: { oars?: boolean; engines?: boolean; guns?: boolean; drone?: "minor" | "open" | "none" };
  /** Extra credit text after the automatic data credits (history sources, "Illustration" note, voice). */
  credits?: string[];
  /** Second the credit line appears. */
  creditsAt?: When;
};

// ---------------------------------------------------------------- the local km frame
/** Local plate carree around the origin, kilometres: x east, n north; three.js world = (x, y up, z = -n). */
export interface Frame {
  LON0: number;
  LAT0: number;
  /** km per degree of longitude at LAT0, and of latitude. */
  KX: number;
  KY: number;
  toXN: (lon: number, lat: number) => [number, number];
  toLL: (x: number, n: number) => LL;
  /** lon/lat (+ height km) to the three.js world. */
  world: (lon: number, lat: number, y?: number) => [number, number, number];
}
export function frameOf(origin: LL): Frame {
  const [LON0, LAT0] = origin;
  const KX = 111.32 * Math.cos((LAT0 * Math.PI) / 180);
  const KY = 110.574;
  return {
    LON0,
    LAT0,
    KX,
    KY,
    toXN: (lon, lat) => [(lon - LON0) * KX, (lat - LAT0) * KY],
    toLL: (x, n) => [LON0 + x / KX, LAT0 + n / KY],
    world: (lon, lat, y = 0) => [(lon - LON0) * KX, y, -(lat - LAT0) * KY],
  };
}

// ---------------------------------------------------------------- the sun
/** Sun azimuth (compass degrees) and elevation (degrees) at an instant and place (NOAA low-precision formulas, about
 *  0.1 degree; dates before 1582 are read as proleptic Gregorian). */
export function sunAt(isoWithOffset: string, lon: number, lat: number) {
  const ms = Date.parse(isoWithOffset);
  if (Number.isNaN(ms)) throw new Error(`sun.at: not a date-time with offset: ${isoWithOffset}`);
  const rad = Math.PI / 180;
  const d = ms / 86400000 + 2440587.5 - 2451545.0;
  const g = ((357.529 + 0.98560028 * d) % 360) * rad;
  const q = (280.459 + 0.98564736 * d) % 360;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const ha = (gmst * 15 + lon) * rad - ra;
  const la = lat * rad;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { az: (((az / rad) % 360) + 360) % 360, el: el / rad };
}
export const sunOf = (b: Storyboard) => ("at" in b.sun ? sunAt(b.sun.at, b.origin[0], b.origin[1]) : b.sun);

// ---------------------------------------------------------------- looks
export const LOOKS: Record<NonNullable<Look["preset"]>, Required<Omit<Look, "preset">>> = {
  // dry Mediterranean (Salamis): Blue Marble only far away, so the modern city never shows
  ancient: { sunColor: [1.0, 0.64, 0.38], skyColor: [0.24, 0.32, 0.45], fogDensity: 0.028, fogHeight: 1.4, exposure: 0.8, turbidity: 4.2, rayleigh: 2.0, waveSlope: 0.34, imageryNear: 0.15, imageryFar: 0.6, bloom: 0.38 },
  natural: { sunColor: [1.0, 0.72, 0.48], skyColor: [0.24, 0.33, 0.47], fogDensity: 0.024, fogHeight: 1.4, exposure: 0.82, turbidity: 4.0, rayleigh: 2.0, waveSlope: 0.3, imageryNear: 0.35, imageryFar: 0.65, bloom: 0.35 },
  // humid tropics at dawn: thicker low haze, warmer sun, calmer sea, forest-heavy palette
  tropical: { sunColor: [1.0, 0.62, 0.38], skyColor: [0.25, 0.32, 0.43], fogDensity: 0.022, fogHeight: 1.1, exposure: 0.86, turbidity: 4.2, rayleigh: 2.4, waveSlope: 0.26, imageryNear: 0.3, imageryFar: 0.6, bloom: 0.32 },
};
export const lookOf = (b: Storyboard) => ({ preset: b.look?.preset ?? "natural", ...LOOKS[b.look?.preset ?? "natural"], ...b.look });

// ---------------------------------------------------------------- times
export type VoTiming = { lines: { id: string; start: number; end: number }[]; tempo: number[]; seconds: number };

/** Resolves a When against the placed narration (vo.json); without vo.json a line starts at its `at` and lasts 2.5 s. */
export function when(w: When, b: Storyboard, vo?: VoTiming | null): number {
  if (typeof w === "number") return w;
  const m = w.match(/^@([A-Za-z0-9_]+)(\.end)?\s*([+-]\s*[\d.]+)?$/);
  if (!m) throw new Error(`bad time "${w}": use seconds or "@<line id>[.end][+/-s]"`);
  const placed = vo?.lines.find((l) => l.id === m[1]);
  const line = b.narration.lines.find((l) => l.id === m[1]);
  if (!placed && !line) throw new Error(`time "${w}": no narration line ${m[1]}`);
  const start = placed?.start ?? line!.at;
  const end = placed?.end ?? start + 2.5;
  return (m[2] ? end : start) + (m[3] ? Number(m[3].replace(/\s/g, "")) : 0);
}

// ---------------------------------------------------------------- data paths and credits
/** Baked data of a storyboard lives in public/cinema3d/<id>/ (bundled by Remotion). */
export const dataDir = (id: string) => `cinema3d/${id}/`;

/** Licence notices of the data the bake fetches (copied into credits.json and the description). */
export const NOTICES = {
  copernicus:
    "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved",
  terrarium: "Terrain Tiles (AWS Open Data): SRTM, GMTED2010, ETOPO1 and other sources, see https://github.com/tilezen/joerd/blob/master/docs/attribution.md",
  osm: "© OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright)",
  naturalEarth: "Made with Natural Earth (public domain)",
  gibs: "NASA Blue Marble Next Generation via NASA GIBS (public domain)",
};
/** The short on-screen credit line, built from what the bake used. */
export const SCREEN_CREDIT = "Terrain Copernicus DEM GLO-30 (© DLR, Airbus, ESA) · Coast © OpenStreetMap contributors, Natural Earth · NASA Blue Marble";

export function validate(b: Storyboard) {
  const err: string[] = [];
  if (!/^[A-Za-z][A-Za-z0-9]*$/.test(b.id)) err.push("id: letters and digits, starting with a letter");
  if (!(b.seconds > 0 && b.seconds <= 600)) err.push("seconds: 1 to 600");
  const [w, s, e, n] = b.close.bbox;
  if (!(w < e && s < n)) err.push("close.bbox: west < east, south < north");
  if ((e - w) * (n - s) > 1.2) err.push("close.bbox: keep the 30 m field under about 1.2 square degrees (memory, bake time)");
  if (!b.close.seaSeeds?.length) err.push("close.seaSeeds: at least one point in open water inside close.bbox");
  const [W, S, E, N] = b.wide.bbox;
  if (!(W <= w && S <= s && E >= e && N >= n)) err.push("wide.bbox must contain close.bbox");
  const sides = new Set(b.sides.map((x) => x.id));
  b.units.forEach((u, i) => {
    if (!sides.has(u.side)) err.push(`units[${i}].side "${u.side}" is not in sides`);
    if (!u.at && !u.line && !u.path) err.push(`units[${i}]: give at, line or path`);
    if (u.kind === "warship" && !u.warship) err.push(`units[${i}]: kind warship needs warship (preset name or spec)`);
  });
  b.labels.forEach((l, i) => {
    if ((l.type === "tag" || l.type === "route") && !sides.has(l.side)) err.push(`labels[${i}].side "${l.side}" is not in sides`);
    if (l.type === "tag" && !l.unit && !l.at) err.push(`labels[${i}]: a tag needs unit or at`);
    if (l.type === "tag" && l.unit && !b.units.some((u) => u.name === l.unit)) err.push(`labels[${i}].unit "${l.unit}" names no unit group`);
  });
  if (b.camera.length < 2) err.push("camera: at least 2 keys");
  if (b.camera.some((k, i) => i > 0 && k.t <= b.camera[i - 1].t)) err.push("camera: key times must increase");
  for (const l of b.narration.lines) {
    if (/[.。]\s*$/.test(l.cap) || /[.]\s*$/.test(l.tts)) err.push(`narration ${l.id}: no final full stop in Thai`);
    if (/—/.test(l.cap + l.tts)) err.push(`narration ${l.id}: no em dash`);
    if (/\d/.test(l.tts)) err.push(`narration ${l.id}: write numbers as words in tts (digits are fine in cap)`);
  }
  if (err.length) throw new Error(`storyboard ${b.id}:\n  ${err.join("\n  ")}`);
  return b;
}
