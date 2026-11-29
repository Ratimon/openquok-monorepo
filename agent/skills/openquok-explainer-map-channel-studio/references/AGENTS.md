<!-- local-guard:start -->
> **First check, before anything else.** This file runs shell commands on the **human's own computer** (Cursor, Codex, Claude Code, OpenClaw, or similar with a **local** workspace). If you cannot run commands on that machine (browser-only chat, remote sandbox with no project folder, or attachments-only context with no shell), stop here. Do not install, copy, or recreate project files elsewhere. Tell the human they need a **local agent session** tied to their project folder, then wait.
>
> **Verify:** Run `pwd` and list the working directory. You should see the human's project tree (e.g. `episodes/`, `PROJECT.md`, or the folder they chose for the channel). A generic cloud home with no selected project is not valid. If unsure, ask which app and whether the session is local before proceeding.
<!-- local-guard:end -->

# AGENTS.md: map storytelling channel studio (setup + map episode workflow)

Version 1.0.0 (OpenQuok explainer map channel studio skill), ported from workflow 1.7.2, 16 Nov 2026. Tested on macOS with Bun 1.4, Remotion 4.0.527, d3-geo 3.1, three.js 0.178, ffmpeg 8.1, openai-whisper.

> **For the channel owner: read only this box**
> - This file is for your AI assistant (Cursor, Codex, Claude Code, OpenClaw). You do not need to read the rest.
> - Put this file in your project folder, open the assistant in that folder, and type: "Read AGENTS.md in full, then start environment setup."
> - The assistant installs tools, bakes sample map data, and renders a 5-second globe zoom test clip first.
> - Then it asks 6 choices in one message (topic, language, format, map look, voice, story formats) with suggested defaults. Reply "ok" to accept all.
> - If the idea is not fully formed, paste a loose pitch; the assistant turns it into a 7-slot brief for you to confirm before work starts.
> - API keys go only in `.env`. The assistant opens the file; you paste keys and save. Never paste keys in chat.
> - The assistant pauses for your review at major milestones and never uploads to YouTube. You always upload yourself.
> - If something breaks, copy the full error text into chat for the assistant to read.


Everything below is for the AI coding agent.

## 0. How to use this file (agent)

- `STORYTELLING.md` (next to this file; the skill copies it from `references/`) holds story science, 12 story frameworks, Shorts vs long-video rules and a storytelling playbook per niche. Read it before planning the channel or a series and before every script, follow its "How to use this file" steps, and name the chosen framework in each script header. Its niche "avoid" column adds to the ground rules below.
- Read this whole file before acting. Some tools load only the first 32 KiB of AGENTS.md automatically (Codex default), so open it with your file tool and read to the end.
- You run the whole job: setup, map data, research, script, voice, timing, animation, QA, renders, upload kit. The human answers short batched questions and approves each milestone.
- Keep project state in `PROJECT.md` (decisions, setup results, identity, episode table). Update it at every milestone. On a new session read `PROJECT.md` and the current `episodes/epNN/status.md` first, then continue from the first unchecked step.
- Claude Code reads `AGENTS.md` when the folder has no `CLAUDE.md`. If a `CLAUDE.md` exists, add a line `@AGENTS.md` to it. Codex and Cursor read `AGENTS.md` directly.
- The human may own your **56-style map style guide** (paste STYLE SPEC blocks from it; nothing in-repo points at a vendor PDF). Its style pages hold the full STYLE SPEC blocks. This file holds setup, the kit, the data rules, pacing and the workflow; section 8 maps each of the 56 styles to kit routing (core, satellite, cinema3d, history). If the human pastes a STYLE SPEC block, it wins over the defaults here, except for the ground rules.
- The style guide teaches the human to brief you in 7 slots (topic and angle, story format, length and voice, the hero on the map, look and data, the map moment, off-limits), the 9 story formats of section 9.3 and the gates of section 12. A human who pastes a filled brief from the guide skips the brief confirmation; a human who sends a loose idea gets the brief filled and confirmed by you (section 12). Style pages each carry a fill-in brief plus the STYLE SPEC block; treat the brief as the episode's `brief.md` input.
- Code blocks headed by a file path (for example `src/kit/core.ts`) are complete files: write them exactly, then adapt only where a section tells you to.

## 1. Ground rules

1. **Ask the minimum, batched.** One message per milestone with every question for that milestone, each with a preselected default the human can accept with "ok". Write to the human in their language (English by default). Silence is never approval.
2. **The human approves each step.** The gates are marked **[human]** in section 12. Never move past a gate without an explicit yes for that exact file or decision.
3. **Never upload, publish, post, schedule or email** anything without explicit human approval of that exact file. Default: you prepare files and the upload kit, the human uploads.
4. **Secrets live only in `.env`** (listed in `.gitignore`). Never print, log, commit or paste keys into code, chat, metadata or filenames. Create `.env` from the template in 4.6 and open it for the human (`open -e .env` on macOS, `notepad .env` on Windows, `nano .env` or `xdg-open .env` on Linux). If the human pastes a key in chat, write it to `.env` and suggest rotating it later.
5. **Facts:** every name, number and date on screen or in narration needs 2 independent sources with dates in `episodes/epNN/research.md`. Never invent quotes or statistics. Contested claims get hedged wording ("about", "some records say") and a range.
6. **Map honesty:** approximate lines (old borders, army routes, schematic shipping lanes, areas drawn from written accounts) carry an on-screen label ("Approximate", "Schematic, not the actual route"). Simulations (radar, fronts, "what if") say "Simulation". Section 15.
7. **Open data only, with credits:** use the sources in section 5 under their licences, show the credits on screen and in the description. Never use Google Maps, Google Earth, Mapbox or Esri imagery or tiles, never screenshot or trace anyone's map, never use AI-generated images as map content.
8. **Original identity:** study other channels for pacing and structure only. Never copy their logo, mascot, colours, fonts, captions, music, header shapes or wording (section 14).
9. **Spend carefully:** cache every download and every paid API result, stop at the first HTTP 429 (10.3), check stills before full renders.
10. **Disk:** keep at least 50 GB free. Raw map data and caches grow (`data/raw`, `cache/`); never put them in `public/`. Never delete anything outside this project folder; inside it, delete only files you generated.
11. **Narration language (Thai channels):** natural spoken Thai, polite particles matching the voice's gender, avoid informal pronouns for things, places or events, no em dashes in any human-facing text, correct royal and honorific vocabulary (including royal vocabulary where required). For English and other languages, follow `PROJECT.md` and `STORYTELLING.md`.
12. **Work in small verified steps.** After each step run its acceptance check. If a check fails, fix it before moving on; tell the human only when you need a decision.

## 2. First message to the human (one batch)

- **Niche first.** When `NICHE.md` exists at the project root (written by the separate `free-niche-finder` skill, installed together with this one; `CHANNEL.md` and `LESSONS.md` sit next to it), take question 1's niche and audience, the language, the format, the narration and the topics from it (the first `empty` row of its topic table is the next episode; flip it to `done epNN` when made), take the storytelling rules and presentation from `CHANNEL.md`, follow `LESSONS.md` over everything else and append every correction the human makes to it, and ask only what those files leave open. No `NICHE.md` and the human has no niche yet ("help me find a niche", "help me brainstorm ideas"): offer `/free-niche-finder` as the first choice of question 1.
- Bundle: when the human's message is an idea and they did not type this skill's name, and `skill-mixer` is installed next to this skill, follow `skill-mixer` instead: it picks which installed books to combine and calls this file's sections for its part.

Send this (translated to their language) after setup passes (section 4), with the setup clip stills attached and your defaults filled in:

```
Setup is done. The 5 s test (globe zooming to Thailand, fill, label, calendar card) rendered in <seconds> s; stills attached.
6 quick choices, reply "ok" to take all defaults:
1. Channel topic and audience. Default: <best guess from anything they said; else 3 ideas, one preselected>
2. Narration language. Default: English. Dub later? Default: no.
3. Format. A) Shorts 60 to 95 s, 9:16, 3 to 5 a week [default]  B) long 16:9, 10 min (8:30 to 12 allowed), 7 chapters + 3 Shorts cut from it (section 12.1)
4. Look. A) a catalog style made unique for your channel with Design DNA (I suggest <id + name from section 8>; section 14.0) [default]
   B) 3 original map identities + 1 wildcard designed for your channel  C) build from a reference clip you like
5. Voice. A) Gemini 3.8 Flash-Lite TTS (every language, cheapest, about $0.09 per 10 min; a mispronounced line:
   I spell it out, add a pronunciation hint and re-voice just the take holding it with the same Flash-Lite) [default]  B) your own recorded voice
6. Story formats for this channel, pick several; each episode uses one (section 9.3)
   1) Why [recommended] why X even though Y: a one-line answer, 3 reasons you can see on the map, an "actually" / "but here's the thing" turn
   2) Ranking [recommended] a countdown from one official table, then a reframe of the number itself
   3) Two-side conflict two sides in two colours, tokens and a calendar, the full 80 s skeleton
   4) On this day in history one date and one place told by the clock, posted on the anniversary
   5) True-size compare true size on the globe, people tokens, or two places head to head
   6) Route journey one journey drawn on the map with a stopwatch and stops
   7) Then vs now the same frame in different years: swipe, timelapse, old borders
   8) Map quiz a quiz from a shape, a satellite crop or clues
   9) Odd but true one odd spot: a border, a time jump, where people really live
I need the Gemini API key in .env for A (I'll open the file for you).
```

