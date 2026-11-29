// m60 long-form renderer: bun tools/m60-long.ts [--v] [--chunk=30] [--resume] [--stills=name@sec,...] [--sheet] [--theme=neon]
// Renders the long cut (LONG in src/kit/m60-script.ts, comps m60-long / m60-long-v in src/kit/m60-entry.tsx) in
// chunks: every chunk of --chunk seconds is its own renderMedia call (its own browser, frames streamed straight into
// an H.264 chunk file), so memory stays flat for a 15-minute episode; chunks land in MEDIA/tmp/m60-long[-v]-chunks/ and
// --resume skips the ones already finished (after a crash or a stop). Then ffmpeg joins them without re-encoding, muxes
// the voice mix (cache/vo/m60-long/mix.wav: the episode's voice + music mix, made in the channel's own audio step) and writes:
//   out/renders/m60-long[-v].mp4        master (CRF 16, with sound when the mix exists)
//   out/web/m60-long[-v].mp4 + .jpg     web encode (limited-range BT.709, ~2 Mbps, faststart) + poster
//   out/renders/m60-long[-v].srt        captions for YouTube CC, and m60-long-chapters.txt (YouTube chapter lines)
//   --stills=name@sec                     real-time stills -> out/web/m60-long[-v]-<name>.jpg
//   --sheet                               the stage scene sheet (m60-stages) -> out/web/m60-stages.jpg
//   (with --stills or --sheet the tool stops after them unless --render is also given)
//   --theme=neon                          the first night-ops look (src/kit/m60-hud.tsx M60_THEMES); every output name
//                                         gets "-neon" (default theme: heritage, plain names)
// Wall time per chunk and per minute of video goes to out/renders/times.tsv. Writes only under out/ (videos, stills) and cache/ (chunks, voice mix). Run under `nice -n 19`.
import { appendFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { FPS } from "../src/kit/core";
import { captions, clock, timeline } from "../src/kit/m60-episode";
import { LONG } from "../src/kit/m60-script";
import { MEDIA, ROOT } from "./lib";

const args = Bun.argv.slice(2);
const portrait = args.includes("--v");
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const theme = opt("theme") ?? "heritage";
if (theme !== "heritage" && theme !== "neon") throw new Error(`--theme=${theme}: heritage or neon`);
const inputProps = { m60Theme: theme };
const comp = `m60-long${portrait ? "-v" : ""}`;
const tag = theme === "neon" ? "-neon" : "";
const id = comp + tag;
const chunkS = Number(opt("chunk") ?? 30);
const stills = opt("stills")?.split(",").map((s) => s.split("@") as [string, string]) ?? [];
mkdirSync(MEDIA + "tmp", { recursive: true });
const RENDERS = ROOT + "out/renders/", WEB = ROOT + "out/web/";
const CHUNKS = `${MEDIA}tmp/${id}-chunks/`;
const MIX = `${MEDIA}vo/m60-long/mix.wav`;
mkdirSync(RENDERS, { recursive: true });
mkdirSync(WEB, { recursive: true });

const ffmpeg = (a: string[]) => {
  const r = Bun.spawnSync(["ffmpeg", "-nostdin", "-v", "error", "-y", ...a]);
  if (r.exitCode !== 0) throw new Error(`ffmpeg ${a.join(" ")}\n${r.stderr.toString()}`);
};
const chromiumOptions = { gl: "angle" as const };

const tl = timeline(LONG);
const t0 = performance.now();
const serveUrl = await bundle({ entryPoint: ROOT + "src/kit/m60-entry.tsx", publicDir: ROOT + "public" });
console.log(`bundle ${((performance.now() - t0) / 1000).toFixed(1)}s, ${id}: ${tl.seconds.toFixed(1)} s, voiced ${tl.voiced}`);

if (args.includes("--sheet")) {
  const sheet = await selectComposition({ serveUrl, id: "m60-stages", chromiumOptions, inputProps });
  const png = `${MEDIA}tmp/m60-stages.png`;
  await renderStill({ serveUrl, composition: sheet, frame: 0, output: png, imageFormat: "png", chromiumOptions, inputProps });
  ffmpeg(["-i", png, "-q:v", "3", `${WEB}m60-stages${tag}.jpg`]);
  rmSync(png);
  console.log(`sheet ${WEB}m60-stages${tag}.jpg`);
}

const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions, inputProps });
for (const [name, sec] of stills) {
  const png = `${MEDIA}tmp/${id}-${name}.png`;
  await renderStill({ serveUrl, composition, frame: Math.round(+sec * FPS), output: png, imageFormat: "png", chromiumOptions, inputProps });
  ffmpeg(["-i", png, "-vf", `scale=${portrait ? "720:1280" : "1280:720"}:flags=lanczos`, "-q:v", "3", `${WEB}${id}-${name}.jpg`]);
  rmSync(png);
  console.log(`still ${WEB}${id}-${name}.jpg`);
}
if (stills.length || args.includes("--sheet")) if (!args.includes("--render")) process.exit(0);

