---
title: Random SaaS directory launch
description: Random SaaS free listing and Premium launch from OpenQuok — submit autofill, dofollow checks, and submission tracking.
order: 12
lastUpdated: 2026-12-02
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
import {
	getPublicBrowserExtensionChromeStoreCtaHref,
	PUBLIC_BROWSER_EXTENSION_CHROME_STORE_DOCS_LINK_LABEL
} from '$lib/content/constants/landing/browser-extension-chrome-cta';

const chromeWebStoreHref = getPublicBrowserExtensionChromeStoreCtaHref();
const chromeWebStoreLinkLabel = PUBLIC_BROWSER_EXTENSION_CHROME_STORE_DOCS_LINK_LABEL;
</script>

## Overview

**Random SaaS** (<DocsExternalLink href="https://randomsaas.com">randomsaas.com</DocsExternalLink>) is a SaaS discovery directory with a free listing queue and a one-time Premium path. OpenQuok supports **extension-assisted** submits: your business profile on <a href="/account/products">My Products</a> feeds the product submit wizard on Random SaaS after you sign in. You review autofilled fields, choose Free or Premium on Random SaaS, complete checkout when needed, and submit the listing yourself.

<Callout type="warning">
<p>OpenQuok does not charge Random SaaS fees or publish for you. Premium is $19 one-time on Random SaaS. Confirm <DocsExternalLink href="https://randomsaas.com/pricing">pricing</DocsExternalLink> before you pay.</p>
</Callout>

<Callout type="note">
<p>Premium listings get a <strong>dofollow</strong> website button per Random SaaS pricing FAQ. Free listings use <strong>nofollow</strong> on the primary website CTA. After publish, open your live <code>randomsaas.com/…</code> page and confirm <code>rel</code> on the website button — see <a href="/build-backlinks/randomsaas">Build backlinks — Random SaaS</a>.</p>
</Callout>

## Launch variants in OpenQuok

| Variant | Typical start page | When to pick it |
| --- | --- | --- |
| **Free listing** | <DocsExternalLink href="https://randomsaas.com/pricing">randomsaas.com/pricing</DocsExternalLink> | You accept the long queue (typically 30 days or longer) and nofollow on the website CTA |
| **Premium listing** | <DocsExternalLink href="https://randomsaas.com/submit">randomsaas.com/submit</DocsExternalLink> | You want $19 Premium, dofollow, and faster go-live (~12 hours after checkout) |

Both variants share the same submit form mapping. Plan choice and payment stay on Random SaaS. Each variant is a separate destination on your product profile. Readiness and submitted counts are tracked per variant. See <a href="/docs/directory-submission/track-submissions">Track submissions</a>.

## Profile fields to prepare

Before you click <Badge text="Launch to directory" variant="new" /> → Random SaaS, fill the product profile with:

- **Name** (product name)
- **Tagline** (one-line pitch)
- **Description** (rich HTML where the composer exposes it)
- **Website** URL
- **Logo**
- **Screenshots** — gallery images on the Media tab (`profile_data.gallery_urls`)
- **Category** — Random SaaS category from the Discovery tab (`profile_data.category`)

The readiness badge on the Random SaaS card lists anything still missing. Fix gaps in the profile editor instead of retyping on randomsaas.com.

<Callout type="note">
<p><strong>Sign-in</strong> (magic link or Google), <strong>Free vs Premium</strong> plan choice, Premium checkout, and final submit stay manual on Random SaaS — OpenQuok does not autofill payment or plan toggles.</p>
</Callout>

## Launch workflow

<Steps
	howToName="Launch on Random SaaS from OpenQuok"
	howToDescription="Install the extension, autofill from your business profile, complete plan and checkout on randomsaas.com, and save the listing URL in My Products."
>

### Install the extension

Install from the <DocsExternalLink href={chromeWebStoreHref}>{chromeWebStoreLinkLabel}</DocsExternalLink> listing in Chrome (or follow <a href="/docs/installation/chrome-extension">Browser extension</a> for source builds) and pin the OpenQuok extension for directory autofill.

### Open your product profile

On <a href="/account/products">My Products</a>, select the business profile you want to launch.

### Start free listing or Premium listing

Choose <strong>Free listing</strong> or <strong>Premium listing</strong> on the Random SaaS destination card.

### Sign in on Random SaaS when prompted

Random SaaS uses magic link or Google sign-in on the submit path. Sign in on randomsaas.com before you rely on autofill.

### Review the submit form

Open the Random SaaS tab from the extension. Confirm autofilled name, tagline, website, description, logo, screenshots, and category.

### Complete plan choice, checkout, and submit

For Premium, finish $19 checkout on Random SaaS after you choose Premium on the submit flow. For Free, follow the Free path from <DocsExternalLink href="https://randomsaas.com/pricing">pricing</DocsExternalLink> or submit, then wait for queue approval.

### Mark complete and save the listing URL

Return to OpenQuok. Mark the launch complete and paste the live <strong>listing URL</strong> when Random SaaS publishes your product page.

</Steps>

## Editorial catalog and marketing pages

| Page | Use |
| --- | --- |
| <a href="/channels/randomsaas">Random SaaS on Channels</a> | Product positioning, FAQs, and trial CTA |
| <a href="/build-backlinks/randomsaas">Random SaaS on Build Backlinks</a> | Dofollow, cost notes, and bookmarking for outreach |

## Related

<CardGrid>
<LinkCard title="Directory submission overview" description="Full launch workflow" href="/docs/directory-submission" />
<LinkCard title="TinyLaunch integration" description="Premium and Standard create-startup autofill" href="/docs/directory-integration/tinylaunch" />
<LinkCard title="StartupInspire integration" description="Free listing and Starter launch" href="/docs/directory-integration/startupinspire" />
<LinkCard title="Open Launch integration" description="Premium launch and free queue" href="/docs/directory-integration/open-launch" />
<LinkCard title="Directory integration overview" description="Social vs directory channels" href="/docs/directory-integration" />
<LinkCard title="Directory launch CLI" description="Profiles, variants, and readiness before extension handoff" href="/docs/cli-usages/directory-launch" />
<LinkCard title="Business profiles" description="Auto-submit tab and channel grouping" href="/docs/channels/channel-groups" />
</CardGrid>