Record answers in `PROJECT.md`, question 6 as a line `Formats: 1, 2` (default formats 1 and 2; any subset, in the human's order). A format the human names later ("province quiz format", "on this day format") is added to `Formats:`. Then run Design DNA (14.0) for a satellite-family style or lock the identity (14.1), and start episode 1 (section 12).

## 3. Folder layout

```
<project>/
  AGENTS.md  PROJECT.md  DATA.md  STYLE.md  .env  .env.example  .gitignore
  package.json  tsconfig.json  remotion.config.ts
  data/raw/            raw downloads (Natural Earth, HydroSHEDS, Overpass JSON). Gitignored, re-downloadable
  cache/               terrain tiles, GIBS images, TTS takes (cache/tts/ + requests.log). Gitignored
  tools/
    lib/               geo.ts dem.ts gibs.ts (bake helpers, Bun only, never imported by scenes)
    bake/              one bake script per scene or episode (test.ts, ep01.ts, ...)
    tts.ts voice.ts align.py mix.ts sfx.sh
  public/
    geo/               small baked JSON/PNG per scene (aim under 1 MB each)
    sat/               baked satellite JPEGs (lon/lat rasters)
    audio/             bed.wav whoosh.wav tick.wav impact.wav (from tools/sfx.sh)
  src/
    index.ts Root.tsx GlobeTest.tsx KitSheet.tsx SatTest.tsx
    kit/               core.ts identity.ts globe.ts VectorGlobe.tsx SatGlobe.tsx overlays.tsx
    episodes/ep01/     Ep01.tsx (scenes), shorts/*.tsx
  episodes/ep01/
    status.md brief.md research.md script.md vo.json sfx.json timing.json
    audio/             takes, vo.wav, mix.wav
    out/               stills/, preview-*.mp4, ep01-final.mp4, shorts/, thumb-*.jpg, captions-th.srt, upload.md
                       long video (12.1): plan.json next to vo.json; out/chunks/, chapters.txt, full.srt, srt/, strip/, sheet.jpg
  channel/             identity.md, art-direction/ (concept stills, squint sheet), styles-log.md
  m49/                 cinema 3D terrain project for style m49 (section 7.7): its own package.json, only when a clip uses m49
```

`DATA.md` lists every dataset used (section 5.2). `STYLE.md` is the locked STYLE SPEC of the channel (section 14). Scenes import baked data with relative imports (`import geo from "../../../public/geo/ep01.json"`) and play audio with `staticFile("audio/...")`. Every render bundles `public/`, so keep only what scenes use there.

## 4. Environment setup

Run every check first; install only what is missing. Use the shell you have (zsh/bash on macOS/Linux, PowerShell on Windows). After installs on Windows, open a new terminal so PATH updates.

**Order: a passing render first, Homebrew second.** Bun (4.2), the scaffold (4.3), the bake and render test (4.4), the speed test (4.5) and `.env` (4.6) need no Homebrew, ffmpeg or Python: Remotion renders with its own bundled ffmpeg (`bunx remotion ffmpeg`, `bunx remotion ffprobe`). Do them right after the checks. Then, on a Mac without Homebrew, send the human the Homebrew block (4.2) with the render result and wait; after their reply install ffmpeg, Python 3.12 and whisper (4.7) yourself, then send the section 2 message. If Homebrew is already there, there is no human step.

**Before Homebrew (macOS):** edit files only with your file tools; never run `python3`, `git`, `clang` or `make` (they open Apple's Command Line Tools dialog, and a `python3 - <<EOF` edit hung for 2 min in testing). Every message to the human, including the text around the Homebrew block, is in the human's language (English by default).

### 4.1 Checks

```
bun --version          # want 1.1+ (tested 1.4.x)
ffmpeg -version        # any recent build (tested 8.1)
ffprobe -version
python3 --version      # only for whisper (Windows: py --version); macOS: only after the check below
```

**macOS: developer tools and Homebrew first.** On a new Mac `python3`, `git`, `clang` and `make` are Apple stubs: running one (even with `--version`) opens the dialog 'The "python3" command requires the command line developer tools…'. Its Install route needs about 19 GB free and fails on small disks, and the Homebrew installer installs the same tools anyway. So on macOS check these two first:

```
xcode-select -p                                # prints a path when the Command Line Tools are installed, an error otherwise
command -v brew || ls /opt/homebrew/bin/brew   # Homebrew
```

If either is missing, do not run `python3`, `/usr/bin/python3`, `git`, `clang` or `make` yet: count ffmpeg and Python as missing and plan the Homebrew step (4.2). Check Python only once brew exists. If Apple's "command line developer tools" dialog appears anyway, tell the human to click Cancel: Homebrew installs the same tools.

Disk: `df -h .` (macOS/Linux) or `Get-PSDrive -PSProvider FileSystem` (Windows). macOS must be 15 (Sequoia) or later for Remotion (`sw_vers`).

### 4.2 Install missing tools

| Tool | macOS | Windows (PowerShell) | Linux (Debian/Ubuntu) |
|---|---|---|---|
| Homebrew (macOS only) | the human runs the installer: send the fixed block below | | |
| Bun | `curl -fsSL https://bun.com/install \| bash` | `powershell -c "irm bun.sh/install.ps1\|iex"` | `sudo apt install -y unzip` then the macOS command |
| ffmpeg | `brew install ffmpeg` | `winget install --id Gyan.FFmpeg -e` | `sudo apt install -y ffmpeg` |
| Python (whisper) | `brew install python@3.12` (not `python`: see 4.7) | `winget install Python.Python.3.12` | `sudo apt install -y python3 python3-pip python3-venv` |

**Bun on PATH (macOS/Linux, every time).** A new Mac has no `~/.zshrc`, so the Bun installer only prints "Manually add the directory to ~/.zshrc" and a new Terminal later says `bun: command not found`. Right after installing Bun run:

```
grep -qs 'BUN_INSTALL/bin' ~/.zshrc || printf '\nexport BUN_INSTALL="$HOME/.bun"\nexport PATH="$BUN_INSTALL/bin:$PATH"\n' >> ~/.zshrc
export BUN_INSTALL="$HOME/.bun" PATH="$HOME/.bun/bin:$PATH"
```

(Linux with bash: the same lines in `~/.bashrc`.) The second line puts `bun` on your own shell's PATH; if your tool starts a fresh shell for every command, repeat it or call `~/.bun/bin/bun` and `~/.bun/bin/bunx`. Windows: if `bun` is "not found", add `%USERPROFILE%\.bun\bin` to PATH and open a new terminal.

**Homebrew (macOS): the human's one step.** The installer asks for the Mac password through `sudo`, and your shell tool has no terminal to type it in, so the human runs it in the Terminal app. Do not reword it: once the render test (4.4) has passed, send this block verbatim (translate it only if the human writes another language), then stop and wait for the reply. Do not ask the human to run Homebrew's "Next steps" lines or any `brew install`.

<!-- homebrew-th:start -->

<!-- homebrew-th:end -->

After the reply, install the rest yourself, non-interactively. Homebrew 7 writes `/etc/paths.d/homebrew`, so new Terminals find `brew`; your own shell needs the `eval`:

```
eval "$(/opt/homebrew/bin/brew shellenv)"
brew --version && xcode-select -p
export HOMEBREW_NO_ASK=1 HOMEBREW_NO_INSTALL_CLEANUP=1   # no [y/n] question (same as --yes on Homebrew 7)
brew install --quiet ffmpeg python@3.12
```

If `brew` is still missing, ask whether "Installation successful!" appeared and send the block again. Intel Macs: `/usr/local` instead of `/opt/homebrew` in every path.

Linux only: Chrome Headless Shell needs `sudo apt install -y libnss3 libdbus-1-3 libatk1.0-0 libasound2t64 libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 libxdamage1 libgbm-dev libcups2 libcairo2 libpango-1.0-0 libatk-bridge2.0-0` (older Ubuntu and Debian: `libasound2`).

**Node fallback:** if Bun cannot be installed, use npm: `bun add --exact` becomes `npm i --save-exact`, `bunx` becomes `npx`, `bun tools/x.ts` becomes `npx tsx tools/x.ts` (then `.env` needs `node --env-file=.env`).

### 4.3 Scaffold the project (pinned versions)

Do not run `bun init` (it writes a `CLAUDE.md`, which stops Claude Code from reading this file). Write `package.json` yourself, then install:

`package.json`
```json
{ "name": "my-map-channel", "private": true, "type": "module" }
```

```
bun add --exact remotion@4.0.527 @remotion/cli@4.0.527 @remotion/media@4.0.527 @remotion/google-fonts@4.0.527 react@19.3.0 react-dom@19.3.0 d3-geo@3.1.1 d3-contour@4.0.2 d3-array@3.2.4 pngjs@7.0.0
bun add --dev --exact typescript@5.9.3 @types/react@19.3.0 @types/bun@1.4.2 @types/d3-geo@3.1.0 @types/d3-contour@3.0.6 @types/d3-array@3.2.1 @types/pngjs@6.0.5
```

All `@remotion/*` packages must have exactly the version of `remotion`. 4.0.527 is pinned on purpose: it is the version this workflow was tested with; a newer one downloaded a Chrome Headless Shell that hung on our macOS test machine. Upgrade only after the render test (4.4) passes on the new version in a copy of the project.

`remotion.config.ts`
```ts
import { Config } from "@remotion/cli/config";
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setColorSpace("bt709"); // BT.709, yuv420p, TV range: what YouTube expects
// The satellite globe (src/kit/SatGlobe.tsx) needs WebGL2. Set the renderer that won the test in 4.5
// (macOS: "angle"; Linux with GPU: "angle-egl"; no GPU: "swangle"). Applies to CLI commands only.
Config.setChromiumOpenGlRenderer("angle");
```

`tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022", "module": "ESNext", "moduleResolution": "bundler", "jsx": "react-jsx",
    "strict": true, "skipLibCheck": true, "resolveJsonModule": true, "noEmit": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"], "types": ["bun"]
  },
  "include": ["src", "tools"]
}
```

`.gitignore`
```
node_modules/
.venv/
.env
data/raw/
cache/
out/
episodes/*/out/
episodes/*/audio/
```

`src/index.ts`
```ts
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";
registerRoot(RemotionRoot);
```

Now write the kit (section 7: `src/kit/*`), the bake helpers (section 5: `tools/lib/geo.ts`, `tools/bake/test.ts`), then the test scenes below.

`src/GlobeTest.tsx` (5 s: globe flies to Thailand, country fill, label chip, calendar card, captions with tricky Thai, credits; the same scene renders 9:16 and 16:9)
```tsx
import { AbsoluteFill } from "remotion";
import geo from "../public/geo/test.json";
import { ease, useT, type LL } from "./kit/core";
import { globeCam, mlines, mpoly, pathFor, xy, type CamKey } from "./kit/globe";
import { ID } from "./kit/identity";
import { Caption, Chip, Credits, DateCard, Hook, Overlay, Region } from "./kit/overlays";
import { VectorGlobe } from "./kit/VectorGlobe";

const KEYS: CamKey[] = [
  { t: 0, at: [70, 8], span: 150 },
  { t: 0, at: [92, 12], span: 140, d: 1.2 },
  { t: 1.0, at: [101, 13.5], span: 17, d: 2.0, fly: true, whoosh: true },
  { t: 3.0, at: [101, 14.2], span: 14.5, d: 2.0 }, // slow push-in so the hold never freezes
];
const LABEL_AT: LL = [101.2, 15.6];

export const GlobeTest = () => {
  const { t, W, H, portrait } = useT();
  const v = globeCam(KEYS, t, W, H);
  const P = pathFor(v);
  const label = xy(v, LABEL_AT);
  return (
    <AbsoluteFill style={{ background: ID.space, overflow: "hidden" }}>
      <VectorGlobe v={v} W={W} H={H} land={mpoly(geo.land)} borders={mlines(geo.borders)} />
      <Overlay W={W} H={H}>
        <Region d={P(mpoly(geo.target))} color={ID.fills[0]} k={ease(t, 2.4, 3.4)} />
      </Overlay>
      {label && <Chip x={label[0]} y={label[1]} text="Thailand" sub="THAILAND" color={ID.fills[0]} k={ease(t, 3.0, 3.4)} />}
      <DateCard x={portrait ? 200 : 210} y={portrait ? 400 : 250} t={t} a={3.2} from={6} day={11} month={10} year={2026} />
      <Hook t={t} a={-0.3} b={1.6} lines={["Globe zoom to a", "5-second test"]} W={W} H={H} portrait={portrait} />
      <Caption t={t} lines={[[0.2, 2.7, "Japan Norway Brazil etc."], [2.8, 99, "zooming to **Thailand**"]]} W={W} H={H} portrait={portrait} />
      <Credits lines={["Map: Natural Earth (public domain)"]} W={W} H={H} portrait={portrait} />
    </AbsoluteFill>
  );
};
```

`src/KitSheet.tsx` (one still with the rest of the kit: step badges, ring marker, distance line with km counter and clock)
```tsx
import { AbsoluteFill } from "remotion";
import geo from "../public/geo/test.json";
import { useT, type LL } from "./kit/core";
import { globeCam, mlines, mpoly, xy } from "./kit/globe";
import { ID } from "./kit/identity";
import { DistanceLine, Overlay, Ring, StepBadge } from "./kit/overlays";
import { VectorGlobe } from "./kit/VectorGlobe";

const BKK: LL = [100.5, 13.75];
const TYO: LL = [139.7, 35.7];

export const KitSheet = () => {
  const { t, W, H, portrait } = useT();
  const v = globeCam([{ t: 0, at: [120, 22], span: 62 }], t, W, H);
  const a = xy(v, BKK);
  return (
    <AbsoluteFill style={{ background: ID.space }}>
      <VectorGlobe v={v} W={W} H={H} land={mpoly(geo.land)} borders={mlines(geo.borders)} />
      <Overlay W={W} H={H}>
        <DistanceLine v={v} a={BKK} b={TYO} p={0.7} km={4600} hours={6} portrait={portrait} />
        {a && <Ring x={a[0]} y={a[1]} t={0.4} />}
      </Overlay>
      <StepBadge x={W * 0.34} y={H * 0.12} n="1" label="Reason 1" />
      <StepBadge x={W * 0.34} y={H * 0.2} n="2" label="Reason 2" color={ID.fills[1]} />
    </AbsoluteFill>
  );
};
```

`src/SatTest.tsx` (the satellite globe; render only after the satellite bake in 5.9)
```tsx
import { AbsoluteFill } from "remotion";
import geo from "../public/geo/test.json";
import { ease, useT } from "./kit/core";
import { globeCam, mpoly, pathFor, type CamKey } from "./kit/globe";
import { ID } from "./kit/identity";
import { Credits, Overlay, Region } from "./kit/overlays";
import { SatGlobe } from "./kit/SatGlobe";

const KEYS: CamKey[] = [
  { t: 0, at: [80, 10], span: 150 },
  { t: 0.6, at: [101, 13.5], span: 16, d: 2.4, fly: true, whoosh: true },
];

export const SatTest = () => {
  const { t, W, H, portrait } = useT();
  const v = globeCam(KEYS, t, W, H);
  const P = pathFor(v);
  return (
    <AbsoluteFill style={{ background: ID.space }}>
      <SatGlobe W={W} H={H} view={v} patches={[{ name: "thailand", bbox: [95, 4, 111, 22] }]} />
      <Overlay W={W} H={H}>
        <Region d={P(mpoly(geo.target))} color={ID.fills[1]} k={ease(t, 2.8, 3.8)} fill={0.35} />
      </Overlay>
      <Credits lines={["Satellite: NASA Blue Marble Next Generation via NASA GIBS (public domain)", "Map: Natural Earth (public domain)"]} W={W} H={H} portrait={portrait} />
    </AbsoluteFill>
  );
};
```

`src/Root.tsx`
```tsx
import { Composition } from "remotion";
import { GlobeTest } from "./GlobeTest";
import { KitSheet } from "./KitSheet";
import { SatTest } from "./SatTest";

// Every scene registers twice: 9:16 for Shorts and 16:9 for long videos (same camera keys, section 16).
export const RemotionRoot = () => (
  <>
    <Composition id="GlobeTest" component={GlobeTest} durationInFrames={150} fps={30} width={1080} height={1920} />
    <Composition id="GlobeTestWide" component={GlobeTest} durationInFrames={150} fps={30} width={1920} height={1080} />
    <Composition id="KitSheet" component={KitSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="SatTest" component={SatTest} durationInFrames={120} fps={30} width={1080} height={1920} />
  </>
);
```

Optional, recommended: Remotion's own Agent Skills (best practices for agents): `bunx remotion skills add`.

### 4.4 Bake and render test (acceptance gate for setup)

```
bun tools/bake/test.ts
bunx tsc --noEmit
bunx remotion still src/index.ts GlobeTest out/setup/globe-f120.png --frame=120
bunx remotion render src/index.ts GlobeTest out/setup/globe-test.mp4
bunx remotion render src/index.ts GlobeTest out/setup/qa --sequence --frames=0-149 --every-nth-frame=37 --image-format=jpeg --scale=0.5
bunx remotion still src/index.ts GlobeTestWide out/setup/wide-f120.png --frame=120
bunx remotion still src/index.ts KitSheet out/setup/kit-sheet.png
bunx remotion ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of compact out/setup/globe-test.mp4
```

Pass when: the bake prints 3 layers and a file under 1 MB; typecheck is clean; open every image and look: the globe flies to Thailand, the fill sits exactly on the country, the label chip and the calendar card are inside the frame, Thai vowels and tone marks stack correctly (boxes or floating marks mean the font did not load); `globe-test.mp4` is h264, 1080x1920, 30/1 fps, 5.0 s; the wide still frames the same country in 16:9 with the calendar and caption repositioned; the kit sheet shows badges, ring, dashed distance line, km chip and clock. The first render downloads Chrome Headless Shell (about 170 MB) and Google fonts, so it is slower. If a render hangs at "Getting composition", see section 19. Write timings into `PROJECT.md`.

Reference (our dry run from an empty folder, Apple silicon Mac, 11 Oct 2026): install about 7 s, bake about 1 s (downloads 5.5 MB once, writes a 612 KB `test.json`), first still about 15 s, the 5 s 9:16 render about 8 s, `remotion benchmark` mean about 3.2 s with `--gl=angle`. The `--sequence` QA render names its files `element-0.jpeg` to `element-4.jpeg`.

If `--sequence` or `--every-nth-frame` is refused by your Remotion version, render the 5 QA stills one by one with `bunx remotion still ... --frame=N` for N = 0, 37, 75, 112, 149.

### 4.5 GPU flag and render speed

```
bunx remotion benchmark src/index.ts GlobeTest --runs=3
bunx remotion benchmark src/index.ts GlobeTest --runs=3 --gl=angle
```

On macOS compare only these two (default and `--gl=angle`): `swangle` and `angle-egl` are for Linux, and `swangle` took about 90 s per run on a Mac. On Linux with a GPU also compare `--gl=angle-egl`; on Linux with no GPU try `--gl=swangle`. Keep the faster renderer in `remotion.config.ts`. The satellite globe needs WebGL2: after the satellite bake (5.9), render `bunx remotion still src/index.ts SatTest out/setup/sat-f100.png --frame=100` and look: a natural-colour globe zoomed on Thailand with a translucent fill. A black frame or "WebGL2 unavailable" means the renderer cannot do WebGL2: try another `--gl` value. Record the winner and seconds per 5 s clip in `PROJECT.md`; a 90 s Short takes about 18 times that.

### 4.6 Secrets and settings

Create `.env.example` (committed) and `.env` (never committed) with the same keys, values empty except defaults:

```
GEMINI_API_KEY=
GEMINI_TTS_VOICE=Charon                 # prebuilt voice; Charon/Puck/Orus male (male polite endings), Kore/Aoede/Leda female (female polite endings); pick with the human (10.2)
```

Bun loads `.env` automatically for `bun tools/x.ts` run from the project root. Never pass keys into Remotion compositions.

### 4.7 Whisper (word timing for the voice)

Use Python 3.12 in a venv in the project folder. On macOS that is Homebrew's `python@3.12` (4.2): not `brew install python` (3.15 when tested; torch has no wheel for it) and not Apple's `/usr/bin/python3` (3.9). Make the venv (macOS: `/opt/homebrew/opt/python@3.12/bin/python3.12 -m venv .venv`; Windows: `py -3.12 -m venv .venv`; Linux: `python3 -m venv .venv`), then `.venv/bin/pip install -U openai-whisper` (Windows: `.venv\Scripts\pip install -U openai-whisper`). `tools/align.py` (10.4) uses it; `tools/voice.ts` runs it with the venv's Python. The first run downloads the model (`small`, about 460 MB). Python is used for whisper only; everything else is Bun/TypeScript.

Setup is done when 4.4 passes, 4.5 is recorded and the Homebrew step (4.2) is finished or not needed. Then send the first message (section 2).

## 5. Map data pipeline

### 5.1 Sources, licences and on-screen credits (checked Oct 2026)

| Data | Use | Licence | On-screen credit (copy exactly) |
|---|---|---|---|
| Natural Earth 10m/50m/110m (https://www.naturalearthdata.com/downloads/, GeoJSON at https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) | coast, countries, provinces, rivers, lakes, cities | public domain | Map: Natural Earth (public domain) |
| OpenStreetMap via Overpass API (https://overpass-api.de/api/interpreter) | city rivers, canals, roads, rail, fine coast | ODbL, credit required | © OpenStreetMap contributors |
| Terrain Tiles on AWS Open Data (https://registry.opendata.aws/terrain-tiles/): SRTM, GMTED2010, ETOPO1 and others | land relief, sea depth | open; each source has its own credit (https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | Elevation: SRTM / GMTED2010 / ETOPO1 via Terrain Tiles (AWS Open Data) |
| Copernicus DEM GLO-30 on AWS Open Data (https://registry.opendata.aws/copernicus-dem/) | 30 m terrain of the cinema 3D kit (style m49, 7.7) | Copernicus WorldDEM-30 licence: free of charge to reproduce, distribute and adapt; the notice below is required and the clip must not look endorsed by Copernicus | Terrain Copernicus DEM GLO-30 (© DLR, Airbus, ESA); description: "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved" (the m49 bake writes both into `credits.json`) |
| HydroSHEDS v1: HydroRIVERS, HydroBASINS (https://www.hydrosheds.org) | every river and basin | free incl. commercial, **fixed credit text required** (5.7) | Rivers: HydroRIVERS / HydroBASINS (HydroSHEDS v1 © WWF 2006-2022) · hydrosheds.org |
| historical-basemaps by A. Ourednik (https://github.com/aourednik/historical-basemaps) | world borders for some past years | GPL-3.0; altered data you redistribute stays GPL-3.0 | Historic borders: historical-basemaps by A. Ourednik (GPL-3.0) |
| NASA Blue Marble Next Generation via NASA GIBS | satellite globe and regions (500 m) | NASA imagery, public domain; credit NASA | Satellite: NASA Blue Marble Next Generation via NASA GIBS (public domain) |
| Landsat Global WELD annual composite (NASA/USGS) via NASA GIBS | satellite close-ups (30 m) | Landsat data, public domain; credit NASA/USGS | Close satellite: Landsat Global WELD (NASA / USGS, public domain) |
| OSM land mask via NASA GIBS | crisp coastlines on imagery | ODbL | © OpenStreetMap contributors |
| lipis/flag-icons (https://github.com/lipis/flag-icons) | flags as SVG | MIT, keep its LICENSE file in `data/` | Flags: lipis/flag-icons (MIT) |
| World Bank WDI API (https://data.worldbank.org/) | population, density, GDP per country | CC BY 4.0 | World Bank WDI + indicator code + year |
| FAOSTAT (https://www.fao.org/faostat/) | crops and livestock per country per year | CC BY 4.0 | FAOSTAT (FAO, CC BY 4.0) + item + year |
| WMO climate normals 1991-2020 via NOAA NCEI (https://www.ncei.noaa.gov/) | monthly rain and temperature per station | open WMO/NOAA data | Climate normals 1991-2020: WMO via NOAA NCEI |
| CIA World Factbook (archived copy, e.g. factbook.json) | country facts (highest point, area) | public domain | CIA World Factbook + edition date |

**Never use:** Google Maps/Earth, Mapbox or Esri imagery and tiles (licensed, not free for monetised videos), Sentinel-2 cloudless after 2016 (CC BY-NC-SA, no commercial use; the 2016 layer is CC BY 4.0), screenshots or tracings of anyone's map, AI-generated map images. Facts from EIA, UN, Britannica, Thai agencies and so on are sources, not map data: they go in `research.md` and the description. This table is not legal advice; licences change, so re-open the source page before a monetised upload and note the check date in `DATA.md`.

### 5.2 `DATA.md` (one block per dataset, the single source for credits)

```
## Natural Earth
Files: ne_50m_admin_0_countries, ne_50m_land, ne_50m_admin_0_boundary_lines_land
Link: https://www.naturalearthdata.com/downloads/   Licence: public domain   Checked: 2026-10-11
On-screen credit: Map: Natural Earth (public domain)
Used in: GlobeTest, ep01 scenes 1-6
```

Scenes read credits from one constant per dataset; the description's credit list is built from `DATA.md`. Credits show small in a corner for the whole time a dataset is on screen.

### 5.3 Bake and cache (the core rule)

Raw map data is huge (a continent of rivers is hundreds of MB, relief is thousands of tiles). Reading it at render time makes renders crawl or hang. So:

1. **Download once** into `data/raw/` (vector files) or `cache/` (tiles, imagery, TTS). Every downloader checks the cache first; a second run makes no request.
2. **Bake once per scene** with a Bun script `tools/bake/<scene>.ts`: filter to the features you need, clip to the scene bbox with a margin, simplify lines (Douglas-Peucker; tolerance about 1 px at the closest zoom: `tol = span / 1080` degrees), round coordinates to 3 or 4 decimals, fix polygon winding for d3, write `public/geo/<scene>.json`. Aim under 1 MB per scene.
3. **Rasters** (relief, glows, distance fields, satellite) are baked to PNG/JPEG on a plain lon/lat lattice over the bbox (plate carree; for flat regional maps use the same standard parallel as the scene projection, 6.1) so they line up with vectors exactly.
4. **Scenes never fetch, parse raw files or compute heavy geometry per frame.** They import the baked JSON and draw. Fonts and images hold the frame with `delayRender` until loaded (the kit does this).
5. **Be polite to free services:** at most 16 parallel tile requests, back off and retry slowly on 429/503, one Overpass query at a time.

A series about one region bakes once and reuses the files for every episode.

`tools/lib/geo.ts`
```ts
// Bake-time helpers (Bun only; scenes never import this): Natural Earth download + cache, bbox filter, clipping,
// Douglas-Peucker, rounding, d3 winding fix, small JSON output.
import { geoArea } from "d3-geo";
import { mkdirSync } from "node:fs";

export const ROOT = new URL("../../", import.meta.url).pathname;
export const RAW = ROOT + "data/raw/";
export const OUT = ROOT + "public/geo/";
const NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";

export type Pt = [number, number];
export type BBox = [west: number, south: number, east: number, north: number];
export type Ring = Pt[];
export type Poly = Ring[];
export type Geom =
  | { type: "Point"; coordinates: Pt }
  | { type: "LineString"; coordinates: Pt[] }
  | { type: "MultiLineString"; coordinates: Pt[][] }
  | { type: "Polygon"; coordinates: Poly }
  | { type: "MultiPolygon"; coordinates: Poly[] };
export type Feature = { properties: Record<string, string | number | null>; geometry: Geom | null };

/** Natural Earth GeoJSON by base name (e.g. "ne_50m_admin_0_countries"), downloaded once into data/raw. */
export async function ne(name: string): Promise<{ features: Feature[] }> {
  mkdirSync(RAW, { recursive: true });
  const file = `${RAW}${name}.geojson`;
  if (!(await Bun.file(file).exists())) {
    const res = await fetch(NE + name + ".geojson");
    if (!res.ok) throw new Error(`Natural Earth ${name}: HTTP ${res.status}`);
    await Bun.write(file, await res.arrayBuffer());
    console.log(`downloaded ${name} (${(Bun.file(file).size / 1e6).toFixed(1)} MB)`);
  }
  return Bun.file(file).json();
}

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
export const round = (p: Pt): Pt => [r4(p[0]), r4(p[1])];

/** Douglas-Peucker on an open polyline (tolerance in degrees). */
export function dp(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3 || tol <= 0) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-12;
    let best = -1, far = 0;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len;
      if (d > far) { far = d; best = i; }
    }
    if (far > tol && best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
/** Simplify a closed ring (two halves so the closing point survives). */
export function dpRing(r: Ring, tol: number): Ring {
  if (r.length < 8) return r;
  const m = Math.floor(r.length / 2);
  const out = [...dp(r.slice(0, m + 1), tol).slice(0, -1), ...dp(r.slice(m), tol)];
  return out.length >= 4 ? out : r;
}

/** Sutherland-Hodgman clip of a ring against a lon/lat box. */
export function clipRing(ring: Ring, [w, s, e, n]: BBox): Ring {
  const edges: [(p: Pt) => boolean, (a: Pt, b: Pt) => Pt][] = [
    [(p) => p[0] >= w, (a, b) => [w, a[1] + ((b[1] - a[1]) * (w - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= e, (a, b) => [e, a[1] + ((b[1] - a[1]) * (e - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= s, (a, b) => [a[0] + ((b[0] - a[0]) * (s - a[1])) / (b[1] - a[1]), s]],
    [(p) => p[1] <= n, (a, b) => [a[0] + ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]), n]],
  ];
  let out = ring;
  for (const [inside, cut] of edges) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const cur = src[i], prev = src[(i + src.length - 1) % src.length];
      if (inside(cur)) { if (!inside(prev)) out.push(cut(prev, cur)); out.push(cur); }
      else if (inside(prev)) out.push(cut(prev, cur));
    }
    if (!out.length) return [];
  }
  if (out.length && (out[0][0] !== out[out.length - 1][0] || out[0][1] !== out[out.length - 1][1])) out.push(out[0]);
  return out;
}

/** Clip a polyline to a box, splitting it where it leaves. */
export function clipLine(line: Pt[], [w, s, e, n]: BBox): Pt[][] {
  const inBox = (p: Pt) => p[0] >= w && p[0] <= e && p[1] >= s && p[1] <= n;
  const parts: Pt[][] = [];
  let cur: Pt[] = [];
  for (const p of line) {
    if (inBox(p)) cur.push(p);
    else if (cur.length) { cur.push(p); parts.push(cur); cur = []; }
  }
  if (cur.length > 1) parts.push(cur);
  return parts;
}

/** d3-geo draws the complement of a polygon whose exterior winds the wrong way: flip rings when area > hemisphere. */
export function fixWinding(poly: Poly): Poly {
  return geoArea({ type: "Polygon", coordinates: poly }) > 2 * Math.PI ? poly.map((r) => [...r].reverse()) : poly;
}

const polysOf = (g: Geom | null): Poly[] => (!g ? [] : g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []);
const linesOf = (g: Geom | null): Pt[][] => (!g ? [] : g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : []);

/** Polygons -> MultiPolygon coordinates for d3: optional bbox clip, simplify, round, drop tiny parts (sq. degrees). */
export function polys(geoms: (Geom | null)[], tol: number, minArea = 0, bbox?: BBox): Poly[] {
  const out: Poly[] = [];
  for (const poly of geoms.flatMap(polysOf)) {
    const rings = poly
      .map((r) => (bbox ? clipRing(r as Ring, bbox) : (r as Ring)))
      .map((r) => dpRing(r, tol).map(round))
      .filter((r) => r.length >= 4);
    if (!rings.length) continue;
    const ext = rings[0];
    let a = 0;
    for (let i = 1; i < ext.length; i++) a += (ext[i - 1][0] - ext[i][0]) * (ext[i - 1][1] + ext[i][1]);
    if (Math.abs(a / 2) < minArea) continue;
    out.push(fixWinding(rings));
  }
  return out;
}

/** Lines -> MultiLineString coordinates: optional bbox clip, simplify, round, drop short parts (degrees). */
export function lines(geoms: (Geom | null)[], tol: number, minLen = 0, bbox?: BBox): Pt[][] {
  const out: Pt[][] = [];
  for (const l of geoms.flatMap(linesOf)) {
    for (const part of bbox ? clipLine(l as Pt[], bbox) : [l as Pt[]]) {
      const s = dp(part, tol).map(round);
      let len = 0;
      for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
      if (s.length > 1 && len >= minLen) out.push(s);
    }
  }
  return out;
}

/** Does a feature touch the box? (cheap filter before clipping) */
export function hits(g: Geom | null, [w, s, e, n]: BBox) {
  const pts = !g ? [] : g.type === "Point" ? [g.coordinates] : [...polysOf(g).flat(2), ...linesOf(g).flat()];
  return pts.some((p) => p[0] >= w && p[0] <= e && p[1] >= s && p[1] <= n);
}

/** Write public/geo/<name>; warns over 1 MB. */
export async function writeJson(name: string, data: unknown) {
  mkdirSync(OUT, { recursive: true });
  await Bun.write(OUT + name, JSON.stringify(data));
  const kb = Bun.file(OUT + name).size / 1024;
  console.log(`wrote public/geo/${name} ${kb.toFixed(0)} KB${kb > 1024 ? "  WARNING: over 1 MB, simplify or clip more" : ""}`);
}
```

`tools/bake/test.ts` (the setup test data: world land + land borders for the globe, Thailand for the fill)
```ts
import { lines, ne, polys, writeJson } from "../lib/geo";

const countries = await ne("ne_50m_admin_0_countries");
const th = countries.features.find((f) => f.properties.ADM0_A3 === "THA");
if (!th) throw new Error("Thailand not found in ne_50m_admin_0_countries");
const land = polys((await ne("ne_50m_land")).features.map((f) => f.geometry), 0.03, 0.02);
const borders = lines((await ne("ne_50m_admin_0_boundary_lines_land")).features.map((f) => f.geometry), 0.03);
const target = polys([th.geometry], 0.01);
console.log(`land ${land.length} polygons, borders ${borders.length} lines, target ${target.length} polygons`);
await writeJson("test.json", { land, borders, target });
```

Natural Earth property names: `ADM0_A3` (ISO-like 3-letter code), `NAME`, `NAME_TH` (Thai name, check spelling), `CONTINENT`, `POP_EST`. Admin-1: `admin`, `iso_3166_2`, `name`. Rivers: `name`, `scalerank`. Pick the resolution by the closest zoom of the scene: 110m for whole-world only, 50m down to about one country, 10m for a province or a coast.

### 5.4 OpenStreetMap through Overpass

Use for things Natural Earth is too coarse for (city canals, rail, a city coastline). One query per scene, small bbox (south, west, north, east), cached as raw JSON:

```ts
const q = `[out:json][timeout:60];(way["waterway"~"^(river|canal)$"](13.5,100.3,14.0,100.8););out geom;`;
const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: q }) });
// save res.json() to data/raw/osm-<scene>.json; elements[].geometry is [{lat, lon}]; convert to [lon, lat] lines
```

Then simplify with `lines(...)` and write to `public/geo/`. Credit "© OpenStreetMap contributors" on screen for the whole scene and in the description. Overpass is a shared free service: one query at a time, keep areas small, never loop.

### 5.5 Relief and depth: Terrain Tiles (SRTM / ETOPO)

PNG tiles in Web Mercator `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`. Height in metres from a pixel: `m = R * 256 + G + B / 256 - 32768` (sea depths are negative). Zoom 5 to 7 for a whole region, 9 to 11 for one mountain. Cache tiles on disk, at most 16 parallel requests.

`tools/lib/dem.ts`
```ts
// Terrain Tiles (terrarium) -> elevation grid on a lon/lat lattice -> hillshade PNG. Bun only.
import { mkdirSync } from "node:fs";
import { PNG } from "pngjs";
import { OUT, ROOT, type BBox } from "./geo";

const TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
const CACHE = ROOT + "cache/tiles/";
type Tile = { w: number; h: number; e: Float32Array };
const mem = new Map<string, Promise<Tile>>();

async function fetchTile(z: number, x: number, y: number): Promise<Tile> {
  const file = `${CACHE}${z}-${x}-${y}.png`;
  if (!(await Bun.file(file).exists())) {
    mkdirSync(CACHE, { recursive: true });
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`${TILES}/${z}/${x}/${y}.png`);
      if (res.ok) { await Bun.write(file, await res.arrayBuffer()); break; }
      if (attempt >= 3) throw new Error(`tile ${z}/${x}/${y}: HTTP ${res.status}`);
      await Bun.sleep(2000 * (attempt + 1)); // slow back-off, never a tight loop
    }
  }
  const png = PNG.sync.read(Buffer.from(await Bun.file(file).arrayBuffer()));
  const e = new Float32Array(png.width * png.height);
  for (let i = 0; i < e.length; i++) e[i] = png.data[i * 4] * 256 + png.data[i * 4 + 1] + png.data[i * 4 + 2] / 256 - 32768;
  return { w: png.width, h: png.height, e };
}
const tile = (z: number, x: number, y: number) => {
  const k = `${z}/${x}/${y}`;
  if (!mem.has(k)) mem.set(k, fetchTile(z, x, y));
  return mem.get(k)!;
};

export type Grid = { w: number; h: number; bbox: BBox; e: Float32Array };

/** Elevation (m) on a w-wide lon/lat lattice over bbox; rows keep square ground pixels at the standard parallel lat0. */
export async function demGrid(bbox: BBox, z: number, w: number, lat0 = (bbox[1] + bbox[3]) / 2): Promise<Grid> {
  const [W, S, E, N] = bbox;
  const h = Math.round((w * (N - S)) / ((E - W) * Math.cos((lat0 * Math.PI) / 180)));
  const n = 2 ** z;
  const tx = (lon: number) => ((lon + 180) / 360) * n;
  const ty = (lat: number) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n; };
  const need: [number, number][] = [];
  for (let x = Math.floor(tx(W)); x <= Math.floor(tx(E)); x++) for (let y = Math.floor(ty(N)); y <= Math.floor(ty(S)); y++) need.push([x, y]);
  for (let i = 0; i < need.length; i += 16) await Promise.all(need.slice(i, i + 16).map(([x, y]) => tile(z, x, y)));
  const e = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    const fy = ty(N - ((j + 0.5) / h) * (N - S));
    for (let i = 0; i < w; i++) {
      const fx = tx(W + ((i + 0.5) / w) * (E - W));
      const t = await tile(z, Math.floor(fx), Math.floor(fy));
      const px = Math.min(t.w - 1, Math.floor((fx % 1) * t.w)), py = Math.min(t.h - 1, Math.floor((fy % 1) * t.h));
      e[j * w + i] = t.e[py * t.w + px];
    }
  }
  return { w, h, bbox, e };
}

/** Lambertian hillshade 0..1 (sun azimuth from north, clockwise; altitude in degrees; exag multiplies relief). */
export function hillshade(g: Grid, az = 315, alt = 45, exag = 1): Float32Array {
  const [W, S, E, N] = g.bbox;
  const lat = ((S + N) / 2) * (Math.PI / 180);
  const dx = ((E - W) / g.w) * 111320 * Math.cos(lat), dy = ((N - S) / g.h) * 110540;
  const zr = ((90 - alt) * Math.PI) / 180, ar = ((360 - az + 90) * Math.PI) / 180;
  const out = new Float32Array(g.w * g.h);
  const at = (i: number, j: number) => g.e[Math.min(g.h - 1, Math.max(0, j)) * g.w + Math.min(g.w - 1, Math.max(0, i))];
  for (let j = 0; j < g.h; j++)
    for (let i = 0; i < g.w; i++) {
      const sx = ((at(i + 1, j) - at(i - 1, j)) * exag) / (2 * dx), sy = ((at(i, j - 1) - at(i, j + 1)) * exag) / (2 * dy);
      const slope = Math.atan(Math.hypot(sx, sy)), aspect = Math.atan2(sy, -sx);
      out[j * g.w + i] = Math.max(0, Math.cos(zr) * Math.cos(slope) + Math.sin(zr) * Math.sin(slope) * Math.cos(ar - aspect));
    }
  return out;
}

/** Write public/geo/<name>.png from a per-pixel RGBA function. */
export async function writePng(name: string, w: number, h: number, px: (i: number, j: number) => [number, number, number, number]) {
  const png = new PNG({ width: w, height: h });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) png.data.set(px(i, j).map((v) => Math.max(0, Math.min(255, Math.round(v)))), (j * w + i) * 4);
  mkdirSync(OUT, { recursive: true });
  await Bun.write(OUT + name, PNG.sync.write(png));
  console.log(`wrote public/geo/${name} ${w}x${h} ${(Bun.file(OUT + name).size / 1024).toFixed(0)} KB`);
}
```

`tools/bake/relief-test.ts` (northern Thailand hillshade, to prove the relief path; delete after setup if unused)
```ts
import { demGrid, hillshade, writePng } from "../lib/dem";

const g = await demGrid([97.5, 17.5, 101.5, 20.5], 7, 800);
const shade = hillshade(g, 315, 40, 1.5);
const max = g.e.reduce((m, v) => Math.max(m, v), 0);
console.log(`grid ${g.w}x${g.h}, highest cell ${Math.round(max)} m`);
await writePng("relief-test.png", g.w, g.h, (i, j) => {
  const k = j * g.w + i, s = shade[k], land = g.e[k] > 0;
  return land ? [70 + 150 * s, 80 + 140 * s, 60 + 120 * s, 255] : [20, 40, 60, 255];
});
```

Place a baked raster with the scene projection: its top-left corner is `proj([W, N])` and its bottom-right is `proj([E, S])` (an SVG `<image preserveAspectRatio="none">`). This lines up only with a plate carree projection that uses the same standard parallel `lat0` (6.1). Credit the relief source on screen. Opaque rasters are much smaller as JPEG: `ffmpeg -y -v error -i public/geo/relief.png -q:v 3 public/geo/relief.jpg` (the test above: 1028 KB PNG, 136 KB JPEG).

### 5.6 Rivers in detail: HydroSHEDS

Download HydroRIVERS / HydroBASINS per continent from https://www.hydrosheds.org/products/hydrorivers and .../hydrobasins (shapefile or geodatabase; convert once to GeoJSON with `ogr2ogr` if GDAL is installed, or ask the human to download the GeoJSON-ready file). Keep files in `data/raw/`, bake only the basin you need (filter by `MAIN_RIV` or bbox, keep `ORD_FLOW` for line width). The HydroSHEDS licence requires this text in the video description (replace [VIDEO] with the video or channel name; re-check the latest Technical Documentation on hydrosheds.org first):

```
This product [VIDEO] incorporates data from the HydroSHEDS version 1 database which is © World Wildlife Fund,
Inc. (2006-2022) and has been used herein under license. WWF has not evaluated the data as altered and
incorporated within [VIDEO], and therefore gives no warranty regarding its accuracy, completeness, currency or
suitability for any particular purpose. Portions of the HydroSHEDS v1 database incorporate data which are the
intellectual property rights of © USGS (2006-2008), NASA (2000-2005), ESRI (1992-1998), CIAT (2004-2006),
UNEP-WCMC (1993), WWF (2004), Commonwealth of Australia (2007), and Her Royal Majesty and the British Crown and
are used under license. The HydroSHEDS v1 database and more information are available at https://www.hydrosheds.org.
```

### 5.7 Past borders: historical-basemaps

Files `world_<year>.geojson` in https://github.com/aourednik/historical-basemaps exist for some years only (for example 1914, 1920, 1930). Borders there are approximate and get coarser further back. For a year that is not in the set you draw an approximate line from cited sources in `research.md`, and you tell the human before the script gate which years are drawn by you. Every scene that shows these borders carries the on-screen note "Approximate border" plus the GPL-3.0 credit.

### 5.8 Flags and statistics

- Flags: copy the SVGs you need from lipis/flag-icons (`flags/4x3/<iso2>.svg`) into `public/flags/` and its LICENSE into `data/`. Clip a flag inside a country with an SVG `clipPath` made from the country path.
- World Bank: `https://api.worldbank.org/v2/country/THA;VNM;LAO/indicator/SP.POP.TOTL?format=json&date=2023&per_page=100` (indicator codes on the WDI site). Save the JSON in `data/raw/`, put the indicator code and year on screen.
- FAOSTAT: bulk CSV per domain; filter item and element codes in the bake; put item and year on screen.
- Numbers you compute yourself (area from Natural Earth polygons, great-circle distance) say "Calculated from ..." on screen; when an official figure exists, show the official one.

### 5.9 Satellite imagery: NASA GIBS (public domain)

GIBS serves NASA imagery through WMS. One GetMap request returns a JPEG on a lon/lat grid, which the WebGL globe (7.4) samples directly. Layers:
- `BlueMarble_NextGeneration` (500 m, no TIME): the world texture and regional views.
- `Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual` with `TIME=<year>-12-01` (for example 2000-12-01; the layer offers a few years, check its GetCapabilities): 30 m close-ups of a city or an island. Blue Marble alone looks soft below about 300 km across.
- `OSM_Land_Mask` (PNG with alpha): crisp coastlines if you regrade the sea yourself.

`tools/lib/gibs.ts`
```ts
// NASA GIBS WMS (EPSG:4326) GetMap, cached by its parameters. Output: plain lon/lat JPEG over the bbox.
import { mkdirSync } from "node:fs";
import { ROOT, type BBox } from "./geo";

const WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:4326&STYLES=";
const CACHE = ROOT + "cache/gibs/";
export const SAT = ROOT + "public/sat/";

export async function getMap(layer: string, bbox: BBox, w: number, h: number, time?: string): Promise<string> {
  mkdirSync(CACHE, { recursive: true });
  const [W, S, E, N] = bbox;
  const file = `${CACHE}${layer}_${time ?? "x"}_${bbox.join("_")}_${w}x${h}.jpg`;
  if (await Bun.file(file).exists()) return file;
  // WMS 1.3.0 with EPSG:4326 takes the box as lat,lon: south,west,north,east
  const url = `${WMS}&LAYERS=${layer}&FORMAT=image/jpeg&BBOX=${S},${W},${N},${E}&WIDTH=${w}&HEIGHT=${h}${time ? `&TIME=${time}` : ""}`;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url);
    if (res.ok && (res.headers.get("content-type") ?? "").startsWith("image/")) {
      await Bun.write(file, await res.arrayBuffer());
      console.log(`gibs ${layer} ${w}x${h}`);
      return file;
    }
    if (attempt >= 3) throw new Error(`GIBS ${layer}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    await Bun.sleep(1500 * (attempt + 1));
  }
}

/** Bake public/sat/<name>.jpg: w px wide; height keeps square ground pixels at the mid latitude (world: w / 2). */
export async function bakeSat(name: string, bbox: BBox, w: number, layer = "BlueMarble_NextGeneration", time?: string) {
  const [W, S, E, N] = bbox;
  const h = E - W >= 359 ? w / 2 : Math.round((w * (N - S)) / ((E - W) * Math.cos((((S + N) / 2) * Math.PI) / 180)));
  mkdirSync(SAT, { recursive: true });
  await Bun.write(SAT + name + ".jpg", Bun.file(await getMap(layer, bbox, w, h, time)));
  console.log(`wrote public/sat/${name}.jpg ${w}x${h}`);
}
```

`tools/bake/sat-test.ts`
```ts
import { bakeSat } from "../lib/gibs";

await bakeSat("world", [-180, -90, 180, 90], 4096);
await bakeSat("thailand", [95, 4, 111, 22], 2048);
```

Bake each region once and reuse it. Credits on screen: "Satellite: NASA Blue Marble Next Generation via NASA GIBS (public domain)" and, for Landsat close-ups, "Close satellite: Landsat Global WELD (NASA / USGS, public domain)". Make the look your own with a grade in the bake or the shader (darker or greener sea from Terrain Tiles depth, a softened hillshade, a land darkening), never with someone else's imagery. Advanced, optional: transfer Landsat's 30 m detail onto Blue Marble colour (multiply the low-pass Blue Marble colour by Landsat / low-pass Landsat), which hides the brightness seams between Landsat scenes.

## 6. Projection, camera and the globe zoom

### 6.1 Projections

- **Globe** (`geoOrthographic`): the world, continents, any hop longer than about 2,000 km, and every zoom from space down to a country. `clipAngle(90)` hides the far side.
- **Flat regional map** (plate carree with a standard parallel at the scene centre: `x = lon * cos(lat0)`): a country, a province, a river basin. Baked rasters on a lon/lat lattice line up with it exactly when they use the same `lat0`.
- **Mercator** only when the story is about Mercator (the true-size format).
- Raster and vector layers of one scene always use the same projection. Never place a raster with one projection and vectors with another.

Flat projection for the kit (add to `src/kit/globe.ts` when a scene needs it):

```ts
import { geoProjection } from "d3-geo";
export function eqc(lon0: number, lat0: number, scale = 1000) {
  const c = Math.cos((lat0 * Math.PI) / 180);
  const raw = (l: number, p: number): [number, number] => [l * c, p];
  raw.invert = (x: number, y: number): [number, number] => [x / c, y];
  return geoProjection(raw).rotate([-lon0, 0]).center([0, lat0]).scale(scale).translate([0, 0]).precision(0.1);
}
```
For flat maps the camera is a plane transform `translate(W/2 H/2) scale(k) translate(-x -y)` where `(x, y) = proj(at)` and `k = min(W, H) / (span * unitsPerDegreeLatitude)`, with the same key list as the globe.

### 6.2 Camera keys (one list, both formats)

`{ t, at: [lon, lat], span, d, fly, whoosh, dy }`:
- `t` start second, `d` seconds to arrive (default 1.6), eased cubic in-out, zoom interpolated in log space so push-ins feel linear.
- `span` = degrees of latitude visible across the frame's **shorter side**. Because it measures the short side, the same keys frame the same story in 9:16 (short side = width) and 16:9 (short side = height). About 150 shows the whole globe with a margin; 15 to 20 a country like Thailand; 0.3 to 0.5 a city.
- `fly: true` pulls back mid-move in proportion to the distance (the globe hop); `whoosh: true` adds a zoom blur at the fastest part of the move (continent jumps only, at most 8 per clip, 0.3 to 0.5 s each, with a whoosh SFX).
- `dy` shifts the globe centre down a fraction of H (room for a caption or a hook).
- Never hold a still frame: every hold ends in a slow push-in key (span minus 10 to 15 % over the hold).

### 6.3 The globe zoom (how `globeCam` works)

The globe radius in pixels is `R = minSide / (span * PI / 180)`, so `span` degrees of the sphere's centre fill the short side. The centre moves along the great circle between keys (`geoInterpolate`), the radius moves in log space, and `fly` subtracts `log(1 + hop / viewDegrees) * 3.6 * e * (1 - e)` from `log R` so long hops rise and land. The d3 orthographic projection `rotate([-lon, -lat]).scale(R).translate([cx, cy])` then matches the WebGL globe pixel for pixel, so SVG fills, labels and tokens stay glued to the imagery at every zoom. The code is `src/kit/globe.ts` (7.2).

## 7. The kit (reusable components)

The kit is the channel's toolbox. Scenes never hard-code colours or fonts; they read `src/kit/identity.ts`. The starter identity below is a neutral test look; replace it with the channel's own identity in section 14 before episode 1.

### 7.1 Core and identity

`src/kit/core.ts`
```ts
// Time, easing and the voice time-warp shared by every scene. Animate only from these: no CSS animations or
// transitions, no Math.random (use rand(seed)).
import { createContext, useContext } from "react";
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";

export type LL = [lon: number, lat: number];
export type P2 = [x: number, y: number];

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const cubic = Easing.inOut(Easing.cubic);
/** 0..1 between seconds a and b (cubic in-out unless another easing is given). */
export const ease = (t: number, a: number, b: number, fn: (x: number) => number = cubic) => fn(clamp01((t - a) / (b - a)));
export const easeOut = Easing.out(Easing.cubic);
export const backOut = Easing.out(Easing.back(1.6));
/** Visible 0..1: fades in at a and out at b (seconds) with ramp r. */
export const win = (t: number, a: number, b: number, r = 0.3) => Math.min(ease(t, a, a + r), 1 - ease(t, b - r, b));
/** Deterministic pseudo-random 0..1: the same picture on every render. */
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Piecewise-linear map through increasing [x, y] anchors, clamped at both ends. */
export function warpTime(anchors: [number, number][], x: number) {
  if (x <= anchors[0][0]) return anchors[0][1];
  for (let i = 1; i < anchors.length; i++) {
    const [x0, y0] = anchors[i - 1], [x1, y1] = anchors[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return anchors[anchors.length - 1][1];
}

/** Voice timings -> [real second, scene second] anchors (section 10.5). Captions lead the word by `lead` s. */
export function anchors(timing: { seconds: number; lines: { at: number; start: number }[] }, sceneEnd: number, lead = 0.1): [number, number][] {
  const out: [number, number][] = [[0, 0]];
  for (const l of timing.lines.slice(1)) out.push([Math.max(out[out.length - 1][0] + 0.05, l.start - lead), l.at]);
  out.push([Math.max(out[out.length - 1][0] + 0.05, timing.seconds), sceneEnd]);
  return out;
}

/** Voiced cuts provide the anchors; scenes read the warped time through useT and need no changes. */
export const TimeWarp = createContext<[number, number][] | null>(null);

/** Scene seconds (warped in voiced cuts), real seconds, frame, frame size and orientation. */
export function useT() {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const warp = useContext(TimeWarp);
  const real = f / fps;
  return { t: warp ? warpTime(warp, real) : real, real, f, W, H, portrait: H > W };
}
```

`src/kit/identity.ts`
```ts
// The channel identity: the ONLY place colours and fonts live. Starter values = a neutral test look.
// Section 14 replaces them with the channel's locked identity (and STYLE.md records it).
import { loadFont as loadHead } from "@remotion/google-fonts/Kanit";
import { loadFont as loadBody } from "@remotion/google-fonts/Sarabun";

export const FONT_HEAD = loadHead("normal", { weights: ["600", "700"], subsets: ["thai", "latin"] }).fontFamily;
export const FONT_BODY = loadBody("normal", { weights: ["400", "700"], subsets: ["thai", "latin"] }).fontFamily;

export const ID = {
  space: "#0A0E13", // behind the globe
  rim: "#7FB8FF", // thin atmosphere glow
  ocean: "#173049",
  land: "#3E4F3B",
  border: "rgba(255,255,255,0.30)",
  grid: "rgba(255,255,255,0.07)",
  text: "#F6F4EF",
  glass: "rgba(9,13,19,0.74)", // plates under labels and captions
  accent: "#45D6B4", // the one thing to look at: keyword marker, check badge, distance line
  onAccent: "#06231C",
  fills: ["#5B8CF0", "#E2589A", "#9BCB4A", "#B482F0"], // story regions, drawn at 30-55 % so the ground shows
  calendar: { card: "#1D242D", header: "#5B8CF0" },
};

/** Lighter tint of a hex colour (outlines, glows). */
export const tint = (hex: string, k = 0.55) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k)).join(",")})`;
};
```

### 7.2 Globe camera and the vector globe

`src/kit/globe.ts`
```ts
// Globe camera (section 6) + the d3 orthographic projection that matches both globes (vector and WebGL).
import { geoDistance, geoInterpolate, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { ease, lerp, type LL, type P2 } from "./core";

/** Globe view: centre lon/lat (deg), sphere radius R (px), screen centre, zoom-blur amount 0..1. */
export type View = { lon: number; lat: number; R: number; cx: number; cy: number; blur: number };
export type CamKey = { t: number; at: LL; span: number; d?: number; fly?: boolean; whoosh?: boolean; dy?: number; ease?: (x: number) => number };

export function globeCam(keys: CamKey[], t: number, W: number, H: number): View {
  const m = Math.min(W, H);
  const Rof = (span: number) => m / ((span * Math.PI) / 180);
  let cur: View = { lon: keys[0].at[0], lat: keys[0].at[1], R: Rof(keys[0].span), cx: W / 2, cy: H / 2 + (keys[0].dy ?? 0) * H, blur: 0 };
  for (const k of keys.slice(1)) {
    if (t < k.t) break;
    const e = ease(t, k.t, k.t + (k.d ?? 1.6), k.ease);
    const at = geoInterpolate([cur.lon, cur.lat], k.at)(e) as LL;
    const hop = (geoDistance([cur.lon, cur.lat], k.at) * 180) / Math.PI;
    const R1 = Rof(k.span);
    let logR = lerp(Math.log(cur.R), Math.log(R1), e);
    if (k.fly) logR -= Math.log(1 + hop / Math.min(127, (m / Math.min(cur.R, R1)) * (180 / Math.PI))) * 3.6 * e * (1 - e);
    const speed = 0.6 * (4 * e * (1 - e)) ** 6; // zoom blur peaks at the fastest part of the move
    cur = {
      lon: at[0], lat: at[1], R: Math.exp(logR), cx: W / 2, cy: lerp(cur.cy, H / 2 + (k.dy ?? 0) * H, e),
      blur: k.whoosh ? Math.max(cur.blur * (1 - e), speed) : cur.blur * (1 - e),
    };
  }
  return cur;
}

export const globeProj = (v: View) => geoOrthographic().rotate([-v.lon, -v.lat]).scale(v.R).translate([v.cx, v.cy]).clipAngle(90).precision(0.3);
/** SVG path data for GeoJSON through the view (empty string when nothing is visible). */
export const pathFor = (v: View) => {
  const p = geoPath(globeProj(v)).digits(1);
  return (o: GeoPermissibleObjects) => p(o) ?? "";
};
/** Screen point of a lon/lat, or null on the far side of the globe. */
export function xy(v: View, ll: LL): P2 | null {
  if (geoDistance(ll, [v.lon, v.lat]) > Math.PI / 2 - 0.01) return null;
  const p = globeProj(v)(ll);
  return p ? [p[0], p[1]] : null;
}
/** Great-circle polyline as screen points (front side only), drawn to fraction p. */
export function gcScreen(v: View, a: LL, b: LL, p = 1, n = 96): P2[] {
  const f = geoInterpolate(a, b);
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const s = xy(v, f((i / n) * p) as LL);
    if (s) out.push(s);
  }
  return out;
}
/** Great-circle distance in km. */
export const km = (a: LL, b: LL) => geoDistance(a, b) * 6371.0088;
/** Baked coordinates -> GeoJSON geometries. */
export const mpoly = (c: unknown) => ({ type: "MultiPolygon" as const, coordinates: c as LL[][][] });
export const mlines = (c: unknown) => ({ type: "MultiLineString" as const, coordinates: c as LL[][] });
```

`src/kit/VectorGlobe.tsx`
```tsx
// Code-drawn globe from Natural Earth: space, rim glow, ocean, graticule, land, land borders. Zoom blur = CSS blur.
import { geoGraticule10, type GeoPermissibleObjects } from "d3-geo";
import { pathFor, type View } from "./globe";
import { ID } from "./identity";

const GRATICULE = geoGraticule10();

export function VectorGlobe({ v, W, H, land, borders }: { v: View; W: number; H: number; land: GeoPermissibleObjects; borders?: GeoPermissibleObjects }) {
  const P = pathFor(v);
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, filter: v.blur > 0.01 ? `blur(${(v.blur * 12).toFixed(1)}px)` : undefined }}>
      <defs>
        <radialGradient id="globe-rim" gradientUnits="userSpaceOnUse" cx={v.cx} cy={v.cy} r={v.R * 1.1}>
          <stop offset={0.86} stopColor={ID.rim} stopOpacity={0.4} />
          <stop offset={1} stopColor={ID.rim} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={ID.space} />
      <circle cx={v.cx} cy={v.cy} r={v.R * 1.1} fill="url(#globe-rim)" />
      <path d={P({ type: "Sphere" })} fill={ID.ocean} />
      <path d={P(GRATICULE)} fill="none" stroke={ID.grid} strokeWidth={1} />
      <path d={P(land)} fill={ID.land} />
      {borders ? <path d={P(borders)} fill="none" stroke={ID.border} strokeWidth={1.3} strokeLinejoin="round" /> : null}
    </svg>
  );
}
```

### 7.3 Overlays: fills, labels, captions, calendar, distance clock, badges, credits

`src/kit/overlays.tsx`
```tsx
// On-map devices drawn in code in the channel identity. Positions are screen px (from xy() or layout).
import React from "react";
import { backOut, clamp01, ease, easeOut, lerp, type LL } from "./core";
import { gcScreen, type View } from "./globe";
import { FONT_BODY, FONT_HEAD, ID, tint } from "./identity";

/** Full-frame SVG layer with the shared filters; children draw in screen px. */
export function Overlay({ W, H, children }: { W: number; H: number; children: React.ReactNode }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <filter id="kit-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
        <filter id="kit-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.45" /></filter>
      </defs>
      {children}
    </svg>
  );
}

/** Region fill: translucent colour (the ground shows), outline draws in over the first 60 % of k, soft outer glow. */
export function Region({ d, color, k = 1, fill = 0.45, width = 3 }: { d: string; color: string; k?: number; fill?: number; width?: number }) {
  if (k <= 0 || !d) return null;
  const draw = clamp01(k / 0.6), fk = clamp01((k - 0.35) / 0.65);
  return (
    <g>
      <path d={d} fill={color} fillOpacity={fill * fk} />
      <path d={d} fill="none" stroke={color} strokeWidth={width * 4} strokeOpacity={0.5 * fk} filter="url(#kit-glow)" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={tint(color)} strokeWidth={width} strokeLinejoin="round" pathLength={1} strokeDasharray={`${draw} 1`} />
    </g>
  );
}

/** Label chip anchored at its bottom centre (x, y): colour stripe + Thai name + optional small second line. */
export function Chip({ x, y, text, sub, color = ID.fills[0], size = 46, k = 1 }: { x: number; y: number; text: string; sub?: string; color?: string; size?: number; k?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -100%) scale(${backOut(clamp01(k))})`, transformOrigin: "50% 100%", opacity: clamp01(k * 2), whiteSpace: "nowrap" }}>
      <div style={{ display: "flex", alignItems: "stretch", background: ID.glass, borderRadius: size * 0.3, overflow: "hidden", boxShadow: "0 8px 22px rgba(0,0,0,0.45)" }}>
        <div style={{ width: size * 0.2, background: color }} />
        <div style={{ padding: `${size * 0.16}px ${size * 0.42}px ${size * 0.2}px ${size * 0.32}px` }}>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: size, lineHeight: 1.3, color: ID.text }}>{text}</div>
          {sub ? <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: size * 0.44, lineHeight: 1.2, color: tint(color, 0.5), letterSpacing: 1 }}>{sub}</div> : null}
        </div>
      </div>
    </div>
  );
}

