// Design DNA (storytelling): one channel name + niche -> one unique look, written to STYLE-CARD.md. Same input, same
// card (the pick is seeded by the text, so re-running never drifts); a different channel name gives a different card.
//   bun design-dna.ts "<channel name>" "<niche>" [--style 34|s34] [--out STYLE-CARD.md]   pick and write the card
//   --style accepts book 1-51 or catalog key s01-s51 (book N = key sNN); bonus doodle is s00 in style-draw only
//   bun design-dna.ts --check STYLE-CARD.md                                                verify a card (exit 1 = fail)
// The pick: book style (from the niche) x palette (24, hue-shifted 12-32°) x font pair x caption box x texture x
// motion feel x transition x signature move. The check refuses a card that is a book style left unchanged (3 or more of
// its 5 main colours equal one style's STYLE SPEC colours, or that style's own fonts), the two banned looks (orange on
// navy, a red fill with a yellow keyword) and text with contrast under 4.5:1.
// Data: design-dna.data.json next to this file (every book style's palette and fonts, the option lists).
import { dirname, join } from "node:path";

type Role = "bg" | "surface" | "ink" | "primary" | "accent" | "highlight";
type Opt = { id: string; en: string };
type Data = {
  roleUse: Record<Role, string>;
  palettes: { id: string; nameEn: string; dark: boolean; colors: Record<Role, string> }[];
  fontPairs: [string, string][];
  captions: Opt[];
  signatures: string[];
  textures: Opt[];
  motions: Opt[];
  transitions: Opt[];
  niches: { re: string; ids: string[] }[];
  styles: { id: string; no: number; nameEn: string; fit: string; pack: string | null; palette: string[]; fonts: string[] }[];
};
type Card = {
  channel: string; niche: string; seed: number; salt: number; style: string; alsoFits: string[];
  palette: string; hue: number; colors: Record<Role, string>; fonts: [string, string];
  caption: string; texture: string; motion: string; transition: string; signature: number;
};
const data: Data = await Bun.file(join(dirname(Bun.main), "design-dna.data.json")).json();
const ROLES: Role[] = ["bg", "surface", "ink", "primary", "accent", "highlight"];
const MAIN: Role[] = ["bg", "ink", "primary", "accent", "highlight"];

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
function hsl(hex: string) {
  const [r, g, b] = hex2rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (d < 1e-6) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = ((max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
  return { h, s, l };
}
function fromHsl(h: number, s: number, l: number) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgb2hex([r + m, g + m, b + m].map((v) => v * 255));
}
const hueShift = (hex: string, deg: number) => { const { h, s, l } = hsl(hex); return s < 0.05 ? hex.toUpperCase() : fromHsl((h + deg + 720) % 360, s, l); };
const dist = (a: string, b: string) => Math.hypot(...hex2rgb(a).map((v, i) => v - hex2rgb(b)[i]));
function luminance(hex: string) {
  const [r, g, b] = hex2rgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const isOrange = (hex: string) => { const { h, s, l } = hsl(hex); return h >= 15 && h <= 42 && s > 0.45 && l > 0.35 && l < 0.75; };
const isNavy = (hex: string) => { const { h, s, l } = hsl(hex); return h >= 200 && h <= 250 && s > 0.2 && l < 0.3; };
const isRed = (hex: string) => { const { h, s, l } = hsl(hex); return (h >= 345 || h <= 12) && s > 0.45 && l > 0.25 && l < 0.65; };
const isYellow = (hex: string) => { const { h, s, l } = hsl(hex); return h >= 44 && h <= 64 && s > 0.6 && l > 0.45; };

// ---------------------------------------------------------------- pick
const styleKey = (v: string) => (/^s\d\d$/.test(v) ? v : data.styles.find((s) => s.no === Number(v))?.id ?? v);

function pick(channel: string, niche: string, forced: string | undefined, salt: number): Card {
  const norm = (s: string) => s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
  const seed = fnv1a(`${norm(channel)}|${norm(niche)}|${salt}`);
  const r = rng(seed);
  const at = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const fits = data.niches.filter((n) => new RegExp(n.re, "i").test(niche)).flatMap((n) => n.ids);
  const pool = [...new Set(fits.length ? fits : data.styles.map((s) => s.id))];
  const style = forced ? styleKey(forced) : at(pool);
  const meta = data.styles.find((s) => s.id === style);
  if (!meta) throw new Error(`unknown book style ${forced} (use the book number 1-${data.styles.length} or the key sNN)`);
  const pal = at(data.palettes);
  const hue = (r() < 0.5 ? -1 : 1) * (12 + Math.floor(r() * 21));
  const colors = { ...pal.colors };
  for (const role of ["primary", "accent", "highlight"] as Role[]) colors[role] = hueShift(pal.colors[role], hue);
  for (const role of ["bg", "surface"] as Role[]) colors[role] = hueShift(pal.colors[role], Math.round(hue / 3));
  const fonts = at(data.fontPairs.filter(([h, b]) => !meta.fonts.includes(h) && !meta.fonts.includes(b)));
  return {
    channel, niche, seed, salt, style, alsoFits: pool.filter((id) => id !== style).slice(0, 4), palette: pal.id, hue, colors, fonts,
    caption: at(data.captions).id, texture: at(data.textures).id, motion: at(data.motions).id, transition: at(data.transitions).id,
    signature: Math.floor(r() * data.signatures.length),
  };
}

/** Why a card is not unique or not allowed; empty = OK. */
function problems(k: Pick<Card, "style" | "colors" | "fonts">): string[] {
  const out: string[] = [];
  const c = k.colors;
  for (const s of data.styles) {
    const same = MAIN.filter((role) => s.palette.some((h) => dist(c[role], h) < 28)).length;
    if (same >= 3) out.push(`${same} of 5 main colours equal style ${s.no} (${s.id} ${s.nameEn})`);
  }
  const own = data.styles.find((s) => s.id === k.style);
  if (own && (own.fonts.includes(k.fonts[0]) || own.fonts.includes(k.fonts[1]))) out.push(`font ${k.fonts.join(" / ")} is the book look of style ${own.no}`);
  if (isNavy(c.bg) && ["primary", "accent", "highlight"].some((role) => isOrange(c[role as Role]))) out.push("banned look: orange on navy");
  if ((isRed(c.bg) || isRed(c.primary) || isRed(c.surface)) && isYellow(c.highlight)) out.push("banned look: red fill with a yellow keyword");
  if (contrast(c.ink, c.bg) < 4.5) out.push(`text contrast ink/bg ${contrast(c.ink, c.bg).toFixed(2)} < 4.5`);
  if (contrast(c.ink, c.surface) < 4.5) out.push(`text contrast ink/surface ${contrast(c.ink, c.surface).toFixed(2)} < 4.5`);
  return out;
}

function cardMd(k: Card) {
  const st = data.styles.find((s) => s.id === k.style)!;
  const opt = (list: Opt[], id: string) => list.find((o) => o.id === id)!;
  const sig = data.signatures[k.signature];
  const fp = `${k.style}·${k.palette}·h${k.hue}·${k.fonts.join("/")}·${k.caption}·${k.texture}·${k.motion}·${k.transition}·g${k.signature}`;
  const json = { style: k.style, palette: k.palette, hue: k.hue, colors: k.colors, fonts: k.fonts, caption: k.caption, texture: k.texture, motion: k.motion, transition: k.transition, signature: k.signature };
  return `# STYLE-CARD: ${k.channel}

Generated by Design DNA (\`design-dna.ts\`) for niche "${k.niche}". Follow this card in EVERY episode. Change it only
with the human's approval, then re-run \`--check\`. Fingerprint: \`${fp}\` (seed ${k.seed.toString(16)}, salt ${k.salt}).

## Template
- Main style: **style ${st.no} ${st.nameEn}** (key ${st.id}; fits: ${st.fit}). Also fits this niche: ${k.alsoFits.map((id) => { const s = data.styles.find((x) => x.id === id)!; return `${s.no} ${s.nameEn}`; }).join(", ") || "-"}.
- Keep from the book style: its medium, layout grid, beat timing and how it shows facts. Replace: palette, fonts, caption box, texture, motion feel, transitions and the signature move below. The book style's own signature move is NOT used.

## Palette (role → colour)
Built from palette **${k.palette}**, hue shifted ${k.hue > 0 ? "+" : ""}${k.hue}° (primary, accent, highlight; background a third of that).
| role | colour | use |
|---|---|---|
${ROLES.map((role) => `| ${role} | \`${k.colors[role]}\` | ${data.roleUse[role]} |`).join("\n")}

## Type
- Headlines and numbers: **${k.fonts[0]}** · Body and captions: **${k.fonts[1]}** (OFL Google Fonts). Never mix in other faces.

## Captions, texture, motion
- Caption box: **${k.caption}**: ${opt(data.captions, k.caption).en}.
- Texture: **${k.texture}**: ${opt(data.textures, k.texture).en}.
- Motion feel: **${k.motion}**: ${opt(data.motions, k.motion).en}.
- Transitions: **${k.transition}**: ${opt(data.transitions, k.transition).en}.

## Signature move
- ${sig}

## Rules
- Never copy another channel's logo, mascot, palette pairing, caption styling or wording.
- Real photos only from Wikimedia Commons (PD, CC0, CC BY, CC BY-SA), credited on screen and in the description.
- Run \`bun <skill>/scripts/design-dna.ts --check STYLE-CARD.md\` before episode 1 and after any change to this card.

\`\`\`json card
${JSON.stringify(json, null, 2)}
\`\`\`
`;
}

