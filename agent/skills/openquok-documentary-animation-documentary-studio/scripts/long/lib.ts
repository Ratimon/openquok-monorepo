// lib.ts: the small shared parts of the long-video helpers (render-chunks.ts, tts-batch.ts, chapters.ts, loud.ts):
// command templates, running a command as its own process group, ffmpeg/ffprobe lookup, free memory and disk,
// argument parsing and time formatting. No kit-specific code here.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, statfsSync } from "node:fs";
import { freemem, platform } from "node:os";
import { dirname, join, resolve } from "node:path";

export const IS_WIN = platform() === "win32";

/** Exit code for "stopped cleanly, rerun the same command later to continue" (quota, memory, disk, request cap). */
export const EXIT_RESUME = 75;

/** Quote one value for the shell that runs templates (sh on macOS/Linux, cmd.exe on Windows). */
export function quote(value: string): string {
  if (IS_WIN) return `"${value.replace(/"/g, '""')}"`;
  if (/^[A-Za-z0-9_@%+=:,./-]+$/.test(value)) return value;
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

/**
 * Fills {name} tokens of a command template. Numbers go in as they are, strings shell-quoted (so never put quotes
 * around a token yourself). Text that is not a {identifier} (JSON props such as {"beat":"x"}) stays untouched.
 * Unknown identifiers stay as written and are returned in `unknown` so the caller can warn about typos.
 */
export function fillTemplate(tpl: string, vars: Record<string, string | number | undefined>): { cmd: string; unknown: string[] } {
  const unknown: string[] = [];
  const cmd = tpl.replace(/\{([a-z_][a-z0-9_]*)\}/gi, (whole, name: string) => {
    const v = vars[name];
    if (v === undefined) {
      unknown.push(name);
      return whole;
    }
    return typeof v === "number" ? String(v) : quote(v);
  });
  return { cmd, unknown };
}

/** Prefix (for example a lock script) put in front of a shell command so the whole command line runs inside it. */
export function wrapCommand(cmd: string, wrap?: string): string {
  if (!wrap) return cmd;
  return IS_WIN ? `${wrap} cmd /d /s /c ${quote(cmd)}` : `${wrap} sh -c ${quote(cmd)}`;
}

export interface RunResult { code: number; signal: string | null; output: string; timedOut: boolean }

let running: number | null = null;

/** Stops a command started by runShell together with everything it started (its process group). */
export function killTree(pid: number) {
  // pid is the leader of a group started by runShell (detached), so -pid reaches every process it started
  if (IS_WIN) {
    spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" });
    return;
  }
  try {
    process.kill(-pid, "SIGTERM");
  } catch {}
  setTimeout(() => {
    try {
      process.kill(-pid, "SIGKILL");
    } catch {}
  }, 3000).unref();
}

/**
 * Runs a shell command line in its own process group. Output is shown live; with `capture` the last 64 KB of
 * stdout+stderr are also returned (tts-batch reads HTTP 402/429 from there). `timeoutSec` > 0 stops the whole tree.
 * `onStart` gets the group's pid (render-chunks records it so a later run can stop a render orphaned by a crash).
 */
export function runShell(cmd: string, opts: { capture?: boolean; timeoutSec?: number; cwd?: string; quiet?: boolean; onStart?: (pid: number) => void } = {}): Promise<RunResult> {
  let done!: (r: RunResult) => void;
  const promise = new Promise<RunResult>((resolve) => {
    done = resolve;
  });
  const child = IS_WIN
    ? spawn("cmd.exe", ["/d", "/s", "/c", `"${cmd}"`], { cwd: opts.cwd, stdio: ["ignore", "pipe", "pipe"], windowsVerbatimArguments: true })
    : spawn("/bin/sh", ["-c", cmd], { cwd: opts.cwd, stdio: ["ignore", "pipe", "pipe"], detached: true });
  running = child.pid ?? null;
  if (running) opts.onStart?.(running);
  let output = "";
  let timedOut = false;
  const keep = (buf: Buffer, sink: NodeJS.WriteStream) => {
    if (!opts.quiet) sink.write(buf);
    if (opts.capture) output = (output + buf.toString("utf8")).slice(-65536);
  };
  child.stdout!.on("data", (b: Buffer) => keep(b, process.stdout));
  child.stderr!.on("data", (b: Buffer) => keep(b, process.stderr));
  const timer = opts.timeoutSec && opts.timeoutSec > 0
    ? setTimeout(() => {
        timedOut = true;
        killTree(child.pid!);
      }, opts.timeoutSec * 1000)
    : null;
  const finish = (r: RunResult) => {
    if (timer) clearTimeout(timer);
    running = null;
    done(r);
  };
  child.on("close", (code, signal) => finish({ code: code ?? (signal ? 128 : 1), signal, output, timedOut }));
  child.on("error", (e) => finish({ code: 127, signal: null, output: String(e), timedOut }));
  return promise;
}

/**
 * Ctrl-C / kill of the helper also stops the command it is running (its whole process group), then runs `cleanup`
 * (for example removing a half-written chunk) and exits 130 / 143.
 */
export function stopChildOnExit(cleanup?: () => void) {
  for (const [sig, code] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129]] as const) {
    process.on(sig, () => {
      if (running) killTree(running);
      cleanup?.();
      process.exit(code);
    });
  }
}