/** One caption line at a time: [start s, end s, text]; **word** = keyword on the accent marker. */
export function Caption({ t, lines, W, H, portrait }: { t: number; lines: [number, number, string][]; W: number; H: number; portrait: boolean }) {
  const cur = lines.find(([a, b]) => t >= a && t < b);
  if (!cur) return null;
  const [a, b, s] = cur;
  const k = Math.min(ease(t, a, a + 0.15, easeOut), 1 - ease(t, b - 0.1, b));
  return (
    <div style={{ position: "absolute", left: 0, width: W, top: portrait ? H * 0.7 : H * 0.84, display: "flex", justifyContent: "center" }}>
      <div style={{ maxWidth: W * (portrait ? 0.9 : 0.7), opacity: k, transform: `translateY(${(1 - k) * 14}px) scale(${lerp(0.95, 1, k)})`, background: ID.glass, borderRadius: 20, padding: portrait ? "10px 28px 16px" : "8px 26px 14px", textAlign: "center", boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}>
        <span style={{ fontFamily: FONT_BODY, fontWeight: 700, fontSize: portrait ? 54 : 46, lineHeight: 1.45, color: ID.text }}>
          {s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p, i) =>
            p.startsWith("**") ? (
              <span key={i} style={{ background: ID.accent, color: ID.onAccent, borderRadius: 10, padding: "0 12px", margin: "0 4px", whiteSpace: "nowrap" }}>{p.slice(2, -2)}</span>
            ) : (
              <React.Fragment key={i}>{p}</React.Fragment>
            ),
          )}
        </span>
      </div>
    </div>
  );
}

/** Opening hook: up to 2 short lines high on screen (top third in 9:16), readable on frame 0; last line on the accent. */
export function Hook({ t, a, b, lines, W, H, portrait }: { t: number; a: number; b: number; lines: string[]; W: number; H: number; portrait: boolean }) {
  const k = Math.min(ease(t, a, a + 0.25, easeOut), 1 - ease(t, b - 0.2, b));
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: W * 0.05, width: W * 0.9, top: portrait ? H * 0.2 : H * 0.06, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 20}px)` }}>
      {lines.map((l, i) => {
        const last = i === lines.length - 1;
        return (
          <div key={i}>
            <div style={{ display: "inline-block", margin: "6px 0", padding: portrait ? "6px 28px 14px" : "4px 24px 12px", background: last ? ID.accent : ID.glass, color: last ? ID.onAccent : ID.text, borderRadius: 18, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: (portrait ? 64 : 56) * (last ? 1.12 : 1), lineHeight: 1.3, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}>{l}</div>
          </div>
        );
      })}
    </div>
  );
}

const MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// For Thai narration, swap in Thai month names from STORYTELLING / PROJECT.md.
/**
 * Tear-off calendar card centred at (x, y). Appears at a; pages tear from day `from` to `day` (0.12 s per page), then a
 * check badge stamps on. `year` is shown as given: use the calendar the narration uses (CE, BE, or the era in PROJECT.md).
 */
export function DateCard({ x, y, t, a, day, month, year, from, out, size = 1, color = ID.calendar.header }: { x: number; y: number; t: number; a: number; day: number; month: number; year: number | string; from?: number; out?: number; size?: number; color?: string }) {
  const k = Math.min(ease(t, a, a + 0.3, backOut), out ? 1 - ease(t, out, out + 0.3) : 1);
  if (k <= 0) return null;
  const pages = from !== undefined ? day - from : 0, per = 0.12, tearAt = a + 0.35;
  const torn = pages > 0 ? Math.min(pages, Math.floor(Math.max(0, t - tearAt) / per)) : 0;
  const top = pages > 0 ? from! + torn : day;
  const tearing = pages > 0 && t >= tearAt && torn < pages;
  const tk = tearing ? (t - tearAt - torn * per) / per : 0;
  const check = ease(t, (pages > 0 ? tearAt + pages * per : a + 0.3) + 0.1, (pages > 0 ? tearAt + pages * per : a + 0.3) + 0.35, backOut);
  const w = 220 * size, h = 248 * size, head = 54 * size;
  const page = (d: number, style: React.CSSProperties = {}) => (
    <div style={{ position: "absolute", left: 0, top: head, width: w, height: h - head, background: ID.calendar.card, borderRadius: `0 0 ${18 * size}px ${18 * size}px`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", ...style }}>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 112 * size, lineHeight: 1, color: ID.text, fontVariantNumeric: "tabular-nums" }}>{d}</div>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 28 * size, color: tint(color, 0.5), letterSpacing: 2 }}>{year}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `translate(-50%, -50%) scale(${k}) rotate(${(1 - k) * 8 - 3}deg)`, filter: "drop-shadow(0 10px 18px rgba(0,0,0,0.5))", perspective: 600 }}>
      {tearing ? page(top + 1) : null}
      {page(top, tearing ? { transformOrigin: "50% 0%", transform: `rotateX(${-tk * 100}deg)`, opacity: 1 - tk * 0.9 } : {})}
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: head + 2, background: color, borderRadius: `${18 * size}px ${18 * size}px 0 0`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: FONT_BODY, fontWeight: 700, fontSize: 30 * size, lineHeight: 1.3, color: ID.text }}>{MONTH_TH[month - 1]}</div>
      </div>
      {check > 0 ? (
        <div style={{ position: "absolute", right: -22 * size, top: -22 * size, width: 62 * size, height: 62 * size, borderRadius: "50%", background: ID.accent, transform: `scale(${check})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width={34 * size} height={34 * size} viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke={ID.onAccent} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      ) : null}
    </div>
  );
}

/** Numbered badge for reasons and turning points, with a short label. */
export function StepBadge({ x, y, n, label, k = 1, color = ID.fills[0], size = 110 }: { x: number; y: number; n: string; label?: string; k?: number; color?: string; size?: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${backOut(clamp01(k))})`, display: "flex", alignItems: "center", gap: 16, opacity: clamp01(k * 2) }}>
      <div style={{ width: size, height: size, borderRadius: size * 0.28, background: color, border: `5px solid ${tint(color, 0.6)}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_HEAD, fontWeight: 700, fontSize: size * 0.56, color: ID.text, boxShadow: "0 6px 14px rgba(0,0,0,0.45)" }}>{n}</div>
      {label ? <div style={{ fontFamily: FONT_BODY, fontWeight: 700, fontSize: size * 0.38, lineHeight: 1.4, color: ID.text, background: ID.glass, padding: "4px 18px 8px", borderRadius: 14, whiteSpace: "nowrap" }}>{label}</div> : null}
    </div>
  );
}

/** Pulsing ring marker (a city, a beach, an event point). Inside <Overlay>. */
export function Ring({ x, y, t, k = 1, color = ID.accent, r = 26 }: { x: number; y: number; t: number; k?: number; color?: string; r?: number }) {
  if (k <= 0) return null;
  const ph = (t * 0.9) % 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${backOut(clamp01(k))})`}>
      <circle r={r + ph * r * 1.6} fill="none" stroke={color} strokeWidth={4} opacity={1 - ph} />
      <circle r={r * 0.45} fill={color} stroke="#fff" strokeWidth={4} />
    </g>
  );
}

/** Analog clock whose hands sweep `hours`, with an hours counter. Inside <Overlay>. */
export function Clock({ x, y, hours, k = 1 }: { x: number; y: number; hours: number; k?: number }) {
  if (k <= 0) return null;
  const ha = ((hours * 30 - 90) * Math.PI) / 180, ma = ((hours * 360 - 90) * Math.PI) / 180;
  return (
    <g transform={`translate(${x} ${y}) scale(${backOut(clamp01(k))})`}>
      <circle r={38} fill="#fff" stroke={ID.space} strokeWidth={5} filter="url(#kit-shadow)" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return <line key={i} x1={Math.cos(a) * 28} y1={Math.sin(a) * 28} x2={Math.cos(a) * 33} y2={Math.sin(a) * 33} stroke={ID.space} strokeWidth={3} />;
      })}
      <line x2={Math.cos(ha) * 18} y2={Math.sin(ha) * 18} stroke={ID.space} strokeWidth={6} strokeLinecap="round" />
      <line x2={Math.cos(ma) * 28} y2={Math.sin(ma) * 28} stroke={ID.fills[0]} strokeWidth={4} strokeLinecap="round" />
      <text x={50} y={12} fontFamily={FONT_HEAD} fontWeight={700} fontSize={40} fill="#fff" stroke="#000" strokeWidth={6} paintOrder="stroke">
        {hours.toFixed(1)} <tspan fontSize={26}>hr</tspan>
      </text>
    </g>
  );
}

/** Distance between two places on the globe: glowing dashed great circle drawn to p, km chip counting up, clock. */
export function DistanceLine({ v, a, b, p, km, hours, color = ID.accent, portrait }: { v: View; a: LL; b: LL; p: number; km: number; hours?: number; color?: string; portrait: boolean }) {
  const pts = gcScreen(v, a, b, clamp01(p));
  if (pts.length < 2) return null;
  const d = "M" + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L");
  const head = pts[pts.length - 1];
  const mid = gcScreen(v, a, b, 0.5).pop();
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth={14} strokeOpacity={0.35} filter="url(#kit-glow)" />
      <path d={d} fill="none" stroke={color} strokeWidth={6} strokeDasharray="18 12" strokeLinecap="round" />
      <circle cx={head[0]} cy={head[1]} r={9} fill="#fff" stroke={color} strokeWidth={4} />
      {mid ? (
        <foreignObject x={mid[0] - 220} y={mid[1] - (portrait ? 130 : 110)} width={440} height={110} style={{ overflow: "visible" }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <div style={{ background: ID.glass, border: `2px solid ${color}`, borderRadius: 16, padding: "2px 20px 8px", fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 52, lineHeight: 1.3, color: ID.text, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              {Math.round(km * clamp01(p)).toLocaleString("en-US")} <span style={{ fontSize: 30, color }}>km</span>
            </div>
          </div>
        </foreignObject>
      ) : null}
      {hours !== undefined ? <Clock x={head[0] + 70} y={head[1] + 70} hours={hours * clamp01(p)} /> : null}
    </g>
  );
}

/** Data credits from DATA.md: one line in 16:9 (bottom right), stacked lines in 9:16 just under the safe zone. */
export function Credits({ lines, W, H, portrait }: { lines: string[]; W: number; H: number; portrait: boolean }) {
  return (
    <div style={{ position: "absolute", ...(portrait ? { left: 40, top: H * 0.78, maxWidth: W * 0.76, textAlign: "left" as const } : { right: 28, bottom: 18, maxWidth: W - 56, textAlign: "right" as const }), fontFamily: FONT_BODY, fontSize: portrait ? 20 : 17, lineHeight: 1.4, color: "rgba(255,255,255,0.72)", textShadow: "0 1px 3px rgba(0,0,0,0.9)" }}>
      {portrait ? lines.map((l) => <div key={l}>{l}</div>) : lines.join(" · ")}
    </div>
  );
}
```

### 7.4 Satellite globe (WebGL)

A full-frame WebGL2 orthographic globe that samples the baked NASA JPEGs by lon/lat; regional patches (up to 2, coarse to fine) blend in over the world texture inside their bbox. It matches `globeProj` exactly, so SVG overlays stay on the imagery. Needs a WebGL2-capable `--gl` renderer (4.5).

