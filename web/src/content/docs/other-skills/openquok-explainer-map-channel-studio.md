---
title: openquok-explainer-map-channel-studio
description: Faceless map explainer studio on your machine — 56 Remotion map styles, open-data bakes, cinema 3D and history kits. Optional openquok-core to schedule after you approve.
order: 4
lastUpdated: 2026-11-29
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

You use <Badge text="openquok-explainer-map-channel-studio" variant="default" /> to run a **faceless map explainer** YouTube channel on **your computer**. An agent handles research, open-data bakes, Design DNA, Remotion renders, and metadata. **You** approve every upload.

Typical loop:

1. Pick a **catalog style** (for example style 2, marker on paper map).
2. Run **Design DNA** to create <Badge text="STYLE-CARD.md" variant="path" /> (skins, looks, mascots, fonts).
3. Bake map data, write <Badge text="DATA.md" variant="path" />, script, voice, render.
4. Upload yourself. Use <Badge text="openquok-core" variant="default" /> only if you want OpenQuok scheduling after approval.

Sibling skill <Badge text="openquok-documentary-animation-documentary-studio" variant="default" /> covers **non-map** animated explainers (51 styles). Keep each channel in its own project folder.

You need Bun, ffmpeg, Node, and about **50 GB+** free disk for terrain and satellite caches. You do not need OpenQuok for research or renders.

| Property | Value |
| --- | --- |
| Skill name | <Badge text="openquok-explainer-map-channel-studio" variant="default" /> |
| Runs on | Your machine (local agent session) |
| Source | <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/SKILL.md"><Badge text="agent/skills/openquok-explainer-map-channel-studio/" variant="path" /></DocsExternalLink> |
| Hub listing | <a href="/creators/openquok/building-blocks/openquok-explainer-map-channel-studio">OpenQuok Explainer Map Channel Studio</a> |

<Callout type="note" title="Local agent required">
<p>The agent must run shell commands in your channel project folder. A browser-only chat without a project path cannot install scripts, bake tiles, or render video.</p>
</Callout>

## Example: start with style 2 (paper marker)

Style packs tie one catalog row to a sample channel, kit, and Design DNA command.

Full file on GitHub: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples/style-pack-m02.json"><Badge text="style-pack-m02.json" variant="path" /></DocsExternalLink>.

```json
{
  "catalogKey": "m02",
  "bookNumber": 2,
  "nameEn": "Marker on Paper Map",
  "kit": "core",
  "designDna": {
    "exampleChannel": "Paper Pin Atlas",
    "exampleNiche": "geopolitics and chokepoint news",
    "command": "bun <skill-folder>/scripts/design-dna.ts \"Paper Pin Atlas\" \"geopolitics and chokepoint news\" --style 2"
  },
  "recommendedFormats": [1, 9]
}
```

| Field | Meaning |
| --- | --- |
| <Badge text="catalogKey" variant="param" /> | Stable id. Book 2 → <Badge text="m02" variant="default" />. Book <Badge text="N" variant="param" /> → <Badge text="mNN" variant="default" /> (same number). |
| <Badge text="kit" variant="param" /> | <Badge text="core" variant="default" />, <Badge text="satellite" variant="default" />, <Badge text="cinema3d" variant="default" />, or <Badge text="history" variant="default" /> — see kit routing below. |
| <Badge text="designDna.command" variant="param" /> | Replace <Badge text="&lt;skill-folder&gt;" variant="param" /> with your copied skill path. |

<Callout type="tip" title="One brief per episode">
<p>Paste <strong>one</strong> filled-in brief in plain language, then the <strong>STYLE SPEC</strong> block for your book style (from your 56-style map guide). The agent turns that into <Badge text="brief.md" variant="path" />, confirms with you, then researches. Use the terminal commands below only for Design DNA or when you run shells yourself.</p>
</Callout>

Work in your **channel project folder** after **Copy** install.

### First time in the project