/** Finds a binary for ffmpeg/ffprobe: $FFMPEG / $FFPROBE, then PATH, then the project's Remotion copy (remotion ffmpeg). */
export function mediaTool(name: "ffmpeg" | "ffprobe"): string[] {
  const env = process.env[name.toUpperCase()];
  if (env && existsSync(env)) return [env];
  const onPath = Bun.which(name);
  if (onPath) return [onPath];
  for (let d = resolve(process.cwd()); ; d = dirname(d)) {
    const bin = join(d, "node_modules", ".bin", IS_WIN ? "remotion.exe" : "remotion");
    const cmdBin = join(d, "node_modules", ".bin", "remotion.cmd");
    if (existsSync(bin)) return [bin, name];
    if (IS_WIN && existsSync(cmdBin)) return [cmdBin, name];
    if (dirname(d) === d) break;
  }
  throw new Error(`${name} not found: install ffmpeg (AGENTS.md install step), or run from a Remotion project, or set ${name.toUpperCase()}=/path/to/${name}`);
}

/** Runs ffmpeg/ffprobe synchronously; throws with the tail of stderr on failure. */
export function media(name: "ffmpeg" | "ffprobe", args: string[]): { stdout: string; stderr: string } {
  const [bin, ...pre] = mediaTool(name);
  const extra = name === "ffmpeg" ? ["-hide_banner", "-nostdin"] : [];
  const r = spawnSync(bin, [...pre, ...extra, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${name} failed (${r.status}): ${(r.stderr || String(r.error ?? "")).trim().split("\n").slice(-6).join("\n")}`);
  return { stdout: r.stdout, stderr: r.stderr };
}

/**
 * ffprobe as JSON. Never the csv writer: a stream carrying side data (rotation, an ICC profile) adds an empty column,
 * so csv prints "575," instead of "575".
 */
function probe(file: string, args: string[]): { streams?: Record<string, string | number>[]; format?: Record<string, string> } | null {
  try {
    return JSON.parse(media("ffprobe", ["-v", "error", ...args, "-of", "json", file]).stdout);
  } catch {
    return null;
  }
}

/** Exact number of video frames (packets) in a file, or null when the file is unreadable. */
export function videoFrames(file: string): number | null {
  const n = Number(probe(file, ["-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets"])?.streams?.[0]?.nb_read_packets);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Duration in seconds of a media file (container duration), or null. */
export function mediaSeconds(file: string): number | null {
  const s = Number(probe(file, ["-show_entries", "format=duration"])?.format?.duration);
  return Number.isFinite(s) && s > 0 ? s : null;
}

export function hasAudio(file: string): boolean {
  return (probe(file, ["-select_streams", "a", "-show_entries", "stream=index"])?.streams?.length ?? 0) > 0;
}

/** Memory a new job can use, in GB: macOS free + inactive + speculative pages, Linux MemAvailable, else os.freemem(). */
export function availableRamGB(): number {
  try {
    if (platform() === "darwin") {
      const out = spawnSync("vm_stat", { encoding: "utf8" }).stdout;
      const page = Number(/page size of (\d+)/.exec(out)?.[1] ?? 4096);
      const pages = (k: string) => Number(new RegExp(`Pages ${k}:\\s+(\\d+)`).exec(out)?.[1] ?? 0);
      return ((pages("free") + pages("inactive") + pages("speculative")) * page) / 2 ** 30;
    }
    if (platform() === "linux") {
      const kb = Number(/MemAvailable:\s+(\d+)/.exec(readFileSync("/proc/meminfo", "utf8"))?.[1]);
      if (kb) return kb / 2 ** 20;
    }
  } catch {}
  return freemem() / 2 ** 30;
}

/** Free disk space in GB on the volume holding `path`. */
export function freeDiskGB(path: string): number {
  const s = statfsSync(path);
  return (Number(s.bavail) * Number(s.bsize)) / 2 ** 30;
}

/** Minimal flag parser: --name value, --name=value, bare --flag = true; everything else is positional. */
export function parseArgs(argv: string[], booleans: string[] = []): { flags: Record<string, string | true>; rest: string[] } {
  const flags: Record<string, string | true> = {};
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) {
      rest.push(a);
      continue;
    }
    const eq = a.indexOf("=");
    if (eq > 0) flags[a.slice(2, eq)] = a.slice(eq + 1);
    else if (booleans.includes(a.slice(2)) || i + 1 >= argv.length || argv[i + 1].startsWith("--")) flags[a.slice(2)] = true;
    else flags[a.slice(2)] = argv[++i];
  }
  return { flags, rest };
}

export const num = (v: string | true | undefined, fallback: number): number => {
  if (v === undefined || v === true) return fallback;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`not a number: ${v}`);
  return n;
};

export const str = (v: string | true | undefined): string | undefined => (typeof v === "string" ? v : undefined);

/** 83.4 -> "01:23" (under an hour) or "1:01:23"; `forceHours` keeps one style through a whole list. */
export function clock(sec: number, forceHours = false): string {
  const s = Math.max(0, Math.floor(sec + 1e-6));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h > 0 || forceHours ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`;
}

/** Seconds as an SRT time stamp 00:01:23,450. */
export function srtTime(sec: number): string {
  const ms = Math.max(0, Math.round(sec * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor((ms % 3600000) / 60000))}:${p(Math.floor((ms % 60000) / 1000))},${p(ms % 1000, 3)}`;
}

/** "1:23", "01:02:03", "83.5" or a number -> seconds. */
export function parseTime(v: string | number): number {
  if (typeof v === "number") return v;
  const t = v.trim();
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  const parts = t.split(":").map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n))) throw new Error(`bad time: ${v}`);
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}
