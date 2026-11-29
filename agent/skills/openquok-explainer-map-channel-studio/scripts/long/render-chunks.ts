#!/usr/bin/env bun
// render-chunks.ts: renders a long video in chunks of at most --chunk-sec seconds, one command per chunk, then joins
// them without re-encoding. Rerunning the same command resumes: finished chunks are checked (exact frame count) and
// kept, a half-written chunk is thrown away, a render left running by a crashed run is stopped first.
//
//   bun render-chunks.ts --cmd '<template>' --frames N --fps F --dir out/chunks --out out/final.mp4
//        [--chunk-sec 60] [--kind video|images] [--ext mp4] [--offset 0] [--crf 16] [--keep-chunks]
//        [--audio mix.wav | --audio-cmd '<template with {out}>'] [--loud] [--wrap '<prefix>']
//        [--min-ram-gb 2] [--min-disk-gb 4] [--ram-wait 600] [--timeout 0] [--retries 1] [--max-chunks N]
//        [--fresh] [--dry-run]
//
// Template tokens (never put quotes around them, paths come quoted): {from} {to} first and last frame of the chunk,
// inclusive, plus --offset (Blender scenes that start at frame 1: --offset 1); {out} the chunk file to write (--kind
// video) or the empty folder to fill with numbered images (--kind images); {out_stem} {out} without its extension,
// for tools that add their own suffix (one file named <out_stem>*.<ext> is taken as the chunk); {index} {count}
// {frames} {fps}.
//   Remotion:      --cmd 'bunx remotion render src/index.ts Long {out} --frames={from}-{to} --muted --codec=h264 --crf=18'
//   Blender PNGs:  --kind images --offset 1 --cmd 'blender -b scene.blend -o {out}/f_##### -F PNG -s {from} -e {to} -a'
//   Blender movie: --offset 1 --cmd 'blender -b scene.blend -o {out_stem} -s {from} -e {to} -a' (the .blend set to
//                  FFmpeg video, MPEG-4 container, H.264, no sound; Blender appends the frame range to the name)
// --kind images: after the command the folder must hold exactly the chunk's frames (any numbered png/jpg/tif/webp
// names); they are encoded to an H.264 chunk (--crf) and deleted. Sound: render chunks muted and give the whole
// soundtrack once (--audio file, or --audio-cmd rendered once into the chunk folder); --loud brings it to -14 LUFS /
// -1.5 dBTP first (loud.ts). Without either, sound inside the chunks is copied as is (AAC chunk joins can click).
// Before every chunk: free disk >= --min-disk-gb (else stop), available memory >= --min-ram-gb (else wait up to
// --ram-wait s, then stop). Stops of that kind exit 75: run the same command again later.
// --wrap puts a prefix in front of every chunk command (a lock script: --wrap 'bash my-lock.sh long-ep1').
// --max-chunks N renders at most N new chunks and stops (exit 0) - use it to measure the speed before a full render.
// Wall time per chunk goes to <dir>/times.tsv; the end prints seconds of render time per minute of video.
// After a good join the chunks are deleted (--keep-chunks keeps them).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, appendFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { LUFS_TOLERANCE, loudnorm, measureLoudness } from "./loud";
import {
  EXIT_RESUME, IS_WIN, availableRamGB, fillTemplate, freeDiskGB, killTree, media, num, parseArgs, runShell, stopChildOnExit, str, videoFrames, wrapCommand,
} from "./lib";

export interface ChunkSpec { index: number; from: number; to: number }
export interface Chunk extends ChunkSpec {
  count: number;
  frames: number;
  /** what the render must write: the chunk file (video) or an existing empty folder (images) */
  out: string;
  /** `out` without its extension, for tools that append their own suffix (Blender movie output adds the frame range):
   * a single file named outStem*.<ext> is taken as the chunk when `out` itself was not written */
  outStem: string;
  /** final chunk file after validation */
  file: string;
}

