#!/usr/bin/env bun
// chapters.ts: chapter plan + per-line timing -> YouTube chapter list, captions and the upload sheet of a long video.
//
//   bun chapters.ts --plan plan.json [--timing timing.json] [--out out/long] [--duration 612.4 | --video final.mp4]
//                   [--max-chars 80] [--lead 0.5] [--gap 0.35] [--chapter-gap 1.0] [--check]
//
// plan.json   {title, description?, lang?: "th"|"en", chapters: [{id, title, start?}], lines?: [{id, chapter, text,
//             caption?, start?, end?}], sources?: [text | {title, url}], tags?: [...], hashtags?: [...],
//             disclosure?: text, duration?: seconds, video?: file name, thumbnail?: file name}
//             A chapter's start (seconds or "m:ss") defaults to the start of its first line.
// timing.json [{id, chapter?, text?, start, end}] or {lines | beats: [...], duration?}. Entries with `sec` (clip length,
//             as in tts-batch.ts voice-map.json) and no start are laid out in order: --lead before the first line,
//             --gap between lines, --chapter-gap between chapters. Lines without `chapter` go to the chapter whose
//             explicit start they follow.
// Writes to --out (default: the plan's folder): chapters.txt (YouTube lines, 00:00 first), full.srt, srt/<chapter>.srt
// (times from that chapter's start), timing.json (every line with chapter, start, end), upload.md.
// YouTube rules are errors (exit 1, nothing written): first chapter at 00:00, at least 3 chapters, each at least 10 s.
// The long-video defaults (8 to 12 minutes, 6 to 10 chapters) are warnings. --check validates without writing.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { clock, mediaSeconds, num, parseArgs, parseTime, srtTime, str } from "./lib";

export interface PlanChapter { id: string; title: string; start?: number | string }
export interface PlanLine { id: string; chapter?: string; text?: string; caption?: string; start?: number; end?: number; sec?: number; duration?: number }
export interface Source { title: string; url?: string }
export interface Plan {
  title: string;
  description?: string | string[];
  lang?: string;
  chapters: PlanChapter[];
  lines?: PlanLine[];
  sources?: (string | Source)[];
  tags?: string[];
  hashtags?: string[];
  disclosure?: string;
  duration?: number;
  video?: string;
  thumbnail?: string;
}
export interface TimedLine { id: string; chapter: string; text: string; start: number; end: number }
export interface ChapterSpan { id: string; title: string; start: number; end: number; stamp: string }
export interface Layout { lead: number; gap: number; chapterGap: number }

export const DEFAULT_LAYOUT: Layout = { lead: 0.5, gap: 0.35, chapterGap: 1.0 };
export const YT_MIN_CHAPTERS = 3;
export const YT_MIN_CHAPTER_SEC = 10;

export class PlanError extends Error {
  constructor(readonly problems: string[]) {
    super(problems.join("\n"));
  }
}

/** Accepts an array, {lines}, {beats} (multilang align.ts) or a tts-batch voice map; returns entries + optional duration. */
export function readTiming(raw: unknown): { entries: PlanLine[]; duration?: number } {
  if (Array.isArray(raw)) return { entries: raw as PlanLine[] };
  const o = raw as { lines?: PlanLine[]; beats?: PlanLine[]; duration?: number };
  const entries = o?.lines ?? o?.beats;
  if (!Array.isArray(entries)) throw new PlanError(["timing: expected an array, {lines: [...]} or {beats: [...]}"]);
  return { entries, duration: typeof o.duration === "number" ? o.duration : undefined };
}

/**
 * Merges the plan's lines with timing entries (by id) and gives every line a chapter, start and end. Entries with only
 * a clip length are laid out in order (Layout). Throws PlanError listing every problem.
 */
