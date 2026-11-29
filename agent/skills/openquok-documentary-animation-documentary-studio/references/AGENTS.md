<!-- local-guard:start -->
> **First check, before anything else.** This file runs shell commands on the **human's own computer** (Cursor, Codex, Claude Code, OpenClaw, or similar with a **local** workspace). If you cannot run commands on that machine (browser-only chat, remote sandbox with no project folder, or attachments-only context with no shell), stop here. Do not install, copy, or recreate project files elsewhere. Tell the human they need a **local agent session** tied to their project folder, then wait.
>
> **Verify:** Run `pwd` and list the working directory. You should see the human's project tree (e.g. `episodes/`, `PROJECT.md`, or the folder they chose for the channel). A generic cloud home with no selected project is not valid. If unsure, ask which app and whether the session is local before proceeding.
<!-- local-guard:end -->

# AGENTS.md: animated YouTube channel studio (setup + episode workflow)

Version 1.0.0 (OpenQuok documentary animation studio skill), ported from workflow 1.7.2, 16 Nov 2026 (1.7.2: voice is gemini-3.8-flash-lite-tts only, as the main voice and as the fix for a bad line, no other model or provider even as a fallback; the voice question offers only Flash-Lite or your own recording (ElevenLabs and OpenAI TTS are gone from it, from `.env` and from 6.1 and 6.3); `--model`, `GEMINI_TTS_MODEL` and the Flash line fix are gone; a mispronounced line gets a spelled-out spoken form and a pronunciation hint in the style and its chapter is re-voiced with Flash-Lite (6.4); 1.7.1: fix mid-word clicks from TTS Lite joins: the voice code of 6.2 runs `scripts/long/seams.ts` on every take (cache hit or new request; gemini-3.8-flash-lite-tts voices in 5.12 s blocks and some joins land as a click mid-word), 6.4 cache rule; 1.7.0: style 51 Night Explainer (key s51) joins 7.5, with `references/NIGHT-CHANNEL.md` (two-series cover system + channel template with 30 example topics); 1.6.0: voice uses gemini-3.8-flash-lite-tts for every language (legacy per-language model picks are gone); a mispronounced line was re-voiced with Flash (replaced in 1.7.2); finished takes are never voiced again just because the model changed; prices re-checked 3 Nov 2026; 1.5.0: section 8.1 10-minute long video: 10 min is the default long length (question 5, 8:30 to 12 min allowed) in 6 to 10 chapters on a timed template with a re-hook every 60 to 90 s, a mid-video CTA at about 40 % and recap + question + end card, a chapter plan file plan.json, a 45 s variety strip check, measured render time and limits; step 11 renders in resumable 60 s chunks with scripts/long/render-chunks.ts (two-pass -14 LUFS), step 14 writes chapters.txt, SRT and the upload draft with scripts/long/chapters.ts; TTS stops at HTTP 402 as well as 429 and resumes from cached chapters; 1.4.0: the first message adds question 6 story formats (the 9 story formats of 5.4, multi-select); a loose idea becomes a full 7-slot brief the human confirms in one message (8, step 1); long episodes get an outline gate with research, 5 hooks and the 3 Shorts topics before the full script (step 3); beat templates per format for 10 min and 60 s (5.5); a checklist before building any new look, host character or picture (7.8); 1.3.2: 1.3.2: section 7.7 routes "design a new look" to references/NEW-STYLE.md (seeded 3 + 1 draw, scripts/style-draw.ts) and "break down this clip" to references/REFERENCE-BREAKDOWN.md (scripts/ref-breakdown.ts); 1.3.1: a guard at the very top stops an agent that cannot run commands on the human's own computer (Chat tab, cloud session, Projects (Beta) thread, files dragged into a chat) and sends the human to the Code tab's Local session in English; the zip ships install.sh, install.ps1 and double-click launchers that copy the skill into ~/.claude/skills (an old copy moves to ~/.claude/skills-backup); 1.3: the e-book grows to 50 styles, table in 7.5; Design DNA in 7.4 with `scripts/design-dna.ts` turns the channel name + niche into a unique STYLE-CARD.md and checks it; Look default A is now "an e-book style made unique with Design DNA"; TTS uses one Flash-Lite model for all languages; prices checked 24 Oct 2026. 1.2: render test before Homebrew, one fixed Homebrew step for the human, no Apple developer-tools dialog, Python 3.12 for whisper, Bun on PATH, Mac speed test without swangle; 1.1 adds STORYTELLING.md). Tested on macOS with Bun 1.4, Remotion 4.0.527, ffmpeg 8.1. 1.2.1: Homebrew block step 1 opens a NEW Terminal window (Command + N when Terminal is already open); README lists the Documents-folder and terminal-setup prompts.

> **For the channel owner: read only this box**
> - This file is for your AI assistant (Cursor, Codex, Claude Code, OpenClaw). You do not need to read the rest.
> - Put this file in your project folder, open the assistant in that folder, and type: "Read AGENTS.md in full, then start environment setup."
> - The assistant asks 6 choices in one message (niche, language, look, voice, format, story formats) with suggested defaults. Reply "ok" to accept all.
> - If the idea is not fully formed, paste a loose pitch; the assistant turns it into a 7-slot brief for you to confirm before work starts.
> - API keys go only in `.env`. The assistant opens the file; you paste keys and save. Never paste keys in chat.
> - The assistant pauses for your review at major milestones and never uploads to YouTube. You always upload yourself.
> - If something breaks, copy the full error text into chat for the assistant to read.

Everything below is for the AI coding agent.

## 0. How to use this file (agent)

- `STORYTELLING.md` (next to this file; the skill copies it from `references/`) holds story science, 12 story frameworks, Shorts vs long-video rules and a storytelling playbook per niche. Read it before planning the channel or a series and before every script, follow its "How to use this file" steps, and name the chosen framework in each script header. Its niche "avoid" column adds to the ground rules below.
- Read this whole file before acting. Some tools load only the first 32 KiB of AGENTS.md automatically (Codex default), so open it with your file tool and read to the end.
- You run the whole job: setup, research, script, voice, timing, animation, QA, renders, metadata. The human only answers short batched questions and approves milestones.
- Keep project state in `PROJECT.md` (decisions, setup results, episode status table). Update it at every milestone. On a new session: read `PROJECT.md` and the current episode's `status.md` first, then continue from the first unchecked step.
- Claude Code reads `AGENTS.md` when the folder has no `CLAUDE.md` (v2.1.277+). If a `CLAUDE.md` exists or your version is older, add a line `@AGENTS.md` to `CLAUDE.md`. Codex and Cursor read `AGENTS.md` directly.
- The 51 style blocks in the e-book are examples, not a closed menu (see section 7; the list is in 7.5). Design DNA (7.4) makes any of them the channel's own. This file holds setup and workflow, not style specs.

## 1. Ground rules

1. **Ask the minimum, batched.** One message per milestone with every question for that milestone, each with a preselected default the human can accept with "ok". Write to the human in their language (the language they use in chat (default English)). Silence is never approval.
2. **Never upload, publish, post, schedule or email** anything without explicit human approval of that exact file. Default: you prepare files and metadata, the human uploads.
3. **Secrets live only in `.env`** (listed in `.gitignore`). Never print, log, commit or paste keys into code, chat, metadata or filenames. Create `.env` from the template in 4.6 and open it for the human (`open -e .env` on macOS, `notepad .env` on Windows, `nano .env` or `xdg-open .env` on Linux). If the human pastes a key in chat, write it to `.env` and suggest rotating it later.
4. **Facts:** every name, number, date and quote on screen or in narration needs 2 independent sources with dates in `research.md`. Never invent quotes or statistics. Contested claims get hedged wording ("some records say").
5. **Original work only:** no clips, images, music or characters from other channels or films. Draw everything in code (SVG/CSS/canvas), synthesize SFX with ffmpeg or use CC0 with the licence noted. The one exception is free-licence photos from Wikimedia Commons fetched with `scripts/commons.ts` (7.6), credited on screen.
6. **Spend carefully:** cache every paid API result (6.4), stop at the first HTTP 402 or 429 (6.5), check stills before full renders.
7. **Disk:** keep at least 50 GB free on the render disk (the project itself needs about 700 MB for `node_modules`, Chrome included; renders, stills and audio grow per episode). If the system disk is short and another disk has room, put temp files there for render commands: `export TMPDIR=/path/on/big/disk/tmp` (macOS/Linux) or `$env:TEMP="D:\tmp"; $env:TMP="D:\tmp"` (PowerShell), creating the folder first. Never put renders in `public/`. Never delete anything outside this project folder; inside it, delete only files you generated (old previews, stills) and never the human's files.
8. **Narration language:** match the language in `PROJECT.md` (default English). Use natural spoken phrasing for that language; no em dashes in any human-facing text. Follow spoken-language rules in `STORYTELLING.md`.
9. **Work in small verified steps.** After each step run its acceptance check. If a check fails, fix it before moving on; tell the human only when you need a decision.
10. If your tool supports subagents, you may split scene building by chapter; one owner integrates `Root.tsx`, the kit and the final render.

## 2. First message to the human (one batch)

- **Niche first.** When `NICHE.md` exists at the project root (written by the separate `free-niche-finder` skill, installed together with this one; `CHANNEL.md` and `LESSONS.md` sit next to it), take question 1's niche and audience, the language, the format, the narration and the topics from it (the first `empty` row of its topic table is the next episode; flip it to `done epNN` when made), take the storytelling rules and presentation from `CHANNEL.md`, follow `LESSONS.md` over everything else and append every correction the human makes to it, and ask only what those files leave open. No `NICHE.md` and the human has no niche yet ("I don't know what channel to make", "help me find a niche", "help me brainstorm ideas"): offer `/free-niche-finder` as the first choice of question 1.
- Bundle: when the human's message is an idea and they did not type this skill's name, and `skill-mixer` is installed next to this skill, follow `skill-mixer` instead: it picks which installed books to combine and calls this file's sections for its part.

Send this (translated to their language) after setup passes (section 4), with your proposed defaults filled in:

```
Setup is done (render test passed: <seconds> s for a 5 s clip). 6 quick choices, reply "ok" to take all defaults:
1. Channel niche and audience. Default: <your best guess from anything they said; if nothing, 3 niche ideas with one preselected>
2. Narration language. Default: English. Dub into other languages later? Default: no.
3. Look. A) an e-book style made unique for your channel with Design DNA (I suggest <number + name from 7.5>) [default]
   B) 3 original styles + 1 wildcard designed for your niche  C) paste a style block from the e-book
   D) a random new style  E) remix e-book style NN for your audience
4. Voice. A) Gemini 3.8 Flash-Lite TTS: multilingual, cheapest, has a free tier, about $0.09 per 10 min ($0.18 from 2027) [default]
   (a mispronounced line: I spell it out, add a pronunciation hint and re-voice just its chapter with the same Flash-Lite)
   B) your own recorded voice
5. Format. Long video 16:9, 10 min [recommended; 8:30 to 12 min] in 6 to 10 chapters + 3 Shorts from its story [default], or Shorts only.
6. Story formats: pick one or more of the 9 story formats (5.4); each episode uses one, neighbouring episodes differ
   1) Mystery: follow evidence piece by piece toward an answer or the best-supported theory
   2) Why [recommended]: explain why or how it works, every step as a picture
   3) Myth-bust [recommended]: a belief most people hold, then prove it with evidence
   4) Timeline: one object that changes form across eras, with a year label every era
   5) True story: one person or one event that sounds unbelievable but is documented
   6) What-if: assume one change, then trace effects from close to far
   7) Countdown / complete set: rank 5–10 items or cover every item in a set by a measurable rule
   8) Data story: one number series over time, or a scale too big to picture without comparison
   9) Iceberg: from what everyone knows down to what few people know
I need the API key for the voice you pick in .env (I'll open the file for you).
```

Question 6: preselect the 2 formats whose "fits" column (5.4) matches the niche best and say why in a few words; the [recommended] marks (2 and 3) are the fallback when the niche is still unknown. A human who answers with a loose idea instead of a number gets the closest format named back for confirmation. Store the answer as `Formats: <numbers>` in `PROJECT.md`.

Record answers in `PROJECT.md`. Then do section 5 (channel setup) and start episode 1.

## 3. Folder layout

```
<project>/
  AGENTS.md  PROJECT.md  STYLE-CARD.md  .env  .env.example  .gitignore
  package.json  tsconfig.json  remotion.config.ts
  channel/
    bible.md            show bible (section 5.1)
    style.md            locked art direction (section 5.3)
    art-direction/      concept stills, squint sheet, scores
    styles-log.md       every style concept ever proposed (avoid repeats)
  src/
    index.ts  Root.tsx  SetupTest.tsx
    kit/                palette.ts type.ts Character.tsx props/ Label.tsx Watermark.tsx camera.ts
    episodes/ep01/      Ep01.tsx scenes/*.tsx shorts/*.tsx Thumb.tsx
  public/ep01/          ONLY the audio the compositions play (voice.wav, sfx/*.wav, music bed)
  tools/                your helper scripts (tts.ts, align.ts, stills.ts, mix.ts, ...)
  props/                render props files (preview.json, final.json)
  episodes/ep01/
    status.md           pipeline checklist (section 8) with ticks and dates
    brief.md research.md plan.json script.md beats.json labels.<lang>.json
    audio/              tts/ (cache), voice.wav, whisper.json, words.json, mixes, dub work
    out/                stills/, preview-*.mp4, chunks/ (long render, resumable), ep01-final.mp4, shorts/, thumb-*.jpg,
                        chapters.txt, full.srt, srt/, timing.json, upload.md, strip.jpg
```

Compositions import data with relative imports (`import beats from "../../../episodes/ep01/beats.json"`) and play audio with `staticFile("ep01/voice.wav")`. Copy finished audio from `episodes/epNN/audio/` into `public/epNN/`. Every render bundles `public/`, so keep it to the audio the compositions play.

## 4. Environment setup

