# Documentary studio — example payloads

Copy-paste templates for the episode brief, style pick, long-form `plan.json`, and optional YouTube scheduling via **openquok-core**. Paths are relative to this folder after Copy install.

## Before you use these

1. Read [references/AGENTS.md](../../references/AGENTS.md) §8 for gates and acceptance checks.
2. Pick a catalog row from [../styles-catalog.md](../styles-catalog.md) or a [style pack](#style-packs).
3. **Publish JSON** (`youtube-*.json`) needs the [openquok-core](../../openquok-core/SKILL.md) skill: replace `<integration-id>`, `<media-id>`, and CDN paths with values from `openquok upload` / `openquok upload-from-url` (media Rule 2). More YouTube recipes: [openquok-core/resources/youtube-examples.md](../../openquok-core/resources/youtube-examples.md).

```bash
# From the human's Remotion project (not the skill folder):
cp <skill-folder>/resources/examples/brief-7-slot-default.json episodes/ep01/brief.json
```

Design DNA after the human locks a book style:

```bash
bun <skill-folder>/scripts/design-dna.ts "<channel>" "<niche>" --style <NN|sNN>
bun <skill-folder>/scripts/design-dna.ts --check STYLE-CARD.md
```

## Episode brief (7 slots)

| File | Scenario |
| --- | --- |
| [brief-7-slot-default.json](./brief-7-slot-default.json) | Empty scaffold for AGENTS §8 step 1 |
| [brief-style-s08-iceberg.json](./brief-style-s08-iceberg.json) | Filled example — format 9 + style `s08` |

## Style and story shape

| File | Scenario |
| --- | --- |
| [style-card-template.md](./style-card-template.md) | What to expect in `STYLE-CARD.md` before/after Design DNA |
| [style-pick-s05-whiteboard.json](./style-pick-s05-whiteboard.json) | Human picked book style 5 — command + format hints |
| [story-format-02-why-explainer.json](./story-format-02-why-explainer.json) | Story format #2 hooks and suggested catalog keys |

## Long video plan

| File | Scenario |
| --- | --- |
| [long-plan-10min-template.json](./long-plan-10min-template.json) | `episodes/epNN/plan.json` shape (§8.1 chapter template) |

After render, generate chapters and SRT:

```bash
bun <skill-folder>/scripts/long/chapters.ts \
  --plan episodes/ep01/plan.json \
  --timing episodes/ep01/timing.json \
  --video episodes/ep01/out/ep01-final.mp4 \
  --out episodes/ep01/out
```

Paste `chapters.txt` lines into the YouTube description when scheduling.

## Style packs

Thin per-style starters (v1 ships flagship styles + collage pack). Extend the same JSON shape for other keys listed in [../styles-catalog.md](../styles-catalog.md).

| File | Scenario |
| --- | --- |
| [style-pack-collage.json](./style-pack-collage.json) | Styles 21–26 — Commons photo rules + sample topics |
| [style-pack-s01.json](./style-pack-s01.json) | Flat-Vector Science Explainer |
| [style-pack-s08.json](./style-pack-s08.json) | Iceberg Tiers |
| [style-pack-s11.json](./style-pack-s11.json) | Manim-Style Math |
| [style-pack-s34.json](./style-pack-s34.json) | Claymation Look (book 34, key `s34`) |
| [style-pack-s51.json](./style-pack-s51.json) | Night Explainer + `NIGHT-CHANNEL.md` pointer |

## Publish (optional — openquok-core)

| File | Scenario |
| --- | --- |
| [youtube-after-render.json](./youtube-after-render.json) | Long 16:9 upload with tags + custom thumbnail |
| [youtube-short-vertical.json](./youtube-short-vertical.json) | Native 9:16 Short from step 12 |

```bash
openquok posts:create --json ./resources/examples/youtube-after-render.json
```

Install openquok-core if it is not already on the agent path: see [SKILL.md](../../SKILL.md) §Optional publish.