// ---------------------------------------------------------------- CLI
const args = process.argv.slice(2);
const flag = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
if (args[0] === "--check") {
  const md = await Bun.file(args[1] ?? "STYLE-CARD.md").text();
  const m = md.match(/```json card\n([\s\S]+?)\n```/);
  if (!m) { console.error("no ```json card block in the card"); process.exit(1); }
  const p = problems(JSON.parse(m[1]));
  if (p.length) { console.error("NOT OK:\n- " + p.join("\n- ")); process.exit(1); }
  console.log("OK: the card is not a book style left unchanged, avoids the banned looks and its text contrast passes");
} else {
  const style = flag("--style");
  const out = flag("--out") ?? "STYLE-CARD.md";
  const [channel, niche = ""] = args;
  if (!channel) { console.error('usage: bun design-dna.ts "<channel name>" "<niche>" [--style <book 1-51>|<catalog key sNN>] [--out STYLE-CARD.md]'); process.exit(2); }
  let card = pick(channel, niche, style, 0);
  while (problems(card).length && card.salt < 64) card = pick(channel, niche, style, card.salt + 1);
  const p = problems(card);
  if (p.length) { console.error("could not find a unique card:\n- " + p.join("\n- ")); process.exit(1); }
  await Bun.write(out, cardMd(card));
  const st = data.styles.find((s) => s.id === card.style)!;
  console.log(`${out}: style ${st.no} (${st.id}) · palette ${card.palette} ${card.hue}° · ${card.fonts.join("/")} · ${card.caption} · ${card.texture} · ${card.motion} · ${card.transition}`);
}
