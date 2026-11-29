---
title: openquok-documentary-animation-documentary-studio
description: Run a faceless YouTube channel with Remotion on your machine. Pick one of 51 looks, lock a unique style card, then research, script, render, and upload when you approve.
order: 3
lastUpdated: 2026-11-29
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

You use <Badge text="openquok-documentary-animation-documentary-studio" variant="default" /> to make animated explainer or documentary videos on **your computer**. An agent runs the steps. **You** approve every upload.

The usual order:

1. Pick a **catalog style** (for example style 1, flat-vector science).
2. Run **Design DNA** to create <Badge text="STYLE-CARD.md" variant="path" /> (colours, fonts, motion).
3. Research, script, voice, and **Remotion** render.
4. Upload yourself. Use <Badge text="openquok-core" variant="default" /> only if you want to schedule through OpenQuok later.

You need Bun, ffmpeg, Node, and about 50 GB of free disk. You do not need OpenQuok for research or renders.

| Property | Value |
| --- | --- |
| Skill name | <Badge text="openquok-documentary-animation-documentary-studio" variant="default" /> |
| Runs on | Your machine (local agent session) |
| Source | <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-documentary-animation-documentary-studio/SKILL.md"><Badge text="agent/skills/openquok-documentary-animation-documentary-studio/" variant="path" /></DocsExternalLink> |
| Hub listing | <a href="/creators/openquok/building-blocks/openquok-documentary-animation-documentary-studio">OpenQuok Documentary Animation Studio</a> |

<Callout type="note" title="Local agent required">
<p>The agent must run shell commands in your channel project folder. A browser-only chat without a project path cannot install scripts or render video.</p>
</Callout>

## Example: start with style 1

The repo ships small JSON **style packs**. Each pack ties one catalog row to a sample channel, niche, and Design DNA command.

Open the full file on GitHub: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-documentary-animation-documentary-studio/resources/examples/style-pack-s01.json"><Badge text="style-pack-s01.json" variant="path" /></DocsExternalLink>.

```json
{
  "catalogKey": "s01",
  "bookNumber": 1,
  "nameEn": "Flat-Vector Science Explainer",
  "designDna": {
    "exampleChannel": "Orbit Basics",
    "exampleNiche": "space science for curious adults",
    "command": "bun <skill-folder>/scripts/design-dna.ts \"Orbit Basics\" \"space science for curious adults\" --style 1"
  },
  "recommendedFormats": [2, 6, 8]
}
```

| Field | Meaning |
| --- | --- |
| <Badge text="catalogKey" variant="param" /> | Stable id for the look. Book 1 → <Badge text="s01" variant="default" />. Book <Badge text="N" variant="param" /> → <Badge text="sNN" variant="default" /> (same number). |
| <Badge text="bookNumber" variant="param" /> | Page number in the 51-style book. Matches the catalog key digit. |
| <Badge text="designDna.command" variant="param" /> | Command your agent runs from the Remotion project root. Replace <Badge text="&lt;skill-folder&gt;" variant="param" /> with the copied skill path. |
| <Badge text="recommendedFormats" variant="param" /> | Story formats from AGENTS §5.4 (not the style number). |

<Callout type="tip" title="One brief per episode">
<p>Paste <strong>one</strong> filled-in brief in plain language, then the <strong>STYLE SPEC</strong> block for your book style (from your 51-style guide). The agent turns that into <Badge text="brief.md" variant="path" />, confirms with you, then researches. Use the terminal commands below only for Design DNA or when you run shells yourself.</p>
</Callout>

Work in your **channel project folder** after you install the skill with **Copy**.

### First time in the project

> Read AGENTS.md in full, then set up the environment. When you send defaults for niche and style, I will reply ok or change them once.

### New episode (fill in brackets, one message)

Copy the **episode brief** from your 51-style book page for any style **N**. The agent echoes the full brief and waits for your **OK** before research (same as the book’s “send the full brief back for confirmation” line).

**Generic template** (any book style **N**):

> Topic and angle: [your story] Most people think [ ] but the truth is [ ] (niche hints that fit this style: [e.g. science, space, what-if])
> Story format and length: [Format **2** Why / **6** What-if / …] Length [long **8:30–12 min** + **3** Shorts **45–60 s** / Short only **45–60 s**]
> Narrator and voice: [locked channel voice] or tell [ ] tone [ ] language [ ]
> Look, lead, and host: Style **[N]** ([catalog name]) Run Design DNA for [channel name]. Lead [mascot / object / none]
> Main picture for the episode: [central visual in this style] era or setting [ ] mood [ ]
> Signature shots: [2–3 beats every **20–40 s**] on the words [ ]
> Off-limits: Do not reuse the book sample clip’s script, visuals, or title. [what this channel avoids]
>
> Append the **STYLE SPEC** block for style **[N]** from your book page. **Send the full brief back for my OK before you research.**