> Read AGENTS.md in full, set up the environment, and run the short globe render test. When you send defaults for niche and style, I will reply or change them once.

### New episode (fill in brackets, one message)

Copy the **seven-slot** template from your 56-style book page for any style number. The agent should echo the full brief back and wait for your **OK** before research (same flow as the style book).

**Generic template** (any book style **N**):

> Topic and angle: [your place, route, or map question] Most people think [ ] but the truth is [ ]
> Story format: [Format **1–9** from AGENTS — e.g. **6** route journey or **5** compare-to-see]
> Length and voice: [Short **60–95 s** / long **8:30–12 min**] Aspect [**9:16** / **16:9** / both] Delivery [ ] Voice [ ] Language [ ] Sign-off [ ]
> Hero on the map: [place, route, or group the camera follows] Guide [channel mascot / none] Tokens [plane, ship, pin, …]
> Map look and data: Style **[N]** ([name from the catalog]) [default look / **locked STYLE-CARD**] Basemap [e.g. NASA GIBS Blue Marble, Natural Earth] Story data from [sources + years you will credit on screen]
> Money shot: [one frame viewers will remember] around [ ] seconds
> Off-limits: Do not reuse demo coordinates, script, or numbers from the book sample clip. [what this channel avoids]
>
> Append the **STYLE SPEC** block for style **[N]** from your book page. **Send the full brief back for my OK before you research.**

**Filled example** — style **30** (Satellite Distance + Clock), from the book’s “make it your story” block:

> Topic and angle: Bangkok to New York — most people think jets follow the straight line on a flat map, but the great-circle path is about **12,800 km** and scheduled flights often curve toward the Arctic (title angle: why the route bends north).
> Story format: Format **6** (route journey); Format **5** (comparison) works mid-clip if you contrast flight time vs driving.
> Length and voice: Short **75 s**, **9:16**, also cut **16:9** from the same scene keys. Calm, curious narration. English. No channel sign-off.
> Hero on the map: Great-circle arc Bangkok → New York. Guide: none. Tokens: **plane** on the mint dashed line.
> Map look and data: Style **30** (Satellite Distance + Clock). **Locked STYLE-CARD** after Design DNA. Basemap NASA Blue Marble via NASA GIBS; countries Natural Earth 10 m Admin 0. Distances: great-circle formula on screen; cruise speed stated explicitly (e.g. ~900 km/h) with source in credits.
> Money shot: Pull back so the full great circle through A and B shows **% of Earth’s circumference**, then one caption on how real airline routes differ from the straight globe line — around **~55 s**.
> Off-limits: Do not copy the book demo’s London/Bangkok km figures or demo script. No Mapbox/Google/Esri tiles.
>
> Append the **STYLE SPEC — style 30** block below. **Send the full brief back for my OK before you research.**

Style **2** (paper marker) and other rows use the same seven slots; only the style number, hero, money shot, and STYLE SPEC change. Example packs: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples/style-pack-m02.json"><Badge text="style-pack-m02.json" variant="path" /></DocsExternalLink>, <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples/style-pack-m04.json"><Badge text="style-pack-m04.json" variant="path" /></DocsExternalLink>, <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples/style-pack-m35.json"><Badge text="style-pack-m35.json" variant="path" /></DocsExternalLink>.

### Resume a project

> Read PROJECT.md and the latest episode status.md, then continue the next unchecked pipeline step.

### STYLE SPEC — style 30 (Satellite Distance + Clock)

Paste this block **verbatim** after your brief when you use book style **30** (same text as the 56-style book **m30** page). Run Design DNA first: swap **label and caption fonts** for the Latin pair on your <Badge text="STYLE-CARD.md" variant="path" />; keep layout, chips, tokens, and colours unless the card deliberately shifts them.

