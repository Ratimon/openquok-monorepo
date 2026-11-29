#!/usr/bin/env bun
// loud.ts: loudness normalisation to -14 LUFS integrated and -1.5 dBTP true peak, the YouTube level. Video streams are
// copied untouched; only the sound is re-encoded.
//
//   bun loud.ts in.mp4 out.mp4 [--lufs -14] [--tp -1.5] [--lra 11]    (in and out may be the same file)
//   bun loud.ts --measure file.mp4                                     (prints the measured values only)
//
// Sound codec by the output name: .wav -> 24-bit PCM, .mp4 .m4a .mov .mkv -> AAC 192 kb/s, 48 kHz. AAC encoding raises
// true peaks by up to about 1 dB, so AAC outputs keep their peaks --headroom dB (default 1) below --tp; give
// --headroom 1 for a .wav that will be AAC-encoded later (a soundtrack muxed into the final mp4).
//   bun loud.ts mix.wav mix-loud.wav --headroom 1                    (soundtrack for a later AAC mux)
//
// How: measure (EBU R128), then a plain gain to the target. When that gain would push the peaks over the ceiling
// (narration is peaky: -19 LUFS with peaks at -0.9 dBTP needs +5 dB), the same gain runs into a 4x-oversampled
// lookahead limiter instead of loudnorm's dynamic mode, which lands up to 3 LU short on speech. Every pass measures its
// own output and the next pass corrects the gain (and lowers the ceiling if the encoded peak still lands over --tp),
// until the output is within 0.5 LU of the target with the true peak at or under --tp; otherwise exit 1 after 6 passes.
// The limiter needs ffmpeg's alimiter filter (every ffmpeg from the AGENTS.md install step has it).
import { existsSync, renameSync, rmSync } from "node:fs";
import { extname } from "node:path";
import { hasAudio, media, num, parseArgs, str } from "./lib";

export interface Loudness { input_i: string; input_tp: string; input_lra: string; input_thresh: string; target_offset: string }
export interface LoudOptions {
  lufs?: number;
  tp?: number;
  lra?: number;
  /** dB kept below tp for a lossy encode (default: 1 for AAC outputs, 0 for .wav) */
  headroom?: number;
}
export interface LoudResult {
  before: Loudness;
  after: Loudness;
  /** encode + measure rounds it took */
  passes: number;
  /** true when the peaks had to be limited to reach the target */
  limited: boolean;
}

/** Output loudness accepted around the target, in LU. */
export const LUFS_TOLERANCE = 0.5;
const MAX_PASSES = 6;

/** The last {...} JSON block loudnorm prints to stderr. */
export function parseLoudnorm(stderr: string): Loudness {
  const start = stderr.lastIndexOf("{");
  const end = stderr.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("loudnorm printed no measurement (is there sound in the file?)");
  return JSON.parse(stderr.slice(start, end + 1)) as Loudness;
}

export function measureLoudness(file: string, o: LoudOptions = {}): Loudness {
  const filter = `loudnorm=I=${o.lufs ?? -14}:TP=${o.tp ?? -1.5}:LRA=${o.lra ?? 11}:print_format=json`;
  return parseLoudnorm(media("ffmpeg", ["-nostats", "-i", file, "-map", "0:a:0", "-af", filter, "-f", "null", "-"]).stderr);
}

/** One pass: `gainDb` of plain gain, then (when `ceilingDb` is given) a 4x-oversampled lookahead limiter at that peak. */
export function gainFilter(gainDb: number, ceilingDb?: number): string {
  const gain = `volume=${gainDb.toFixed(2)}dB:precision=float`;
  if (ceilingDb === undefined) return gain;
  const limit = Math.min(1, Math.max(0.0625, 10 ** (ceilingDb / 20)));
  return `${gain},aresample=192000,alimiter=limit=${limit.toFixed(4)}:level=false:latency=true,aresample=48000`;
}

/** The gain for the next pass from the [gain dB, output LUFS] pairs tried so far (secant once two points differ). */
export function nextGain(tried: [number, number][], lufs: number): number {
  const [g1, o1] = tried[tried.length - 1];
  let step = lufs - o1;
  if (tried.length > 1) {
    const [g0, o0] = tried[tried.length - 2];
    const slope = (o1 - o0) / (g1 - g0);
    // the limiter makes the output rise slower than the gain (slope < 1); a flat or wrong-way slope falls back to 1:1
    if (Number.isFinite(slope) && slope > 0.1 && slope <= 1.5) step /= slope;
  }
  return g1 + Math.max(-6, Math.min(6, step));
}