export function timeLines(plan: Plan, timing: PlanLine[] = [], layout: Layout = DEFAULT_LAYOUT): TimedLine[] {
  const problems: string[] = [];
  const chapterIds = new Set(plan.chapters.map((c) => c.id));
  const byId = new Map(timing.map((t) => [t.id, t]));
  const base = plan.lines?.length ? plan.lines : timing;
  const seen = new Set<string>();
  const merged = base.map((l) => {
    if (seen.has(l.id)) problems.push(`line ${l.id}: duplicate id`);
    seen.add(l.id);
    return { ...l, ...byId.get(l.id), text: l.text ?? byId.get(l.id)?.text, caption: l.caption ?? byId.get(l.id)?.caption, chapter: l.chapter ?? byId.get(l.id)?.chapter };
  });
  if (plan.lines?.length) for (const t of timing) if (!seen.has(t.id)) problems.push(`timing ${t.id}: no such line in the plan`);

  // explicit chapter starts, for lines that carry no chapter
  const explicit = plan.chapters.filter((c) => c.start !== undefined).map((c) => ({ id: c.id, start: parseTime(c.start!) }));
  const chapterAt = (sec: number) => {
    let found: string | undefined;
    for (const c of explicit) if (c.start <= sec + 1e-6) found = c.id;
    return found ?? explicit[0]?.id;
  };

  const out: TimedLine[] = [];
  let t = layout.lead;
  let prevChapter: string | undefined;
  for (const l of merged) {
    let start = l.start;
    let end = l.end;
    const len = l.sec ?? l.duration;
    let chapter = l.chapter;
    if (start === undefined) {
      if (len === undefined) {
        problems.push(`line ${l.id}: no start/end and no sec (clip length)`);
        continue;
      }
      if (chapter && prevChapter && chapter !== prevChapter) t += layout.chapterGap - layout.gap;
      start = t;
      end = t + len;
    } else if (end === undefined) {
      if (len === undefined) {
        problems.push(`line ${l.id}: start without end or sec`);
        continue;
      }
      end = start + len;
    }
    if (!(end > start)) problems.push(`line ${l.id}: end ${end} is not after start ${start}`);
    if (!chapter) chapter = chapterAt(start);
    if (!chapter) problems.push(`line ${l.id}: no chapter (give the line a chapter, or give the plan's chapters a start)`);
    else if (!chapterIds.has(chapter)) problems.push(`line ${l.id}: unknown chapter ${chapter}`);
    out.push({ id: l.id, chapter: chapter ?? "", text: (l.caption ?? l.text ?? "").trim(), start, end });
    prevChapter = chapter;
    t = end + layout.gap;
  }
  if (problems.length) throw new PlanError(problems);
  return out;
}

/**
 * Chapter spans for YouTube: starts from the plan (or the first line of each chapter), first chapter shown at 00:00,
 * stamps floored to whole seconds. Throws PlanError when YouTube would not show the chapters.
 */
export function chapterSpans(chapters: PlanChapter[], lines: TimedLine[], duration: number): ChapterSpan[] {
  const problems: string[] = [];
  if (chapters.length < YT_MIN_CHAPTERS) problems.push(`${chapters.length} chapters: YouTube shows chapters only from ${YT_MIN_CHAPTERS} up`);
  const ids = new Set<string>();
  const starts = chapters.map((c, i) => {
    if (ids.has(c.id)) problems.push(`chapter ${c.id}: duplicate id`);
    ids.add(c.id);
    if (!c.title?.trim()) problems.push(`chapter ${c.id}: empty title`);
    if (i === 0) return 0;
    if (c.start !== undefined) return parseTime(c.start);
    const own = lines.filter((l) => l.chapter === c.id);
    if (!own.length) {
      problems.push(`chapter ${c.id}: no start and no lines`);
      return NaN;
    }
    return Math.min(...own.map((l) => l.start));
  });
  const hours = duration >= 3600;
  const spans = chapters.map((c, i) => ({
    id: c.id,
    title: c.title.trim(),
    start: starts[i],
    end: i + 1 < chapters.length ? starts[i + 1] : duration,
    stamp: clock(starts[i], hours),
  }));
  for (let i = 0; i < spans.length; i++) {
    const s = spans[i];
    const shownStart = Math.floor(s.start + 1e-6);
    const shownEnd = i + 1 < spans.length ? Math.floor(spans[i + 1].start + 1e-6) : duration;
    if (!Number.isFinite(s.start)) continue;
    if (shownEnd - shownStart < YT_MIN_CHAPTER_SEC) {
      problems.push(`chapter ${s.id} "${s.title}" ${s.stamp}: ${(shownEnd - shownStart).toFixed(1)} s long, YouTube needs at least ${YT_MIN_CHAPTER_SEC} s`);
    }
  }
  if (problems.length) throw new PlanError(problems);
  return spans;
}

