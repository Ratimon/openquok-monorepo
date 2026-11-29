// Sound bed and mix, all synthesised here (no samples, so nothing to license):
//   bun cinema3d/audio.ts <storyboard.json>          (after voice.ts; without a voice it mixes the bed alone)
// - wind at altitude over the opening, fading as the camera comes down
// - sea: brown-noise swell with surges and spray, rising toward the low pass
// - sound.oars: the strokes of many rowed ships (splash + thole knock, about 1.8 s stroke)
// - sound.engines: the low rumble of steam ships under way
// - sound.guns: a distant boom (thump + rolling tail) on every `fire` time of the unit groups, spray on splash fx
// - sound.drone: "minor" (D, A, D + a minor third from line 3), "open" (no third), or "none"; soft drum hits on the
//   narration line starts
// Beds duck about 6 dB under the narration (envelope of vo.wav). Two-pass loudnorm: -14 LUFS integrated, -1.5 dBTP.
// Writes out/cinema3d/<id>/audio/{music,sfx,mix}.wav (48 kHz stereo).
import { existsSync } from "node:fs";
import { dataDir, when, type VoTiming } from "./board";
import { ROOT, loadBoard, outDir } from "./lib";

const b = await loadBoard(Bun.argv[2]);
const SR = 48000;
const SECONDS = b.seconds;
const N = Math.round(SR * SECONDS);
const DIR = `${outDir(b.id)}audio/`;
const voFile = `${ROOT}public/${dataDir(b.id)}vo.json`;
const vo = existsSync(voFile) ? ((await Bun.file(voFile).json()) as VoTiming) : null;
const beat = (i: number) => vo?.lines[i]?.start ?? b.narration.lines[i]?.at ?? 0;
const snd = { oars: false, engines: false, guns: false, drone: "minor" as const, ...b.sound };

let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * 2 - 1;
const smooth = (a: number, c: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (c - a)));
  return k * k * (3 - 2 * k);
};
const onePoleLP = (x: Float32Array, hz: number) => {
  const a = Math.exp((-2 * Math.PI * hz) / SR);
  let y = 0;
  for (let i = 0; i < x.length; i++) x[i] = y = (1 - a) * x[i] + a * y;
  return x;
};
const onePoleHP = (x: Float32Array, hz: number) => {
  const a = Math.exp((-2 * Math.PI * hz) / SR);
  let y = 0, px = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    y = a * (y + v - px);
    px = v;
    x[i] = y;
  }
  return x;
};
/** RBJ band-pass biquad, in place. */
function bandPass(x: Float32Array, hz: number, q: number) {
  const w = (2 * Math.PI * hz) / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w);
  const b0 = al, b2 = -al, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const y = (b0 * v + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}
const noise = (n: number) => Float32Array.from({ length: n }, () => rnd());
const brown = (n: number) => {
  const o = new Float32Array(n);
  let v = 0;
  for (let i = 0; i < n; i++) o[i] = v = (v + 0.02 * rnd()) * 0.998;
  return o;
};
type Stereo = [Float32Array, Float32Array];
const stereo = (): Stereo => [new Float32Array(N), new Float32Array(N)];
/** Adds a mono signal into a stereo bus at sample offset `at`, with gain and pan (-1 left .. 1 right). */
function add(bus: Stereo, sig: Float32Array, at: number, gain: number, pan = 0) {
  const l = gain * Math.cos(((pan + 1) * Math.PI) / 4), r = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < sig.length; i++) {
    const k = at + i;
    if (k < 0 || k >= N) continue;
    bus[0][k] += sig[i] * l;
    bus[1][k] += sig[i] * r;
  }
}
// the camera comes down from altitude: the first key whose distance is under 30 km marks "near the water"
const down = b.camera.find((k) => k.dist < 30)?.t ?? SECONDS * 0.5;