`src/kit/SatGlobe.tsx`
```tsx
import { useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { clamp01 } from "./core";
import type { View } from "./globe";
import { ID } from "./identity";

export type Patch = { name: string; bbox: [number, number, number, number] }; // public/sat/<name>.jpg over [W, S, E, N]

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 u_res; uniform vec2 u_c; uniform float u_R; uniform vec2 u_ll0; uniform float u_blur; uniform float u_dark;
uniform sampler2D u_world; uniform sampler2D u_p0; uniform sampler2D u_p1; uniform vec4 u_b0; uniform vec4 u_b1; uniform int u_np;
uniform vec3 u_space; uniform vec3 u_rim;
out vec4 o;
vec3 patchMix(vec3 col, sampler2D tex, vec4 b, vec2 ll) {
  vec2 uv = vec2((ll.x - b.x) / (b.z - b.x), (b.w - ll.y) / (b.w - b.y));
  float e = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  if (e <= 0.0) return col;
  return mix(col, texture(tex, uv).rgb, smoothstep(0.0, 0.035, e));
}
vec3 shade(vec2 frag) {
  vec2 q = (frag - u_c) / u_R; q.y = -q.y;
  float r2 = dot(q, q);
  if (r2 > 1.0) {
    float g = exp(-(sqrt(r2) - 1.0) * u_R / max(6.0, u_R * 0.05));
    return u_space + u_rim * g * 0.5;
  }
  float z = sqrt(1.0 - r2);
  float cl = cos(u_ll0.y), sl = sin(u_ll0.y);
  float x0 = z * cl - q.y * sl, z0 = q.y * cl + z * sl, y0 = q.x;
  float lon = mod(degrees(atan(y0, x0) + u_ll0.x) + 180.0, 360.0) - 180.0;
  float lat = degrees(asin(clamp(z0, -1.0, 1.0)));
  vec3 col = texture(u_world, vec2(lon / 360.0 + 0.5, (90.0 - lat) / 180.0)).rgb;
  if (u_np > 0) col = patchMix(col, u_p0, u_b0, vec2(lon, lat));
  if (u_np > 1) col = patchMix(col, u_p1, u_b1, vec2(lon, lat));
  col *= u_dark * mix(0.72, 1.0, smoothstep(0.0, 0.55, z));
  return col + u_rim * pow(1.0 - z, 4.0) * 0.45;
}
void main() {
  vec2 frag = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec3 acc = vec3(0.0);
  if (u_blur > 0.002) {
    vec2 c = u_res * 0.5;
    for (int k = 0; k < 12; k++) acc += shade(c + (frag - c) * (1.0 - u_blur * 0.22 * float(k) / 11.0));
    acc /= 12.0;
  } else acc = shade(frag);
  o = vec4(acc, 1.0);
}`;

type GL = { gl: WebGL2RenderingContext; loc: (n: string) => WebGLUniformLocation | null; tex: Map<string, WebGLTexture> };
const cache = new WeakMap<HTMLCanvasElement, GL>();
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

function setup(canvas: HTMLCanvasElement): GL {
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, alpha: false });
  if (!gl) throw new Error("WebGL2 unavailable: render with a WebGL2 renderer (--gl=angle, angle-egl or swangle)");
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const locs = new Map<string, WebGLUniformLocation | null>();
  const loc = (n: string) => {
    if (!locs.has(n)) locs.set(n, gl.getUniformLocation(prog, n));
    return locs.get(n)!;
  };
  return { gl, loc, tex: new Map() };
}

function upload(st: GL, name: string, img: HTMLImageElement) {
  const { gl } = st;
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, name === "world" ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  st.tex.set(name, tex);
}

/** `dark` scales the imagery (1 = as baked; lower it for a quiet beat so overlays read). */
export function SatGlobe({ W, H, view, patches = [], dark = 1 }: { W: number; H: number; view: View; patches?: Patch[]; dark?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("satellite textures"));
  useLayoutEffect(() => {
    const canvas = ref.current!;
    if (cache.has(canvas)) return;
    const st = setup(canvas);
    cache.set(canvas, st);
    Promise.all(
      ["world", ...patches.map((p) => p.name)].map(async (n) => {
        const img = new Image();
        img.src = staticFile(`sat/${n}.jpg`);
        await img.decode();
        upload(st, n, img);
      }),
    )
      .then(() => setReady(true))
      .catch((e) => cancelRender(e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    const st = ref.current && cache.get(ref.current);
    if (!st || !ready) return;
    const { gl, loc } = st;
    gl.viewport(0, 0, W, H);
    gl.uniform2f(loc("u_res"), W, H);
    gl.uniform2f(loc("u_c"), view.cx, view.cy);
    gl.uniform1f(loc("u_R"), view.R);
    gl.uniform2f(loc("u_ll0"), (view.lon * Math.PI) / 180, (view.lat * Math.PI) / 180);
    gl.uniform1f(loc("u_blur"), clamp01(view.blur));
    gl.uniform1f(loc("u_dark"), dark);
    gl.uniform3f(loc("u_space"), ...rgb(ID.space));
    gl.uniform3f(loc("u_rim"), ...rgb(ID.rim));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, st.tex.get("world")!);
    gl.uniform1i(loc("u_world"), 0);
    for (let i = 0; i < 2; i++) {
      const p = patches[i];
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, p ? st.tex.get(p.name)! : st.tex.get("world")!);
      gl.uniform1i(loc(`u_p${i}`), 1 + i);
      if (p) gl.uniform4f(loc(`u_b${i}`), ...p.bbox);
    }
    gl.uniform1i(loc("u_np"), Math.min(2, patches.length));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.finish();
    continueRender(handle);
  });
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: W, height: H }} />;
}
```

### 7.5 The token library (draw these in the channel identity)

Build each token as an SVG component in `src/kit/tokens.tsx` the first time a script needs it. One drawing technique for all of them makes them read on any map: draw the shape once with a white 9 px stroke and white fill behind (`<g stroke="#fff" strokeWidth={9} strokeLinejoin="round" fill="#fff">`) under a drop shadow, then the coloured shape on top: a die-cut sticker.

| Token | Rules |
|---|---|
| soldier, civilian | flat shapes in a 100-unit box, origin at the feet, facing right (`face = -1` mirrors); the uniform or shirt colour = that side's region fill colour, so sides read without text |
| tank, ship, plane, missile | the same side colours; ships move along a dashed route, planes along the great circle with the nose on the line's heading |
| pin, flag | place markers; a flag token can clip a lipis/flag-icons SVG |
| people counter | 1 token = N people (say so on screen: "1 token = 1 million people"); place with `rand(seed)` inside the country polygon (`geoContains`), so every render shows the same crowd |
| clash spark | 8 short white rays + an accent ring, 0.4 s, at the contact point |
| impact | non-graphic only: white flash + 2 to 3 expanding rings, optional soft grey smoke; never fire, gore or debris |

Size: 80 to 110 px tall in a 1080 px wide frame. At most 3 figures per side plus 2 vehicles on screen at once, spaced so they never overlap. Motion: pop in with `backOut`, walk with a bob of `abs(sin(t * 9)) * 6` px, face each other before a clash. Draw your own shapes: never copy a channel's characters.

### 7.6 Kit acceptance

After any kit change: `bunx tsc --noEmit`, render `KitSheet` and two frames of `GlobeTest`, look at them. After locking the identity (section 14) re-render `channel/art-direction/kit-sheet.png` and show it to the human with the identity summary.

### 7.7 Cinema 3D terrain kit (style m49)

Style m49 "Cinematic Real-Terrain 3D" is one continuous camera flight over real terrain: Copernicus GLO-30 relief at 30 m around the subject inside Terrain Tiles relief and seabed, the OpenStreetMap coastline, a sea with waves, the sun placed from the event's date and hour, 3D ships, army blocks and markers, gun flashes, smoke and splashes, Thai place names, unit tags, route arrows, a title card, burned-in captions and the data credits. One storyboard JSON drives both formats. It is its own Remotion + three.js project, not part of the d3 kit above; the code ships with this skill in `<skill folder>/scripts/cinema3d/`.

**When to pick m49.** A history, battle or geography story where the shape of the land and sea is the story (a strait, a bay, an island chain, a pass, a river mouth) and a cinematic 3D look pays off: one place per clip, a few tens of km across. Pick the 2D styles (m01 to m27) for borders, data, routes across countries or many places; pick the satellite styles (m28 to m44) for province or country scale Shorts and today's imagery. m49 is not for statistics, whole countries or modern satellite close-ups (its land colour is NASA Blue Marble at 500 m, faded near the subject). It needs WebGL with a GPU for normal render times (below).

**Layout.** `scripts/cinema3d/` is a project template. Copy it into its own folder `m49/` inside the channel project: it has its own `package.json` (three.js, @remotion/three, the renderer API), so never merge it into the channel's `package.json` or `src/`. Run every m49 command from `m49/`.

```
<project>/m49/
  package.json bun.lock tsconfig.json remotion.config.ts   pinned template, ANGLE renderer
  src/index.ts src/Root.tsx      Remotion entry: <id> (1920x1080) and <id>-v (1080x1920), 30 fps, per storyboard
  cinema3d/board.ts              storyboard schema and validation, sun from a date, credit notices
  cinema3d/geo.ts bake.ts        downloads and terrain bake (GLO-30 COG, Terrain Tiles fallback, OSM coast, NE 10m, GIBS)
  cinema3d/units.ts              units, fx and trees placed on the baked terrain
  cinema3d/voice.ts audio.ts     narration placement (whisper) and the synthesised sound bed + mix
  cinema3d/stills.ts render.ts sheet.ts lib.ts   QA stills, final render, contact sheet, shared helpers
  cinema3d/scene/                three.js scene: Cinema.tsx world.tsx camera.ts overlay.tsx units3d.ts trireme.ts ...
  tools/align.py                 whisper alignment (the same file as 10.4)
  examples/kochang.json          tested example: the Battle of Ko Chang, 17 Jan 1941, 20 s
  examples/salamis.json          second example (Salamis, 480 BC, ancient look; not render-tested, check its stills first)
  storyboards/<id>.json          your storyboards
  public/cinema3d/<id>/          baked data (bake.ts, units.ts, voice.ts), about 44 MB per region; Remotion bundles it
  cache/cinema3d/                downloads, about 56 MB per region (GLO-30, Terrain Tiles, Overpass, Natural Earth, GIBS)
  out/cinema3d/<id>/             qa/, stills/, audio/, <id>.mp4, <id>-v.mp4, contact-sheet.jpg, times.tsv
