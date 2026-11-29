// Design DNA: one channel name + niche -> one unique look, written to STYLE-CARD.md. Same input, same card (the pick is
// seeded by the text, so re-running never drifts); a different channel name gives a different card.
//   bun design-dna.ts "<channel name>" "<niche>" [--style m33] [--out STYLE-CARD.md]   pick and write the card
//   bun design-dna.ts --check STYLE-CARD.md                                             verify a card (exit 1 = fail)
//   bun design-dna.ts --list                                                            print skins, looks, styles, mascots
// The pick: style (from the niche) x map look (satellite with one of the family's skins, or one of the 12 drawn map
// looks, weighted by the niche) x guide mascot x font pair x caption box x badge x palette hue shift x signature
// move. The check refuses a card that is a catalog skin or look left unchanged.
// Data: design-dna.data.json next to this file (skins, families, styles, mascots, font pairs).
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

type Role = "a1" | "a2" | "a3" | "a4" | "muted" | "key" | "keyText" | "ink" | "glass" | "text";
type Skin = {
  id: string; nameEn: string; descEn?: string; grade: string; gradeA: string; gradeB: string; dark: number;
  colors: Record<Role, string>; font: { label: string; cap: string }; badge: string; caption: string;
  sticker: { border: string; width: number; shadow: boolean }; mascot: string; round: number;
  base?: string; region?: string; chip?: string; arrow?: string; vignette?: number;
  map?: { land: string; land2: string; sea: string; sea2: string; edge: string; ink: string; space: string };
};
type Look = Skin & { avoids: string };
type Data = {
  skins: Skin[];
  looks: Look[];
  families: Record<string, { nameEn: string; skins: string[] }>;
  styles: { id: string; nameEn: string; family: string }[];
  mascots: { id: string; nameEn: string; descEn?: string }[];
  fontPairs: [string, string][];
  fontPairsLatin?: [string, string][];
};
const data: Data = await Bun.file(join(dirname(Bun.main), "design-dna.data.json")).json();

