---
title: X
description: OpenQuok MCP examples for X — tweets, long-form articles, media, and multi-part threads.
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
| Max content length | 280 weighted (4000 when Verified); **100,000** for articles |
| Required attachments | None for standard posts; articles need title and status in settings |
| Settings reference | <a href="/docs/public-api-providers/x">X provider settings</a> |

<Callout type="note" title="Reply audience in settings">
<p>To allow anyone to reply, <strong>omit</strong> <Badge text="who_can_reply_post" variant="param" />. Do not send <Badge text="everyone" variant="default" /> — OpenQuok ignores that value. Use <Badge text="following" variant="default" />, <Badge text="mentionedUsers" variant="default" />, <Badge text="subscribers" variant="default" />, or <Badge text="verified" variant="default" /> when you need a limit. <Badge text="subscribers" variant="default" /> and <Badge text="verified" variant="default" /> need X Premium on the connected account.</p>
</Callout>

## Schedule a post to X

> Schedule a post to X for tomorrow at 10am UTC: Excited to announce our new feature!

The agent calls <Badge text="integrationList" variant="default" />, optionally <Badge text="integrationSchema" variant="default" /> with <Badge text="platform: x" variant="param" />, then <Badge text="schedulePostTool" variant="default" />:

```json
{
  "type": "schedule",
  "date": "2026-06-27T10:00:00.000Z",
  "socialPost": [
    {
      "integration": "<x-integration-id>",
      "postsAndComments": ["Excited to announce our new feature!"]
    }
  ]
}
```

### Restrict who can reply

Add <Badge text="settings" variant="param" /> only when you need a limit:

```json
{
  "type": "schedule",
  "date": "2026-06-27T10:00:00.000Z",
  "socialPost": [
    {
      "integration": "<x-integration-id>",
      "postsAndComments": ["Team-only update."],
      "settings": { "who_can_reply_post": "following" }
    }
  ]
}
```

## Post with an image URL

> Schedule a tweet with this image https://example.com/launch.jpg and text "Launch day."

```json
{
  "type": "schedule",
  "date": "2026-06-27T10:00:00.000Z",
  "socialPost": [
    {
      "integration": "<x-integration-id>",
      "postsAndComments": ["Launch day."],
      "attachments": ["https://example.com/launch.jpg"]
    }
  ]
}
```

<Callout type="tip" title="Attach media in chat">
<p>Instead of a public URL in your prompt, attach the image directly in your MCP client chat — then ask the agent to schedule the tweet with that file and your caption.</p>
</Callout>

## Schedule a long-form article (X Premium)

> Schedule an X article for next Monday at 9am UTC with title "January ship notes", publish it on X (not a draft), body HTML with an opening paragraph and a section heading "What shipped", and use uploadFromUrl for a cover image.

The connected X account must have X Premium article access. Use **one** string in <Badge text="postsAndComments" variant="param" /> for the HTML body. Pass article fields in <Badge text="settings" variant="param" />:

```json
{
  "type": "schedule",
  "date": "2026-06-30T09:00:00.000Z",
  "socialPost": [
    {
      "integration": "<x-integration-id>",
      "postsAndComments": [
        "<p>We shipped three improvements this month.</p><h2>What shipped</h2><p>Scheduling, articles, and faster uploads.</p>"
      ],
      "settings": {
        "post_type": "article",
        "article_title": "January ship notes",
        "article_status": "published",
        "article_cover": { "path": "media/cover.jpg" }
      }
    }
  ]
}
```

<Callout type="warning" title="X Premium required">
<p>Articles fail when the connected profile lacks article access on X. Reconnect the channel after the account has Premium.</p>
</Callout>

<Callout type="note" title="Articles vs threads">
<p>Do not add extra strings to <Badge text="postsAndComments" variant="param" /> for an article unless you publish with <Badge text="article_status: published" variant="param" /> and you intend follow-up tweets. Extra strings become <Badge text="x.replies" variant="param" />. <strong>Draft</strong> articles cannot have replies. See <a href="/docs/public-api-providers/x#long-form-articles-x-premium">X provider settings — articles</a>.</p>
</Callout>

## Schedule an article as draft on X

> Schedule an X Premium article for Friday at 9am UTC titled "February draft notes" with HTML body and save it as a **draft on X** (not on the public timeline). I will finish editing in X on the web later.

Use <Badge text="type: schedule" variant="param" /> with a future <Badge text="date" variant="param" />. Set <Badge text="article_status: draft" variant="param" /> — not the same as an OpenQuok-only draft row. At the due time OpenQuok creates the article in the X drafts flow.

```json
{
  "type": "schedule",
  "date": "2026-06-27T09:00:00.000Z",
  "socialPost": [
    {
      "integration": "<x-integration-id>",
      "postsAndComments": [
        "<p>Work in progress.</p><h2>Outline</h2><p>Polish in the X app before publishing.</p>"
      ],
      "settings": {
        "post_type": "article",
        "article_title": "February draft notes",
        "article_status": "draft"
      }
    }
  ]
}
```

<Callout type="note" title="Not for standard tweets">
<p>Only <strong>Article</strong> mode supports a draft on X. Regular tweets cannot be scheduled into the X compose draft tray through OpenQuok. That draft is available on <strong>X for web</strong>, not in the X <strong>mobile</strong> app — see <a href="/docs/public-api-providers/x#openquok-draft-vs-scheduled-vs-draft-on-x">X provider settings</a>.</p>
</Callout>