/** "00:00 title" lines, one per chapter. */
export function youtubeChapters(spans: ChapterSpan[]): string {
  return spans.map((s) => `${s.stamp} ${s.title}`).join("\n") + "\n";
}

/**
 * Splits a caption longer than maxChars at spaces into parts of at most maxChars (a single longer word stays whole),
 * sharing the line's time by length. maxChars 0 keeps every line whole.
 */
export function splitCue(line: { text: string; start: number; end: number }, maxChars: number): { text: string; start: number; end: number }[] {
  const len = (s: string) => [...s.replace(/\s+/g, "")].length;
  if (!maxChars || [...line.text].length <= maxChars) return [line];
  const parts: string[] = [];
  let cur = "";
  for (const word of line.text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && [...next].length > maxChars) {
      parts.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) parts.push(cur);
  const total = parts.reduce((a, p) => a + len(p), 0) || 1;
  let t = line.start;
  return parts.map((text, i) => {
    const start = t;
    const end = i === parts.length - 1 ? line.end : start + ((line.end - line.start) * len(text)) / total;
    t = end;
    return { text, start, end };
  });
}

/** SRT from timed lines (empty text skipped), sorted by start, times shifted by -offset, overlaps trimmed. */
export function toSrt(lines: { text: string; start: number; end: number }[], opts: { maxChars?: number; offset?: number } = {}): string {
  const offset = opts.offset ?? 0;
  const cues = lines
    .filter((l) => l.text)
    .flatMap((l) => splitCue(l, opts.maxChars ?? 0))
    .map((c) => ({ ...c, start: Math.max(0, c.start - offset), end: Math.max(0, c.end - offset) }))
    .sort((a, b) => a.start - b.start);
  for (let i = 0; i + 1 < cues.length; i++) if (cues[i].end > cues[i + 1].start) cues[i].end = Math.max(cues[i].start + 0.1, cues[i + 1].start);
  return cues.map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`).join("\n");
}

const LABELS = {
  th: {
    heading: "Upload",
    title: "Video title",
    description: "Description (copy the whole box)",
    chapters: "Chapters in video",
    sources: "Sources",
    disclosure: "Narration in this video was created with AI voice",
    tags: "Tags (comma-separated)",
    files: "Files",
    video: "Video",
    captions: "Captions (upload as subtitles)",
    thumb: "Thumbnail 1280x720",
    checks: "Checks before publish",
    titleLen: (n: number) => `Title must be ≤100 characters (now ${n})`,
    descLen: (n: number) => `Description must be ≤5000 characters (now ${n})`,
    angle: "Title and description must not contain < or >",
    tagLen: (n: number) => `Combined tags must be ≤500 characters (now ${n})`,
    ytRules: (n: number) => `First chapter starts at 00:00; ${n} chapters, each ≥10 seconds`,
    srt: "Upload full.srt as captions",
    thumbSet: "Set thumbnail 1280x720",
    ai: "Answer AI content questions to match the video",
  },
  en: {
    heading: "Upload",
    title: "Title",
    description: "Description (copy the whole box)",
    chapters: "Chapters",
    sources: "Sources",
    disclosure: "The narration in this video uses an AI-generated voice.",
    tags: "Tags (comma separated)",
    files: "Files",
    video: "Video",
    captions: "Captions (upload as subtitles)",
    thumb: "Thumbnail 1280x720",
    checks: "Before publishing",
    titleLen: (n: number) => `Title at most 100 characters (now ${n})`,
    descLen: (n: number) => `Description at most 5000 characters (now ${n})`,
    angle: "No < or > in the title and description",
    tagLen: (n: number) => `Tags at most 500 characters in total (now ${n})`,
    ytRules: (n: number) => `First chapter at 00:00, ${n} chapters, each at least 10 s`,
    srt: "Upload full.srt as captions",
    thumbSet: "Set the 1280x720 thumbnail",
    ai: "Answer the altered or synthetic content question to match the video",
  },
};

/** YouTube counts a tag with spaces with its quotes, plus a comma between tags. */
export const tagsLength = (tags: string[]) => tags.reduce((a, t) => a + [...t].length + (/\s/.test(t) ? 2 : 0), 0) + Math.max(0, tags.length - 1);

/** The upload sheet: title, a copy-ready description (intro, chapters, sources, AI-voice line, hashtags), tags, checks. */
export function uploadMd(plan: Plan, spans: ChapterSpan[], files: { video?: string; srt?: string; thumbnail?: string } = {}): string {
  const L = plan.lang?.startsWith("th") || !plan.lang ? LABELS.th : LABELS.en;
  const intro = (Array.isArray(plan.description) ? plan.description.join("\n\n") : plan.description ?? "").trim();
  const sources = (plan.sources ?? []).map((s) => (typeof s === "string" ? `- ${s}` : s.url ? `- ${s.title} ${s.url}` : `- ${s.title}`));
  const hashtags = (plan.hashtags ?? []).map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ");
  const desc = [
    intro,
    `${L.chapters}\n${youtubeChapters(spans).trimEnd()}`,
    sources.length ? `${L.sources}\n${sources.join("\n")}` : "",
    plan.disclosure ?? L.disclosure,
    hashtags,
  ].filter(Boolean).join("\n\n");
  const tags = plan.tags ?? [];
  const titleLen = [...plan.title].length, descLen = [...desc].length, tagLen = tagsLength(tags);
  const angleFree = !/[<>]/.test(plan.title + desc);
  const box = (ok: boolean, text: string) => `- [${ok ? "x" : " "}] ${text}`;
  return [
    `# ${L.heading}: ${plan.title}`,
    "",
    `## ${L.title}`,
    "",
    plan.title,
    "",
    `## ${L.description}`,
    "",
    "```text",
    desc,
    "```",
    "",
    `## ${L.tags}`,
    "",
    tags.join(", "),
    "",
    `## ${L.files}`,
    "",
    `- ${L.video}: ${files.video ?? plan.video ?? "final.mp4"}`,
    `- ${L.captions}: ${files.srt ?? "full.srt"}`,
    `- ${L.thumb}: ${files.thumbnail ?? plan.thumbnail ?? "thumbnail.jpg"}`,
    "",
    `## ${L.checks}`,
    "",
    box(titleLen <= 100, L.titleLen(titleLen)),
    box(descLen <= 5000, L.descLen(descLen)),
    box(angleFree, L.angle),
    box(tagLen <= 500, L.tagLen(tagLen)),
    box(true, L.ytRules(spans.length)),
    box(false, L.srt),
    box(false, L.thumbSet),
    box(false, L.ai),
    "",
  ].join("\n");
}

