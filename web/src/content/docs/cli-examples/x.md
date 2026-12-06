---
title: X
description: CLI examples for X posts in OpenQuok.
order: 8
lastUpdated: 2026-12-06
---

<script>
import { Badge, Callout, CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Channel quick reference

| Property | Value |
| --- | --- |
| Provider identifier | <Badge text="x" variant="default" /> |
| Max content length | 280 weighted (4000 when Verified); **100,000** plain/HTML for articles |
| Required attachments | None for standard posts — text-only OK; articles require title and status in settings |
| OAuth | OAuth 1.0a (Native App, Read + Write) |
| OAuth setup | <a href="/docs/social-integration/x">X setup guide</a> |

```bash
X_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="x") | .id')
```

## Simple text post

```bash
openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -t schedule \
  -c "Hello from OpenQuok!" \
  -i "$X_ID"
```

## Post with images

X accepts up to four images per post. Upload assets and pass returned id/path values:

```bash
MEDIA=$(openquok upload ./hero.jpg | jq -c '[{id: .data.id, path: .data.filePath}]')

openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -t schedule \
  -c "Launch day." \
  -i "$X_ID" \
  -m "$MEDIA"
```

<Callout type="tip" title="Weighted character counting">
<p>X counts URLs and some characters differently than plain length. OpenQuok validates weighted length before publish — use the web composer preview or check limits with <Badge text="integrations:settings" variant="default" />.</p>
</Callout>

## Scheduled reply chain (thread)

<Badge text="providerSettings.x.replies[]" variant="param" /> carries follow-up comments that are published as quote-less replies after the root tweet:

```bash
openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "Thread 1/2: Why we built OpenQuok" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" '
    {
      ($id): {
        x: {
          replies: [
            { message: "Thread 2/2: What is next", delaySeconds: 120 }
          ]
        }
      }
    }
  ')"
```

### Thread reply with images

Upload first, then attach up to four images per reply row on <Badge text="x.replies[]" variant="param" />:

```bash
REPLY_MEDIA=$(openquok upload ./payoff.jpg | jq -c '[{id: .data.id, path: (.data.path // .data.filePath)}]')

openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "1/2 — setup" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" --argjson media "$REPLY_MEDIA" '
    {
      ($id): {
        x: {
          replies: [
            { message: "2/2 — payoff", delaySeconds: 90, media: $media }
          ]
        }
      }
    }
  ')"
```

<Callout type="note" title="Reply media limits">
<p>Each <Badge text="replies[]" variant="param" /> row supports up to <strong>four images</strong> (same cap as the main tweet). Omit <Badge text="media" variant="param" /> for text-only follow-ups.</p>
</Callout>

### Thread finisher

Enable a closing reply with <Badge text="x.enabled" variant="param" /> and <Badge text="x.message" variant="param" />:

```bash
openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "Main tweet" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" '
    {
      ($id): {
        x: {
          enabled: true,
          message: "Thanks for reading!"
        }
      }
    }
  ')"
```

## Compose settings (reply audience, community, labels)

```bash
openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "Community update" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" '
    {
      ($id): {
        x: {
          whoCanReplyPost: "following",
          madeWithAi: true
        }
      }
    }
  ')"
```

Flat CLI keys are also accepted (e.g. <Badge text="who_can_reply_post" variant="param" />, <Badge text="made_with_ai" variant="param" />).

## Long-form article (X Premium)

Set <Badge text="post_type" variant="param" /> to <Badge text="article" variant="default" /> with <Badge text="article_title" variant="param" /> and <Badge text="article_status" variant="param" /> (<Badge text="draft" variant="default" /> or <Badge text="published" variant="default" />). The caption is HTML (up to **100,000** characters). Media on the strip and optional cover must be **images only** (JPEG/PNG).

```bash
COVER=$(openquok upload ./cover.jpg | jq -c '{path: .data.filePath}')

openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -t schedule \
  -c "<p>Opening.</p><h2>Section</h2><p>Details.</p>" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" --argjson cover "$COVER" '
    {
      ($id): {
        post_type: "article",
        article_title: "Ship notes for January",
        article_status: "published",
        article_cover: $cover
      }
    }
  ')"
```

<Callout type="note" title="Draft on X vs OpenQuok draft">
<p><Badge text="-t draft" variant="param" /> on <Badge text="posts:create" variant="default" /> keeps the row in OpenQuok only — X never receives the article until you reschedule with <Badge text="-t schedule" variant="param" />. To <strong>schedule</strong> an article that lands in <strong>X drafts</strong> at the due time, use <Badge text="-t schedule" variant="param" />, a future <Badge text="-s" variant="param" /> time, and <Badge text="article_status: draft" variant="param" />. See <a href="/docs/public-api-providers/x#openquok-draft-vs-scheduled-vs-draft-on-x">OpenQuok draft vs scheduled vs draft on X</a>.</p>
</Callout>

### Schedule an article as draft on X

```bash
openquok posts:create \
  -s "2026-02-10T09:00:00Z" \
  -t schedule \
  -c "<p>Work in progress.</p><h2>Notes</h2><p>Finish on X before publishing.</p>" \
  -i "$X_ID" \
  --providerSettingsByIntegrationId "$(jq -nc --arg id "$X_ID" '
    {
      ($id): {
        post_type: "article",
        article_title: "Draft ship notes",
        article_status: "draft"
      }
    }
  ')"
```

At the scheduled time OpenQuok creates the article in X’s web article composer — not on the public timeline (drafts are not shown in the X mobile app). Terminology: <a href="/docs/public-api-providers/x#openquok-draft-vs-scheduled-vs-draft-on-x">OpenQuok draft vs scheduled vs draft on X</a>.

<Callout type="note" title="Draft vs follow-ups">
<p><Badge text="article_status: draft" variant="param" /> cannot be combined with <Badge text="x.replies" variant="param" />. Use <Badge text="published" variant="default" /> when you need a reply chain after the article.</p>
</Callout>

Field reference: <a href="/docs/public-api-providers/x">X Settings</a>.

## Cross-account repost

<Badge text="providerSettings.x.crossAccountPlugs" variant="param" /> reposts the published tweet from <strong>other X channels</strong> in the same workspace. Use plug name <Badge text="x-repost-post-users" variant="default" /> with acting channel UUIDs in <Badge text="integrationIds" variant="param" />.

```bash
X_PUBLISH_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="x") | .id' | head -n1)
X_OTHER_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="x") | .id' | sed -n '2p')

openquok posts:create \
  -s "2026-01-15T10:00:00Z" \
  -c "Main tweet from our brand account" \
  -i "$X_PUBLISH_ID" \
  --providerSettingsByIntegrationId "$(jq -nc \
    --arg publish "$X_PUBLISH_ID" \
    --arg other "$X_OTHER_ID" '
    {
      ($publish): {
        x: {
          crossAccountPlugs: [
            {
              plugName: "x-repost-post-users",
              enabled: true,
              delayMs: 0,
              integrationIds: [$other],
              fields: {}
            }
          ]
        }
      }
    }
  ')"
```

<Callout type="note" title="delayMs">
<p><Badge text="delayMs" variant="param" /> is milliseconds after publish (<code>0</code> = immediately). The web composer also offers 1h–24h presets.</p>
</Callout>

## Analytics

```bash
openquok analytics:platform "$X_ID" -d 7
```

When <Badge text="DISABLE_X_ANALYTICS" variant="envBackend" /> is true on the backend, analytics return empty series.

## Related

<CardGrid>
<LinkCard title="X setup guide" description="OAuth 1.0a app type, redirect URI, and env vars" href="/docs/social-integration/x" />
<LinkCard title="Managing posts" description="posts:create, posts:list, and status commands" href="/docs/cli-usages/managing-posts" />
</CardGrid>
