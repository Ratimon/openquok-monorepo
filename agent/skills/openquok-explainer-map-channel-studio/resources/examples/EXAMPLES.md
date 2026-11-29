# Map channel studio — example payloads

Copy-paste templates for the 7-slot brief, style packs, nested kits, and optional YouTube scheduling via **openquok-core**. Paths are relative to this folder after a Copy install.

## Before you use these

1. Read [references/AGENTS.md](../../references/AGENTS.md) §12 for gates and acceptance checks; §8 for the full style table.
2. Pick a row from [../styles-catalog.md](../styles-catalog.md) or a [style pack](#style-packs).
3. **Publish JSON** (`youtube-*.json`) needs the [openquok-core](../../openquok-core/SKILL.md) skill: replace `<integration-id>`, `<media-id>`, and CDN paths with values from `openquok upload` / `openquok upload-from-url` (media Rule 2). More recipes: [openquok-core/resources/youtube-examples.md](../../openquok-core/resources/youtube-examples.md) when present in your install.

```bash
# From the human's Remotion project (not the skill folder):
cp <skill-folder>/resources/examples/brief-7-slot-default.json episodes/ep01/brief.json
```

Design DNA after the human locks a book style:

```bash
bun <skill-folder>/scripts/design-dna.ts "<channel>" "<niche>" --style <NN|mNN>
bun <skill-folder>/scripts/design-dna.ts --check STYLE-CARD.md
```

## Episode brief (7 slots)

| File | Scenario |
| --- | --- |
| [brief-7-slot-default.json](./brief-7-slot-default.json) | Empty scaffold for AGENTS §12 step 1 (map slots: hero on the map, look + data, map moment) |

## Style packs

Thin per-style starters (v1 ships flagship keys; extend the same JSON shape for other rows in [../styles-catalog.md](../styles-catalog.md)). Each pack includes `kit` routing (`core` / `satellite` / `cinema3d` / `history`).

| File | Style | Kit |
| --- | --- | --- |
| [style-pack-m01.json](./style-pack-m01.json) | 3D Relief Zoom | core |
| [style-pack-m02.json](./style-pack-m02.json) | Marker on Paper Map | core |
| [style-pack-m04.json](./style-pack-m04.json) | Border Timelapse | core |
| [style-pack-m33.json](./style-pack-m33.json) | Satellite Province Countdown | satellite |
| [style-pack-m35.json](./style-pack-m35.json) | Satellite "Why" Explainer | satellite |
| [style-pack-m44.json](./style-pack-m44.json) | Field Notebook Map | satellite |
| [style-pack-m49.json](./style-pack-m49.json) | Cinematic Real-Terrain 3D | cinema3d |
| [style-pack-m51.json](./style-pack-m51.json) | Frontline Every Day | history |
| [style-pack-m60.json](./style-pack-m60.json) | History HUD Map | history |

### Nested kits

| Kit | Working directory | Notes |
| --- | --- | --- |
| cinema3d | `scripts/cinema3d/` | Example episode JSON: `examples/kochang.json`, `examples/salamis.json` — see [style-pack-m49.json](./style-pack-m49.json) |
| history | `scripts/history/` | Remotion package for m50–m60; long HUD renders use `scripts/long/` chunk helpers |

## Publish (optional — openquok-core)

| File | Scenario |
| --- | --- |
| [youtube-after-render.json](./youtube-after-render.json) | Long 16:9 upload with chapters, tags, custom thumbnail |
| [youtube-short-vertical.json](./youtube-short-vertical.json) | Native 9:16 Short from the map Shorts skeleton |

```bash
openquok posts:create --json ./resources/examples/youtube-after-render.json
```

Install **openquok-core** if it is not already on the agent path: see [SKILL.md](../../SKILL.md) (optional publish section).