```

**Scaffold (once per channel, from the channel project root).** Bun only, exact versions:

```
mkdir -p m49 && cp -R "<skill folder>/scripts/cinema3d/." m49/
cd m49
bun install
mkdir -p storyboards && cp examples/kochang.json storyboards/
bunx tsc --noEmit
```

`bun install` installs exactly what `package.json` and `bun.lock` pin: remotion, @remotion/cli, @remotion/bundler, @remotion/renderer, @remotion/three and @remotion/google-fonts 4.0.527 (all equal, as in 4.3), three 0.178.0, @react-three/fiber 9.2.0, react and react-dom 19.3.0, geotiff 2.1.3, pngjs 7.0.0; dev: typescript 5.9.3, @types/three 0.178.1, @types/react 19.3.0, @types/bun 1.4.2, @types/pngjs 6.0.5. Never `bun add` other versions. The typecheck must print nothing. Add `m49/public/cinema3d/` to the channel's `.gitignore` (re-bakeable; `cache/`, `out/` and `node_modules/` are already ignored at any depth). The bake and the stills need no ffmpeg; voice.ts, audio.ts, render.ts and sheet.ts call the system `ffmpeg` and `ffprobe` (4.2), and voice.ts runs whisper with the channel's `../.venv/bin/python` (4.7).

**Kit test (acceptance), from `m49/`:**

```
bun cinema3d/bake.ts storyboards/kochang.json
bun cinema3d/units.ts storyboards/kochang.json
bun cinema3d/stills.ts storyboards/kochang.json 5,13 --tag=setup
```

Pass when: the bake prints `land ... % of the close box` and `wrote .../public/cinema3d/KoChang/`; `out/cinema3d/KoChang/qa/preview_close.png` shows the island relief and `coast-check.png` the OSM land inside the red Natural Earth outline; the 4 stills in `out/cinema3d/KoChang/stills/setup/` (`KoChang-5.0.jpg`, `KoChang-13.0.jpg`, `KoChang-v-5.0.jpg`, `KoChang-v-13.0.jpg`) show lit 3D terrain, sea and ships with Thai text, and stills.ts prints no `BROWSER ERRORS` except `Failed to load resource ... 404` for `vo.json` (that file exists only after voice placement, workflow step 4; until then captions use the storyboard's beats). A black or flat frame: section 19. The first still downloads Chrome Headless Shell once. Write the bake and still times into `PROJECT.md`.

**Storyboard.** One JSON per clip in `storyboards/`; every field is typed and commented in `cinema3d/board.ts`, a full example is `examples/kochang.json`.
- Place and era: `id` (letters and digits; compositions `<id>` and `<id>-v`), `title`, `era`, `chip`, `seconds`, `origin` (lon, lat near the subject), `close` (bbox of the 30 m field, under about 1.2 square degrees; `seaSeeds` = points in open water; `openM` removes thin modern piers), `wide` (a larger bbox for context at about 0.8 km), `sun` (`{ "at": "1941-01-17T07:20:00+07:00" }` or `{ "az": 102, "el": 9 }`), `look.preset` (`ancient`, `natural`, `tropical`), `exaggeration` (default [1.25, 2]), `trees`.
- Units: `sides` (Thai name, colour, paints), `units` (kind `warship` with a preset `coastal-defence`, `torpedo-boat`, `light-cruiser`, `aviso`, `aviso-colonial`, `aviso-twin` or your own spec, `trireme`, `army`, `marker`; placed by `at`, `line` or `path` with `count`, `ranks`, `heading`, `speed`, `fire`, `burning`, `sink`), `fx` (`splash`, `smoke`, `flash`).
- Camera: keys `{ t, lon, lat, dist (km), heading, pitch, fov }` with `p` overrides for 9:16; at least 2, times increasing.
- Labels: `pin`, `place`, `tag` (on a unit group, `sub` for notes such as illustration), `route`; times can name narration lines (`"@b2"`, `"@b3.end-0.2"`).
- Narration and sound: `narration.lines` of `{ id, at, cap, tts, keep }` (`cap` = burned-in caption with `[keyword]`, `tts` = the spoken words with numbers as words), `narration.voice`, `style`, `lang`; `sound` (`engines`, `oars`, `guns`, `drone`); `credits` (extra credit text) and `creditsAt`.

The validator refuses a final full stop, an em dash or digits in `tts`. Register every storyboard in `src/Root.tsx` (import the JSON and add it to `boards`).

**Workflow, one clip.** In the episode pipeline (section 12) these steps replace steps 4 to 11; the **[human]** gates stay.
1. **Storyboard** from `research.md` and the approved script: places, units and times from the sources.
2. **Bake:** `bun cinema3d/bake.ts storyboards/<id>.json`, then `bun cinema3d/units.ts storyboards/<id>.json`. Look at `out/cinema3d/<id>/qa/preview_close.png`, `preview_wide.png`, `coast-check.png` (OSM land against the Natural Earth outline) and `units-map.png` (ships on water, armies on land; units.ts lists every unit it had to drop for lack of room).
3. **Stills and QA:** `bun cinema3d/stills.ts storyboards/<id>.json 1,5,9,13 --tag=v1` renders both formats at those seconds into `out/cinema3d/<id>/stills/v1/`. Look at every still (QA checklist, section 13). **[human] approve stills.**
4. **Voice placement:** write the take text and style from the storyboard, voice them in one request with the channel's `tools/tts.ts` (10.3), then place the take:
   ```
   bun -e 'const b = await Bun.file("storyboards/<id>.json").json(); await Bun.write("out/cinema3d/<id>/take.txt", b.narration.lines.map((l) => l.tts).join("\n")); await Bun.write("out/cinema3d/<id>/style.txt", b.narration.style ?? "")'
   (cd .. && bun tools/tts.ts --text m49/out/cinema3d/<id>/take.txt --style m49/out/cinema3d/<id>/style.txt --voice <narration.voice> --out m49/out/cinema3d/<id>/tts-take.wav)
   bun cinema3d/voice.ts storyboards/<id>.json --take=out/cinema3d/<id>/tts-take.wav
   bun cinema3d/units.ts storyboards/<id>.json
   ```
   voice.ts prints whisper's transcript (check every number and name), places each line on its beat, speeds the whole take up (at most 1.2x) only when it would run past the end, and writes `public/cinema3d/<id>/vo.json`: captions, `@line` times and the sound follow it. Re-run units.ts (fire, burning and sink times follow the voice) and the stills.
5. **Mix:** `bun cinema3d/audio.ts storyboards/<id>.json` synthesises wind, sea, engines or oars, distant guns and a drone (no samples, nothing to license), ducks them under the voice and writes `out/cinema3d/<id>/audio/mix.wav` at -14 LUFS, -1.5 dBTP. Run it before the render: render.ts muxes `mix.wav` when it exists, otherwise the mp4 is silent.
6. **Render:** `bun cinema3d/render.ts storyboards/<id>.json --concurrency=1` writes `out/cinema3d/<id>/<id>.mp4` and `<id>-v.mp4` (H.264 High, yuv420p, BT.709, 30 fps, AAC) and appends its timings to `times.tsv`; `--comps=<id>` renders one format. Then `bun cinema3d/sheet.ts storyboards/<id>.json` writes `contact-sheet.jpg` (8 moments of both formats). **[human] review** the clip with the sheet.

On a machine that runs other renders, prefix bake, stills and render with `nice -n 19` and add `--wait-idle` to stills.ts and render.ts (it waits until no other Blender or headless Chrome render is busy).

**GPU and render time.** The scene needs WebGL2. stills.ts and render.ts use `--gl=angle` by default and `remotion.config.ts` sets ANGLE: on macOS ANGLE draws with the GPU. Measured on an Apple silicon Mac with ANGLE at concurrency 1: 600 frames (20 s at 30 fps) in about 41 s per format (about 68 ms per frame, p95 84 ms), about 64 s per format with bundling and the H.264 encode, so about 2 min for both formats of a 20 s clip. The first bake of a region took about 88 s with its downloads, a cached re-bake about 14 s. Linux with a GPU: `--gl=angle-egl`. Without a GPU (a VM, a server) only `--gl=swangle` (software) works and it is much slower: test with 2 stills and a short `--comps=<id>` render and tell the human before a full render. Keep concurrency at 1 on laptops: every Chrome tab holds its own WebGL context and the terrain textures.

**Data size.** About 44 MB per region in `public/cinema3d/<id>/` and about 56 MB in `cache/cinema3d/`. Remotion copies all of `public/` into every render bundle, so when a clip is final move its region out of `public/cinema3d/` (a re-bake from the cache takes seconds).

**Licences and credits.** The bake writes `public/cinema3d/<id>/credits.json` from what it used: `screen`, the Thai line the clip shows with the storyboard's `credits` from `creditsAt` on, and `description`, the lines to paste into the upload description (section 17). The terrain line carries the Copernicus notice required by its licence, word for word: "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved", with the access date and https://registry.opendata.aws/copernicus-dem. The other lines credit Terrain Tiles, © OpenStreetMap contributors (ODbL), Natural Earth (public domain) and NASA Blue Marble via GIBS (public domain) (5.1). Never add other imagery or tiles: EOX (Sentinel-2 cloudless), Google and Esri are banned for this style.

**Honesty.** The terrain is today's measured surface; everything placed on it is a model of the sources. Every position, formation, route, ship model (the warship presets are generic class silhouettes), paint or flag colour, fire, smoke and sinking that is a reconstruction gets the illustration tag on screen while it shows (for example a tag `sub` "Illustration, approximate position", as in `examples/kochang.json`), and the credit text says so ("3D illustration; ship positions and routes are approximate"). If the coast or a river changed since the event, say so on screen; `look.imageryNear: 0` hides the modern landscape colour near the subject. Section 15 applies in full.

### 7.8 History kit (styles m50 on, code in `scripts/history/`)

The e-book's history set ships as a runnable project template: `scripts/history/` in this skill folder holds every history style (m50 on) plus one classic style (m04) as complete demo clips with their kit files, baked data (`public/geo`, `public/sat`), fonts (Thai faces and Noto Serif TC Bold for Han glyphs, licences in `public/fonts/OFL-note.txt`), bake scripts (`tools/bake/<id>.ts`), research notes (`src/kit/<id>-research.md`) and a stills tool. Its `README.md` is the manual: compositions, stills and render commands, which constants hold each style's story and timeline, which raw downloads each bake needs, credits per style and the honesty rules. Read it before the first history episode.

**When to pick a history style.** The human's topic is history (a "why" question, a war day by day, realms over centuries, power before borders, a journey with recurring characters, one place in two eras, a many-sided war or dynasty, a long-listen documentary). Section 8 lists the styles and section 9.4 the long-form chapter system. Each style page in the style guide adds visual grammar, the device that moves on the spoken word, a Shorts template, a long-form template and a one-sentence ask.

**Layout and scaffold (once per channel).** Like m49, the kit lives in its own folder with its own `package.json` and `bun.lock`; never merge it into the channel's `package.json` or `src/`:

```
cp -R "<skill folder>/scripts/history" history
cd history
bun install
bunx tsc --noEmit
nice -n 19 bun tools/stills.ts m50,m50-v 9,30
```

Pass when tsc prints nothing and the stills in `out/stills/` show Thai text with correct marks, the map data and the credits line. Retell a story on a copy of the style (`src/styles/m61.tsx` with `meta.id = "m61"`, any unused `mNN`, never edit the demo in place), set every time from the measured voice-over (10.4), re-bake when the place changes, check stills (13), then render both formats with the commands in the README. m57's long-form renderer (`tools/m57-long.ts --audit`, then `--cheap`) renders each still hold once, so a 50-minute episode costs minutes, not hours.

**Timing helper.** The history kit's `core.ts` `win(t, a, b, r)` fades in at a and out at b; it stays on to the last frame only when b reaches the clip's end (useT records the clip length, in scene seconds when a TimeWarp is active). Styles m53 to m57 keep a local `span()` that always fades out at b. m58 times every line from `src/kit/m58-timing.json` (`lines`: seconds per line id, `voiced`); the demo ships with estimated lengths and no voice, so after voicing the lines (section 10) write each measured take length into `lines`, set `voiced: true`, and every chip, stamp, cut and iris re-times by itself.

**m60 long form (HUD map, one episode file).** `src/styles/m60.tsx` (Short comps `m60`, `m60-v`) and `src/kit/m60-entry.tsx` (long comps `m60-long`, `m60-long-v`) read one Episode object: `src/kit/m60-script.ts` holds `SHORT`, `LONG` (cold open + chapters 1 to 3) and `PLAN` (the 12 chapters of the full 12-minute episode). A beat has `say` (read by the voice, numbers spelled out) and `cap` (the caption, digits); `take` groups beats into one TTS request; every map, HUD and stage direction is keyed by a cue on a spoken word (`b12`, `b12@word`, `b12$`, `+0.4`). `src/kit/m60-episode.ts` turns the episode into a timeline from `src/kit/m60-timing.json` (one time per spoken character from a whisper alignment of each take, section 10.4; estimated at 13.5 chars/s until voiced) and cuts the word-timed captions. Other files: `m60-data.ts` (places, army routes), `m60-hud.tsx` (brackets, chapter tab and beads, era counter, title card, headline, evidence and re-hook cards, captions), `m60-map.tsx` (realm glow, occupied zones, army arrows, icons, labels), `m60-stage.tsx` (inset stage sets and scenes, acted by the m58 cast rig `m58-cast*` on `m58-set-kit.tsx`), `m60-research.md`, bake `tools/bake/m60.ts`. Voice each take (section 10), align it per character (`tools/align.py` in 10.4 computes one time per script character before it groups them into lines; write those times per take into `m60-timing.json` in the shape the demo file already has, then set `voiced: true`), mix the voice over the bed 8 to 12 dB under (section 11) into `cache/vo/m60-long/mix.wav`, then render the long cut in chunks:

```
nice -n 19 bun tools/m60-long.ts --v [--chunk=30] [--resume] [--theme=neon]
```

Every chunk (30 s by default) is its own render call, so memory stays flat for a 15-minute episode; `--resume` skips finished chunks after a crash or a stop. The chunks are joined without re-encoding, the mix is muxed when present, and `out/` gets the master, the web encode, the poster, the `.srt` captions and the YouTube chapter lines from the same chapter table. Drop `--v` for 16:9. Render cost per minute of video goes to the times log; measure it on the first episode before promising a schedule.

The look is a theme in `src/kit/m60-hud.tsx` (`M60_THEMES`, read through the `M60Theme` React context): `heritage` is the default and every demo (aged satellite grade with paper grain, period washes that spread like ink inside a hand-inked border, brush-edged arrows with banner badges, seal icons, lacquer panels with thin gold rules, Chonburi titles and Trirong captions); `neon` is the first night-ops look (glowing jade and plum, scan lines), picked with `--theme=neon` here or the input prop `{"m60Theme":"neon"}` on any m60 render, outputs named `-neon`. A channel's own look is a third entry in `M60_THEMES` (palette, fonts, satellite grade, glow on or off); the layout, timing and devices stay the same.

**Devices (what moves on the spoken word):**

| id | Device | Kit files |
|---|---|---|
| m50 | numbered reason marker drops on the named place with a ripple, the prop pops on its real spot, a live ruler counts km, a step counter runs months or days, the reason chip flies into a 3-slot checklist; recap slams to centre; a red twist stamp | `m50-why.tsx`, `m50-props.tsx`, `m50-map.tsx` |
| m51 | story clock races between events and slows into each, campaign arrows draw on the verb, fronts morph, unit counters with hours, simultaneous clock pins with status chips, phase rail, chapter and re-hook card | `_m51-front.archived.tsx`, `_m51-cards.archived.tsx` (archived Thai demo) |
| m52 | BE odometer rolls and lands on the spoken event, realms morph (signed distance fields), seat pin hops, overlord thread, evidence chip when sources disagree, golden-age ghost over today with km² bars, recap grid | `m52-morph.ts`, `m52-chrome.tsx`; polity dataset under `assets/<your-id>/` (no shipped example — see `assets/_archived/m52/` for maintainer reference only) |
| m53 | power halos sized to strength, tribute threads with a travelling gift, two-colour hatch for dual overlords, survey net then the modern border drops and halos flatten into each country | `m53-mandala.tsx` |
| m54 | the recurring cast acts each verb (walk, sail, plant a flag, pushed back, argue, stamp a treaty), tear-off calendar, room portal from a map pin, playbill chapter card, curtain call | `m54-actors.tsx`, `m54-map.tsx`, `m54-chrome.tsx`, `m54-room.tsx` |
| m55 | old survey sheet unrolls over today's satellite on the date word and peels back on "today", lost features in red ink, peek hole, shoreline morph, evidence pins, km ruler and "lost" counter, home pin | `m55-survey.tsx` |
| m56 | board tiles flip on conquest words, banners hop along roads, alliance rope and seal (snaps on betrayal), battle badge with two counters and a stratagem burn, live score panel, year plaque | `m56-board.tsx` |
| m57 | wet-paper wipe into an enso chapter card, ink wash blooms at the place, self-drawing diagrams, document slip, source cards, "assumption" stamp, ink-drawn table of contents; still frames between windows | `m57-ink.tsx`, `m57-chapters.tsx`, `m57-cheap.ts` |
| m58 | every chip, fill, stamp and cut fires on its spoken word; the year rail's odometer stops on each chapter year; a postal-cancel date stamp lands by the pin; routes draw with a steamer at the head; the iris opens from the pin into a painted 2.5D cutaway scene and closes back onto it; a character line = speech card + mouth flaps + 0.6 s music drop-out | `m58-map.tsx`, `m58-chrome.tsx`, `m58-sets.tsx`, `m58-cast.tsx`, `m58-script.ts` |
| m59 | split-flap date board flips every war day at a constant ~4.3 days/s; the per-cell day field moves the amber front with no jumps; pennant flags keel over and re-raise where ground changes hands; battle burst + Thai name plate + winner chip (max 2); headline strip; casualty race; siege badges count their days then "breach"; treaty card with hatch for temporary occupation | `m59-engine.ts`, `m59-chrome.tsx`, `m59-data.ts` |
| m60 | the era counter rolls BE digits and its panel washes gold on the spoken year; the chapter seal, beads and a title card that reveals like a brush stroke open each chapter; brush-edged army arrows with banner badges grow on the march verb, retreats dash back; realm colour spreads out like ink on its word and recedes the same way; siege rings, crossed swords, camps, fire and banners pop on their word; occupied ground grows and shrinks; a headline card every ~8 s; an evidence card with sources about once a minute; the inset stage opens the named place's scene with a dashed gold leader to its pin; captions word by word with the keyword turning gold over a brush underline | `m60-hud.tsx`, `m60-map.tsx`, `m60-stage.tsx`, `m60-episode.ts`, `m60-script.ts`, `m60-data.ts`, `m60-entry.tsx`, `tools/m60-long.ts` |

**Data and credits.** Each style's `meta.credits` is its on-screen and description credit set (section 5). Raw downloads are never shipped: custom m52-style realm morphs need HydroBASINS level 7 Asia from data.hydrosheds.org (licence on screen, 5.6) when you author your own dataset; m50 reads saved Overpass dumps (re-query for a new place, 5.4); the other bakes fetch what they need into `cache/`. historical-basemaps (GPL-3.0, 5.7) is credited by name and licence whenever it is used.

**Archived kit demos (do not copy as examples):** m51 and the Lan Na m52 clip are unregistered (`src/styles/_m51.archived.tsx`, `_m52.archived.tsx`); their data is under `assets/_archived/`. Route agents to m50, m53–m60 and m04 for runnable examples.

**Honesty and Thai sensitivities** (all of section 15, plus): every past border, front, route and shoreline is tagged approximate on screen and hatched where the evidence is unclear; never draw modern borders back in time except as a dashed reference with a note; 2 sources per claim in the research note, contested numbers say "about" or "per available evidence" or show an evidence chip; no current royals in pictures, names or symbols, and people tied to the current royal line are not named on screen; past kings appear in narration only, with correct royal vocabulary, never as tokens, cartoons or portraits (use banners, seats or chedi pins); lost-territory and national stories are allowed (Thai wars, land that changed hands, national pride), told with sources, a dated border on every step and approximate-line labels; no blame on living peoples or today's neighbours, no slurs; novel-only scenes are never told as history.

## 8. The 56 map styles: routing table

Your 56-style map style guide (edition of 3 Nov 2026, release 6, 239 pages; page numbers below are the PDF's printed page numbers) has one example page per style: a picture, the niches it fits, the brief that made the demo clip (topic and angle, story format, look and data, opening shot, the map moment), a reusable story pattern, the data used, a fill-in brief for the human's own story and a condensed STYLE SPEC block (DATA, BAKE, VISUAL, MOTION, FORMATS). Its method chapters (7-slot brief, the 9 formats of 9.3, gates, the channel's look, new map scenes, a worked first episode) come before the style pages. Ask the human to paste the block of the chosen style (or the page as text) and follow it with this file's kit, data and pacing rules. Every style can be laid out in both 9:16 and 16:9 (section 16). If the human has an older edition and a page number does not match, find the style by its number and name in the book's contents.

| id | Style | When to use | Spec summary | E-book page |
|---|---|---|---|---|
| m01 | 3D Relief Zoom | mountains, plates, "why is this range here" | dark DEM relief (Terrain Tiles), tilted fly-in, one amber accent for arrows and peaks | 177 |
| m02 | Marker on Paper Map | news explainers, chokepoints, investigations | paper atlas from DEM + NE, hand-drawn marker arrows and circles, tape and sticky notes, hand-held wobble | 179 |
| m03 | Retro School Atlas | regions and provinces, light general knowledge | cream paper, pastel regions with halftone and misregistration, compass and scale bar, serif labels | 181 |
| m04 | Border Timelapse | empires, wars, "how the map changed" | flat country colours, big year counter and timeline, states appear and vanish with a flash (historical-basemaps, approximate) | 183 |
| m05 | Battle Campaign Map | battles, campaigns, ancient wars | olive and sand relief, unit blocks of two colours, tapered campaign arrows, fly from region to field (schematic, labelled) | 185 |
| m06 | Flat Vector Explainer | trade routes, logistics, business news | flat world on a faint grid, two icons racing on two routes with distance counters, zoom to the shortcut | 187 |
| m07 | Natural-Colour Relief | deserts, rivers, civilisations | natural-colour relief from DEM (sand, green, river belt), slow pans, thin white leader labels, glowing river traced upstream | 189 |
| m08 | Parchment Explorer Map | voyages, explorers, old routes | sepia parchment, inked coasts, rhumb lines, a small ship along a dotted route, stamps for places | 191 |
| m09 | Nautical Blueprint Chart | straits, navies, shipping | navy chart with depth contours and soundings, hatched land, compass rose and bearing lines, counters | 193 |
| m10 | Neon Night Earth | population, cities, development | dark globe in space, city lights sized by population, thin road glow, zoom region by region | 195 |
| m11 | Risograph Two-Colour Print | rivers through countries, travel, design-minded audiences | cream paper, two inks with halftone land, misregistered layer, stepped motion on twos | 197 |
| m12 | Paper Cut-out Diorama | floods, lowlands, kids and family | stacked paper layers by real elevation with cast shadows, paper river, toothpick flags, rising paper water (labelled as illustration) | 199 |
| m13 | Spinning Globe Arcs | trade networks, ports, the internet | dotted globe on deep purple, glowing arcs between cities, ranking bar card | 201 |
| m14 | Glowing River Network | river basins, nature data art | every HydroRIVERS line glowing by flow order, network grows from mouth to source, basin outline (HydroSHEDS credit) | 203 |
| m15 | Watercolour Wash | nature documentaries, water, kids | watercolour paper, sepia hillshade, ultramarine wash on the subject area, brush-stroke rivers, handwritten Thai | 205 |
| m16 | Data Choropleth | statistics, economy, data news | dark background, colour classes revealed one by one, counters on the map, legend and ranking bars (WDI) | 207 |
| m17 | Isometric Terrain Blocks | peaks, hiking, infographics | DEM cut into isometric stepped blocks, warm ramp, pin and big height counter | 209 |
| m18 | Ink-on-Scroll | Silk Road, China and Asia, ancient trade | rice paper unrolling on silk, ink-wash mountains, dry-brush route, vermilion city dots and a seal | 211 |
| m19 | Chalkboard Teacher Map | lessons, exam prep, science of weather | green board, grainy chalk coast, hand-written arrows and notes, eraser wipe between two states | 213 |
| m20 | Minimal Swiss Typographic | brands, clean data, Europe | off-white, black ink, one red accent line, 12-column grid, huge counting numeral, numbered list | 215 |
| m21 | TV Weather Forecast Map | seasons, storms, local weather | TV-style map with simulated radar (labelled "Simulation"), isobars, monsoon arrows, temperature chips (WMO normals) | 217 |
| m22 | Countries-That Colour Fill | "countries that..." series, general knowledge | light infographic world, yes-countries fill one by one from Thailand outward, counter, summary card | 219 |
| m23 | Flag-on-Country Map | membership, join years, country series | dark night map, flags clipped inside each country, year counter and gold timeline (flag-icons MIT) | 221 |
| m24 | Ranking Map | top-10 rankings, commodities | dark world, rank pins from 10 to 1, bars with flags, top 3 glow (FAOSTAT) | 223 |
| m25 | Guess-the-Country Map Quiz | quizzes, kids, loopable Shorts | game-show gradient, silhouette card, 5 s countdown, hints, flag reveal, shrinks into a locator map | 225 |
| m26 | True-Size Drag | size comparisons, Mercator myths | light map, a country lifted (dashed outline left behind) and dragged over others at true size | 227 |
| m27 | Label-on-Every-Country Map | "the X of each country", comment bait | dark green map, a pin and label pops on each country in value order, own country highlighted | 229 |
| m28 | Satellite Date Event | "on this day", one historic event | satellite globe to city, tear-off calendar, big time, radius ring, slow counter; respectful | 109 |
| m29 | Satellite Two-Side Conflict (full 80 s Reel) | wars and conflicts in the full Shorts skeleton | satellite zooms, two side colours, sticker soldiers, ships, tanks, sparks, fog, calendar, reason badges 1-2-3, loop line | 111 |
| m30 | Satellite Distance + Clock | "how far is A from B", travel, flights | satellite globe follows a plane on a dashed great circle, km counter, clock, share of Earth's circumference | 113 |
| m31 | Satellite Then vs Now Borders | border changes, corridors, treaties | Landsat close-up with farmland texture, past borders as translucent fills, curved arrow, calendar, crossfade to today | 115 |
| m32 | Satellite People Tokens | population vs area comparisons | satellite fill, people tokens 1 = 1 million placed inside the country, fly to a bigger, emptier country, ratio | 117 |
| m33 | Satellite Province Countdown | Thai province rankings ("which province has the most ..."), official data | satellite Thailand, dial rank card with count-up, hexagonal 3D columns on provinces (current cyan-violet, earlier slate with #N), twist hook, per-person reframe at #1, viewer-province question | 119 |
| m34 | Satellite Heat-Glow Rank | Top-N province rankings with a surprise, nationality or border stories | ultraviolet glow blob on the province, white headline with violet outline, X-out "Not in top N" stamp, round flag badges (nationality or neighbour), per-person reframe | 122 |
| m35 | Satellite "Why" Explainer | Thai geography / nature / everyday "why" questions | own guide mascot in code, violet hexagon reasons 1-2-3, graph-paper diagram cards, wind / cloud / rain / ridge stickers, "actually" twist, one-line recap | 125 |
| m36 | Satellite Province Duel | two provinces head to head, 'which is bigger' debates | split screen with two satellite views, VS emblem, 5 rounds of official stats racing on plates, scoreboard lamps, a bonus round that flips the result | 128 |
| m37 | Satellite Globe Lift-and-Drop | 'if country X sat on Thailand', true size on the globe | a country lifts off the satellite globe as a 3D slab with a shadow, the globe turns under it, it drops in its true shape (rotation on the sphere), landing ring, area card | 131 |
| m38 | Satellite Route Timer | journeys by train, bus or boat; 'how long does it take' | official timetable, a thick transit line drawn behind the train on the real track, digital stopwatch with a speed-coloured ribbon, station chips with times, slowest-leg twist | 134 |
| m39 | Satellite Before/After Swipe | dams, airports, cities, coasts that changed | two Landsat years of one place, a sliding handle splits the frame, year tabs, area and length measured from the imagery, ruler and marching-ant outline | 137 |
| m40 | Satellite Capital Hop | Thai history across several places and eras | era ribbon that fills as the story moves, camera hops between capitals, code-drawn landmark stickers, river glow and a boat token, measured distances | 140 |
| m41 | Satellite Guess-the-Province | quiz Shorts, comment bait, kids | only one province's satellite ground visible (dark mask), 3 clue cards from data, countdown ring, reveal pull-back, rounds get faster | 143 |
| m42 | Satellite Region Passport | food, culture and region tours with a mascot | second guide mascot hops region to region on a dotted trail, a passport stamp per region with a number, code-drawn food stickers, page-turn twist | 146 |
| m43 | Satellite Data Bubbles | one statistic for all 77 provinces | proportional glassy bubbles on every province, bubbles lift and pack into region clusters, recolour by a ratio for the twist | 149 |
| m44 | Field Notebook Map | city, canal, road and place stories with real photos; calm long-form documentaries | cream field-notebook paper map over Landsat with OSM river/canal/road ink, indigo rubber chapter stamps, yellow sticky-note facts with sources, Commons photos pinned where they were taken, brick dashed distance markers, then-vs-now cross-section card | 152 |
| m49 | Cinematic Real-Terrain 3D | battles, history and geography where the land and sea shape the story: straits, bays, islands, passes | one continuous 3D flight over Copernicus GLO-30 terrain and a waved sea under the sun of the event's date, 3D ships and army blocks, gun flashes and smoke, Thai tags, captions and title card, reconstructions tagged illustration; built with the cinema 3D kit (7.7), not the d3 kit | 232 |
| m50 | Why-on-the-Map Diorama | "why" questions about a city, a war or a decision; Thai history explainers | navy sea and parchment land, numbered reason markers dropping on real places, one vector prop set on exact spots, live ruler and month counter, 3-slot checklist, red twist stamp; history kit (7.8) | 64 |
| m51 | Frontline Every Day | battles day by day or hour by hour; silent-autoplay war Shorts; long war documentaries in phases | dark war-room map, red attacker and blue defender, story clock racing and slowing (BE + CE), arrows on verbs, morphing fronts, Thai unit counters, simultaneous clocks, phase rail and chapter card; history kit (7.8) | 67 |
| m52 | Border Timelapse by Year | kingdoms that grow, split and vanish over centuries; Southeast Asian realms | lacquer and gold over parchment relief, BE odometer landing on each event, realms morphing on watershed units (HydroBASINS), hatched vassals, seat pin hops, evidence chips, golden-age ghost over today with km²; style-guide page — device in history kit, **no shipped demo** (see 7.8 archived note) | 71 |
| m53 | Mandala Influence Map | power before borders, tribute, dual overlords, how Siam's map was drawn | old paper and ink, capitals as lotus rosettes radiating halos, tribute threads with gifts, two-colour hatch, survey net, then modern borders drop and every country gets its own colour; history kit (7.8) | 74 |
| m54 | Cast on the Map | journeys, envoys and negotiations; series with a recurring cast; teaching | storybook Mercator map, the channel's cast acting each verb on real coordinates, tear-off calendar, room portal into a decision scene, playbill chapter card, curtain call; history kit (7.8) | 77 |
| m55 | Then-over-Now Peel | one place in two eras: old coasts, lost canals, moats, erosion; local history | hand-tinted survey sheet over today's satellite, unroll and peel on the spoken date, lost features in glowing red ink, peek hole, km ruler and "lost" counter, home pin; history kit (7.8) | 80 |
| m56 | War-Board Epic | many-sided wars and dynasties (Three Kingdoms, Warring States); one-clip epics and daily EP series | lacquered board on a walnut table over real relief, tiles flip on conquest words, banners on roads, alliance rope, battle badge with counters, score panel, year plaque; history kit (7.8) | 83 |
| m57 | Inkwash Long-Listen | calm 40 to 70 min long-listen documentaries; local history and administration; document-led stories | cream paper and black ink that draws itself, ink washes, enso chapter cards, document slips, source cards and assumption stamps, ink-drawn table of contents; hold-based cheap render; history kit (7.8) | 87 |
| m58 | Chibi Map History | world history told for fun: canals, voyages, wars, true-but-unbelievable stories; 8 to 12 min long forms that cut between map and cartoon scenes | NASA satellite globe with country cloth fills, routes drawn by a steamer, front lines, pins and a tiny cast on the map (30 to 40 %); painted 2.5D cutaway sets with a big-head cast (60 to 70 %); year rail odometer, postal date stamps, count-up chips, iris from the pin into each scene; history kit (7.8) | 90 |
| m59 | The Whole War, Day by Day | a whole war from declaration to treaty in 60 silent-readable seconds; "every day of the war" long forms with a narrator | pale atlas relief, two solid sides, an amber front moved every day by a per-cell day field, hundreds of pennant flags that fall and re-raise, split-flap date board (CE + BE), battle bursts, headline strip, casualty race, siege badges, treaty card; history kit (7.8) | 93 |
| m60 | History HUD Map | 10 to 15 min chaptered history videos (Thai wars and campaigns told front by front, world wars too) and a 70 to 100 s Short from the same episode file | NASA satellite globe graded warm and aged with paper grain, realms as period colour washes (ochre, madder) that spread like ink inside a hand-inked border, occupied ground as ink blots that grow and recede, brush-edged army arrows with banner badges, seal icons; lacquer-and-gold HUD: chapter seal with beads, rolling BE era counter, brush-reveal title card, headline every ~8 s, evidence card, word-timed captions; inset stage window where the chibi cast acts the moment; 30 s chunked long render; history kit (7.8) | 96 |

The satellite styles m28 to m44 share one Shorts satellite chapter in the style guide (page 103): measured pacing, identity, tokens, imagery licences, and the story patterns of Thai province rankings (m33, m34) and "why" explainers (m35). The chapter "Make your channel unique" (page 156) shows the 12 map looks with a STYLE SPEC each, the 12 skins, the 6 mascots and Design DNA (section 14.0) (page 167); the chapter "Insert photos from Wikimedia Commons" (page 170) covers photos (section 14.7), and "Click-worthy clip covers" (page 173) covers clip covers (section 14.8). Style m49 has its own chapter "Cinematic Real-Terrain 3D" (page 231) and its own code (section 7.7). If the human does not own the style guide, design the identity with section 14 instead and use `resources/styles-catalog.md` plus this table for routing.

The history styles (m50 on) open the catalogue with the chapter "History on the map" (page 58): what wins in 2026, picking a style per story, the long-form chapter and re-hook system, honesty rules and Thai sensitivities (section 9.4 holds the same rules). Their code ships in `scripts/history/` (section 7.8). Each history page adds visual grammar, the device that moves on the spoken word, a Shorts template, a long-form template and a one-sentence ask. Route history stories by what the story is:

| History story | First choice | Also |
|---|---|---|
| a "why" question about a place, a war or a decision | m50 | m35, m40 |
| a battle or a war day by day, hour by hour | m51 | m29, m05, m49 |
| a kingdom over centuries: born, golden age, decline | m04, m53 | m40, m55 |
| tribute, vassals, dual overlords, how borders were drawn | m53 | m31 |
| envoys, journeys, negotiations, a recurring cast | m54 | m08, m38 |
| one place then and now: coast, canal, moat, old town | m55 | m39, m44 |
| many-sided wars, dynasties, a daily EP series | m56 | m29 |
| a 40 to 70 min long-listen led by documents | m57 | m44 |
| world history with people and jokes; a long form that cuts between the map and cartoon scenes | m58 | m54, m29 |
| a whole war, declaration to treaty, in 60 s with the sound off | m59 | m51, m04 |
| a 10 to 15 min chaptered history video with a HUD, era counter and an inset stage | m60 | m58, m51 |

A human who writes "history HUD map", "HUD map", "10-minute map long video", or "chibi inset on the map" means m60: copy its long form (7.8) and pace it with the HUD long-form numbers in 9.4.

## 9. Pacing rulebook (numbers)

### 9.1 Shorts and Reels, 60 to 95 s (9:16)

Measured on 4 high-view Thai map Reels (87 to 173 s, 407K to 2.6M views, Oct 2026) with whisper and frame differences: first spoken line ends at 2.9 to 4.3 s; one narrator speaks 13 to 17 Thai characters per second almost without pauses (0 to 0.2 s between phrases); a caption or headline changes every 1.9 to 3.1 s; a new visual every 2.0 to 3.5 s; the music bed sits about 10 dB under the voice on the satellite-style clips (3 to 4 dB on the explainer clips); zoom-blur transitions 0 to 9 per clip. Both satellite clips turn with "actually" at about 55 % of the clip, and end on an unfinished line that loops into the hook.

Our 80 s skeleton (scale the times for 60 to 95 s):

| Slot | Time in 80 s | Rule |
|---|---|---|
| Hook | 0 to 3 s | Paradox or why-question with a real place, date or number, at most 2 short lines, readable on frame 0, picture already moving, no logo intro |
| Anchor | 3 to 8 s | Place + date: zoom from the globe, first fill, calendar card |
| Stakes | 8 to 15 s | One number + one familiar comparison (Bangkok to Chiang Mai, stadiums, Thailand's area) |
| Escalation | 15 to 24 s | Second fact or action: tokens move, a line draws |
| Question again | about 24 to 27 s (30 %) | The same question, sharper; a "?" badge |
| Reasons 1-2-3 | 27 to 48 s | About 7 s each, numbered badge, one camera move per reason |
| Turn | about 50 s (55 to 62 %) | "Actually..." + the fact people did not know |
| Payoff | 53 to 68 s | Consequence, cost, outcome; one quiet beat allowed (dim the map, slow count-up) |
| Recap | 68 to 76 s | The 3 badges placed on the map, one caption each |
| Loop line | last 2 to 4 s | An open line ("Because at that moment...") that leads back into the hook |

- Beat grid: a new visual every 2.5 to 3.5 s; never a still frame longer than 4 s; a caption every 1.8 to 2.8 s.
- Captions: one line, at most 24 characters in the narration language on screen (the voice may say more), one keyword marked (number, place or turn word).
- Voice: 13 to 16 Thai characters per second (English: about 150 to 170 words per minute), near-continuous; bed 8 to 12 dB under the voice; a soft whoosh on each zoom blur.
- Camera: push-in on every hold; zoom blur 0.3 to 0.5 s only for continent jumps (at most 8 per clip); globe spin for far hops.
- Layout 9:16: key content between y 200 and y 1480; hook in the top third; caption at about 70 % height; credits small under the safe zone.
- War and disaster: non-graphic devices only (flash, rings, counters), no glorifying, a closing line that honours the people.

### 9.2 Long video, 16:9, 10 min (8:30 to 12 min)

Our defaults (not measured on other channels; tune with your own retention graphs):
- Length 10:00 by default (section 12.1 has the 10-minute chapter template, the files and the chunked render); 8:30 to 12:00 allowed (mid-roll ads need 8:00 or more; the margin survives trims).
- Cold open 20 to 30 s from the most surprising map moment, ending on the question of the episode.
- 6 to 10 chapters (10 min: cold open + 7 chapters + ending, 12.1), each with its own question, a chapter card (2 to 3 s) with a one-line re-hook and an open loop at its end, so a re-hook lands every 60 to 90 s; payoff of the opening question in the last chapter; a mid-video CTA at about 40 % (an episode-specific comment question card, never a subscribe plea) and the same question again on the end card.
- **Formats per chapter:** each chapter (60 to 100 s in 10 minutes) uses ONE format of 9.3 on the episode's topic and neighbouring chapters use different ones. A chain that works for most topics: cold open (format 1 or 9 hook) → ch1 format 4 or 6 (take the viewer to the place) → ch2 format 3 or 5 (the conflict or the comparison that shows the scale) → ch3 format 2 or 7 (the numbers or the two years as evidence) → ch4 to ch5 format 1 (answer the big question layer by layer, then "actually") → ending. Stretch a format's 80 s template by chapter length ÷ 80; its rules still apply. List the chapter formats in the episode plan for the script gate.
- Scenes 6 to 15 s; something on the map changes every 4 to 8 s (fill, label, line, counter, camera key); no hold over 15 s; one camera key per beat.
- Voice 12 to 15 Thai characters per second; short pauses (0.3 to 0.6 s) allowed at chapter ends; bed 10 dB under the voice, ducked further under dense facts.
- Text: headline top left or a centred card on chapter starts; numbers and tables beside the map; credits one line bottom right; keep text 96 px inside every edge.
- One idea per scene; the map explains, the narration does not describe what is already obvious on screen.

### 9.3 The 9 story formats (beat templates)

A map channel that uses one skeleton for every clip starts to look templated to viewers and platforms. Use only the formats in `PROJECT.md` (`Formats:`); in a season of 12, use 3 to 4 formats and never the same format in two neighbouring episodes unless the human asked for a single-format series ("12-episode province quiz series" is fine; then vary the hook wording). The numbers, names and times are the style guide's (chapter "9 map story formats", page 18): a human who writes "format 6" means format 6 here. Every format keeps the genre rules of 9.1 (true hook readable on frame 0, a new visual every 2.5 to 3.5 s, captions of at most 24 characters in the narration language, the turn at 55 to 62 %, a closing line that loops into the hook) and section 15 (map honesty). Name the format and the `STORYTELLING.md` framework in the script header. Times are for 80 s; scale them for 60 to 95 s.

| # | Format | Fits | Framework (`STORYTELLING.md`) | Styles that suit (first choice in bold) | Hook shapes |
|---|---|---|---|---|---|
| 1 | Why X even though Y (why paradox) | a place that seems to contradict itself; geography, nature, everyday "why" | Explain (8) + Mystery box (6) + ABT (5) | **m35**, m50, m01, m02, m03, m07, m14, m15, m19, m21, m53, m57 | "Why <X> even though <Y>" · "Ever wonder why <place> ..." |
| 2 | Ranking countdown + reframe | one official table that ranks provinces or countries | Countdown (9) | **m33**, m34, m24, m16, m20, m22, m27, m43 | "Which province has the most <X>, not <Y>" · "Top 10 <X> smallest to largest" |
| 3 | Two-side conflict | wars, campaigns, rivalries over land, routes or markets | Three-act (1) + ABT (5) | **m29**, m56, m51, m58, m59, m60, m05, m09, m49, m31, m54 | "Why <side> lost even though it had the advantage" · "<year> two sides met at <place>" |
| 4 | On this day in history (one date, one place) | an event with an exact date and place; anniversaries | In medias res (7) + peak-end | **m28**, m51, m59, m60, m49, m08, m21 | "<date> <N> years ago in <city> ..." |
| 5 | True size / tokens / head to head | sizes or counts people misjudge; two places compared | Mystery box (6) + ABT (5) | **m37**, m26, m32, m36, m06, m17, m30 | "If you put <X> on top of <Y>" · "<A> vs <B> which is bigger" |
| 6 | Route journey (stopwatch + stops) | one journey that can be timed: transport, goods, migrations, capitals across eras | Story Spine (2) | **m38**, m54, m58, m30, m06, m08, m11, m13, m18, m40, m42, m14, m07, m09 | "From <A> to <B> how long" · "How many km for <goods> to reach <place>" |
| 7 | Same frame, different years | land, water, cities or borders that changed, with data or imagery per year | Before and after (11) | **m39**, m55, m53, m57, m04, m31, m12, m23, m44, m40, m15, m18, m01 | "Here <N> years ago did not look like this" · "<place> lost <amount> in <N> years" |
| 8 | Map quiz | shapes, satellite crops or data clues; loopable Shorts | Mystery box (6) + Countdown (9) | **m41**, m25, m03, m19 | "Can you guess in 5 seconds" · "3 clues, guess <place>" |
| 9 | Odd but true on the map | one odd spot: a border, an enclave, a time-zone jump, where people really live | Iceberg (10) + Kishōtenketsu (4) | **m10**, m02, m22, m27, m34, m55 | "There is a spot in <country> where <odd fact>" |

Beat templates (80 s):
- **Format 1 Why X even though Y:** 0 to 3 s the paradox with a real name · 3 to 8 s a one-line answer while the globe zooms to the pin · 8 to 16 s "look at the map": the visible cause (mountains, river, sea, route) · 16 to 44 s reasons 1-2-3, about 9 s each, numbered badge, one camera move each, every number compared with something Thai viewers know · about 46 s "actually" the exception people do not know · 50 to 68 s what it means for life there today · 68 to 80 s the 3 badges on the map, an A-or-B comment question, the loop line. Rule: every reason must be visible on the map; a reason that is only words is merged or replaced.
- **Format 2 Ranking countdown:** 0 to 4 s the question and the twist ("not <Y>") · 4 to 10 s source, year and "smallest to largest" (named by 10 to 14 s at the latest) · 10 to 55 s ranks 10 to 2, about 5 s each, count-up numbers, one human fact every 2 ranks · 55 to 62 s rank 1, the biggest number, the closest camera · 62 to 74 s "but" the reframe (per person, registered vs resident, value produced vs money in pockets, or what the number does not measure) · 74 to 80 s the viewer's province question and the loop. Rule: one table, one year, one source for all ranks; say how close near ties are.
- **Format 3 Two-side conflict:** the 80 s skeleton of 9.1 as written (hook, anchor, stakes, escalation, question again, reasons 1-2-3, "actually", payoff, recap, loop). Rules: two side colours = token colours, at most 3 tokens per side on screen, every approximate route labelled "Approximate", deaths as ranges with sources, a closing line that honours the people.
- **Format 4 On this day:** 0 to 3 s date, time and place, "everything changed in <N> minutes" · 3 to 10 s globe to city, the calendar flips to the day, the clock shows the time · 10 to 25 s the place that morning (people, size) · 25 to 46 s minute by minute: the clock runs, rings or lines grow, non-graphic devices only · about 48 s "but" what most people do not know about that day · 50 to 70 s what followed, and the same frame today · 70 to 80 s a closing line that honours the people, one question. Rule: clock times come from sources; unknown times say "about".
- **Format 5 True size compare:** 0 to 3 s "If you put X on Y" or "X is bigger than Z" · 3 to 10 s why we misjudge (map projection, or the number people usually quote) · 10 to 42 s 3 comparisons, about 10 s each, each bigger or stranger, with an area or count card · about 45 s "but" the flip (latitude, per person, or a bonus round that changes the score) · 50 to 70 s the official number and a culturally familiar scale comparison · 70 to 80 s "which country next" and the loop. Rule: areas computed from borders say "Calculated from ..."; when they differ from the official figure, show the official one.
- **Format 6 Route journey:** 0 to 3 s "How long from A to B" with the surprising number · 3 to 8 s the start pin, the stopwatch at zero, the vehicle and the rule · 8 to 45 s 3 to 4 legs, about 9 s each: the line draws on the real track or road, stopwatch and km counter run, one fact per stop · about 48 s "but" the slowest leg, the hidden detour or the stop nobody expects · 52 to 68 s arrival: total time, distance, a comparison · 68 to 80 s another vehicle or era, "Which route have you taken?", the loop. Rule: a line that is not the real route is labelled "Schematic, not the actual route" or "Hypothetical route"; computed times say what they are computed from.
- **Format 7 Then vs now:** 0 to 3 s "Here <N> years ago did not look like this" · 3 to 8 s one frame, the old year tab, where it is in the country · 8 to 40 s 3 steps through the years (swipe or timelapse) with area or length measured from the imagery · about 45 s "but" what did not change, or the price of the change · 50 to 70 s the latest image and the change in % · 70 to 80 s the official plan (never a guess) and a question. Rule: the same source and the same frame for every year; past borders are "Approximate".
- **Format 8 Map quiz:** 0 to 2 s "Can you guess in 5 seconds?" · 2 to 6 s rules (3 clues, countdown, number of rounds) · 6 to 56 s 3 rounds of about 16 s: clues, countdown ring, reveal by pulling back to the whole country, one fact per answer, each round faster · about 58 s "but" the trick round that looks like one place but is another · 58 to 72 s the hardest round with the fewest clues · 72 to 80 s "how many did you get" and the loop to round 1. Rule: every clue is a checked fact; the trick is in the look, never in wrong data.
- **Format 9 Odd but true:** 0 to 3 s "There is a spot in <country> where <odd fact>" · 3 to 10 s zoom from the whole country down to the one spot, a dashed line for the border or divide · 10 to 35 s how it came to be, 3 steps of about 8 s (history, rule or data) · about 40 s "but" what it changes in daily life there · 45 to 65 s 1 or 2 similar places in the world, or the number that makes it vivid · 65 to 80 s "Is there something like this near you?" and the loop. Rule: a disputed border is labelled disputed and never drawn as settled; no jokes about the people who live there.

Styles are starters, not limits: a format 6 story about a product, an animal or a sports route gets new map devices built from the closest style (the new scene check in 12.5).

### 9.4 History: what wins, the long-form chapter system and the map/scene formula

The style guide chapter "History on the map" teaches the human the same rules; a human who writes "cold open", "chapters by year", "map cuts to character scenes", "HUD screen", or "10-minute map long video" means this section. Styles: section 7.8 and the history rows of section 8.

**What wins (Thai history map channels, Oct 2026).** History Shorts run 90 to 175 s, longer than other Shorts: a why-question or a big number readable on frame 0, a new visual every 2.5 to 3.5 s, the turn at about 55 %, a recap on the map. Silent-readable Shorts of about 60 s (style m59) carry music only: every beat shows its date, number and words on screen. Long form comes in three shapes: one-clip epics of 20 to 110 min (10 to 25 chapters, chapter cards = YouTube chapters), daily EP series of 11 to 17 min on the same map or board, and long-listen documentaries of 40 to 70 min. A Thai angle inside a world story (Siam in WW1, a Thai battalion abroad) is withheld and revealed at about 70 %.

**Chapter system (every long history video):**
1. Chapters follow years, reasons, eras or acts: 60 to 90 s each in a 10-minute video (template in 12.1), 2 to 6 min in longer ones.
2. Every chapter opens with a card: number, title, year or range and a one-line re-hook ("But the ceasefire order never reached here"), at most 3 s, never a stop in the story.
3. A position rail stays on screen: year rail, chapter beads, phase rail or checklist.
4. A re-hook every 60 to 90 s (in a 10-minute video every chapter card carries one): an open line, an absurd-but-true fact, or a callback to a motif planted in the hook. The HUD long form below keeps its measured 30 to 35 s.
5. The strongest chapter is never first; the big re-hook card sits right before it, at about 60 to 70 %.
6. Cold open on the turning point, never a logo or channel card; end on a cliffhanger (the year rail jumps to the next episode's year), no spoken subscribe line.
7. YouTube chapter lines come from the same chapter table as the cards; send the table with the chapter lines at the script gate (12).
8. Daily EP series: open each EP on the map or board as the last EP left it; end on an unresolved flip.
9. Cut the strongest chapter into a Short from the same project and post it the same day as the long video.

**Map/scene formula (style m58 and any map-plus-character-scene video).** Measured second by second on a high-view 11-minute Thai map-history video (structure only; copy nothing of theirs): map 34 % and character scenes 66 % of the time; 41 switches (about one every 15 s); inside scenes a cut every 2.9 s (median) with a slow push-in; on the map one continuous camera move per block (median 7.5 s), no cuts inside a map block; a character line about every 20 s (never 60 s without one) followed by a 0.3 to 1 s music drop as the laugh beat; a motif planted in the hook and called back every 2 to 3 min; the narrator at a flat 10 to 12 Thai characters per second, music about 20 dB under the voice. Hook (0 to 25 s): big cost or number counting on the map, an absurdly small cause, the famous wrong belief said by a character, a precise correction chip, a promise line, a date stamp; no logo, no title card. Body: acts by year of 60 to 90 s, each opened by the year counter, map block (7 to 20 s, one move, one chip) then scene block (10 to 50 s); one quiet breather act (about 30 s); the local angle at about 70 %; the last 15 % counts down with a clock or calendar; aftermath about 50 s (counters, map redraw, local payoff); cliffhanger 10 to 15 s. Short version (60 to 120 s): 0 to 4 s number + cause, 4 to 8 s the wrong belief, 8 to 12 s date stamp + pin pulse, 12 to 25 s into the scene, 25 to 35 s map route or front with a chip, 35 to 48 s the twist scene, 48 to 55 s the year jumps to "after", 55 to 60 s the callback line.

**HUD long form (style m60 and any HUD chaptered video).** Measured on a high-view 12-minute 9:16 Thai map-history video (structure only; copy nothing of theirs): 14 chapters of about 45 to 50 s with one climax chapter 2 to 3 times as long (134 s), so plan 12 to 14 chapters of 45 to 60 s; a cold open of about 60 s that starts on the climax; each chapter opens in 3 to 5 s with the chapter tab, an era flash, a 2.5 to 4 s eased camera move, the title card and the year said in the first sentence; a headline card every ~8 s (6 to 10 s); the inset stage on screen 70 to 85 % of the runtime with a new scene every ~11 s (8 to 13 s), hidden on big chapter cards; a caption card every ~1.9 s of about 24 characters in the narration language; the narrator flat at 12.5 to 13.5 Thai characters per second; the map camera moving in only ~12 % of frames, no hard cuts; a re-hook every 30 to 35 s; an evidence card about once a minute for ~10 s; music 8 to 12 dB under the voice; the end is a recap and a question card, with no spoken subscribe line. One episode file drives the long cut and the Short; render the long cut in 30 s chunks (7.8).

## 10. Voice-over

### 10.1 Models (checked 3 Nov 2026, https://ai.google.dev/gemini-api/docs/pricing and https://ai.google.dev/gemini-api/docs/speech-generation)

| Model | Use | Price (paid tier) |
|---|---|---|
| `gemini-3.8-flash-lite-tts` | **the only TTS model: every language, Thai included** (Thai channels, English channels, dub tracks, line fixes); the cheapest | $0.50 per 1M text tokens in, $6.00 per 1M audio tokens out (25 audio tokens per second) = $0.0015 per 10 s, about $0.009 per min, about $0.09 per 10 min, through 31 Dec 2026; $1.00 in, $12.00 out = $0.003 per 10 s, about $0.18 per 10 min, from 1 Jan 2027; Batch half price |

`tools/tts.ts` always uses `gemini-3.8-flash-lite-tts`, whatever the narration language, and nothing else: no other model or provider, not even as a fallback. Flash-Lite reads Thai narration well in our own tests (3 Nov 2026, Thai lines voiced and transcribed back); still check every take's transcript (10.4 Accept) and fix a mispronounced line with a spelled-out spoken form (10.3, Mispronounced line).

Free tier: the model is free with low daily limits per project (live numbers: https://aistudio.google.com/rate-limit; reset at midnight Pacific time) and free-tier content may be used to improve Google products. A 90 s Short is 1 to 2 requests; a 10 min episode 5 to 10. Re-check the pricing page before quoting prices. The human's own recorded voice also works: skip 10.2 and 10.3, put the WAV in `episodes/epNN/audio/` and continue at 10.4.

### 10.2 Picking the voice

Prebuilt voice names (for example `Kore`, `Charon`, `Puck`) or the Extended Voice Library (`GET https://generativelanguage.googleapis.com/v1beta/voices`). Voice the episode 1 hook with up to 4 contrasting voices (4 requests), preselect one, let the human pick. Never clone a real person's voice without their written consent.