```text
STYLE SPEC: Satellite Distance + Clock
IDENTITY (Satellite Fact; make your own variant, never copy a channel)
- Basemap: NASA natural colour on an orthographic WebGL globe. World: Blue Marble Next Generation
  (500 m) from NASA GIBS WMS (BlueMarble_NextGeneration). Close-ups: Landsat Global WELD annual
  composite (30 m, Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual, TIME=1998/2000-12-01),
  transferred onto Blue Marble colour (ratio detail) to hide scene seams. Sea drawn by us from
  Terrain Tiles depth (ETOPO1/GEBCO): ramp #27716F (0 m) > #195566 (120 m) > #0F344B (2500 m), soft
  bathymetric hillshade, light coastal glow. Coast: GIBS OSM_Land_Mask, sharpened with SRTM.
  Bake each region once to a lon/lat JPEG; never Google/Mapbox/Esri imagery.
- Camera: keys {t, centre lon/lat, span = degrees of latitude across the short side}; log zoom;
  "fly" pulls back on long hops; a 0.3-0.5 s radial zoom blur on continent jumps only.
- Fills: violet #8B5CF6, cyan #22CBEE, rose #F0468E, lime #A6E03A at 30-55 % (ground shows through),
  3 px tinted outline drawn in + soft outer glow. No red fills, no white outlines.
- Labels: dark-glass chip rgba(7,11,16,.66) with a colour stripe; bold display from STYLE-CARD.
- Caption: one short line, dark-glass box at 72 % height (9:16); one keyword on a mint #6EF2D0 marker.
  Hook: two lines high on screen, visible on frame 0.
- Dates: graphite tear-off calendar, violet header, pages flip to the day, mint check badge. Reasons:
  violet hexagon badge + short label.
- Tokens (code-drawn stickers, white die-cut border, drop shadow): soldier (helmet + uniform =
  side colour), civilian, tank, ship, plane, missile, pin, flag; 80-110 px in a 1080 px frame.
- Impact: white flash + 2-3 rings, no fire, no gore. Credits small, bottom right.
PACING (80 s Reel; scale down for 25 s)
- Hook 0-3 s (why/paradox) > anchor place+date 3-8 > stakes number 8-15 > question again ~25 s >
  reasons 1-2-3 (~7 s each) > "but actually" turn ~50 s > payoff > recap with badges on the map >
  open last line that loops into the hook. New visual every 2.5-3.5 s; caption every 1.8-2.8 s.
FORMATS
- 9:16 first (caption above the app UI, calendar top-left); 16:9 same camera keys (span is on the
  short side), hook at the top, caption at 84 % height, credits on one line.
STORY
- [place A] to [place B]: km = great-circle distance (d3 geoDistance x 6371.0088); hours = km /
  [stated speed]. Show both assumptions on screen and in the credits.
- Mint dashed line drawn with the plane token at its head; km chip counts up at the midpoint; an
  analog clock in a top corner sweeps the hours; camera follows the line on the globe.
- End: the full great circle through A and B (dashed white) + "% of the way round the Earth";
  last caption says how real routes differ.
```

For any other catalog row, paste the **STYLE SPEC** from that style’s book page (not a shortened summary). Example packs for other numbers: style **2**, **4**, **35** JSON files linked above.

### Commands (when you run the terminal)

`<skill-folder>` is where Copy installed the skill. `--style 2` and `--style m02` are the same style.

**A — channel project root**

```bash
bun <skill-folder>/scripts/design-dna.ts "Paper Pin Atlas" "geopolitics and chokepoint news" --style 2
bun <skill-folder>/scripts/design-dna.ts --check STYLE-CARD.md
```

**B — OpenQuok monorepo checkout (docs / development)**

```bash
bun agent/skills/openquok-explainer-map-channel-studio/scripts/design-dna.ts "Paper Pin Atlas" "geopolitics and chokepoint news" --style 2
bun agent/skills/openquok-explainer-map-channel-studio/scripts/design-dna.ts --check STYLE-CARD.md
```

