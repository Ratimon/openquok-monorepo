#!/usr/bin/env bun
// ref-breakdown.ts: the measuring half of references/REFERENCE-BREAKDOWN.md (reference-clip breakdown). For 1 to 3 links or
// local video files it writes, per clip, a contact sheet (1 frame every 2.5 s), a timestamped transcript and the pacing
// numbers, plus one metrics.md that compares the clips. The agent reads only those small files, never the video.
//
//   bun ref-breakdown.ts <link or file> [<link or file> ...] [--out refs] [--model <whisper model>] [--lang en]
//                        [--every 2.5] [--keep-video] [--no-transcript] [--transcript <file.srt|file.json>]
//
// Needs ffmpeg + ffprobe, yt-dlp for links, whisper for the transcript (mlx-whisper on Apple silicon, openai-whisper
// anywhere else). It looks in FFMPEG / FFPROBE / YTDLP / WHISPER env paths, then the project's .venv, then PATH; when a
// tool is missing it prints the install line and stops. It lowers its own priority (and its children's) first.
// Rules (REFERENCE-BREAKDOWN.md): study structure and pacing only; downloaded videos are deleted after the analysis
// (--keep-video keeps them for the human's own personal study); local files given by the human are never touched.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { setPriority } from "node:os";

export interface Segment { start: number; end: number; text: string }

export interface ClipMetrics {
  id: string;
  source: string;
  title?: string;
  channel?: string;
  views?: number;
  durationSec: number;
  size: string;
  fps: number;
  everySec: number;
  sheets: string[];
  transcript?: string;
  phrases?: number;
  medianPhraseSec?: number;
  medianPhraseChars?: number;
  charsPerSec?: number;
  voiceCoveragePct?: number;
  medianGapSec?: number;
  firstLineEndSec?: number;
  firstLine?: string;
  visualBeats: { count: number; medianSec: number | null };
  /** where burned-in captions sit (estimate); caption cadence itself = phrase cadence */
  captionBand: string | null;
  hardCuts: number;
  motionMean: number;
  turnWords?: Record<string, number[]>;
  turn?: { word: string; sec: number; pct: number; line: string } | null;
  ending?: { type: string; lastLine: string; voiceEndSec: number; tailSec: number };
  audio?: { voiceDb: number | null; bedDb: number | null };
}

const TURN = {
  words: ["actually", "but", "therefore"],
  phrases: ["actually", "in fact", "the truth is", "really"],
  but: "but",
  wordRe: { but: /\bbut\b/gi },
};

/** Turn words for the breakdown table. */
export const TURN_WORDS = TURN.words;