### 10.3 `tools/tts.ts` (one request, cached, stops at the first 429 or 402)

`tools/tts.ts`
```ts
// One Gemini TTS take (Interactions API), cached by text hash. Exit 75 = HTTP 429 or 402 (quota, spend cap, billing):
// stop everything, no retry; re-run the same command later and every cached take costs nothing.
//   bun tools/tts.ts --text <take.txt> --out <take.wav> [--style <style.txt>] [--voice Kore]
// Model: gemini-3.8-flash-lite-tts, the only TTS model (every language, Thai included; no override, no fallback).
// Cache: cache/tts/<sha256(model, voice, style, text)>.wav; every real request is appended to cache/tts/requests.log.
// <out> gets its Gemini block seams repaired: Gemini voices a take in 5.12 s blocks and some joins land as a click
// mid-word (the voice seems to stumble); the skill's scripts/long/seams.ts smooths them (a repaired take stays as it is).
import { createHash } from "node:crypto";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url).pathname;
const SEAMS = "<skill folder>/scripts/long/seams.ts"; // write the real path of this skill's folder
const CACHE = ROOT + "cache/tts/";
const argv = Bun.argv.slice(2);
const opt = (name: string, fallback?: string) => {
  const i = argv.indexOf(name);
  const v = i >= 0 ? argv[i + 1] : fallback;
  if (v === undefined) throw new Error(`${name} is required`);
  return v;
};
const text = readFileSync(opt("--text"), "utf8").trim();
const out = opt("--out");
const style = argv.includes("--style") ? readFileSync(opt("--style"), "utf8").trim() : "";
const model = "gemini-3.8-flash-lite-tts";
const voice = opt("--voice", process.env.GEMINI_TTS_VOICE || "Kore");

mkdirSync(CACHE, { recursive: true });
const hit = CACHE + createHash("sha256").update(JSON.stringify({ model, voice, style, text })).digest("hex") + ".wav";
const cached = existsSync(hit);
const log = (status: string) => appendFileSync(CACHE + "requests.log", `${new Date().toISOString()}\t${model}\t${voice}\t${out}\t${status}\n`);
const seconds = (f: string) => Number(Bun.spawnSync(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).stdout.toString().trim());

if (!cached) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is empty: open .env and paste the key (never in chat)");
  const body = {
    model,
    input: [{ type: "user_input", content: [{ type: "text", text, ...(style ? { annotations: [{ type: "speech_metadata", style }] } : {}) }] }],
    response_format: { type: "audio" },
    generation_config: { speech_config: [{ voice }] },
  };
  let json: { steps?: { content?: { type?: string; data?: string; mime_type?: string }[] }[] } | undefined;
  for (let attempt = 0; ; attempt++) {
    log("request");
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(600_000),
    }).catch((e: unknown) => e as Error);
    if (!(res instanceof Error) && res.ok) { json = await res.json(); log("ok"); break; }
    const detail = res instanceof Error ? `network: ${res.message}` : `HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`;
    log(detail.slice(0, 120));
    if (!(res instanceof Error) && (res.status === 429 || res.status === 402)) { console.error(`tts: ${detail}\nquota or billing stop: stopping, no retry`); process.exit(75); }
    if (!(res instanceof Error) && res.status === 400) throw new Error(`tts: ${detail}`); // fix the request, do not loop
    if (attempt >= 1) throw new Error(`tts: ${detail}`);
    await Bun.sleep(30_000); // 5xx or network: one retry after 30 s
  }
  if (!json) throw new Error("tts: no response");
  const parts = (json.steps ?? []).flatMap((s) => s.content ?? []).filter((c) => c.type === "audio" && c.data);
  if (!parts.length) throw new Error(`tts: no audio in the response: ${JSON.stringify(json).slice(0, 300)}`);
  const audio = Buffer.concat(parts.map((p) => Buffer.from(p.data!, "base64")));
  const mime = parts[0].mime_type ?? "";
  const raw = !["RIFF", "OggS", "fLaC"].includes(audio.subarray(0, 4).toString("latin1")) || /l16|pcm/i.test(mime);
  const rate = mime.match(/rate=(\d+)/)?.[1] ?? "24000";
  const ff = Bun.spawnSync(["ffmpeg", "-y", "-v", "error", ...(raw ? ["-f", "s16le", "-ar", rate, "-ac", "1"] : []), "-i", "pipe:0", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", hit], { stdin: audio });
  if (ff.exitCode !== 0) throw new Error(`ffmpeg: ${ff.stderr.toString().slice(0, 300)}`);
}
copyFileSync(hit, out);
const seams = Bun.spawnSync(["bun", SEAMS, out]);
if (seams.exitCode !== 0) throw new Error(`seams.ts: ${seams.stderr.toString().slice(0, 300)}`);
console.log(JSON.stringify({ out, seconds: seconds(out), chars: text.replace(/\s/g, "").length, seams: seams.stdout.toString().trim() }));
```

Rules: one request per take (a take = 1 to 4 min of narration, or a whole Short in 1 to 2 takes); editing any word changes the key, so only that take is re-voiced; never delete the cache. **Stop at the first HTTP 429 or 402** (quota, spend cap or billing; tts.ts exits 75): no retry loop, no other key or project. Report which takes are cached and when the quota resets (re-running `tools/voice.ts` later voices only the missing takes; cached takes make 0 requests), then continue with work that needs no voice (scenes, stills on estimated timing). 400: print the body (never the key), fix the request, try once more. Text is read verbatim: spell numbers the way the narrator says them (match the narration language), keep the on-screen digits in captions. Delivery goes in the style text (short director notes: "Native Central Thai documentary narrator, calm and clear, brisk near-continuous pace, about 13 to 17 characters per second for Thai, or ~150 to 170 WPM for English").