More packs: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/tree/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples"><Badge text="resources/examples/" variant="path" /></DocsExternalLink> (<Badge text="style-pack-m33.json" variant="path" />, <Badge text="style-pack-m44.json" variant="path" />, <Badge text="style-pack-m49.json" variant="path" />, <Badge text="style-pack-m51.json" variant="path" />, <Badge text="style-pack-m60.json" variant="path" />).

## Install

Scripts must be **real files**, not symlinks only:

```bash
npx skills add https://github.com/Ratimon/openquok-monorepo/tree/main/agent --skill openquok-explainer-map-channel-studio --copy -y
```

Use project scope and **Copy** in interactive installers.

## Where to run

| Host | What you do |
| --- | --- |
| **Cursor** | Copy install. Local Agent on the project. Read full <Badge text="references/AGENTS.md" variant="path" /> each session if the host truncates skill text. |
| **Claude Code** | Copy install. Copy <Badge text="AGENTS.md" variant="path" /> into the project root on first run (dedicated map folder — do not overwrite a documentary <Badge text="AGENTS.md" variant="path" />). |
| **Codex, OpenClaw, Hermes** | Copy install. Follow <a href="/docs/agent-setup-guides">Agent setup guides</a>. |

## Prerequisites

| Need | Why |
| --- | --- |
| Bun | <Badge text="scripts/design-dna.ts" variant="path" />, bakes, helpers |
| ffmpeg | Audio, video, some history tools |
| Node | Remotion |
| ~50 GB+ disk | Terrain tiles, GIBS, HydroSHEDS, TTS cache, renders |
| API keys in <Badge text=".env" variant="path" /> | TTS and research (see AGENTS) |
| <Badge text="openquok-core" variant="default" /> (optional) | Schedule after you approve files |

```bash
bun --version
ffmpeg -version
```

<Callout type="warning" title="Open data and credits">
<p>Use licensed open map sources only — no Google, Mapbox, or Esri tiles. Every episode writes <Badge text="DATA.md" variant="path" /> with bake sources and on-screen credits. Photos come from Wikimedia Commons via <Badge text="scripts/commons.ts" variant="path" /> with attribution lines (AGENTS §5, §15).</p>
</Callout>

## Pick a look and lock it

The skill lists **56 catalog styles** (book numbers **m01–m44**, then **m49–m60**; there is **no m45–m48**). Tell the agent a **book number** or pass <Badge text="--style N" variant="param" /> / <Badge text="--style mNN" variant="param" />. Design DNA picks skin, look, mascot, fonts, and motion from **channel name + niche**.

Machine-readable table: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/styles-catalog.md"><Badge text="styles-catalog.md" variant="path" /></DocsExternalLink>. Paste **STYLE SPEC** blocks from your private 56-style map style guide when wiring a look (not stored in this repo).

### Kit routing

| Kit | Keys | Where to work |
| --- | --- | --- |
| core | m01–m27 | Main Remotion project + <Badge text="scripts/style-draw.ts" variant="path" /> |
| satellite | m28–m44 | Same project; WebGL satellite looks (AGENTS §7.6) |
| cinema3d | m49 | <Badge text="scripts/cinema3d/" variant="path" /> — copy to project <Badge text="m49/" variant="path" /> |
| history | m50–m60 | <Badge text="scripts/history/" variant="path" /> — copy to project <Badge text="history/" variant="path" /> |

Do **not** merge nested kit <Badge text="package.json" variant="path" /> files into the channel root.

### Catalog styles (56 rows)

