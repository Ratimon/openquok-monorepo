// m57 cheap long renders. A 50-minute listen-while-working episode is mostly still paper: the ink moves for a second
// or two, then the frame holds while the narrator talks. The m57 kit only animates inside declared windows, so a
// still frame between two windows is identical to every other frame of that hold. This planner turns the windows into
// a compressed timeline (every motion frame + ONE frame per hold) and the per-frame hold lengths that rebuild real
// time with ffmpeg's concat demuxer. tools/m57-long.ts renders the plan; a "hold audit" there renders the first and
// last frame of each hold at full time and checks that they are byte-identical, so a forgotten window shows up.
// Pure TS (no React), imported by the Remotion entry src/kit/m57-entry.tsx and by the CLI.

export type Win = [a: number, b: number];

/** Union of windows (seconds), each padded by `pad` and clamped to [0, total]. */
export function mergeWins(wins: Win[], total: number, pad: number): Win[] {
  const s = wins.map(([a, b]) => [Math.max(0, a - pad), Math.min(total, b + pad)] as Win).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const out: Win[] = [];
  for (const w of s) {
    const last = out[out.length - 1];
    if (last && w[0] <= last[1]) last[1] = Math.max(last[1], w[1]);
    else out.push([...w] as Win);
  }
  return out;
}

export type CheapPlan = {
  fps: number;
  /** Scene length in frames. */
  sceneFrames: number;
  /** Scene frame shown at each compressed frame. */
  frames: number[];
  /** Scene frames each compressed frame stands for (1 for motion, the run length for a hold). */
  hold: number[];
  /** TimeWarp anchors [compressed second, scene second] (core.ts warpTime is piecewise linear). */
  anchors: [number, number][];
  /** Holds as [first scene frame, last scene frame] (for the audit). */
  holds: [number, number][];
};

/**
 * Plan a compressed render. A frame is "motion" when its time is inside a window padded by 1.5 frames; each run of
 * non-motion frames becomes one rendered frame that is held for the length of the run.
 */
export function planCheap(wins: Win[], seconds: number, fps = 30): CheapPlan {
  const N = Math.round(seconds * fps);
  const merged = mergeWins(wins, seconds, 1.5 / fps);
  const moving = new Uint8Array(N);
  for (const [a, b] of merged) for (let f = Math.max(0, Math.floor(a * fps)); f <= Math.min(N - 1, Math.ceil(b * fps)); f++) moving[f] = 1;
  const frames: number[] = [], hold: number[] = [], holds: [number, number][] = [];
  for (let f = 0; f < N; f++) {
    if (moving[f] || f === 0 || moving[f - 1]) {
      frames.push(f);
      hold.push(1);
      if (!moving[f]) holds.push([f, f]);
    } else {
      hold[hold.length - 1]++;
      holds[holds.length - 1][1] = f;
    }
  }
  // anchors only where the compressed -> scene mapping changes slope
  const anchors: [number, number][] = [];
  for (let i = 0; i < frames.length; i++) {
    const brokeIn = i === 0 || frames[i] - frames[i - 1] !== 1;
    const breaksOut = i === frames.length - 1 || frames[i + 1] - frames[i] !== 1;
    if (brokeIn || breaksOut) anchors.push([i / fps, frames[i] / fps]);
  }
  return { fps, sceneFrames: N, frames, hold, anchors, holds: holds.filter(([a, b]) => b > a) };
}

/** SubRip captions (for YouTube CC on long episodes, where burned-in captions would cost motion frames). */
export function srt(caps: { a: number; b: number; text: string }[]) {
  const ts = (s: number) => {
    const ms = Math.round(s * 1000);
    const hh = Math.floor(ms / 3600000), mm = Math.floor((ms % 3600000) / 60000), ss = Math.floor((ms % 60000) / 1000);
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
  };
  return caps.map((c, i) => `${i + 1}\n${ts(c.a)} --> ${ts(c.b)}\n${c.text}\n`).join("\n");
}

/** mm:ss (or h:mm:ss) for chapter starts. */
export function clock(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return (h ? `${h}:${String(m).padStart(2, "0")}` : String(m).padStart(2, "0")) + ":" + String(sec).padStart(2, "0");
}
