#!/usr/bin/env bun
// tts-batch.ts: voices every line of a long script through the skill's own TTS command, with a per-line cache and a
// clean stop on HTTP 402/429 (quota), so a 10-minute script can be voiced over several days without paying twice.
//
//   bun tts-batch.ts --lines lines.json --cache voice/ --cmd '<template>' [--ext wav] [--batch 20] [--pause 0]
//                    [--max-requests N] [--max-fail 3] [--key-fields text,voice,style,lang] [--no-adopt]
//   bun tts-batch.ts --lines lines.json --cache voice/ --batch-cmd '<template>' [--group chapter,voice] [--per-request 16]
//   bun tts-batch.ts ... --only <id>[,<id>]   (re-voice just these lines, after rewriting their spoken text)
//   bun tts-batch.ts --lines lines.json --cache voice/ --status
//
// lines.json: [{id, text, ...}] or {lines: [...]} (a chapters.ts plan works). Spoken text = tts, else text, else cap.
// Ids become file names (letters, digits, . _ - only).
// --cmd runs once per line (one request). Tokens (never quote them yourself): {text_file} a UTF-8 file with the text,
//   {text}, {out} the audio file to write, {id}, and every other field of the line ({voice}, {style}, {chapter}...).
// --batch-cmd runs once per group of lines (one request, e.g. multi-speaker): {lines_file} a JSON array of the lines,
//   {out_dir} where it must write <id>.<ext> for each, {count}, {ext}. --group joins lines by fields (in script order)
//   and --per-request caps lines per request.
// Cache: <cache>/<id>.<ext> plus <cache>/tts-cache.json (hash of the model and --key-fields per line). A line is voiced
// again only when its hash changes. Clips already there without a record are adopted as current (--no-adopt voices them
// again). The model is TTS_MODEL (gemini-3.8-flash-lite-tts, the only TTS model the skills use, Thai included) and is
// part of the hash: a clip from a run on another model is voiced again (the skill's TTS tool answers a take it already
// holds from its own cache, without a request).
// --only <id>[,<id>]: voice only these lines, again even when cached; every other line is left alone. A mispronounced
//   line: rewrite its spoken form (the tts field: numbers and tricky words spelled out, Thai numbers as Thai words,
//   split or rephrase), add a pronunciation hint to its style, then run again with --only <id>.
// Quota: a command that exits 75, or exits non-zero printing 402, 429, RESOURCE_EXHAUSTED, Too Many Requests, Payment
// Required or quota, stops the run at once (no retry). The run also stops at --max-requests, or after --max-fail
// failures in a row. Every stop exits 75 and writes <cache>/tts-resume.json; run the same command again to continue.
// --batch: requests between progress saves; --pause seconds between batches (rate limits).
// Writes <cache>/voice-map.json {lines: [{id, chapter?, text, file, sec}]} for chapters.ts --timing (clip lengths), and
// appends every request to <cache>/tts-requests.log (the report counts today's requests, Pacific day).
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { EXIT_RESUME, fillTemplate, mediaSeconds, num, parseArgs, runShell, stopChildOnExit, str } from "./lib";

export interface TtsLine { id: string; text?: string; tts?: string; cap?: string; [field: string]: unknown }
export interface CacheEntry { hash: string; sec?: number; bytes: number; at: string; model: string }
export type Manifest = Record<string, CacheEntry>;

export const DEFAULT_KEY_FIELDS = ["text", "voice", "style", "lang"];
/** The one TTS model every skill uses, for every language (Thai included). */
export const TTS_MODEL = "gemini-3.8-flash-lite-tts";
export const QUOTA_PATTERN = /\b(402|429)\b|RESOURCE_EXHAUSTED|Too Many Requests|Payment Required|quota/i;

/** Thrown by a synth function to stop the run cleanly (HTTP 402/429). */
export class QuotaError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export const spokenText = (l: TtsLine) => String(l.tts ?? l.text ?? l.cap ?? "").trim();

/** Whether a failed request means "out of quota": exit 75, or a non-zero exit whose output names 402/429/quota. */
export function isQuota(code: number, output: string): boolean {
  return code === EXIT_RESUME || (code !== 0 && QUOTA_PATTERN.test(output));
}

/** Cache key of a line: sha256 over the model, the spoken text and the other key fields that are present. */
export function lineHash(line: TtsLine, keyFields = DEFAULT_KEY_FIELDS): string {
  const parts = keyFields.map((f) => (f === "text" ? spokenText(line) : line[f] === undefined ? "" : String(line[f])));
  return createHash("sha256").update([TTS_MODEL, ...parts].join("\u0000")).digest("hex").slice(0, 16);
}

