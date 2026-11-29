// Narration placement:  bun cinema3d/voice.ts <storyboard.json> --take=<take.wav> [--python=../.venv/bin/python] [--align=tools/align.py] [--model=small]
// The take is ONE TTS request for all narration lines (the channel project's tools/tts.ts, AGENTS.md 10.3 and 7.7:
// text = the lines' `tts` joined with new lines, style = narration.style), or the human's own recording of the same text.
// Python: --python, else .venv/bin/python here, else the channel project's ../.venv/bin/python (AGENTS.md 4.7), else python3.
// 1. trims the ends of the take; 2. aligns the script lines to it with whisper (tools/align.py, AGENTS.md 10.4) and
// prints whisper's transcript, so every number and name can be checked against the script; 3. cuts every line out,
// caps its inner pauses at 0.12 s and places it on its beat (`at`) or 0.16 s after the previous line, speeding the
// whole take up pitch-kept (1.0 to 1.2x) only as far as needed to end 0.5 s before the clip ends (a line's `keep` cuts
// its cleaned audio after that many seconds: a misread last word goes without a new request); 4. levels to -16 LUFS.
// Writes out/cinema3d/<id>/audio/{take.wav,vo.wav,align.json} and public/cinema3d/<id>/vo.json (line start/end: the
// captions, labels with "@line" times and the sound bed follow it).
import { existsSync, mkdirSync } from "node:fs";
import { dataDir, type VoTiming } from "./board";
import { ROOT, flag, loadBoard, outDir, run, seconds } from "./lib";

const b = await loadBoard(Bun.argv[2]);
const takeIn = flag("take");
if (!takeIn || !existsSync(takeIn)) throw new Error("--take=<take.wav> is required (one TTS take of all lines, the channel project's tools/tts.ts)");
const venv = [ROOT + ".venv/bin/python", ROOT + "../.venv/bin/python"].find((p) => existsSync(p));
const python = flag("python", venv ?? "python3")!;
const align = flag("align", ROOT + "tools/align.py")!;
const DIR = `${outDir(b.id)}audio/`;
mkdirSync(DIR, { recursive: true });
const LINES = b.narration.lines;
const SECONDS = b.seconds;

const take = DIR + "take.wav";
run(["ffmpeg", "-y", "-v", "error", "-i", takeIn, "-af", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse", "-ar", "48000", "-ac", "1", take]);
await Bun.write(DIR + "lines.json", JSON.stringify(LINES.map((l) => l.tts)));
console.log(run([python, align, take, DIR + "lines.json", DIR + "align.json", b.narration.lang ?? "th", flag("model", "small")!]).trim());
const al = (await Bun.file(DIR + "align.json").json()) as { lines: { start: number; end: number }[]; matched?: number; transcript?: string };
console.log(`whisper heard: ${al.transcript ?? "(no transcript in align.json)"}\ncheck every number and name above against the script before going on`);

const takeS = seconds(take);
const GAP = 0.16;
function place(tempo: number) {
  const out: { id: string; clip: string; at: number; dur: number }[] = [];
  let end = 0;
  LINES.forEach((l, i) => {
    const a = al.lines[i];
    const s0 = Math.max(0, a.start - 0.04), s1 = Math.min(takeS, a.end + 0.1);
    const clip = `${DIR}${l.id}.wav`;
    run(["ffmpeg", "-y", "-v", "error", "-i", take, "-af",
      `atrim=${s0.toFixed(3)}:${s1.toFixed(3)},asetpts=N/SR/TB,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06,areverse,silenceremove=stop_periods=-1:stop_duration=0.16:stop_silence=0.12:stop_threshold=-42dB,afade=t=in:d=0.015${l.keep ? `,atrim=0:${l.keep.toFixed(3)},afade=t=out:st=${(l.keep - 0.06).toFixed(3)}:d=0.06` : ""},atempo=${tempo.toFixed(3)}`,
      "-ar", "48000", "-ac", "1", clip]);
    const dur = seconds(clip);
    const at = Math.max(l.at, i ? end + GAP : l.at);
    out.push({ id: l.id, clip, at, dur });
    end = at + dur;
  });
  return { out, end };
}
let tempo = 1.0;
let placed = place(tempo);
for (let k = 0; k < 6 && placed.end > SECONDS - 0.5 && tempo < 1.2; k++) {
  tempo = Math.min(1.2, (tempo * (placed.end - LINES[0].at)) / (SECONDS - 0.55 - LINES[0].at));
  placed = place(tempo);
}
if (placed.end > SECONDS - 0.2) console.warn(`warning: the voice ends at ${placed.end.toFixed(2)} s of ${SECONDS}: shorten the text or lengthen the clip`);
const timing: VoTiming = { lines: placed.out.map((p) => ({ id: p.id, start: +p.at.toFixed(3), end: +(p.at + p.dur).toFixed(3) })), tempo: [+tempo.toFixed(3)], seconds: SECONDS };
for (const p of placed.out) console.log(`${p.id}: ${p.at.toFixed(2)}-${(p.at + p.dur).toFixed(2)} s (${p.dur.toFixed(2)} s at tempo ${tempo.toFixed(3)})`);
const inputs = placed.out.flatMap((p) => ["-i", p.clip]);
const delays = placed.out.map((p, i) => `[${i}:a]adelay=${Math.round(p.at * 1000)}|${Math.round(p.at * 1000)}[d${i}]`).join(";");
run([
  "ffmpeg", "-y", "-v", "error", ...inputs,
  "-filter_complex", `${delays};${placed.out.map((_, i) => `[d${i}]`).join("")}amix=inputs=${placed.out.length}:normalize=0,apad=whole_dur=${SECONDS},atrim=0:${SECONDS},loudnorm=I=-16:TP=-2:LRA=9,aresample=48000[o]`,
  "-map", "[o]", "-ar", "48000", "-ac", "1", DIR + "vo.wav",
]);
mkdirSync(`${ROOT}public/${dataDir(b.id)}`, { recursive: true });
await Bun.write(`${ROOT}public/${dataDir(b.id)}vo.json`, JSON.stringify(timing));
const chars = LINES.reduce((s, l) => s + l.tts.replace(/\s/g, "").length, 0);
console.log(`take ${takeS.toFixed(2)} s; voice ends at ${placed.end.toFixed(2)} s (${(chars / placed.out.reduce((s, p) => s + p.dur, 0)).toFixed(1)} chars/s); whisper matched ${al.matched ?? "?"}`);