/** Long-video defaults (warnings, not errors): 8 to 12 minutes, 6 to 10 chapters. */
export function longFormWarnings(spans: ChapterSpan[], duration: number): string[] {
  const w: string[] = [];
  if (duration < 480 || duration > 720) w.push(`length ${clock(duration)}: the long format is 10 minutes (8 to 12 accepted)`);
  if (spans.length < 6 || spans.length > 10) w.push(`${spans.length} chapters: the long format uses 6 to 10`);
  return w;
}

export interface Built {
  lines: TimedLine[];
  spans: ChapterSpan[];
  duration: number;
  chaptersTxt: string;
  srtFull: string;
  srtByChapter: Record<string, string>;
  upload: string;
  warnings: string[];
}

/** Everything chapters.ts writes, without touching the disk. `duration` falls back to the plan, then the last line end. */
export function build(plan: Plan, timing: { entries: PlanLine[]; duration?: number } = { entries: [] }, opts: { duration?: number; maxChars?: number; layout?: Layout } = {}): Built {
  if (!plan?.title || !Array.isArray(plan.chapters)) throw new PlanError(["plan: needs title and chapters"]);
  const lines = timeLines(plan, timing.entries, opts.layout ?? DEFAULT_LAYOUT);
  const lastEnd = lines.reduce((a, l) => Math.max(a, l.end), 0);
  const duration = opts.duration ?? plan.duration ?? timing.duration ?? lastEnd;
  const spans = chapterSpans(plan.chapters, lines, duration);
  const warnings = longFormWarnings(spans, duration);
  if (lastEnd > duration + 0.05) warnings.push(`the last line ends at ${lastEnd.toFixed(2)} s, after the video length ${duration.toFixed(2)} s`);
  const srtByChapter: Record<string, string> = {};
  for (const s of spans) srtByChapter[s.id] = toSrt(lines.filter((l) => l.chapter === s.id), { maxChars: opts.maxChars, offset: s.start });
  return {
    lines,
    spans,
    duration,
    chaptersTxt: youtubeChapters(spans),
    srtFull: toSrt(lines, { maxChars: opts.maxChars }),
    srtByChapter,
    upload: uploadMd(plan, spans),
    warnings,
  };
}