/**
 * Splits lines into what the cache already holds and what still needs a request. A clip on disk with no manifest
 * record is adopted (counted as current) when `adopt` is on; a record with another hash means the line changed.
 */
export function cacheState(lines: TtsLine[], manifest: Manifest, hasFile: (id: string) => boolean, opts: { keyFields?: string[]; adopt?: boolean } = {}) {
  const cached: TtsLine[] = [], todo: TtsLine[] = [], adopted: TtsLine[] = [];
  for (const l of lines) {
    const rec = manifest[l.id];
    const file = hasFile(l.id);
    if (file && rec?.hash === lineHash(l, opts.keyFields)) cached.push(l);
    else if (file && !rec && (opts.adopt ?? true)) adopted.push(l);
    else todo.push(l);
  }
  return { cached, todo, adopted };
}

/**
 * Requests for the lines still to voice: one line each, or (with `group`) lines sharing a key in script order,
 * at most `perRequest` per request.
 */
export function planRequests(todo: TtsLine[], group?: (l: TtsLine) => string, perRequest = 1): TtsLine[][] {
  if (!group) return todo.map((l) => [l]);
  const byKey = new Map<string, TtsLine[]>();
  for (const l of todo) {
    const k = group(l);
    byKey.set(k, [...(byKey.get(k) ?? []), l]);
  }
  const out: TtsLine[][] = [];
  for (const ls of byKey.values()) for (let i = 0; i < ls.length; i += Math.max(1, perRequest)) out.push(ls.slice(i, i + Math.max(1, perRequest)));
  return out;
}

export interface TtsOptions {
  lines: TtsLine[];
  cacheDir: string;
  ext?: string;
  keyFields?: string[];
  /** one request for one line: write the clip to outPath; throw QuotaError (or an error with status 402/429) on quota */
  synth?: (line: TtsLine, outPath: string) => Promise<void>;
  /** one request for several lines: write outDir/<id>.<ext> for each */
  synthMany?: (lines: TtsLine[], outDir: string) => Promise<void>;
  group?: (line: TtsLine) => string;
  perRequest?: number;
  batch?: number;
  pauseSec?: number;
  maxRequests?: number;
  maxFail?: number;
  adopt?: boolean;
  /** voice only these line ids, again even when their clip is cached (re-voice a line after fixing its spoken text) */
  only?: string[];
  log?: (msg: string) => void;
}

export interface TtsResult {
  status: "done" | "stopped" | "failed";
  reason?: string;
  requests: number;
  voiced: number;
  cached: number;
  remaining: string[];
  failed: { id: string; error: string }[];
  requestsToday: number;
}

const pacificDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(Date.now());