// ---------------------------------------------------------------- effects
const sfx = stereo();
for (const [ch, s] of [[0, 1], [1, 2]] as const) {
  seed = 777 * s;
  const w = onePoleLP(onePoleLP(noise(N), 520), 900);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    sfx[ch][i] += w[i] * 1.6 * (0.6 + 0.4 * Math.sin(t * 0.9 + s)) * (1 - smooth(down * 0.6, down * 1.1, t)) * smooth(0, 0.6, t);
  }
}
for (const ch of [0, 1]) {
  seed = 31 + ch;
  const body = onePoleLP(brown(N), 700);
  const spray = onePoleHP(noise(N), 2500);
  const surge = new Float32Array(N);
  for (let w = 0; w < Math.ceil(SECONDS / 2); w++) {
    const c = 3 + w * 1.9 + rnd() * 0.6;
    for (let i = 0; i < N; i++) {
      const d = i / SR - c;
      if (d > -1.2 && d < 2.5) surge[i] += Math.exp(-((d / (d < 0 ? 0.7 : 1.1)) ** 2));
    }
  }
  for (let i = 0; i < N; i++) {
    const lvl = 0.15 + 0.85 * smooth(down * 0.5, down * 1.4, i / SR);
    sfx[ch][i] += (body[i] * 6 * (0.55 + 0.45 * surge[i]) + spray[i] * 0.05 * surge[i]) * lvl;
  }
}
const splash = (len: number, hz: number) => {
  const s = bandPass(noise(Math.round(len * SR)), hz, 0.8);
  for (let i = 0; i < s.length; i++) s[i] *= Math.exp(-i / SR / (len * 0.28)) * Math.min(1, i / (0.004 * SR));
  return s;
};
if (snd.oars) {
  const knock = (hz: number) => Float32Array.from({ length: Math.round(0.06 * SR) }, (_, i) => Math.sin((2 * Math.PI * hz * i) / SR) * Math.exp(-i / (0.012 * SR)));
  for (let k = 0; k < 360; k++) {
    const ph = (rnd() * 0.5 + 0.5) * 1.8;
    const dist = 0.25 + Math.abs(rnd());
    const pan = rnd() * 0.8;
    for (let t = ph; t < SECONDS; t += 1.8 + rnd() * 0.05) {
      const lvl = smooth(down, down + 4, t) * (0.08 / dist);
      if (lvl < 0.003) continue;
      add(sfx, splash(0.22, 700 + 900 * Math.abs(rnd())), Math.round((t + rnd() * 0.12) * SR), lvl, pan);
      add(sfx, knock(160 + 60 * rnd()), Math.round((t - 0.35) * SR), lvl * 0.35, pan);
    }
  }
}
if (snd.engines) {
  // steam ships under way: a low beat of the engines and the hiss of the bow wave, rising near the water
  for (const ch of [0, 1]) {
    seed = 91 + ch;
    const rumble = onePoleLP(onePoleLP(brown(N), 140), 180);
    for (let i = 0; i < N; i++) {
      const t = i / SR;
      const beatAm = 0.75 + 0.25 * Math.sin(2 * Math.PI * 2.1 * t + ch);
      sfx[ch][i] += rumble[i] * 9 * beatAm * smooth(down * 0.7, down + 3, t);
    }
  }
}
if (snd.guns) {
  // distant gunfire: a pitched thump with a falling pitch, a noise crack and a long rolling tail
  const boom = (hz: number, len: number) => {
    const o = new Float32Array(Math.round(len * SR));
    const tail = onePoleLP(brown(o.length), 220);
    let ph = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * hz * (1 + 1.2 * Math.exp(-t / 0.05))) / SR;
      o[i] = Math.sin(ph) * Math.exp(-t / 0.35) + rnd() * 0.5 * Math.exp(-t / 0.03) + tail[i] * 18 * Math.exp(-t / (len * 0.35)) * Math.min(1, t / 0.08);
    }
    return o;
  };
  for (const g of b.units)
    for (const fw of g.fire ?? []) {
      const t = when(fw, b, vo);
      add(sfx, boom(42 + 10 * Math.abs(rnd()), 3.2), Math.round((t + 0.15) * SR), 0.9, rnd() * 0.5);
    }
  for (const fx of b.fx ?? []) if (fx.kind === "splash") for (const tw of fx.times) add(sfx, splash(0.9, 500), Math.round((when(tw, b, vo) + 0.2) * SR), 0.25, rnd() * 0.6);
}