if (import.meta.main) {
  const { flags } = parseArgs(Bun.argv.slice(2), ["check"]);
  const planPath = str(flags.plan);
  if (!planPath) {
    console.error("usage: bun chapters.ts --plan plan.json [--timing timing.json] [--out dir] [--duration sec | --video file] [--max-chars 80] [--check]");
    process.exit(2);
  }
  try {
    const plan = JSON.parse(readFileSync(planPath, "utf8")) as Plan;
    const timing = str(flags.timing) ? readTiming(JSON.parse(readFileSync(str(flags.timing)!, "utf8"))) : { entries: [] };
    let duration = flags.duration !== undefined ? num(flags.duration, 0) : undefined;
    if (str(flags.video)) {
      duration = mediaSeconds(str(flags.video)!) ?? undefined;
      if (duration === undefined) throw new PlanError([`cannot read the length of ${flags.video}`]);
    }
    const layout = { lead: num(flags.lead, DEFAULT_LAYOUT.lead), gap: num(flags.gap, DEFAULT_LAYOUT.gap), chapterGap: num(flags["chapter-gap"], DEFAULT_LAYOUT.chapterGap) };
    const b = build(plan, timing, { duration, maxChars: num(flags["max-chars"], 80), layout });
    for (const w of b.warnings) console.warn(`warning: ${w}`);
    process.stdout.write(b.chaptersTxt);
    console.log(`${b.spans.length} chapters, ${b.lines.length} lines, ${clock(b.duration)} (${b.duration.toFixed(2)} s)`);
    if (flags.check) process.exit(0);
    const out = resolve(str(flags.out) ?? dirname(planPath));
    mkdirSync(join(out, "srt"), { recursive: true });
    writeFileSync(join(out, "chapters.txt"), b.chaptersTxt);
    writeFileSync(join(out, "full.srt"), b.srtFull);
    for (const [id, text] of Object.entries(b.srtByChapter)) writeFileSync(join(out, "srt", `${id}.srt`), text);
    writeFileSync(join(out, "timing.json"), JSON.stringify({ duration: b.duration, chapters: b.spans, lines: b.lines }, null, 1) + "\n");
    writeFileSync(join(out, "upload.md"), b.upload);
    console.log(`wrote ${out}/{chapters.txt, full.srt, srt/*.srt, timing.json, upload.md}`);
  } catch (e) {
    if (e instanceof PlanError) {
      for (const p of e.problems) console.error(`error: ${p}`);
      process.exit(1);
    }
    throw e;
  }
}