// ---------------------------------------------------------------- seeded choice
function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (const ch of new TextEncoder().encode(s)) h = Math.imul(h ^ ch, 0x01000193) >>> 0;
  return h;
}
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- colour
const hex2rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb2hex = (c: number[]) => "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
function hueShift(hex: string, deg: number) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const [r, g, b] = hex2rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (d < 0.02) return hex.toUpperCase();
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + deg + 720) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [rr, gg, bb] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgb2hex([rr + m, gg + m, bb + m].map((v) => v * 255));
}
const dist = (a: string, b: string) => (/^#/.test(a) && /^#/.test(b) ? Math.hypot(...hex2rgb(a).map((v, i) => v - hex2rgb(b)[i])) : a === b ? 0 : 999);
const lum = (h: string) => { const [r, g, b] = hex2rgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// ---------------------------------------------------------------- niche -> styles
const NICHES: [RegExp, string[]][] = [
  [/history|war|ancient|past/i, ["m28", "m29", "m31", "m39", "m40"]],
  [/data|rank|province|stat|population|census/i, ["m33", "m34", "m36", "m41", "m43"]],
  [/why|geograph|nature|weather|earth/i, ["m35", "m37", "m39"]],
  [/travel|trip|train|tour/i, ["m30", "m38", "m42"]],
  [/food|culture|region/i, ["m42", "m35"]],
  [/world|compare|countr|global/i, ["m32", "m37", "m30"]],
  [/quiz|kid|guess|game/i, ["m41", "m35"]],
];
const SIGNATURES = [
  "Regions draw an outline first, then the fill blooms inward from the edge.",
  "Every label and sticker lands tilted 6°, then snaps upright.",
  "When a big number pops, the map dims to 40% and the camera pushes in 3%.",
  "Caption keywords get a 0.2 s left-to-right colour wipe.",
  "Scene changes use a circle wipe expanding from the point being discussed.",
  "A corner channel mark matching the rank badge rotates half a turn every section.",
  "Routes and arrows leave a faint dotted trail for 1 s.",
  "The guide mascot peeks from the bottom each section and points at the key spot.",
];
const BADGES = ["hex", "circle", "square", "diamond", "shield", "ticket"];
// cover template (scripts/cover.ts, AGENTS.md 14.8): band = colour band on top, stack = big headline over a bottom
// gradient + number badge, badge = number medallion in the middle with the headline on both sides
// covers are picked only when the cover generator ships next to this script
const COVERS = existsSync(join(dirname(Bun.main), "cover.ts"));
const COVER_TEMPLATES: [id: string, label: string][] = [
  ["band", "Top colour band, headline in the band, big number capsule straddling the band edge, corner series ribbon"],
  ["stack", "Large headline stacked at the bottom, channel badge shape for the number, series tag top-right"],
  ["badge", "Big number medallion centre frame, headline split on both sides, series tag along the bottom edge"],
];
// real-photo insert frame (PhotoInsert kit, AGENTS.md 14.7): the channel's one way of showing Commons photos
const PHOTO_FRAMES: [id: string, label: string][] = [
  ["print", "pinned print near its map point"],
  ["lens", "round lens growing out of the pin"],
  ["film", "filmstrip of 2-3 photos along the route"],
  ["split", "split screen, map one side, photo the other"],
  ["kb", "full-frame Ken Burns cutaway back to the map"],
];
// map looks that suit a niche (look ids without "look-"; "sat" = the satellite skins); no match = every look
const NICHE_LOOKS: [RegExp, string[]][] = [
  [/kid|family|cute/i, ["kawaii", "felt", "clay", "pastel", "crayon"]],
  [/news|econom|data|rank|stat|province/i, ["sat", "glass", "contour", "flag", "lowpoly", "clay", "pastel"]],
  [/history|war/i, ["sat", "contour", "crayon", "felt", "flag"]],
  [/travel|trip/i, ["cloud", "flag", "pastel", "kawaii", "sat"]],
  [/game|quiz/i, ["pixel", "comic", "kawaii", "lowpoly"]],
  [/why|geograph|nature|weather/i, ["cloud", "contour", "clay", "sat", "crayon", "lowpoly"]],
];
const CAPTIONS = ["glass", "bar", "outline", "tape", "underline", "bubble"];

type Card = {
  channel: string; niche: string; seed: number; salt: number; style: string; alsoFits: string[]; baseSkin: string;
  skin: Skin; hue: number; swapA: boolean; signature: string; photo: string; cover?: string;
};

function pick(channel: string, niche: string, forcedStyle: string | undefined, salt: number): Card {
  const norm = (s: string) => s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
  const seed = fnv1a(`${norm(channel)}|${norm(niche)}|${salt}`);
  const r = rng(seed);
  const at = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const fits = NICHES.filter(([re]) => re.test(niche)).flatMap(([, ids]) => ids);
  const pool = [...new Set(fits.length ? fits : data.styles.map((s) => s.id))].filter((id) => data.styles.some((s) => s.id === id));
  const style = forcedStyle ?? at(pool);
  const meta = data.styles.find((s) => s.id === style);
  if (!meta) throw new Error(`unknown satellite-family style ${style}`);
  const fam = data.families[meta.family];
  const lookFits = NICHE_LOOKS.filter(([re]) => re.test(niche)).flatMap(([, ids]) => ids);
  const lookPool = [...new Set(lookFits.length ? lookFits : ["sat", ...data.looks.map((l) => l.id.slice(5))])];
  const lookId = at(lookPool);
  const skinId = lookId === "sat" ? at(fam.skins.filter((id) => id !== "fact")) : `look-${lookId}`;
  const base: Skin = [...data.skins, ...data.looks].find((s) => s.id === skinId)!;
  if (!base) throw new Error(`unknown look ${lookId}`);
  const hue = (r() < 0.5 ? -1 : 1) * (12 + Math.floor(r() * 21)); // 12..32 degrees either way
  const swapA = r() < 0.5;
  const shift = (h: string) => hueShift(h, hue);
  // drawn looks: the basemap colours move half as far, so the land and sea keep their character
  const half = (h: string) => hueShift(h, Math.round(hue / 2));
  const map = base.map ? Object.fromEntries(Object.entries(base.map).map(([k, v]) => [k, half(v)])) as NonNullable<Skin["map"]> : undefined;
  const c = { ...base.colors };
  for (const role of ["a1", "a2", "a3", "a4", "key"] as Role[]) c[role] = shift(base.colors[role]);
  if (swapA) [c.a1, c.a2] = [c.a2, c.a1];
  c.keyText = lum(c.key) > 150 ? "#0B0B0C" : "#FFFFFF";
  const pairs = data.fontPairsLatin?.length ? data.fontPairsLatin : data.fontPairs;
  const [label, cap] = at(pairs.filter(([l, cc]) => l !== base.font.label || cc !== base.font.cap));
  const skin: Skin = {
    ...base,
    id: `dna-${seed.toString(16)}`,
    nameEn: `${channel} (Design DNA from ${base.nameEn})`,
    gradeA: base.grade === "natural" || base.grade === "relief" ? base.gradeA : shift(base.gradeA),
    gradeB: base.grade === "natural" || base.grade === "relief" ? base.gradeB : shift(base.gradeB),
    colors: c,
    ...(map ? { map } : {}),
    font: { label, cap },
    badge: at(BADGES),
    caption: at(CAPTIONS),
    mascot: at(data.mascots.map((m) => m.id)),
  };
  return { channel, niche, seed, salt, style, alsoFits: pool.filter((id) => id !== style).slice(0, 3), baseSkin: base.id, skin, hue, swapA, signature: at(SIGNATURES), photo: PHOTO_FRAMES[fnv1a(`${seed}|photo`) % PHOTO_FRAMES.length][0], cover: COVERS ? COVER_TEMPLATES[fnv1a(`${seed}|cover`) % COVER_TEMPLATES.length][0] : undefined };
}

/** Problems that make a card "a catalog skin left unchanged"; empty = unique enough. */
function problems(s: Skin): string[] {
  const out: string[] = [];
  for (const lib of [...data.skins, ...data.looks]) {
    if ((lib.base ?? "satellite") !== (s.base ?? "satellite")) continue;
    const same = (["a1", "a2", "a3", "a4", "key"] as Role[]).filter((role) => dist(s.colors[role], lib.colors[role]) < 24).length;
    const parts = [s.font.label === lib.font.label && s.font.cap === lib.font.cap, s.caption === lib.caption, s.badge === lib.badge, s.grade === lib.grade && dist(s.gradeA, lib.gradeA) < 24 && dist(s.gradeB, lib.gradeB) < 24].filter(Boolean).length;
    if (same >= 3) out.push(`${same} of 5 accent colours equal skin "${lib.id}"`);
    if (same + parts >= 5) out.push(`too close to skin "${lib.id}" (${same} colours + ${parts} of fonts/caption/badge/grade)`);
  }
  return out;
}

function cardMd(k: Card) {
  const s = k.skin;
  const m = data.mascots.find((x) => x.id === s.mascot)!;
  const st = data.styles.find((x) => x.id === k.style)!;
  const fp = `${k.style}·${s.base ?? "satellite"}·${k.baseSkin}·h${k.hue}${k.swapA ? "s" : ""}·${s.font.label}/${s.font.cap}·${s.badge}·${s.caption}·${s.mascot}·${k.photo}${k.cover ? `·${k.cover}` : ""}`;
  const row = (role: Role, use: string) => `| ${role} | \`${s.colors[role]}\` | ${use} |`;
  return `# STYLE-CARD: ${k.channel}

Generated by Design DNA (\`design-dna.ts\`) for niche "${k.niche}". Follow this card in EVERY episode. Change it only
with the human's approval, then re-run \`--check\`. Fingerprint: \`${fp}\` (seed ${k.seed.toString(16)}, salt ${k.salt}).

## Template
- Main style: **${st.id} ${st.nameEn}**. Also fits this niche: ${k.alsoFits.join(", ") || "-"}.
- Map look: **${s.base && s.base !== "satellite" ? data.looks.find((l) => l.id === k.baseSkin)!.nameEn : "Satellite imagery"}**.
- Built from the 56-style guide ${s.base && s.base !== "satellite" ? "look" : "skin"} **${k.baseSkin}**, then changed: accent hues shifted ${k.hue > 0 ? "+" : ""}${k.hue}°${k.swapA ? ", the first two accents swapped" : ""}, fonts, caption box, badge and mascot re-picked.

## Basemap
${s.base && s.base !== "satellite" && s.map
    ? `- Drawn look **${s.base}** (globe shader u_base, AGENTS.md 14.0): land \`${s.map.land}\` / \`${s.map.land2}\`, sea \`${s.map.sea}\` / \`${s.map.sea2}\`, coast \`${s.map.edge}\`, line ink \`${s.map.ink}\`, background \`${s.map.space}\`. Land, height and depth come from the baked rasters (OSM land mask, Terrain Tiles); ${["vivid", "lowpoly", "pixel", "cloud"].includes(s.base) ? "colour from NASA GIBS imagery." : "no imagery colour."}
- Fills: **${s.region}** · Chips and cards: **${s.chip}** · Arrows: **${s.arrow}**`
    : `- Grade: **${s.grade}**, gradeA \`${s.gradeA}\`, gradeB \`${s.gradeB}\`, brightness ${s.dark}. NASA GIBS imagery only.`}

## Palette (role → colour)
| role | colour | use |
|---|---|---|
${row("a1", "main fill / side A / current item")}
${row("a2", "second fill / side B")}
${row("a3", "highlight, the one thing to look at")}
${row("a4", "fourth fill, positive")}
${row("muted", "earlier or inactive items")}
${row("key", "keyword marker in captions, hook last line")}
${row("keyText", "text on the key colour")}
${row("ink", "space, darkest background")}
${row("glass", "label and caption boxes")}
${row("text", "text on boxes")}

## Type
- Labels and numbers: **${s.font.label}** · Captions: **${s.font.cap}** (OFL via \`@remotion/google-fonts\` in the history kit, or the same families in your channel \`identity.ts\`). Design DNA picks from \`fontPairsLatin\` by default. Use \`fontPairs\` only when \`PROJECT.md\` targets a non-Latin voiceover. Never mix in other faces.

## Shapes
- Badge / rank / reason shape: **${s.badge}** · Caption box: **${s.caption}** · Corner roundness ×${s.round}
- Stickers: die-cut border \`${s.sticker.border}\`, width ×${s.sticker.width}, shadow ${s.sticker.shadow ? "on" : "off"}

## Guide mascot
- **${m.nameEn}**: ${m.descEn ?? ""}
- Make it the channel's own: add ONE accessory of your choice (scarf, badge with the channel initial, tiny backpack) and keep it in every episode. Never a pith helmet or khaki explorer outfit.

## Real photos (Wikimedia Commons)
- Frame: **${PHOTO_FRAMES.find(([id]) => id === k.photo)![1]}**. Use only this frame, in the card's colours and fonts.
- Fetch with \`bun <skill>/scripts/commons.ts\` (PD, CC0, CC BY, CC BY-SA only); every photo shows its credit line on screen and goes into ATTRIBUTION.md and the description.

${k.cover ? `## Covers
- Cover template: **${k.cover}** (${COVER_TEMPLATES.find(([id]) => id === k.cover)![1]}). Make every cover with \`bun <skill>/scripts/cover.ts --card STYLE-CARD.md\`: series tag in the key colour, headline under 10 words ending with "?" or a paradox, one big number, one hero prop; check the 320 px legibility sheet.

` : ""}## Signature move
- ${k.signature}

## Rules
- Never copy another channel's logo, mascot, palette pairing, caption styling or wording.
- Run \`bun <skill>/scripts/design-dna.ts --check STYLE-CARD.md\` before episode 1 and after any change to this card.

\`\`\`json skin
${JSON.stringify(s, null, 2)}
\`\`\`
`;
}

// ---------------------------------------------------------------- CLI
const args = process.argv.slice(2);
const flag = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
if (args[0] === "--check") {
  const md = await Bun.file(args[1] ?? "STYLE-CARD.md").text();
  const json = md.match(/```json skin\n([\s\S]+?)\n```/);
  if (!json) { console.error("no ```json skin block in the card"); process.exit(1); }
  const p = problems(JSON.parse(json[1]) as Skin);
  if (p.length) { console.error("NOT UNIQUE:\n- " + p.join("\n- ")); process.exit(1); }
  console.log("OK: the card is not a catalog skin left unchanged");
} else if (args[0] === "--list") {
  const rows = [
    ...data.skins.map((s) => `skin  ${s.id.padEnd(12)} ${s.nameEn}`),
    ...data.looks.map((l) => `look  ${l.id.padEnd(12)} ${l.nameEn}`),
    ...data.styles.map((s) => `style ${s.id.padEnd(12)} ${s.nameEn}`),
    ...data.mascots.map((m) => `mascot ${m.id.padEnd(10)} ${m.nameEn}`),
  ];
  console.log(rows.join("\n"));
} else {
  const style = flag("--style");
  const out = flag("--out") ?? "STYLE-CARD.md";
  const [channel, niche = ""] = args;
  if (!channel) { console.error('usage: bun design-dna.ts "<channel name>" "<niche>" [--style mNN] [--out STYLE-CARD.md]'); process.exit(2); }
  let card = pick(channel, niche, style, 0);
  while (problems(card.skin).length && card.salt < 64) card = pick(channel, niche, style, card.salt + 1);
  const p = problems(card.skin);
  if (p.length) { console.error("could not find a unique card:\n- " + p.join("\n- ")); process.exit(1); }
  await Bun.write(out, cardMd(card));
  console.log(`${out}: ${card.style} from ${card.baseSkin}, hue ${card.hue}°, ${card.skin.font.label}/${card.skin.font.cap}, ${card.skin.badge}, ${card.skin.caption}, mascot ${card.skin.mascot}`);
}
