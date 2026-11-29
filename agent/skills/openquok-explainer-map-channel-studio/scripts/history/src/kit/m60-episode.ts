// m60 episode model (pure TS, no React): one data shape drives the Short and every long cut, so the scene, the voice
// tool and the chunked long renderer all read the same timeline.
//   Beat     one narrated line: `say` is read by the voice (numbers spelled out), `cap` is the on-screen caption
//            (digits); `take` groups beats into one TTS request (the skill's tools/tts.ts), `gap` = silence before the beat.
//   Cue      a moment on the timeline: "b12" (beat start), "b12@Thung Lat Ya" (the spoken word), "b12$" (beat end),
//            any of them + "+0.4" / "-0.3" seconds.
//   Episode  beats + the map / HUD / stage directions, all keyed by cues.
// Timing comes from src/kit/m60-timing.json (written from the whisper alignment (AGENTS.md 10.4) of each take: start,
// end and one time per non-space character of `say`); a beat without a take is estimated at EST_RATE chars/s.
import type { LL } from "./core";
import timing from "./m60-timing.json";

export type Beat = { id: string; say: string; cap?: string; hl?: string[]; take: string; gap?: number };
export type Cue = string;

export type Side = "siam" | "burma";
export type Chapter = { n: number; title: string; kicker: string; era: string; at: Cue; card?: number };
/** Era date counter (top right): BE year and an optional month label, from `at`. */
export type EraKey = { at: Cue; be: number; month?: string };
export type CamKey = { at: Cue; ll: LL; span: number; d?: number; fly?: boolean };
/** Army arrow along `route`, drawn from `at` over `d` s; `back` = retreat (dashed, reversed head) from `back` on. */
export type ArmyDef = { id: string; side: Side; label: string; route: LL[]; at: Cue; d?: number; out?: Cue; badge?: string };
/** Occupied ground: glow circles of `km` around `ll` (clipped to Siam), growing at `at`, shrinking at `out`. */
export type ZoneDef = { side: Side; ll: LL; km: number; at: Cue; out?: Cue };
export type IconKind = "swords" | "siege" | "camp" | "fire" | "flag" | "ship" | "win";
export type IconDef = { kind: IconKind; ll: LL; at: Cue; out?: Cue; label?: string; side?: Side };
export type LabelDef = { label: string; ll: LL; at: Cue; out?: Cue; big?: boolean; dot?: boolean; left?: boolean; side?: Side | "none" };
/** Realm fill between cues; `id` = a geometry key of public/geo/m60.json realms, `as` = whose colour it wears (default:
 *  siam and burma their own, the rest neutral), so a land changing hands is two rows on the same geometry. */
export type RealmDef = { id: "siam" | "burma" | "arakan" | "cambodia" | "vietnam" | "malaya"; as?: Side | "neutral"; at: Cue; out?: Cue; emph?: Cue };
export type StageDef = { scene: string; at: Cue; out: Cue; label: string; pin: LL; mood?: string };
/** Beat headline (left card under the chapter tab), replaced every ~8 s like a running headline. */
export type HeadDef = { at: Cue; kicker: string; title: string; side?: Side };
/** Evidence card (where a claim comes from, or "numbers differ"), about one a minute. */
export type SourceDef = { at: Cue; out: Cue; title: string; src: string };
/** Number chip on the map (count up from 0). */
export type ChipDef = { at: Cue; out?: Cue; ll?: LL; value: number; prefix?: string; unit: string; side?: Side; note?: string };
export type ReHookDef = { at: Cue; out: Cue; kicker: string; line: string };

export type Episode = {
  id: string;
  /** Total chapters of the full episode (progress beads), and the chapter rows this cut plays. */
  chaptersTotal: number;
  beats: Beat[];
  chapters: Chapter[];
  era: EraKey[];
  cams: CamKey[];
  realms: RealmDef[];
  armies: ArmyDef[];
  zones: ZoneDef[];
  icons: IconDef[];
  labels: LabelDef[];
  stages: StageDef[];
  chips: ChipDef[];
  rehooks: ReHookDef[];
  heads: HeadDef[];
  sources: SourceDef[];
  /** Open title (hook) card: two lines over the map at the start. */
  hook: { kicker: string; title: string; out: Cue };
  /** Seconds after the last beat before the clip ends. */
  tail: number;
};

/** Narration speed for estimates (Thai code points per second, spaces excluded), the measured reference was ~12. */
export const EST_RATE = 13.5;
/** Silence between beats inside one take is the voice's own; between takes we insert this much. */
export const TAKE_GAP = 0.35;

type TakeTiming = { seconds: number; lines: { start: number; end: number; chars: number[] }[]; text?: string };
type TimingFile = { voiced: boolean; takes: Record<string, TakeTiming> };

