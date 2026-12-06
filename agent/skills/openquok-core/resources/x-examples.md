# X — CLI examples

```bash
X_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="x") | .id')
openquok integrations:settings "$X_ID"
```

Run `integrations:settings` for `output.maxLength` (280 or 4000 when Verified) and allow-listed `output.tools`. Settings mechanics: [provider-settings.md](./provider-settings.md).

## Supported features

| Feature | Supported | Notes |
| --- | --- | --- |
| Text-only post | Yes | Weighted 280 chars (4000 Verified) |
| Long-form article | Yes | X Premium; `post_type: article` + `article_title` + `article_status`; HTML body up to 100,000 chars; images only |
| Up to 4 images | Yes | Upload first (Rule 2); JPEG/PNG/GIF (standard posts) |
| One video | Yes | MP4/MOV; ≤140s UI validation (standard posts only) |
| Thread replies | Yes | `x.replies[]` with `delaySeconds`; optional `media` (up to 4 images per reply) |
| Thread finisher | Yes | `x.enabled` + `x.message` |
| Who can reply | Yes | `who_can_reply_post` / `x.whoCanReplyPost` |
| Community post | Yes | Community URL → `community_id` at publish |
| Made with AI / Paid partnership | Yes | Content disclosure labels |
| Channel / post analytics | Yes | `analytics:platform`, `analytics:post` (unless `DISABLE_X_ANALYTICS`) |
| Cross-account repost (internal plug) | Yes | `x.crossAccountPlugs` (`x-repost-post-users`) |
| Global plugs (likes threshold → auto repost / reply) | Yes — `plugs:*` CLI or web **Account → Plugs** | See [plugs.md](./plugs.md) |
| Cross-post to other channels | Yes | Separate `-i` UUIDs and per-channel settings |

## Agent tasks