/**
 * Splits frames 0..total-1 into the fewest chunks of at most chunkSec seconds, as even as possible (a 10-minute
 * 30 fps video with 60 s chunks = 10 chunks of 1800 frames; 6 s with 2 s chunks = 3 chunks of 60).
 */
export function planChunks(total: number, fps: number, chunkSec = 60): ChunkSpec[] {
  if (!(total > 0) || !Number.isInteger(total)) throw new Error(`frames must be a positive whole number, got ${total}`);
  if (!(fps > 0)) throw new Error(`fps must be positive, got ${fps}`);
  const per = Math.max(1, Math.floor(chunkSec * fps));
  const n = Math.ceil(total / per);
  const base = Math.floor(total / n), extra = total % n;
  const out: ChunkSpec[] = [];
  for (let i = 0, from = 0; i < n; i++) {
    const len = base + (i < extra ? 1 : 0);
    out.push({ index: i, from, to: from + len - 1 });
    from += len;
  }
  return out;
}

export const chunkName = (c: ChunkSpec, ext: string) => `c${String(c.index).padStart(3, "0")}-${c.from}-${c.to}.${ext}`;

/**
 * Which chunks are already finished: the chunk file exists and `valid(file, frames)` (an exact frame count check in
 * the runner). Chunks with another range (a changed --chunk-sec or frame count) are never reused: their names differ.
 */
export function resumeState(dir: string, specs: ChunkSpec[], ext: string, valid: (file: string, frames: number) => boolean): { spec: ChunkSpec; file: string; done: boolean }[] {
  return specs.map((spec) => {
    const file = join(dir, chunkName(spec, ext));
    return { spec, file, done: existsSync(file) && valid(file, spec.to - spec.from + 1) };
  });
}

/** Numbered image names -> an ffmpeg pattern: f_00101.png .. f_00160.png -> {pattern: "f_%05d.png", start: 101}. */
export function sequencePattern(files: string[]): { pattern: string; start: number } | null {
  if (!files.length) return null;
  const parsed = [...files].sort().map((f) => /^(.*?)(\d+)(\.[A-Za-z0-9]+)$/.exec(f));
  if (parsed.some((m) => !m)) return null;
  const [, prefix, digits, ext] = parsed[0]!;
  const start = Number(digits);
  for (let i = 0; i < parsed.length; i++) {
    const m = parsed[i]!;
    if (m[1] !== prefix || m[3] !== ext || m[2].length !== digits.length || Number(m[2]) !== start + i) return null;
  }
  return { pattern: `${prefix}%0${digits.length}d${ext}`, start };
}

const IMAGE_EXT = /\.(png|jpe?g|tiff?|webp|bmp)$/i;

export interface RenderOptions {
  /** total frames of the video (frames 0..frames-1) */
  frames: number;
  fps: number;
  chunkSec?: number;
  /** chunk folder (also holds times.tsv, run.json, the lock and the rendered soundtrack) */
  dir: string;
  /** final file; omit to only render the chunks */
  out?: string;
  kind?: "video" | "images";
  ext?: string;
  /** renders one chunk: write chunk.out (video file, or numbered images into the folder chunk.out) */
  render: (chunk: Chunk, onStart: (pid: number) => void) => Promise<void>;
  /** whole soundtrack muxed under the joined chunks */
  audio?: string;
  /** renders the soundtrack once into the given path (kept in dir as audio.wav for later runs) */
  renderAudio?: (outPath: string) => Promise<void>;
  /** two-pass loudness normalisation of the soundtrack (or of the joined sound) */
  loud?: boolean | { lufs?: number; tp?: number };
  crf?: number;
  keepChunks?: boolean;
  minRamGB?: number;
  minDiskGB?: number;
  ramWaitSec?: number;
  retries?: number;
  maxChunks?: number;
  /** anything that changes what a chunk looks like (the CLI uses the command template); a change stops a resume */
  signature?: string;
  fresh?: boolean;
  log?: (msg: string) => void;
}

export interface RenderResult {
  status: "done" | "partial" | "stopped";
  reason?: string;
  out?: string;
  chunks: number;
  rendered: number;
  kept: number;
  renderSec: number;
  videoSec: number;
  /** seconds of render time per minute of video, over the chunks rendered in this run */
  secPerMin: number | null;
}