**Filled example** — style **1** (Flat-Vector Science Explainer), from the book’s style **1** page:

> Topic and angle: Why doesn’t the Moon fall into Earth? Most people think gravity only pulls “down,” but orbit is continuous sideways fall with enough speed to miss the ground.
> Story format and length: Format **2** (Why). One long **10 min** **16:9** plus **3** Shorts **50 s** **9:16** cut from signature beats.
> Narrator and voice: Calm, second person. English TTS. Warm, no hype.
> Look, lead, and host: Style **1** Flat-Vector Science Explainer. Design DNA locked for **Orbit Basics**. Dot-eyed guide mascot appears only on chapter opens.
> Main picture for the episode: Layered Earth–Moon scale strip with one tangent vector highlighted; mood curious, not cartoon chaos.
> Signature shots: (1) Moon scale next to Earth at the hook word **“fall”**; (2) tangent arrow at **“sideways”**; (3) closing loop back to the opening orbit glyph.
> Off-limits: No book-demo title (“The Animal That Survived Space…”). No unsourced numbers in the hook.
>
> Append the **STYLE SPEC — style 1** block below. **Send the full brief back for my OK before you research.**

Other book styles use the same slots; change the style number, main picture, signature shots, and STYLE SPEC. For Iceberg (style **8**), swap the example row and use <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-documentary-animation-documentary-studio/resources/examples/style-pack-s08.json"><Badge text="style-pack-s08.json" variant="path" /></DocsExternalLink>.

### Resume a project

> Read PROJECT.md and the latest episode status.md, then continue the next unchecked pipeline step.

### STYLE SPEC — style 1 (Flat-Vector Science Explainer)

Paste this block **verbatim** after your brief for book style **1** (same body as the 51-style book **s01** style block). After Design DNA, fonts may shift to your <Badge text="STYLE-CARD.md" variant="path" /> pair (e.g. Nunito / Baloo 2) while keeping palette and motion rules.

```text
STYLE SPEC: Follow this look strictly
- Background. Deep vertical gradient (#0B1D3A → #1B2A6B) with a soft radial glow behind
  the subject. Biology scenes use teal (#0E5E6F → #0A3D4A); space scenes add seeded star specks.
- Palette. Saturated flat fills, no outlines: orange #FF7A45, pink #FF4F81, yellow #FFD23F, cyan
  #3EC1D3, mint #7AE582.
  - Shading uses two tones: a shadow of the same hue at −12% lightness, plus a 4 px lighter rim on
  the top edge.
- Shapes. Everything is built from circles, rounded rects (corner radius 24) and bezier blobs.
  Creatures and objects are geometric mascots with dot eyes that blink every 3–5 s.
- Composition. One centred subject plus 2–3 parallax layers (background ×0.3, middle ×0.6,
  foreground ×1.0) that always drift at 2–6 px/s, so a frame is never fully static.
- Motion.
  - Every object has a secondary loop, e.g. a ±6 px sine bob over 2 s.
  - Entrances spring in from scale 0 to 1 (Remotion spring, damping ≈ 12, mass ≈ 0.6) with a 2–4
  frame stagger between siblings.
  - Exits scale to 0.9 while fading out over 8 frames.
- Transitions. Either a camera push-in (scale 1 → 1.15 over 20 frames) into a detail, or a match-
  cut through a shape morph (e.g. circle → cell → planet, using flubber path interpolation).
- Type. Minimal. Rounded bold sans (Nunito / Baloo 2) for labels; numbers big and isolated.
```

Other styles: paste the full **STYLE SPEC** from that style’s book page when you change the catalog number.

### Commands (when you run the terminal)

`<skill-folder>` is where Copy installed the skill (host-dependent). `--style 1` and `--style s01` are the same style.

**A — channel project root, skill copied next to the project (typical)**

```bash
bun <skill-folder>/scripts/design-dna.ts "Orbit Basics" "space science for curious adults" --style 1
bun <skill-folder>/scripts/design-dna.ts --check STYLE-CARD.md
```

**B — one line, book number or catalog key**

```bash
bun <skill-folder>/scripts/design-dna.ts "Orbit Basics" "space science for curious adults" --style s01
```

