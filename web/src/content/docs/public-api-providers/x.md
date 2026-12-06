---
title: X Settings
description: OpenQuok public API provider settings for X — long-form articles, reply audience, community, disclosures, follow-up replies, thread finisher, and cross-account reposts.
order: 2
lastUpdated: 2026-12-06
sidebar:
  label: X Settings
---

<script>
import { Badge, Callout, CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Quick reference

| Property | Value |
| --- | --- |
| Identifier | <Badge text="x" variant="default" /> |
| Connect | <Badge text="GET /api/v1/public/social/x" variant="path" /> |
| Setup guide | <a href="/docs/social-integration/x">X</a> |
| Character cap | **280** (post), **4,000** (verified post), or **100,000** (article) — weighted counting on standard posts only |
| Main-post media | <strong>Post:</strong> text-only OK; up to **4 images** <strong>or</strong> one video (≤140 s); never mixed. <strong>Article:</strong> images only (strip + cover; no video) |

<Callout type="note">
<p>Standard X posts publish as <strong>plain text</strong> after HTML strip. <strong>Article</strong> mode (<Badge text="post_type: article" variant="param" />) sends sanitized HTML (headings, lists, links, inline <code>&lt;img&gt;</code> with <code>https://</code> URLs). Weighted length applies to posts, not articles. X Premium is required on the connected account for articles.</p>
</Callout>

## Settings on create post

Nest X-specific keys under the <Badge text="x" variant="default" /> bucket in <Badge text="providerSettingsByIntegrationId[&lt;integration-id&gt;]" variant="param" />. Flat API keys merge at publish time for compose settings.

| Flat CLI / API key | Nested composer bucket | Purpose |
| --- | --- | --- |
| <Badge text="post_type" variant="param" /> | <Badge text="x.postType" variant="param" /> | <Badge text="post" variant="default" /> (default) or <Badge text="article" variant="default" /> |
| <Badge text="article_title" variant="param" /> | <Badge text="x.articleTitle" variant="param" /> | Article headline — required when <Badge text="post_type" variant="param" /> is <Badge text="article" variant="default" /> |
| <Badge text="article_status" variant="param" /> | <Badge text="x.articleStatus" variant="param" /> | <Badge text="draft" variant="default" /> or <Badge text="published" variant="default" /> on X — required for articles |
| <Badge text="article_cover" variant="param" /> | <Badge text="x.articleCover" variant="param" /> | Optional cover object with <Badge text="path" variant="param" /> (and optional <Badge text="id" variant="param" />), or a path string |
| <Badge text="who_can_reply_post" variant="param" /> | <Badge text="x.whoCanReplyPost" variant="param" /> | Reply audience |
| <Badge text="community" variant="param" /> | <Badge text="x.communityUrl" variant="param" /> | Post into an X community (URL or id) |
| <Badge text="made_with_ai" variant="param" /> | <Badge text="x.madeWithAi" variant="param" /> | Made with AI disclosure |
| <Badge text="paid_partnership" variant="param" /> | <Badge text="x.paidPartnership" variant="param" /> | Paid partnership disclosure |
| — | <Badge text="x.replies" variant="param" /> | Scheduled follow-up replies |
| — | <Badge text="x.enabled" variant="param" /> / <Badge text="x.message" variant="param" /> | Thread finisher |
| — | <Badge text="x.crossAccountPlugs" variant="param" /> | Cross-account reposts |

```json
{
  "providerSettingsByIntegrationId": {
    "<x-integration-id>": {
      "who_can_reply_post": "following",
      "x": {
        "replies": [
          { "message": "2/2 — payoff", "delaySeconds": 90 }
        ],
        "enabled": true,
        "message": "Thanks for reading!",
        "crossAccountPlugs": [
          {
            "plugName": "x-repost-post-users",
            "enabled": true,
            "delayMs": 0,
            "integrationIds": ["<other-x-integration-id>"],
            "fields": {}
          }
        ]
      }
    }
  }
}
```

## Field reference

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| <Badge text="post_type" variant="param" /> / <Badge text="x.postType" variant="param" /> | string | No | <Badge text="post" variant="default" /> or <Badge text="article" variant="default" /> |
| <Badge text="article_title" variant="param" /> / <Badge text="x.articleTitle" variant="param" /> | string | When article | Display title on X |
| <Badge text="article_status" variant="param" /> / <Badge text="x.articleStatus" variant="param" /> | string | When article | <Badge text="draft" variant="default" /> or <Badge text="published" variant="default" /> |
| <Badge text="article_cover" variant="param" /> / <Badge text="x.articleCover" variant="param" /> | object or string | No | Upload <Badge text="id" variant="param" /> + <Badge text="path" variant="param" />, or path string alone |
| <Badge text="who_can_reply_post" variant="param" /> / <Badge text="x.whoCanReplyPost" variant="param" /> | string | No | Omit for open replies. See <a href="#reply-audience">Reply audience</a>. Ignored when <Badge text="post_type" variant="param" /> is <Badge text="article" variant="default" /> |
| <Badge text="community" variant="param" /> / <Badge text="x.communityUrl" variant="param" /> | string | No | Community URL or numeric id. Omit or leave empty for the main timeline |
| <Badge text="made_with_ai" variant="param" /> / <Badge text="x.madeWithAi" variant="param" /> | boolean | No | AI-generated content label |
| <Badge text="paid_partnership" variant="param" /> / <Badge text="x.paidPartnership" variant="param" /> | boolean | No | Paid partnership label |
| <Badge text="x.replies" variant="param" /> | array | No | Quote-less follow-up tweets |
| <Badge text="x.replies[].message" variant="param" /> | string | Yes (per row) | Reply text (weighted length) |
| <Badge text="x.replies[].delaySeconds" variant="param" /> | number | Yes (per row) | Delay after previous part |
| <Badge text="x.replies[].media" variant="param" /> | array | No | Up to **4 images** or one video per reply |
| <Badge text="x.enabled" variant="param" /> | boolean | No | Thread finisher |
| <Badge text="x.message" variant="param" /> | string | When finisher enabled | Closing reply text |
| <Badge text="x.crossAccountPlugs" variant="param" /> | array | No | Reposts from other X channels |

## Reply audience

Use <Badge text="who_can_reply_post" variant="param" /> or <Badge text="x.whoCanReplyPost" variant="param" /> only when you want to **restrict** who can reply. **Omit** the field when anyone should reply. OpenQuok does not accept the literal value <Badge text="everyone" variant="default" /> — leave the key out instead.

| Value | Meaning |
| --- | --- |
| *(omit key)* | Anyone can reply (X default) |
| <Badge text="following" variant="default" /> | Accounts you follow |
| <Badge text="mentionedUsers" variant="default" /> | Accounts you @mention in the post |
| <Badge text="subscribers" variant="default" /> | Your subscribers — **X Premium** required on the connected account |
| <Badge text="verified" variant="default" /> | Verified accounts — **X Premium** required on the connected account |

When <Badge text="post_type" variant="param" /> is <Badge text="article" variant="default" />, X does not apply reply settings. OpenQuok ignores <Badge text="who_can_reply_post" variant="param" /> for articles.

### Community posts

Set <Badge text="community" variant="param" /> or <Badge text="x.communityUrl" variant="param" /> to post into a community. Use a full community link or the numeric id. Omit the field to publish on your main timeline.

```text
https://x.com/i/communities/1493446837214187523
```

## X Premium and Verified on the channel

Long-form **articles** and reply modes <Badge text="subscribers" variant="default" /> / <Badge text="verified" variant="default" /> need an entitled X Premium account. If X rejects the publish, reconnect the channel after the account has Premium.

For **4,000** weighted characters on standard tweets (not articles), enable **Verified** on the connected channel in the dashboard. That flag maps to X Premium for length checks. See <a href="/docs/social-integration/x">X setup</a>.

## Long-form articles (X Premium)

Set <Badge text="post_type" variant="param" /> to <Badge text="article" variant="default" /> on the integration row. The root <Badge text="body" variant="param" /> is sanitized HTML (up to **100,000** characters). Images on the media strip and optional <Badge text="article_cover" variant="param" /> must be JPEG or PNG. GIF and video are rejected.

### Article HTML body

OpenQuok keeps these tags in the article body: <code>p</code>, <code>h1</code>, <code>h2</code>, <code>h3</code>, <code>ul</code>, <code>ol</code>, <code>li</code>, <code>strong</code>, <code>u</code>, <code>a</code>, and <code>img</code> (when the <code>src</code> is a public <code>https://</code> URL). Other tags are stripped or flattened.

- An <code>h3</code> heading is sent to X at the same level as <code>h2</code>.
- Images on <Badge text="media[]" variant="param" /> are placed **at the end** of the article after the HTML body.
- Inline pictures use <code>&lt;img src="https://…"&gt;</code>. OpenQuok uploads each allowed URL at publish time.

<Callout type="warning">
<p>Articles need an entitled X Premium account. Auth errors that mention creating or publishing articles mean the connected user lacks article access — reconnect with a Premium-enabled account.</p>
</Callout>

<Callout type="note">
<p><strong>Draft</strong> articles cannot include <Badge text="x.replies" variant="param" />. Use <Badge text="article_status: published" variant="param" /> when you need follow-up tweets, or remove replies.</p>
</Callout>

```bash
curl -X POST https://api.openquok.com/api/v1/public/posts \
  -H "Authorization: Bearer opo_your_programmatic_token" \
  -H "Content-Type: application/json" \
  -d '{
    "body": "<p>Opening paragraph.</p><h2>Section</h2><p>More detail.</p>",
    "scheduledAt": "2026-05-15T10:00:00.000Z",
    "status": "scheduled",
    "integrationIds": ["<x-integration-id>"],
    "isGlobal": true,
    "providerSettingsByIntegrationId": {
      "<x-integration-id>": {
        "post_type": "article",
        "article_title": "Ship notes for May",
        "article_status": "published",
        "article_cover": { "path": "media/cover.jpg" }
      }
    }
  }'
```

Upload cover assets with <Badge text="POST /public/upload" variant="path" /> and pass the returned <Badge text="path" variant="param" /> (and optional <Badge text="id" variant="param" />) on <Badge text="article_cover" variant="param" />.

### OpenQuok draft vs scheduled vs draft on X

Three different controls often get mixed up. Only the third applies to <strong>articles</strong>; standard tweets have no <Badge text="article_status" variant="param" />.

| Control | Where you set it | What happens |
| --- | --- | --- |
| **OpenQuok draft** | <Badge text="status: draft" variant="param" /> on <Badge text="POST /public/posts" variant="path" />, or <strong>Save as draft</strong> in the composer | Row stays in your workspace. <strong>Nothing is sent to X</strong> until you schedule with a due time. |
| **OpenQuok scheduled** | <Badge text="status: scheduled" variant="param" /> + <Badge text="scheduledAt" variant="param" /> (future ISO time), or <strong>Add to calendar</strong> | OpenQuok runs publish at that time. You still choose what X does via <Badge text="article_status" variant="param" />. |
| **Draft on X** | <Badge text="article_status: draft" variant="param" /> (or <Badge text="x.articleStatus: draft" variant="param" />) when <Badge text="post_type" variant="param" /> is <Badge text="article" variant="default" /> | At the <strong>scheduled</strong> due time, OpenQuok creates the long-form article in <strong>X’s article composer</strong> — it does <strong>not</strong> publish on the public timeline. Open the release link (or <code>x.com/compose/articles/edit/…</code>) on <strong>X for web</strong> to finish editing. |
| **Published on X** | <Badge text="article_status: published" variant="param" /> | At the scheduled due time, OpenQuok creates the article draft on X and immediately calls publish so it appears on the timeline (and can seed follow-up tweets). |

<Callout type="tip" title="Schedule a draft on X for later">
<p>To <strong>schedule</strong> an article that lands in <strong>X drafts</strong> at a specific time: set <Badge text="status: scheduled" variant="param" /> and a future <Badge text="scheduledAt" variant="param" />, set <Badge text="post_type: article" variant="param" />, and set <Badge text="article_status: draft" variant="param" />. Do not rely on OpenQuok <Badge text="status: draft" variant="param" /> alone — that only holds the row in OpenQuok until you schedule.</p>
</Callout>

<Callout type="note" title="X web vs mobile for article drafts">
<p>Article drafts created through OpenQuok show up in <strong>X on the web</strong> (article composer / edit URL). They do <strong>not</strong> appear in the <strong>X mobile app</strong> drafts list — use a browser on the same account, or set <Badge text="article_status: published" variant="param" /> when you want the post on your public timeline (visible on mobile as a normal post).</p>
</Callout>

Standard **posts** (tweets) do not support saving into the X compose draft tray through OpenQuok. Use <strong>Article</strong> mode for X-side drafts.

### Save an article as draft on X

Use <Badge text="article_status: draft" variant="param" /> when the article should land in X drafts instead of the public timeline. Combine with <Badge text="status: scheduled" variant="param" /> and a future <Badge text="scheduledAt" variant="param" /> to push the X draft at that time. You cannot attach <Badge text="x.replies" variant="param" /> to a draft article.

```bash
curl -X POST https://api.openquok.com/api/v1/public/posts \
  -H "Authorization: Bearer opo_your_programmatic_token" \
  -H "Content-Type: application/json" \
  -d '{
    "body": "<p>Work in progress.</p>",
    "scheduledAt": "2026-05-15T10:00:00.000Z",
    "status": "scheduled",
    "integrationIds": ["<x-integration-id>"],
    "isGlobal": true,
    "providerSettingsByIntegrationId": {
      "<x-integration-id>": {
        "post_type": "article",
        "article_title": "Draft notes",
        "article_status": "draft"
      }
    }
  }'
```

## Follow-up comments

Same-account quote-less replies use <Badge text="x.replies" variant="param" />. Optional <Badge text="media" variant="param" /> per row follows the same upload rules as the main post (up to four images or one video). Not combinable with <strong>draft</strong> articles.

## Cross-account plugs

| Plug id | Action |
| --- | --- |
| <Badge text="x-repost-post-users" variant="param" /> | Repost from other X channels in the workspace (no <Badge text="fields" variant="param" />) |

Configure on the **publishing** channel's <Badge text="x.crossAccountPlugs" variant="param" /> array. See <a href="/docs/automations/cross-account-plugs">Cross-account plugs</a>.

## Complete example

Post with reply audience and a two-part thread:

```bash
curl -X POST https://api.openquok.com/api/v1/public/posts \
  -H "Authorization: Bearer opo_your_programmatic_token" \
  -H "Content-Type: application/json" \
  -d '{
    "body": "1/2 — setup",
    "scheduledAt": "2026-05-15T10:00:00.000Z",
    "status": "scheduled",
    "integrationIds": ["<x-integration-id>"],
    "isGlobal": true,
    "providerSettingsByIntegrationId": {
      "<x-integration-id>": {
        "x": {
          "whoCanReplyPost": "following",
          "replies": [
            { "message": "2/2 — payoff", "delaySeconds": 90 }
          ]
        }
      }
    }
  }'
```

## Related

<CardGrid>
<LinkCard title="Provider settings overview" description="All networks, authentication, and multi-channel payloads" href="/docs/public-api-providers" />
<LinkCard title="X MCP examples" description="schedulePostTool recipes for tweets, articles, and threads" href="/docs/mcp-examples/x" />
<LinkCard title="X CLI examples" description="openquok recipes for images, threads, and cross-account reposts" href="/docs/cli-examples/x" />
<LinkCard title="X setup" description="OAuth app, callback URL, and env keys" href="/docs/social-integration/x" />
<LinkCard title="Cross-account plugs" description="Acting channels, delayMs, and plug catalog" href="/docs/automations/cross-account-plugs" />
<LinkCard title="Threads and comments" description="Follow-up delay semantics across networks" href="/docs/creating-posts/threads-and-comments" />
<LinkCard title="Media rules" description="X media rules and character caps" href="/docs/platforms/media-rules" />
</CardGrid>