export type TimedBeat = Beat & { a: number; b: number; chars: number[]; takeAt: number };
export type Timeline = {
  beats: TimedBeat[];
  by: Record<string, TimedBeat>;
  /** Seconds of a cue. */
  T: (cue: Cue) => number;
  seconds: number;
  voiced: boolean;
  /** Where each take starts on the timeline (for the audio mix). */
  takes: { id: string; at: number; seconds: number }[];
};

const nsp = (s: string) => s.replace(/\s/g, "");

/** The episode timeline: voiced takes laid end to end (gaps between takes, `gap` before a beat), estimates otherwise. */
export function timeline(ep: Episode, file: TimingFile = timing as TimingFile): Timeline {
  const order: string[] = [];
  for (const b of ep.beats) if (!order.includes(b.take)) order.push(b.take);
  const beats: TimedBeat[] = [];
  const takes: Timeline["takes"] = [];
  let t = 0.25;
  let voicedAll = true;
  for (const id of order) {
    const group = ep.beats.filter((b) => b.take === id);
    const tt = file.takes[id];
    const fits = tt && tt.lines.length === group.length && tt.lines.every((l, i) => l.chars.length === nsp(group[i].say).length);
    t += group[0].gap ?? 0;
    const at = t;
    if (fits) {
      group.forEach((b, i) => {
        const l = tt.lines[i];
        beats.push({ ...b, a: at + l.start, b: at + Math.min(l.end, l.chars[l.chars.length - 1] + 0.25), chars: l.chars.map((c) => at + c), takeAt: at });
      });
      t = at + tt.seconds;
    } else {
      voicedAll = false;
      let u = at;
      group.forEach((b, i) => {
        if (i) u += b.gap ?? 0.18;
        const n = nsp(b.say).length;
        const d = n / EST_RATE;
        beats.push({ ...b, a: u, b: u + d, chars: Array.from({ length: n }, (_, k) => u + (d * k) / n), takeAt: at });
        u += d;
      });
      t = u;
    }
    takes.push({ id, at, seconds: t - at });
    t += TAKE_GAP;
  }
  const by = Object.fromEntries(beats.map((b) => [b.id, b])) as Record<string, TimedBeat>;
  const T = (cue: Cue): number => {
    const m = cue.match(/^([a-z0-9]+)(\$)?(?:@([^+\-]+?))?([+-]\d+(?:\.\d+)?)?$/i);
    if (!m) throw new Error(`m60 cue "${cue}"`);
    const b = by[m[1]];
    if (!b) throw new Error(`m60 cue "${cue}": no beat ${m[1]}`);
    let s = m[2] ? b.b : b.a;
    if (m[3]) {
      // position of the word in `say` (spaces excluded), so the time is the voice's own time for that character
      const i = b.say.indexOf(m[3]);
      if (i < 0) throw new Error(`m60 cue "${cue}": "${m[3]}" not in ${b.id} say`);
      s = b.chars[nsp(b.say.slice(0, i)).length] ?? b.a;
    }
    return s + (m[4] ? Number(m[4]) : 0);
  };
  return { beats, by, T, seconds: t - TAKE_GAP + ep.tail, voiced: voicedAll, takes };
}

/** On-screen caption chunks of one beat: `cap` (or `say`) split at spaces into lines of at most `max` characters,
 *  each timed by the spoken time of its share of the line (exact when cap = say). */
export type CapChunk = { a: number; b: number; text: string; hl: [word: string, at: number][] };
export function captions(tl: Timeline, max: number): CapChunk[] {
  const out: CapChunk[] = [];
  for (const b of tl.beats) {
    const text = b.cap ?? b.say;
    const chunks: string[] = [];
    for (const w of text.split(" ")) {
      const last = chunks[chunks.length - 1];
      if (last !== undefined && (last + " " + w).length <= max) chunks[chunks.length - 1] = last + " " + w;
      else chunks.push(w);
    }
    const total = nsp(text).length;
    const at = (k: number) => b.chars[Math.min(b.chars.length - 1, Math.round((k / Math.max(1, total)) * b.chars.length))] ?? b.a;
    let k = 0;
    chunks.forEach((c, i) => {
      const a = i ? at(k) - 0.05 : b.a - 0.08;
      const hl = (b.hl ?? []).filter((w) => c.includes(w)).map((w) => [w, at(k + nsp(c.slice(0, c.indexOf(w))).length)] as [string, number]);
      k += nsp(c).length;
      out.push({ a, b: i === chunks.length - 1 ? b.b + 0.2 : at(k) - 0.05, text: c, hl });
    });
  }
  // no gap flicker: a chunk stays until the next one starts when the pause is short
  for (let i = 0; i + 1 < out.length; i++) if (out[i + 1].a - out[i].b < 0.6) out[i].b = out[i + 1].a;
  return out;
}

/** mm:ss for chapter lines. */
export const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