// ---------------------------------------------------------------- music
const music = stereo();
if (snd.drone !== "none") {
  const voices: [number, number, number][] = [[73.42, 0.0, 0.5], [110.0, 0.0, 0.32], [146.83, 1.0, 0.22], [220.0, beat(3), 0.14]];
  if (snd.drone === "minor") voices.push([174.61, beat(2), 0.2]);
  for (const [hz, t0, amp] of voices)
    for (const [ch, det] of [[0, 0.997], [1, 1.003]] as const)
      for (let i = Math.round(t0 * SR); i < N; i++) {
        const t = i / SR;
        let v = 0;
        for (let h = 1; h <= 7; h++) v += Math.sin(2 * Math.PI * hz * det * h * t + h) / (h * h * 0.8 + 0.2);
        const env = smooth(t0, t0 + 2.5, t) * (0.75 + 0.25 * Math.sin(t * 0.7 + hz)) * (1 - smooth(SECONDS - 0.4, SECONDS, t) * 0.6);
        music[ch][i] += v * amp * 0.05 * env;
      }
  const drum = (hz: number, len: number) => {
    const o = new Float32Array(Math.round(len * SR));
    let ph = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * hz * (1 + 0.6 * Math.exp(-t / 0.03))) / SR;
      o[i] = Math.sin(ph) * Math.exp(-t / (len * 0.3)) + rnd() * 0.25 * Math.exp(-t / 0.02);
    }
    return o;
  };
  add(music, drum(55, 2.6), 0, 0.5);
  for (let i = 1; i < b.narration.lines.length; i++) add(music, drum(62, 1.8), Math.round((beat(i) - 0.08) * SR), 0.28, i % 2 ? -0.15 : 0.15);
  if (snd.oars) for (let t = beat(2); t < SECONDS - 0.2; t += 0.9) add(music, drum(48, 0.9), Math.round(t * SR), 0.08 + 0.2 * smooth(beat(2), SECONDS - 0.5, t), 0);
  add(music, drum(50, 3.0), Math.round((SECONDS - 0.55) * SR), 0.4);
}

// ---------------------------------------------------------------- duck under the narration and mix
const voPath = DIR + "vo.wav";
const voice = new Float32Array(N);
if (existsSync(voPath)) {
  const raw = Bun.spawnSync(["ffmpeg", "-v", "error", "-i", voPath, "-f", "f32le", "-ac", "1", "-ar", String(SR), "-"]).stdout;
  voice.set(new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4).slice(0, N));
} else console.warn("no audio/vo.wav yet (voice.ts): mixing the bed alone");
const env = new Float32Array(N);
{
  let e = 0;
  for (let i = 0; i < N; i++) {
    const v = Math.abs(voice[i]);
    e = v > e ? e + (v - e) * 0.004 : e * 0.99993;
    env[i] = e;
  }
}
const write = async (name: string, ch: Stereo) => {
  const inter = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    inter[i * 2] = ch[0][i];
    inter[i * 2 + 1] = ch[1][i];
  }
  const raw = `${DIR}${name}.f32`;
  await Bun.write(raw, inter);
  const p = Bun.spawnSync(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", raw, "-c:a", "pcm_s24le", `${DIR}${name}.wav`]);
  if (p.exitCode !== 0) throw new Error(p.stderr.toString());
  Bun.spawnSync(["rm", "-f", raw]);
};
await write("music", music);
await write("sfx", sfx);
const mix = stereo();
for (let i = 0; i < N; i++) {
  const d = 1 - 0.5 * Math.min(1, env[i] / 0.05);
  for (const c of [0, 1]) mix[c][i] = voice[i] * 0.95 + music[c][i] * 0.7 * d + sfx[c][i] * 0.16 * (0.6 + 0.4 * d);
}
await write("mix-pre", mix);
const target = "I=-14:TP=-1.5:LRA=11";
const m = Bun.spawnSync(["ffmpeg", "-v", "info", "-nostats", "-i", DIR + "mix-pre.wav", "-af", `loudnorm=${target}:print_format=json`, "-f", "null", "-"], { stderr: "pipe" });
const j = JSON.parse(m.stderr.toString().match(/\{[^{}]*"input_i"[^{}]*\}/)![0]);
const af = `loudnorm=${target}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
const p = Bun.spawnSync(["ffmpeg", "-y", "-v", "error", "-i", DIR + "mix-pre.wav", "-af", `${af},aresample=48000`, "-c:a", "pcm_s24le", DIR + "mix.wav"], { stderr: "pipe" });
if (p.exitCode !== 0) throw new Error(p.stderr.toString());
const meter = Bun.spawnSync(["ffmpeg", "-v", "info", "-nostats", "-i", DIR + "mix.wav", "-af", "ebur128=peak=true", "-f", "null", "-"], { stderr: "pipe" }).stderr.toString();
console.log(`mix: ${meter.match(/I:\s+[-\d.]+ LUFS/g)?.pop()} ${meter.match(/Peak:\s+[-\d.]+ dBFS/g)?.pop()} (pre-norm ${j.input_i} LUFS)`);
console.log(DIR + "mix.wav");