**C — OpenQuok monorepo checkout (docs / development only)**

```bash
bun agent/skills/openquok-documentary-animation-documentary-studio/scripts/design-dna.ts "Orbit Basics" "space science for curious adults" --style 1
bun agent/skills/openquok-documentary-animation-documentary-studio/scripts/design-dna.ts --check STYLE-CARD.md
```

The script writes <Badge text="STYLE-CARD.md" variant="path" /> in the current working directory. The check must print `OK` before episode work.

More packs: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/tree/main/agent/skills/openquok-documentary-animation-documentary-studio/resources/examples"><Badge text="resources/examples/" variant="path" /></DocsExternalLink> (<Badge text="style-pack-s08.json" variant="path" /> Iceberg, <Badge text="style-pack-s34.json" variant="path" /> Claymation, <Badge text="style-pack-s51.json" variant="path" /> Night Explainer).

## Install

Scripts must be **real files**, not symlinks only:

```bash
npx skills add https://github.com/Ratimon/openquok-monorepo/tree/main/agent --skill openquok-documentary-animation-documentary-studio --copy -y
```

Use project scope and **Copy** in interactive installers.

## Where to run

| Host | What you do |
| --- | --- |
| **Cursor** | Copy install. Open a local Agent on the project. Read full <Badge text="references/AGENTS.md" variant="path" /> each session if the host truncates skill text. |
| **Claude Code** | Copy install. Copy <Badge text="AGENTS.md" variant="path" /> into the project root on first run. |
| **Codex, OpenClaw, Hermes** | Copy install. Follow <a href="/docs/agent-setup-guides">Agent setup guides</a>. |

## Prerequisites

| Need | Why |
| --- | --- |
| Bun | Runs <Badge text="scripts/design-dna.ts" variant="path" /> and other helpers |
| ffmpeg | Audio and video |
| Node | Remotion |
| ~50 GB disk | Renders and caches |
| API keys in <Badge text=".env" variant="path" /> | TTS and research (see skill <Badge text="AGENTS.md" variant="path" />) |
| <Badge text="openquok-core" variant="default" /> (optional) | Schedule after you approve files |

```bash
bun --version
ffmpeg -version
```

## Pick a look and lock it

The skill lists **51 styles**. Book number and catalog key always match (style **8** = <Badge text="s08" variant="default" />, style **34** = Claymation = <Badge text="s34" variant="default" />). Tell the agent a **book number** or pass <Badge text="--style N" variant="param" /> / <Badge text="--style sNN" variant="param" />. Design DNA then picks palette, fonts, captions, texture, motion, and a signature move from your **channel name + niche**.

Machine-readable copy of this table: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-documentary-animation-documentary-studio/resources/styles-catalog.md"><Badge text="styles-catalog.md" variant="path" /></DocsExternalLink>. Full look specs live in the style book and AGENTS §7.5.

### Catalog styles (1–51)

