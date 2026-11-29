// Final render of both formats with per-frame timing:
//   bun cinema3d/render.ts <storyboard.json> [--comps=<id>,<id>-v] [--concurrency=2] [--gl=angle] [--wait-idle]
// Frames render with @remotion/renderer renderFrames (JPEG q95), whose onFrameUpdate reports each frame's render time;
// ffmpeg then encodes H.264 High yuv420p BT.709 30 fps CRF 16 and muxes out/cinema3d/<id>/audio/mix.wav (audio.ts) when
// it exists. Writes out/cinema3d/<id>/<comp>.mp4, <comp>-frames.tsv (frame, ms) and appends a line to times.tsv.
import { appendFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { renderFrames, selectComposition, type ChromiumOptions } from "@remotion/renderer";
import { ffmpeg, flag, loadBoard, makeBundle, outDir, waitIdle } from "./lib";

const b = await loadBoard(Bun.argv[2]);
const comps = (flag("comps") ?? `${b.id},${b.id}-v`).split(",");
const concurrency = Number(flag("concurrency", "2"));
const gl = flag("gl", "angle") as ChromiumOptions["gl"];
const OUT = outDir(b.id);
const mix = `${OUT}audio/mix.wav`;
mkdirSync(OUT, { recursive: true });

for (const id of comps) {
  const waited = Bun.argv.includes("--wait-idle") ? await waitIdle(`render ${id}`) : 0;
  const t0 = performance.now();
  const serveUrl = await makeBundle();
  const tBundle = (performance.now() - t0) / 1000;
  const composition = await selectComposition({ serveUrl, id, chromiumOptions: { gl } });
  const dir = `${OUT}frames/${id}/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const ms = new Array<number>(composition.durationInFrames).fill(0);
  let last = 0;
  const tf = performance.now();
  await renderFrames({
    serveUrl,
    composition,
    inputProps: composition.props,
    outputDir: dir,
    imageFormat: "jpeg",
    jpegQuality: 95,
    concurrency,
    chromiumOptions: { gl },
    timeoutInMilliseconds: 240_000,
    onStart: () => undefined,
    onFrameUpdate: (done, frame, t) => {
      ms[frame] = t;
      if (done - last >= 45 || done === composition.durationInFrames) {
        last = done;
        console.log(`${id} ${done}/${composition.durationInFrames} frames, ${((performance.now() - tf) / 1000).toFixed(1)} s`);
      }
    },
  });
  const tFrames = (performance.now() - tf) / 1000;
  const files = readdirSync(dir).filter((f) => /\.jpe?g$/.test(f)).sort();
  const pattern = files[0].replace(/\d+(?=\.jpe?g$)/, (m) => `%0${m.length}d`);
  const te = performance.now();
  const out = `${OUT}${id}.mp4`;
  const audio = existsSync(mix)
    ? // AAC overshoots a -1.5 dBTP wav by about 1 dB: a -3 dB limiter keeps the mp4 near -1.8 dBTP
      ["-i", mix, "-map", "0:v", "-map", "1:a", "-af", "alimiter=limit=0.708:level=false:attack=2:release=60", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest"]
    : ["-an"];
  ffmpeg([
    "-framerate", String(composition.fps), "-i", dir + pattern, ...audio,
    "-vf", "scale=out_range=tv:out_color_matrix=bt709:flags=lanczos,format=yuv420p",
    "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high", "-level", "4.2", "-movflags", "+faststart",
    out,
  ]);
  const tEncode = (performance.now() - te) / 1000;
  rmSync(dir, { recursive: true, force: true });
  await Bun.write(`${OUT}${id}-frames.tsv`, "frame\tms\n" + ms.map((v, i) => `${i}\t${v.toFixed(0)}`).join("\n") + "\n");
  const sorted = [...ms].sort((x, y) => x - y);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  const mean = ms.reduce((x, y) => x + y, 0) / ms.length;
  const line = [
    new Date().toISOString(),
    id,
    `waited ${waited.toFixed(0)}s`,
    `bundle ${tBundle.toFixed(1)}s`,
    `frames ${tFrames.toFixed(1)}s (${composition.durationInFrames} @ concurrency ${concurrency}, gl ${gl}, ${((tFrames * 1000) / composition.durationInFrames).toFixed(0)} ms/frame wall)`,
    `per-frame mean ${mean.toFixed(0)} ms, median ${q(0.5).toFixed(0)}, p95 ${q(0.95).toFixed(0)}, max ${sorted[sorted.length - 1].toFixed(0)}`,
    `encode ${tEncode.toFixed(1)}s`,
    `total ${((performance.now() - t0) / 1000).toFixed(1)}s`,
  ].join("\t");
  appendFileSync(`${OUT}times.tsv`, line + "\n");
  console.log(line);
  console.log(out);
}