/** Normalises `input` into `output` (may be the same path). Returns the measurement before and after. */
export async function loudnorm(input: string, output: string, o: LoudOptions = {}): Promise<LoudResult> {
  if (!existsSync(input)) throw new Error(`${input} not found`);
  if (!hasAudio(input)) throw new Error(`${input} has no sound`);
  const lufs = o.lufs ?? -14, tp = o.tp ?? -1.5, lra = o.lra ?? 11;
  const before = measureLoudness(input, { lufs, tp, lra });
  const inI = Number(before.input_i), inTP = Number(before.input_tp);
  if (!Number.isFinite(inI) || !Number.isFinite(inTP)) throw new Error(`${input}: no measurable loudness (${before.input_i} LUFS); is it silent?`);
  const ext = extname(output).toLowerCase();
  let ceiling = tp - (o.headroom ?? (ext === ".wav" ? 0 : 1));
  const tmp = output.replace(/(\.[^./]+)?$/, `.loud-part${ext || ".wav"}`);
  const audioCodec = ext === ".wav" ? ["-c:a", "pcm_s24le"] : ["-c:a", "aac", "-b:a", "192k"];
  const video = ext === ".wav" || ext === ".m4a" ? ["-vn"] : ["-map", "0:v?", "-c:v", "copy"];
  const faststart = [".mp4", ".m4a", ".mov"].includes(ext) ? ["-movflags", "+faststart"] : [];
  const tried: [number, number][] = [];
  let gain = lufs - inI;
  let after = before;
  try {
    for (let pass = 1; pass <= MAX_PASSES; pass++) {
      const limited = inTP + gain > ceiling;
      const filter = gainFilter(gain, limited ? ceiling : undefined);
      try {
        media("ffmpeg", ["-y", "-v", "error", "-i", input, ...video, "-map", "0:a:0", "-af", filter, "-ar", "48000", ...audioCodec, ...faststart, tmp]);
      } catch (e) {
        if (/alimiter/.test((e as Error).message)) throw new Error("this ffmpeg has no alimiter filter, which a peaky mix needs: install ffmpeg (AGENTS.md install step) or set FFMPEG=/path/to/ffmpeg");
        throw e;
      }
      after = measureLoudness(tmp, { lufs, tp, lra });
      const outI = Number(after.input_i), outTP = Number(after.input_tp);
      if (Math.abs(outI - lufs) <= LUFS_TOLERANCE && outTP <= tp) {
        renameSync(tmp, output);
        return { before, after, passes: pass, limited };
      }
      if (outTP > tp) ceiling -= outTP - tp + 0.2;
      tried.push([gain, outI]);
      gain = nextGain(tried, lufs);
    }
    throw new Error(`after ${MAX_PASSES} passes: ${after.input_i} LUFS, ${after.input_tp} dBTP (target ${lufs} ±${LUFS_TOLERANCE} LUFS, at most ${tp} dBTP)`);
  } finally {
    rmSync(tmp, { force: true });
  }
}

if (import.meta.main) {
  const { flags, rest } = parseArgs(Bun.argv.slice(2));
  const o = { lufs: num(flags.lufs, -14), tp: num(flags.tp, -1.5), lra: num(flags.lra, 11), headroom: flags.headroom === undefined ? undefined : num(flags.headroom, 1) };
  try {
    const measure = str(flags.measure);
    if (measure) {
      const m = measureLoudness(measure, o);
      console.log(`${measure}: ${m.input_i} LUFS, true peak ${m.input_tp} dBTP, LRA ${m.input_lra}`);
      process.exit(0);
    }
    const [input, output] = rest;
    if (!input || !output) {
      console.error("usage: bun loud.ts in.mp4 out.mp4 [--lufs -14] [--tp -1.5] [--lra 11] [--headroom 1] | bun loud.ts --measure file");
      process.exit(2);
    }
    const r = await loudnorm(input, output, o);
    const how = r.limited ? `gain + limiter, ${r.passes} pass${r.passes > 1 ? "es" : ""}` : `gain, ${r.passes} pass${r.passes > 1 ? "es" : ""}`;
    console.log(`${output}: ${r.before.input_i} -> ${r.after.input_i} LUFS, true peak ${r.before.input_tp} -> ${r.after.input_tp} dBTP (${how})`);
  } catch (e) {
    console.error(`loud: ${(e as Error).message}`);
    process.exit(1);
  }
}