| User wants to… | Section |
| --- | --- |
| Post text only | [Simple text post](#simple-text-post) |
| Post with images | [Post with images](#post-with-images) |
| Schedule an X Premium article (publish on X) | [x-article.json](./examples/x-article.json) |
| Schedule an article into **X app drafts** at due time | [x-article-draft.json](./examples/x-article-draft.json) |
| User did not say draft on X vs timeline publish | Ask first — [SKILL.md](../SKILL.md) **Rule 3** (platform handoff) |
| Schedule a reply chain | [x-follow-up-replies.json](./examples/x-follow-up-replies.json) |
| Attach images on a follow-up reply | [x-follow-up-reply-with-image.json](./examples/x-follow-up-reply-with-image.json) |
| End with a finisher reply | [Thread finisher](#thread-finisher) |
| Restrict who can reply | [Compose settings](#compose-settings-reply-audience-community-labels) |
| Repost from other X channels (internal plug) | [x-cross-account-repost.json](./examples/x-cross-account-repost.json) |
| Set global plug rules (auto repost / reply at likes threshold) | `plugs:upsert` — see [plugs.md](./plugs.md) |
| Check channel limits | `openquok integrations:settings "$X_ID"` |

## Provider settings (`x` bucket)

Use nested keys under `x` in `--providerSettingsByIntegrationId` (matches composer and orchestrator).

| Key | Shape | When |
| --- | --- | --- |
| `post_type` / `x.postType` | `"post"` \| `"article"` | Long-form article mode (Premium) |
| `article_title` / `x.articleTitle` | string | Required when `post_type` is `article` |
| `article_status` / `x.articleStatus` | `"draft"` \| `"published"` | Required for articles; draft cannot use `x.replies` |
| `article_cover` / `x.articleCover` | `{ "id", "path" }` or path string | Optional article hero image |
| `x.replies` | `[{ "id": "…", "message": "…", "delaySeconds": 60, "media": [...] }]` | Follow-up replies after root tweet |
| `x.enabled` | `true` \| `false` | Enable thread finisher |
| `x.message` | string | Finisher text when `enabled` is true |
| `x.whoCanReplyPost` | `following` \| `mentionedUsers` \| `subscribers` \| `verified` | Reply audience |
| `x.communityUrl` | string | Community URL or id |
| `x.madeWithAi` | boolean | Made with AI label |
| `x.paidPartnership` | boolean | Paid partnership label |
| `x.crossAccountPlugs` | `[{ "plugName": "x-repost-post-users", "enabled": true, "delayMs": 0, "integrationIds": ["<other-integration-id>"], "fields": {} }]` | Repost from other X channels after publish |

Cross-account shape and plug ids: [provider-settings.md](./provider-settings.md#internal-plugs). Full plug guide: [plugs.md](./plugs.md).

Flat CLI keys (`who_can_reply_post`, `made_with_ai`, `community`, etc.) merge with the nested bucket at publish time.

### Reply media (`x.replies[].media`)

Optional on each reply row. Same shapes as the main post: flat `media[]` or `media: { "items": [...] }`. Upload first (Rule 2).

- Up to **four images** per reply (JPEG/PNG/GIF). One video per reply when used instead of images.
- Omit `media` for text-only follow-ups.

Mechanics: [provider-settings.md](./provider-settings.md#scheduled-follow-up-replies).

## Simple text post

```bash
openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -t schedule \
  -c "Hello from OpenQuok!" \
  -i "$X_ID"
```

## Long-form article (X Premium)

```bash
openquok posts:create --json ./examples/x-article.json
```

Upload cover with Rule 2 before `posts:create`. Article bodies are HTML; strip/cover media must be images only (no GIF/video on articles).

### OpenQuok draft vs scheduled vs draft on X

| Meaning | CLI / JSON | When X receives content |
| --- | --- | --- |
| OpenQuok workspace draft | `-t draft` or `"status": "draft"` | Never, until you schedule |
| Scheduled job | `-t schedule` + `-s <iso>` or `"status": "scheduled"` + `scheduledAt` | At that due time |
| Draft **on X** (articles only) | `article_status: "draft"` with `post_type: "article"` | At scheduled due time → X app drafts, not the public timeline |
| Published **on X** | `article_status: "published"` | At scheduled due time → publish on X timeline |

Standard tweets have no `article_status`. Do not confuse `-t draft` (OpenQuok only) with `article_status: draft` (X article drafts).

```bash
openquok posts:create --json ./examples/x-article-draft.json
```

Human docs: [public-api-providers/x — draft on X](../../../web/src/content/docs/public-api-providers/x.md#openquok-draft-vs-scheduled-vs-draft-on-x).

## Post with images

```bash
MEDIA=$(openquok upload ./photo.jpg | jq -c '[{id: .data.id, path: (.data.path // .data.filePath)}]')

openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -t schedule \
  -c "Launch day." \
  -i "$X_ID" \
  -m "$MEDIA"
```

## Scheduled reply chain (thread)

Text-only follow-up:

```bash
openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "1/2 — setup" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" '
    { ($id): { x: { replies: [
      { message: "2/2 — payoff", delaySeconds: 90 }
    ] } } }
  ')"
```

JSON recipes: [x-follow-up-replies.json](./examples/x-follow-up-replies.json) (text only), [x-follow-up-reply-with-image.json](./examples/x-follow-up-reply-with-image.json).

Follow-up with image (upload first, then nest under `x.replies`):

```bash
REPLY_MEDIA=$(openquok upload ./payoff.jpg | jq -c '[{id: .data.id, path: (.data.path // .data.filePath)}]')

openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "1/2 — setup" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" --argjson media "$REPLY_MEDIA" '
    { ($id): { x: { replies: [
      { id: "reply-1", message: "2/2 — payoff", delaySeconds: 90, media: $media }
    ] } } }
  ')"
```

## Thread finisher

```bash
openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "Main tweet" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" '
    { ($id): { x: { enabled: true, message: "Thanks for reading!" } } }
  ')"
```

## Compose settings (reply audience, community, labels)

```bash
openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "Update for the community" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" '
    { ($id): { x: { whoCanReplyPost: "following", madeWithAi: true } } }
  ')"
```

## Analytics

```bash
openquok analytics:platform "$X_ID" -d 7
```

Human docs: [cli-examples/x.md](../../../web/src/content/docs/cli-examples/x.md) (repo path for agents with file access).
