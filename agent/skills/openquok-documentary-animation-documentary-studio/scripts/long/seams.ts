#!/usr/bin/env bun
// seams.ts: repairs the block seams of Gemini TTS takes, the clicks that make a narration sound like it stumbles.
//
//   bun seams.ts take.wav [more.wav ...]          repair in place (prints the repaired seam times per file)
//   bun seams.ts --check take.wav [more.wav ...]  only list the seams; exit 1 when any file has one
//
// Gemini voices a take in blocks of 5.12 s. Some joins (every 5.12 s + 10 ms, counted from the take's first sample)
// land as a hard step in the waveform: a click in the middle of a word. In gemini-3.8-flash-lite-tts takes about 1 join
// in 20 does it, mostly from 40 s into a take, so a chapter or whole-Short take often has one or two. The repair touches
// only joins whose step stands out from the sound around it: 6 ms around the join become a crossfade from the old
// block (continued one pitch period at a time) into the new one (continued backwards the same way), then value and slope
// are smoothed over the 3 ms around the join until it bends no more than the sound around it. Every other sample
// stays as it was, so a second run changes nothing. Run it on the take as the TTS returned it (whole, untrimmed: the
// seams are counted from its first sample), before slicing or joining takes; mono WAV, any sample rate.
// Every skill's TTS tool carries the same block below and repairs each take it writes; this file is the reference copy
// (tests: tests/long/seams.test.ts) and the tool for takes voiced before that.
import { renameSync } from "node:fs";
import { spawnSync } from "node:child_process";