| # | Key | Name | Good for | Kit |
| ---: | --- | --- | --- | --- |
| 1 | m01 | 3D Relief Zoom | Mountains, plates, why this range is here | core |
| 2 | m02 | Marker on Paper Map | News explainers, chokepoints, investigations | core |
| 3 | m03 | Retro School Atlas | Regions and provinces, light general knowledge | core |
| 4 | m04 | Border Timelapse | Empires, wars, how the map changed over time | core |
| 5 | m05 | Battle Campaign Map | Battles, campaigns, ancient wars | core |
| 6 | m06 | Flat Vector Explainer | Trade routes, logistics, business news | core |
| 7 | m07 | Natural-Colour Relief | Deserts, rivers, civilisations on real relief | core |
| 8 | m08 | Parchment Explorer Map | Voyages, explorers, old routes | core |
| 9 | m09 | Nautical Blueprint Chart | Straits, navies, shipping | core |
| 10 | m10 | Neon Night Earth | Population, cities, development at night | core |
| 11 | m11 | Risograph Two-Colour Print | Rivers through countries, travel, design-minded audiences | core |
| 12 | m12 | Paper Cut-out Diorama | Floods, lowlands, family-friendly elevation stacks | core |
| 13 | m13 | Spinning Globe Arcs | Trade networks, ports, global connections | core |
| 14 | m14 | Glowing River Network | River basins, flow-order network art | core |
| 15 | m15 | Watercolour Wash | Nature documentaries, water, calm pacing | core |
| 16 | m16 | Data Choropleth | Statistics, economy, ranked country data | core |
| 17 | m17 | Isometric Terrain Blocks | Peaks, hiking, height infographics | core |
| 18 | m18 | Ink-on-Scroll | Silk Road, ancient trade, scroll unroll | core |
| 19 | m19 | Chalkboard Teacher Map | Lessons, exam prep, weather science | core |
| 20 | m20 | Minimal Swiss Typographic | Brands, clean European data | core |
| 21 | m21 | TV Weather Forecast Map | Seasons, storms, local weather (simulation-labelled) | core |
| 22 | m22 | Countries-That Colour Fill | Countries that… series, general knowledge | core |
| 23 | m23 | Flag-on-Country Map | Membership, join years, flag series | core |
| 24 | m24 | Ranking Map | Top-10 rankings, commodities | core |
| 25 | m25 | Guess-the-Country Map Quiz | Quizzes, kids, loopable Shorts | core |
| 26 | m26 | True-Size Drag | Size comparisons, Mercator myths | core |
| 27 | m27 | Label-on-Every-Country Map | The X of each country, comment bait | core |
| 28 | m28 | Satellite Date Event | On this day, one historic event | satellite |
| 29 | m29 | Satellite Two-Side Conflict | Wars and conflicts in the 80 s Shorts skeleton | satellite |
| 30 | m30 | Satellite Distance + Clock | How far A from B, travel, flights | satellite |
| 31 | m31 | Satellite Then vs Now Borders | Border changes, corridors, treaties | satellite |
| 32 | m32 | Satellite People Tokens | Population vs area comparisons | satellite |
| 33 | m33 | Satellite Province Countdown | Province rankings with official data | satellite |
| 34 | m34 | Satellite Heat-Glow Rank | Top-N rankings with a surprise twist | satellite |
| 35 | m35 | Satellite Why Explainer | Geography, nature, everyday why questions | satellite |
| 36 | m36 | Satellite Province Duel | Two provinces head to head | satellite |
| 37 | m37 | Satellite Globe Lift-and-Drop | True size on the globe | satellite |
| 38 | m38 | Satellite Route Timer | Timed journeys by train, bus, or boat | satellite |
| 39 | m39 | Satellite Before/After Swipe | Dams, airports, cities, coasts that changed | satellite |
| 40 | m40 | Satellite Capital Hop | History across several places and eras | satellite |
| 41 | m41 | Satellite Guess-the-Province | Quiz Shorts, comment bait | satellite |
| 42 | m42 | Satellite Region Passport | Food, culture tours with a mascot | satellite |
| 43 | m43 | Satellite Data Bubbles | One statistic for every province | satellite |
| 44 | m44 | Field Notebook Map | City, canal, road stories with Commons photos; calm long-form | satellite |
| 49 | m49 | Cinematic Real-Terrain 3D | Battles and geography where land and sea shape the story | cinema3d |
| 50 | m50 | Why-on-the-Map Diorama | Why about a city, war, or decision; history explainers | history |
| 51 | m51 | Frontline Every Day | Battles day by day or hour by hour | history |
| 52 | m52 | Border Timelapse by Year | Kingdoms that grow, split, and vanish over centuries | history |
| 53 | m53 | Mandala Influence Map | Power before borders, tribute, dual overlords | history |
| 54 | m54 | Cast on the Map | Journeys, envoys, negotiations with recurring cast | history |
| 55 | m55 | Then-over-Now Peel | One place in two eras: coasts, canals, erosion | history |
| 56 | m56 | War-Board Epic | Many-sided wars and dynasties; epic or daily EP series | history |
| 57 | m57 | Inkwash Long-Listen | 40–70 min calm long-listen documentaries | history |
| 58 | m58 | Chibi Map History | Fun world history; map + cartoon cutaway sets | history |
| 59 | m59 | The Whole War, Day by Day | Whole war from declaration to treaty in ~60 s silent-readable | history |
| 60 | m60 | History HUD Map | 10–15 min chaptered history with HUD, era counter, inset stage | history |