export async function ttsBatch(o: TtsOptions): Promise<TtsResult> {
  const log = o.log ?? ((m: string) => console.log(m));
  if (!o.synth === !o.synthMany) throw new Error("give exactly one of synth (per line) or synthMany (per group)");
  const ext = o.ext ?? "wav";
  const dir = resolve(o.cacheDir);
  mkdirSync(dir, { recursive: true });
  const bad = o.lines.filter((l) => !/^[A-Za-z0-9._-]+$/.test(String(l.id ?? "")));
  if (bad.length) throw new Error(`line ids must be letters, digits, . _ - (they become file names): ${bad.map((l) => JSON.stringify(l.id)).join(" ")}`);
  const dup = o.lines.map((l) => l.id).filter((id, i, a) => a.indexOf(id) !== i);
  if (dup.length) throw new Error(`duplicate line ids: ${[...new Set(dup)].join(" ")}`);

  const manifestFile = join(dir, "tts-cache.json");
  const resumeFile = join(dir, "tts-resume.json");
  const logFile = join(dir, "tts-requests.log");
  const manifest: Manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, "utf8")) : {};
  const fileOf = (id: string) => join(dir, `${id}.${ext}`);
  const spoken = o.lines.filter((l) => spokenText(l));
  const record = (l: TtsLine) => {
    const f = fileOf(l.id);
    manifest[l.id] = { hash: lineHash(l, o.keyFields), sec: mediaSeconds(f) ?? undefined, bytes: statSync(f).size, at: new Date().toISOString(), model: TTS_MODEL };
  };
  const save = () => {
    writeFileSync(manifestFile + ".part", JSON.stringify(manifest, null, 1) + "\n");
    renameSync(manifestFile + ".part", manifestFile);
    const lines = spoken.filter((l) => existsSync(fileOf(l.id))).map((l) => ({
      id: l.id, ...(l.chapter !== undefined ? { chapter: l.chapter } : {}), text: spokenText(l), file: `${l.id}.${ext}`, sec: manifest[l.id]?.sec,
    }));
    writeFileSync(join(dir, "voice-map.json"), JSON.stringify({ lines }, null, 1) + "\n");
  };

  const state = cacheState(spoken, manifest, (id) => existsSync(fileOf(id)) && statSync(fileOf(id)).size > 0, { keyFields: o.keyFields, adopt: o.adopt });
  for (const l of state.adopted) record(l);
  if (state.adopted.length) log(`adopted ${state.adopted.length} clip(s) already in ${dir} without a cache record (--no-adopt voices them again)`);
  const only = o.only?.length ? new Set(o.only) : undefined;
  const unknown = only ? [...only].filter((id) => !spoken.some((l) => l.id === id)) : [];
  if (unknown.length) throw new Error(`--only names no spoken line: ${unknown.join(" ")}`);
  const todo = only ? spoken.filter((l) => only.has(l.id)) : state.todo;
  const requests = planRequests(todo, o.synthMany ? o.group : undefined, o.synthMany ? o.perRequest ?? 16 : 1);
  if (only) log(`${spoken.length} lines: re-voicing ${todo.map((l) => l.id).join(" ")} (--only) in ${requests.length} request(s); every other line stays as it is`);
  else log(`${spoken.length} lines: ${state.cached.length + state.adopted.length} cached, ${state.todo.length} to voice in ${requests.length} request(s)`);

  const done = new Set(spoken.filter((l) => !state.todo.includes(l) && !only?.has(l.id)).map((l) => l.id));
  const failed: { id: string; error: string }[] = [];
  let sent = 0, voiced = 0, failRun = 0;
  const finish = (status: TtsResult["status"], reason?: string): TtsResult => {
    save();
    const remaining = spoken.filter((l) => !done.has(l.id)).map((l) => l.id);
    const today = pacificDay();
    const requestsToday = existsSync(logFile) ? readFileSync(logFile, "utf8").split("\n").filter((r) => r.startsWith(today)).length : 0;
    if (status === "done") rmSync(resumeFile, { force: true });
    else writeFileSync(resumeFile, JSON.stringify({ stoppedAt: new Date().toISOString(), reason, requests: sent, voiced, remaining, failed }, null, 1) + "\n");
    log(`requests this run: ${sent} (voiced ${voiced} line(s)), today ${requestsToday}; ${done.size}/${spoken.length} lines have a clip, ${remaining.length} remaining${reason ? `; stopped: ${reason}` : ""}`);
    return { status, reason, requests: sent, voiced, cached: state.cached.length + state.adopted.length, remaining, failed, requestsToday };
  };

  const batch = Math.max(1, o.batch ?? 20);
  for (let r = 0; r < requests.length; r++) {
    if (o.maxRequests !== undefined && sent >= o.maxRequests) return finish("stopped", `--max-requests ${o.maxRequests} reached`);
    if (r > 0 && r % batch === 0) {
      save();
      log(`batch ${r / batch} done (${done.size}/${spoken.length} lines)`);
      if (o.pauseSec) await Bun.sleep(o.pauseSec * 1000);
    }
    const group = requests[r];
    const ids = group.map((l) => l.id).join(",");
    const partDir = join(dir, ".part");
    rmSync(partDir, { recursive: true, force: true });
    mkdirSync(partDir, { recursive: true });
    sent++;
    let outcome = "ok";
    try {
      if (o.synth) await o.synth(group[0], join(partDir, `${group[0].id}.${ext}`));
      else await o.synthMany!(group, partDir);
      const missing: string[] = [];
      for (const l of group) {
        const part = join(partDir, `${l.id}.${ext}`);
        if (!existsSync(part) || statSync(part).size === 0) {
          missing.push(l.id);
          continue;
        }
        renameSync(part, fileOf(l.id));
        record(l);
        done.add(l.id);
        voiced++;
      }
      if (missing.length) throw new Error(`no clip written for ${missing.join(", ")}`);
      failRun = 0;
      log(`voiced ${ids}`);
    } catch (e) {
      const err = e as Error & { status?: number };
      const quota = e instanceof QuotaError || err.status === 402 || err.status === 429 || QUOTA_PATTERN.test(err.message);
      outcome = quota ? "quota" : "fail";
      appendFileSync(logFile, `${pacificDay()}\t${new Date().toISOString()}\t${ids}\t${outcome}\n`);
      rmSync(partDir, { recursive: true, force: true });
      if (quota) return finish("stopped", `quota (${err.message.slice(0, 200)})`);
      for (const l of group) if (!done.has(l.id)) failed.push({ id: l.id, error: err.message.slice(0, 300) });
      log(`failed ${ids}: ${err.message.slice(0, 300)}`);
      if (++failRun >= (o.maxFail ?? 3)) return finish("stopped", `${failRun} failures in a row`);
      continue;
    }
    appendFileSync(logFile, `${pacificDay()}\t${new Date().toISOString()}\t${ids}\t${outcome}\n`);
    rmSync(partDir, { recursive: true, force: true });
  }
  return failed.length ? finish("failed", `${failed.length} line(s) failed`) : finish("done");
}