| # | Key | Name | Good for |
| ---: | --- | --- | --- |
| 1 | s01 | Flat-Vector Science Explainer | science, space, animals, the human body, what-if questions |
| 2 | s02 | Animated Campaign Map | war, battles, sieges, history with troop movements |
| 3 | s03 | Countryballs | international relations, geopolitics with a humorous tone |
| 4 | s04 | Stick-Figure Comedy History | comedic history, real events that sound unbelievable |
| 5 | s05 | Whiteboard Doodle | psychology, study techniques, finance, self-improvement |
| 6 | s06 | Paper-Texture Documentary Map | places, history on maps, geopolitics, documentary tone |
| 7 | s07 | Chat / Text-Message Story | dramatic events with dialogue, crises told through people on the scene |
| 8 | s08 | Iceberg Tiers | dives from common knowledge toward obscure facts; works for almost any topic |
| 9 | s09 | Word-by-Word Kinetic Captions | short facts, word origins, famous phrases, concise explainers |
| 10 | s10 | Business-Story Infographic | business and brands, company growth, timelines, numbers |
| 11 | s11 | Manim-Style Math | math, logic puzzles, probability, visual proofs |
| 12 | s12 | Evidence-Board Mystery | unsolved mysteries, cold cases, investigations |
| 13 | s13 | Family Tree / Dynasty Chart | families, royal houses, lineages, who married whom |
| 14 | s14 | Storybook Fable (+ shadow-puppet) | folk tales, moral stories, children and family content |
| 15 | s15 | Webtoon Vertical Scroll / Motion Comic | heartwarming true stories, animals, friendship, loyalty |
| 16 | s16 | Bar-Chart Race / Data Race | rankings over time, economic comparisons, data-driven narratives |
| 17 | s17 | Scale & Number Zoom | big numbers, size comparisons, budgets, distances |
| 18 | s18 | Calm Sleep-Story Ambient | bedtime stories, space, nature, slow-paced narration |
| 19 | s19 | Every X Explained Icon Grid | complete sets, every item in a category, letters, types of things |
| 20 | s20 | Analog Broadcast / Signal Intrusion | creepy mysteries, media and technology history |
| 21 | s21 | Explainer Collage: Cut-out Archive | history with real photos, strange but true events, sports figures |
| 22 | s22 | Explainer Collage: Highlighted Dossier | document-driven stories: letters, cases, contracts, line-by-line news |
| 23 | s23 | Explainer Collage: Grain Type Essay | strange history, disasters, famous cases, few photos but strong numbers |
| 24 | s24 | Explainer Collage: Riso Data Print | everyday numbers: environment, food, size comparisons with headline figures |
| 25 | s25 | Explainer Collage: Contact Sheet & Loupe | famous photo backstories, who shot what, picking one image from many |
| 26 | s26 | Explainer Collage: Annotated Photo & Map Snippets | geography, history, engineering, news with real photos or maps |
| 27 | s27 | Mechanism Cutaway with Flow Arrows | how things work: household objects, engines, devices, the body |
| 28 | s28 | Mural Story Wall | legends, folk tales, customs, literature, multi-scene historical stories |
| 29 | s29 | Screen-Recording Tutorial (code-drawn) | app or web how-tos, online safety, computer tips |
| 30 | s30 | Annotated Line-Chart Story | numbers over time: prices, population, temperature, sports, long-run science |
| 31 | s31 | Spinning Newspaper Timeline | chronological stories, plot twists, historical events, gradual change |
| 32 | s32 | Museum Vitrine & Object Label | single-object stories: artifacts, inventions, fossils, collectibles |
| 33 | s33 | Pop-Art Comic Page | scandals, famous cases, odd exploits, biographies with sharp turns |
| 34 | s34 | Claymation Look | animals, nature, the body, approachable science for all ages |
| 35 | s35 | Duotone Silhouette Multiplane | nature, volcanoes, sea, travel, coastal history, sound and waves |
| 36 | s36 | Isometric Diorama | fixed places, transport, logistics, construction, cities, factories |
| 37 | s37 | Silent Newsreel & Intertitles | history, invention origins, legends, events ca. 1880–1930 |
| 38 | s38 | Neon Lightboard | science, math, mechanisms, why questions with simple diagrams |
| 39 | s39 | Swiss Grid Type Poster | words, numbers, years, names, symbols, design history, everyday origins |
| 40 | s40 | Then / Now Split Slider | same place across eras: streets, buildings, tools, lifestyles |
| 41 | s41 | Receipt Paper Trail | prices, costs, legendary numbers, trade history, one-document stories |
| 42 | s42 | Pixel RPG History | journeys, exploration, war, quests with losses and countable survivors |
| 43 | s43 | Metro-Line Timeline | biographies, careers, company histories, converging threads |
| 44 | s44 | Stained-Glass Story | history, astronomy, legends with records, symbol-rich tales |
| 45 | s45 | Embroidered Linen | history, myth, craft, textiles, folk stories, handmade warmth |
| 46 | s46 | Board-Game Story | game history, simple economics, processes, short timelines |
| 47 | s47 | Linocut Relief Print | history, natural hazards, myth, folktales, old books and inventions |
| 48 | s48 | Quiz-Show Stage | general knowledge split into 3–7 short questions |
| 49 | s49 | Film Noir | crimes, heists, historical puzzles, spy stories, twist endings |
| 50 | s50 | Origami Fold | folding and shape change in science, engineering, design, family tales |
| 51 | s51 | Night Explainer | everyday science, economy through objects, home-safety myths, travel, energy |

<Callout type="note" title="Styles 21–26 (collage)">
<p>These styles use Wikimedia Commons photos with on-screen credits. The agent runs <Badge text="scripts/commons.ts" variant="path" /> and writes <Badge text="ATTRIBUTION.md" variant="path" /> per episode (AGENTS §7.6).</p>
</Callout>

<Callout type="note" title="Style 51 (Night Explainer)">
<p>Includes a channel starter template in <Badge text="references/NIGHT-CHANNEL.md" variant="path" /> (cover system and example topics). Example pack: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-documentary-animation-documentary-studio/resources/examples/style-pack-s51.json"><Badge text="style-pack-s51.json" variant="path" /></DocsExternalLink>.</p>
</Callout>

