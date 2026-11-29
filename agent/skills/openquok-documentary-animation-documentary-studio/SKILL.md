---
name: openquok-documentary-animation-documentary-studio
description: >-
  Set up and run a faceless animated or documentary YouTube channel with Remotion: 51 catalog styles,
  Design DNA, research-to-script, TTS, chunked long renders, Shorts, and upload metadata. Human
  uploads only; optional scheduling via openquok-core after explicit approval.
homepage: https://www.openquok.com/docs/other-skills/openquok-documentary-animation-documentary-studio
version: 1.0.0
license: MIT
compatibility: >-
  Requires Bun, ffmpeg, and Node on PATH for scripts under scripts/ (added in later skill updates).
  Install with Copy so scripts/ are real files. openquok on PATH is optional until the publish phase;
  use openquok-core recipes when scheduling. Runs in Cursor, Codex, Claude Code, OpenClaw, or any
  agent that can run shell commands on the human's machine with internet access and ample disk (~50 GB).
prerequisites:
  commands: [bun, ffmpeg, node]
metadata: {"openclaw":{"emoji":"🎬","always":false,"requires":{"bins":["bun","ffmpeg","node"]},"homepage":"https://www.openquok.com/docs/other-skills/openquok-documentary-animation-documentary-studio"},"hermes":{"tags":["youtube","documentary","animation","remotion","faceless"],"category":"content-creation","requires_toolsets":["terminal"]}}
---

<!-- SPDX-FileCopyrightText: 2026 Rati Montreewat -->
<!-- SPDX-License-Identifier: MIT -->

<!-- local-guard:start -->
> **First check, before anything else.** This skill runs shell commands on the **human's own computer** (Cursor, Codex, Claude Code, OpenClaw, or similar with a **local** workspace). If you cannot run commands on that machine (browser-only chat, remote sandbox with no project folder, or attachments-only context with no shell), stop here. Do not install, copy, or recreate project files elsewhere. Tell the human they need a **local agent session** tied to their project folder, then wait.
>
> **Verify:** Run `pwd` and list the working directory. You should see the human's project tree (e.g. `episodes/`, `PROJECT.md`, or the folder they chose for the channel). A generic cloud home with no selected project is not valid. If unsure, ask which app and whether the session is local before proceeding.
<!-- local-guard:end -->

# OpenQuok Documentary Animation Studio

Full playbook: [**references/AGENTS.md**](./references/AGENTS.md) (single source of truth for setup, folder layout, the 51-style catalog, Design DNA, the 17-step episode pipeline, long-video chunked render, Shorts, QA, and troubleshooting). Load it with your file tool in full — some hosts truncate large auto-injected context.

| Property | Value |
|----------|-------|
| **name** | openquok-documentary-animation-documentary-studio |
| **requires** | Bun, ffmpeg, Node; Remotion project on disk; optional **openquok-core** for publish |
| **allowed-tools** | Bash(bun:*), Bash(ffmpeg:*), Bash(node:*), Bash(openquok:*) when publishing |

Satellite references (load on demand):

| File | Use when |
|------|----------|
| [references/STORYTELLING.md](./references/STORYTELLING.md) | Story structure, niche playbooks, hooks |
| [references/NEW-STYLE.md](./references/NEW-STYLE.md) | Invent a look beyond the 51-style catalog |
| [references/REFERENCE-BREAKDOWN.md](./references/REFERENCE-BREAKDOWN.md) | Break down a reference clip into a style brief |
| [references/NIGHT-CHANNEL.md](./references/NIGHT-CHANNEL.md) | Style 51 (night explainer) channel template |

Scripts ship under `scripts/` (Design DNA, Commons assets, long render helpers). Install must be **Copy** so those paths are real files.

---

## Install (Copy required)

```bash
npx skills add https://github.com/Ratimon/openquok-monorepo/tree/main/agent --skill openquok-documentary-animation-documentary-studio --copy -y
```

Use **Project** scope and **Copy** in interactive installers. Hermes URL-only installs omit `scripts/` and `references/` — copy the full skill folder instead.

Tooling setup (Bun, ffmpeg, fonts, Remotion): follow [references/AGENTS.md](./references/AGENTS.md) section 4 after the project folder exists.

---

## Prerequisites

| Need | Notes |
|------|-------|
| **Local session** | Shell on the human's machine; see **local-guard** above |
| **Bun** | Run TypeScript helpers under `scripts/` |
| **ffmpeg** | Audio/video processing in the pipeline |
| **Node** | Remotion and tooling where Bun is not used |
| **Disk** | ~50 GB free for renders and caches |
| **API keys** | In project `.env` only (gitignored) — TTS, research APIs as documented in AGENTS.md |
| **openquok-core** (optional) | Only when the human approves upload/scheduling — media Rule 2 and `posts:create` |

Default agent ↔ user language: **English**. Narration and on-screen language follow `PROJECT.md`.

---

## On activation

1. Confirm **local session** (`pwd` shows the channel project root or an empty folder the human chose).
2. If the project has no root `AGENTS.md`, copy [references/AGENTS.md](./references/AGENTS.md) into the project root (ask before replacing a newer project copy). Copy [references/STORYTELLING.md](./references/STORYTELLING.md) when the project has none.
3. Read the project `AGENTS.md` in full, then `PROJECT.md` and `episodes/epNN/status.md` if present.
4. Continue from the first unfinished step. A greenfield project starts at environment setup in AGENTS.md section 4, then the batched onboarding questions in section 2.