Run every check first; install only what is missing. Use the shell the agent has (zsh/bash on macOS/Linux, PowerShell on Windows). After installs on Windows, open a new terminal so PATH updates.

**Order: a passing render first, Homebrew second.** Bun (4.2), the scaffold (4.3), the render test (4.4), the speed test (4.5) and `.env` (4.6) need no Homebrew, ffmpeg or Python: Remotion renders with its own bundled ffmpeg (`bunx remotion ffmpeg`, `bunx remotion ffprobe`). Do them right after the checks. Then, on a Mac without Homebrew, send the human the Homebrew block (4.2) with the render result and wait; after their reply install ffmpeg, Python 3.12 and whisper (4.7) yourself, then send the section 2 message. If Homebrew is already there, there is no human step.

**Before Homebrew (macOS):** edit files only with your file tools; never run `python3`, `git`, `clang` or `make` (they open Apple's Command Line Tools dialog, and a `python3 - <<EOF` edit hung for 2 min in testing). Every message to the human, including the text around the Homebrew block, is in the human's language (the language they use in chat (default English)).

### 4.1 Checks

```
bun --version          # want 1.1+ (tested 1.4.x)
node --version         # optional fallback, want 20+
ffmpeg -version        # any recent build (tested 8.1)
ffprobe -version
python3 --version      # optional, only for whisper (Windows: py --version); macOS: only after the check below
```

**macOS: developer tools and Homebrew first.** On a new Mac `python3`, `git`, `clang` and `make` are Apple stubs: running one (even with `--version`) opens the dialog 'The "python3" command requires the command line developer tools…'. Its Install route needs about 19 GB free and fails on small disks, and the Homebrew installer installs the same tools anyway. So on macOS check these two first:

```
xcode-select -p                                # prints a path when the Command Line Tools are installed, an error otherwise
command -v brew || ls /opt/homebrew/bin/brew   # Homebrew
```

If either is missing, do not run `python3`, `/usr/bin/python3`, `git`, `clang` or `make` yet: count ffmpeg and Python as missing and plan the Homebrew step (4.2). Check Python only once brew exists. If Apple's "command line developer tools" dialog appears anyway, tell the human to click Cancel: Homebrew installs the same tools.

Disk space: `df -h .` (macOS/Linux) or `Get-PSDrive -PSProvider FileSystem` (Windows). macOS must be 15 (Sequoia) or later for Remotion (`sw_vers`).

### 4.2 Install missing tools

| Tool | macOS | Windows (PowerShell) | Linux (Debian/Ubuntu) |
|---|---|---|---|
| Homebrew (macOS only) | the human runs the installer: send the fixed block below | | |
| Bun | `curl -fsSL https://bun.com/install \| bash` | `powershell -c "irm bun.sh/install.ps1\|iex"` | `sudo apt install -y unzip` then the macOS command |
| Node (fallback) | `brew install node` | `winget install OpenJS.NodeJS.LTS` | https://nodejs.org/en/download |
| ffmpeg | `brew install ffmpeg` | `winget install --id Gyan.FFmpeg -e` | `sudo apt install -y ffmpeg` |
| Python (whisper) | `brew install python@3.12` (not `python`: see 4.7) | `winget install Python.Python.3.12` | `sudo apt install -y python3 python3-pip python3-venv` |

**Bun on PATH (macOS/Linux, every time).** A new Mac has no `~/.zshrc`, so the Bun installer only prints "Manually add the directory to ~/.zshrc" and a new Terminal later says `bun: command not found`. Right after installing Bun run:

```
grep -qs 'BUN_INSTALL/bin' ~/.zshrc || printf '\nexport BUN_INSTALL="$HOME/.bun"\nexport PATH="$BUN_INSTALL/bin:$PATH"\n' >> ~/.zshrc
export BUN_INSTALL="$HOME/.bun" PATH="$HOME/.bun/bin:$PATH"
```

(Linux with bash: the same lines in `~/.bashrc`.) The second line puts `bun` on your own shell's PATH; if your tool starts a fresh shell for every command, repeat it or call `~/.bun/bin/bun` and `~/.bun/bin/bunx`. Windows: if `bun` is "not found", add `%USERPROFILE%\.bun\bin` to PATH and open a new terminal.

**Homebrew (macOS): the human's one step.** The installer asks for the Mac password through `sudo`, and your shell tool has no terminal to type it in, so the human runs it in the Terminal app. Do not reword it: once the render test (4.4) has passed, send this block verbatim (translate it only if the human writes another language), then stop and wait for the reply. Do not ask the human to run Homebrew's "Next steps" lines or any `brew install`.

<!-- homebrew-install:start -->
```text
This step needs your Mac login password in Terminal, so please install Homebrew yourself. It takes about 5 minutes.

1. Open a new Terminal window: if Terminal is already open, press Command + N; otherwise Command + Space, type Terminal, press Enter.
2. Copy this line into Terminal and press Enter:
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
3. When prompted for Password:, type your Mac login password and press Enter (nothing appears while typing; that is normal).
4. When it says Press RETURN/ENTER to continue, press Enter again (on Mac keyboards the key is labeled return).
5. Wait until you see Installation successful! (about 5 minutes).
   If Apple asks to install command line developer tools separately, click Cancel; Homebrew installs the same toolchain.
6. Do not run the "Next steps" brew lines. Return here and reply "done".
```
<!-- homebrew-install:end -->

After the reply, install the rest yourself, non-interactively. Homebrew 7 writes `/etc/paths.d/homebrew`, so new Terminals find `brew`; your own shell needs the `eval`:

```
eval "$(/opt/homebrew/bin/brew shellenv)"
brew --version && xcode-select -p
export HOMEBREW_NO_ASK=1 HOMEBREW_NO_INSTALL_CLEANUP=1   # no [y/n] question (same as --yes on Homebrew 7)
brew install --quiet ffmpeg python@3.12
```

If `brew` is still missing, ask whether "Installation successful!" appeared and send the block again. Intel Macs: `/usr/local` instead of `/opt/homebrew` in every path.

Linux only: Chrome Headless Shell needs these libraries (Ubuntu 22.04/24.04):
`sudo apt install -y libnss3 libdbus-1-3 libatk1.0-0 libasound2t64 libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 libxdamage1 libgbm-dev libcups2 libcairo2 libpango-1.0-0 libatk-bridge2.0-0` (older Ubuntu and Debian: `libasound2` instead of `libasound2t64`). Alpine and NixOS are not supported.

**Node fallback:** if Bun cannot be installed, use npm everywhere: `bun add --exact` becomes `npm i --save-exact`, `bunx` becomes `npx`, `bun tools/x.ts` becomes `npx tsx tools/x.ts`.

### 4.3 Scaffold the Remotion project (pinned versions)

Do not run `bun init`: it writes a `CLAUDE.md`, which stops Claude Code from reading this AGENTS.md. Write `package.json` yourself, then install:

`package.json`
```json
{ "name": "my-channel", "private": true, "type": "module" }
```

```
bun add --exact remotion@4.0.527 @remotion/cli@4.0.527 @remotion/media@4.0.527 @remotion/google-fonts@4.0.527 react@19.3.0 react-dom@19.3.0
bun add --dev --exact typescript@7.0.2 @types/react@19.3.0 @types/bun@1.4.2
```

All `@remotion/*` packages must have the exact same version as `remotion`. 4.0.527 is pinned on purpose: it is the version this workflow was tested with (8 Oct 2026). The newer 4.0.534 downloaded a Chrome Headless Shell that hung on our macOS test machine. Upgrade only after the render test (4.4) passes on the new version in a copy of the project. Then write these files:

`remotion.config.ts`
```ts
import { Config } from "@remotion/cli/config";
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setColorSpace("bt709"); // tagged BT.709, yuv420p, TV range: what YouTube expects
// Config.setChromiumOpenGlRenderer("angle"); // enable only if the speed test (4.5) says it is faster
```

`tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022", "module": "ESNext", "moduleResolution": "bundler", "jsx": "react-jsx",
    "strict": true, "skipLibCheck": true, "resolveJsonModule": true, "noEmit": true, "types": ["bun"]
  },
  "include": ["src", "tools"]
}
```

`src/index.ts`
```ts
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";
registerRoot(RemotionRoot);
```

`src/kit/fonts.ts` (Google Font, waits for load before every frame)
```ts
import { loadFont } from "@remotion/google-fonts/Inter";
export const { fontFamily: FONT } = loadFont("normal", { weights: ["400", "700"], subsets: ["latin"] });
```

`src/kit/Watermark.tsx`
```tsx
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT } from "./fonts";

/** Preview-only overlay: diagonal PREVIEW mark + timecode so feedback can cite a time. */
export const Watermark = ({ label }: { label?: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = Math.floor(frame / fps);
  const tc = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}.${String(frame % fps).padStart(2, "0")}`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: FONT }}>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ fontSize: 220, fontWeight: 700, color: "rgba(255,255,255,0.18)", transform: "rotate(-20deg)" }}>PREVIEW</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 24, bottom: 18, fontSize: 34, color: "#fff", background: "rgba(0,0,0,0.55)", padding: "4px 12px", borderRadius: 8 }}>
        {tc}{label ? `  ${label}` : ""}
      </div>
    </AbsoluteFill>
  );
};
```

`src/SetupTest.tsx` (5 s test: English sample text, motion, gradient, glow and blur so the GPU test means something, optional watermark)
```tsx
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT } from "./kit/fonts";
import { Watermark } from "./kit/Watermark";

