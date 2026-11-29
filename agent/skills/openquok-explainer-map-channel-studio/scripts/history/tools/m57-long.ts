// m57 long-form renderer: bun tools/m57-long.ts [--v] [--stills=name@sec,...] [--audit] [--cheap [--pace=1,8]]
// Renders the m57 scene the cheap way: every motion frame once plus ONE frame per still hold (src/kit/m57-cheap.ts),
// then ffmpeg's concat demuxer holds each still for its real length, so a 50-minute episode costs only its motion.
//   --stills=chapter@13,index@39.5   real-time stills  -> out/web/m57[-v]-<name>.jpg (1280 px long side)
//   --audit                          renders the first and last frame of every hold at real time and checks they are
//                                    byte-identical (a mismatch = something moves outside the declared windows)
//   --cheap                          compressed render -> out/renders/m57[-v]-cheap.mp4 (+ .srt captions and
//                                    -chapters.txt YouTube chapter lines next to it); --pace=1,8 also writes
//                                    m57[-v]-cheap-x8.mp4 from the SAME frames with every still hold 8x longer
// Writes only under out/ (videos, stills) and cache/tmp/ (frames). Run under `nice -n 19`.
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderFrames, renderStill, selectComposition } from "@remotion/renderer";
import { FPS } from "../src/kit/core";
import { clock, planCheap, srt } from "../src/kit/m57-cheap";
import { CAPS, CHAPTERS, MOTION_VISUAL, SECONDS } from "../src/kit/m57-demo";
import { MEDIA, ROOT } from "./lib";

const args = Bun.argv.slice(2);
const portrait = args.includes("--v");
const sfx = portrait ? "-v" : "";
const stills = args.find((a) => a.startsWith("--stills="))?.slice(9).split(",").map((s) => s.split("@") as [string, string]) ?? [];
mkdirSync(MEDIA + "tmp", { recursive: true });
const RENDERS = ROOT + "out/renders/";
const WEB = ROOT + "out/web/";
mkdirSync(RENDERS, { recursive: true });
mkdirSync(WEB, { recursive: true });

const ffmpeg = (a: string[]) => {
  const r = Bun.spawnSync(["ffmpeg", "-nostdin", "-v", "error", "-y", ...a]);
  if (r.exitCode !== 0) throw new Error(`ffmpeg ${a.join(" ")}\n${r.stderr.toString()}`);
};

const plan = planCheap(MOTION_VISUAL, SECONDS, FPS);
const motionFrames = plan.hold.filter((h) => h === 1).length - plan.holds.length;
console.log(
  `scene ${plan.sceneFrames} frames, compressed ${plan.frames.length} (${motionFrames} motion + ${plan.holds.length} holds), ` +
    `${((1 - plan.frames.length / plan.sceneFrames) * 100).toFixed(0)}% of frames skipped`,
);

const t0 = performance.now();
const serveUrl = await bundle({ entryPoint: ROOT + "src/kit/m57-entry.tsx", publicDir: ROOT + "public" });
console.log(`bundle ${((performance.now() - t0) / 1000).toFixed(1)}s`);
const chromiumOptions = { gl: "angle" as const };
const full = await selectComposition({ serveUrl, id: `m57-full${sfx}`, chromiumOptions });

for (const [name, sec] of stills) {
  const out = `${WEB}m57${sfx}-${name}.jpg`;
  const png = `${MEDIA}tmp/m57${sfx}-${name}.png`;
  await renderStill({ serveUrl, composition: full, frame: Math.round(+sec * FPS), output: png, imageFormat: "png", chromiumOptions });
  ffmpeg(["-i", png, "-vf", `scale=${portrait ? "720:1280" : "1280:720"}:flags=lanczos`, "-q:v", "3", out]);
  rmSync(png);
  console.log(`still ${out}`);
}