<Callout type="note" title="Style m44 (field notebook)">
<p>Uses Wikimedia Commons photos with on-screen credits via <Badge text="scripts/commons.ts" variant="path" /> (AGENTS §14.7). Example pack: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples/style-pack-m44.json"><Badge text="style-pack-m44.json" variant="path" /></DocsExternalLink>.</p>
</Callout>

<Callout type="note" title="Style m49 (cinema 3D)">
<p>Nested Remotion + three.js kit under <Badge text="scripts/cinema3d/" variant="path" />. Example JSON: <Badge text="examples/kochang.json" variant="path" />, <Badge text="examples/salamis.json" variant="path" />. Pack: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples/style-pack-m49.json"><Badge text="style-pack-m49.json" variant="path" /></DocsExternalLink> (AGENTS §7.7).</p>
</Callout>

<Callout type="note" title="Style m60 (history HUD)">
<p>Chaptered long form in <Badge text="scripts/history/" variant="path" />. Example pack: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples/style-pack-m60.json"><Badge text="style-pack-m60.json" variant="path" /></DocsExternalLink> (AGENTS §7.8, §9.4).</p>
</Callout>

<Steps
	howToName="Lock a catalog style"
	howToDescription="Choose a row, generate STYLE-CARD.md, validate it, then wire the right kit before episode 1."
>

### Choose a row

Use a style pack JSON, or pick a row in the catalog. Pass <Badge text="--style" variant="param" /> as a book number or key (for example <Badge text="--style 2" variant="default" /> or <Badge text="--style m02" variant="default" />).

### Run Design DNA

```bash
bun <skill-folder>/scripts/design-dna.ts "Your Channel Name" "niche in English" --style 2
```

### Check the card

```bash
bun <skill-folder>/scripts/design-dna.ts --check STYLE-CARD.md
```

Fix or re-run if the check fails.

### Paste STYLE SPEC and wire the kit

The human pastes the **STYLE SPEC** for that book page from their style guide. The agent keeps timing from the guide and applies colours and fonts from the card. For **m49** or **m50–m60**, copy the nested kit folder and install its own dependencies (AGENTS §7.7–§7.8).

</Steps>

## Episode pipeline

Full playbook: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/references/AGENTS.md"><Badge text="references/AGENTS.md" variant="path" /></DocsExternalLink>.

<Steps
	howToName="One episode"
	howToDescription="Brief through metadata; optional OpenQuok scheduling only after you approve files."
>

### Brief

Copy <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples/brief-7-slot-default.json"><Badge text="brief-7-slot-default.json" variant="path" /></DocsExternalLink> into your episode folder. Use two dated sources for facts.

### Lock the look

Finish Design DNA before scenes.

### Data bake

