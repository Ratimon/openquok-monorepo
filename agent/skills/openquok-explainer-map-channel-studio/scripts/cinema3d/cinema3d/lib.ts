// Shared by the cinema3d CLIs (Bun only): storyboard loading, project paths, ffmpeg, the Remotion bundle and the
// idle gate for machines that run other renders.
import { bundle } from "@remotion/bundler";
import { validate, type Storyboard } from "./board";

export const ROOT = process.cwd() + "/";
export const outDir = (id: string) => `${ROOT}out/cinema3d/${id}/`;

export async function loadBoard(file: string | undefined): Promise<Storyboard> {
  if (!file) throw new Error("give the storyboard JSON as the first argument");
  return validate((await Bun.file(file).json()) as Storyboard);
}

/** Runs a command, throws with its stderr tail on failure, returns stdout. */
export function run(cmd: string[]) {
  const r = Bun.spawnSync(cmd, { stdout: "pipe", stderr: "pipe" });
  if (r.exitCode !== 0) throw new Error(`${cmd[0]} ${cmd.slice(1, 4).join(" ")}...: ${r.stderr.toString().slice(-800)}`);
  return r.stdout.toString();
}
export const ffmpeg = (args: string[]) => run(["ffmpeg", "-nostdin", "-v", "error", "-y", ...args]);
export const seconds = (f: string) => Number(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).trim());

export const makeBundle = () => bundle({ entryPoint: ROOT + "src/index.ts", publicDir: ROOT + "public" });

/** `--name=value` flag of the command line. */
export const flag = (name: string, fallback?: string) => Bun.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;

/** Blocks while another heavy render runs on this machine: a Blender process, or a Chrome/Chromium headless shell
 *  (Remotion's renderer) outside this process tree, whose process tree uses at least 15 % CPU. Idle = three samples
 *  10 s apart with no such busy tree. `--wait-pid=<pid>` also waits until that process has exited. */
export async function waitIdle(note: string) {
  const waitPid = Number(flag("wait-pid", "0"));
  let told = false;
  let quiet = 0;
  const t0 = performance.now();
  for (;;) {
    const rows = Bun.spawnSync(["ps", "-axo", "pid=,ppid=,%cpu=,comm="])
      .stdout.toString()
      .split("\n")
      .map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+([\d.]+)\s+(.*)$/))
      .filter((m): m is RegExpMatchArray => !!m)
      .map(([, pid, ppid, cpu, comm]) => ({ pid: Number(pid), ppid: Number(ppid), cpu: Number(cpu), comm }));
    const kids = new Map<number, number[]>();
    for (const r of rows) kids.set(r.ppid, [...(kids.get(r.ppid) ?? []), r.pid]);
    const cpuOf = new Map(rows.map((r) => [r.pid, r.cpu]));
    const treeCpu = (pid: number): number => (cpuOf.get(pid) ?? 0) + (kids.get(pid) ?? []).reduce((a, k) => a + treeCpu(k), 0);
    const mine = new Set<number>();
    const addTree = (pid: number) => {
      mine.add(pid);
      for (const k of kids.get(pid) ?? []) addTree(k);
    };
    addTree(process.pid);
    const busy = rows
      .filter((r) => !mine.has(r.pid) && /(^|\/)(blender|chrome-headless-shell|Chromium|Google Chrome for Testing)$/i.test(r.comm))
      .filter((r) => treeCpu(r.pid) >= 15)
      .map((r) => r.pid);
    const pidAlive = waitPid > 0 && rows.some((r) => r.pid === waitPid);
    if (!busy.length && !pidAlive) {
      if (++quiet >= 3) {
        if (told) console.log(`${note}: machine idle after ${((performance.now() - t0) / 1000).toFixed(0)} s, starting`);
        return (performance.now() - t0) / 1000;
      }
      await Bun.sleep(10_000);
      continue;
    }
    quiet = 0;
    if (!told) console.log(`${note}: another render is running (${pidAlive ? `pid ${waitPid}` : `pid ${busy.join(",")}`}), waiting`);
    told = true;
    await Bun.sleep(15_000);
  }
}
