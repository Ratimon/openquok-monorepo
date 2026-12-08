# Dev.to (`devto`) — CLI examples

```bash
DEVTO_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="devto") | .id')
openquok integrations:settings "$DEVTO_ID"
```

Connect the channel in the OpenQuok dashboard with a personal API key (DEV Settings → Extensions). There is no public OAuth start URL.

Run `integrations:settings` for `output.rules`, `output.maxLength`, typed `settingsSchema`, and allow-listed `output.tools` (`tags`, `organizations`).

Settings mechanics: [provider-settings.md](./provider-settings.md). JSON recipes: [examples/EXAMPLES.md](./examples/EXAMPLES.md#devto).

## Supported features

| Feature | Supported | Notes |
| --- | --- | --- |
| Markdown article body | Yes | Root `-c` caption (up to 100,000 characters) |
| Title | Yes | Required; min 2 characters (`title`) |
| Tags | Yes | Up to 4 names; strings or `{ value, label }` |
| Cover image | Yes | `main_image` / `mainImage` `{ path }` from a prior `upload` |
| Canonical URL | Yes | `canonical` (aliases `canonical_url`, `canonicalUrl`) |
| Organization | Yes | Numeric id from `integrations:trigger … organizations` |
| Series | Yes | Free-text `series`; Dev.to creates the series if missing |
| Draft vs live on Dev.to | Yes | `article_status` `draft` \| `published`, or `published` boolean (omit → live) |
| Tag / org lookup | Yes | `integrations:trigger` `tags` and `organizations` |
| Channel / article analytics | Yes | `analytics:platform` and `analytics:post` — page views, reactions, comments |
| Follow-up comments | No | Out of scope |
| Public OAuth connect | No | Dashboard API key only |

## Agent tasks

| User wants to… | JSON example |
| --- | --- |
| Schedule a markdown article with title and tags | [devto-article-title-tags.json](./examples/devto-article-title-tags.json) |
| Schedule a Dev.to-side draft at a due time | [devto-article-draft.json](./examples/devto-article-draft.json) |
| Add the article to a series | [devto-series.json](./examples/devto-series.json) |
| Syndicate with a canonical URL | [devto-canonical.json](./examples/devto-canonical.json) |
| Publish under an organization with a cover | [devto-organization.json](./examples/devto-organization.json) |
| List tag suggestions | `openquok integrations:trigger "$DEVTO_ID" tags` |
| List organizations the key can publish under | `openquok integrations:trigger "$DEVTO_ID" organizations` |
| See the typed settings schema | `openquok integrations:settings "$DEVTO_ID"` |
| Track account performance | [Discover integration](#discover-integration) → `analytics:platform` |
| Inspect a published article | [Post insights](#post-insights) |

## Provider settings

Flat JSON on `--settings` or inside `--providerSettingsByIntegrationId` for the Dev.to UUID. Nested `devto.*` matches the web composer bucket.

| Key | Values | When |
| --- | --- | --- |
| `title` | string (min 2 chars) | Required for valid publish |
| `tags` | strings or `[{ "value": "…", "label": "…" }]` | Optional; max 4 |
| `canonical` | URL string | Optional syndication URL |
| `canonical_url` / `canonicalUrl` | URL string | Aliases for `canonical` |
| `organization` | integer id | Optional; from `organizations` tool |
| `organization_id` / `organizationId` | integer | Aliases for `organization` |
| `series` | string | Optional series name; creates the series if missing |
| `main_image` / `mainImage` | `{ "path": "…" }` or path string | Optional cover after upload |
| `article_status` | `draft` \| `published` | Dev.to visibility at publish time; omit → live (default) |
| `articleStatus` | `draft` \| `published` | Composer / nested alias for `article_status` |
| `published` | boolean | `false` = Dev.to draft; wins over `article_status` when both set |
| `devto.title` | string | Same as `title` (composer bucket) |
| `devto.tags` | tag array | Same as `tags` |
| `devto.canonical` | URL string | Same as `canonical` |
| `devto.organization` | integer | Same as `organization` |
| `devto.series` | string | Same as `series` |
| `devto.mainImage` | `{ "path": "…" }` | Same as `mainImage` |
| `devto.articleStatus` | `draft` \| `published` | Same as `article_status` |

**OpenQuok `status` vs Dev.to draft:** Top-level `"status": "scheduled"` + future `scheduledAt` runs publish at that time. `"status": "draft"` only holds the row in OpenQuok. For a **Dev.to draft** at a due time, use `"status": "scheduled"` and `"article_status": "draft"` (not OpenQuok draft alone). See [provider-settings.md](./provider-settings.md#devto-articles-openquok-status-vs-article_status).

**Rules:** Title min 2 characters. At most 4 tags. Body is markdown. Cover path must come from `openquok upload` / `upload-from-url` (Rule 2), not a raw local path. Duplicate canonical URLs fail at publish with a clear error.

**HTML from blogs / agents:** Dev.to and X articles do not render `<table>`. When the composer body is HTML (for example syndicated OpenQuok blog copy), OpenQuok converts tables into numbered or bullet lists at publish time. Prefer markdown lists in agent drafts when you control the source. For inline images between paragraphs, use markdown `![alt](https://public-url)` in the body, or add images in the Dev.to editor after a `article_status: draft` handoff. Media on the OpenQuok strip does not auto-insert into the article body.

**AI disclosure:** Optional `ai_disclosure_level` — `no_ai`, `some_ai`, or `fully_autonomous` (Forem editor AI label). Omit or `not_disclosed` to leave unset.

## Run an example

```bash
openquok posts:create --json ./examples/devto-article-title-tags.json
openquok posts:create --json ./examples/devto-article-draft.json
openquok posts:create --json ./examples/devto-series.json
```

## Discover integration

```bash
openquok integrations:settings "$DEVTO_ID"
openquok integrations:trigger "$DEVTO_ID" tags
openquok integrations:trigger "$DEVTO_ID" organizations
openquok analytics:platform "$DEVTO_ID" -d 30
```

Platform analytics return daily page views, reactions, and comments for the connected Dev.to account (`-d 7` \| `30` \| `90`).

## Post insights

```bash
POST_ID=$(openquok posts:list | jq -r '.items[] | select(.identifier=="devto") | .id' | head -1)
openquok analytics:post "$POST_ID" -d 7
```

Per-post analytics use the same metric labels for a **live** article on Dev.to (linked Forem article id). OpenQuok drafts, queued rows, and Dev.to-side drafts return `[]` until the article is published in feeds.
