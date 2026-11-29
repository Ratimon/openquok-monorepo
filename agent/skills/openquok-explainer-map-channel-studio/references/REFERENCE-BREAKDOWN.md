# REFERENCE-BREAKDOWN.md: study a reference clip's structure

Written for the AI agent. Messages to the human use plain language in their language (English by default). No em dashes.

The human pastes 1 to 3 links (YouTube, Shorts, TikTok, Facebook, anything yt-dlp opens) or local video files. A script does the heavy work; you read only a contact sheet, a numbers table and a transcript (a few thousand tokens per clip), then write a breakdown that feeds `NEW-STYLE.md`.

## 1. When

The human says **"break down this clip"**, **"reverse-engineer this style"**, **"study this reference"**, or answers "build from a reference clip" in the look question. `<skill>` below = this skill folder (`agent/skills/openquok-explainer-map-channel-studio/` after Copy install).

## 2. Rules (tell the human once, before running)

- We study **structure and pacing only**: hook, beat order, timings, devices, camera grammar, audio balance.
- We never reuse footage, frames, logos, characters, mascots, colours, fonts, header shapes, music or wording, and the channel's look must not resemble the reference (`NEW-STYLE.md` checks this).
- Personal analysis only: the script deletes downloaded videos after measuring and keeps only the small sheet, numbers and transcript. Never re-upload, share or sell those files. Local files the human gives are never touched.

Message: "We will study this clip's story structure and pacing for private analysis only. We will not reuse its pictures, audio, logo, characters, colours, or wording. Downloaded video files are deleted as soon as measurements finish."

## 3. Run (low priority by itself)

```
bun <skill>/scripts/ref-breakdown.ts "<link or file>" ["<link 2>" "<link 3>"] --out channel/refs/<YYYY-MM-DD>
```

(`bun tools/ref-breakdown.ts ...` when the project copied `scripts/` to `tools/`.) Per clip it writes `<id>/sheet-01.jpg` (one frame every 2.5 s, time on each tile, 6 columns; long videos get sheet-02, ...), `<id>/transcript.txt` (`[mm:ss.s-mm:ss.s] phrase`), `<id>/metrics.json`, and for all clips `metrics.md` (one table).

- Tools: ffmpeg + ffprobe, yt-dlp (links only), whisper (mlx-whisper on Apple silicon, openai-whisper elsewhere). It looks in the env paths `FFMPEG` `FFPROBE` `YTDLP` `WHISPER`, then the project's `.venv`, then PATH. When one is missing it prints the install line and stops (exit 2): ffmpeg `brew install ffmpeg` / `winget install --id Gyan.FFmpeg -e`; yt-dlp `brew install yt-dlp` / `winget install --id yt-dlp.yt-dlp -e` (or `.venv/bin/pip install -U yt-dlp`); whisper in the project `.venv` as AGENTS.md's whisper section says. After a winget install, open a new terminal.
- Speed: a 75 s Short takes about 5 to 20 s on Apple silicon. On a slow PC add `--model small`; with no whisper at all, `--no-transcript` still gives the sheet and the picture numbers. An `.srt` the human already has: `--transcript file.srt`.
- Downloads are at most 854 px on each side. `--keep-video` keeps the video for the human's own study only; delete it when done.

## 4. Read (only these)

`metrics.md`, every `sheet-NN.jpg`, every `transcript.txt`. Do not open the video or pull more frames. If one moment is unclear, re-run that clip with `--keep-video`, take one frame (`ffmpeg -ss <s> -i video.mp4 -frames:v 1 f.jpg`), then delete the video.

What the numbers mean: phrases = whisper segments (one phrase is about one caption, so caption cadence = phrase cadence); **picture changes** = colour-change peaks (a fill, overlay, dissolve or cut; a steady camera move alone does not count); **turn point** = the first "actually" / "but here's the thing" phrase after 30 % of the runtime, else the first "but" after 40 %; turn-word rows list every "actually", "but" and "so" / "therefore" as % of the runtime; **ending** = cta, question, loop (the last line stops mid-sentence into the restart), recap or statement, with the seconds left after the voice.

Calibration (three high-view map explainer Shorts, 70 to 75 s): 23 to 24 phrases of about 3 s and 34 to 40 characters (Thai) or comparable English word count, 12 to 13 characters per second (Thai) or ~2.5 words/s (English), voice on 97 to 99 % of the clip with no pauses, first line ends at 2.5 to 3.3 s, something new on screen every 2.5 to 3.1 s, turn at 54 to 65 %, recap connector at 83 to 86 %, recap ending with 0.6 to 1.8 s of tail. Numbers far outside this are worth naming in the breakdown.

## 5. Write `channel/refs/<date>/breakdown.md`

Per clip, one table and two lists:

| Segment | Time (s) | Picture | Voice (summary, no copied sentences) | Story devices |
|---|---|---|---|---|
| Hook | 0 to <first line ends> | What is on frame 1 | Hook type (question, contradiction, number) | On-screen text; motion from frame 0? |
| Stake / bet / re-ask / reasons 1-2-3 / turn / reveal / recap / end | ... | ... | ... | ... |

- **Camera and picture**: static, pan, zoom, hard cut (from average motion, hard-cut count, and sheet), what is new every N seconds
- **Sound**: speaking rate (characters or words per second), how continuous the voice is, music bed how many dB under voice
- **Borrow** (structure and pacing only): segment order, hook length, picture and caption cadence, turn at %, ending type
- **Do not copy**: their pictures, logo, characters, mascot, colours, fonts, header shapes, music, and wording (list what this clip used so the channel avoids it)

Then, across the clips: **what these clips share** (at most 5 points) and **rules for our channel** as numbers (hook at most X s, new picture every X s, a caption every X s, turn at X %, ending type), the same way pacing sections in AGENTS.md write rules.

## 6. Hand over

Send the human: 3 to 5 lines of findings, the rules for our channel, the file path, and the next step:

```
Breakdown done for <n> clip(s). Shared pattern: <hook length> <picture every X s> <turn at X %> <ending type>.
Details: channel/refs/<date>/breakdown.md. Downloaded videos are deleted; only sheets and numbers remain.
Next: design 4 new channel map identities using this pacing, but a look that does not resemble the reference. Reply "ok" to start.
```

On "ok": run `NEW-STYLE.md` with this breakdown as its input. The pacing rules also go into `channel/identity.md` (pacing line) and the script checklist in AGENTS.md.