export const SetupTest = ({ preview }: { preview: boolean }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width } = useVideoConfig();
  const x = interpolate(frame, [0, durationInFrames - 1], [160, width - 160]);
  const pop = spring({ frame, fps, config: { damping: 12, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #1B2A6B, #0B1D3A 70%)", fontFamily: FONT, color: "#FFF6E5" }}>
      <div style={{ position: "absolute", top: 220, width: "100%", textAlign: "center", fontSize: 96, fontWeight: 700, transform: `scale(${pop})` }}>
        Font check: The quick brown fox jumps over the lazy dog.
      </div>
      <div style={{ position: "absolute", top: 380, width: "100%", textAlign: "center", fontSize: 56 }}>Render test 1920x1080, 30 fps</div>
      <div style={{ position: "absolute", top: 600, left: x - 160, width: 320, height: 320, borderRadius: 160, background: "#FF7A45", filter: "blur(40px)", opacity: 0.6 }} />
      <div style={{ position: "absolute", top: 680, left: x - 80, width: 160, height: 160, borderRadius: 80, background: "#FF7A45", boxShadow: "0 12px 40px rgba(0,0,0,0.45)" }} />
      {preview ? <Watermark label="setup" /> : null}
    </AbsoluteFill>
  );
};
```

`src/Root.tsx`
```tsx
import { Composition } from "remotion";
import { SetupTest } from "./SetupTest";

export const RemotionRoot = () => (
  <>
    <Composition id="SetupTest" component={SetupTest} durationInFrames={150} fps={30} width={1920} height={1080} defaultProps={{ preview: false }} />
  </>
);
```

`props/preview.json`
```json
{ "preview": true }
```

`props/final.json`
```json
{ "preview": false }
```

`.gitignore`
```
node_modules/
.venv/
.env
out/
episodes/*/out/
episodes/*/audio/tts/
```

Optional, recommended: Remotion's own Agent Skills (best practices for agents): `bunx remotion skills add` (writes `.agents/skills/` and `.claude/skills/`, no `CLAUDE.md`).

### 4.4 Render test (acceptance gate for setup)

```
bunx tsc --noEmit
bunx remotion still src/index.ts SetupTest out/setup/still.png --frame=75
bunx remotion render src/index.ts SetupTest out/setup/test.mp4
bunx remotion render src/index.ts SetupTest out/setup/qa --frames=0,37,75,112,149 --image-format=jpeg --scale=0.5
bunx remotion render src/index.ts SetupTest out/setup/preview.mp4 --props=props/preview.json --scale=0.5 --crf=28 --x264-preset=veryfast
bunx remotion ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of compact out/setup/test.mp4
```

Pass when: typecheck is clean; `still.png` shows sample text cleanly (open the image; boxes or tofu mean the font did not load); `test.mp4` is h264, 1920x1080, 30/1 fps, 5.0 s; the 5 QA frames exist; `preview.mp4` is 960x540 with the PREVIEW mark and timecode. The first render downloads Chrome Headless Shell (about 170 MB, into `node_modules/.remotion`), so it is slower. If a render hangs at "Getting composition", see Troubleshooting. Write timings into `PROJECT.md`.

### 4.5 GPU flag and render speed

```
bunx remotion benchmark src/index.ts SetupTest --runs=3
bunx remotion benchmark src/index.ts SetupTest --runs=3 --gl=angle
```

On macOS compare only these two (default and `--gl=angle`): `swangle` and `angle-egl` are for Linux, and `swangle` took about 90 s per run on a Mac. On Linux with a GPU also compare `--gl=angle-egl`; on Linux with no GPU try `--gl=swangle`. Each run prints `Time (mean ± σ)`. Keep whichever is faster by more than 10 %; if they are within 10 %, keep the default. If the winner is a `--gl` value, uncomment and set `Config.setChromiumOpenGlRenderer(...)` in `remotion.config.ts` (the config file applies to CLI commands only). You can also compare concurrency: `--concurrencies=4,8`. Record the winner and seconds per 5 s clip in `PROJECT.md`; estimate a 10 min episode as that time x 120. Real scenes differ from the test: repeat the comparison on the first episode once it has scenes (`bunx remotion benchmark src/index.ts Ep01 --runs=2 --frames=0-299`, with and without `--gl`). The real number for planning a long episode is the one `render-chunks.ts --max-chunks 1` prints (step 11, 8.1). Note: `angle` can leak memory on very long renders; see Troubleshooting.

### 4.6 Secrets and settings

Create `.env.example` (committed) and `.env` (never committed) with the same keys, values empty except defaults:

```
TTS_PROVIDER=gemini            # gemini (gemini-3.8-flash-lite-tts, the only TTS) | recorded (your own voice)
GEMINI_API_KEY=
GEMINI_TTS_VOICE=
```

Bun loads `.env` automatically for `bun tools/x.ts`; with Node use `node --env-file=.env`. Never pass keys into Remotion compositions.

### 4.7 Caption alignment tools (whisper, optional but recommended)

Use Python 3.12 in a venv in the project folder. On macOS that is Homebrew's `python@3.12` (4.2): not `brew install python` (3.15 when tested; mlx-whisper and torch failed on it) and not Apple's `/usr/bin/python3` (3.9). Pick one:
- **Mac with Apple silicon (fastest):** `/opt/homebrew/opt/python@3.12/bin/python3.12 -m venv .venv && .venv/bin/pip install -U mlx-whisper`. Run:
  `.venv/bin/mlx_whisper episodes/ep01/audio/voice.wav --model mlx-community/whisper-large-v3-turbo --language th --word-timestamps True -f json -o episodes/ep01/audio --output-name whisper`
- **Any OS with Python:** make the venv (macOS: the command above; Windows: `py -3.12 -m venv .venv`; Linux: `python3 -m venv .venv`), then `.venv/bin/pip install -U openai-whisper` (Windows: `.venv\Scripts\pip install -U openai-whisper`). Run:
  `.venv/bin/whisper episodes/ep01/audio/voice.wav --model turbo --language th --word_timestamps True --output_format json --output_dir episodes/ep01/audio` (Windows: `.venv\Scripts\whisper`)
- **No Python:** `bun add --exact @remotion/install-whisper-cpp@4.0.527` and use its `installWhisperCpp`, `downloadWhisperModel` and `transcribe({ tokenLevelTimestamps: true })` from a script (input must be 16 kHz WAV: `ffmpeg -i voice.wav -ar 16000 voice16k.wav -y`).

Both Python tools write `segments[].words[]` with `word`, `start`, `end` (seconds). Change `--language` to the narration language. The first run downloads the model (about 1.5 GB).

Setup is done when 4.4 passes, 4.5 is recorded and the Homebrew step (4.2) is finished or not needed. Then send the first message (section 2).

## 5. Channel setup (once per channel)

### 5.1 Show bible: `channel/bible.md`

Draft with defaults that fit the niche; the human may reply "ok" or add their own taste. Contents:
- Audience (age, country, what they already know), promise of the channel in one line.
- Mood, tone, narration point of view (first person narrator, "we", or a host character), pacing (words per minute, beat length 4 to 12 s, a gag or visual surprise every 20 to 40 s).
- Recurring devices and running gags; humour rules (what we joke about, what never: deaths, victims, religion, nations, royalty).
- Music and sound mood; words to avoid; signature opening line and sign-off.
- **Signature character identity** (character-led channels): name, personality line, catchphrase, ONE signature item and ONE accent colour used everywhere (scenes, thumbnails, Shorts, avatar, banner), fixed reactions (worried, aha, relief), readable at 320 px thumbnail width.
- An annotated 6 to 10 line excerpt of episode 1 showing all of the above in use.

### 5.2 Choose the look

Per the human's answer: run Design DNA (7.4, default) on the suggested or chosen e-book style, build 3 + 1 concepts for the niche (7.2), use a pasted e-book style block as the spec (then run Design DNA with `--style NN` on it), invent a random style (7.1), or remix an e-book style (7.3).

### 5.3 Lock the kit

After the human picks, turn the look into reusable code so every episode matches:
- `src/kit/palette.ts`: named constants with roles (`BG`, `INK`, `PRIMARY`, `ACCENT`, `HIGHLIGHT`, `SHADOW`), text contrast at least 4.5:1. Scenes never hard-code colours.
- `src/kit/type.ts`: fonts (loaded via `@remotion/google-fonts`, latin subset for project fonts), sizes at 1080p, number style.
- `src/kit/Character.tsx`: one component with props `expression`, `pose`, `outfit`, `facing`, `walkPhase`; the signature item and accent colour are always drawn.
- `src/kit/props/`, `Label.tsx` (short on-screen labels read from `labels.<lang>.json`), `camera.ts` (push-in, pan, shake helpers), `Watermark.tsx`.
- `channel/style.md`: palette, line weight, shapes, motion rules, signature device, do and don't list.
- Render `channel/art-direction/character-sheet.png` (all expressions and poses) and show it to the human with the bible in one message.

### 5.4 Series plan and the 9 story formats: `channel/series.md`

- A season = 12 episodes under one umbrella promise of the niche. Each episode answers one question and stands alone; its 3 Shorts each tell one self-contained incident.
- Use only the formats in `Formats:` (`PROJECT.md`). Pick the format that fits each topic best ("fits" below), then spread them so no 2 neighbouring episodes share a main format unless the human asked for a single-format season. A long episode has ONE main format (it sets the cold open and the ending); its chapters may borrow other formats' shapes (a format 5 story with one format 2 chapter that shows how the plan worked), and neighbouring chapters use different shapes. Each Short picks the format that fits its incident.
- Per episode in `series.md`: working title, main format (number and name), the hook in that format's shape, the true payoff, the "but" turn, the main picture (the one visual that carries the episode: map, chart, timeline, cutaway, evidence board, place), the 3 Shorts, and a thumbnail idea.
- Order the season so episode 1 has the strongest hook. Format and style are separate choices: any e-book style can carry any format (the styles column lists the demos that use it, a starting point only).

| # | Format | Fits | Framework (`STORYTELLING.md`) | E-book styles whose demo suits it (book number, key) | Hook shapes |
|---|---|---|---|---|---|
| 1 | Mystery | an unsolved or little-known case with documented evidence | Mystery box (6) + In medias res (7) | 12 (`s12`), 20 (`s20`), 22 (`s22`), 32 (`s32`), 44 (`s44`), 49 (`s49`) | "That night [object] vanished from a room locked from the inside" · "Everyone knows what happened, but no one knows how it could have" · "The only evidence left is [small object]" |
| 2 | Why (explainer: why / how it works) | an everyday thing or natural effect whose mechanism can be drawn step by step | Explain (8) | 1 (`s01`), 5 (`s05`), 11 (`s11`), 18 (`s18`), 26 (`s26`), 27 (`s27`), 29 (`s29`), 32 (`s32`), 34 (`s34`), 35 (`s35`), 38 (`s38`), 50 (`s50`), 51 (`s51`), bonus s00 | "Why [everyday object] [does something you never questioned]" · "The [small thing] in your pocket has [ ] moving parts" · "What teachers told you about [ ] was only half right" |
| 3 | Myth-bust | a belief most viewers hold that sources show is wrong or incomplete | ABT (5) + Mystery box (6) | 6 (`s06`), 9 (`s09`), 25 (`s25`), 28 (`s28`), 31 (`s31`), 37 (`s37`), 41 (`s41`), 45 (`s45`), 46 (`s46`), 51 (`s51`) | "[What everyone knows] did not happen the way we were taught" · "The only source for [legend] was written [ ] years after the event" · "The famous [number] everyone cites appears in no document" |
| 4 | Timeline (timeline / evolution) | one object, word, place or company that changed form over time | Before and after (11) + Story Spine (2) | 2 (`s02`), 6 (`s06`), 9 (`s09`), 10 (`s10`), 13 (`s13`), 31 (`s31`), 39 (`s39`), 40 (`s40`), 43 (`s43`), 44 (`s44`), 46 (`s46`), bonus s00 | "The world's first [object] did not look like you think" · "Before [object] existed, people used [ ]" · "The word you say every day once meant [ ]" |
| 5 | True story (one person or one event) | a documented person or event with a clear want, plan and consequence | Story Spine (2) + Three-act (1) | 2 (`s02`), 3 (`s03`), 4 (`s04`), 7 (`s07`), 10 (`s10`), 13 (`s13`), 14 (`s14`), 15 (`s15`), 21 (`s21`), 22 (`s22`), 23 (`s23`), 25 (`s25`), 33 (`s33`), 35 (`s35`), 36 (`s36`), 42 (`s42`), 43 (`s43`), 47 (`s47`), 49 (`s49`) | "This man sold [unsellable thing] [ ] times" · "[Name] did [impossible feat] with [ordinary object]" · "In [year] [group] declared war on [unlikely enemy]" |
| 6 | What-if | one change with documented or estimated knock-on effects | ABT (5) | 1 (`s01`), 17 (`s17`), 36 (`s36`) | "If [ ] disappeared from the world tomorrow, the first thing that would happen is" · "If everyone [did X] at once, what would happen" · "If you [did X] every day for one year" |
| 7 | Countdown / complete set | 5 to 10 items ranked by one measurable criterion, or every item of a set | Countdown (9) | 19 (`s19`), 29 (`s29`), 48 (`s48`) | "5 [things] where [ ] — the last one you use every day" · "Rank [ ] small to large; #1 makes everyone go quiet" · "Every [ ] in the set, in 3 minutes" |
| 8 | Data story | one number series over time, or a scale too big to picture | Before and after (11) + ABT (5) | 16 (`s16`), 17 (`s17`), 18 (`s18`), 23 (`s23`), 24 (`s24`), 30 (`s30`), 42 (`s42`) | "One [everyday object] uses [resource] [number]" · "Count [ ] once per second and it takes [ ] years" · "In [year] [country A] was richer than [country B]; today it's reversed" |
| 9 | Iceberg | a topic with layers from common knowledge down to obscure but sourced facts | Iceberg (10) | 8 (`s08`), 12 (`s12`), 20 (`s20`) | "Iceberg [topic]: you definitely know the top layer; few have heard the bottom" · "Everyone knows [ ], but there are [ ] more layers underwater" · "Deeper means stranger — the last layer of [ ] has real evidence" |

Hook shapes are starting points: fill them with sourced facts and vary the wording per episode; every buyer of the e-book sees the same list. Name the main format and its framework in the script header.

### 5.5 Beat templates per format (10 min long video and 60 s Short)

Times are for a 10 min episode and a 60 s Short; scale them to the target length (8:30 to 12 min keeps the same number of chapters). Every hook: true, under about 15 words, no greeting, no channel name, opens the question the episode answers. Every chapter ends on an open loop. A picture worth stopping for every 20 to 40 s (none in sad passages).

- **Format 1 Mystery.** Long (10 min): 0:00 to 0:30 Cold open: the strangest second of the story, then the big question the whole episode answers · 0:30 to 2:00 Chapter 1 · Before the incident: who, where, when — everything normal except one small planted detail saved for later · 2:00 to 4:00 Chapter 2 · What happened: event order from records, ending on the first conflicting evidence · 4:00 to 6:30 Chapter 3 · Evidence: one piece at a time, one question each, every piece sourced · 6:30 to 8:30 Chapter 4 · Theories: 2 to 3 theories, evidence for and against, then but — the evidence that flips the story · 8:30 to 10:00 Close: what is known for sure, what is still unknown, return to the first image, ask which theory viewers believe
  Short (60 s): 0 to 3 s Hook: the mystery in one sentence · 3 to 15 s Setup: who, where, when · 15 to 40 s Evidence: 2 to 3 pieces, one image each · 40 to 50 s But: evidence that makes it stranger · 50 to 60 s Close: what no one can answer yet; self-contained, no push to the full video
  Watch: unsolved mysteries must say plainly there is no answer; never invent a neat ending

- **Format 2 Why.** Long (10 min): 0:00 to 0:30 Cold open: something viewers see every day, ask why or how it works · 0:30 to 2:00 Chapter 1 · Common answer: what most people say and why that is not enough · 2:00 to 4:30 Chapter 2 · How it works inside: layer by layer, one step one image, arrows on the spoken words · 4:30 to 6:30 Chapter 3 · Why it is hard: long-unsolved problems or limits of nature · 6:30 to 8:30 Chapter 4 · Solutions and cost: what we actually use, what we trade, then but — what people do not know · 8:30 to 10:00 Close: back to the first object; viewers see it differently; ask a topic-specific question
  Short (60 s): 0 to 3 s Hook: why [everyday object] [ ] · 3 to 10 s Common answer: say once, then break it · 10 to 40 s Mechanism in 3 steps: one image per step, arrows on speech · 40 to 50 s But: what people miss · 50 to 60 s Close: the same object in the viewer's hand
  Watch: if a step cannot be drawn, the explanation is not clear yet; do not let the AI fill long text instead of pictures

- **Format 3 Myth-bust.** Long (10 min): 0:00 to 0:30 Cold open: the belief in one sentence with a familiar image, then say evidence does not match · 0:30 to 2:30 Chapter 1 · Where the belief came from: who told it first and how it spread · 2:30 to 5:00 Chapter 2 · First evidence: documents, numbers, or records of that era, line by line · 5:00 to 7:00 Chapter 3 · Why the belief survives: why the false story sounds better than the true one · 7:00 to 8:45 Chapter 4 · But: where the belief is partly right, or a truth stranger than the myth · 8:45 to 10:00 Close: the truth in one sentence, back to the first image, ask what else viewers used to believe
  Short (60 s): 0 to 3 s Hook: the belief, then X through it · 3 to 12 s Reveal: the truth in the second sentence · 12 to 40 s Evidence: 2 to 3 pieces, one image each · 40 to 50 s But: where the myth is partly true, or a stronger truth · 50 to 60 s Close: where this belief started
  Watch: if the AI repeats the false belief every segment, viewers remember the myth not the truth; say it only once in the hook

- **Format 4 Timeline.** Long (10 min): 0:00 to 0:30 Cold open: today's form beside the first form, ask how we got here · 0:30 to 2:00 Chapter 1 · Start: first form, who made it, why · 2:00 to 6:30 Chapters 2 to 4 · Era by era: year labels, look of that era, and the problem that forced change, ~1.5 min each · 6:30 to 8:30 Chapter 5 · But: the failed or strangest version · 8:30 to 10:00 Close: today's form and what may come next; ask which version viewers still use
  Short (60 s): 0 to 3 s Hook: [object] in your hand has changed shape [ ] times · 3 to 10 s First form: year label, image, who made it · 10 to 42 s Forms 2 to 5: ~7 s per era, year, image, problem · 42 to 50 s But: the strangest version · 50 to 60 s Close: today's form
  Watch: too many eras tire viewers; 10 min long video uses 4 to 6 eras; Shorts no more than 5

- **Format 5 True story.** Long (10 min): 0:00 to 0:30 Cold open: the tensest moment, then rewind to the start · 0:30 to 2:00 Chapter 1 · Normal day: who this person is, what they want, what the world was like · 2:00 to 4:00 Chapter 2 · Then one day: the event that changed everything · 4:00 to 6:30 Chapter 3 · Therefore: plan, attempts, and cost paid; every step linked with but and therefore · 6:30 to 8:30 Chapter 4 · Peak: the moment the cold open showed, told in full · 8:30 to 10:00 Close: in the end, how the outcome reaches today; ask a topic-specific question
  Short (60 s): 0 to 3 s Hook: unbelievable outcome · 3 to 12 s Who they are: one image that sums up identity · 12 to 40 s What they did: 3 steps, one image each · 40 to 50 s But: the price paid or the twist · 50 to 60 s Close: how the story reaches today
  Watch: living people — no mockery, no invented dialogue, no drawings that look like their real face

- **Format 6 What-if.** Long (10 min): 0:00 to 0:30 Cold open: what-if in one sentence with the first effect viewers can feel · 0:30 to 2:00 Chapter 1 · Rules: what we assume, what we do not · 2:00 to 4:00 Chapter 2 · Day one: effects you personally hit · 4:00 to 6:00 Chapter 3 · First year: effects on town and country · 6:00 to 8:00 Chapter 4 · But: the biggest effect no one thought of · 8:00 to 10:00 Close: back to the real world, how today is, ask if viewers would want it
  Short (60 s): 0 to 3 s Hook: what if [ ] · 3 to 12 s Day one: label Day 1 · 12 to 24 s First week: expand from you to the street · 24 to 38 s First year: country or world · 38 to 48 s But: the effect no one thought of · 48 to 60 s Real world: what is true today, told calmly
  Watch: every effect must be framed as an estimate (e.g. scientists estimate that…) and on-screen label the scenario as hypothetical

- **Format 7 Countdown / complete set.** Long (10 min): 0:00 to 0:30 Cold open: say how many items, tease #1 halfway · 0:30 to 1:00 Criterion: ranked by what, measured how · 1:00 to 8:00 ~1 to 1.5 min each: rank number, one image, one-line reason; later items beat earlier ones · 8:00 to 9:00 But: the near-miss or the expected entry that did not make it · 9:00 to 10:00 #1 and close: reveal the teased item; ask how viewers would order differently
  Short (60 s): 0 to 3 s Hook: [ ] items where [ ] — the last one you use every day · 3 to 50 s Five items: 8 to 10 s each, number, image, reason · 50 to 60 s #1: reveal and ask a question viewers can answer
  Watch: if order is taste-based, say it is the channel's opinion, not fact

- **Format 8 Data story.** Long (10 min): 0:00 to 0:30 Cold open: one shocking number compared to something familiar · 0:30 to 2:00 Chapter 1 · What this number measures: unit, source, year measured · 2:00 to 5:00 Chapter 2 · The changing line: graph over years, stop at every turn with the reason · 5:00 to 7:00 Chapter 3 · Compare: another country, era, or something tangible · 7:00 to 8:45 Chapter 4 · But: the number hidden behind the average · 8:45 to 10:00 Close: the same number in a new meaning
  Short (60 s): 0 to 3 s Hook: one number · 3 to 12 s What it measures: unit and year · 12 to 40 s Graph or comparison: 3 points, one image each · 40 to 50 s But: the hidden number · 50 to 60 s Close: same number, new meaning
  Watch: on-screen numbers must match speech exactly — units, years, rounding

- **Format 9 Iceberg.** Long (10 min): 0:00 to 0:30 Cold open: the peak everyone knows, then point below the water · 0:30 to 2:30 Layer 1 · Everyone knows: 2 to 3 short facts · 2:30 to 5:00 Layer 2 · Interested viewers know: things you had to have read somewhere · 5:00 to 7:30 Layer 3 · Few know: sourced facts rarely told · 7:30 to 9:00 Bottom layer · But: the strangest fact that still has evidence · 9:00 to 10:00 Close: pull back to see the whole iceberg; ask how deep viewers got
  Short (60 s): 0 to 3 s Hook: you definitely know the top layer · 3 to 15 s Layer 1: what everyone knows · 15 to 30 s Layer 2: deeper, darker water · 30 to 45 s Layer 3: few know · 45 to 55 s Bottom: strangest · 55 to 60 s Close: pull back to the whole iceberg
  Watch: the bottom layer must still be factual; if it is rumor, say it is rumor

## 6. Voice (TTS)

### 6.1 Options

| Option | Model / id | Price (paid tier) | Notes |
|---|---|---|---|
| **Gemini 3.8 Flash-Lite TTS** (the only TTS: multilingual, every fix; no other model or provider, not even as a fallback) | `gemini-3.8-flash-lite-tts` | $0.50 per 1M text tokens in, $6.00 per 1M audio tokens out = $0.0015 per 10 s of audio (about $0.009 per min, $0.09 per 10 min) until 31 Dec 2026; $1.00 in, $12.00 out = $0.003 per 10 s (about $0.18 per 10 min) from 1 Jan 2027; free tier available; Batch half price | cheapest; reads English narration well in our tests (see below) |
| Own recording | none | free | the human records `voice.wav` per chapter; skip to alignment |

Prices checked 3 Nov 2026 on https://ai.google.dev/gemini-api/docs/pricing (paid tier); audio is 25 tokens per second. A 10 min episode is about 15,000 audio tokens: Flash-Lite about $0.09 ($0.18 from 2027), a 60 s Short about $0.009 (Batch API halves this but returns later). Languages: Flash-Lite reads English narration well in our own tests (3 Nov 2026, sample lines voiced and transcribed back); still check every chapter against its transcript (8, step 5) and fix a mispronounced line with a spelled-out spoken form (6.4). Re-check the pricing page before quoting prices to the human.

**Free tier:** Gemini TTS models are free of charge on the free tier, but free-tier content may be used to improve Google products, and limits are low (requests per minute and per day, per project, not per key). See the live numbers at https://aistudio.google.com/rate-limit; daily limits reset at midnight Pacific time. In our own use the TTS models allowed about 100 requests per day each; plan an episode at 5 to 15 requests. Paid tier: link billing in AI Studio.

### 6.2 Gemini request (REST, from https://ai.google.dev/gemini-api/docs/speech-generation)

```ts
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";

const model = "gemini-3.8-flash-lite-tts"; // the only TTS model: multilingual, no override, no fallback
const voice = process.env.GEMINI_TTS_VOICE;
const SEAMS = "<skill folder>/scripts/long/seams.ts"; // write the real path of this skill's folder

// One chapter: returns the cached or new take in dir (episodes/epNN/audio/tts/, key as in 6.4), its block seams repaired.
async function voiceChapter(text: string, style: string, lang: string, dir: string): Promise<string> {
  const wav = dir + createHash("sha256").update(JSON.stringify({ provider: "gemini", model, voice, style, lang, text })).digest("hex") + ".wav";
  if (existsSync(wav)) return repaired(wav);
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      model,
      input: [{ type: "user_input", content: [{ type: "text", text,
        ...(style ? { annotations: [{ type: "speech_metadata", style }] } : {}) }] }],
      response_format: { type: "audio" },
      generation_config: { speech_config: [{ voice }] },
    }),
  });
  if (!res.ok) throw new Error(`tts HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`); // 402/429: exit 75 instead (6.5)
  // 200 -> JSON: steps[] where type == "model_output" -> content[] where type == "audio" -> base64 `data`.
  // 3.8 models return audio/wav (24 kHz mono 16-bit, "RIFF" header): decode base64 and write the bytes as .wav.
  const json = (await res.json()) as { steps: { type: string; content?: { type: string; data?: string }[] }[] };
  const data = json.steps.find((s) => s.type === "model_output")?.content?.find((c) => c.type === "audio")?.data;
  if (!data) throw new Error("tts: no audio in the response");
  await Bun.write(wav, Buffer.from(data, "base64"));
  return repaired(wav);
}

