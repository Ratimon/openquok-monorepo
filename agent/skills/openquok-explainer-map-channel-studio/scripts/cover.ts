// cover.ts (openquok-explainer-map-channel-studio): clip covers in your channel's look, three sizes from one command.
// Needs: the cover compositions in your Remotion project (copy scripts/Cover.reference.tsx to src/covers/Cover.tsx and
// mount <CoverComps /> in src/Root.tsx), your STYLE-CARD.md from Design DNA, and Bun. ImageMagick is optional (the
// 320 px legibility sheet).
//
//   bun <skill>/scripts/cover.ts --card STYLE-CARD.md --headline "The canal you commute on | Dug for**war?**" \
//     --number "B.E. 2380" --tag "City notebook" --source "Royal Chronicle, Rama III" <art> --out covers/ep12
//
// Art (pick one; the first two need no image model):
//   --from-frame <compId> <seconds>  a frame of your own clip: <compId>-v for 9:16 and <compId> for 16:9 when both
//                                    exist; rendered with props {"clean": true} so a scene that reads that prop can hide
//                                    its hook, captions and credits (AGENTS.md 14.8 shows the three-line change)
//   --art <png|jpg>                  any picture you may use, e.g. a free-licence photo from scripts/commons.ts; put
//                                    its credit in --credit
//   --prompt "<one hero prop scene>" image-model art through the command in env COVER_IMAGE_CMD, a template with
//                                    {prompt} and {out}, e.g. COVER_IMAGE_CMD='mytool --out {out} "{prompt}"'. Without
//                                    COVER_IMAGE_CMD the script stops and asks for --art or --from-frame.
// Options: --template band|stack|badge (default: the "Cover template" line of the card), --credit "<photo/map credit>",
// --entry src/index.ts (your Remotion entry). Output: cover-9x16.png, cover-16x9.png, cover-1x1.png, legibility.png.
// Rules checked here: headline under 10 words, no full stop after Thai text, a number is given, art exists.
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const fail = (msg: string): never => {
  console.error(msg);
  process.exit(1);
};
const need = (k: string) => opt(k) ?? fail(`--${k} is required (see the header of this script)`);
const run = (cmd: string[]) => {
  const p = Bun.spawnSync(cmd, { stdout: "inherit", stderr: "inherit" });
  if (p.exitCode !== 0) fail(`failed: ${cmd.join(" ")}`);
};

const headline = need("headline"), number = need("number"), tag = need("tag");
const out = resolve(need("out"));
const entry = opt("entry") ?? "src/index.ts";
const words = headline.replace(/\*\*|\|/g, " ").trim().split(/\s+/).length;
if (words >= 10) fail(`headline has ${words} words; keep it under 10`);
if (/[\u0E00-\u0E7F]\.\s*$/.test(headline.replace(/\*\*/g, ""))) fail("no full stop after Thai text");

// skin + template from the STYLE-CARD (Design DNA)
const cardPath = need("card");
const card = await Bun.file(cardPath).text();
const json = card.match(/```json(?: skin)?\s*\n([\s\S]+?)\n```/) ?? fail(`${cardPath}: no \`\`\`json skin block`);
const custom = JSON.parse(json[1]);
const template = opt("template") ?? card.match(/Cover template:\s*\*\*(band|stack|badge)\*\*/)?.[1] ?? "band";
if (!["band", "stack", "badge"].includes(template)) fail("--template must be band, stack or badge");

mkdirSync(out, { recursive: true });
mkdirSync("public/covers", { recursive: true });
const name = basename(out);
let art = opt("art");
let artWide: string | undefined;
const ff = args.indexOf("--from-frame");
if (ff >= 0) {
  const comp = args[ff + 1], sec = Number(args[ff + 2]);
  if (!comp || !Number.isFinite(sec)) fail("--from-frame <compId> <seconds>");
  const props = join(out, "clean-props.json");
  writeFileSync(props, JSON.stringify({ clean: true }));
  const frame = String(Math.round(sec * 30));
  const still = (id: string, file: string) => run(["bunx", "remotion", "still", entry, id, file, `--frame=${frame}`, `--props=${props}`]);
  // 9:16 from <comp>-v when the project has it, else from <comp> itself
  const ids = new TextDecoder().decode(Bun.spawnSync(["bunx", "remotion", "compositions", entry, "--quiet"]).stdout);
  const has = (id: string) => ids.split(/\s+/).includes(id);
  art = join(out, "art-9x16.png");
  still(has(`${comp}-v`) ? `${comp}-v` : comp, art);
  if (has(`${comp}-v`) && has(comp)) {
    artWide = join(out, "art-16x9.png");
    still(comp, artWide);
  }
} else if (!art) {
  const prompt = opt("prompt") ?? fail("give --from-frame <compId> <seconds>, --art <png|jpg> or --prompt \"<hero prop scene>\"");
  const cmd = process.env.COVER_IMAGE_CMD ?? fail("--prompt needs env COVER_IMAGE_CMD (a command with {prompt} and {out}); or use --art / --from-frame");
  art = join(out, "art-9x16.png");
  const full = `${prompt} Tall 9:16. One single hero prop in the middle third, a calm light band across the top 30 %, bright illustrated map style. Absolutely no text, letters, numbers or logos.`;
  run(["sh", "-c", cmd.replaceAll("{out}", JSON.stringify(art)).replaceAll("{prompt}", JSON.stringify(full))]);
}
if (!art || !existsSync(art)) fail(`art not found: ${art}`);

// art goes under public/ so the compositions can read it with staticFile()
const ext = art.endsWith(".jpg") || art.endsWith(".jpeg") ? ".jpg" : ".png";
copyFileSync(art, `public/covers/${name}-art${ext}`);
if (artWide) copyFileSync(artWide, `public/covers/${name}-art-wide.png`);
const source = [opt("source"), opt("credit")].filter(Boolean).join(" · ") || undefined;
const base = { art: `covers/${name}-art${ext}`, artWide: artWide ? `covers/${name}-art-wide.png` : undefined, headline, number, tag, template, custom, source };
for (const [id, aspect] of [["cover-9x16", "9:16"], ["cover-16x9", "16:9"], ["cover-1x1", "1:1"]] as const) {
  const props = join(out, `${id}.props.json`);
  writeFileSync(props, JSON.stringify({ ...base, aspect }));
  run(["bunx", "remotion", "still", entry, id, join(out, `${id}.png`), `--props=${props}`]);
}
// legibility: the three at phone-feed size (9:16 at 320 px tall), side by side
const mg = Bun.spawnSync(["magick", "(", join(out, "cover-9x16.png"), "-resize", "x320", ")", "(", join(out, "cover-16x9.png"), "-resize", "x180", ")", "(", join(out, "cover-1x1.png"), "-resize", "x180", ")", "-background", "#202020", "-gravity", "center", "-splice", "12x0", "+append", join(out, "legibility.png")]);
console.log(mg.exitCode === 0 ? `${out}: cover-9x16.png cover-16x9.png cover-1x1.png legibility.png` : `${out}: three covers done (install ImageMagick for legibility.png)`);