<Steps
	howToName="Lock a catalog style"
	howToDescription="Choose a style, generate STYLE-CARD.md, validate it, then wire the Remotion kit before episode 1."
>

### Choose a row

Use a style pack JSON, or pick a row in the catalog. Pass <Badge text="--style" variant="param" /> as a book number or key (for example <Badge text="--style 1" variant="default" /> or <Badge text="--style s01" variant="default" />).

### Run Design DNA

```bash
bun <skill-folder>/scripts/design-dna.ts "Your Channel Name" "niche in English" --style 8
```

### Check the card

```bash
bun <skill-folder>/scripts/design-dna.ts --check STYLE-CARD.md
```

Fix or re-run if the check fails. Re-check after you edit the card.

### Paste STYLE SPEC and wire the kit

The human pastes the **STYLE SPEC** for that book page (layout, beats, captions). The agent keeps timing from the book and applies colours and fonts from the card. See AGENTS §5.3 and §7.4.

</Steps>

## Episode pipeline

Full playbook: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-documentary-animation-documentary-studio/references/AGENTS.md"><Badge text="references/AGENTS.md" variant="path" /></DocsExternalLink>.

<Steps
	howToName="One episode"
	howToDescription="Brief through metadata; optional OpenQuok scheduling only after you approve files."
>

### Brief

Copy <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-documentary-animation-documentary-studio/resources/examples/brief-7-slot-default.json"><Badge text="brief-7-slot-default.json" variant="path" /></DocsExternalLink> into your episode folder. Use two dated sources for facts.

### Lock the look

Finish Design DNA before scenes.

### Script, voice, scenes

Script, TTS, Remotion scenes, preview QA (AGENTS §8).

### Render

Chunked long render; Shorts and thumbnail. **Do not auto-upload.**

### Publish (optional)

Use <Badge text="openquok upload" variant="default" /> then <Badge text="posts:create" variant="default" /> per <a href="/docs/cli-examples/youtube">YouTube CLI examples</a>.

</Steps>

## Main scripts

| Script | Purpose |
| --- | --- |
| <Badge text="scripts/design-dna.ts" variant="path" /> | Create or check <Badge text="STYLE-CARD.md" variant="path" /> |
| <Badge text="scripts/design-dna.data.json" variant="path" /> | Style and palette data |
| <Badge text="scripts/long/render-chunks.ts" variant="path" /> | Long MP4 render |
| <Badge text="scripts/long/chapters.ts" variant="path" /> | Chapters and metadata |
| <Badge text="scripts/ref-breakdown.ts" variant="path" /> | Reference clip → brief |

## Rules

| Rule | Detail |
| --- | --- |
| No auto-publish | You approve MP4, thumbnail, and metadata first |
| Secrets | Keep keys in <Badge text=".env" variant="path" /> only |
| Media Rule 2 | Upload with openquok before <Badge text="posts:create" variant="default" /> |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Symlink-only install | Reinstall with <Badge text="--copy" variant="param" /> |
| Cloud chat only | Use a local agent on the project folder |
| Wrong hub URL | Use `/creators/openquok/building-blocks/openquok-documentary-animation-documentary-studio` |
| Skip <Badge text="AGENTS.md" variant="path" /> | Load the full file each session |

## Related

<CardGrid>
<LinkCard title="Other skills overview" description="How sibling skills relate to openquok-core" href="/docs/other-skills" />
<LinkCard title="Introduction to OpenQuok CLI" description="Install openquok-core when you want to schedule" href="/docs/getting-started-for-cli" />
<LinkCard title="CLI Examples — YouTube" description="Metadata for posts:create" href="/docs/cli-examples/youtube" />
<LinkCard title="Media Upload" description="Upload before posts:create" href="/docs/cli-usages/media-upload" />
<LinkCard title="Agent Setup Guides" description="Cursor, Claude Code, OpenClaw, Hermes" href="/docs/agent-setup-guides" />
<LinkCard title="All skill examples (GitHub)" description="Style packs, briefs, publish JSON" href="https://github.com/Ratimon/openquok-monorepo/tree/main/agent/skills/openquok-documentary-animation-documentary-studio/resources/examples" />
<LinkCard title="Extensions Hub listing" description="OpenQuok Documentary Animation Studio" href="/creators/openquok/building-blocks/openquok-documentary-animation-documentary-studio" />
</CardGrid>