const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

function concatList(files: string[]): string {
  return files.map((f) => `file '${f.replace(/'/g, `'\\''`)}'`).join("\n") + "\n";
}

export async function renderChunks(o: RenderOptions): Promise<RenderResult> {
  const log = o.log ?? ((m: string) => console.log(m));
  const kind = o.kind ?? "video";
  const ext = o.ext ?? "mp4";
  const dir = resolve(o.dir);
  mkdirSync(dir, { recursive: true });
  const specs = planChunks(o.frames, o.fps, o.chunkSec ?? 60);

  // one runner per folder; a render orphaned by a crashed runner is stopped before anything else
  const lockFile = join(dir, ".runner.json");
  if (existsSync(lockFile)) {
    const held = JSON.parse(readFileSync(lockFile, "utf8")) as { pid: number; child?: number };
    if (held.pid !== process.pid && isAlive(held.pid)) throw new Error(`another render-chunks run (pid ${held.pid}) is using ${dir} (no render running? delete ${lockFile})`);
    // only a process whose command line still names this chunk folder (a recycled pid is someone else's)
    const orphan = held.child && !IS_WIN && isAlive(held.child) && spawnSync("ps", ["-o", "command=", "-p", String(held.child)], { encoding: "utf8" }).stdout.includes(dir);
    if (orphan) {
      log(`stopping render pid ${held.child} left running by an earlier run`);
      killTree(held.child!);
      await Bun.sleep(3500);
    }
  }
  const lock = (child?: number) => writeFileSync(lockFile, JSON.stringify({ pid: process.pid, child }));
  lock();

  // a changed command (another composition, other props) must not mix with old chunks
  const runFile = join(dir, "run.json");
  const run = { frames: o.frames, fps: o.fps, kind, ext, signature: o.signature ?? "" };
  const chunkFiles = () => readdirSync(dir).filter((f) => /^c\d{3}-\d+-\d+\./.test(f));
  if (o.fresh) for (const f of chunkFiles()) rmSync(join(dir, f), { recursive: true, force: true });
  if (existsSync(runFile) && chunkFiles().length) {
    const prev = JSON.parse(readFileSync(runFile, "utf8"));
    const changed = (Object.keys(run) as (keyof typeof run)[]).filter((k) => prev[k] !== run[k]);
    if (changed.length) {
      rmSync(lockFile, { force: true });
      throw new Error(`${dir} holds chunks of another render (${changed.join(", ")} changed); add --fresh to start over`);
    }
  }
  writeFileSync(runFile, JSON.stringify(run, null, 1) + "\n");
  // half-written parts, and chunks of another chunk length (their range never matches again)
  const planned = new Set(specs.map((s) => chunkName(s, ext)));
  for (const f of readdirSync(dir)) if (f.includes(".part") || (/^c\d{3}-\d+-\d+\./.test(f) && !planned.has(f))) rmSync(join(dir, f), { recursive: true, force: true });

  const state = resumeState(dir, specs, ext, (file, frames) => videoFrames(file) === frames);
  for (const s of state) if (!s.done && existsSync(s.file)) rmSync(s.file, { force: true });
  const kept = state.filter((s) => s.done).length;
  log(`${specs.length} chunks of <= ${o.chunkSec ?? 60} s (${o.frames} frames at ${o.fps} fps), ${kept} already done`);

  const minRam = o.minRamGB ?? 2, minDisk = o.minDiskGB ?? 4, ramWait = o.ramWaitSec ?? 600;
  let rendered = 0, renderSec = 0, renderedFrames = 0;
  const result = (status: RenderResult["status"], reason?: string, out?: string): RenderResult => {
    rmSync(lockFile, { force: true });
    const secPerMin = renderedFrames ? renderSec / (renderedFrames / o.fps / 60) : null;
    if (secPerMin !== null) {
      const left = state.filter((s) => !s.done).reduce((a, s) => a + s.spec.to - s.spec.from + 1, 0);
      log(`speed: ${secPerMin.toFixed(0)} s of render per minute of video${left ? `, ~${((secPerMin * left) / o.fps / 60 / 60).toFixed(1)} min left for ${state.filter((s) => !s.done).length} chunks` : ""}`);
    }
    return { status, reason, out, chunks: specs.length, rendered, kept, renderSec, videoSec: o.frames / o.fps, secPerMin };
  };

  for (const s of state) {
    if (s.done) continue;
    if (o.maxChunks !== undefined && rendered >= o.maxChunks) {
      log(`stopped after ${rendered} new chunk(s) (--max-chunks); ${state.filter((x) => x.done).length}/${specs.length} done, run again to continue`);
      return result("partial", "max-chunks");
    }
    const disk = freeDiskGB(dir);
    if (disk < minDisk) return result("stopped", `free disk ${disk.toFixed(1)} GB < ${minDisk} GB`);
    let ram = availableRamGB();
    const waitStart = Date.now();
    while (ram < minRam) {
      if ((Date.now() - waitStart) / 1000 >= ramWait) return result("stopped", `available memory ${ram.toFixed(1)} GB < ${minRam} GB for ${ramWait} s`);
      log(`waiting for memory: ${ram.toFixed(1)} GB available, need ${minRam} GB`);
      await Bun.sleep(15000);
      ram = availableRamGB();
    }

    const frames = s.spec.to - s.spec.from + 1;
    const part = s.file.replace(new RegExp(`\\.${ext}$`), `.part.${ext}`);
    const framesDir = s.file.replace(new RegExp(`\\.${ext}$`), ".part.frames");
    const outStem = part.slice(0, -(ext.length + 1));
    const chunk: Chunk = { ...s.spec, count: specs.length, frames, out: kind === "images" ? framesDir : part, outStem, file: s.file };
    const attempts = 1 + (o.retries ?? 1);
    let ok = false;
    for (let attempt = 1; attempt <= attempts && !ok; attempt++) {
      rmSync(part, { force: true });
      rmSync(framesDir, { recursive: true, force: true });
      if (kind === "images") mkdirSync(framesDir, { recursive: true });
      log(`chunk ${s.spec.index + 1}/${specs.length}: frames ${s.spec.from}-${s.spec.to} (${(frames / o.fps).toFixed(1)} s), ${disk.toFixed(1)} GB disk, ${ram.toFixed(1)} GB memory${attempt > 1 ? `, try ${attempt}` : ""}`);
      const t0 = performance.now();
      try {
        await o.render(chunk, (pid) => lock(pid));
        if (kind === "video" && !existsSync(part)) {
          const named = readdirSync(dir).filter((f) => f.startsWith(basename(outStem)) && f.endsWith(`.${ext}`));
          if (named.length === 1) renameSync(join(dir, named[0]), part);
        }
        if (kind === "images") {
          const imgs = readdirSync(framesDir).filter((f) => IMAGE_EXT.test(f));
          if (imgs.length !== frames) throw new Error(`${imgs.length} images in ${basename(framesDir)}, expected ${frames}`);
          const seq = sequencePattern(imgs);
          if (!seq) throw new Error(`images in ${basename(framesDir)} are not one numbered sequence (name them like f_00001.png)`);
          media("ffmpeg", ["-y", "-v", "error", "-framerate", String(o.fps), "-start_number", String(seq.start), "-i", join(framesDir, seq.pattern), "-frames:v", String(frames), "-c:v", "libx264", "-preset", "medium", "-crf", String(o.crf ?? 16), "-pix_fmt", "yuv420p", "-r", String(o.fps), part]);
        }
        const got = videoFrames(part);
        if (got !== frames) throw new Error(`chunk has ${got ?? "no readable"} frames, expected ${frames}`);
        renameSync(part, s.file);
        rmSync(framesDir, { recursive: true, force: true });
        ok = true;
      } catch (e) {
        log(`chunk ${s.spec.index + 1} failed: ${(e as Error).message}`);
      }
      lock();
      const sec = (performance.now() - t0) / 1000;
      if (ok) {
        s.done = true;
        rendered++;
        renderSec += sec;
        renderedFrames += frames;
        appendFileSync(join(dir, "times.tsv"), `${new Date().toISOString()}\tchunk ${s.spec.index}\t${s.spec.from}-${s.spec.to}\t${(frames / o.fps).toFixed(2)} s video\t${sec.toFixed(1)} s render\n`);
        log(`chunk ${s.spec.index + 1} done in ${sec.toFixed(1)} s (${(sec / (frames / o.fps / 60)).toFixed(0)} s per video minute)`);
      }
    }
    if (!ok) {
      rmSync(lockFile, { force: true });
      throw new Error(`chunk ${s.spec.index + 1} (frames ${s.spec.from}-${s.spec.to}) failed ${attempts} time(s); fix the cause and run the same command again`);
    }
  }

  if (!o.out) return result("done");
  const out = resolve(o.out);
  mkdirSync(dirname(out), { recursive: true });
  const listFile = join(dir, "concat.txt");
  writeFileSync(listFile, concatList(state.map((s) => s.file)));

  let audio = o.audio ? resolve(o.audio) : undefined;
  if (!audio && o.renderAudio) {
    audio = join(dir, "audio.wav");
    if (!existsSync(audio) || statSync(audio).size === 0) {
      log("rendering the soundtrack once");
      const partAudio = join(dir, "audio.part.wav");
      await o.renderAudio(partAudio);
      renameSync(partAudio, audio);
    }
  }
  if (audio && !existsSync(audio)) throw new Error(`soundtrack ${audio} not found`);
  const loudOpts = o.loud ? (o.loud === true ? {} : o.loud) : null;
  if (audio && loudOpts) {
    const loudAudio = join(dir, "audio-loud.wav");
    log("soundtrack loudness");
    // the soundtrack is AAC-encoded in the mux, which raises true peaks: keep 1 dB headroom (checked again after the mux)
    const r = await loudnorm(audio, loudAudio, { headroom: 1, ...loudOpts });
    log(`soundtrack ${r.before.input_i} LUFS -> ${r.after.input_i} LUFS, true peak ${r.after.input_tp} dBTP`);
    audio = loudAudio;
  }

  const partOut = out.replace(/(\.[^./]+)?$/, ".part$1");
  const videoSec = (o.frames / o.fps).toFixed(3);
  log(`joining ${state.length} chunks -> ${out}`);
  if (audio) {
    media("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-i", audio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-af", "apad", "-t", videoSec, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", partOut]);
  } else {
    media("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-map", "0:v:0", "-map", "0:a?", "-c", "copy", "-movflags", "+faststart", partOut]);
  }
  const got = videoFrames(partOut);
  if (got !== o.frames) throw new Error(`joined file has ${got} frames, expected ${o.frames}; chunks kept in ${dir}`);
  if (loudOpts) {
    const tp = loudOpts.tp ?? -1.5, lufs = loudOpts.lufs ?? -14;
    let m = audio ? measureLoudness(partOut, loudOpts) : null;
    if (!m || Number(m.input_tp) > tp || Math.abs(Number(m.input_i) - lufs) > LUFS_TOLERANCE) {
      log(m ? `muxed sound ${m.input_i} LUFS, true peak ${m.input_tp} dBTP: normalising the final file` : "loudness of the joined sound");
      m = (await loudnorm(partOut, partOut, loudOpts)).after;
    }
    log(`final sound ${m.input_i} LUFS, true peak ${m.input_tp} dBTP`);
  }
  renameSync(partOut, out);
  if (!o.keepChunks) {
    for (const s of state) rmSync(s.file, { force: true });
    const temp = ["concat.txt", "audio-loud.wav", ...(o.renderAudio && !o.audio ? ["audio.wav"] : [])];
    for (const f of temp) rmSync(join(dir, f), { force: true });
  }
  log(`done: ${out} (${(o.frames / o.fps).toFixed(1)} s)`);
  return result("done", undefined, out);
}

if (import.meta.main) {
  const { flags } = parseArgs(Bun.argv.slice(2), ["loud", "fresh", "dry-run", "keep-chunks"]);
  const cmd = str(flags.cmd);
  const frames = num(flags.frames, NaN), fps = num(flags.fps, NaN);
  const dir = str(flags.dir);
  if (!cmd || !dir || !Number.isFinite(frames) || !Number.isFinite(fps)) {
    console.error("usage: bun render-chunks.ts --cmd '<template {from} {to} {out}>' --frames N --fps F --dir chunks/ [--out final.mp4] [--chunk-sec 60] (see the top of this file)");
    process.exit(2);
  }
  const kindFlag = str(flags.kind) ?? "video";
  if (!["video", "mp4", "images"].includes(kindFlag)) {
    console.error(`--kind must be video or images, got ${kindFlag}`);
    process.exit(2);
  }
  const kind = kindFlag === "images" ? "images" : "video";
  const offset = num(flags.offset, 0);
  const wrap = str(flags.wrap);
  const timeoutSec = num(flags.timeout, 0);
  const chunkSec = num(flags["chunk-sec"], 60);
  const fill = (tpl: string, vars: Record<string, string | number>) => {
    const { cmd: line, unknown } = fillTemplate(tpl, vars);
    if (unknown.length) console.warn(`warning: unknown token(s) left as written: ${unknown.map((u) => `{${u}}`).join(" ")}`);
    return wrapCommand(line, wrap);
  };
  const vars = (c: Chunk) => ({ from: c.from + offset, to: c.to + offset, out: c.out, out_stem: c.outStem, index: c.index, count: c.count, frames: c.frames, fps });
  if (flags["dry-run"]) {
    const specs = planChunks(frames, fps, chunkSec);
    for (const s of specs) {
      const out = join(resolve(dir), chunkName(s, kind === "images" ? "part.frames" : `part.${str(flags.ext) ?? "mp4"}`));
      const c: Chunk = { ...s, count: specs.length, frames: s.to - s.from + 1, out, outStem: join(resolve(dir), chunkName(s, "part")), file: "" };
      console.log(fill(cmd, vars(c)));
    }
    process.exit(0);
  }
  stopChildOnExit();
  const audioCmd = str(flags["audio-cmd"]);
  try {
    const r = await renderChunks({
      frames, fps, chunkSec, dir, kind,
      out: str(flags.out),
      ext: str(flags.ext),
      audio: str(flags.audio),
      renderAudio: audioCmd
        ? async (path) => {
            const res = await runShell(fill(audioCmd, { out: path, fps, frames }), { timeoutSec });
            if (res.code !== 0) throw new Error(`--audio-cmd failed (exit ${res.code})`);
          }
        : undefined,
      loud: flags.loud ? { lufs: num(flags.lufs, -14), tp: num(flags.tp, -1.5) } : false,
      crf: num(flags.crf, 16),
      keepChunks: !!flags["keep-chunks"],
      minRamGB: num(flags["min-ram-gb"], 2),
      minDiskGB: num(flags["min-disk-gb"], 4),
      ramWaitSec: num(flags["ram-wait"], 600),
      retries: num(flags.retries, 1),
      maxChunks: flags["max-chunks"] !== undefined ? num(flags["max-chunks"], 0) : undefined,
      signature: `${cmd}\u0000${offset}`,
      fresh: !!flags.fresh,
      render: async (c, onStart) => {
        const res = await runShell(fill(cmd, vars(c)), { timeoutSec, onStart });
        if (res.timedOut) throw new Error(`no result after ${timeoutSec} s (--timeout)`);
        if (res.code !== 0) throw new Error(`command exit ${res.code}`);
      },
    });
    if (r.status === "stopped") {
      console.error(`stopped: ${r.reason}; run the same command again later to continue`);
      process.exit(EXIT_RESUME);
    }
  } catch (e) {
    console.error(`render-chunks: ${(e as Error).message}`);
    process.exit(1);
  }
}