// ---- Gemini block seams (the same block in every skill's TTS tool; reference copy and test: scripts/long/seams.ts) ----
const SEAM_PERIOD = 5.12, SEAM_OFFSET = 0.01, SEAM_MIN_RATIO = 8;
/** Repairs the block seams of a mono take in place; returns the repaired seam times in seconds. */
export function fixSeams(x: Float32Array, rate: number): number[] {
  const d2 = (k: number) => Math.abs(x[k] - 2 * x[k - 1] + x[k - 2]);
  const ms = (v: number) => Math.max(1, Math.round((rate * v) / 1000));
  /** Strongest repetition between 2.5 and 12.5 ms (a pitch period) in x[a, a + len), 0 when nothing repeats. */
  const period = (a: number, len: number) => {
    let best = 0.5, at = 0;
    for (let T = Math.round(rate / 400); T <= Math.round(rate / 80); T++) {
      let c = 0, e0 = 0, e1 = 0;
      for (let k = a; k < a + len - T; k++) { c += x[k] * x[k + T]; e0 += x[k] * x[k]; e1 += x[k + T] * x[k + T]; }
      const r = c / Math.sqrt(e0 * e1 + 1e-12);
      if (r > best) { best = r; at = T; }
    }
    return at;
  };
  const half = ms(3), guard = ms(0.5), look = ms(20), fixed: number[] = [];
  for (let k = 1; ; k++) {
    const n = Math.round((k * SEAM_PERIOD + SEAM_OFFSET) * rate);
    if (n + look + half >= x.length) break;
    // the step: the sharpest bend within 0.5 ms of the join lies on the join itself (the step sits between the
    // samples n-1 and n; resampled to 48 kHz it spreads over a sample more each side; a glottal pulse or consonant
    // lands there only by chance), far above the mean bend 4 to 13 ms on either side (outside the 3 ms a repair
    // rewrites, so a repaired join reads as clean), with sound on both sides within 20 dB (a word starting out of
    // silence right at a join bends the same way but is no seam)
    const spread = Math.max(1, Math.round(rate / 24000));
    let peak = 0, at = n, sum = 0, count = 0, before = 0, after = 0;
    for (let i = n - guard; i <= n + guard; i++) if (d2(i) > peak) { peak = d2(i); at = i; }
    for (let i = ms(4); i <= ms(13); i++) {
      sum += d2(n - i) + d2(n + i);
      count += 2;
      before += x[n - i] ** 2;
      after += x[n + i] ** 2;
    }
    if (peak < 1e-3 || at < n - spread || at > n + spread + 1 || peak < SEAM_MIN_RATIO * (sum / count) || Math.min(before, after) < Math.max(before, after) / 100) continue;
    const oldEnd = n - guard, newStart = n + guard; // a resampled take smears the step over these samples
    const t1 = period(oldEnd - look, look) || 2 * half, t2 = period(newStart, look) || 2 * half;
    const from = n - half, to = n + half, out = new Float32Array(to - from);
    const ramp = (v: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, v)));
    for (let m = from; m < to; m++) {
      // old block: eases into its own copy one period back before the join, then repeats periods across it
      const a = m < oldEnd ? x[m] + (x[m - t1] - x[m]) * ramp((m - from) / (oldEnd - from)) : x[m - t1 * Math.ceil((m - oldEnd + 1) / t1)];
      // new block: its copy one period ahead up to the join, easing back to itself after it
      const b = m >= newStart ? x[m + t2] + (x[m] - x[m + t2]) * ramp((m - newStart) / (to - newStart)) : x[m + t2 * Math.ceil((newStart - m) / t2)];
      out[m - from] = a + (b - a) * ramp((m - from) / (to - from));
    }
    x.set(out, from);
    // what the crossfade leaves at the join: a small bend where the two continuations meet (up to ~7x the sound
    // around it). Smooth value and slope there: a 5-tap binomial pass weighted by a raised cosine over +-1.5 ms around
    // the join, repeated until the sharpest bend within 1.5 ms is under 3x the mean bend 4 to 13 ms around (at most 8
    // passes). Only those 3 ms change; a clean join is never touched (it never reaches this point).
    const r = ms(1.5);
    for (let pass = 0; pass < 8; pass++) {
      let top = 0;
      for (let i = n - r; i <= n + r; i++) top = Math.max(top, d2(i));
      if (top < 3 * (sum / count)) break;
      const prev = x.slice(n - r - 2, n + r + 3);
      for (let i = n - r; i <= n + r; i++) {
        const k = i - (n - r - 2);
        const smooth = (prev[k - 2] + 4 * prev[k - 1] + 6 * prev[k] + 4 * prev[k + 1] + prev[k + 2]) / 16;
        const w = 0.5 + 0.5 * Math.cos((Math.PI * (i - n)) / (r + 1));
        x[i] = prev[k] + (smooth - prev[k]) * w;
      }
    }
    fixed.push(Number((n / rate).toFixed(2)));
  }
  return fixed;
}
/** Repairs the block seams of a mono WAV take in place (written back as 16-bit PCM at its own rate). */
export function repairSeams(file: string): number[] {
  const probe = spawnSync(process.env.FFPROBE ?? "ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "csv=p=0", file], { encoding: "utf8" });
  const rate = Number(probe.stdout.trim());
  if (probe.status !== 0 || !rate) throw new Error(`seams: cannot read ${file}: ${probe.stderr}`);
  const pcm = spawnSync(process.env.FFMPEG ?? "ffmpeg", ["-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-"], { maxBuffer: 2 ** 31 - 1 });
  if (pcm.status !== 0) throw new Error(`seams: cannot decode ${file}: ${pcm.stderr}`);
  const x = new Float32Array(pcm.stdout.buffer.slice(pcm.stdout.byteOffset, pcm.stdout.byteOffset + pcm.stdout.byteLength));
  const fixed = fixSeams(x, rate);
  if (!fixed.length) return fixed;
  const tmp = `${file}.seams.wav`;
  const w = spawnSync(process.env.FFMPEG ?? "ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(rate), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", tmp], { input: Buffer.from(x.buffer) });
  if (w.status !== 0) throw new Error(`seams: cannot write ${tmp}: ${w.stderr}`);
  renameSync(tmp, file);
  return fixed;
}
// ---- end of the Gemini block seams block ----

if (import.meta.main) {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const files = args.filter((a) => a !== "--check");
  if (!files.length) {
    console.error("usage: bun seams.ts [--check] take.wav [more.wav ...]   (see the top of this file)");
    process.exit(2);
  }
  let found = 0;
  for (const f of files) {
    if (check) {
      const pcm = spawnSync(process.env.FFMPEG ?? "ffmpeg", ["-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-"], { maxBuffer: 2 ** 31 - 1 });
      const rate = Number(spawnSync(process.env.FFPROBE ?? "ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "csv=p=0", f], { encoding: "utf8" }).stdout.trim());
      if (pcm.status !== 0 || !rate) { console.error(`${f}: cannot read`); process.exit(1); }
      const seams = fixSeams(new Float32Array(pcm.stdout.buffer.slice(pcm.stdout.byteOffset, pcm.stdout.byteOffset + pcm.stdout.byteLength)), rate);
      found += seams.length;
      console.log(`${f}: ${seams.length ? `${seams.length} seam(s) at ${seams.join(" ")} s` : "no seams"}`);
    } else {
      const seams = repairSeams(f);
      console.log(`${f}: ${seams.length ? `repaired ${seams.length} seam(s) at ${seams.join(" ")} s` : "no seams"}`);
    }
  }
  if (check && found) process.exit(1);
}