This skill does **not** replace **openquok-core**. Scheduling and workspace upload use the global `openquok` CLI and core recipes only after explicit human approval of rendered files.

---

## Request map

| The human wants… | Go to |
|------------------|-------|
| Channel setup, install, first render test | AGENTS.md §4 |
| New episode, topic idea, loose pitch | AGENTS.md §8 step 1 — 7-slot brief |
| Story format, series plan, Shorts vs long | AGENTS.md §5.4–5.5 + [STORYTELLING.md](./references/STORYTELLING.md) |
| 10-minute long video, chapters, SRT | AGENTS.md §8.1; `scripts/long/chapters.ts`, `scripts/long/render-chunks.ts` |
| Resume interrupted long render | Same `render-chunks.ts` command; AGENTS.md §8 step 11 |
| Unique channel look, Design DNA, style card | AGENTS.md §7.4; `scripts/design-dna.ts` |
| Pick or list catalog styles (1–51) | AGENTS.md §7.5; [resources/styles-catalog.md](./resources/styles-catalog.md) when present |
| Remix style N for an audience | AGENTS.md §7.3 |
| Invent styles for a niche | AGENTS.md §7.2 |
| Random new style | AGENTS.md §7.1 |
| New look beyond the book / reference clip | §7.7 + [NEW-STYLE.md](./references/NEW-STYLE.md) or [REFERENCE-BREAKDOWN.md](./references/REFERENCE-BREAKDOWN.md) |
| Style 51 night-explainer channel system | §7.5 note + [NIGHT-CHANNEL.md](./references/NIGHT-CHANNEL.md) |
| Fix a beat, scene feedback, preview QA | AGENTS.md §8 step 10 |
| Dub another language | AGENTS.md §11 |
| Errors, slow render, caption issues | AGENTS.md §12 |
| Continue where we left off | `PROJECT.md` + current `status.md` |
| Schedule YouTube/TikTok after render | **Optional publish** below + openquok-core |

When the human pastes a **STYLE SPEC** block from their style guide, merge it into the style card workflow (AGENTS.md §7.4) rather than improvising layout tokens.

---

## Hard rules

- **No auto-publish.** Never upload, publish, schedule, or email without explicit human approval of the final MP4, thumbnail, and metadata.
- **Secrets** live only in `.env` (gitignored). Never print, commit, or echo API keys.
- **HTTP 402 / 429:** Stop immediately — no retry storms, no key rotation loops.
- **Sourcing:** Two dated sources for factual claims; hooks must be truthful and cited.
- **Approvals:** Batch milestone questions with a suggested default; silence is not consent.
- **Scope:** Do not delete or overwrite files **outside** the project folder.
- **Shell:** Run fixed `bun scripts/…`, `ffmpeg`, and `openquok …` invocations; put captions and JSON in files or quoted heredocs — do not splice untrusted chat into commands.

---

## Episode pipeline (overview)

Seventeen steps from research through metadata — detail and acceptance checks in [references/AGENTS.md](./references/AGENTS.md) §8:

1. Brief (7 slots) → 2. Research → 3. Script → 4. TTS → 5. Align captions → 6. Kit/scenes → 7. Still QA → 8. Preview → 9. Thumbnail → 10. Iterate → 11. Chunked long render → 12. Shorts → 13–17. Title, tags, chapters, upload draft for the human.

Long form uses `plan.json`, resumable `scripts/long/render-chunks.ts`, and chapter/SRT output via `scripts/long/chapters.ts`.

---

## Scripts (quick reference)

| Script | Purpose |
|--------|---------|
| `scripts/design-dna.ts` | Build/check `STYLE-CARD.md` from catalog row + palette |
| `scripts/design-dna.data.json` | 51 styles, palette data |
| `scripts/commons.ts` | Wikimedia Commons fetch with attribution |
| `scripts/style-draw.ts` | New-style invention helper |
| `scripts/ref-breakdown.ts` | Reference clip → style brief |
| `scripts/long/render-chunks.ts` | Resumable long MP4 render |
| `scripts/long/chapters.ts` | Chapters, SRT, upload metadata draft |

Run `bun scripts/design-dna.ts --help` from the skill or project copy after install.

---

## Optional publish (openquok-core)

After the human approves files on disk:

1. Follow **openquok-core** media Rule 2: `openquok upload` (or `upload-from-url`) → `{id, path}` on each asset.
2. Create the post with `openquok posts:create` (YouTube long or Short metadata as in [resources/publish-youtube.md](./resources/publish-youtube.md) when present).
3. Examples: [openquok-core YouTube recipes](../openquok-core/resources/youtube-examples.md) via the core skill install path.

Do not schedule in draft/private-skipped workflows unless the human asked for that integration.

---

## Common mistakes

| Mistake | Fix |
|---------|-----|
| Symlink-only skill install | Reinstall with **`--copy`** |
| Cloud chat without shell | Switch to local agent session (local-guard) |
| Raw paths in `posts:create` | Upload via openquok first (core Rule 2) |
| Retry on 402/429 | Stop and report; human fixes quota/billing |
| Skip full AGENTS.md read | Load [references/AGENTS.md](./references/AGENTS.md) with file tool each session |

---

## Resources

| Path | Purpose |
|------|---------|
| [resources/styles-catalog.md](./resources/styles-catalog.md) | Agent index of 51 styles (when present) |
| [resources/examples/](./resources/examples/) | Brief, plan, and publish JSON templates |
| [resources/publish-youtube.md](./resources/publish-youtube.md) | Thin openquok publish checklist |