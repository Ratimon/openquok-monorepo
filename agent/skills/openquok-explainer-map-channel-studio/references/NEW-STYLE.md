# NEW-STYLE.md: new map identities beyond the 56-style catalog

Written for the AI agent. Messages to the human use plain language in their language (English by default). No em dashes.

The 56 catalog styles are a starting point. This workflow gives the channel a look that is **not** in the catalog: a seeded draw of 3 new directions + 1 wildcard, stills of each, honest self-scoring, the human picks, and the pick is locked as the channel's style card. Design DNA (AGENTS.md section 14.0) is still how you uniquify one catalog style; this file is for "something new".

## 1. When

- The human says: **"design a new look"**, **"new map style"**, **"something fresh, not from the style guide"**, **"random new style"**, or picks the "new directions" answer of the look question in AGENTS.md section 2.
- After a reference breakdown (`REFERENCE-BREAKDOWN.md`, "break down this clip"): its rules feed step 3.
- Files: `channel/new-style/` (directions.json, briefs.md, sheets, scores.md). `<skill>` below = this skill folder (for example `agent/skills/openquok-explainer-map-channel-studio/` after Copy install).

## 2. Inputs (one batched message, defaults preselected)

Channel name, niche, audience (age, what they already know). Optional: a reference breakdown, looks they dislike.
Read `channel/identity.md` and `channel/styles-log.md` if they exist. Do not ask for anything already in `PROJECT.md`.

## 3. Draw 4 directions (script, about 2k tokens of output)

From the project root:

```
bun <skill>/scripts/style-draw.ts --book map --channel "<channel name>" --niche "<niche>" --out channel/new-style/directions.json
```

If `scripts/` was copied to `tools/` in the project, run `bun tools/style-draw.ts ...`. The script reads catalog style data from `scripts/design-dna.data.json`; `"bookData": "catalogue-only"` means it compared approaches only.