// Gemini voices a take in 5.12 s blocks and some joins land as a click mid-word (the voice seems to stumble):
// seams.ts smooths them in place; a repaired take stays as it is, so every call can run it (old takes get fixed too).
function repaired(file: string): string {
  const r = Bun.spawnSync(["bun", SEAMS, file]);
  if (r.exitCode !== 0) throw new Error(`seams.ts: ${r.stderr.toString().slice(0, 300)}`);
  return file;
}
```

- Text is read verbatim. Put sustained delivery in `style` (short: "warm, curious, unhurried"); inline tags like `<short pause>`, `<laugh>` for moments. Test with an empty style first.
- Voices: prebuilt names (for example `Kore`), the Extended Voice Library (`GET /v1beta/voices`), or a custom voice from Voice design. For the voice choice, voice the episode 1 hook with 4 contrasting voices (4 requests), preselect one, let the human pick. A channel that used another TTS before keeps its persona with a prebuilt voice of the same gender, age and tone: OpenAI `marin` (warm female) -> `Sulafat`, OpenAI `cedar` (calm male) -> `Charon`; an ElevenLabs voice -> female `Kore` (firm), `Aoede` (breezy), `Leda` (youthful), `Gacrux` (mature), `Vindemiatrix` (gentle), male `Charon` (informative), `Puck` (upbeat), `Iapetus` (clear), `Algenib` (gravelly), `Sadaltager` (knowledgeable).
- Limits: 8,192 input tokens and 16,384 output tokens per request (about 10.9 min of audio). Voice one chapter per request (1 to 4 min) for consistent delivery and cheap re-takes.

### 6.3 No other TTS
Voice only with `gemini-3.8-flash-lite-tts` (6.2), as the main voice and as the fix for a bad line: no other Gemini TTS model, no other TTS provider, no fallback. The human's own recording (option B) is the only other voice. Convert a recording to 48 kHz mono WAV: `ffmpeg -y -v error -i in.m4a -ar 48000 -ac 1 out.wav`

### 6.4 Cache by text hash (`tools/tts.ts`)
- Model: always `gemini-3.8-flash-lite-tts`, multilingual (cheapest, free tier); no `--model` flag, no `.env` override. `--chapter <id>` voices only that chapter of `plan.json`.
- Chunk = one chapter of `script.md` (narration column only, joined with line breaks; in code: the `text` of the chapter's beats in `beats.json`). The chapter is also the resume unit: a 10 min episode is 6 to 10 requests, and a run that stops keeps every finished chapter.
- Key = sha256 of the JSON `{provider, model, voice, style, lang, text}`. Audio goes to `episodes/epNN/audio/tts/<key>.wav`, the exact request (without the key) to `<key>.json`.
- If `<key>.wav` exists, reuse it; never call the API for it again and never replace it (the seam repair of 6.2 is the one change it gets, and it leaves a repaired take as it is). Append every real request to `audio/tts/requests.log` (time, provider, model, chunk, status) so the daily budget is visible.
- **Invalidation:** editing any word of a chapter changes its key, so only that chapter is re-voiced. After any re-voice: rebuild `voice.wav`, re-run alignment (8, step 6), rebuild `beats.json` timings, re-render the QA stills of affected beats. Never shift timings by hand.
- **Mispronounced line:** the chapter is the smallest take (`voice.wav` is the chapters joined, and alignment runs on the whole file), so fix the line's spoken form and re-voice the chapter that holds it with the same Flash-Lite: rewrite the words it got wrong in that line's narration (numbers and tricky words spelled out, numbers spelled out as words, split or rephrase the sentence), append a pronunciation hint to the style that chapter is voiced with (for example `Say <word> as <spelling>.`), then `bun tools/tts.ts epNN --chapter <id>` (one request, about $0.009 per min of that chapter; the changed text and style give a new key, every other chapter stays cached). Then rebuild `voice.wav`, alignment and stills as in Invalidation.
- Join chapters, running inside `episodes/epNN/audio/`: `ffmpeg -y -f concat -safe 0 -i list.txt -ar 48000 -ac 1 voice.wav`, where `list.txt` has lines `file 'tts/<key>.wav'` (paths are relative to the list file). For a pause between chapters add `file 'tts/silence-0.4.wav'`, made once with `ffmpeg -y -f lavfi -i anullsrc=r=48000:cl=mono -t 0.4 tts/silence-0.4.wav`.

### 6.5 Rate limits and errors
- **Stop at the first HTTP 402 or 429** (any provider, any reason: 429 = rate or daily limit, 402 = payment or credit needed, both include spend caps). Do not retry in a loop, do not switch keys or projects to dodge the limit. `tools/tts.ts` exits with code 75 and prints how many chapters are cached; report which chapters are done and when the quota resets, then continue with work that needs no TTS (scenes, stills against estimated timing). Later, run the same command again: cached chapters cost 0 requests and only the missing ones are voiced.
- 5xx or network error: wait 30 s, retry once, then stop and report.
- 400 errors: print the response body (never the key), fix the request, try once more.

## 7. Inventing new styles

The e-book styles are examples. You may invent new looks whenever the human asks, and you must not reuse a kit unchanged as a "new" concept.

### 7.1 Random new style ("Invent a random new style")
Pick, at random but sensibly together: a medium metaphor (cut paper, clay-look, blueprint, stained glass, risograph, tarot cards, museum diorama, woodcut, field notebook, chalkboard, archival film, embroidery, neon sign, board game, ...), a colour logic, a line language and a motion feel. Check `channel/styles-log.md` and the e-book style names so it is not a repeat. Produce one concept in the format of 7.2 with its still, then ask if they want it as the channel look or as 3 + 1 options.

### 7.2 Styles designed for the channel (default: 3 concepts + 1 wildcard)
Inputs: niche, audience, `channel/bible.md`, the episode 1 script (or its hook). For each concept write in `channel/art-direction.md`:
1. Name (2 to 4 words, not a kit name).
2. Mood board in words: 4 to 6 concrete references (eras, objects, materials, lighting, places) and one line on why it suits this audience.
3. Medium metaphor.
4. Palette: 5 to 6 hex values with roles (background, ink, primary, accent, highlight, shadow); text contrast at least 4.5:1.
5. Line and shape language: stroke weight and texture, corner radius, geometric vs organic, edges.
6. Character identity: proportions, face style (or no faces), how emotion reads, ONE signature item, ONE accent colour, silhouette readable at thumbnail size. Object or map-led concepts describe their hero object instead.
7. Typography: free licence, script-appropriate glyphs when needed, sizes at 1080p, number and label treatment.
8. Motion language: easing, timing (on ones or twos, holds), transitions, camera, what never moves.
9. One signature visual device that makes a frame recognisable at a glance (a stamp that seals key facts, a torn-paper reveal, a pin-and-string map).
10. A **1920x1080 still built in Remotion** of a real moment from the episode 1 script (never lorem ipsum): `channel/art-direction/concept-N.png`.

Divergence rules: each concept uses a different medium metaphor; no two share a dominant hue family or the same background value (light, dark, mid); at least one is character-led and one is object, map or diagram-led; at least one snappy (stepped, on twos) and one smooth (eased, drifting camera). The wildcard deliberately breaks the others' logic (different medium, colour logic and motion feel) and is labelled as the wildcard.

**Squint test:** put the 4 stills side by side at 320 px wide:
`ffmpeg -y -i concept-1.png -i concept-2.png -i concept-3.png -i concept-4.png -filter_complex "[0]scale=320:-1[a];[1]scale=320:-1[b];[2]scale=320:-1[c];[3]scale=320:-1[d];[a][b][c][d]hstack=inputs=4" squint.png`
Look at it. If any two read as the same style, redo one.

**Fit score** (1 to 5 each, show as one table, preselect the highest total; mark costly ones honestly):

| Criterion | Question |
|---|---|
| Niche truth | Does the medium carry meaning for the topic (blueprint for engineering, diorama for history)? |
| Audience | Would this audience share a frame of it? |
| Thumbnail read | At 320x180 with a 3-word title, are subject and mood clear in one second? |
| Show bible match | Does it fit mood, tone and humour rules? |
| Weekly production cost | Can you sustain it every week in Remotion at normal render times? |
| Distinctness | Does it look different from the top 5 channels in the niche? |

Send the 4 stills, squint sheet and table in one message; the human answers with one letter (or "ok" for the preselected one). Log every concept (name, medium, date) in `channel/styles-log.md`. Then lock the kit (5.3).

### 7.3 Remix an existing style ("Remix style 07 for kids science")
Start from the pasted style block for speed (timing, layout grid, caption system), then replace palette, shapes, type, texture and the signature device for the new audience. Show a before/after still pair. A remix must pass the squint test against the original.

Example requests the human may type: "Invent a random new style", "Design 3 styles for a cooking-history channel for women 25 to 40", "Remix style 07 for kids science", "Make the wildcard the main look but keep concept 2's colours".

### 7.4 Design DNA: a look no other buyer has (run once, before episode 1)

Many people build channels from the same e-book, so the e-book looks alone would make channels look alike. Design DNA turns the channel name and niche into one unique look and locks it in `STYLE-CARD.md` at the project root.

1. Run `bun <skill folder>/scripts/design-dna.ts "<channel name>" "<niche in English>"` in the project root. Add `--style NN` (the book number 1 to 51, or the key `sNN` from 7.5) if the human already chose a style. The script ships with this skill: `scripts/design-dna.ts` and `scripts/design-dna.data.json` (every book style's colours and fonts read from its STYLE SPEC, 24 palettes, 16 Latin font pairs, 8 caption boxes, 6 textures, 3 motion feels, 6 transitions, 16 signature moves).
2. The pick is deterministic: the same name and niche always give the same card, a different name gives a different card. It picks 8 things: the book style (from the niche), a palette with roles (hue-shifted 12 to 32 degrees), a Latin font pair (never the style's own fonts), a caption box, a texture, a motion feel, a transition and a signature move.
3. Keep from the book style: its medium, layout grid, beat timing and how it shows facts. Replace everything the card names. Never use the book style's own "Signature move" line; the card's move replaces it.
4. Uniqueness gate: `bun <skill folder>/scripts/design-dna.ts --check STYLE-CARD.md` must print OK. It fails when 3 or more of the card's 5 main colours (bg, ink, primary, accent, highlight) match the colours of one book style's STYLE SPEC, when a font is the chosen style's own, on orange on navy, on a red fill with a yellow keyword, and on text contrast under 4.5:1. The script re-picks by itself until a card passes. If the human edits the card later, re-run the check.
5. Apply the card to the kit before any episode work (5.3): `src/kit/palette.ts` = the card's six roles; `src/kit/type.ts` = its two fonts (`@remotion/google-fonts/<Family>`); a `Caption.tsx` in the card's caption box; the texture as one overlay layer; the motion feel in the easing helpers (stepped = quantise time to 1/12 s); the transition and the signature move as kit components.
6. Show the human, in one message: the card, 3 stills of the episode 1 idea in the card's look next to the book style's demo frame (`ffmpeg ... hstack` at 320 px, the squint test of 7.2), and ask for approval. Record the fingerprint line in `PROJECT.md`.

### 7.5 The e-book's 51 styles

`book` is the number in the e-book (the human says "style 34" or "book 34"). `catalog key` is the stable id for demos and Design DNA (`sNN`); **it matches the book number** for all 51 rows in this table (book 34 → **`s34`**). `--style` accepts either form (`--style 34` or `--style s34`). Bonus white-head doodle (16:9, key **`s00`**, not in this table) exists only in `style-draw.ts`. The full STYLE SPEC of each style is on that book page; ask the human to paste it when you build that look.

<!-- styles-table:start -->
| book | catalog key | style | look in one line | fits |
|---|---|---|---|---|
| 1 | s01 | Flat-Vector Science Explainer | Flat geometric vector shapes, no outlines, dark blue gradient with soft glow, dot-eyed mascots, slow parallax layers. | science, space, animals, human body, what-if questions |
| 2 | s02 | Animated Campaign Map | Old-paper campaign map with translucent faction fills, thick army arrows, unit pins and a big year in the corner. | war, battles, sieges, history with troop movements |
| 3 | s03 | Countryballs | Countries as flag-painted balls with white eyes and no mouths, squash-and-stretch hops, speech bubbles. | international relations, humorous geopolitics |
| 4 | s04 | Stick-Figure Comedy History | Stick figures on off-white, one identifying prop each, wobbly hand-drawn lines, deliberately jerky comedy timing. | comedy history, true events that sound unbelievable |
| 5 | s05 | Whiteboard Doodle | White board, black marker drawn stroke by stroke with a hand, one accent colour, camera pans to empty space. | psychology, study skills, money, self-improvement |
| 6 | s06 | Paper-Texture Documentary Map | Cream paper desk documentary map: torn edges, tape, typed documents, yellow highlighter, red circles, bouncing pins. | places, map history, geopolitics, documentary tone |
| 7 | s07 | Chat / Text-Message Story | The whole frame is a chat screen: bubbles, typing dots, read receipts, deleted messages for suspense. | dramatic events with dialogue, crises told through people's words |
| 8 | s08 | Iceberg Tiers | A tall iceberg split into 5-7 depth tiers; the camera dives tier by tier with a depth gauge as progress bar. | from common knowledge to obscure facts; works for almost any topic |
| 9 | s09 | Word-by-Word Kinetic Captions | Huge bold words, 1-4 at a time, synced to speech on a dark animated background; the spoken word pops in colour. | short facts, word origins, famous phrases, concise explainers |
| 10 | s10 | Business-Story Infographic | Clean cream/navy business infographic: counters from zero, timelines, coin stacks, map pins, sourced data cards. | business and brands, company growth, timelines, numbers |
| 11 | s11 | Manim-Style Math | Near-black canvas, classic blue/green/red/yellow vectors, equations writing and morphing themselves, still camera. | math, logic puzzles, probability, visual proofs |
| 12 | s12 | Evidence-Board Mystery | Dark cork evidence board with index cards, polaroid silhouettes, red string between pins, spotlight on the clue. | mystery cases, unsolved cases, investigations |
| 13 | s13 | Family Tree / Dynasty Chart | Family-tree cards with crowns and years on off-white, double lines for marriages, colour per house, flowing down. | families, foreign dynasties, lineages, who married whom |
| 14 | s14 | Storybook Fable (+ shadow-puppet variant) | Watercolour storybook pages on warm paper with ornate folktale borders and page flips; amber shadow-puppet scenes. | folktales, moral tales, kids and family stories |
| 15 | s15 | Webtoon Vertical Scroll / Motion Comic | One long vertical webtoon canvas with ink panels, two-tone shading, screentone dots, sepia flashbacks, SFX lettering. | moving true stories, animals, friendship, loyalty |
| 16 | s16 | Bar-Chart Race / Data Race | Horizontal bar-chart race with flags in the bars, running values, a big faded year and event callouts. | rankings over time, economic comparisons, data stories |
| 17 | s17 | Scale & Number Zoom | Black space with a rescaling grid; one continuous zoom through orders of magnitude with flat labelled icons. | big numbers, size comparisons, budgets, distances |
| 18 | s18 | Calm Sleep-Story Ambient | Low-contrast night palette under 40 % brightness, slow cross-dissolves, drifting stars and nebulae, no fast motion. | bedtime stories, space, nature, slow narration |
| 19 | s19 | “Every X Explained” Icon Grid | A grid of icon tiles with a progress counter; each tile zooms full screen, plays, then shrinks back with a stamp. | complete sets, every item in a series, letters, types of things |
| 20 | s20 | Analog Broadcast / Signal Intrusion | A 4:3 CRT inside the frame: scanlines, chroma bleed, static, test cards, emergency crawl, abrupt glitch cuts. | creepy mysteries, media and technology history |
| 21 | s21 | Explainer Collage: Cut-out Archive (collage pack) | Black-and-white halftone archive photos cut out with a scissor line and slapped onto flat teal/cream cardstock at 12 fps, torn label strips. | history with real photos, strange but true events, sports and people of the past |
| 22 | s22 | Explainer Collage: Highlighted Dossier (collage pack) | Dark-desk dossier where a code-drawn scanner light bar parks on each spoken line and leaves green highlighter, with black redactions sliding off names and red-pen notes; no maps, pins, tape or cut-outs. | document-driven stories: secret letters, historical cases, contracts, newly released reports, news that needs line-by-line evidence |
| 23 | s23 | Explainer Collage: Grain Type Essay (collage pack) | Archive photos exist only inside giant Anton letterforms on a grainy warm-black film gate, with one photo-bursts-out-of-the-word move; no captions, cards, cut-outs or full photos. | strange true historical events, disasters, famous cases, or stories with few old photos but one killer number |
| 24 | s24 | Explainer Collage: Riso Data Print (collage pack) | The only style built entirely from two multiply-blended riso inks (fluorescent pink + blue, purple overlaps) with grainy plates that slide in separately and snap into slightly-off registration. | everyday numbers, environment, food, size or volume comparisons with 5 to 10 headline figures |
| 25 | s25 | Explainer Collage: Contact Sheet & Loupe (collage pack) | The only style built on a backlit contact-sheet light table: real film strips with sprocket holes and edge codes, a red grease pencil that picks and rejects frames, a working loupe that magnifies and then dives into the chosen photo, and red-safelight darkroom developing interludes. | famous photo backstories, historic news images, who took the shot, or choosing one image from many |
| 26 | s26 | Explainer Collage: Annotated Photo & Map Snippets (collage pack) | Full-bleed indigo/cream duotone archive photos that freeze, dim 20 % and get white hand-drawn marker annotations stroke by stroke on the spoken word, with torn cream map snippets as insets and a single mint accent. | geography, history, engineering, foreign news — pointing at real photos or maps |
| 27 | s27 | Mechanism Cutaway with Flow Arrows | Light technical cutaway: hatched cross-sections on gridded off-white paper with a peel-off casing and numbered marching-dash blue arrows; no photos, characters, chalk/marker or dark background. | how things work: household items, engines, devices, body, processes needing step-by-step insides |
| 28 | s28 | Mural Story Wall | One continuous code-painted mural wall: the camera tracks right scene by scene through zigzag scene dividers, and gold-leaf flakes glint on each spoken key word; flat paint on plaster, with no pages, puppets, photos or paper. | local legends, folktales, tradition origins, literature, multi-scene historical tales |
| 29 | s29 | Screen-Recording Tutorial (code-drawn) | The frame is a code-drawn desktop app: a big cursor drives a 2.2x magnify-and-follow camera over a mail window with a URL status bar, keystroke chips and a violet step chip; no other style is a UI screen-recording tutorial. | app or web tutorials, online safety, computer tips, click-along steps |
| 30 | s30 | Annotated Line-Chart Story | A single real-data line chart on warm white where the camera rides the line like a road, zooming into the 1958-62 sawtooth and back out, with editorial leader-line callouts and a magenta head dot that pulses on every spoken number; no bars, maps, space or infographic panels. | numbers over time: prices, population, temperature, sports stats, long-run science data |
| 31 | s31 | Spinning Newspaper Timeline | The only style built on the classic film-montage spin: code-drawn front pages whirl 720° out of a dark spotlit room, slap flat and stack into a dated pile, with red ink kept for dates alone. | chronological stories, plot twists in the news, historical events, famous cases, step-by-step change |
| 32 | s32 | Museum Vitrine & Object Label | One glass museum case under a single spotlight in a dark gallery: an object label slides out of the plinth and lights line by line as spoken, and a cyan x-ray sweep turns the object into line art. No other style uses a museum case. | one object as hero: artifacts, inventions, fossils, collectibles, interesting everyday objects |
| 33 | s33 | Pop-Art Comic Page | A printed pop-art comic page in cyan, magenta and yellow Ben-Day dots with black gutters, where the camera jumps panel to panel in a Z path, turns pages between acts, and every key word explodes in a halftone burst (unlike s15's vertical grey-screentone webtoon scroll). | satire, famous cases, odd exploits, biographies with sharp turns |
| 34 | s34 | Claymation Look | The only style built as fingerprinted plasticine on a blurred miniature set at 12 fps, with boiling contours and a squash-in press that leaves a thumbprint dent on every object. | animals, nature, body, everyday science — warm and easy for all ages |
| 35 | s35 | Duotone Silhouette Multiplane | Clean flat #050505 silhouettes in parallax planes over a duotone sky that changes hue every beat, with thin white pressure rings crossing all planes; no puppets, paper, carving or photo texture. | nature, volcanoes, sea, travel, coastal history, sound or waves traveling far |
| 36 | s36 | Isometric Diorama | A floating 30° isometric toy slab that builds itself tile by tile with a spring bounce, soil strata on its cut edge, tilt-shift blur and a counter flag that shoots up from the slab; no other style builds a true isometric miniature. | events at clear places, transport and logistics, construction, cities, factories, step-by-step processes |
| 37 | s37 | Silent Newsreel & Intertitles | A 4:3 sepia projector gate stepping at 16 fps in which every scene irises in from black and irises out onto an ornate Art Nouveau intertitle that carries the next line. | history, invention origins, legends to verify, events circa 1880–1930 |
| 38 | s38 | Neon Lightboard | Glowing fluorescent marker written stroke by stroke on edge-lit black glass, with a key-word bloom and a soft eraser swipe that leaves a ghost of the previous board; no hand or person, unlike s05's white board and s11's crisp vector math. | science, math, mechanisms, or "why" questions answered with simple step diagrams |
| 39 | s39 | Swiss Grid Type Poster | Type alone is the picture: a Swiss 6-column grid poster where every block rides a grid line and hard-stops, with one giant frame-cropped hero glyph hopping between grid poses, black on off-white with a single cobalt accent. | words, numbers, years, names, symbols, design history, origins of small everyday things |
| 40 | s40 | Then / Now Split Slider | The only style built on one matched composition shown twice (sepia hatch THEN over flat-colour NOW) with a before/after slider that morphs each object into its modern twin in place. | old vs new in one place: streets, districts, buildings, appliances, lifestyles across eras |
| 41 | s41 | Receipt Paper Trail | A live thermal-receipt printer on a bright mint counter: every beat prints line by line on the spoken word, gets ink-blue rubber stamps, then tears off with a zigzag edge onto a growing pile. | prices, costs, legendary numbers, fact-checking, trade history, single-document evidence stories |
| 42 | s42 | Pixel RPG History | Only style built as a playable-looking 8/16-bit RPG: tiled overworld from real geography, a crew HP bar that drains per event, and full-frame STAGE cards between chapters. | travel, exploration, war, or quests with a start, losses along the way, and countable survivors |
| 43 | s43 | Metro-Line Timeline | A schematic transit line on white where the camera rides a train dot: every stop drops a dark platform sign and the next segment draws ahead, ending in a fare-zone comparison (not cards like s13, not a plotted chart like s31). | biographies, career paths, company histories, clear event order with converging threads |
| 44 | s44 | Stained-Glass Story | The only style built from backlit leaded glass: every picture assembles shard by shard in a wave along thick lead lines, then a light beam sweeps the window, with coloured light spilling onto the floor. | history, astronomy, legends with real records, strongly symbolic tales |
| 45 | s45 | Embroidered Linen | The only style built entirely from simulated wool stitches on woven linen: a needle traces every outline, then satin rows fill the shape row by row. | history, legend, crafts, fabric and fashion, folk stories, handmade warmth |
| 46 | s46 | Board-Game Story | A live top-down board-game turn every beat (die roll, numbered pawn hops, tile flip, event card rising and flipping) on a wooden table, unlike s19's static icon grid or s49's TV quiz stage. | stories as rules or steps: game history, simple economics, processes, short timelines |
| 47 | s47 | Linocut Relief Print | The only style built as a two-plate relief print: carved V-gouge texture and ink speckle, an off-register ochre plate, 8 fps flipbook stepping, and a brayer that inks each scene in before the paper corner lifts off the block. | history, past natural disasters, legend, folktales, origins of books or old inventions |
| 48 | s48 | Quiz-Show Stage | A live TV-quiz studio frame (marquee bulb board, gradient letter tiles, countdown ring, score, podiums) where every fact is a question that the viewer races a 3 s timer to answer; no other style is a play-along game format. | general knowledge, science, history, or topics split into 3 to 7 short questions |
| 49 | s49 | Film Noir | Pure two-tone noir where venetian-blind slats sweep in on every reveal and expose a lit copy of the scene only inside the slats, over rain, wet-street reflections and a typed case-file card. | famous cases, theft, historical mysteries, spy stories, twist endings |
| 50 | s50 | Origami Fold | Every object is a lit, faceted folded-paper polygon (a real Miura-ori mesh whose facet tones flip as it folds), text sits on dog-eared paper tags, and every scene change folds the whole frame shut like an accordion sheet before unfolding the next. | science and engineering with folding, unfolding, or shape change, design stories, short family tales |
| 51 | s51 | Night Explainer | Night-only flat vector: navy-to-teal soft gradients with film grain, every light is an in-scene amber source with additive glow (moon, lamps, windows), one hero object per frame, headline with one orange accent word, and a built-in 2-series cover system. | everyday science questions, world economy through objects, home-safety myths, travel and energy |
<!-- styles-table:end -->

Style 51 (`s51`, Night Explainer) is the one book style that ships a channel starter: `<skill folder>/references/NIGHT-CHANNEL.md` holds its two-series cover system (every episode's 9:16 cover made in code, first frame = cover, 180 px legibility check, channel-page mock) and a channel template (identity, audience, niche mix, cadence, cover and voice rules, Shorts and 10-minute script templates, 30 example topics) from our demo channel "One Question a Night". Read it when the human picks style 51, asks for a channel like "One Question a Night", or wants covers that make the whole channel page one set (the cover system works with any style). Build the human's own name, niche mix and topics from it; never reuse the example's name or headlines as they are.

### 7.6 Real photos (the collage styles 21 to 26, or any real-photo insert)

- Fetch only with `bun <skill folder>/scripts/commons.ts search "<keyword>" --take 3 --out public/epNN/photos` (or `geo <lat> <lon>`). It keeps public domain, CC0, CC BY and CC BY-SA files, rejects NC/ND, missing licences, logos and people-as-subject files, and writes `photos.json` (one credit line per photo), `ATTRIBUTION.md` and a log of every rejected candidate.
- While a photo is on screen, show its credit line (author, licence, "Wikimedia Commons") in small type inside the safe area. Copy every credit into the description and keep `ATTRIBUTION.md` with the episode.
- Never use Google Images, stock sites, screenshots of other videos or photos of living private people. Treat the photo as material: cut, tint, mask or annotate it the way the chosen style says.

### 7.7 New look design and reference clip breakdown (new looks beyond the e-book, reference clips)

Two shared workflows ship in the skill folder; read the file before acting. Paths: `<skill folder>/references/` and `<skill folder>/scripts/` (or `tools/` when the project copied `scripts/` there).
- **"design a new look"**, "new style please", "new direction", "new style", "something different", "not tied to the e-book" → `references/NEW-STYLE.md`. Draw: `bun <skill folder>/scripts/style-draw.ts --book story --channel "<channel name>" --niche "<niche>" --out channel/new-style/directions.json` gives 3 new directions + 1 wildcard (8 axes each; at least 2 use an approach none of the 50 e-book styles uses; seeded by channel name + time). Then a 6-panel still sheet per direction, self-score, the human picks one letter, lock `STYLE-CARD-NEW.md`, which replaces STYLE-CARD.md (7.4) wherever this file says "the card".
- "redraw only direction B" → `--from channel/new-style/directions.json --redraw B --out channel/new-style/directions.json`; after a hand edit `--check channel/new-style/directions.json` must print OK.
- **"break down this clip"**, "extract this clip's style", "break down clip", "extract style" + 1 to 3 links or files → `references/REFERENCE-BREAKDOWN.md`: `bun <skill folder>/scripts/ref-breakdown.ts "<link or file>" --out channel/refs/<YYYY-MM-DD>` writes a contact sheet, a timestamped transcript and pacing numbers (downloaded videos are deleted). Read only those, write the breakdown, then feed it to NEW-STYLE.md. Structure and pacing only, never their look, characters or words.
- **"designer mode"**, "free design", "design from scratch", "no e-book style" → the separate `free-design-studio` skill (installed together with this one): it designs a look from scratch with no e-book style data and uses this file only for setup, scaffold and render commands. Do not run NEW-STYLE.md or style-draw for these words. A `STYLE-CARD-NEW.md` whose first line starts with `Source: free-design-studio` is the channel's locked card: use it wherever this file says "the card" or the look, and skip Design DNA and style-draw `--check` for it.
- This is how 7.1 and 7.2 run now: the script makes the pick of medium, palette, type and motion they describe, with the anti-sameness gate; 7.2's brief fields, squint test and fit score still apply to the stills. Design DNA (7.4) stays the path for "an e-book style made unique".

### 7.8 Before building anything new (a look, a host character, a picture the style lacks)

Building new costs the human time and render minutes; reuse first. Before writing any new kit component, style or character, check and say in one line which applies:
1. **Is it really new?** Search the e-book styles (7.5), `channel/styles-log.md` and the channel kit (`src/kit/`) for the closest existing piece. Start from it (copy, then change) instead of an empty file, and name it in your message ("starting from style 30's line drawing, new circular axis").
2. **Is the brief complete?** A new look needs: name, medium, palette with roles (4 to 6 hex, one accent), line and shape language, free Google Fonts, motion feel, one signature device, the hero, the closest e-book style, and stills of a real episode 1 moment (7.2 fields). A new host character needs: body, face, ONE signature item, ONE accent colour, personality line, catchphrase, 3 fixed reactions (worried, aha, relief) and the outfit rule. A new picture needs: its job (where, how big, when, what is inside) and beat, what moves on which word, on-screen text, what is off-limits. Fill missing fields from the human's words, `bible.md` and `STYLE-CARD.md`, then confirm the brief in one message like section 8 step 1, marking what you guessed.
3. **Does it stay the channel's own?** It uses only the card's palette, fonts, texture and motion (`STYLE-CARD.md` or `STYLE-CARD-NEW.md`), never another channel's or artist's look, logos, real app interfaces, real people's likeness or music without rights.
4. **Cheap proof first.** Render 3 stills (start, middle, end) or the squint sheet at 320 px before any full render; for a new look run the uniqueness check (7.4 step 4 or style-draw `--check`).
5. **Reusable.** Save it as a kit component with props, log it in `channel/styles-log.md` (name, date, episode), and reuse it in later episodes.

## 8. Episode pipeline

Copy this checklist into `episodes/epNN/status.md`, tick steps with dates. Each step has an acceptance check; do not start the next step until it passes. Human gates are marked **[human]**: batch everything due at that gate into one message.

1. **Brief.** Pick a topic that fits the bible; write `brief.md`: working title, one-line angle (why now, what twist), format (number, name, framework from 5.4), target length, audience question it answers, off-limits. Below those fields `brief.md` holds the other slots of the confirmed brief (look and host, main picture, signature moments). Accept: angle is specific (not "the history of X") and has a paradox or open question; every slot filled; the human confirmed it, or the topic comes from the approved `series.md`.
   **Brief from the human.** When the human gives a loose idea ("I want to tell the black-and-white ball story", "do something on this case", a topic outside `series.md`, a link plus "like this but about X"), do not ask open questions: fill the brief yourself and confirm it in ONE message in the human's language.
   - Fill each slot from the human's words first, then `PROJECT.md` (formats, format answer), `channel/bible.md` (voice, polite particle, running devices, words to avoid), `STYLE-CARD.md` and `series.md`. Check 1 or 2 sources quickly so the angle is true before you offer it (full research is step 2).
   - **1 Topic + angle:** the one specific question this episode answers, phrased as what makes a viewer stop scrolling ("most people think X, the record shows Y").
   - **2 Format + length:** from `Formats:`, the main format that fits best (5.4 "fits") with a one-line reason, and the length (long 10 min recommended, 8:30 to 12 min allowed, + 3 Shorts; or a Short). A format word in the idea ("why", "what-if", "mystery", "countdown", "iceberg", "timeline", "true story", "data", "myth") wins, even outside the chosen list; add it to `Formats:`.
   - **3 Narrator + tone:** narrator, second person or the host; tone; language; the polite particle as in `bible.md` (channel-level, usually already set).
   - **4 Look + host:** the locked card and the host character or hero object, and its role in this story (channel-level; the era shows through outfits and props, never by changing the locked identity).
   - **5 Main picture:** the one visual that carries the episode (map, chart, timeline, cutaway, evidence board, a place), its era or place and mood; say if it needs a new kit piece (7.8).
   - **6 Signature moments:** 2 or 3 pictures or gags worth stopping for, each tied to the word that pops it, and the closing image that returns to the hook.
   - **7 Off-limits:** what this episode will not do (rule 1.4 facts, no jokes about victims, deaths, religion, nations or royalty, no real living people mocked).
   ```
   Brief summary — reply "ok" or fix only the wrong lines (lines marked * are my guesses)
   1. Topic and angle: <topic> This episode answers <the one question that makes people stop scrolling>
   2. Story format and length: <format number and name> because <short reason>; length <...>
   3. Narrator and tone: <...> polite ending <particle if applicable>
   4. Look and lead: <channel card> lead <host character or channel hero object> role <...>
   5. Main picture for the episode: <map / chart / timeline / cutaway / evidence board / place> for <...> mood <...>
   6. Signature shots: <2 to 3 images and the words that pop them> closing image <...>
   7. Will not do: <...>
   ```
   **[human] confirm brief** (loose ideas only): wait for the answer (silence is not approval), write `brief.md`, then go to step 2.
2. **Research with dated sources.** `research.md` table: `claim | source 1 (title, publisher, URL, published date, accessed date) | source 2 | status VERIFIED / CONTESTED / LEGEND`. Prefer primary sources, museums, universities, peer-reviewed work, major reference works. Accept: every claim the script will use has 2 independent sources; no source is another YouTube video or an AI answer.
3. **Script.** Long episodes first send an outline: **[human] approve outline** in ONE message with the research table of step 2, the outline (cold open, 4 to 8 chapters and the close, so 6 to 10 chapters in all, laid out on the 10 min template of 8.1; per chapter its title, time span, format shape from 5.5, re-hook line, question and closing open loop, plus where the mid-video CTA sits), **5 hook options** in the main format's shape with one preselected, and the 3 Shorts topics with their formats. Shorts-only channels send the 5 hooks with the script instead. After the outline is approved write the chapter plan `plan.json` (8.1). Then write `script.md` as a table `| beat | time | narration | visual idea | on-screen label |`, plus PLANT / PAYOFF table at the end; the header names the main format and framework, and the chapter times follow the beat template (5.5) within about 10 % of the target.
   - **Hook rule:** the first line is a paradox or a question, true and sourced, under about 15 words (3 s). No greeting, no channel name, no "today we will".
   - Long-form: cold open 20 to 30 s from the most surprising moment, 4 to 8 chapters each with its own question, a re-hook line at its start (every 60 to 90 s) and an open loop at the end, one mid-video CTA at about 40 % (one line tied to the topic), a payoff of the opening question, and an ending of recap, an episode-specific comment question and the end card (8.1). Use "but" and "therefore" links, not "and then". One fresh analogy per chapter. Follow the bible's tone, POV, devices and signature lines.
   - On-screen labels: short and language-neutral (numbers, years, one word) so dubs work.
   - Accept: hook rule passes; every fact maps to `research.md`; estimated length meets the target (use the speaking rate measured on earlier takes and stored in `PROJECT.md`; for the first episode time the 4 voice samples of the hook, or assume about 150 words per minute for English); no invented quotes. **[human] approve script.**
4. **Beats.** Build `beats.json` from the script table: `{ "fps": 30, "lang": "en", "duration": null, "beats": [{ "id": "b01", "chapter": "c1", "text": "...", "visual": "...", "label": "", "start": null, "end": null }] }` (`chapter` = the chapter id in `plan.json`; `duration`, `start`, `end` in seconds, filled in step 6). Accept: one beat per table row, ids stable (never renumber after approval; insert `b07a`); every `chapter` is an id of `plan.json`.
5. **Voice.** `bun tools/tts.ts epNN` per section 6 (one request per chapter, cached). Concatenate to `audio/voice.wav` (48 kHz mono). Measure: `ffprobe -v error -show_entries format=duration -of csv=p=0 audio/voice.wav`. Accept: no missing or repeated words, checked against the whisper transcript in step 6 (TTS can skip or repeat words; you cannot listen, so compare text); length within target, else edit the script and re-voice only changed chapters. For a new channel include the 4 voice samples at the script gate so the human hears the voice. Copy to `public/epNN/voice.wav`.
6. **Caption alignment.** Run whisper (4.7) on `voice.wav`, then `tools/align.ts`: normalise text (NFKC, lowercase, strip punctuation and spaces); align script units to whisper units with LCS, using words for space-separated languages and characters for CJK and other non-space-separated scripts; whisper writes numbers as digits while scripts may spell them ("ninety nine" vs "99"), so interpolate unmatched units between matched neighbours. Beat `start` = time of its first unit minus 0.05 s; `end` = next beat's start; last `end` = audio duration; set `duration`. Write per-word times to `audio/words.json` for word-synced reveals. Accept: at least 90 % of units matched per beat (else re-voice that chapter, or ask the human to listen to that beat); starts strictly increase; no beat shorter than 1.5 s unless intended.
7. **Scenes with the kit.** One component per beat (or per small group) in `src/episodes/epNN/scenes/`, placed with `<Sequence from={Math.round(start * fps)} durationInFrames={...}>`; register `EpNN` in `Root.tsx` with `durationInFrames = Math.ceil(duration * fps)`; play `<Audio src={staticFile("epNN/voice.wav")} />` (import `Audio` from `@remotion/media`, the recommended audio component). Rules: animate only with `useCurrentFrame`, `interpolate`, `spring` (no CSS animations or transitions, no `Math.random`: use `random(seed)` from `remotion`); every beat has its own picture that starts with its first word, and something always moves; key words or objects appear on their spoken word (from `words.json`); use kit components and palette constants only; labels from `labels.<lang>.json`; SFX only on marked moments, 10 to 14 dB under the voice peak, licences in `sfx-used.md`. Accept: `bunx tsc --noEmit` clean; `bunx remotion compositions src/index.ts` lists `EpNN` with the voice length. The human can watch live with `bunx remotion studio src/index.ts`.
8. **Still previews QA.** For every beat render frames at 0, 25, 50, 75 and 100 % of its span (100 % = its last frame) with one command per chapter: `bunx remotion render src/index.ts EpNN episodes/epNN/out/stills/ch1 --frames=<comma list> --image-format=jpeg --scale=0.5`. Files are named by frame number (`element-075.jpeg`); map them back to beat ids with `beats.json`. Open and look at every image. Accept: section 9 visual checklist passes for all stills.
9. **Low-res watermarked preview.** Add `preview` to the episode props and draw `<Watermark label={beatId} />` when true (the label shows the current beat id). `bunx remotion render src/index.ts EpNN episodes/epNN/out/preview-v1.mp4 --props=props/preview.json --scale=0.5 --crf=28 --x264-preset=veryfast`. Accept: `ffprobe` shows a video and an audio stream of the composition length; frames grabbed at 3 beat starts (`ffmpeg -y -v error -ss <seconds> -i preview-v1.mp4 -frames:v 1 check.png`) show the expected beat id in the watermark. **[human] review preview** (ask for feedback as: beat id or timecode, what, what it should be).
10. **Revisions.** Change only the beats named; re-render their QA stills; re-render a preview of just the affected range when useful: `--frames=<startFrame>-<endFrame>`. Keep a numbered changelog in `status.md`. Accept: each note answered (done, or why not) in one reply.
11. **Final render 1080p, in resumable chunks.** Render with the shared helper, never one long `remotion render` call: a crash, a full disk or a closed laptop then costs one chunk, not the episode. Get `<N>` = the frame count of `EpNN` from `bunx remotion compositions src/index.ts`, then run from the project root:
    ```
    bun <skill folder>/scripts/long/render-chunks.ts --frames <N> --fps 30 --chunk-sec 60 \
      --dir episodes/epNN/out/chunks --out episodes/epNN/out/epNN-final.mp4 \
      --cmd 'bunx remotion render src/index.ts EpNN {out} --frames={from}-{to} --muted --props=props/final.json --crf=18' \
      --audio-cmd 'bunx remotion render src/index.ts EpNN {out} --codec=wav --props=props/final.json' --loud
    ```
    Write the tokens `{from}` `{to}` `{out}` exactly like this, without quotes. Each chunk is checked by its exact frame count; before every chunk the helper checks free disk (at least 4 GB) and available memory (at least 2 GB; it waits up to 10 min for memory) and stops with exit 75 when either stays too low. The picture chunks are joined without re-encoding, the sound is rendered once from the same composition and brought to -14 LUFS / -1.5 dBTP (two-pass loudnorm, with 1 dB of headroom for the AAC encode); after the mux the helper measures the mp4 itself and corrects it if needed (log line "final sound ... LUFS, true peak ... dBTP"). **Stopped for any reason** (Ctrl+C, crash, exit 75): run the same command again; finished chunks are kept and skipped, a half-written one is redone. Changed a scene after some chunks were done: add `--fresh` once. On a new channel run it first with `--max-chunks 1`: it renders one chunk and prints the seconds of render per minute of video and the ETA for the episode; write that into `PROJECT.md`. Shorts (step 12) and clips under 2 min may render in one call (`bunx remotion render src/index.ts <Id> <out>.mp4 --props=props/final.json`, then `bun <skill folder>/scripts/long/loud.ts <out>.mp4 <out>.mp4`). Measure loudness: `ffmpeg -i episodes/epNN/out/epNN-final.mp4 -af ebur128=peak=true -f null -` (read "Summary"). Accept: integrated -14 LUFS plus or minus 1, true peak at or below -1 dBTP; section 9 file checks pass.
12. **Shorts.** 3 Shorts per episode, each a new vertical composition (1080x1920), own script (45 to 60 s, one self-contained incident, hook in 3 s, ends on a fact that makes people curious, never "watch the full video"), own voice requests, re-composed with the kit (not a crop). Safe zone: keep text and faces inside x 60 to 960, y 200 to 1480. Same steps 3 to 11 at Short scale. Accept: each Short stands alone without the long video.
13. **Thumbnail.** A `Thumb` composition 1920x1080; render 3 variants: `bunx remotion still src/index.ts EpNNThumbA episodes/epNN/out/thumb-a.png --scale=2` (3840x2160, YouTube's recommended size), then `ffmpeg -y -i thumb-a.png -q:v 3 thumb-a.jpg`. 2 to 4 big words max, the signature character or hero object, one accent colour, no tiny text. Accept: readable at 320x180 (`ffmpeg -y -i thumb-a.jpg -vf scale=320:-1 thumb-a-320.jpg` and look); each JPG under 2 MB.
14. **Captions, chapter list, upload draft.** `bun <skill folder>/scripts/long/chapters.ts --plan episodes/epNN/plan.json --timing episodes/epNN/beats.json --video episodes/epNN/out/epNN-final.mp4 --max-chars 70 --out episodes/epNN/out` writes `chapters.txt` (YouTube list, `00:00` first), `full.srt` (each beat's narration exactly as voiced, starting at its aligned `start`; a beat longer than 70 characters, about two caption lines, is split at spaces into parts that share its time), `srt/<chapter id>.srt`, `timing.json` and a draft `upload.md`. It refuses with exit 1 when YouTube would not show the chapters (fewer than 3, the first not at 00:00, one shorter than 10 s) and warns when a long video is outside 8 to 12 min or 6 to 10 chapters. Accept: exit 0 and no warning for a long episode; cues never overlap; the last cue ends by the video length.
15. **Upload metadata:** finish the draft `out/upload.md` of step 14:
    - 3 title options (under 100 characters, the curiosity gap of the hook, no clickbait the video does not pay off), preselect one.
    - Description: hook line, 2 to 3 sentence summary, the chapters of `chapters.txt` (already in the draft), sources list (title, publisher, URL, date), disclaimer ("Animated retelling for education; some details are simplified. Narration voice: AI-generated (<provider>)."), music and SFX credits, 3 hashtags.
    - Settings to choose in Studio: language, captions file (`full.srt`), category, made for kids (ask the human; default no unless the channel targets children), "AI use" (section 10), end screen elements over the end card (8.1), Shorts linked with "Related video".
    - Accept: every source in the description is in `research.md`; chapter times match the final file (step 14 read its length from it).
16. **[human] final approval.** One message: final video path, Shorts, 3 thumbnails, `upload.md`, preselected title. Wait for an explicit yes.
17. **Human uploads.** You do not upload. Offer a checklist of the Studio fields to fill. Afterwards record the video URL and publish date in `PROJECT.md`; delete old previews and stills of this episode only after the human confirms the upload.

### 8.1 10-minute long video (the long episode: format, chapter template, steps, checks, render time, limits)

The default long episode. Section 2 asks for it, 5.5 gives each format's beats for 10 min, and steps 3 to 15 above make it; this section is the long-video contract they add up to. Use it for every long episode and whenever the human says "make a long video", "10-minute long video" or "split into chapters".

**Format.** 16:9, 1920x1080, 30 fps, **10:00 recommended** (8:30 to 12:00 allowed; mid-roll ads need 8:00 or more), 6 to 10 chapters counting the cold open and the close (YouTube shows chapters from 3 up, each at least 10 s), plus 3 Shorts of 45 to 60 s from the same research, each its own 9:16 composition (step 12, never a crop).

**Chapter template for 10:00** (scale the times for 8:30 to 12:00; the content of each chapter comes from the main format's beats in 5.5):

| Time | Chapter | Job |
|---|---|---|
| 0:00 to 0:30 | c1 cold open | hook in the first 15 s (first line under about 3 s, hook rule of step 3), then the one question the episode answers |
| 0:30 to 2:00 | c2 | opens with a re-hook line (a new question or the stakes), ends on an open loop |
| 2:00 to 3:30 | c3 | a different main picture type from c2 (map, chart, cutaway, timeline, scene, evidence board) |
| about 4:00 (35 to 45 %) | mid-video CTA | one line tied to the topic ("if you are team X, like now, because the answer is in Y"), 5 to 8 s, inside the chapter that starts here; once per episode |
| 4:00 to 5:30 | c4 | re-hook line; so a new question lands every 60 to 90 s |
| 5:30 to 7:00 | c5 | the heaviest evidence or mechanism of the story |
| 7:00 to 8:30 | c6 | the "but" turn |
| 8:30 to 9:40 | c7 close | recap in 3 points, payoff of the cold-open question, one episode-specific comment question |
| 9:40 to 10:00 | end card | 15 to 20 s inside c7: next-video and subscribe slots drawn by the kit, no new narration facts; YouTube end screen elements sit on it (last 5 to 20 s, https://support.google.com/youtube/answer/6388789) |

Each chapter start also shows a chapter title card (2 to 3 s, kit component) so the change is visible. The composition length is the voice length plus the end card hold: `durationInFrames = Math.ceil((duration + END_CARD_S) * fps)`, with the last beat's scene running to the end.

**Chapter plan file `episodes/epNN/plan.json`** (written right after the outline gate of step 3; `beats.json` `chapter` values are its ids; step 14 reads it):
```json
{ "title": "<working title>", "description": "<2 sentence summary>",
  "chapters": [{ "id": "c1", "title": "<chapter title as it will show on YouTube>" }, { "id": "c2", "title": "..." }],
  "sources": ["<title, publisher, URL, date>"], "tags": ["..."], "video": "epNN-final.mp4", "thumbnail": "thumb-a.jpg" }