const round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Spoken characters (punctuation and spaces stripped, like the e-book measurements). */
export const charCount = (t: string) => t.replace(/[\s.,!?'"“”‘’()\-–…]/g, "").length;

// ---------------------------------------------------------------------------------------------------------------
// Transcript helpers
// ---------------------------------------------------------------------------------------------------------------

/** Whisper loops on music beds (repeated characters); drop those segments and empty ones. */
export function cleanSegments(segs: Segment[]): Segment[] {
  return segs
    .map((s) => ({ start: s.start, end: s.end, text: s.text.trim() }))
    .filter((s) => s.text && s.end > s.start && !/(.)\1{5,}/u.test(s.text) && !(s.end - s.start > 8 && charCount(s.text) / (s.end - s.start) < 1.5));
}

function srtTime(t: string): number {
  const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(t);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 10 ** m[4].length : 0;
}

export function parseSrt(text: string): Segment[] {
  const out: Segment[] = [];
  for (const block of text.replace(/\r/g, "").split(/\n\n+/)) {
    const lines = block.split("\n").filter(Boolean);
    const i = lines.findIndex((l) => l.includes("-->"));
    if (i < 0) continue;
    const [a, b] = lines[i].split("-->");
    out.push({ start: srtTime(a), end: srtTime(b), text: lines.slice(i + 1).join(" ") });
  }
  return out;
}

export function parseWhisperJson(text: string): Segment[] {
  const v: unknown = JSON.parse(text);
  const segs = typeof v === "object" && v !== null && "segments" in v ? v.segments : undefined;
  if (!Array.isArray(segs)) throw new Error("whisper JSON has no segments");
  return segs.flatMap((s: unknown) => {
    if (typeof s !== "object" || s === null || !("start" in s) || !("end" in s) || !("text" in s)) return [];
    const { start, end, text: t } = s;
    return typeof start === "number" && typeof end === "number" && typeof t === "string" ? [{ start, end, text: t }] : [];
  });
}

/** Every place a word is said, as % of the runtime (time interpolated inside the phrase by character offset). */
export function wordPositions(
  segs: Segment[],
  word: string,
  duration: number,
  wordRe?: Record<string, RegExp>,
): { sec: number; pct: number; line: string }[] {
  const out: { sec: number; pct: number; line: string }[] = [];
  const re = wordRe?.[word] ?? new RegExp(word, word.length <= 3 ? "gi" : "g");
  for (const s of segs) {
    const flat = s.text.replace(/\s+/g, "");
    for (const m of flat.matchAll(re)) {
      const sec = s.start + ((m.index ?? 0) / Math.max(1, flat.length)) * (s.end - s.start);
      out.push({ sec: round(sec), pct: round((sec / duration) * 100), line: s.text });
    }
  }
  return out;
}

/** The story's turn: a reveal phrase after 30 % of the runtime, else the first contrast word after 40 %. */
export function findTurn(segs: Segment[], duration: number, _lang?: string): ClipMetrics["turn"] {
  const cfg = TURN;
  for (const w of cfg.phrases) {
    const hit = wordPositions(segs, w, duration, cfg.wordRe).find((p) => p.pct >= 30);
    if (hit) return { word: w, ...hit };
  }
  const but = wordPositions(segs, cfg.but, duration, cfg.wordRe).find((p) => p.pct >= 40);
  return but ? { word: cfg.but, ...but } : null;
}

export function endingType(segs: Segment[], duration: number): NonNullable<ClipMetrics["ending"]> {
  const last = segs[segs.length - 1];
  const voiceEndSec = round(last.end);
  const tailSec = round(duration - last.end);
  const lastLine = last.text.trim();
  const tail2 = segs.slice(-2).map((s) => s.text).join(" ");
  const late = segs.filter((s) => s.start >= duration * 0.8).map((s) => s.text).join(" ");
  let type = "statement";
  if (/subscribe|follow|comment|like and|hit subscribe/i.test(tail2)) type = "cta";
  else if (/\?\s*$/.test(lastLine)) type = "question";
  else if (/\b(and|but|because|that|which|when|if)\s*$/i.test(lastLine) && tailSec < 1) type = "loop";
  else if (/\b(in summary|so|therefore|that is|in short)\b/i.test(late)) type = "recap";
  return { type, lastLine, voiceEndSec, tailSec };
}

/** Pacing numbers from the phrases (one whisper segment ≈ one spoken phrase ≈ one caption). */
export function speechMetrics(segs: Segment[], duration: number, _lang?: string) {
  const cfg = TURN;
  const lens = segs.map((s) => s.end - s.start);
  const spoken = lens.reduce((a, b) => a + b, 0);
  const chars = segs.reduce((a, s) => a + charCount(s.text), 0);
  const gaps = segs.slice(1).map((s, i) => Math.max(0, s.start - segs[i].end));
  const turnWords: Record<string, number[]> = {};
  for (const w of cfg.words) turnWords[w] = wordPositions(segs, w, duration, cfg.wordRe).map((p) => p.pct);
  return {
    phrases: segs.length,
    medianPhraseSec: round(median(lens) ?? 0, 2),
    medianPhraseChars: Math.round(median(segs.map((s) => charCount(s.text))) ?? 0),
    charsPerSec: round(chars / Math.max(0.1, spoken)),
    voiceCoveragePct: Math.round((spoken / duration) * 100),
    medianGapSec: round(median(gaps) ?? 0, 2),
    firstLineEndSec: round(segs[0].end),
    firstLine: segs[0].text.trim(),
    turnWords,
    turn: findTurn(segs, duration),
    ending: endingType(segs, duration),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Picture: frame differences at 10 fps on tiny grey frames
// ---------------------------------------------------------------------------------------------------------------

const BANDS = 10;

/** Local maxima above an adaptive threshold (median + 4 MAD, at least `floor`), at least `gap` samples apart. */
export function peaks(series: number[], gap: number, floor = 3): number[] {
  const med = median(series) ?? 0;
  const mad = median(series.map((x) => Math.abs(x - med))) ?? 0;
  const thr = Math.max(floor, med + 4 * mad);
  const out: number[] = [];
  for (let i = 1; i < series.length - 1; i++) {
    if (series[i] < thr || series[i] < series[i - 1] || series[i] < series[i + 1]) continue;
    if (out.length && i - out[out.length - 1] < gap) {
      if (series[i] > series[out[out.length - 1]]) out[out.length - 1] = i;
      continue;
    }
    out.push(i);
  }
  return out;
}

const intervals = (idx: number[], fps: number) => idx.slice(1).map((v, i) => (v - idx[i]) / fps);

function rollingMedian(xs: number[], radius: number): number[] {
  return xs.map((_, i) => median(xs.slice(Math.max(0, i - radius), i + radius + 1)) ?? 0);
}

/**
 * Picture numbers from small RGB frames (rgb24, w x h, `fps` per second), fed one frame at a time so long videos
 * never sit in memory.
 * - visual beats: colour-histogram change over 0.5 s, minus its rolling median (±1.5 s), peaks at least 0.5 s apart.
 *   Fills, overlays, dissolves and cuts register; a steady camera move over the same ground does not.
 * - caption band: where bright pixels (text) flip in one horizontal tenth while the other tenths stay calm; reported
 *   only when one tenth clearly leads (1.5 x the next). Counting captions from pixels double-counts pop-in and
 *   pop-out, so the caption cadence is the phrase cadence (one whisper phrase ≈ one caption).
 * - hard cuts and mean motion from grey frame differences.
 */
export class FrameStats {
  private prev: Uint8Array | null = null;
  private hist: Float32Array[] = [];
  private whole: number[] = [0];
  private bright: number[][] = Array.from({ length: BANDS }, () => [0]);
  constructor(private w: number, private h: number, private fps: number) {}

  push(rgb: Uint8Array) {
    const px = this.w * this.h;
    const bandRows = this.h / BANDS;
    const grey = new Uint8Array(px);
    const H = new Float32Array(64);
    for (let i = 0; i < px; i++) {
      const o = i * 3;
      grey[i] = (rgb[o] * 299 + rgb[o + 1] * 587 + rgb[o + 2] * 114) / 1000;
      H[(rgb[o] >> 6) * 16 + (rgb[o + 1] >> 6) * 4 + (rgb[o + 2] >> 6)] += 1 / px;
    }
    this.hist.push(H);
    if (this.prev) {
      let sum = 0;
      const flips = new Array(BANDS).fill(0);
      for (let i = 0; i < px; i++) {
        const a = this.prev[i], b = grey[i];
        sum += Math.abs(b - a);
        if (a >= 200 !== b >= 200) flips[Math.min(BANDS - 1, Math.floor(Math.floor(i / this.w) / bandRows))]++;
      }
      this.whole.push(sum / px);
      flips.forEach((v, k) => this.bright[k].push((v / (this.w * bandRows)) * 100));
    }
    this.prev = grey;
  }

  result() {
    const { fps, hist, whole, bright } = this;
    const gap = Math.round(fps * 0.5);
    const lag = Math.round(fps * 0.5);
    const change = hist.map((H, f) => (f < lag ? 0 : H.reduce((a, v, i) => a + Math.abs(v - hist[f - lag][i]), 0) * 100));
    const base = rollingMedian(change, Math.round(fps * 1.5));
    const beats = peaks(change.map((v, i) => v - base[i]), gap, 1);

    const bandPeaks = bright.map((series, b) => {
      const excess = series.map((v, f) => {
        const others = bright.filter((_, k) => k !== b).map((s) => s[f]).sort((x, y) => x - y);
        return v - others[others.length >> 1];
      });
      return peaks(excess, gap, 0.5);
    });
    const order = bandPeaks.map((p, b) => ({ b, p })).sort((x, y) => y.p.length - x.p.length);
    const captionBand = order[0].p.length >= 3 && order[0].p.length >= 1.5 * order[1].p.length ? `y ${order[0].b * 10}-${order[0].b * 10 + 10} %` : null;
    const mdBeats = median(intervals(beats, fps));
    const wholeMed = median(whole) ?? 0;
    return {
      visualBeats: { count: beats.length, medianSec: mdBeats === null ? null : round(mdBeats) },
      captionBand,
      hardCuts: whole.filter((d) => d > 30 && d > 4 * wholeMed).length,
      motionMean: round(whole.reduce((a, b) => a + b, 0) / Math.max(1, whole.length), 2),
    };
  }
}

/** Mean level (dB) of 50 ms windows inside phrases (voice) and in pauses of 0.3 s or more (music bed). */
export function audioLevels(pcm: Int16Array, rate: number, segs: Segment[]): { voiceDb: number | null; bedDb: number | null } {
  const win = Math.round(rate * 0.05);
  const db = (from: number, to: number) => {
    let s = 0;
    for (let i = from; i < to; i++) s += pcm[i] * pcm[i];
    const rms = Math.sqrt(s / Math.max(1, to - from)) / 32768;
    return 20 * Math.log10(rms + 1e-9);
  };
  const inside: number[] = [], bed: number[] = [];
  for (let i = 0; i + win <= pcm.length; i += win) {
    const t = i / rate;
    const seg = segs.find((s) => t >= s.start && t < s.end);
    if (seg) inside.push(db(i, i + win));
    else if (!segs.some((s) => Math.abs(t - s.start) < 0.3 || Math.abs(t - s.end) < 0.3)) bed.push(db(i, i + win));
  }
  const mean = (xs: number[]) => (xs.length ? round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  return { voiceDb: mean(inside), bedDb: bed.length * 0.05 >= 1 ? mean(bed) : null };
}

// ---------------------------------------------------------------------------------------------------------------
// Tools and processes
// ---------------------------------------------------------------------------------------------------------------

const WIN = process.platform === "win32";
const MAC_ARM = process.platform === "darwin" && process.arch === "arm64";

const INSTALL: Record<string, string> = {
  ffmpeg: "Mac: brew install ffmpeg | Windows: winget install --id Gyan.FFmpeg -e | Linux: sudo apt install -y ffmpeg",
  "yt-dlp": "Mac: brew install yt-dlp | Windows: winget install --id yt-dlp.yt-dlp -e | any: .venv/bin/pip install -U yt-dlp (Windows .venv\\Scripts\\pip)",
  whisper: MAC_ARM
    ? "Mac (Apple silicon): /opt/homebrew/opt/python@3.12/bin/python3.12 -m venv .venv && .venv/bin/pip install -U mlx-whisper"
    : "make a venv (Windows: py -3.12 -m venv .venv; Linux: python3 -m venv .venv), then .venv/bin/pip install -U openai-whisper (Windows: .venv\\Scripts\\pip)",
};

/** env override, then the project's .venv, then PATH */
export function findTool(names: string[], env?: string): string | null {
  if (env && process.env[env] && existsSync(process.env[env]!)) return process.env[env]!;
  const venv = join(process.cwd(), ".venv", WIN ? "Scripts" : "bin");
  for (const n of names) {
    const hit = Bun.which(n, { PATH: venv }) ?? Bun.which(n);
    if (hit) return hit;
  }
  return null;
}

async function run(cmd: string[], opts: { quiet?: boolean } = {}): Promise<{ out: string; err: string; code: number }> {
  const p = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe", stdin: "ignore" });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  if (code !== 0 && !opts.quiet) throw new Error(`${basename(cmd[0])} failed (${code}): ${err.trim().split("\n").slice(-4).join(" | ")}`);
  return { out, err, code };
}

/** Runs ffmpeg with rawvideo on stdout and hands over one frame of `frameBytes` at a time. */
async function streamFrames(cmd: string[], frameBytes: number, onFrame: (f: Uint8Array) => void): Promise<void> {
  const p = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe", stdin: "ignore" });
  const errText = new Response(p.stderr).text();
  const frame = new Uint8Array(frameBytes);
  let fill = 0;
  // Typed as AsyncIterable: kits pinned to TypeScript 5.9 (lib DOM ReadableStream has no async iterator) typecheck too.
  for await (const chunk of p.stdout as unknown as AsyncIterable<Uint8Array>) {
    let off = 0;
    while (off < chunk.length) {
      const take = Math.min(frameBytes - fill, chunk.length - off);
      frame.set(chunk.subarray(off, off + take), fill);
      fill += take;
      off += take;
      if (fill === frameBytes) {
        onFrame(frame);
        fill = 0;
      }
    }
  }
  const code = await p.exited;
  if (code !== 0) throw new Error(`${basename(cmd[0])} failed (${code}): ${(await errText).trim().split("\n").slice(-3).join(" | ")}`);
}

const isUrl = (s: string) => /^https?:\/\//i.test(s);

function safeId(s: string): string {
  return s.normalize("NFC").replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "clip";
}

interface Tools { ffmpeg: string; ffprobe: string; ytdlp: string | null; whisper: { bin: string; kind: "mlx" | "openai" } | null }

function findTools(needYt: boolean, needWhisper: boolean): Tools {
  const ffmpeg = findTool(["ffmpeg"], "FFMPEG");
  const ffprobe = findTool(["ffprobe"], "FFPROBE");
  const ytdlp = findTool(["yt-dlp"], "YTDLP");
  const mlx = MAC_ARM ? findTool(["mlx_whisper"], "WHISPER") : null;
  const ow = findTool(["whisper"], "WHISPER");
  const missing: string[] = [];
  if (!ffmpeg || !ffprobe) missing.push(`ffmpeg + ffprobe not found. Install: ${INSTALL.ffmpeg}`);
  if (needYt && !ytdlp) missing.push(`yt-dlp not found (needed for links). Install: ${INSTALL["yt-dlp"]}`);
  if (needWhisper && !mlx && !ow) missing.push(`whisper not found (needed for the transcript; --no-transcript skips it). Install: ${INSTALL.whisper}`);
  if (missing.length) {
    console.error(missing.join("\n"));
    process.exit(2);
  }
  const whisper = mlx ? { bin: mlx, kind: "mlx" as const } : ow ? { bin: ow, kind: "openai" as const } : null;
  return { ffmpeg: ffmpeg!, ffprobe: ffprobe!, ytdlp, whisper };
}

async function probe(t: Tools, file: string) {
  const { out } = await run([t.ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate:format=duration", "-of", "json", file]);
  const v: unknown = JSON.parse(out);
  const o = (typeof v === "object" && v !== null ? v : {}) as { streams?: { width?: number; height?: number; r_frame_rate?: string }[]; format?: { duration?: string } };
  const s = o.streams?.[0] ?? {};
  const [a, b] = (s.r_frame_rate ?? "30/1").split("/").map(Number);
  return { duration: Number(o.format?.duration ?? 0), width: s.width ?? 0, height: s.height ?? 0, fps: round(a / (b || 1), 2) };
}

async function download(t: Tools, url: string, dir: string) {
  const ffDir = dirname(t.ffmpeg);
  const { out } = await run([
    t.ytdlp!, "--no-playlist", "--no-progress", "--ffmpeg-location", ffDir,
    "-f", "bv*[height<=854][width<=854]+ba/b[height<=854][width<=854]/w",
    "--merge-output-format", "mp4", "-o", join(dir, "%(id)s.%(ext)s"),
    "--print", "before_dl:META\t%(id)s\t%(title)s\t%(channel)s\t%(view_count)s",
    "--print", "after_move:FILE\t%(filepath)s", "--no-simulate", url,
  ]);
  const meta = out.split("\n").find((l) => l.startsWith("META\t"))?.split("\t") ?? [];
  const file = out.split("\n").find((l) => l.startsWith("FILE\t"))?.slice(5).trim();
  if (!file || !existsSync(file)) throw new Error(`yt-dlp did not produce a file for ${url}`);
  const views = Number(meta[4]);
  return { file, id: meta[1] || safeId(url), title: meta[2], channel: meta[3], views: Number.isFinite(views) ? views : undefined };
}

async function sheets(t: Tools, file: string, dir: string, width: number, height: number, duration: number, every: number) {
  const tileW = height > width ? 160 : 240;
  const n = Math.ceil(duration / every);
  const rows = Math.min(6, Math.ceil(n / 6));
  const scale = `fps=1/${every},scale=${tileW}:-2`;
  const label = "drawtext=text='%{eif\\:trunc(t)\\:d}.%{eif\\:mod(t*10\\,10)\\:d}s':x=4:y=4:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=3";
  const pattern = join(dir, "sheet-%02d.jpg");
  const args = (vf: string) => [t.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", file, "-vf", vf, "-q:v", "4", pattern];
  // ffmpeg builds without fontconfig cannot draw labels: fall back to unlabeled tiles (tile k = (k-1) x every s)
  const labeled = await run(args(`${scale},${label},tile=6x${rows}`), { quiet: true });
  if (labeled.code !== 0) await run(args(`${scale},tile=6x${rows}`));
  const count = Math.ceil(n / (6 * rows));
  return { files: Array.from({ length: count }, (_, i) => `sheet-${String(i + 1).padStart(2, "0")}.jpg`).filter((f) => existsSync(join(dir, f))), labeled: labeled.code === 0 };
}

async function transcribe(t: Tools, wav: string, tmp: string, model: string | undefined, lang: string): Promise<Segment[]> {
  const w = t.whisper!;
  if (w.kind === "mlx") {
    await run([w.bin, wav, "--model", model ?? "mlx-community/whisper-large-v3-turbo", "--language", lang, "--output-format", "json",
      "--output-dir", tmp, "--output-name", "whisper", "--condition-on-previous-text", "False", "--verbose", "False"]);
  } else {
    await run([w.bin, wav, "--model", model ?? "turbo", "--language", lang, "--output_format", "json", "--output_dir", tmp,
      "--condition_on_previous_text", "False", "--verbose", "False", "--fp16", "False"]);
  }
  const out = join(tmp, w.kind === "mlx" ? "whisper.json" : `${basename(wav, extname(wav))}.json`);
  return parseWhisperJson(readFileSync(out, "utf8"));
}

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(1).padStart(4, "0")}`;

// ---------------------------------------------------------------------------------------------------------------
// One clip
// ---------------------------------------------------------------------------------------------------------------

interface Opts { out: string; every: number; model?: string; lang: string; keepVideo: boolean; noTranscript: boolean; transcript?: string }

export async function analyse(input: string, t: Tools, o: Opts): Promise<ClipMetrics> {
  const tmp = join(o.out, ".tmp", safeId(input).slice(-24) + "-" + Date.now());
  mkdirSync(tmp, { recursive: true });
  try {
    let file = input, id = safeId(basename(input, extname(input)));
    let meta: { title?: string; channel?: string; views?: number } = {};
    if (isUrl(input)) {
      const d = await download(t, input, tmp);
      file = d.file;
      id = safeId(d.id);
      meta = { title: d.title, channel: d.channel, views: d.views };
    } else if (!existsSync(input)) throw new Error(`file not found: ${input}`);
    const dir = join(o.out, id);
    mkdirSync(dir, { recursive: true });
    const p = await probe(t, file);
    const sh = await sheets(t, file, dir, p.width, p.height, p.duration, o.every);

    const portrait = p.height > p.width;
    // 144x256 keeps caption glyphs a few pixels tall; frames are processed one by one
    const [w, h] = portrait ? [144, 256] : [256, 144];
    const stats = new FrameStats(w, h, 10);
    await streamFrames([t.ffmpeg, "-hide_banner", "-loglevel", "error", "-i", file, "-vf", `fps=10,scale=${w}:${h}`, "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], w * h * 3, (f) => stats.push(f));
    const fm = stats.result();

    const m: ClipMetrics = {
      id, source: isUrl(input) ? input : basename(input), ...meta,
      durationSec: round(p.duration), size: `${p.width}x${p.height}`, fps: p.fps, everySec: o.every,
      sheets: sh.files, ...fm,
    };

    let segs: Segment[] | null = null;
    if (o.transcript) {
      const text = readFileSync(o.transcript, "utf8");
      segs = cleanSegments(o.transcript.toLowerCase().endsWith(".json") ? parseWhisperJson(text) : parseSrt(text));
    } else if (!o.noTranscript) {
      const wav = join(tmp, "audio.wav");
      await run([t.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", file, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav]);
      segs = cleanSegments(await transcribe(t, wav, tmp, o.model, o.lang));
      const bytes = readFileSync(wav);
      const pcm = new Int16Array(bytes.buffer, bytes.byteOffset + 44, Math.floor((bytes.length - 44) / 2));
      m.audio = segs.length ? audioLevels(pcm, 16000, segs) : undefined;
    }
    if (segs?.length) {
      Object.assign(m, speechMetrics(segs, p.duration, o.lang));
      writeFileSync(join(dir, "transcript.txt"), segs.map((s) => `[${mmss(s.start)}-${mmss(s.end)}] ${s.text}`).join("\n") + "\n");
      m.transcript = "transcript.txt";
    }
    writeFileSync(join(dir, "metrics.json"), JSON.stringify(m, null, 1) + "\n");
    if (isUrl(input) && o.keepVideo) {
      const keep = join(dir, `video${extname(file)}`);
      copyFileSync(file, keep);
    }
    if (!sh.labeled) console.error(`note: this ffmpeg cannot draw labels; sheet tile k shows ${o.every} x (k-1) s`);
    return m;
  } finally {
    // downloaded video, audio and whisper files go; the human's own files are never touched
    rmSync(tmp, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// metrics.md: all clips side by side
// ---------------------------------------------------------------------------------------------------------------

export function table(ms: ClipMetrics[], _lang?: string): string {
  const cell = (v: unknown) => (v === undefined || v === null ? "-" : String(v));
  const turnWords = TURN.words;
  const rows: [string, (m: ClipMetrics) => unknown][] = [
    ["Duration (s)", (m) => m.durationSec],
    ["Frame size", (m) => m.size],
    ["Spoken phrases", (m) => m.phrases],
    ["Median phrase (s / chars)", (m) => (m.phrases ? `${m.medianPhraseSec} / ${m.medianPhraseChars}` : undefined)],
    ["Speech rate (chars/s)", (m) => m.charsPerSec],
    ["Voice coverage (%)", (m) => m.voiceCoveragePct],
    ["Median silence gap (s)", (m) => m.medianGapSec],
    ["First line ends at (s)", (m) => m.firstLineEndSec],
    ["Visual changes (count, every s)", (m) => `${m.visualBeats.count}, ${cell(m.visualBeats.medianSec)}`],
    ["Captions (= phrases: count, every s, band)", (m) =>
      m.phrases ? `${m.phrases}, ${m.medianPhraseSec}, ${m.captionBand ?? "?"}` : m.captionBand ?? undefined],
    ["Hard cuts", (m) => m.hardCuts],
    ["Mean motion (0-255)", (m) => m.motionMean],
    ...turnWords.map((w): [string, (m: ClipMetrics) => unknown] => [`"${w}" at % of clip`, (m) => m.turnWords?.[w]?.join(" ") || undefined]),
    ["Turn point", (m) => (m.turn ? `${m.turn.word} ${m.turn.sec} s (${m.turn.pct} %)` : undefined)],
    ["Ending", (m) => (m.ending ? `${m.ending.type}, voice ends ${m.ending.voiceEndSec} s, tail ${m.ending.tailSec} s` : undefined)],
    ["Voice / bed (dB)", (m) => (m.audio ? `${cell(m.audio.voiceDb)} / ${cell(m.audio.bedDb)}` : undefined)],
  ];
  const head = `| | ${ms.map((m, i) => `ref${i + 1} \`${m.id}\``).join(" | ")} |\n|---|${ms.map(() => "---").join("|")}|`;
  const body = rows.map(([k, f]) => `| ${k} | ${ms.map((m) => cell(f(m))).join(" | ")} |`).join("\n");
  const lines = ms.map((m, i) => [
    `- ref${i + 1} \`${m.id}\`${m.title ? ` "${m.title}"` : ""}${m.channel ? ` (${m.channel}${m.views ? `, ${m.views.toLocaleString("en-US")} views` : ""})` : ""}: ${m.source}`,
    m.firstLine ? `  - hook: "${m.firstLine}"` : "",
    m.turn ? `  - turn: "${m.turn.line}"` : "",
    m.ending ? `  - last line: "${m.ending.lastLine}"` : "",
    `  - files: ${[...m.sheets, m.transcript, "metrics.json"].filter(Boolean).map((f) => `${m.id}/${f}`).join(", ")}`,
  ].filter(Boolean).join("\n"));
  return `# Reference numbers (ref-breakdown.ts)\n\nSheets: one frame every ${ms[0]?.everySec ?? 2.5} s, time printed on each tile. ` +
    `Phrases = whisper segments; one phrase is about one caption, so caption cadence = phrase cadence. Visual changes = ` +
    `colour-change peaks at 10 fps (fills, overlays, dissolves, cuts; a steady camera move alone does not count). The caption ` +
    `band is where text flips most often (an estimate, "?" when no strip clearly leads).\n\n${head}\n${body}\n\n${lines.join("\n")}\n`;
}

// ---------------------------------------------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------------------------------------------

async function main(argv: string[]) {
  const flags = new Set(["--keep-video", "--no-transcript"]);
  const valued = new Set(["--out", "--model", "--lang", "--every", "--transcript"]);
  const inputs: string[] = [];
  const opt: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    if (valued.has(argv[i])) opt[argv[i]] = argv[++i];
    else if (flags.has(argv[i])) opt[argv[i]] = "1";
    else inputs.push(argv[i]);
  }
  if (!inputs.length || inputs.length > 3) {
    console.error("usage: bun ref-breakdown.ts <link or file> [up to 3] [--out refs] [--model m] [--lang en] [--every 2.5] [--keep-video] [--no-transcript] [--transcript file.srt]");
    process.exit(2);
  }
  if (opt["--transcript"] && inputs.length > 1) throw new Error("--transcript works with one clip only");
  try {
    setPriority(19); // lowest priority; child processes inherit it on macOS and Linux
  } catch {
    // not allowed here; run at normal priority
  }
  const o: Opts = {
    out: resolve(opt["--out"] ?? "refs"), every: Number(opt["--every"] ?? 2.5), model: opt["--model"], lang: opt["--lang"] ?? "en",
    keepVideo: !!opt["--keep-video"], noTranscript: !!opt["--no-transcript"], transcript: opt["--transcript"],
  };
  const t = findTools(inputs.some(isUrl), !o.noTranscript && !o.transcript);
  mkdirSync(o.out, { recursive: true });
  const ms: ClipMetrics[] = [];
  for (const input of inputs) {
    console.error(`analysing ${input} ...`);
    ms.push(await analyse(input, t, o));
  }
  rmSync(join(o.out, ".tmp"), { recursive: true, force: true });
  writeFileSync(join(o.out, "metrics.md"), table(ms, o.lang));
  writeFileSync(join(o.out, "metrics.json"), JSON.stringify(ms, null, 1) + "\n");
  console.log(`wrote ${join(o.out, "metrics.md")}`);
  for (const m of ms) console.log(`${m.id}: ${[...m.sheets, m.transcript, "metrics.json"].filter(Boolean).join(", ")}`);
}

if (import.meta.main) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(`ref-breakdown: ${(e as Error).message}`);
    process.exit(1);
  });
}
