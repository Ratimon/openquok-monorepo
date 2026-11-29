# Long-video helpers (scripts/long)

Five kit-agnostic tools for 10-minute videos, shared by every skill. They need bun and ffmpeg/ffprobe only (looked up
in `$FFMPEG`/`$FFPROBE`, then PATH, then the project's `node_modules/.bin/remotion ffmpeg|ffprobe`). They import nothing
but each other, so the folder can also be copied into a project as `tools/long/`. Every file's header has the full flag
list; this page shows the flow and one example per kit type.

| Tool | Does | Output |
|---|---|---|
| `render-chunks.ts` | renders in chunks of at most 60 s, resumable, joins without re-encoding | final mp4, `<dir>/times.tsv` |
| `tts-batch.ts` | voices every line through the kit's own TTS command, cached per line, stops on 402/429 | `<cache>/<id>.wav`, `voice-map.json` |
| `chapters.ts` | chapter plan + line timing to YouTube chapters, captions and the upload sheet | `chapters.txt`, `full.srt`, `srt/<chapter>.srt`, `timing.json`, `upload.md` |
| `loud.ts` | two-pass loudness to -14 LUFS / -1.5 dBTP, video copied | normalised file |
| `seams.ts` | repairs the 5.12 s block seams of Gemini TTS takes (clicks mid-word) in place | the same take, repaired |

Exit codes for all five: 0 done, 1 error, 2 wrong arguments, **75 stopped cleanly: run the same command again later**
(quota, request cap, low disk or memory). Nothing half-written is ever kept: every output is written to a `.part` name
and renamed only after it was checked.

## The flow of one long episode

1. **Plan**: write `plan.json` (chapters + lines, see below) and get the script approved.
2. **Voice**: `tts-batch.ts` until it exits 0. On exit 75 (quota) stop and rerun another day; only missing or edited
   lines are requested again.
3. **Timing**: the kit lays out its timeline from the clip lengths (`<cache>/voice-map.json` has `sec` per line), or
   `chapters.ts --timing <cache>/voice-map.json` does a plain layout and writes `timing.json`.
4. **Speed check**: `render-chunks.ts ... --max-chunks 1` renders one chunk and prints seconds of render per minute of
   video plus the time left. Full render time = that number x 10 / 60 minutes for a 10-minute video.
5. **Render**: the same command without `--max-chunks`. Stop it any time (Ctrl-C, crash, power): rerun it to continue.
6. **Loudness**: `--loud` in the render (soundtrack normalised before the mux) or `loud.ts` on the final file.
7. **Publish files**: `chapters.ts --plan plan.json --timing timing.json --video final.mp4 --out out/ep01`.

## render-chunks.ts

```sh
bun scripts/long/render-chunks.ts --cmd '<template>' --frames 18000 --fps 30 --dir out/ep01-chunks --out out/ep01.mp4 \
  [--chunk-sec 60] [--kind video|images] [--offset 0] [--audio mix.wav | --audio-cmd '<template {out}>'] [--loud] \
  [--wrap '<prefix>'] [--max-chunks N] [--timeout 0] [--retries 1] [--min-ram-gb 2] [--min-disk-gb 4] [--fresh] [--dry-run]
```

Template tokens, **never put quotes around them** (paths are quoted for you): `{from}` `{to}` first and last frame of
the chunk, both inclusive, plus `--offset`; `{out}` the file to write (or the empty folder to fill with `--kind images`);
`{out_stem}` `{out}` without its extension (for tools that append their own suffix); `{index}` `{count}` `{frames}`
`{fps}`. `--dry-run` prints the chunk commands without running anything.

How a run resumes: a chunk counts as done only when its file has exactly the expected frame count (ffprobe); a
half-written `.part` chunk is thrown away, and so are chunks of another `--chunk-sec`; a render left running by a
crashed run is stopped first; a run with a different `--cmd`, frame count or fps refuses to mix with old chunks until
`--fresh`. Before each chunk it checks free
disk (below `--min-disk-gb`: exit 75) and available memory (below `--min-ram-gb`: waits up to `--ram-wait` s, then exit
75). A failed chunk is tried `--retries` more times. After the join is checked (frame count) the chunks are deleted
(`--keep-chunks` keeps them).

Sound: render the chunks **muted** and give the soundtrack once (`--audio file` or `--audio-cmd`, rendered once into the
chunk folder and kept for later runs). Joining chunks that each carry AAC sound can click at the joins.

`--wrap` runs every chunk inside a prefix, for example a lock script that keeps one heavy job at a time on a shared
machine: `--wrap 'bash my-lock.sh ep01'`.

### Remotion (CLI)

Bundle once, then render each chunk from the bundle:

```sh
bunx remotion bundle src/index.ts --out-dir out/bundle
bun scripts/long/render-chunks.ts --frames 18000 --fps 30 --dir out/ep01-chunks --out out/ep01.mp4 --loud \
  --cmd 'bunx remotion render out/bundle Ep01Long {out} --frames={from}-{to} --muted --codec=h264 --crf=18 --log=error' \
  --audio-cmd 'bunx remotion render out/bundle Ep01Long {out} --codec=wav --log=error'
```

### Remotion (in a kit script, one bundle, `renderMedia` per chunk)

```ts
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { renderChunks } from "./long/render-chunks"; // path to this folder

const serveUrl = await bundle({ entryPoint: "src/index.ts" });
const composition = await selectComposition({ serveUrl, id: "Ep01Long" });
const r = await renderChunks({
  frames: composition.durationInFrames, fps: composition.fps, chunkSec: 60,
  dir: "out/ep01-chunks", out: "out/ep01.mp4", signature: "Ep01Long", loud: true,
  render: async (c) => {
    await renderMedia({ serveUrl, composition, codec: "h264", crf: 18, muted: true, frameRange: [c.from, c.to], outputLocation: c.out });
  },
  renderAudio: async (path) => {
    await renderMedia({ serveUrl, composition, codec: "wav", outputLocation: path });
  },
});
if (r.status === "stopped") process.exit(75); // r.secPerMin = seconds of render per minute of video
```

Change `signature` whenever the composition changes in a way the frame count does not show, so old chunks are not mixed in.

### three.js inside Remotion

Same as Remotion; WebGL on a Mac needs the GPU flag, and heavy scenes do better with shorter chunks and fewer tabs:
add `--gl=angle --concurrency=2` to the `--cmd` (or `chromiumOptions: { gl: "angle" }, concurrency: 2` in
`renderMedia`) and `--chunk-sec 30`.

### Blender (frame ranges, image sequence per chunk)

```sh
bun scripts/long/render-chunks.ts --kind images --offset 1 --frames 18000 --fps 30 --dir out/ep01-chunks --out out/ep01.mp4 \
  --cmd 'blender -b scene.blend -o {out}/f_##### -F PNG -s {from} -e {to} -a' --audio out/ep01-mix.wav --loud
```

`--offset 1` because Blender scenes start at frame 1. With `--kind images` `{out}` is an empty folder; after the command
it must hold exactly the chunk's frames as one numbered sequence (any name like `f_00001.png`, png/jpg/tif/webp). They
are encoded to an H.264 chunk (`--crf 16`) and deleted. A Python driver works the same way:
`--cmd 'blender -b scene.blend --python tools/render_range.py -- --from {from} --to {to} --out {out}'`.

Movie chunks straight from Blender (no image files): set the .blend's output to FFmpeg video, MPEG-4 container, H.264,
no sound, and use `{out_stem}`, because Blender appends the frame range to the name (`c000-0-1799.part0001-1800.mp4`);
the one file named `{out_stem}*.mp4` is taken as the chunk:
`--offset 1 --cmd 'blender -b scene.blend -o {out_stem} -s {from} -e {to} -a'`.

### Blender plates + Remotion composite

Render the plates per chapter with Blender (the kit's own tool), then run render-chunks on the Remotion composite as in
the Remotion example. To render chapter by chapter instead of one long composition, run render-chunks once per chapter
composition (its own `--dir` and `--out`), then join the chapter files with
`ffmpeg -f concat -safe 0 -i list.txt -c copy ep01.mp4` and run `loud.ts` on the result.

## tts-batch.ts

```sh
# one request per line (the kit's own synth tool writes one clip)
bun scripts/long/tts-batch.ts --lines episodes/ep01/lines.json --cache public/voice/ep01 \
  --cmd 'bun tools/tts-line.ts --text-file {text_file} --out {out} --voice {voice}' [--batch 20] [--pause 0] [--max-requests 40]

# one request for several lines (multi-speaker): the command writes {out_dir}/<id>.wav for each line in {lines_file}
bun scripts/long/tts-batch.ts --lines episodes/ep01/lines.json --cache public/voice/ep01 \
  --batch-cmd 'bun tools/tts-duo.ts --lines {lines_file} --out-dir {out_dir}' --group chapter,voices --per-request 16

# what is cached and what still needs a request
bun scripts/long/tts-batch.ts --lines episodes/ep01/lines.json --cache public/voice/ep01 --status

# a line gemini-3.8-flash-lite-tts mispronounced: rewrite its spoken form (its `tts` field: numbers and tricky words
# spelled out, numbers as words, split or rephrase), add a pronunciation hint to its style, then voice only it
bun scripts/long/tts-batch.ts <the same flags as the voice run> --only c3-07
```

`lines.json` is `[{id, text, voice?, style?, chapter?, ...}]` or `{lines: [...]}` (a `plan.json` works). The spoken
text is `tts`, else `text`, else `cap`. Ids become file names (letters, digits, `. _ -`). `--cmd` tokens: `{text_file}`
(UTF-8 file with the text, safer than `{text}` for non-ASCII), `{text}`, `{out}`, `{id}` and every other field of the line.
A kit whose TTS tool voices a whole chapter per request passes one item per chapter (`{id: "ch3", text: <all lines>}`).

- Cache: `<cache>/<id>.wav` plus `<cache>/tts-cache.json` (a hash of the model and `--key-fields`, default text, voice,
  style, lang). Only a line whose hash changed is voiced again; clips already there without a record are adopted
  (`--no-adopt` voices them again). The model is `TTS_MODEL`, `gemini-3.8-flash-lite-tts`, the only TTS model the
  skills use: a clip from a run on another model is voiced again, and the kit's TTS tool answers a
  take it already holds from its own cache without a request.
- One-line fix: `--only <id>[,<id>]` voices just those lines, again even when cached, and leaves every other line
  alone. Fix the line's spoken text and style first (above); the fixed clip stays on later runs.
- Quota: a command that exits 75, or fails printing 402, 429, RESOURCE_EXHAUSTED, Too Many Requests, Payment Required
  or quota, stops the run at once, no retry. `--max-requests N` and `--max-fail 3` (failures in a row) stop the same
  way. Each stop exits 75 and writes `<cache>/tts-resume.json` (remaining ids); rerun the same command to continue.
- Report: requests this run and today (Pacific day, from `<cache>/tts-requests.log`), lines voiced, remaining.
- `voice-map.json`: `{lines: [{id, chapter, text, file, sec}]}` for the kit's timeline or `chapters.ts --timing`.

In a script: `ttsBatch({ lines, cacheDir, synth: async (line, outPath) => {...} })` or
`ttsBatch({ lines, cacheDir, synthMany: async (lines, outDir) => {...}, group, perRequest })`; throw
`new QuotaError(message, 429)` from the synth to stop cleanly. `only: [ids]` works as the flag above; the synth sends
`gemini-3.8-flash-lite-tts` (export `TTS_MODEL`).

## chapters.ts

```sh
bun scripts/long/chapters.ts --plan episodes/ep01/plan.json --timing episodes/ep01/timing.json --video out/ep01.mp4 --out out/ep01
```

`plan.json`:

```json
{
  "title": "Why this bridge almost failed",
  "description": "First paragraph of the description.",
  "lang": "en",
  "chapters": [
    { "id": "c1", "title": "Hook" },
    { "id": "c2", "title": "What went wrong" },
    { "id": "c3", "title": "The fix", "start": "3:05" }
  ],
  "lines": [
    { "id": "c1-01", "chapter": "c1", "text": "First spoken line." },
    { "id": "c2-01", "chapter": "c2", "text": "Next line." }
  ],
  "sources": ["Engineering History, p. 12", { "title": "Safety report", "url": "https://example.org/b" }],
  "tags": ["engineering", "history"],
  "hashtags": ["#civilengineering"]
}
```

- Timing (`--timing`): an array, `{lines: [...]}` or `{beats: [...], duration}` of `{id, chapter?, text?, start, end}`
  in seconds, merged with the plan's lines by id; entries with only `sec` (voice-map.json) are laid out in order with
  `--lead 0.5 --gap 0.35 --chapter-gap 1`. Lines without `chapter` follow the chapters' explicit `start`.
- A chapter starts at its explicit `start` (seconds or `m:ss`) or its first line; the first chapter is always `00:00`.
- Errors (exit 1, nothing written): fewer than 3 chapters, a chapter shorter than 10 s (as YouTube sees it, whole
  seconds), unknown chapters, lines without timing. Warnings: length outside 8 to 12 minutes, chapters outside 6 to 10.
- `--video final.mp4` (or `--duration`) gives the real length for the last chapter; otherwise the last line's end.
- `full.srt` splits captions longer than `--max-chars 80` at spaces; `srt/<chapter>.srt` counts from that chapter's start.
- `upload.md`: title, a copy-ready description (intro, chapter list, sources, the AI-voice line, hashtags), tags, files
  and a checklist with length limits ticked. Upload labels are English; `"disclosure"` replaces the default AI line.
- `--check` validates and prints the chapter list without writing.

## loud.ts

```sh
bun scripts/long/loud.ts out/ep01.mp4 out/ep01.mp4          # in place; video copied, sound AAC 192 kb/s 48 kHz
bun scripts/long/loud.ts mix.wav mix-loud.wav --headroom 1    # a soundtrack that will be AAC-encoded in a later mux
bun scripts/long/loud.ts --measure out/ep01.mp4
```

Pass 1 measures, then a plain gain brings the sound to the target. When that gain would push the peaks over the ceiling
(narration is peaky: -19 LUFS with peaks at -0.9 dBTP needs +5 dB), the gain runs into a 4x-oversampled lookahead
limiter (ffmpeg's `alimiter`, delay compensated so the sound stays in sync) instead of loudnorm's dynamic mode, which
lands up to 3 LU short on speech. Every pass measures its own output and the next pass corrects the gain (usually 1 to
3 passes, about 15 s each for 10 minutes): done when the output is within 0.5 LU of `--lufs` with the true peak at or
under `--tp`, else an error after 6 passes. AAC encoding raises true peaks by up to about 1 dB, so AAC outputs keep
their peaks `--headroom` (default 1) dB under `--tp`; a `.wav` gets no headroom unless asked. `render-chunks.ts --loud`
does this for you: the soundtrack gets 1 dB headroom before the mux, and the muxed file is measured and normalised once
more if it still misses the target.

## seams.ts

```sh
bun scripts/long/seams.ts episodes/ep01/audio/ch1.wav             # in place; prints the repaired seam times
bun scripts/long/seams.ts --check episodes/ep01/audio/*.wav       # list only; exit 1 when a take still has a seam
```

Gemini voices a take in blocks of 5.12 s, and some joins (every 5.12 s + 10 ms from the take's first sample) land as a
hard step in the waveform: a click in the middle of a word that sounds like the narrator stumbles. In
gemini-3.8-flash-lite-tts takes about 1 join in 20 does it, mostly from 40 s into a take, so a chapter or a whole-Short
take usually has one or two. Every skill's TTS tool repairs each take it writes; run this on takes voiced before
5 Nov 2026 (whole takes as the TTS returned them, before slicing or joining), then fit and render again. Only joins
whose step stands out are touched (6 ms crossfade from the old block into the new one, then value and slope smoothed over the 3 ms around the join); a repaired take stays as it is.