**Mispronounced line:** the take is the smallest unit voice.ts places (it trims, joins and aligns whole takes; splitting `takes` to isolate the line would change the neighbouring takes' text and re-voice them), so re-voice the take that holds the line with the same Flash-Lite after fixing its spoken form: in `vo.json` rewrite that beat's narration the way it must sound (numbers and tricky words spelled out, Thai numbers as Thai words, split or rephrase the sentence; the caption keeps its own text) and add a pronunciation hint for that take only, `"hints": { "<take index>": "Say <word> as <spelling>." }` (voice.ts appends it to that take's style, so the other takes keep their keys). Then run `bun tools/voice.ts episodes/epNN` again: only that take makes a request (about $0.009 per min of it), every other take is a cache hit, and timing.json is rebuilt. A take voiced directly with tts.ts (cinema3d `tts-take.wav`) is fixed the same way: rewrite the line's `tts` field, append the hint to its `style.txt`, run its own command again.

### 10.4 Narration file, alignment and tempo

`episodes/epNN/vo.json` (one line per caption beat; `at` = the beat's start second in the scene you animated on a fixed clock):

```json
{
  "lang": "th",
  "style": "Native speaker of standard Central Thai. Documentary narrator: calm, warm, clear. Brisk, near-continuous pace, very short pauses.",
  "target": 15,
  "takes": [0],
  "beats": [[0, "The globe spins toward Asia, then zooms to Thailand"], [2.8, "This is our channel voice test."]
}
```

`takes` = first beat index of each TTS request (for a 90 s Short split once, at the turn; for a long video one take per chapter, so a quota stop loses at most one chapter and the rest stay cached). `target` = characters per second without spaces (Thai 13 to 16; English about 14). Optional `chapters` = first beat index of each chapter of a long video (default: `takes`); voice.ts writes each line's `id` (`b1`, `b2`, ...) and `chapter` (`c1`, `c2`, ... in that order) into `timing.json`, which `scripts/long/chapters.ts` reads (12.1).

`tools/align.py`
```python
"""Beat timings for one take: whisper word timestamps aligned to the known script.

    .venv/bin/python tools/align.py <take.wav> <lines.json> <out.json> [lang] [model]

The script and the transcript are compared character by character (spaces dropped); each script character gets the
time of the transcript character it matches; unmatched stretches (digits whisper wrote for spelled-out numbers,
misheard words) are interpolated between matched neighbours. Writes {"lines": [{"text", "start", "end"}], "duration",
"matched", "transcript"}.
"""
import difflib
import json
import sys

import whisper

wav, lines_path, out_path = sys.argv[1:4]
lang = sys.argv[4] if len(sys.argv) > 4 else "th"
model_name = sys.argv[5] if len(sys.argv) > 5 else "small"
lines = json.load(open(lines_path, encoding="utf-8"))
script = "".join(l.replace(" ", "") for l in lines)

model = whisper.load_model(model_name)
# condition_on_previous_text=False: long Thai takes otherwise fall into skipped or looping windows; temperature 0 only:
# the default sampled fallback turns some takes into noise (a 30 s Thai take came back as 3 matched characters)
res = model.transcribe(wav, language=lang, word_timestamps=True, condition_on_previous_text=False, temperature=0.0, fp16=False)
chars, times = [], []
for seg in res["segments"]:
    for w in seg.get("words", []):
        word = w["word"].replace(" ", "")
        for i, c in enumerate(word):
            chars.append(c)
            times.append(w["start"] + (w["end"] - w["start"]) * i / max(1, len(word)))
transcript = "".join(chars)

at = [None] * len(script)
for blk in difflib.SequenceMatcher(None, script, transcript, autojunk=False).get_matching_blocks():
    for k in range(blk.size):
        at[blk.a + k] = times[blk.b + k]
matched = sum(x is not None for x in at)
duration = float(whisper.audio.load_audio(wav).shape[0]) / whisper.audio.SAMPLE_RATE
known = [(i, t) for i, t in enumerate(at) if t is not None]
if not known:
    sys.exit("align: nothing matched (wrong language, or the take does not read the script)")
full = []
for i in range(len(script)):
    if at[i] is not None:
        full.append(at[i])
        continue
    prev = max((k for k in known if k[0] < i), default=(-1, 0.0), key=lambda k: k[0])
    nxt = min((k for k in known if k[0] > i), default=(len(script), duration), key=lambda k: k[0])
    full.append(prev[1] + (nxt[1] - prev[1]) * (i - prev[0]) / (nxt[0] - prev[0]))

out, pos = [], 0
for l in lines:
    out.append({"text": l, "start": round(full[pos], 3)})
    pos += len(l.replace(" ", ""))
for i, o in enumerate(out):
    o["end"] = out[i + 1]["start"] if i + 1 < len(out) else round(duration, 3)
json.dump({"lines": out, "duration": round(duration, 3), "matched": round(matched / len(script), 3), "transcript": res["text"]},
          open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"align: {matched}/{len(script)} characters matched, {duration:.2f} s")
```

`tools/voice.ts`
```ts
// Narration for an episode or a Short: bun tools/voice.ts episodes/ep01
// 1. one TTS request per take of <dir>/vo.json (tools/tts.ts, cached; exit 75 = quota: stop)
// 2. trims each take, joins with a 0.3 s breath, speeds up with pitch kept (atempo 1.0 to 1.25) to `target` chars/s
// 3. aligns each take at natural speed (tools/align.py) and writes <dir>/timing.json:
//    { seconds, tempo, matched, lines: [{ id, chapter, at, start, end, text }] }  (at = scene second, start/end = real
//    seconds; id b1.., chapter c1.. counted from vo.chapters, else vo.takes: the line ids of scripts/long/chapters.ts)
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const dir = (Bun.argv[2] ?? "").replace(/\/$/, "");
if (!dir) throw new Error("usage: bun tools/voice.ts episodes/ep01");
const ROOT = new URL("../", import.meta.url).pathname;
const PY = [".venv/bin/python", ".venv/Scripts/python.exe"].map((p) => ROOT + p).find((p) => existsSync(p)) ?? "python3";
const vo = (await Bun.file(`${dir}/vo.json`).json()) as { lang: string; style: string; target: number; takes: number[]; chapters?: number[]; beats: [number, string][]; voice?: string; hints?: Record<string, string> };
const A = `${dir}/audio/`;
const GAP = 0.3, TAIL = 0.6;
mkdirSync(A, { recursive: true });

const run = (cmd: string[]) => {
  const r = Bun.spawnSync(cmd, { stdout: "pipe", stderr: "pipe" });
  if (r.exitCode !== 0) { console.error(r.stderr.toString()); process.exit(r.exitCode ?? 1); }
  return r.stdout.toString();
};
const probe = (f: string) => Number(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).trim());
const range = (n: number) => vo.beats.slice(vo.takes[n], vo.takes[n + 1] ?? vo.beats.length);

const takes: string[] = [];
for (let n = 0; n < vo.takes.length; n++) {
  writeFileSync(`${A}take${n}.txt`, range(n).map(([, s]) => s).join(" "));
  // style of this take: vo.style plus its pronunciation hint, if any (a hint changes only this take's cache key)
  writeFileSync(`${A}style${n}.txt`, vo.hints?.[n] ? `${vo.style} ${vo.hints[n]}` : vo.style);
  console.log(run(["bun", ROOT + "tools/tts.ts", "--text", `${A}take${n}.txt`, "--style", `${A}style${n}.txt`, "--out", `${A}take${n}.raw.wav`, ...(vo.voice ? ["--voice", vo.voice] : [])]).trim());
  run(["ffmpeg", "-y", "-v", "error", "-i", `${A}take${n}.raw.wav`, "-af",
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse",
    "-ar", "48000", "-ac", "1", `${A}take${n}.wav`]);
  takes.push(`${A}take${n}.wav`);
}

const chars = vo.beats.reduce((n, [, s]) => n + s.replace(/\s/g, "").length, 0);
const rawSec = takes.reduce((s, f) => s + probe(f), 0) + GAP * (takes.length - 1);
const tempo = Math.min(1.25, Math.max(1, vo.target / (chars / rawSec)));
const pads = takes.map((_, i) => `[${i}]apad=pad_dur=${i < takes.length - 1 ? GAP : TAIL}[p${i}]`).join(";");
run(["ffmpeg", "-y", "-v", "error", ...takes.flatMap((f) => ["-i", f]), "-filter_complex",
  `${pads};${takes.map((_, i) => `[p${i}]`).join("")}concat=n=${takes.length}:v=0:a=1,atempo=${tempo.toFixed(4)}[o]`,
  "-map", "[o]", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", A + "vo.wav"]);
const seconds = probe(A + "vo.wav");
console.log(`vo: ${chars} chars, natural ${(chars / rawSec).toFixed(1)} chars/s, tempo ${tempo.toFixed(3)}, ${seconds.toFixed(2)} s`);

const lines: { start: number; end: number }[] = [];
let offset = 0, matched = 0;
for (let n = 0; n < takes.length; n++) {
  writeFileSync(`${A}take${n}.lines.json`, JSON.stringify(range(n).map(([, s]) => s)));
  console.log(run([PY, ROOT + "tools/align.py", takes[n], `${A}take${n}.lines.json`, `${A}take${n}.align.json`, vo.lang]).trim());
  const a = (await Bun.file(`${A}take${n}.align.json`).json()) as { lines: { start: number; end: number }[]; matched: number };
  for (const l of a.lines) lines.push({ start: +((offset + l.start) / tempo).toFixed(3), end: +((offset + l.end) / tempo).toFixed(3) });
  matched += a.matched * range(n).length;
  offset += probe(takes[n]) + GAP;
}
const timing = { seconds: +seconds.toFixed(3), tempo: +tempo.toFixed(4), matched: +(matched / vo.beats.length).toFixed(3), lines: vo.beats.map(([at, text], i) => ({ id: `b${i + 1}`, chapter: `c${(vo.chapters ?? vo.takes).filter((b) => b <= i).length}`, at, ...lines[i], text })) };
writeFileSync(`${dir}/timing.json`, JSON.stringify(timing, null, 1) + "\n");
console.log(`wrote ${dir}/timing.json (matched ${timing.matched})`);
```

Accept: `matched` at least 0.85 and the take's `transcript` (in its `.align.json`) reads every phrase once: whisper `small` misspells Thai words (that is fine), but a missing or repeated phrase means the TTS skipped or doubled it, so fix the text and re-voice that take; beat starts strictly increase; Thai voice between 13 and 16 characters per second after tempo. For harder Thai (names, numbers) use the more accurate `turbo` model: `python3 tools/align.py take.wav lines.json out.json th turbo` (1.6 GB download).

### 10.5 Time-warp the scene to the voice

Animate every scene on a fixed "scene clock" first (beat `at` seconds from the script), so stills can be checked before any voice exists. Then the voiced cut maps real time onto scene time: each beat's spoken start (minus 0.1 s, so the picture leads the word) lands on that beat's `at`. Scenes read time through `useT()`, so nothing in them changes. Register the voiced cut in `src/Root.tsx` once `timing.json` exists:

```tsx
import { anchors, TimeWarp } from "./kit/core";
import timing from "../episodes/ep01/timing.json";
const SCENE_END = 80; // last second of the scene clock (the loop point)
const warp = anchors(timing, SCENE_END);
const Ep01Voiced = () => <TimeWarp.Provider value={warp}><Ep01 /></TimeWarp.Provider>;
// <Composition id="Ep01-vo" component={Ep01Voiced} durationInFrames={Math.ceil(timing.seconds * 30)} fps={30} width={1080} height={1920} />
```

If a beat is squeezed below 1.2 s or stretched above 2x its scene length, change the script line or the scene timing, not the warp.

**Optional voiced setup test** (1 TTS request, only once the human has put the key in `.env`): save the example above as `episodes/test/vo.json` (its beats match `GlobeTest`), `[[1.6, "whoosh"], [3.5, "tick"]]` as `episodes/test/sfx.json`, run `sh tools/sfx.sh`, `bun tools/voice.ts episodes/test`, `bun tools/mix.ts episodes/test 5`, register `GlobeTest-vo` with `anchors(timing, 5)` as above, render it muted and mux (section 11). Our run: 84 Thai characters, 6.1 s after tempo 1.08, `matched` 0.88 with whisper `small` (misspellings only), the second caption switched on its spoken line, mix -14.1 LUFS and -1.3 dBTP, video and audio both 6.17 s.

## 11. Music, SFX and loudness

`tools/sfx.sh` (original synths with ffmpeg only, nothing to license: a 90 s documentary bed, whoosh, tick, soft thud)
```sh
#!/bin/sh
# Writes public/audio/{bed,whoosh,tick,impact}.wav. Usage: sh tools/sfx.sh
set -e
mkdir -p public/audio && cd public/audio
R=48000
F="ffmpeg -loglevel error -y"
$F -f lavfi -i "aevalsrc='st(0,mod(floor(t/4.8),4));st(1,mod(t,4.8));st(2,min(1,ld(1)/1.2)*min(1,(4.8-ld(1))/0.9));\
st(3,if(eq(ld(0),0),146.83,if(eq(ld(0),1),116.54,if(eq(ld(0),2),174.61,130.81))));\
st(4,if(eq(ld(0),0),174.61,if(eq(ld(0),1),146.83,if(eq(ld(0),2),220.0,164.81))));\
st(5,if(eq(ld(0),0),220.0,if(eq(ld(0),1),174.61,if(eq(ld(0),2),261.63,196.0))));\
st(6,mod(t,2.4));st(7,mod(t,0.75));\
0.07*ld(2)*(sin(2*PI*ld(3)*t)+0.5*sin(2*PI*ld(3)*1.004*t)+0.25*sin(4*PI*ld(3)*t)+sin(2*PI*ld(4)*t)+0.5*sin(2*PI*ld(4)*1.004*t)+0.25*sin(4*PI*ld(4)*t)+sin(2*PI*ld(5)*t)+0.5*sin(2*PI*ld(5)*1.004*t)+0.25*sin(4*PI*ld(5)*t))\
+0.16*sin(2*PI*73.42*t)*(0.8+0.2*sin(2*PI*0.1*t))\
+0.22*sin(2*PI*55*ld(7))*exp(-9*ld(7))*min(1,ld(7)*400)\
+0.05*sin(4*PI*ld(5)*ld(6))*exp(-2.5*ld(6))*min(1,ld(6)*300)':s=$R:d=90" \
  -af "lowpass=f=3000,aecho=0.8:0.7:180|320:0.3|0.2,afade=t=in:d=1.5,afade=t=out:st=87:d=3,alimiter=limit=0.89:level=false" bed.wav
$F -f lavfi -i "aevalsrc='(random(0)*2-1)*pow(sin(PI*t/0.7),2)*(0.6+0.4*sin(PI*t/0.7))':s=$R:d=0.7" \
  -af "highpass=f=300,lowpass=f=3800,volume=1.6,alimiter=limit=0.89:level=false" whoosh.wav
$F -f lavfi -i "aevalsrc='0.9*sin(2*PI*(36+30*exp(-6*t))*t)*exp(-3.2*t)*min(1,t*200)+0.35*(random(0)*2-1)*exp(-25*t)':s=$R:d=1.6" \
  -af "lowpass=f=900,afade=t=out:st=1.3:d=0.3,alimiter=limit=0.89:level=false" impact.wav
$F -f lavfi -i "aevalsrc='0.6*sin(2*PI*1150*t)*exp(-55*t)+0.4*(random(0)*2-1)*exp(-260*t)':s=$R:d=0.15" \
  -af "highpass=f=400,alimiter=limit=0.89:level=false" tick.wav
ls -l
```

Other music: only tracks the human has the right to use in monetised videos (YouTube Audio Library with its licence terms, a paid library licence in the human's name, or their own). Note every track and its licence in `DATA.md` and the description.

`episodes/epNN/sfx.json`: cues in scene seconds, for example `[[1.2, "whoosh"], [3.3, "tick"]]`. Whoosh on each zoom-blur key at the fastest part of the move (key `t` + `d` / 2), tick on badges and calendar stamps, impact (soft low thud) only for non-graphic turning points.

`tools/mix.ts`
```ts
// Voice + bed 10 dB under + SFX cues (scene seconds mapped through the same time-warp) -> two-pass loudnorm to
// -14 LUFS / -1.5 dBTP. Usage: bun tools/mix.ts episodes/ep01 <sceneEnd>   -> <dir>/audio/mix.wav
import { anchors, warpTime } from "../src/kit/core";

const [dirArg, endArg] = Bun.argv.slice(2);
if (!dirArg || !endArg) throw new Error("usage: bun tools/mix.ts episodes/ep01 <sceneEnd seconds>");
const dir = dirArg.replace(/\/$/, "");
const timing = await Bun.file(`${dir}/timing.json`).json();
const cues = (await Bun.file(`${dir}/sfx.json`).exists()) ? ((await Bun.file(`${dir}/sfx.json`).json()) as [number, string][]) : [];
const inverse = anchors(timing, Number(endArg)).map(([real, scene]) => [scene, real] as [number, number]);
const sec = Math.ceil(timing.seconds * 30) / 30; // = the voiced composition's length, so the mux never cuts the video
const GAIN: Record<string, number> = { whoosh: 0.22, tick: 0.3, impact: 0.55 };
const ff = (args: string[]) => {
  const r = Bun.spawnSync(["ffmpeg", "-nostdin", "-hide_banner", "-y", ...args], { stderr: "pipe" });
  if (r.exitCode !== 0) throw new Error(r.stderr.toString().slice(-1500));
  return r.stderr.toString();
};
const A = `${dir}/audio/`;
const graph = [
  `[0]aresample=48000,loudnorm=I=-16:TP=-2:LRA=9,aresample=48000[v]`,
  // bed about 10 LU under the voice, faded at both ends
  `[1]atrim=0:${sec},loudnorm=I=-26:TP=-8:LRA=7,aresample=48000,afade=t=in:d=0.6,afade=t=out:st=${Math.max(0, sec - 0.8).toFixed(2)}:d=0.8[b]`,
  ...cues.map(([at, kind], i) => `[${i + 2}]volume=${GAIN[kind] ?? 0.3},adelay=${Math.round(warpTime(inverse, at) * 1000)}:all=1[s${i}]`),
  `[v][b]${cues.map((_, i) => `[s${i}]`).join("")}amix=inputs=${cues.length + 2}:normalize=0:duration=first,apad=whole_dur=${sec}[m]`,
].join(";");
ff(["-i", A + "vo.wav", "-i", "public/audio/bed.wav", ...cues.flatMap(([, k]) => ["-i", `public/audio/${k}.wav`]), "-filter_complex", graph, "-map", "[m]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", A + "mix-pre.wav"]);
const m = JSON.parse(ff(["-i", A + "mix-pre.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]).match(/\{[\s\S]*\}/)![0]);
ff(["-i", A + "mix-pre.wav", "-af", `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000`, "-ar", "48000", "-c:a", "pcm_s24le", A + "mix.wav"]);
console.log(`mix: ${cues.length} cues, ${sec.toFixed(2)} s -> ${A}mix.wav`);
```

Render the voiced cut muted, then mux and check:

```
bunx remotion render src/index.ts Ep01-vo episodes/ep01/out/ep01-video.mp4 --muted
ffmpeg -y -i episodes/ep01/out/ep01-video.mp4 -i episodes/ep01/audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart episodes/ep01/out/ep01-final.mp4
ffmpeg -i episodes/ep01/out/ep01-final.mp4 -af ebur128=peak=true -f null -     # read the Summary: I and True peak
```

Accept: integrated loudness -14 LUFS (plus or minus 1), true peak at or below -1 dBTP, the voice clearly over the bed (bed about 10 dB under), SFX under the voice.

## 12. Episode pipeline

Copy this checklist into `episodes/epNN/status.md` and tick steps with dates. Each step has an acceptance check; do not start the next step until it passes. **[human]** = stop and wait for approval; batch everything due at that gate into one message.

1. **Brief + angle.** `brief.md`: working title, one-line angle (a paradox or why-question with a real place, date or number), format (Short 60 to 95 s or long 16:9), format (number, name, framework from 9.3) of the story, target length, the hero on the map (the place, route or people the camera follows; guide mascot and tokens), look and data (style id or the locked card; datasets with their year), the map moment that will make people stop scrolling, words and claims to avoid. Accept: the angle is specific (not "the history of X"); every field is filled; the human confirmed the brief, or the topic comes from an approved series plan. **[human] approve topic** (offer 3 with one preselected when asked for ideas).
   **Brief from the human.** When the human gives a loose idea ("a story about the Kula Trail", "a clip about the Laos railway", a link plus "like this but about X"), do not ask open questions: fill the brief yourself and confirm it in ONE message in the human's language. Fill each slot from the human's words first, then `PROJECT.md` (formats, locked look), `STYLE-CARD.md` and the episode table; check 1 or 2 sources quickly so the angle is true before you offer it (full research is step 2).
   - **1 Topic + angle:** the one question this episode answers, phrased as what makes a viewer stop scrolling.
   - **2 Format:** from `Formats:` in `PROJECT.md`, the one that fits best (9.3 "Fits") with a one-line reason. A format word in the idea ("why", "ranking", "conflict", "on this day", "compare", "journey", "then vs now", "quiz", "odd") wins, even outside the chosen list; add it to `Formats:`.
   - **3 Length + voice:** target seconds or minutes, 9:16, 16:9 or both, the narrator's tone, polite ending particles if narration is Thai.
   - **4 Hero on the map:** the place, route or group the camera follows all clip; the guide mascot (if the card has one) and the tokens, with side colours for format 3.
   - **5 Look + data:** the locked card or a style id (section 8), the datasets and their year (section 5), the period of the story. A place, data layer or device no style has is "new" (the new scene check in step 5).
   - **6 Map moment:** the one picture viewers will remember and about which second it lands.
   - **7 Off-limits:** what this episode will not do (rules 1.5 to 1.8, disputed borders, numbers with one source, another channel's look).
   ```
   Episode brief summary. Reply "ok" or correct only the slots that are wrong.
   1. Topic + angle: <topic> This episode answers <one stop-scrolling question>.
   2. Story format: <number and name> because <short reason>.
   3. Length + voice: about <80> s, <9:16 / 16:9>, tone <...>, polite particles if Thai narration.
   4. Hero on the map: <place, route, or group the camera follows> guide <...> tokens <...>
   5. Look + data: <channel look or style NN> data from <source, year> <new scene if any>
   6. Map moment viewers remember: <one picture> around second <N>
   7. Off-limits: <e.g. no settled-looking disputed borders, no single-source numbers>
   ```
   **[human] confirm brief** (loose ideas only): wait for the answer (silence is not approval), write `brief.md`, then go to step 2.
2. **Research.** `research.md` table: `claim | source 1 (title, publisher, URL, published date, accessed date) | source 2 | status VERIFIED / CONTESTED / LEGEND`. Prefer primary sources, museums, universities, agencies, major reference works; never another YouTube video or an AI answer. List every place with its lon/lat and which map dataset will draw it. Accept: every claim the script will use has 2 independent sources.
3. **Script.** `script.md` header: the format (number and name from 9.3) and the `STORYTELLING.md` framework; then the table `| beat | scene second | narration | map state (region, layers, camera key, overlay) | caption (<= 24 chars in the narration language, **keyword**) |`, following the chosen format's beat template in 9.3 (Shorts; scaled to the target length) or the chapter plan of 9.2 (long). Spell numbers in narration as spoken; keep digits in captions. **Hook options:** write 5 hooks in the format's hook shapes, each a different angle (a number, a comparison, a question, a contradiction, "you" in the scene), all true, one preselected with a one-line reason; the approved hook becomes beat 1. Keep a list of used hooks in `PROJECT.md` and never reuse one. Accept: hook rule; the beats land within about 3 s of the format's template times (scaled); every fact maps to `research.md`; length estimate from characters / target speed; approximate lines and simulations are listed with their on-screen notes. **[human] approve script** (send the script, the research table and the 5 hooks in one message).
4. **Data + DATA.md.** Write `tools/bake/epNN.ts` from the sources in section 5 only (ask before adding another source); fill `DATA.md`. Run it. Accept: files in `public/geo/` under 1 MB each; credits for every dataset in `DATA.md`.
5. **Scenes on the scene clock.** `src/episodes/epNN/EpNN.tsx` (or one file per Short): camera `KEYS`, `CAPTIONS`, fills, labels, tokens, counters, all driven by `useT()`; register both formats in `Root.tsx`. Rules: animate only with frame-based helpers (no CSS animations, no `Math.random`); every beat has its own map state that starts on its `at`; something moves at all times; labels appear after the feature they name; credits on screen for every dataset in use. Accept: `bunx tsc --noEmit` clean.
   **New scene check: before building any map device, data layer, token, mascot or look that the kit (section 7) and the catalog styles do not have,** write it under `## New scenes` in `brief.md` and tick every box; a box you cannot fill is a question for the human, not a guess in code:
   - [ ] The question the scene answers and the beats it serves.
   - [ ] Place, frame (world, country, province, one street) and the year or season of the picture.
   - [ ] Data: dataset, year, licence and on-screen credit (section 5); the human's own file (GPX, CSV) counts. No Google, Mapbox or Esri imagery.
   - [ ] The closest e-book style (section 8) and what it lends: basemap, camera or move. Start from its code, never from an empty file.
   - [ ] The new move and the one picture viewers will remember.
   - [ ] Numbers on screen: counter, unit, rounding, the source line under it.
   - [ ] Honesty labels needed (Approximate, Simulation, Calculated from ...) per section 15.
   - [ ] Both formats: where the key content sits in 9:16 (y 200 to 1480) and 16:9.
   - [ ] Identity: colours, fonts and shapes from `STYLE-CARD.md` only; not a copy of another channel's device (14.3).
   - [ ] Reuse: which later episodes can use it.
   Render 3 stills of the new scene and show them with the script gate (or before step 6 when it comes later).
6. **Still QA.** For each beat render its start and 50 % frames, plus 0, 25, 50, 75, 100 % of the whole clip, in the target format (and the other format if both are planned): `bunx remotion still src/index.ts EpNN episodes/epNN/out/stills/f0123.jpg --frame=123 --scale=0.5` (or one `render ... --sequence --frames=a-b --every-nth-frame=n --image-format=jpeg` per range; it names files `element-0.jpeg`, `element-1.jpeg`, ... in frame order). Open and look at every image. Accept: QA checklist 13 (visual + map honesty) passes. **[human] approve stills** (send contact sheets: `ffmpeg -y -pattern_type glob -i "episodes/epNN/out/stills/*.jpg" -vf "scale=270:-1,tile=6x4" episodes/epNN/out/sheet-%02d.jpg`).
7. **Voice.** `bun tools/voice.ts episodes/epNN` (section 10). Accept: section 10.4 checks (matched, transcript, speed). For a new channel include the voice samples at the script gate.
8. **Sound.** `sfx.json` cues; `bun tools/mix.ts episodes/epNN <sceneEnd>`. Accept: section 11 numbers.
9. **Voiced preview.** Register `EpNN-vo` (10.5), render at half size with a burnt-in beat id when useful: `bunx remotion render src/index.ts EpNN-vo episodes/epNN/out/preview-v1.mp4 --scale=0.5 --crf=28 --muted`, mux the mix (section 11). Accept: pictures change within 2 frames of their first word on 3 spot checks (`ffmpeg -ss <s> -i preview.mp4 -frames:v 1 check.png`). **[human] review preview** (feedback as timecode or beat id, what, what it should be).
10. **Revisions.** Change only the named beats; re-render their stills; keep a numbered changelog in `status.md`. Accept: every note answered (done, or why not) in one reply.
11. **Final render.** Short: full size, muted, then mux and loudness (section 11). Long video: in chunks with `scripts/long/render-chunks.ts` (12.1 step 6; resumable, mix muxed once), then the loudness and chapter steps of 12.1. Accept: QA file checks pass.
12. **Shorts from a long episode** (long format only): 1 to 3 Shorts, each its own script (60 to 95 s, own hook, ends on a curious fact, never "watch the full video"), its own voice requests, re-composed in 9:16 with the same baked data and camera keys (section 16). Same steps 3 to 11 at Short scale.
13. **Upload kit** (section 17). **[human] final approval**: one message with the final file(s), thumbnail options (long), `upload.md`, preselected title. Wait for an explicit yes.
14. **Human uploads.** You never upload. Afterwards record the URL and date in `PROJECT.md`; delete old previews and stills of this episode only after the human confirms.

### 12.1 Ten-minute long video (one long 16:9 episode, end to end)

The human writes "make a long video", "10-minute video", "chaptered long form" or picks B at question 3 (section 2): plan, voice and render one long video with the steps of section 12 plus the files below. **10 minutes is the default** (8:30 to 12:00 is allowed: mid-roll ads need 8:00 or more and the margin survives trims). History stories use a history style (7.8) inside the same steps; style m60 has its own one-file long form (`tools/m60-long.ts`, 7.8) and its own HUD numbers (9.4).

**Formats.** Master 1920x1080, 30 fps, H.264 + AAC, -14 LUFS (style m60 long form: 1080x1920 or 1920x1080 from one episode file). From the same project: 3 Shorts 9:16 (step 12, section 16), a thumbnail 1280x720 (cover-16x9, 14.8; or the 3840x2160 still of section 17, readable at 320x180), `captions-th.srt`, the YouTube chapter lines and `upload.md`.

**Chapter template, 10:00** (cold open + 7 chapters + ending; stretch or shrink chapters 1 to 7 evenly for 8:30 to 12:00):

| Start | Part | Length | What it does |
|---|---|---|---|
| 0:00 | Cold open | 0:25 | the most surprising map moment; the episode's question on screen by 3 s and said by 15 s; no logo or channel card |
| 0:25 | Chapter 1 | 1:15 | take the viewer to the place (format 4 or 6 of 9.3); chapter card (number, title, year, one-line re-hook) at most 3 s |
| 1:40 | Chapter 2 | 1:15 | the conflict or the comparison that shows the scale (format 3 or 5) |
| 2:55 | Chapter 3 | 1:10 | the numbers as evidence (format 2 or 7) |
| 4:05 | Mid CTA (about 40 %) | 0:06 | an episode-specific comment question card at the end of chapter 3, said in one line ("What do you think ... comment before you see the answer"); never a subscribe plea or "watch to the end" |
| 4:11 | Chapter 4 | 1:20 | the first layer of the answer; open loop at its end |
| 5:31 | Big re-hook card | 0:04 | right before the strongest chapter |
| 5:35 | Chapter 5 | 1:40 | the strongest chapter (60 to 75 % of the runtime), never first |
| 7:15 | Chapter 6 | 1:15 | the turn: "actually" (format 1) |
| 8:30 | Chapter 7 | 1:00 | the payoff of the opening question |
| 9:30 | Ending | 0:30 | recap on the map (3 points), the comment question, end card 10 to 20 s (next episode on the map, the year rail jumps to it for a series); YouTube end-screen elements sit on this card |

Pacing inside the template: a re-hook every 60 to 90 s (each chapter card's re-hook line and each chapter's open loop, plus one absurd-but-true fact or motif callback inside chapters longer than 90 s; m60 HUD keeps its measured 30 to 35 s), something on the map changes every 4 to 8 s, no hold over 15 s (9.2). YouTube shows the chapter list only with at least 3 chapters of at least 10 s each, the first at 00:00.

**Variety: no visual repeat for more than ~45 s.** A 10-minute map video repeats itself quickly if every chapter is the same zoom-and-fill. The kit avoids it by construction: neighbouring chapters use different story formats of 9.3, so each chapter brings its own device (route + stopwatch, two-side tokens + calendar, counter or ranking table, then-and-now swipe, true-size comparison, photo insert of 14.7); every beat has its own camera key and map state (step 5); the projection changes between world (globe) and region (flat) at least once per chapter; captions and headlines change every 2 to 4 s. Check it on the strip of the final file (one frame every 5 s, below): no two frames within 9 positions (45 s) may show the same shot (same camera framing with the same overlays); fix the chapter, not the strip.

**Files of a long episode** (in `episodes/epNN/`, next to section 3's files):
- `plan.json`: the chapter plan, written at the script gate (step 3) and sent with the script: `{ "title", "description", "sources": [{ "title", "url" }], "tags", "hashtags", "disclosure", "chapters": [{ "id": "c1", "title": "Cold open" }, { "id": "c2", "title": "Chapter 1 ..." }, ...] }`. Chapter ids `c1`, `c2`, ... are in the order of `chapters` in `vo.json` (10.4): `vo.json` `takes` = first beat of each chapter (one TTS request per chapter, 1 to 2 min each) unless a chapter needs two takes, then set `chapters` explicitly.
- `timing.json` (tools/voice.ts): every line with `id`, `chapter`, `start`, `end`.
- `out/chunks/` (render-chunks.ts: chunk files, `times.tsv`, resume state), `out/epNN-final.mp4`, `out/chapters.txt`, `out/full.srt` (= `captions-th.srt`), `out/srt/<chapter>.srt`, `out/upload.md`, `out/strip/`, `out/sheet.jpg`, `covers/epNN/`.

**Steps** (section 12 with these changes; every heavy command under `nice -n 19`):
1. Brief, research, script (steps 1 to 3): the script table follows the template above, the chapter formats are listed per chapter, and `plan.json` is written. **[human] script gate** with the chapter table and the YouTube chapter lines it will produce.
2. Scenes and stills (steps 4 to 6): build chapter by chapter on the scene clock; still QA per chapter.
3. Voice (step 7): `bun tools/voice.ts episodes/epNN`. One request per chapter; on HTTP 429 or 402 tts.ts exits 75 and voice.ts stops: report the cached chapters, keep working on scenes, re-run the same command later (cached chapters make 0 requests; `cache/tts/requests.log` shows each real request).
4. Mix (step 8): `bun tools/mix.ts episodes/epNN <sceneEnd>` writes `audio/mix.wav` at -14 LUFS / -1.5 dBTP; the bed in `public/audio/bed.wav` is 90 s, so for a long video loop it: `ffmpeg -y -stream_loop -1 -i public/audio/bed.wav -t 720 -c:a pcm_s16le public/audio/bed-long.wav && mv public/audio/bed-long.wav public/audio/bed.wav` (or a licensed track of the right length).
5. Voiced preview (step 9) at half size: `bun <skill folder>/scripts/long/render-chunks.ts` with the same `--cmd` as below plus `--scale=0.5 --crf=28` and its own `--dir`/`--out`.
6. **Final render in chunks** (step 11), from the project root:
   ```
   F=$(bun -e 'const t=await Bun.file("episodes/epNN/timing.json").json();console.log(Math.ceil(t.seconds*30))')
   nice -n 19 bun <skill folder>/scripts/long/render-chunks.ts --frames $F --fps 30 --chunk-sec 60 \
     --dir episodes/epNN/out/chunks --out episodes/epNN/out/epNN-final.mp4 --audio episodes/epNN/audio/mix.wav \
     --cmd 'bunx remotion render src/index.ts EpNN-vo {out} --frames={from}-{to} --muted --codec=h264 --crf=16 --jpeg-quality=95'
   ```
   Each chunk of at most 60 s is its own render call, so memory stays flat; before each chunk it checks free disk and memory (exit 75 when short: free space, then run the same command again). After a crash, a stop or a reboot, **run the same command again**: finished chunks are checked frame by frame and skipped, a half-written chunk is rendered again. The chunks are joined without re-encoding and `mix.wav` is muxed once (AAC 192k). On a Mac with 8 GB use `--chunk-sec 30`. `--max-chunks 1` renders one chunk and stops: use it on the first episode to measure the speed (the tool prints seconds of render per minute of video and the time left).
7. Check loudness and file: `bun <skill folder>/scripts/long/loud.ts --measure episodes/epNN/out/epNN-final.mp4` (I -14 plus or minus 1, TP at or below -1; if not, `bun <skill folder>/scripts/long/loud.ts in.mp4 in.mp4` fixes it with the video copied), then the ffprobe check of section 13.
8. Chapters, captions, upload sheet: `bun <skill folder>/scripts/long/chapters.ts --plan episodes/epNN/plan.json --timing episodes/epNN/timing.json --video episodes/epNN/out/epNN-final.mp4 --out episodes/epNN/out` writes `chapters.txt` (00:00 lines), `full.srt`, `srt/<chapter>.srt` and `upload.md` (title, description with the chapter lines, sources, tags). It refuses chapter lists YouTube would not show. Copy `full.srt` to `captions-th.srt` and finish `upload.md` with the rest of section 17 (3 title options, credits from `DATA.md`, pinned comment).
9. Strip and contact sheet (the variety and QA check): `mkdir -p episodes/epNN/out/strip && ffmpeg -i episodes/epNN/out/epNN-final.mp4 -vf "fps=1/5,scale=480:-1" episodes/epNN/out/strip/s%03d.jpg`, then `ffmpeg -y -pattern_type glob -i "episodes/epNN/out/strip/*.jpg" -vf "scale=240:-1,tile=10x12" episodes/epNN/out/sheet.jpg` (120 frames = 10 min). Open the sheet and the frames around each chapter start, the mid CTA and the end card.
10. Thumbnail (14.8): `bun <skill folder>/scripts/cover.ts --card STYLE-CARD.md --from-frame EpNN <second> --headline "..." --number "..." --tag "..." --source "..." --out covers/epNN`; use `cover-16x9.png` (1280x720) and check `legibility.png` at 320 px.
11. Shorts (step 12) and **[human] final approval** (step 13).

**Acceptance checks:** duration within 9:30 to 10:30 for the 10-minute default (8:30 to 12:00 when the human asked); 1920x1080, 30/1, h264 + aac, video and audio the same length (ffprobe); I -14 LUFS plus or minus 1, true peak at or below -1 dBTP; `chapters.txt` starts at 00:00, has one line per chapter card, at least 3 lines, each chapter at least 10 s and the stamps match the cards in the video; `captions-th.srt` text equals the narration, cues 1 to 6 s; the mid CTA card sits at 35 to 45 % and the end card in the last 10 to 20 s; the sheet shows no repeated shot within 45 s; every QA box of section 13.

**Measured render time (Apple silicon Mac, Remotion 4.0.527, `--concurrency` default):** style m60 long cut 1080x1920, 186.9 s in 30 s chunks: 127.4 s of render, **41 s per minute of video** (about 7 min for 10 min). The same chunked m60 long form at 1920x1080 from the shipped kit, 20 s chunks: 37.1 s for 56 s of video (40 s per minute; the first chunk includes the browser start). Satellite (WebGL) and 3D scenes are slower: measure with `--max-chunks 1` before promising a schedule.

**Limits:** disk about 40 MB per minute for the CRF 16 master plus the same again for chunks during the join (keep 4 GB free; chunks are deleted after a good join); voice about $0.09 per 10 min on Flash-Lite, Thai included (10.1), one request per chapter, quota stops are normal and resumable; whisper alignment of 10 min with `small` takes a few minutes on CPU; one render at a time (two Remotion renders on one Mac run out of memory); the chunk join copies streams, so every chunk must come from the same command (change the command, and the fresh run is `--fresh`).

## 13. QA checklist

**Map:**
- [ ] Fills sit exactly on their places at every zoom (same projection for raster and vector); no fill "slides" during camera moves.
- [ ] Every named place is where research says (lon/lat checked); labels appear after the feature they name and never cover it.
- [ ] Approximate lines and simulations carry their on-screen note; computed numbers say "Calculated from ..."; disputed areas are marked as disputed.
- [ ] Credits for every dataset in use are on screen for the whole time it is visible, and in the description.

**Visual (every still):**
- [ ] Only the colours, fonts, badge shape, caption box and mascot of `STYLE-CARD.md` (if the channel has one); `design-dna.ts --check STYLE-CARD.md` prints OK.
- [ ] No text overlapping other text or the subject; nothing cut by the frame edge; 9:16 key content between y 200 and y 1480; 16:9 text 96 px inside every edge.
- [ ] Text contrast at least 4.5:1 against what is behind it (use the glass plate on busy imagery); numbers big and isolated.
- [ ] Narration script renders correctly (no boxes, no clipped glyphs for the language in use) (no boxes, no clipped or floating vowels and tone marks; raise line-height or padding if marks touch the plate edge).
- [ ] Every beat has a distinct map state and visible motion; no still frame over 4 s (Shorts) or 15 s (long).
- [ ] The look matches `STYLE.md` (palette roles, fonts, signature move); no leftover test text.

**Facts:**
- [ ] Every number, name and date in narration, captions, thumbnail, title and description matches `research.md` (2 sources, dated).
- [ ] On-screen numbers equal the narrated numbers (units, rounding, calendar era matches PROJECT.md (e.g. CE vs BCE vs Buddhist Era)).

**Audio and sync:**
- [ ] Each beat's picture changes within 2 frames of its first word; captions never lag the voice.
- [ ] No clipped words at take joins, no silence over 1 s in a Short, bed about 10 dB under the voice, SFX under the voice.
- [ ] -14 LUFS integrated (plus or minus 1), true peak at or below -1 dBTP.

**File:**
- [ ] `ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,duration -of compact <file>`: h264 + aac, yuv420p, 1080x1920 (Shorts) or 1920x1080 (long), 30/1; video duration equals the composition length.
- [ ] Shorts 60 to 95 s (YouTube allows up to 3 min); long 9:30 to 10:30 for the 10-minute default (8:30 to 12:00 when asked), with the 12.1 acceptance checks.

## 14. Identity and styles: build your own, never copy a channel

### 14.0 Design DNA: a look no other student has (run once, before episode 1)

Many people build channels from the same style guide, so the style guide looks alone would make channels look alike. Design DNA fixes that. Before episode 1, turn the channel name and niche into one unique look and lock it in `STYLE-CARD.md`.

1. Run `bun <skill folder>/scripts/design-dna.ts "<channel name>" "<niche>"` in the project root. Add `--style mNN` if the human already chose a satellite-family style (m28 to m44). The script ships with this skill: `scripts/design-dna.ts` and `scripts/design-dna.data.json` (the 12 catalog skins, 3 skin families, 6 guide mascots and 12 font pairs (Thai and Latin subsets)).
2. The pick is deterministic: the same name and niche always give the same card, and a different name gives a different card. It picks 11 things:
   - the main template from the niche;
   - the map look, weighted by the niche: satellite imagery, or one of 12 drawn looks (pastel flat, vivid flag-fill, pastel clay 3D, kawaii sticker, crayon, low-poly, pixel 8-bit, pop-art comic, dark glass dashboard, cloud flyover, felt, minimal contour line);
   - for satellite imagery, one of the family's skins, never the default one;
   - an accent hue shift of 12 to 32 degrees, sometimes with the first two accents swapped;
   - a Thai font pair;
   - the badge shape (hex, circle, square, diamond, shield or ticket);
   - the caption box (glass, bar, outline, tape, underline or bubble);
   - a guide mascot (one of 6, all our own designs);
   - a signature move;
   - a real-photo frame for Wikimedia Commons photos (print, lens, film, split or kb; section 14.7);
   - a cover template (band, stack or badge; section 14.8).
3. It writes `STYLE-CARD.md`. The card holds the palette by role, the basemap grade, fonts, shapes, the mascot, the signature move, a fingerprint, and a ```json skin``` block for the kit.
4. Uniqueness gate: `bun <skill folder>/scripts/design-dna.ts --check STYLE-CARD.md` must print OK. It fails when 3 or more of the 5 accent colours match an e-book skin, or when colours plus fonts, caption, badge and grade are 5 or more matches with one skin. If the human edits the card later, re-run the check.
5. Apply the card to the kit before any episode work:
   - In `src/kit/identity.ts`:
     - `fills` = [a1, a2, a3, a4]
     - `accent`/`onAccent` = key/keyText
     - `glass`, `text`, `space` = ink
     - fonts from the card (`@remotion/google-fonts/<Family>`)
     - `badge` and `caption` names
   - Drawn map looks (the card says "Drawn look <base>"): use `scripts/map-looks.frag.glsl` from this skill as the globe's fragment shader. It needs a second raster per baked region, `<name>.look.jpg` on the same lon/lat grid as the imagery: R = land 0..1 (the same softened OSM land mask the imagery bake uses), G = sqrt(elevation / 6000 m), B = sqrt(depth / 6000 m) (Terrain Tiles), JPEG with `-sampling-factor 1x1`. Bind the world look raster to `u_lw`, the patch rasters to `u_l0..u_l3` (`u_lhas` = 1 where one exists), and set `u_base` (1 pastel, 2 vivid, 3 clay, 4 kawaii, 5 crayon, 6 low-poly, 7 pixel, 8 comic, 9 glass, 10 cloud, 11 felt, 12 contour), `u_land u_land2 u_sea u_sea2 u_edge u_inkc` from the card's map colours, `u_time` (seconds) and `u_px` (min(W, H) / 1080). The overlay fills, chips and arrows follow the card's "Fills / Chips and cards / Arrows" line and the style guide's look STYLE SPEC. The vivid flag-fill look fills a country with its flag: clip lipis/flag-icons (MIT) artwork to the shape and credit it on screen.
   - In `SatGlobe.tsx`, add the grade before the brightness multiply (uniforms `u_grade` int, `u_ga`/`u_gb` vec3 from gradeA/gradeB; 0 natural, 1 night, 2 duotone, 3 paper, 4 relief, 5 mono):
     ```glsl
     vec3 grade(vec3 c) {
       float l = dot(c, vec3(0.299, 0.587, 0.114));
       if (u_grade == 1) return mix(u_ga, u_gb, clamp(pow(l * 1.5, 1.15), 0.0, 1.0));
       if (u_grade == 2) return mix(u_ga, u_gb, smoothstep(0.03, 0.72, l));
       if (u_grade == 3) return mix(u_ga, u_gb, clamp(0.22 + 1.15 * l, 0.0, 1.0)) + 0.22 * (c - vec3(l));
       if (u_grade == 4) { vec3 v = mix(vec3(l), c, 1.55); return clamp((v - 0.45) * 1.3 + 0.47, 0.0, 1.0); }
       if (u_grade == 5) return mix(u_ga, u_gb, clamp(l * 1.25, 0.0, 1.0));
       return c;
     }
     ```
   - Draw the badge shape in StepBadge (and in rank cards) and the caption box in Caption:
     - bar = solid band with an a1 stripe on the left
     - outline = no box, text with a thick ink outline
     - tape = cream paper strip, slightly rotated
     - underline = keyword underlined in the key colour
     - bubble = white speech bubble with an a1 border
   - Draw the guide mascot from the card's description as a code-drawn SVG sticker (section 7.5 rules). Add the one accessory the card asks for.
6. Render 3 stills of the episode 1 idea with the card applied (hook, middle, end) plus the same 3 stills with the style guide style's default look, side by side. **[human] approve the look.** Then record the card's fingerprint in `PROJECT.md`.
7. Every episode: read `STYLE-CARD.md` before the script step, and at still QA check that the frames use only the card's colours, fonts and shapes (QA 13).

The 12 skins also appear in the style guide chapter "Make your channel unique", with a sheet of the same scene in 6 skins per family.

### 14.7 Real photos from Wikimedia Commons (any style, any look)

Real photos make a map story feel like evidence. Use free-licensed photos from Wikimedia Commons only. Never use Google Images, stock sites, social media, news sites or AI-generated "photos".

1. Fetch with the skill's script, from the project root:
   - `bun <skill folder>/scripts/commons.ts search "<keyword>" --take 3 --out public/photos`
   - or near a place: `bun <skill folder>/scripts/commons.ts geo <lat> <lon> --radius 3000 --take 3 --out public/photos`
   Search in English and Thai; both work.
2. Licences:
   - Accepted: public domain, CC0, CC BY, CC BY-SA (any version).
   - Rejected: NC, ND, GFDL-only, "No known restrictions" / unknown, missing licence, fair use / non-free.
   - Also rejected: CC files without an author name, non-photo files (SVG, PDF, video), and files Commons tags with personality rights or trademark restrictions.
   The script prints accept / reject with the reason for every candidate and appends them to `commons-log.json`.
3. Output in the folder:
   - `<slug>.jpg` (max 1600 px wide);
   - `photos.json` (title, file page, author, licence, licence link, on-screen credit);
   - `ATTRIBUTION.md`.
   Copy ATTRIBUTION.md into the video description at upload.
4. On-screen credit, always visible while the photo is: `Photo: <author> · <licence> · Wikimedia Commons`.
   - CC BY-SA: cropping, colour grading or filters are an adaptation. Keep the licence link in the description and say the photo was cropped or graded.
   - CC BY: credit the author and link the licence.
5. Frames (`scripts/photo-insert.reference.tsx` is our kit; adapt its imports to your kit). Every frame draws the credit line and takes its colours and fonts from the channel identity / STYLE-CARD:
   - **print**: a paper print with a pin or tape, tilted 3 to 6 degrees, near its map point with a dashed leader; caption + credit on the paper.
   - **lens**: a round photo lens that grows out of the map pin over 0.8 s, with a tapered stem back to the pin; caption + credit pill under it.
   - **film**: a film strip of 2 to 3 photos with numbered leaders to their stops on a route; numbered credits under the strip.
   - **split**: the photo slides over half the frame (bottom half in 9:16, right half in 16:9), divider in the accent colour, caption + credit.
   - **kb**: full-frame cutaway that opens as a circle from the place, slow zoom and pan for 3 to 5 s, then closes back to the map; lower-third caption + credit.
6. Design DNA picks one frame per channel (STYLE-CARD "Real photos"). Use only that frame.
7. Show a photo at the moment the narration names the place. Use at most one photo every 8 to 10 s in Shorts.
8. Photos of people as the main subject: skip them (personality rights).

### 14.8 Clip covers (thumbnails) with scripts/cover.ts

The cover decides whether anyone opens the clip. One page we studied got about 1M views on a cover asking about Thai people's own risk and about 6.4K on far-away trivia. Covers use the channel's STYLE-CARD, so they match the clips and no other student's covers.

1. Set up once:
   - copy `scripts/Cover.reference.tsx` to `src/covers/Cover.tsx`;
   - in `src/Root.tsx` add `import { CoverComps } from "./covers/Cover";` and `<CoverComps />` inside the Root fragment (3 compositions: cover-9x16 1080x1920, cover-16x9 1280x720, cover-1x1 1080x1080);
   - for frame art, give each scene a `clean` prop: in Root pass `clean` from the input props to the scene, and return `null` from the hook, caption, comment-question and credits components when it is true. Map, props, chips and photos stay.
2. Make a cover (one command, from the project root):
   - `bun <skill folder>/scripts/cover.ts --card STYLE-CARD.md --from-frame <compId> <seconds> --headline "<hook> | <second line with **keyword**>" --number "<one number + unit>" --tag "<series tag>" --source "<data source + date>" --out covers/<episode>`;
   - art from a free photo instead: `--art public/photos/<slug>.jpg --credit "Photo: <author> · <licence> · Wikimedia Commons"`;
   - art from an image model only when the human has one: set env `COVER_IMAGE_CMD` (a command template with {prompt} and {out}) and pass `--prompt "<one hero prop scene>"`. The art must be text-free; all Thai is drawn by code. If the model is out of quota, use a frame.
3. Rules (the script enforces the first):
   - headline under 10 words, ending with "?" or a paradox; no full stop after headline text when the language does not use periods at line ends;
   - one big number from the episode's verified data, with the source line on the cover;
   - one hero subject in the middle third; the series tag in the card's key colour, never another channel's tag, palette or layout;
   - Thailand / everyday-risk angles beat far-away trivia.
4. Template: the card's "Cover template" line (band = colour band on top with a number pill and a corner ribbon; stack = big headline in the lower third and the number on the skin's badge shape; badge = a number medallion in the centre with the headline split around it). `--template` overrides it.
5. QA: open `legibility.png` (all three sizes at phone-feed size, the 9:16 at 320 px tall). The headline and number must read there. **[human] approve the cover** together with the preview gate.
6. Upload `cover-9x16.png` as the Shorts/Reels cover and `cover-16x9.png` as the YouTube thumbnail; keep the photo credit in the description.

### 14.1 Lock the channel identity (once per channel)

A map style has 7 parts. Write them into `STYLE.md` and `src/kit/identity.ts`:
1. **Base:** vector only, relief from elevation, satellite (NASA), dots/grid/blocks, or paper texture; which datasets it needs.
2. **Palette:** 5 to 6 colours with roles (space/background, ocean, land, text, accent) plus 2 to 4 region fill colours; one accent reserved for the one thing to look at; text contrast at least 4.5:1.
3. **Line language:** widths, dash patterns, glow or texture; one kind for the whole channel.
4. **Type:** one heading font and one body font, both OFL with full Thai (Google Fonts: Kanit, Prompt, Sarabun, Mitr, Bai Jamjuree, Chakra Petch, IBM Plex Sans Thai, Noto Sans Thai, Trirong, ...); how labels stay readable (plate, halo or shadow).
5. **Camera language:** globe hops, tilted fly-ins, flat push-ins, route following.
6. **Signature move:** one motion that makes a frame recognisable in the first 3 seconds (a fill that draws its outline then floods, a calendar stamp, a glowing river that grows from its mouth).
7. **Data and credits:** the datasets, licences and credit lines (DATA.md).

### 14.2 Three identities + one wildcard (default when the human picks "design for my channel")

For each concept write a block in `channel/identity.md` (name, the 7 parts, one line on why it fits this audience) and render a 1080x1920 still of a real moment from the episode 1 idea with the kit, restyled: `channel/art-direction/concept-N.png`. Divergence rules: different base or camera language for each, not only colour; no two share a dominant hue family or the same background value; the wildcard breaks the others' logic. Squint test: `ffmpeg -y -i concept-1.png -i concept-2.png -i concept-3.png -i concept-4.png -filter_complex "[0]scale=270:-1[a];[1]scale=270:-1[b];[2]scale=270:-1[c];[3]scale=270:-1[d];[a][b][c][d]hstack=inputs=4" squint.png`; if two read the same, redo one. Show the 4 stills, the squint sheet and a fit score (niche truth, audience, 1-second readability at phone size, weekly production cost, distinctness from the top channels in the niche; 1 to 5 each, preselect the highest). **[human] pick one.** Then update `identity.ts`, render the kit sheet and `GlobeTest` in the new identity, log the concepts in `channel/styles-log.md`.

### 14.3 Do not clone a channel

Viewers recognise a channel from its first frame. If yours looks like someone else's, viewers credit them, and platforms may treat near-copies as unoriginal. Study other channels for pacing, structure and hooks only. Never copy their logo, mascot or characters, header or badge shapes, fonts, caption styling, colour pairings, music, wording or thumbnails, and never trace their frames. Write down the signatures of the 3 to 5 leading channels in the niche (for example "red fills with a yellow keyword", "white tear-off calendar with a red header", "orange accent on navy", "pill-shaped section header") in `channel/styles-log.md` and keep your identity clear of all of them.

### 14.4 A random new style ("invent a random new map style")

Pick sensibly together: a medium metaphor (museum diorama, field notebook, embroidery, tide chart, stained glass, transit map, neon sign, board game, ...), a base from 14.1, a colour logic, a line language and a camera feel. Check `channel/styles-log.md` and the style guide styles so it is not a repeat. Produce one concept as in 14.2 with its still and a 15 s test clip (one place, one number, one reveal) in 9:16 and 16:9, then write its STYLE SPEC block (DATA, BAKE, VISUAL, MOTION, FORMATS).

### 14.5 Building from a reference clip (energy, not copying)

When the human sends a link or 3 to 5 screenshots of a clip they like:
1. Measure, do not copy: hook length, voice speed, caption cadence, how often the picture changes, camera moves, the story skeleton, where the hook, map and numbers sit in 9:16. If you can download the clip legally for analysis, use whisper and frame differences (`ffmpeg -i ref.mp4 -vf "select='gt(scene,0.08)',showinfo" -f null -`); otherwise work from what the human describes. Never put the reference's frames, audio or text into the project.
2. List what makes it recognisable (its signatures, 14.3) and mark them as off-limits.
3. Design a style for this channel with the same kind of energy and pacing but the human's own palette, fonts, shapes and signature move, from open data only.
4. Render a 15 s test in 9:16 and 16:9 with stills at 0, 25, 50, 75, 100 %, show them next to a description of the reference's structure (not its frames). **[human] approve.** Then write the STYLE SPEC block.

### 14.6 Remix a catalog style

Start from the pasted STYLE SPEC (data, bake, camera, motion timing), then change palette, fonts, line language and signature move for this channel. Show a before/after still pair; the remix must pass the squint test against the original.

### 14.9 New looks beyond the catalog and reference-clip breakdown

Two shared workflows ship in the skill folder; read the file before acting. Paths: `<skill folder>/references/` and `<skill folder>/scripts/` (or `tools/` when the project copied `scripts/` there).
- **"design a new look"**, "new style", "wildcard look", "not from the catalog" → `references/NEW-STYLE.md`. Draw: `bun <skill folder>/scripts/style-draw.ts --book map --channel "<channel name>" --niche "<niche>" --out channel/new-style/directions.json` gives 3 new directions + 1 wildcard (8 axes each; at least 2 use an approach none of the 56 catalog styles use; seeded by channel name + time). Then a 6-panel still sheet per direction, self-score, the human picks one letter, lock `STYLE-CARD-NEW.md`, which replaces STYLE-CARD.md (14.0) wherever this file says "the card".
- "redraw direction B only" → `--from channel/new-style/directions.json --redraw B --out channel/new-style/directions.json`; after a hand edit `--check channel/new-style/directions.json` must print OK.
- **"break down this clip"**, "reverse-engineer this clip", "study this reference" + 1 to 3 links or files → `references/REFERENCE-BREAKDOWN.md`: `bun <skill folder>/scripts/ref-breakdown.ts "<link or file>" --out channel/refs/<YYYY-MM-DD>` writes a contact sheet, a timestamped transcript and pacing numbers (downloaded videos are deleted). Read only those, write `breakdown.md` in the human's language, then feed it to NEW-STYLE.md. Structure and pacing only, never their look, characters or words.
- **"designer mode"**, "design from scratch", "no catalog styles" → a separate design-studio skill when installed: it designs a look from scratch with no catalog style data and uses this file only for setup, scaffold and render commands. Do not run NEW-STYLE.md or style-draw for these words. A `STYLE-CARD-NEW.md` whose first line starts with `Source: design-studio` is the channel's locked card: use it wherever this file says "the card" or the look, and skip Design DNA and style-draw `--check` for it.
- This is how 14.2 and 14.4 run now (the draw replaces the hand pick; 14.2's still and STYLE SPEC block still apply), and 14.5 starts with REFERENCE-BREAKDOWN.md. Renderers: the map kit, the satellite globe (7.4), `scripts/cinema3d` (m49) and `scripts/map-looks.frag.glsl`; section 15 (map honesty) still applies.

## 15. Fact-check and map honesty

Maps look authoritative: viewers believe a line on a map. Rules:
1. Every name, number and date has 2 sources in `research.md`; you open them, never trust memory.
2. **Approximate lines are labelled on screen** for as long as they show: army and migration routes, schematic sea lanes, borders for years not in historical-basemaps (and those that are), areas drawn from written accounts. Use "Approximate" or "Schematic, not the actual route" (localize on screen to the narration language) (English: "approximate", "schematic"), and explain the source in the description.
3. Sources on screen: dataset credits in a corner; key numbers carry source and year ("2024 · U.S. EIA").
4. Simulations say "Simulation" (radar, fronts, "what if" scenes).
5. Computed numbers say how ("Area calculated from Natural Earth borders"); if an official figure exists, show the official one.
6. Disputed areas: say they are disputed; never draw a one-sided claim as settled; Natural Earth's borders are one point of view.
7. Uncertain numbers: "about", a range, or "some sources say" with both sources.
8. Topics to avoid or handle with great care: the current monarchy, extremist symbols, ongoing border disputes told from one side, graphic depictions of war or disaster. Past history is fine when accurate and respectful to every side.

Before the final render, run this check and answer as a table, then wait for approval before fixing:
1. Every name, number and date on screen or in narration vs `research.md`; list anything with fewer than 2 sources.
2. Every approximate or schematic line and area, and whether its on-screen note shows.
3. Every credit in `DATA.md`: on screen for the whole time its data shows, and in the description.
4. Every simulation is labelled "Simulation" on screen (localize as needed).

## 16. One scene, two formats (Shorts 9:16 and long 16:9)

- Camera keys use `span` on the shorter side (6.2), so one key list frames the same subject in both formats. Register each scene twice in `Root.tsx` (1080x1920 and 1920x1080) and read `portrait` from `useT()`.
- Only floating elements move between formats: hook (9:16 top third; 16:9 top or a centred card), caption (9:16 at 70 % height; 16:9 at 84 %), calendar and numbers (9:16 upper left, inside the safe zone; 16:9 beside the map), credits (9:16 stacked lines under the safe zone; 16:9 one line bottom right). The kit components already switch on `portrait`.
- A long episode is not a long Short: it has chapters, slower beats and more context (9.2). A Short cut from a long episode gets its own script and voice (step 12), reusing the baked data, kit and camera keys of the scene it comes from. The most surprising number or map move of the long video is usually the best Short hook.
- Workflow: Shorts-first channels build the 9:16 version, check the 16:9 still once in a while for later compilations; long-first channels build 16:9, then compose 1 to 3 Shorts.

## 17. Upload kit and SEO (you prepare, the human uploads)

Write `episodes/epNN/out/upload.md` with:
- **Title:** 3 options, under 100 characters (Shorts: under 60 reads best), the hook's question or paradox with the concrete place, date or number; no clickbait the video does not pay off; preselect one.
- **Description:** first line = the hook (it shows in search and under the Short); 2 to 3 sentences of summary; for long videos chapters (`00:00` first, at least 3, each at least 10 s, ascending, from the timing of chapter starts); sources (title, publisher, URL, date) from `research.md`; data credits from `DATA.md` (OpenStreetMap as "© OpenStreetMap contributors", the full HydroSHEDS text when used, satellite credits); notes for approximate lines and simulations; "Narration voice: AI-generated (Google Gemini TTS)." when TTS is used; music and SFX credits; 3 to 5 hashtags (`#maps #history #shorts` style, topic first).
- **Keywords for search:** 5 to 10 phrases people type (place names in Thai and English, the event, the question) used naturally in title and description, not as a keyword dump.
- **Pinned comment:** a specific question that invites an answer about the viewer's own place or opinion.
- **Thumbnail** (long only): `bunx remotion still src/index.ts EpNNThumb out/thumb-a.png --scale=2` (3840x2160), 2 to 4 big words, the map subject and one accent colour; check at 320x180; JPG under 2 MB. Shorts: choose a frame where the hook and the map read clearly.
- **Captions file:** `captions-th.srt` from `timing.json` (cues 1 to 6 s, at most 2 lines of about 35 Thai characters, text exactly as narrated). Long videos: `scripts/long/chapters.ts` writes it as `full.srt` together with the chapter lines and an `upload.md` draft (12.1 step 8).
- **Studio settings:** language, captions file, category (Education), made for kids (ask; default no), "Altered or synthetic content" (YouTube's AI disclosure: realistic content that could mislead needs Yes; code-drawn maps and TTS narration normally do not; choose Yes if unsure), link the long video from its Shorts via "Related video".
- Accept: every source in the description is in `research.md`; every credit in `DATA.md` is in the description; chapter times match the final file.

## 18. YouTube rules to respect (checked Oct 2026)

- **Inauthentic content** (renamed from "repetitious", 15 Jul 2025) and **reused content** are not eligible for monetization: mass-produced or template-identical videos, and other people's material without significant original change. A map channel keeps a consistent kit, but every episode needs its own research, script, narration, map states and camera. https://support.google.com/youtube/answer/1311392
- **AI disclosure:** required when realistic content could mislead (real people saying or doing things they did not, altered footage of real events or places, realistic scenes that did not happen). Non-realistic code-drawn maps and production help usually do not require it; if unsure choose Yes, it does not limit reach. https://support.google.com/youtube/answer/14328491
- **Mid-roll ads:** videos of 8 minutes or longer. https://support.google.com/youtube/answer/6175006
- **Shorts:** up to 3 minutes for uploads since 15 Oct 2024. https://support.google.com/youtube/answer/15424877
- **Chapters:** first timestamp `00:00`, at least 3, ascending, each at least 10 s. https://support.google.com/youtube/answer/9884579
- **Encoding:** MP4, H.264, 4:2:0, AAC, BT.709 for SDR. https://support.google.com/youtube/answer/1722171

## 19. Troubleshooting

| Symptom | Fix |
|---|---|
| A country fill covers the whole globe or the ocean | Polygon winding: bake through `polys()` (it runs `fixWinding`), or reverse the rings of that polygon. |
| Fill and land do not line up | Different resolutions (110m land with a 50m fill) or different projections. Bake both from the same Natural Earth scale; one projection per scene. |
| Raster relief and vector coast offset | The raster was baked with another standard parallel or bbox than the scene projection (5.5, 6.1). |
| Render slow or hangs | Raw data read at render time, or a huge JSON: move work into the bake, keep `public/geo/*` under 1 MB, simplify more. |
| Thai shows boxes, vowels float or are clipped | Font not loaded or not Thai-capable: load via `@remotion/google-fonts/<Font>` with `subsets: ["thai", ...]`; raise `lineHeight` and the plate's top padding. |
| Font or texture timeout (`delayRender`) | Check the network; load only the weights you use; raise `--timeout=60000`. |
| Satellite globe black, or "WebGL2 unavailable" | Use a WebGL2 renderer: `--gl=angle` (macOS), `--gl=angle-egl` (Linux GPU), `--gl=swangle` (no GPU); set it in `remotion.config.ts`. |
| GIBS returns an XML error instead of an image | Wrong layer name, TIME, or a box order mistake (WMS 1.3.0 EPSG:4326 wants south,west,north,east); print the response text. |
| Tile or Overpass HTTP 429/503 | Slow down: fewer parallel requests, wait, retry with back-off; never loop fast. |
| Render or still hangs after "Getting composition" | The downloaded Chrome Headless Shell does not run here: keep every `@remotion/*` on the pinned version, `rm -rf node_modules/.remotion`, `bunx remotion browser ensure`, retry. |
| Version mismatch errors | `bunx remotion versions`, then `bun add --exact` the same version for all `@remotion/*`. |
| Picture and voice drift apart | Timings are not from the current `vo.wav` (script edited after alignment): re-run `tools/voice.ts`; every composition uses fps 30. |
| Whisper misses beats | Wrong `lang`, or numbers spelled vs digits; read `transcript` in the `.align.json`; use a larger model (`medium`). |
| HTTP 429 from TTS | Stop (10.3). Wait for the reset; never loop retries or switch keys. |
| `--props` JSON breaks on Windows | Use a file: `--props=props/x.json`. |
| macOS older than 15 | Remotion needs macOS 15+. |
| m49 still or render black or flat grey, or `BROWSER ERRORS` with `WebGL`, `Error creating WebGL context` or `Context Lost` | The 3D scene needs WebGL2 through ANGLE: keep `--gl=angle` (the default of stills.ts and render.ts; `m49/remotion.config.ts` sets ANGLE too) on macOS, use `--gl=angle-egl` on Linux with a GPU and `--gl=swangle` without one; render at `--concurrency=1` (every tab holds its own WebGL context), close other GPU-heavy apps, run stills.ts again and read its output. |
| m49 terrain flat, soft or blank on land; the bake warns "Copernicus GLO-30 has no public tile under N % of the close box" | GLO-30 has no public tile there: the bake fills that land from Terrain Tiles (coarser) by itself and `credits.json` already credits Terrain Tiles. Accept the softer relief or move the close box onto covered land. "close field is N % land" means a `close.seaSeeds` point is on land or the coastline leaks: move the seeds into open water inside the box. |
| m49 render slow (seconds per frame) | Chrome is drawing without a GPU (software WebGL). On a Mac keep `--gl=angle`; otherwise render on a machine with a GPU (`--gl=angle-egl`). CPU-only works but is much slower: check with stills and a short `--comps=<id>` render first, keep `--concurrency=1` and tell the human the expected time (7.7). |
| m49 stills fail with `terrain.json: HTTP 404 (run bun cinema3d/bake.ts and units.ts first)` | Run bake.ts and units.ts for that storyboard from `m49/` (the kit's paths are relative to the folder you run in), then the stills again. |

## 20. Licences and sources checked (Oct 2026)

- Remotion is free for individuals and companies with up to 3 employees; larger companies need a company licence: https://www.remotion.dev/license. Docs: https://www.remotion.dev/docs/
- d3-geo (ISC): https://d3js.org/d3-geo. Bun: https://bun.com/docs/installation. ffmpeg: https://ffmpeg.org/download.html. Whisper (MIT): https://github.com/openai/whisper
- Natural Earth terms: https://www.naturalearthdata.com/about/terms-of-use/. OpenStreetMap copyright: https://www.openstreetmap.org/copyright. Terrain Tiles: https://registry.opendata.aws/terrain-tiles/. HydroSHEDS Technical Documentation v1.4 (licence, Exhibit B): https://data.hydrosheds.org/file/technical-documentation/HydroSHEDS_TechDoc_v1_4.pdf. historical-basemaps: https://github.com/aourednik/historical-basemaps. flag-icons: https://github.com/lipis/flag-icons. NASA GIBS: https://nasa-gibs.github.io/gibs-api-docs/. NASA media usage: https://www.nasa.gov/nasa-brand-center/images-and-media/
- Copernicus DEM GLO-30 licence: https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM (linked from https://registry.opendata.aws/copernicus-dem/). three.js (MIT): https://threejs.org. React Three Fiber (MIT): https://github.com/pmndrs/react-three-fiber
- Gemini TTS: https://ai.google.dev/gemini-api/docs/speech-generation, pricing https://ai.google.dev/gemini-api/docs/pricing, rate limits https://ai.google.dev/gemini-api/docs/rate-limits
- Prices, model ids, licences and policies change. Before quoting a price or relying on a licence, open the page and re-check.