- **Seed**: channel name + the current time, so two channels with the same niche never get the same 4. The output's `rerun` line repeats a draw exactly (`--seed`). Never pass a seed for a first draw.
- **8 axes** per direction: rendering approach (`approach.do` = how to build it in this skill's map kit), palette logic (with exact hex roles and ink contrast), type pair, layout grid, motion language, narrator device, signature transition, caption system. `--list` prints every value.
- **D is the wildcard**: an approach the catalog has never used, from a different approach family than A to C, in the palette tone (dark, light, mid) the others use least.
- **Anti-sameness rules** (enforced by the script; re-check after any hand edit with `bun <skill>/scripts/style-draw.ts --check channel/new-style/directions.json`, which must print OK):
  - the 4 directions share no value on any axis, and their approaches come from 4 different families;
  - at least 2 of 4 (always D) use an approach that **none of the 56 catalog styles** uses (`newToBook: true`);
  - closeness score: same approach = 2 points, same approach family = 1, each other shared axis = 1. Two directions with 3 points are too close. Against the catalog: same approach + same palette logic or same headline font = 3 points = too close to that style. `closest` names the nearest catalog style and what they share;
  - palettes: ink on background at least 4.5:1; no orange accent on navy, no red fill with a yellow keyword (competitor signatures).
- A direction that cannot be made to work after the stills loop: `--from channel/new-style/directions.json --redraw B --out channel/new-style/directions.json` replaces only B, keeps the rest and every rule.

## 4. Brief each direction (`channel/new-style/briefs.md`, at most 12 lines each)

Name (2 to 4 words, not a catalog style name), one line on why it suits this niche and audience, then each axis made concrete for this channel: how overlays dress the basemap, the texture recipe, where captions sit, how the narrator device opens a clip, what the signature transition hides. You may refine inside an axis value; switching to another value means editing the JSON and re-running `--check`. If a reference breakdown exists, borrow its **structure and pacing numbers only** (hook length, beat cadence, turn at %, ending type); never its colours, characters, logo, header shapes, fonts, music or wording, and no direction may resemble the reference's look.

## 5. Stills loop (stills only, never a full render before the human picks)

Build one composition per direction in the map kit and render 6 panels at the main format (9:16 1080x1920 for Shorts-first channels, 16:9 1920x1080 for long-video channels), with real content from the channel's first idea, never lorem ipsum:

1. Hook frame 0: the hook caption readable on frame 0, the map already moving (globe spin or push-in).
2. Close-up of the signature token or mascot (line, texture and material).
3. Wide establishing shot in the direction's layout grid.
4. A caption beat in the caption system with a line that stresses the narration language's hard glyphs; for English use a line with narrow counters and descenders (e.g. "gypyj fg"); for Thai use stacked vowels and tone marks.
5. The signature transition caught at about 50 %.
6. The punch or thumbnail frame: a 3-word title, big.

Render at low priority (macOS/Linux: prefix `nice -n 19`; every OS: Remotion `--concurrency=2`; WebGL stills one job at a time), then tile each direction:

```
ffmpeg -y -i p1.png -i p2.png -i p3.png -i p4.png -i p5.png -i p6.png -filter_complex "[0][1][2][3][4][5]xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0,scale=1080:-2" channel/new-style/sheet-A.png
ffmpeg -y -i channel/new-style/sheet-A.png -i channel/new-style/sheet-B.png -i channel/new-style/sheet-C.png -i channel/new-style/sheet-D.png -filter_complex "[0][1][2][3]hstack=inputs=4,scale=2400:-2" channel/new-style/contact.png
```

**Self-score** each sheet 1 to 5 (view it, plus a copy scaled to 360 px wide for item 1), in `channel/new-style/scores.md`:

| Item | 5 means |
|---|---|
| Thumbnail legibility | at 360 px wide the subject and the 3-word title read in one second |
| Typography | glyphs render correctly for the narration language; nothing clipped or floating, no tofu boxes; line-height 1.35 or more for complex scripts |
| Contrast | every text 4.5:1 or more against what is behind it (the palette's `contrast` covers ink on background only) |
| Distinctiveness | unlike the `closest` catalog style and unlike the other 3 at the 360 px squint |
| Fit | the approach carries meaning for this niche and audience; sustainable every week at normal render times |

Any item below 3: fix and re-render that direction; at most 2 revision rounds. Still below 3 after 2 rounds: redraw that direction once (`--redraw`), else present it with its honest score. Pre-select the highest total.

### Renderer (this skill)

| Build stills in | Notes |
|---|---|
| Map kit (SVG, d3-geo), satellite WebGL (section 7.4), `scripts/cinema3d/` (three.js, m49), `scripts/map-looks.frag.glsl` | The approach dresses the basemap and the overlays; map data honesty rules still apply. Cinema 3D and history kit stills only when the human agrees to render in those packages. |

## 6. Show the human (one message)

Send the 4 sheets, `contact.png` and this (filled in):

```
New map identities for channel <name>: 4 directions (D is the wildcard).
Every direction is seeded from your channel name and the current time, so it will not match another channel using the same skill. <n> direction(s) use a rendering approach that is not in the 56-style catalog.
A <name>: <approach> <tone> palette, fonts <head>/<body>, self-score <xx>/25
B ...
C ...
D (wildcard) ...
6-panel sheets: channel/new-style/sheet-A.png through sheet-D.png, overview contact.png
Reply with one letter, e.g. "B", or a mix, e.g. "B but D's palette". Reply "ok" = pick <highest score>.
```

A mix ("B but D's palette"): edit the JSON, run `--check` (a mix may break a rule; say which and offer the nearest legal mix), re-render that one sheet, show it once more.

## 7. Lock it: `STYLE-CARD-NEW.md` (project root)

Write: the chosen direction's JSON line, its name, palette roles with hex, fonts with weights, grid, motion rules, narrator device, signature transition (once per clip), caption spec, a do and don't list, the seed, the date and the sheet path. Apply it to the kit exactly where AGENTS.md "lock the look" (section 14.1) puts a card (palette, type, caption, shader grade). From now on this card replaces the Design DNA card: wherever AGENTS.md says "the card" or runs Design DNA `--check`, use `STYLE-CARD-NEW.md` and `style-draw.ts --check channel/new-style/directions.json`.
Record in `PROJECT.md`: look = NEW-STYLE direction <key>, seed, date. Log all 4 directions (name, approach, date, picked or not) in `channel/styles-log.md` so later draws are not repeats.

## 8. Guardrails

- Fonts: only Google Font pairs the script offers (SIL Open Font License, commercial use allowed; pick subsets that cover the narration language). Another font only when the human shows its licence allows commercial video use; record it in `PROJECT.md`.
- No AI-generated images and no copyrighted or trademarked characters, logos or brands, unless the human supplies the rights in writing (record where in `PROJECT.md`). Photos only from `scripts/commons.ts` or the human's own.
- Never copy a channel's look (palette, characters, mascot, logo, header shapes, fonts, wording), including reference clips. Follow section 15 and the channel bible's off-limits (faith, victims, politics, living people, regional sensitivity rules for Thai-facing channels).
- Keep the map stack (table above). Spend nothing on TTS or full renders until the human picks.