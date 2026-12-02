---
title: Overview - CLI Examples
description: OpenQuok CLI workflows — copy-paste examples for scheduling, posts management, analytics, plugs, directory launch, and per-platform recipes.
order: 0
lastUpdated: 2026-11-28
sidebar:
  label: Overview
---

<script>
import { Badge, Callout, CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## What is in this section

Copy-pasteable recipes for the `openquok` CLI grouped by social network or directory launch platform. Social pages chain <a href="/docs/cli-usages/integrations"><Badge text="integrations:list" variant="default" /></a>, <a href="/docs/cli-usages/media-upload"><Badge text="upload" variant="default" /></a>, and <a href="/docs/cli-usages/managing-posts"><Badge text="posts:create" variant="default" /></a> into the kind of scripts AI agents and CI jobs actually run. Directory pages use <a href="/docs/cli-usages/directory-launch"><Badge text="directory:*" variant="default" /></a> for product profiles, variants, and listing readiness before you submit on the launch site.

<Callout type="note">
<p>OpenQuok ships first-party <strong>social</strong> providers for <strong>Meta Threads</strong>, <strong>Facebook Page</strong>, <strong>Instagram</strong> (Business and Standalone), <strong>YouTube</strong>, <strong>TikTok</strong>, <strong>X</strong>, <strong>Dev.to</strong>, and <strong>Bluesky</strong>. Additional social pages appear when new providers land in <Badge text="backend/integrations/providers/" variant="path" />.</p>
</Callout>

### Social channels

<CardGrid>
<LinkCard title="Facebook Page" description="Text, photos, links, and follow-up comments for Facebook Pages" href="/docs/cli-examples/facebook" />
<LinkCard title="Instagram" description="Feed, reels, stories, and carousels for Business or Standalone accounts" href="/docs/cli-examples/instagram" />
<LinkCard title="Meta Threads" description="Text and media posts, timed follow-up comments, what to do when publish metadata is incomplete, and analytics" href="/docs/cli-examples/threads" />
<LinkCard title="YouTube" description="MP4 uploads with title, privacy, tags, thumbnail, and analytics" href="/docs/cli-examples/youtube" />
<LinkCard title="TikTok" description="Videos and photo carousels with privacy and settings" href="/docs/cli-examples/tiktok" />
<LinkCard title="X" description="Tweets, media, thread replies, finisher, and analytics" href="/docs/cli-examples/x" />
<LinkCard title="Dev.to" description="Markdown articles with title, tags, canonical URL, and organization" href="/docs/cli-examples/devto" />
<LinkCard title="Bluesky" description="Text, images, video, and bluesky.replies follow-ups" href="/docs/cli-examples/bluesky" />
<LinkCard title="Skool" description="Title, group, label, images, and skool.replies follow-ups (extension connect)" href="/docs/cli-examples/skool" />
<LinkCard title="Reddit" description="Manual channel, markdown, subreddit and title settings, media handoff, awaiting member on reddit.com" href="/docs/cli-examples/reddit" />
</CardGrid>

<Callout type="note" title="Directory launch is not posts:create">
<p><strong>Directory launch</strong> recipes prepare your product on <a href="/account/products">My Products</a> for every shipped directory site (see the cards below). They use <Badge text="directory:*" variant="default" /> commands, not <Badge text="posts:create" variant="default" />. You submit on the directory site with the browser extension.</p>
</Callout>

<Callout type="tip" title="Main profile and site copy">
<p>Your <strong>main product profile</strong> is the default product record. A <strong>directory variant</strong> is an optional per-site copy (for example PeerPush or Uneed). Use <Badge text="directory:profiles:list --main-only" variant="default" /> when you need the main id before <Badge text="directory:variants:ensure" variant="default" />.</p>
<p>See <a href="/docs/getting-started/glossary#directory-launch">Glossary — Directory launch</a>.</p>
</Callout>

### Directory launch

<CardGrid>
<LinkCard title="PeerPush" description="Product profiles, peerpush variants, listing summary, and cached directory SEO" href="/docs/cli-examples/peerpush" />
<LinkCard title="Uneed" description="Product profiles, uneed variants, listing summary, and cached directory SEO" href="/docs/cli-examples/uneed" />
<LinkCard title="Open Launch" description="Product profiles, open-launch variants, tech stack readiness, and cached directory SEO" href="/docs/cli-examples/open-launch" />
<LinkCard title="TinyLaunch" description="Product profiles, tinylaunch variants, category readiness, and cached directory SEO" href="/docs/cli-examples/tinylaunch" />
<LinkCard title="Fazier" description="Product profiles, fazier variants, company page and product listing readiness" href="/docs/cli-examples/fazier" />
<LinkCard title="DevHunt" description="Product profiles, devhunt variants, developer-tool readiness, and cached directory SEO" href="/docs/cli-examples/devhunt" />
<LinkCard title="Nick Launches" description="Product profiles, nick-launches variants, maker profile readiness, and cached directory SEO" href="/docs/cli-examples/nick-launches" />
<LinkCard title="IndieHub" description="Product profiles, indiehub variants, Basic and Pro listing readiness" href="/docs/cli-examples/indiehub" />
<LinkCard title="AlternativeTo" description="Product profiles, alternativeto variants, listing and profile readiness" href="/docs/cli-examples/alternativeto" />
<LinkCard title="Trustpilot" description="Product profiles, trustpilot variant, company profile readiness on Trustpilot Business" href="/docs/cli-examples/trustpilot" />
<LinkCard title="StartupInspire" description="Product profiles, startupinspire variants, free and paid listing readiness" href="/docs/cli-examples/startupinspire" />
<LinkCard title="Random SaaS" description="Product profiles, randomsaas variants, free and Premium listing readiness" href="/docs/cli-examples/randomsaas" />
</CardGrid>

## Conventions used in these pages

- Where examples show <Badge text="$THREADS_ID" variant="param" />, <Badge text="$INSTAGRAM_ID" variant="param" />, <Badge text="$YT_ID" variant="param" />, or <Badge text="$DEVTO_ID" variant="param" />, populate them with an integration UUID from <Badge text="openquok integrations:list" variant="default" />

```bash
THREADS_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="threads") | .id')
INSTAGRAM_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier | startswith("instagram")) | .id')
YT_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="youtube") | .id')
DEVTO_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="devto") | .id')
REDDIT_ID=$(openquok integrations:list | jq -r '.[] | select(.identifier=="reddit") | .id')
```

- The `--providerSettingsByIntegrationId` payloads shown match the JSON shapes the backend's provider modules expect today. If a key is missing or renamed, fetch the canonical schema with <a href="/docs/cli-usages/integrations"><Badge text="integrations:settings" variant="default" /></a> before scripting a batch.
- All examples assume you're already authenticated — see <a href="/docs/getting-started-for-cli/authentication">CLI authentication</a> for OAuth device flow or programmatic token setup.

## Related Section(s)

<CardGrid>
<LinkCard title="CLI Usage" description="Command-by-command reference for every `openquok` verb" href="/docs/cli-usages" />
<LinkCard title="Other skills" description="Sibling pipelines such as openquok-tiktok-slideshow" href="/docs/other-skills" />
<LinkCard title="Social integrations" description="One-time connect setup (OAuth or API key) before the CLI can reach a channel" href="/docs/social-integration" />
<LinkCard title="Public API" description="REST endpoints and OAuth used by the CLI and SDK" href="/docs/getting-started-for-public-api" />
</CardGrid>