if (import.meta.main) {
  const { flags } = parseArgs(Bun.argv.slice(2), ["no-adopt", "status"]);
  const linesPath = str(flags.lines), cache = str(flags.cache);
  const cmd = str(flags.cmd), batchCmd = str(flags["batch-cmd"]);
  if (!linesPath || !cache || (!flags.status && !cmd === !batchCmd)) {
    console.error("usage: bun tts-batch.ts --lines lines.json --cache voice/ (--cmd '<tpl {text_file} {out}>' | --batch-cmd '<tpl {lines_file} {out_dir}>') [--status] (see the top of this file)");
    process.exit(2);
  }
  const raw = JSON.parse(readFileSync(linesPath, "utf8"));
  const lines = (Array.isArray(raw) ? raw : raw.lines) as TtsLine[];
  if (!Array.isArray(lines)) {
    console.error(`${linesPath}: expected [{id, text}] or {lines: [...]}`);
    process.exit(2);
  }
  const ext = str(flags.ext) ?? "wav";
  const keyFields = str(flags["key-fields"])?.split(",") ?? DEFAULT_KEY_FIELDS;
  if (flags.status) {
    const dir = resolve(cache);
    const manifestFile = join(dir, "tts-cache.json");
    const manifest: Manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, "utf8")) : {};
    const s = cacheState(lines.filter((l) => spokenText(l)), manifest, (id) => existsSync(join(dir, `${id}.${ext}`)), { keyFields, adopt: !flags["no-adopt"] });
    console.log(`${s.cached.length} cached, ${s.adopted.length} on disk without a record, ${s.todo.length} to voice${s.todo.length ? `: ${s.todo.map((l) => l.id).join(" ")}` : ""}`);
    process.exit(0);
  }
  stopChildOnExit();
  const vars = (l: TtsLine) => {
    const v: Record<string, string | number> = {};
    for (const [k, val] of Object.entries(l)) if (typeof val === "string" || typeof val === "number") v[k] = val;
    return v;
  };
  const fill = (tpl: string, v: Record<string, string | number>) => {
    const { cmd: line, unknown } = fillTemplate(tpl, v);
    if (unknown.length) throw new Error(`unknown token(s) in the command: ${unknown.map((u) => `{${u}}`).join(" ")}`);
    return line;
  };
  const run = async (line: string) => {
    const r = await runShell(line, { capture: true });
    if (isQuota(r.code, r.output)) throw new QuotaError(`exit ${r.code}: ${r.output.trim().split("\n").slice(-2).join(" ")}`);
    if (r.code !== 0) throw new Error(`exit ${r.code}: ${r.output.trim().split("\n").slice(-2).join(" ")}`);
  };
  const groupFields = str(flags.group)?.split(",");
  try {
    const r = await ttsBatch({
      lines,
      cacheDir: cache,
      ext,
      keyFields,
      adopt: !flags["no-adopt"],
      batch: num(flags.batch, 20),
      pauseSec: num(flags.pause, 0),
      maxRequests: flags["max-requests"] !== undefined ? num(flags["max-requests"], 0) : undefined,
      maxFail: num(flags["max-fail"], 3),
      perRequest: num(flags["per-request"], 16),
      only: str(flags.only)?.split(",").map((s) => s.trim()).filter(Boolean),
      group: groupFields ? (l) => groupFields.map((f) => String(l[f] ?? "")).join("|") : undefined,
      synth: cmd
        ? async (l, out) => {
            const textFile = out.replace(/\.[^./]+$/, ".txt");
            writeFileSync(textFile, spokenText(l) + "\n");
            await run(fill(cmd, { ...vars(l), text: spokenText(l), text_file: textFile, out, id: l.id }));
          }
        : undefined,
      synthMany: batchCmd
        ? async (ls, outDir) => {
            const linesFile = join(outDir, "lines.json");
            writeFileSync(linesFile, JSON.stringify(ls.map((l) => ({ ...l, text: spokenText(l) })), null, 1) + "\n");
            await run(fill(batchCmd, { lines_file: linesFile, out_dir: outDir, count: ls.length, ext }));
          }
        : undefined,
    });
    if (r.status === "stopped") process.exit(EXIT_RESUME);
    if (r.status === "failed") {
      for (const f of r.failed) console.error(`failed ${f.id}: ${f.error}`);
      process.exit(1);
    }
  } catch (e) {
    console.error(`tts-batch: ${(e as Error).message}`);
    process.exit(1);
  }
}