Overpass, DEM, GIBS, borders — write <Badge text="DATA.md" variant="path" /> credits (AGENTS §5).

### Script, voice, scenes

TTS, Remotion scenes, still QA, preview (AGENTS §12–§13).

### Render

Chunked long render via <Badge text="scripts/long/render-chunks.ts" variant="path" />; Shorts and thumbnail. **Do not auto-upload.**

### Publish (optional)

Use <Badge text="openquok upload" variant="default" /> then <Badge text="posts:create" variant="default" /> per <a href="/docs/cli-examples/youtube">YouTube CLI examples</a>.

</Steps>

## Main scripts

| Script | Purpose |
| --- | --- |
| <Badge text="scripts/design-dna.ts" variant="path" /> | Create or check <Badge text="STYLE-CARD.md" variant="path" /> |
| <Badge text="scripts/design-dna.data.json" variant="path" /> | Skins, looks, mascots, satellite family |
| <Badge text="scripts/map-looks.frag.glsl" variant="path" /> | Map look shaders |
| <Badge text="scripts/long/render-chunks.ts" variant="path" /> | Long MP4 render |
| <Badge text="scripts/long/chapters.ts" variant="path" /> | Chapters and metadata |
| <Badge text="scripts/commons.ts" variant="path" /> | Wikimedia Commons + attribution |
| <Badge text="scripts/cinema3d/" variant="path" /> | **m49** terrain cinema kit |
| <Badge text="scripts/history/" variant="path" /> | **m50–m60** history Remotion kit |

## Rules

| Rule | Detail |
| --- | --- |
| No auto-publish | You approve MP4, thumbnail, and metadata first |
| Open data only | Licensed sources + <Badge text="DATA.md" variant="path" />; label approximations on screen |
| Secrets | Keys in <Badge text=".env" variant="path" /> only |
| 402 / 429 | Stop; no retry storms |
| Media Rule 2 | Upload with openquok before <Badge text="posts:create" variant="default" /> |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Symlink-only install | Reinstall with <Badge text="--copy" variant="param" /> |
| Map and documentary <Badge text="AGENTS.md" variant="path" /> in one folder | Use a dedicated map project |
| Merge cinema3d/history into root <Badge text="package.json" variant="path" /> | Copy kits to <Badge text="m49/" variant="path" /> or <Badge text="history/" variant="path" /> |
| Commercial map tiles | Open data + credits only |
| Wrong hub URL | Use `/creators/openquok/building-blocks/openquok-explainer-map-channel-studio` |
| Skip <Badge text="AGENTS.md" variant="path" /> | Load the full file each session |

## Related

<CardGrid>
<LinkCard title="Other skills overview" description="How sibling skills relate to openquok-core" href="/docs/other-skills" />
<LinkCard title="openquok-documentary-animation-documentary-studio" description="51 non-map animation styles for faceless YouTube" href="/docs/other-skills/openquok-documentary-animation-documentary-studio" />
<LinkCard title="Introduction to OpenQuok CLI" description="Install openquok-core when you want to schedule" href="/docs/getting-started-for-cli" />
<LinkCard title="CLI Examples — YouTube" description="Metadata for posts:create" href="/docs/cli-examples/youtube" />
<LinkCard title="Media Upload" description="Upload before posts:create" href="/docs/cli-usages/media-upload" />
<LinkCard title="Agent Setup Guides" description="Cursor, Claude Code, OpenClaw, Hermes" href="/docs/agent-setup-guides" />
<LinkCard title="All skill examples (GitHub)" description="Style packs, briefs, publish JSON" href="https://github.com/Ratimon/openquok-monorepo/tree/main/agent/skills/openquok-explainer-map-channel-studio/resources/examples" />
<LinkCard title="Extensions Hub listing" description="OpenQuok Explainer Map Channel Studio" href="/creators/openquok/building-blocks/openquok-explainer-map-channel-studio" />
</CardGrid>