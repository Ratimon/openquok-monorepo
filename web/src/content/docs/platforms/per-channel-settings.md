---
title: Per-channel settings
description: Composer Settings for social networks — and where directory launch stores per-site fields instead.
order: 3
lastUpdated: 2026-12-31
sidebar:
  label: Per-channel settings
---

<script>
import { Badge, Callout, CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Per-channel settings

> Composer **Settings** for **social posting** only — not directory product profiles.

Open **Settings** in the purple accordion while that **social** channel is focused. Required fields block save until you fill them. API and CLI payloads use <Badge text="providerSettingsByIntegrationId" variant="param" /> — field names are in <a href="/docs/public-api-providers">Provider settings</a>. Media and character caps are in <a href="/docs/platforms/media-rules">Media rules</a>.

## Directory launch — product profile fields

**PeerPush**, **Uneed**, and other directory destinations have **no** composer **Settings** panel and no <Badge text="providerSettingsByIntegrationId" variant="param" /> row on scheduled posts.

| Topic | Social (sections below) | Directory launch |
| --- | --- | --- |
| **Where you configure** | Composer **Settings** per integration | <a href="/account/products">My Products</a> business profile |
| **Per-site differences** | One integration UUID per connected account | **Main** profile plus optional **variant** per <Badge text="directorySiteKey" variant="param" /> (<Badge text="peerpush" variant="param" />, <Badge text="uneed" variant="param" />, …) |
| **Programmatic API** | <Badge text="POST /public/posts" variant="path" /> + provider settings | <Badge text="/public/directory-launch/profiles*" variant="path" /> — see <a href="/docs/apis-directory-launch">Directory launch API</a> |

<p>Field mapping and extension handoff: <a href="/docs/directory-integration">Directory integration</a>. Variants: <a href="/docs/directory-submission/profile-variants">Profile variants</a>. Connect model: <a href="/docs/platforms/connect-rules#directory-launch-platforms">Connect rules → Directory launch platforms</a>.</p>

## Social posting — network settings

### X

Channel key: <Badge text="x" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Post type** | <strong>Post</strong> (standard tweet) or <strong>Article</strong> (long-form HTML on X Premium) |
| **Article title** | Required when post type is <strong>Article</strong> |
| **Article status** | <strong>Save as draft on X</strong> or <strong>Publish immediately</strong> (on X) — required for articles; applies when OpenQuok publishes at the scheduled due time, not when you save in the composer |
| **Article cover** | Optional hero image uploaded in Settings (JPEG/PNG; not GIF) |
| **Who can reply** | Limit replies to following, mentioned users, subscribers, or verified accounts — <strong>Post</strong> only |
| **Community** | Post into an X community (paste the community URL) — <strong>Post</strong> only |
| **Made with AI** | Disclosure when content was AI-generated — <strong>Post</strong> only |
| **Paid partnership** | Paid partnership disclosure — <strong>Post</strong> only |
| **Thread finisher** | Optional closing reply after all scheduled follow-ups — <strong>Post</strong> only |

<Callout type="note">
<p><strong>Article</strong> mode hides reply audience, community, disclosure toggles, and thread finisher. The caption editor stays on the <strong>HTML</strong> row with up to <strong>100,000</strong> characters; only <strong>images</strong> are allowed on the media strip and cover (no video). X Premium on the connected account is required. API keys: <Badge text="post_type" variant="param" />, <Badge text="article_title" variant="param" />, <Badge text="article_status" variant="param" />, <Badge text="article_cover" variant="param" /> — see <a href="/docs/public-api-providers/x">X Settings</a>.</p>
</Callout>

<Callout type="tip" title="Schedule an article into X drafts">
<p><strong>Save as draft</strong> in the composer footer only keeps the post in OpenQuok — it does not create anything on X. To schedule work that lands in <strong>X’s article composer</strong> at a due time: pick <strong>Article</strong>, set <strong>Article status</strong> to <strong>Save as draft on X</strong>, write the HTML body, then <strong>Add to calendar</strong> with your publish time. At that time OpenQuok sends the article to X as a draft (not on the public timeline). Choose <strong>Publish immediately</strong> under Article status when the scheduled run should publish on X instead. Draft-on-X articles cannot use follow-up replies — use Published or remove follow-ups. Details: <a href="/docs/public-api-providers/x#openquok-draft-vs-scheduled-vs-draft-on-x">OpenQuok draft vs scheduled vs draft on X</a>.</p>
</Callout>

<Callout type="note" title="Where to find the draft on X">
<p><strong>Save as draft on X</strong> opens the draft in <strong>X on the web</strong> (link from OpenQuok after publish). It is <strong>not</strong> listed in the X <strong>mobile</strong> app’s drafts — edit in a browser, or use <strong>Publish immediately</strong> for a timeline post on web and mobile.</p>
</Callout>

### TikTok

Channel key: <Badge text="tiktok" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Content posting method** | <Badge text="DIRECT_POST" variant="param" /> publishes to the profile; <Badge text="UPLOAD" variant="param" /> sends a draft to the TikTok inbox for in-app review |
| **Privacy level** | Who can view the post |
| **Photo title** | Required for photo carousels; **≤90** characters |
| **Duet / Stitch / Comment** | Interaction toggles on the published post |
| **Brand content** | Organic and paid brand toggles when applicable |
| **Made with AI** | Video disclosure when required |

<Callout type="warning">
<p><strong>UPLOAD</strong> does not publish to the profile. You must finish and publish in the TikTok app within 24 hours. In upload mode, TikTok ignores privacy and interaction settings except the title.</p>
</Callout>

TikTok does not support scheduled follow-up comments.

### Instagram (Business and Standalone)

Channel keys: <Badge text="instagram-business" variant="param" />, <Badge text="instagram-standalone" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Post type** | Feed post or **Story** |
| **Trial reel** | Single-video trial reel (not combinable with Story) |
| **Graduation strategy** | How a trial reel graduates when performance thresholds are met |
| **Collaborators** | Invite collaborators on feed posts (not on Story or carousel) |
| **AI disclosure** | Self-disclose AI-generated or AI-edited content on feed posts, Reels, Stories, and carousels (carousel parent only — not per slide) |

<Callout type="warning">
Instagram (Business) connects through Meta and requires a linked Facebook Page during OAuth. Instagram (Standalone) uses Instagram Login with a separate developer app on self-host.
</Callout>

### LinkedIn and LinkedIn Page

Channel keys: <Badge text="linkedin" variant="param" />, <Badge text="linkedin-page" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Post as images carousel** | **≥2 images**, no video — OpenQuok builds a PDF document carousel at publish time |
| **Carousel name** | Optional document title for the carousel |

<Callout type="note">
<p>Follow-up comments are text-only. <strong>LinkedIn Page</strong> exposes account and per-post analytics, while personal <strong>LinkedIn</strong> does not. See <a href="/docs/platforms/analytics">Platforms → Analytics</a>.</p>
</Callout>


### YouTube

Channel key: <Badge text="youtube" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Title** | **2–100** characters (required) |
| **Privacy** | Public, unlisted, or private |
| **Made for kids** | COPPA self-declaration |
| **Made with AI** | Disclosure for realistic altered or synthetic video (YouTube <Badge text="containsSyntheticMedia" variant="param" /> on upload) |
| **Tags** | Optional video tags |
| **Custom thumbnail** | Optional still image (Settings — not the media strip) |

<Callout type="note">
<p>The caption field is the video <strong>description</strong> (up to <strong>5,000</strong> characters). Exactly <strong>one MP4</strong> belongs on the media strip.</p>
</Callout>

### Facebook Page

Channel key: <Badge text="facebook" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Embedded URL** | Optional link preview on **text-only** posts (ignored when photos or video are attached) |
| **Post type** | Feed post or **Story** |
| **AI disclosure** | Self-disclose AI-generated or AI-edited content on feed posts and Reels (not Stories) |

<Callout type="note">
Follow-up comments support <strong>one image</strong> each (no video). OpenQuok does <strong>not</strong>  ship coloured background text posts.
</Callout>

### Threads

Channel key: <Badge text="threads" variant="param" />

Thread finisher, delayed engagement reply, and plug options live in Settings. See <a href="/docs/creating-posts/threads-and-comments">Threads and comments</a>.

| Setting | Purpose |
| --- | --- |
| **Made with AI** | Self-disclose AI-generated or AI-edited content on the root post and carousels (Meta <Badge text="is_made_with_ai" variant="param" /> on container create; not on carousel item children). Follow-up parts inherit the same flag when the root post had disclosure enabled. |

### Bluesky

Channel key: <Badge text="bluesky" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Who can reply** | Thread gate after publish: everyone (default), accounts you mention, accounts you follow, your followers, or nobody |
| **Quote post** | Optional <code>bsky.app</code> URL — embeds another post; not with media or a link card |
| **Link card URL** | Optional external preview on <strong>text-only</strong> posts; optional title and description |
| **Follow-up comments** | Same-account reply chain — not in this panel; see <a href="/docs/creating-posts/threads-and-comments">Threads and comments</a> |

API keys for the table above live under the <Badge text="bluesky" variant="default" /> bucket in <Badge text="providerSettingsByIntegrationId" variant="param" />. See <a href="/docs/public-api-providers/bluesky">Bluesky Settings</a>.

### Dev.to

Channel key: <Badge text="devto" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Title** | **≥2** characters (required) |
| **Tags** | Up to **four** tags |
| **Article status** | <strong>Save as draft on Dev.to</strong> or <strong>Publish immediately</strong> — applies when OpenQuok publishes at the scheduled due time, not when you save in the composer |
| **Cover image** | Optional hero image |
| **Canonical URL** | Optional canonical link |
| **Series** | Optional series name |
| **Organization** | Post under a Dev.to organization when applicable |

<Callout type="tip" title="Schedule a draft on Dev.to">
<p><strong>Save as draft</strong> in the composer footer only keeps the post in OpenQuok — it does not create anything on Dev.to. To schedule work that lands as a <strong>Dev.to draft</strong> at a due time: set <strong>Article status</strong> to <strong>Save as draft on Dev.to</strong>, write the markdown body, then <strong>Add to calendar</strong>. At that time OpenQuok sends <Badge text="published: false" variant="param" /> to Forem. Choose <strong>Publish immediately</strong> when the scheduled run should go live in feeds (default). API keys: <Badge text="article_status" variant="param" /> or <Badge text="published" variant="param" /> — see <a href="/docs/public-api-providers/devto#openquok-draft-vs-scheduled-vs-draft-on-devto">Dev.to Settings</a>.</p>
</Callout>

### Skool

Channel key: <Badge text="skool" variant="param" />

| Setting | Purpose |
| --- | --- |
| **Title** | Post title (**required**, min **1** character) — separate from the caption body |
| **Group** | Target Skool group id (**required**) — picker or <Badge text="integrations:trigger" variant="default" /> <Badge text="groups" variant="default" /> |
| **Category** | Category (label) id for that group (**required** on most communities) — picker or <Badge text="label" variant="default" /> tool with group id |
| **Follow-up comments** | Same-account comment chain after publish — see <a href="/docs/creating-posts/threads-and-comments">Threads and comments</a> |

<Callout type="note">
<p>Skool rejects posts without a <strong>category</strong> when the group requires one. Pick a category in Settings before you schedule.</p>
</Callout>

Connect with the <a href="/docs/installation/chrome-extension">OpenQuok browser extension</a> while signed in on the platform site. Settings map to the <Badge text="skool" variant="default" /> bucket in <Badge text="providerSettingsByIntegrationId" variant="param" />. See <a href="/docs/public-api-providers/skool">Skool Settings</a>.

## Platform details

Most platforms behave as you expect. These rules catch people out often.

### LinkedIn: carousels are PDFs

A LinkedIn carousel needs **at least two images and no video**. OpenQuok combines your images into a PDF and uploads it as a document share.

<Callout type="warning">
You do not upload a PDF yourself. Comments on LinkedIn are <strong>text-only</strong>.
</Callout>

### TikTok: direct post vs upload

- **Direct post** publishes to the account and applies your privacy and interaction settings.

- **Inbox Upload** sends media to the TikTok app inbox only. Duet, stitch, and AI disclosure apply to video,while some photo-only settings apply to carousels.

![Your Inbox in Tiktok App](/docs/_assets/cli-examples/tiktok-inbox.webp)

### Instagram: stories and trial reels

- A scheduled Instagram post needs **at least one** attachment.

- A story or trial reel must be **exactly one** video or image.

- Carousels allow up to **ten** items.

## Related

<CardGrid>
<LinkCard title="Platforms overview" description="Social vs directory rules and identifiers" href="/docs/platforms" />
<LinkCard title="Media rules" description="Social attachments and character caps" href="/docs/platforms/media-rules" />
<LinkCard title="Directory integration" description="Per-directory profile fields and autofill" href="/docs/directory-integration" />
<LinkCard title="Provider settings" description="API field names for social posts" href="/docs/public-api-providers" />
<LinkCard title="Links and validation" description="Save-time errors when a required field is missing" href="/docs/creating-posts/links-and-validation" />
</CardGrid>
