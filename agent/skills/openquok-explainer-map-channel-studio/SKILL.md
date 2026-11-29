---
name: openquok-explainer-map-channel-studio
description: >-
  Set up and run a faceless map explainer YouTube channel with Remotion: 56 catalog styles
  (m01–m44, m49–m60), Design DNA (skins, looks, mascots), open-data bake (OSM, DEM, GIBS),
  cinema 3D terrain, history kit, chunked long renders, Shorts, and upload metadata. Human
  uploads only; optional scheduling via openquok-core after explicit approval.
homepage: https://www.openquok.com/docs/other-skills/openquok-explainer-map-channel-studio
version: 1.0.0
license: MIT
compatibility: >-
  Requires Bun, ffmpeg, and Node on PATH for scripts under scripts/ (added in later skill updates).
  Nested cinema3d/ and history/ kits are their own Remotion packages. Install with Copy so scripts/
  are real files. openquok on PATH is optional until the publish phase; use openquok-core recipes
  when scheduling. Runs in Cursor, Codex, Claude Code, OpenClaw, or any agent that can run shell
  commands on the human's machine with internet access and ample disk (~50 GB+ with map bakes).
prerequisites:
  commands: [bun, ffmpeg, node]
metadata: {"openclaw":{"emoji":"🗺️","always":false,"requires":{"bins":["bun","ffmpeg","node"]},"homepage":"https://www.openquok.com/docs/other-skills/openquok-explainer-map-channel-studio"},"hermes":{"tags":["youtube","map","explainer","remotion","open-data"],"category":"content-creation","requires_toolsets":["terminal"]}}
---

<!-- SPDX-FileCopyrightText: 2026 Rati Montreewat -->
<!-- SPDX-License-Identifier: MIT -->

<!-- local-guard:start -->
> **First check, before anything else.** This skill runs shell commands on the **human's own computer** (Cursor, Codex, Claude Code, OpenClaw, or similar with a **local** workspace). If you cannot run commands on that machine (browser-only chat, remote sandbox with no project folder, or attachments-only context with no shell), stop here. Do not install, copy, or recreate project files elsewhere. Tell the human they need a **local agent session** tied to their project folder, then wait.
>
> **Verify:** Run `pwd` and list the working directory. You should see the human's project tree (e.g. `episodes/`, `PROJECT.md`, or the folder they chose for the channel). A generic cloud home with no selected project is not valid. If unsure, ask which app and whether the session is local before proceeding.
<!-- local-guard:end -->

# OpenQuok Explainer Map Channel Studio

Full playbook: [**references/AGENTS.md**](./references/AGENTS.md) (single source of truth for setup, folder layout, the map data pipeline, globe camera, kit, cinema 3D, history kit, the 56-style catalog, Design DNA, the episode pipeline, long-video chunked render, Shorts, QA, and troubleshooting). Load it with your file tool in full — some hosts truncate large auto-injected context.

Faceless **2D animation / documentary** (not maps) is the sibling skill [openquok-documentary-animation-documentary-studio](../openquok-documentary-animation-documentary-studio/SKILL.md). Keep each channel in its own project folder.

| Property | Value |
|----------|-------|
| **name** | openquok-explainer-map-channel-studio |
| **requires** | Bun, ffmpeg, Node; Remotion project on disk; optional **openquok-core** for publish |
| **allowed-tools** | Bash(bun:*), Bash(ffmpeg:*), Bash(node:*), Bash(openquok:*) when publishing |
| **sibling** | openquok-documentary-animation-documentary-studio (51 animation styles; this skill is maps) |

Satellite references (load on demand):

| File | Use when |
|------|----------|
| [references/STORYTELLING.md](./references/STORYTELLING.md) | Story structure, niche playbooks, hooks, Shorts vs long |
| [references/NEW-STYLE.md](./references/NEW-STYLE.md) | Invent a look beyond the 56-style catalog |
| [references/REFERENCE-BREAKDOWN.md](./references/REFERENCE-BREAKDOWN.md) | Break down a reference clip into a style brief |

Scripts ship under `scripts/` (Design DNA, map looks, Commons photos, long render helpers, nested `cinema3d/` and `history/` kits). Install must be **Copy** so those paths are real files.

---

## Install (Copy required)

```bash
npx skills add https://github.com/Ratimon/openquok-monorepo/tree/main/agent --skill openquok-explainer-map-channel-studio --copy -y
```

Use **Project** scope and **Copy** in interactive installers. Hermes URL-only installs omit `scripts/` and `references/` — copy the full skill folder instead.