// ---- chunks
const total = composition.durationInFrames;
const per = Math.round(chunkS * FPS);
if (!args.includes("--resume")) rmSync(CHUNKS, { recursive: true, force: true });
mkdirSync(CHUNKS, { recursive: true });
// a chunk cut short by a crash or a stop is left as <chunk>.part.mp4: drop it, the chunk renders again
for (const f of readdirSync(CHUNKS)) if (f.endsWith(".part.mp4")) rmSync(CHUNKS + f);
const names: string[] = [];
const tR = performance.now();
for (let a = 0, i = 0; a < total; a += per, i++) {
  const b = Math.min(total, a + per) - 1;
  const name = `${CHUNKS}c${String(i).padStart(3, "0")}-${a}-${b}.mp4`;
  names.push(name);
  if (existsSync(name)) {
    console.log(`chunk ${i} ${a}-${b} kept`);
    continue;
  }
  const tc = performance.now();
  await renderMedia({ serveUrl, composition, codec: "h264", crf: 16, muted: true, imageFormat: "jpeg", jpegQuality: 92, concurrency: 6, frameRange: [a, b], chromiumOptions, inputProps, outputLocation: name + ".part.mp4" });
  renameSync(name + ".part.mp4", name);
  const s = (performance.now() - tc) / 1000;
  console.log(`chunk ${i} frames ${a}-${b} (${((b - a + 1) / FPS).toFixed(1)} s) in ${s.toFixed(1)} s`);
  appendFileSync(`${RENDERS}times.tsv`, `${new Date().toISOString()}\t${id} chunk ${i}\trender ${s.toFixed(1)}s\t${((b - a + 1) / FPS).toFixed(1)}s of video\n`);
}
const stray = readdirSync(CHUNKS).filter((f) => f.endsWith(".mp4") && !names.includes(CHUNKS + f));
if (stray.length) throw new Error(`stray chunk files in ${CHUNKS}: ${stray.join(" ")} (run without --resume)`);
const tRender = (performance.now() - tR) / 1000;

// ---- join, mux, web encode, poster, captions, chapters
await Bun.write(`${CHUNKS}list.txt`, names.map((n) => `file '${n}'`).join("\n") + "\n");
const joined = `${CHUNKS}joined.mp4`;
ffmpeg(["-f", "concat", "-safe", "0", "-i", `${CHUNKS}list.txt`, "-c", "copy", joined]);
const master = `${RENDERS}${id}.mp4`;
const audio = existsSync(MIX);
if (audio) ffmpeg(["-i", joined, "-i", MIX, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", master]);
else renameSync(joined, master);
ffmpeg([
  "-i", master,
  "-vf", "scale=out_range=tv:out_color_matrix=bt709:flags=lanczos,format=yuv420p",
  "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
  "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-maxrate", "2000k", "-bufsize", "3000k", "-profile:v", "high", "-level", "4.1",
  ...(audio ? ["-c:a", "aac", "-b:a", "128k"] : ["-an"]), "-movflags", "+faststart", `${WEB}${id}.tmp.mp4`,
]);
renameSync(`${WEB}${id}.tmp.mp4`, `${WEB}${id}.mp4`);
const posterS = tl.T(LONG.stages[1]?.at ?? LONG.stages[0].at) + 2.5;
ffmpeg(["-ss", posterS.toFixed(2), "-i", master, "-frames:v", "1", "-vf", `scale=${portrait ? "720:1280" : "1280:720"}:flags=lanczos`, "-q:v", "3", `${WEB}${id}.jpg`]);
const srt = captions(tl, portrait ? 26 : 44).map((c, i) => {
  const ts = (s: number) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 23).replace(".", ",");
  return `${i + 1}\n${ts(c.a)} --> ${ts(c.b)}\n${c.text}\n`;
});
await Bun.write(`${RENDERS}${id}.srt`, srt.join("\n"));
await Bun.write(`${RENDERS}m60-long-chapters.txt`, ["00:00 Opening", ...LONG.chapters.map((c) => `${clock(tl.T(c.at))} Chapter ${c.n} ${c.title}`)].join("\n") + "\n");
rmSync(CHUNKS, { recursive: true, force: true });
const mins = tl.seconds / 60;
const line = `${id}\trender ${tRender.toFixed(1)}s for ${tl.seconds.toFixed(1)}s (${(tRender / mins).toFixed(0)} s per minute)\tweb ${(Bun.file(`${WEB}${id}.mp4`).size / 1e6).toFixed(1)} MB\taudio ${audio}`;
appendFileSync(`${RENDERS}times.tsv`, `${new Date().toISOString()}\t${line}\n`);
console.log(line);