```

**Variety: no picture repeated for more than about 45 s.** The kit gives consistency, the beats give variety: every beat (4 to 12 s) has its own picture that starts on its first word (step 7); neighbouring chapters use different main picture types (planned in the outline); a background, layout or prop arrangement may come back only after 45 s and changed. Check it on the final file with a strip of 1 frame every 5 s (a 10 min video = 120 frames): `ffmpeg -v error -y -i episodes/epNN/out/epNN-final.mp4 -vf "fps=1/5,scale=320:-1,tile=8x15" -frames:v 1 episodes/epNN/out/strip.jpg`, open it and look: no run of 9 or more tiles (45 s) with the same picture.

**Steps for a long episode** (all in section 8):
1. Brief (step 1) with length "10 min"; research (step 2).
2. Outline gate (step 3) on the template above, then `plan.json`. Script gate (step 3): **[human] approve script**.
3. Beats (step 4) with `chapter` = plan ids. Voice (step 5): `bun tools/tts.ts epNN`, one request per chapter, cached. On HTTP 402 or 429 it stops with exit 75 (6.5): keep going with scenes and stills on estimated timing, run the same command after the reset; finished chapters cost 0 requests.
4. Timing (step 6): whisper + `tools/align.ts`.
5. Scenes, stills, preview, revisions (steps 7 to 10). For a 10 min preview use the same helper as the final with `--dir episodes/epNN/out/chunks-preview --out episodes/epNN/out/preview-v1.mp4` and `--props=props/preview.json --scale=0.5 --crf=28` in `--cmd`.
6. Final render (step 11) with `scripts/long/render-chunks.ts`, 60 s chunks, `--loud`; stop and rerun at will.
7. Shorts (step 12), thumbnails (step 13), then `scripts/long/chapters.ts` (step 14) for `chapters.txt`, `full.srt`, `srt/` and the `upload.md` draft, finished in step 15.

**Acceptance checks (all must pass before the final approval of step 16):**
- `ffprobe` length 8:30 to 12:00 (target 10:00 plus or minus 30 s); section 9 file checks.
- `chapters.ts` exit 0 without warnings: 6 to 10 chapters, `00:00` first, each at least 10 s; the chapter starts in `chapters.txt` match the beat starts.
- Hook inside the first 15 s, a re-hook line at every chapter start, the mid-video CTA at 35 to 45 % of the length, recap + question + end card at the end.
- Loudness on the final file: integrated -14 LUFS plus or minus 1, true peak at or below -1 dBTP (`ffmpeg -i <final> -af ebur128=peak=true -f null -`).
- The strip shows no picture held for more than about 45 s.
- `full.srt` covers the whole narration, cues never overlap; thumbnail 3840x2160 JPG under 2 MB, readable at 320x180.

**Measured render time** (this kit's test episode, "Why does durian smell?" 2:33, 21 flat SVG beats, 1920x1080, Remotion 4.0.527, Mac Studio M4 Max 36 GB (7x concurrency), 30 s chunks, default `--gl`, the machine shared with other work): 16 ms per frame = 0.5 min of render per minute of video, so about 5 min for 10:00 plus about 40 s for the sound pass. A first episode on a new channel: run step 11 with `--max-chunks 1` and quote its printed ETA instead of this number; scenes with heavy blur, shadows, photos or 3D are slower.

**Limits.**
- One render at a time per machine; each chunk is its own `remotion render` with a fresh Chrome, so memory stays flat over 10 min. Before each chunk the helper needs 4 GB free disk (else exit 75 at once) and 2 GB available memory (it waits up to 10 min, then exit 75); free space or close apps, then run the same command again.
- Disk: about 0.3 to 1 GB per episode while rendering (30 s chunks were 4 to 8 MB each at --crf=18 in the test, plus the WAV soundtrack) (chunks are deleted after a verified join; `--keep-chunks` keeps them).
- Voice: up to about 10 min of audio per request (6.2), so one chapter per request always fits; a 10 min episode is 6 to 10 requests plus re-takes, inside the free tier's daily limit (6.1) but plan it on one day.
- Whisper on the full 10 min of audio runs once per voice take (4.7); re-voicing one chapter means re-running whisper and `tools/align.ts` on the new `voice.wav` (6.4).
- Episodes over 12 min: allowed if the human asks, same steps; `chapters.ts` warns, keep 10 chapters at most.

## 9. QA checklists

**Visual (every still):**
- [ ] No text overlapping other text, faces or key objects; nothing cut by the frame edge; labels inside the safe area (16:9: 5 % margin; Shorts: 9:16 zone in step 12).
- [ ] Text contrast at least 4.5:1 against what is behind it; numbers big and isolated.
- [ ] Text renders correctly (no boxes, no floating or stacked-wrong vowels and tone marks).
- [ ] Every beat has a distinct picture and visible motion; no empty or frozen frame longer than 1 s unless intended; long videos: no picture, layout or background repeated for more than about 45 s (strip check in 8.1).
- [ ] Character always has its signature item and accent colour; style matches `channel/style.md`; no leftover placeholder text.
- [ ] Only the palette, fonts, caption box, texture, motion feel, transitions and signature move of `STYLE-CARD.md` (if the channel has one); `bun <skill folder>/scripts/design-dna.ts --check STYLE-CARD.md` prints OK.

**Facts:**
- [ ] Every number, name and date in narration, labels, thumbnail, title and description matches `research.md` (2 sources, dated).
- [ ] On-screen numbers equal the narrated numbers (units, rounding, years in the same calendar).
- [ ] Contested claims hedged; no invented quotes.

**Audio and sync:**
- [ ] Each beat's picture changes within 2 frames of its first word; word-synced reveals within 3 frames.
- [ ] No clipped words at chapter joins, no silence over 1.5 s unless intended, SFX clearly under the voice.
- [ ] Integrated loudness -14 LUFS (plus or minus 1), true peak at or below -1 dBTP.

**Length and file:**
- [ ] Long-form target 10:00 (8:30 to 12:00; mid-roll ads need 8:00 or more, the margin survives trims), 6 to 10 chapters, hook in the first 15 s, re-hook at every chapter start, mid-video CTA at about 40 %, end card over the last 15 to 20 s (8.1); Shorts 45 to 60 s (YouTube allows up to 3 min).
- [ ] `ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,duration -of compact <file>`: h264 + aac, yuv420p, 1920x1080 (Shorts 1080x1920), 30/1; the video stream duration equals the composition length (`durationInFrames / 30`); the audio stream may run up to 0.1 s longer (AAC padding).

## 10. YouTube rules to respect (checked 8 Oct 2026)

- **Inauthentic content** (renamed from "repetitious", 15 Jul 2025) and **reused content** are not eligible for monetization: mass-produced, template-identical or repetitive videos, and other people's material without significant original commentary or changes. Every episode needs its own research, script, narration and newly built scenes; the kit gives consistency, not copies. https://support.google.com/youtube/answer/1311392
- **AI disclosure** ("AI use" setting in Studio): required when content is realistic and could mislead (a real person appearing to say or do something they did not, altered footage of real events or places, a realistic scene that did not happen, AI music as the main focus). Non-realistic animation and production help (script, captions, thumbnails) do not require it; cloning your own voice for voice-overs does not either. Never clone another person's voice without consent. If unsure, choose Yes: disclosure does not limit reach or monetization. https://support.google.com/youtube/answer/14328491
- **Mid-roll ads:** monetized videos of 8 minutes or longer. https://support.google.com/youtube/answer/6175006
- **Encoding:** MP4, H.264, 4:2:0, AAC, BT.709 colour for SDR (the `Config.setColorSpace("bt709")` line in 4.3 does this). https://support.google.com/youtube/answer/1722171
- **Chapters:** first timestamp `00:00`, at least 3, ascending, each at least 10 s. https://support.google.com/youtube/answer/9884579
- **Thumbnails:** 16:9, recommended 3840x2160 (minimum width 640), JPG or PNG, up to 2 MB from mobile and 50 MB from desktop. https://support.google.com/youtube/answer/72431
- **Shorts:** up to 3 minutes for uploads since 15 Oct 2024. https://support.google.com/youtube/answer/15424877
- **Multi-language audio:** extra audio tracks on one video, needs Advanced features; files must be audio-only and roughly the same length as the video. https://support.google.com/youtube/answer/13338784

## 11. Multi-language dubbing (optional)

One picture for all languages, timed to the master language. Each language is a separate full-mix audio track uploaded to the same video.

1. Keep on-screen text language-neutral, or make `labels.<lang>.json` variants and render a separate picture only if labels must change.
2. Translate the approved script per beat (`script.<lang>.md`), keep names and dates as in the sources, no puns (jokes are visual or situational), then back-translate to the master language and fix meaning drift.
3. Voice per chapter with a native-sounding style for that language (6.2 `style`), cached as in 6.4. Whisper the result (`--language <lang>`) and compare to the script; regenerate chapters with dropped or garbled words.
4. Fit each foreign beat into its master window: cut beat audio at its aligned start (minus 0.06 s); if longer than the master window, speed up with pitch-preserving tempo up to 1.15 (`ffmpeg -y -i b07.wav -af atempo=1.12 b07-fit.wav`); if still too long, shorten the translated line and re-voice, or let the next beat start later (never cut words). Place each beat at the master beat start (`adelay=<ms>|<ms>` or by writing samples at the offset).
5. Mix: that language's voice + the same SFX and music bed at the same gains as the master (`amix=inputs=N:normalize=0`), pad or trim to exactly the video length (`apad,atrim=0:<duration>`), loudness-match the master voice (-14 LUFS), export `out/dub-<lang>.wav` (48 kHz). Accept: duration equals the video stream within 1 frame (`ffprobe`); whisper the dub and check that 3 beats start within 0.15 s of their master beat starts.
6. Translate title, description, `chapters.txt` titles and captions (`full.srt` to `full.<lang>.srt`, same cue times); optional per-language thumbnails. The human uploads each file in Studio: Languages, Add language, Dub.

## 12. Troubleshooting

| Symptom | Fix |
|---|---|
| Text shows boxes or tofu | Font not loaded. Load via `@remotion/google-fonts/<Font>` with `subsets: ["latin"]` (Inter, Source Sans 3, Roboto); never rely on system fonts. Re-render a still. |
| `delayRender()` timed out / font timeout | Load only the weights and subsets you use; check the network; raise `--timeout=60000`. |
| Chrome Headless Shell download fails | Retry with a stable connection: `bunx remotion browser ensure`. On Linux install the libraries in 4.2. |
| Render or still hangs after "Getting composition" (`--log=verbose` shows `icudtl.dat not found` or `MachPortRendezvous ... Permission denied`) | The downloaded Chrome Headless Shell does not run on this machine. Stay on (or go back to) the pinned Remotion version for every `@remotion/*` package, then `rm -rf node_modules/.remotion` and `bunx remotion browser ensure`, and re-run the still test. |
| Version mismatch errors | All `remotion` and `@remotion/*` must be the identical version: `bunx remotion versions`, then `bun add --exact` the same version for all. |
| Render very slow | Re-run the speed test (4.5); reduce stacked blur, shadows and filters; iterate on stills, not full renders; close other apps; check disk space. |
| ENOSPC / disk full mid-render | Free space (old previews in this project), or set TMPDIR / TEMP to a bigger disk for the render command, then run the same `render-chunks.ts` command again (step 11): finished chunks are kept. |
| Crash, out of memory or a stopped long render (often with `angle`) | Run the same `render-chunks.ts` command again (step 11): it keeps the finished chunks and redoes only the broken one. Crashes again on the same chunk: add `--concurrency=4` (or lower) and `--disallow-parallel-encoding` to its `--cmd`, or set `--chunk-sec 30`, and add `--fresh` once (chunks of a changed command are not reused). |
| Picture and voice drift apart | Timings did not come from the current `voice.wav` (script edited or re-voiced after alignment). Re-run step 6; check every composition uses fps 30. |
| Whisper misses beats | Numbers spelled vs digits, or wrong `--language`; use a larger model; check the voice actually read the line (TTS can skip words). |
| HTTP 402 or 429 | Stop (6.5). Wait for the reset or add credit; never loop retries. Run `bun tools/tts.ts epNN` again later: cached chapters cost nothing. |
| `--props` JSON breaks on Windows | Use a file path: `--props=props/preview.json`. |
| `ffmpeg` or `bun` not found on Windows after install | Open a new terminal; check PATH. |
| Studio port busy | `bunx remotion studio src/index.ts --port=3100`. |
| macOS older than 15 | Remotion needs macOS 15+; update or use another machine. |
| Linux with GPU still slow | Try `--gl=angle-egl`; Linux without GPU: `--gl=swangle`. |

## 13. Licences and sources checked (8 Oct 2026)

- Remotion is free for individuals and for-profit companies with up to 3 employees; larger companies need a company licence: https://www.remotion.dev/license. Remotion docs: https://www.remotion.dev/docs/ (install, CLI render/still/benchmark, `--gl` options, Linux dependencies, google-fonts `loadFont`).
- Bun install: https://bun.com/docs/installation. ffmpeg: https://ffmpeg.org/download.html. Whisper: https://github.com/openai/whisper, https://pypi.org/project/mlx-whisper/, https://www.remotion.dev/docs/install-whisper-cpp/
- Gemini TTS: https://ai.google.dev/gemini-api/docs/speech-generation, model https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash-lite-tts (the only TTS model), pricing https://ai.google.dev/gemini-api/docs/pricing, rate limits https://ai.google.dev/gemini-api/docs/rate-limits
- Prices, model ids and policies change. Before quoting a price or relying on a limit, open the page and re-check.