Terminology: <a href="/docs/public-api-providers/x#openquok-draft-vs-scheduled-vs-draft-on-x">OpenQuok draft vs scheduled vs draft on X</a>.

## Create a thread

> Draft a three-part X thread: hook, two lessons learned, and a call to action.

Add multiple items to <Badge text="postsAndComments" variant="param" />. The first string is the root tweet. The rest become same-account replies (with <Badge text="delaySeconds: 0" variant="param" /> unless you set <Badge text="x.replies" variant="param" /> in settings):

```json
{
  "type": "schedule",
  "date": "2026-06-27T10:00:00.000Z",
  "socialPost": [
    {
      "integration": "<x-integration-id>",
      "postsAndComments": [
        "Thread: 5 things I learned this week",
        "1. Consistency beats intensity",
        "2. Start before you're ready"
      ]
    }
  ]
}
```

<Callout type="tip" title="Weighted character counting">
<p>X counts URLs and some characters differently than plain length. Ask the agent to call <Badge text="integrationSchema" variant="default" /> first if you are near the limit.</p>
</Callout>

## Cross-account repost

> Schedule a tweet from my brand X account tomorrow at 10am with body "Main tweet from our brand account" — then have my other X account repost it two minutes after publish. Use integrationList to find both channel IDs.

Cross-account reposts belong in <Badge text="settings" variant="param" /> on the **publishing** channel — not as extra <Badge text="postsAndComments" variant="param" /> strings. List acting channel UUIDs in <Badge text="integrationIds" variant="param" /> inside <Badge text="x.crossAccountPlugs" variant="param" />:

```json
{
  "type": "schedule",
  "date": "2026-06-27T10:00:00.000Z",
  "socialPost": [
    {
      "integration": "<x-publish-integration-id>",
      "postsAndComments": ["Main tweet from our brand account"],
      "settings": {
        "x": {
          "crossAccountPlugs": [
            {
              "plugName": "x-repost-post-users",
              "enabled": true,
              "delayMs": 120000,
              "integrationIds": ["<x-other-integration-id>"],
              "fields": {}
            }
          ]
        }
      }
    }
  ]
}
```

<Callout type="note" title="Repost, not reply">
<p>X cross-account plugs <strong>repost</strong> the published tweet from acting channels. They do not post reply comments from another account. Use <Badge text="postsAndComments" variant="param" /> for same-account thread replies. See <a href="/docs/cli-examples/x">CLI examples — X</a> for the same <Badge text="x-repost-post-users" variant="default" /> shape.</p>
</Callout>

## Global plug when likes hit a threshold

> On my X channel, create a global plug that replies "Appreciate the support!" when a tweet gets 100 likes — use integrationList first.

Global plugs are channel-level rules that fire when a **published** post's likes reach a threshold. OpenQuok checks every six hours, up to three times per post.

1. Call <Badge text="integrationList" variant="default" /> and pick the X channel UUID.
2. Call <Badge text="plugsCatalog" variant="default" /> and read field names for <Badge text="autoPlugPost" variant="default" /> or <Badge text="autoRepostPost" variant="default" /> on <Badge text="x" variant="default" />.
3. Call <Badge text="plugsUpsert" variant="default" />.

### Auto-reply when likes hit 100

```json
{
  "integrationId": "<x-integration-id>",
  "func": "autoPlugPost",
  "fields": [
    { "name": "likesAmount", "value": "100" },
    { "name": "post", "value": "Appreciate the support — link in bio!" }
  ]
}
```

### Auto-repost when likes hit 100

```json
{
  "integrationId": "<x-integration-id>",
  "func": "autoRepostPost",
  "fields": [
    { "name": "likesAmount", "value": "100" }
  ]
}
```

## Pause or delete a global rule

> Disable the global plug with id abc123 on my workspace.

```json
{
  "plugId": "<plug-id>",
  "activated": false
}
```

Call <Badge text="plugsActivate" variant="default" /> with <Badge text="activated: true" variant="param" /> to re-enable. Call <Badge text="plugsDelete" variant="default" /> to remove the row permanently.

<Callout type="note" title="Internal vs global">
<p><Badge text="schedulePostTool.settings" variant="param" /> handles <strong>per-post</strong> cross-account reposts via <Badge text="x.crossAccountPlugs" variant="param" />. <Badge text="plugsUpsert" variant="default" /> handles <strong>channel-level</strong> rules that watch likes on future publishes.</p>
</Callout>

## Related

<CardGrid>
<LinkCard title="X provider settings" description="post_type, articles, reply audience, and x.replies field tables" href="/docs/public-api-providers/x" />
<LinkCard title="X setup" description="OAuth 1.0a Native App credentials and callback URLs" href="/docs/social-integration/x" />
<LinkCard title="CLI examples" description="openquok posts:create recipes for threads and analytics" href="/docs/cli-examples/x" />
<LinkCard title="Cross-account plugs" description="Other connected X accounts repost after publish" href="/docs/automations/cross-account-plugs" />
<LinkCard title="Global plugs" description="Channel rules when likes reach a threshold" href="/docs/automations/global-plugs" />
<LinkCard title="Tools reference — Global plugs" description="plugsCatalog, plugsList, plugsUpsert, plugsActivate, plugsDelete" href="/docs/mcp-references/tools#global-plugs" />
<LinkCard title="MCP overview" description="Bulk schedule and multi-channel workflows" href="/docs/mcp-examples" />
</CardGrid>