Tooling setup (Bun, ffmpeg, fonts, Remotion, first globe render test): follow [references/AGENTS.md](./references/AGENTS.md) section 4 after the project folder exists.

---

## Prerequisites

| Need | Notes |
|------|-------|
| **Local session** | Shell on the human's machine; see **local-guard** above |
| **Bun** | Run TypeScript helpers under `scripts/` |
| **ffmpeg** | Audio/video processing in the pipeline |
| **Node** | Remotion and tooling where Bun is not used |
| **Disk** | ~50 GB+ free — map bakes, terrain tiles, GIBS, TTS cache, and renders grow under `data/raw` and `cache/` |
| **API keys** | In project `.env` only (gitignored) — TTS, research APIs as documented in AGENTS.md |
| **openquok-core** (optional) | Only when the human approves upload/scheduling — media Rule 2 and `posts:create` |

Default agent ↔ user language: **English**. Narration and on-screen language follow `PROJECT.md`. Thai-facing channels keep royal naming, era counters, and related rules as **documented** AGENTS.md guidance — not as a hardcoded language gate.

---

## On activation

1. Confirm **local session** (`pwd` shows the channel project root or an empty folder the human chose).
2. If the project has no root `AGENTS.md`, copy [references/AGENTS.md](./references/AGENTS.md) into the project root (ask before replacing a newer project copy). Copy [references/STORYTELLING.md](./references/STORYTELLING.md) when the project has none. Prefer a **dedicated map project folder** — do not overwrite a documentary-studio `AGENTS.md` in the same tree.
3. Read the project `AGENTS.md` in full, then `PROJECT.md` and `episodes/epNN/status.md` if present.
4. Continue from the first unfinished step. A greenfield project starts at environment setup in AGENTS.md section 4 (including the short globe render test), then the batched onboarding questions in section 2.
5. Before episode 1, lock the channel look with Design DNA (AGENTS.md §14.0): `bun scripts/design-dna.ts "<channel name>" "<niche>"` (path relative to this skill folder) writes `STYLE-CARD.md`; `--check STYLE-CARD.md` must print OK.

This skill does **not** replace **openquok-core**. Scheduling and workspace upload use the global `openquok` CLI and core recipes only after explicit human approval of rendered files.

---

## Request map