if (args.includes("--audit")) {
  const t1 = performance.now();
  const bad: string[] = [];
  for (const [a, b] of plan.holds.filter(([a, b]) => b - a >= 3)) {
    const shot = async (frame: number) => (await renderStill({ serveUrl, composition: full, frame, output: null, imageFormat: "png", chromiumOptions })).buffer!;
    const [x, y] = [await shot(a), await shot(b)];
    if (!Buffer.from(x).equals(Buffer.from(y))) bad.push(`${(a / FPS).toFixed(2)}-${(b / FPS).toFixed(2)}s`);
  }
  const n = plan.holds.filter(([a, b]) => b - a >= 3).length;
  console.log(`audit ${n} holds in ${((performance.now() - t1) / 1000).toFixed(1)}s: ${bad.length ? "MOVING in " + bad.join(", ") : "all still"}`);
}

if (args.includes("--cheap")) {
  const t2 = performance.now();
  const comp = await selectComposition({ serveUrl, id: `m57-cheap${sfx}`, chromiumOptions });
  const dir = `${MEDIA}tmp/m57${sfx}-cheap/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await renderFrames({ serveUrl, composition: comp, outputDir: dir, imageFormat: "jpeg", jpegQuality: 92, concurrency: 8, chromiumOptions, inputProps: {}, onStart: () => undefined, onFrameUpdate: () => undefined });
  const files = readdirSync(dir).filter((f) => f.endsWith(".jpeg")).sort();
  if (files.length !== plan.frames.length) throw new Error(`rendered ${files.length} frames, plan has ${plan.frames.length}`);
  const tFrames = (performance.now() - t2) / 1000;
  // one frame set, any pacing: --pace=1,8 also writes a version whose still holds last 8x longer (the listen-while-
  // working pace; in a real episode the holds stretch to the narration). Motion frames always play at 1x.
  const paces = (args.find((a) => a.startsWith("--pace="))?.slice(7) ?? "1").split(",").map(Number);
  for (const pace of paces) {
    const secs = plan.hold.map((h) => (h > 1 ? (h * pace) / FPS : 1 / FPS));
    const total = secs.reduce((s, v) => s + v, 0);
    // concat list: each image held for its run length; the last file is repeated (concat demuxer drops the last duration)
    const list = ["ffconcat version 1.0", ...files.flatMap((f, i) => [`file '${dir}${f}'`, `duration ${secs[i].toFixed(6)}`]), `file '${dir}${files[files.length - 1]}'`].join("\n");
    await Bun.write(`${dir}list.ffconcat`, list);
    const out = `${RENDERS}m57${sfx}-cheap${pace === 1 ? "" : `-x${pace}`}.mp4`;
    const t3 = performance.now();
    ffmpeg([
      "-f", "concat", "-safe", "0", "-i", `${dir}list.ffconcat`, "-an",
      "-vf", `fps=${FPS},scale=out_range=tv:out_color_matrix=bt709:flags=lanczos,format=yuv420p`,
      "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-t", total.toFixed(3), "-movflags", "+faststart", out,
    ]);
    const mb = (Bun.file(out).size / 1e6).toFixed(2);
    console.log(`cheap x${pace} ${out}: ${total.toFixed(1)}s of video from ${plan.frames.length} rendered frames (full render would be ${Math.round(total * FPS)}), encode ${((performance.now() - t3) / 1000).toFixed(1)}s, ${mb} MB`);
  }
  rmSync(dir, { recursive: true, force: true });
  await Bun.write(`${RENDERS}m57${sfx}-cheap.srt`, srt(CAPS));
  await Bun.write(`${RENDERS}m57-chapters.txt`, [`00:00 Opening`, ...CHAPTERS.map((c) => `${clock(c.startS)} Point ${c.no} ${c.place} ${c.year}`)].join("\n") + "\n");
  console.log(`frames ${plan.frames.length}/${plan.sceneFrames} rendered in ${tFrames.toFixed(1)}s, cheap total ${((performance.now() - t2) / 1000).toFixed(1)}s`);
}