| The human wants… | Go to |
|------------------|-------|
| Channel setup, install, first globe render test | AGENTS.md §4 |
| New episode, topic idea, loose pitch | AGENTS.md §12 step 1 — 7-slot brief |
| Story format, series plan, Shorts vs long | AGENTS.md §9.3 + [STORYTELLING.md](./references/STORYTELLING.md) |
| 10-minute long video, chapters, SRT | AGENTS.md §12.1; `scripts/long/chapters.ts`, `scripts/long/render-chunks.ts` |
| Resume interrupted long render | Same `render-chunks.ts` command; AGENTS.md §12.1 |
| History long form, chapter cards, re-hooks, HUD | AGENTS.md §9.4 (m60 also §7.8) |
| Unique channel look, Design DNA, style card, map skins | AGENTS.md §14.0; `scripts/design-dna.ts`, `scripts/map-looks.frag.glsl` |
| Pick or list catalog styles (m01–m44, m49–m60) | AGENTS.md §8; [resources/styles-catalog.md](./resources/styles-catalog.md) when present |
| Add a river, relief, satellite, old borders, statistics | AGENTS.md §5 |
| Globe zoom, camera, fly to a country | AGENTS.md §6 |
| Calendar, distance, badges, tokens, fills, labels | AGENTS.md §7 |
| Style m49 cinematic 3D terrain | AGENTS.md §7.7 (`scripts/cinema3d/` — copy to the project's `m49/` folder) |
| History channel, styles m50–m60 | AGENTS.md §8 (history rows) and §7.8 (`scripts/history/` — copy to the project's `history/` folder) |
| Style m60 history HUD map | AGENTS.md §8 (m60), §7.8, §9.4 |
| A map scene or data layer no style has | AGENTS.md §12 step 5 (new scene check), then §7 |
| Invent a look beyond the catalog / reference clip | §14.9 + [NEW-STYLE.md](./references/NEW-STYLE.md) or [REFERENCE-BREAKDOWN.md](./references/REFERENCE-BREAKDOWN.md) |
| Real photos, Wikimedia Commons insert | AGENTS.md §14.7; `scripts/commons.ts` |
| Cover / thumbnail | AGENTS.md §14.8; `scripts/cover.ts` |
| Map honesty, approximate borders, fact-check | AGENTS.md §15 |
| Short from a long video, 16:9 vs 9:16 | AGENTS.md §16 |
| Fix a beat, scene feedback, preview QA | AGENTS.md §12 steps 9–10; QA §13 |
| Title, tags, chapters, upload kit | AGENTS.md §17 |
| Errors, slow render, black globe, caption issues | AGENTS.md §19 |
| Continue where we left off | `PROJECT.md` + current `status.md` |
| Schedule YouTube/TikTok after render | **Optional publish** below + openquok-core |

When the human pastes a **STYLE SPEC** block from their 56-style map style guide, merge it into the style card workflow (AGENTS.md §14.0 / §8) rather than improvising layout tokens. Do not look for a PDF in the repo — ask them to paste the block.

There is **no m45–m48** in the catalog (the table jumps m44 → m49).

---

## Hard rules

- **No auto-publish.** Never upload, publish, schedule, or email without explicit human approval of the final MP4, thumbnail, and metadata.
- **Secrets** live only in `.env` (gitignored). Never print, commit, or echo API keys.
- **HTTP 402 / 429:** Stop immediately — no retry storms, no key rotation loops.
- **Open data only.** Use licensed open map sources with on-screen and description credits (`DATA.md`). Never Google, Mapbox, or Esri imagery or tiles. Photos only from Wikimedia Commons via `scripts/commons.ts` (PD, CC0, CC BY, CC BY-SA), each with its credit line.
- **Map honesty:** Approximate lines and simulations are labelled on screen; two dated sources for every factual claim.
- **Approvals:** Batch milestone questions with a suggested default; silence is not consent.
- **Scope:** Do not delete or overwrite files **outside** the project folder.
- **Shell:** Run fixed `bun scripts/…`, `ffmpeg`, and `openquok …` invocations; put captions and JSON in files or quoted heredocs — do not splice untrusted chat into commands.

---

## Episode pipeline (overview)

Fourteen steps from research through the upload kit — detail and acceptance checks in [references/AGENTS.md](./references/AGENTS.md) §12:

1. Brief (7 slots) → 2. Research → 3. Script → 4. Data bake + `DATA.md` → 5. Scenes → 6. Still QA → 7. Voice → 8. Mix → 9. Preview → 10. Iterate → 11. Chunked long / final render → 12. Shorts from long → 13–14. Upload kit for the human.

Long form uses `plan.json`, resumable `scripts/long/render-chunks.ts`, and chapter/SRT output via `scripts/long/chapters.ts` (AGENTS.md §12.1). History styles also follow §9.4; m60 long form uses the history kit helper in §7.8.

---

## Scripts (quick reference)

| Script | Purpose |
|--------|---------|
| `scripts/design-dna.ts` | Build/check `STYLE-CARD.md` from catalog row + skins/looks |
| `scripts/design-dna.data.json` | Skins, looks, mascots, font pairs, satellite-family styles |
| `scripts/map-looks.frag.glsl` | Map look shaders used with Design DNA |
| `scripts/commons.ts` | Wikimedia Commons fetch with attribution |
| `scripts/cover.ts` | Thumbnail / cover stills |
| `scripts/style-draw.ts` | New-style invention helper |
| `scripts/ref-breakdown.ts` | Reference clip → style brief |
| `scripts/long/render-chunks.ts` | Resumable long MP4 render |
| `scripts/long/chapters.ts` | Chapters, SRT, upload metadata draft |
| `scripts/cinema3d/` | Nested Remotion + three.js kit for style **m49** (copy to project `m49/`) |
| `scripts/history/` | Nested Remotion kit for styles **m50–m60** (copy to project `history/`) |

Run `bun scripts/design-dna.ts --help` from the skill or project copy after install. Nested kits keep their own `package.json` — do not merge them into the channel root.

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
| Documentary and map `AGENTS.md` in one folder | Use a dedicated map project; do not overwrite the sibling studio playbook |
| Merge `cinema3d/` or `history/` into the channel `package.json` | Copy each kit to `m49/` or `history/` and run commands from that folder |
| Commercial map tiles (Google / Mapbox / Esri) | Open data + credits only (AGENTS.md §5, §15) |
| Raw paths in `posts:create` | Upload via openquok first (core Rule 2) |
| Retry on 402/429 | Stop and report; human fixes quota/billing |
| Skip full AGENTS.md read | Load [references/AGENTS.md](./references/AGENTS.md) with file tool each session |

---

## Resources

| Path | Purpose |
|------|---------|
| [resources/styles-catalog.md](./resources/styles-catalog.md) | Agent index of 56 styles + kit column (when present) |
| [resources/examples/](./resources/examples/) | Brief, plan, and publish JSON templates |
| [resources/publish-youtube.md](./resources/publish-youtube.md) | Thin openquok publish checklist |
