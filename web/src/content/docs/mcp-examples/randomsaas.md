---
title: Random SaaS
description: OpenQuok MCP examples for Random SaaS directory launch — profiles, variants, listing readiness, and cached directory SEO.
order: 20
lastUpdated: 2026-12-02
---

<script>
import { Badge, Callout, CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Directory launch quick reference

| Property | Value |
| --- | --- |
| Directory site key | <Badge text="randomsaas" variant="default" /> |
| Submit host | randomsaas.com (you click submit on Random SaaS — OpenQuok autofills) |
| Integration docs | <a href="/docs/directory-integration/randomsaas">Random SaaS directory integration</a> |
| Tools reference | <a href="/docs/mcp-references/tools#directory-launch">Directory launch tools</a> |

<Callout type="note">
<p>These tools manage <strong>product profiles</strong> and launch readiness. They do not publish to Random SaaS for you. After <Badge text="directoryVariantsEnsure" variant="default" /> tailors copy, use the browser extension to open randomsaas.com and submit.</p>
</Callout>

<Callout type="note" title="Plan capabilities">
<p>Directory launch tools need <Badge text="directory_launch_enabled" variant="param" /> on the workspace plan. Directory SEO tools need <Badge text="directory_seo_enabled" variant="param" />.</p>
</Callout>

## List Random SaaS destinations

> Which Random SaaS launch paths are in the OpenQuok catalog right now?

The agent calls <Badge text="directoryDestinationsList" variant="default" /> and filters rows where the provider slug starts with <Badge text="randomsaas" variant="default" /> (free and premium listing variants when they are live).

## Main profile and Random SaaS variant

> Create or open my Random SaaS-tailored product profile from my main business profile, and tell me how similar it is to the main profile.

The agent should:

1. Call <Badge text="directoryProfilesList" variant="default" /> with <Badge text="mainOnly: true" variant="param" /> and read <Badge text="productProfileId" variant="param" /> from the first row.
2. Call <Badge text="directoryVariantsEnsure" variant="default" /> with that id and <Badge text="directorySiteKey: randomsaas" variant="param" />.

```json
{
  "mainProductProfileId": "<main-product-profile-id>",
  "directorySiteKey": "randomsaas"
}
```

<Callout type="tip" title="Idempotent variant">
<p><Badge text="directoryVariantsEnsure" variant="default" /> returns the existing variant with <Badge text="created: false" variant="param" /> when one already exists for <Badge text="randomsaas" variant="default" />.</p>
</Callout>

## Listing readiness before you open randomsaas.com

> For my main product profile, show Random SaaS readiness — submission status and any missing fields.

The agent calls <Badge text="directoryListingSummary" variant="default" /> and reads destinations whose <Badge text="providerSlug" variant="param" /> starts with <Badge text="randomsaas" variant="default" />.

> Fill in my Random SaaS profile tagline and description from this draft copy.

Call <Badge text="directoryProfilesUpdate" variant="default" /> on the variant <Badge text="productProfileId" variant="param" /> with the fields to patch.

## Profile fields wired to autofill

<Callout type="tip" title="Same paths as the extension">
<p><Badge text="directoryListingSummary" variant="default" /> mirrors missing <Badge text="profilePath" variant="param" /> values from <Badge text="DIRECTORY_EXTENSION_CONFIG_FIXTURES" variant="param" />. Call <Badge text="directoryProfilesUpdate" variant="default" /> on the variant <Badge text="productProfileId" variant="param" /> after <Badge text="directoryVariantsEnsure" variant="default" />.</p>
</Callout>

### Mapped `profilePath` values (all variants on this site)

<Badge text="description" variant="path" />
<Badge text="logo_url" variant="path" />
<Badge text="name" variant="path" />
<Badge text="profile_data.category" variant="path" />
<Badge text="profile_data.gallery_urls" variant="path" />
<Badge text="tagline" variant="path" />
<Badge text="website_url" variant="path" />

### Provider slugs on this site

<p>These launch paths share the same <Badge text="profilePath" variant="param" /> set: <Badge text="randomsaas-free-listing" variant="default" /> <Badge text="randomsaas-premium-listing" variant="default" />.</p>

Operator guide: <a href="/docs/directory-integration/randomsaas">Random SaaS directory integration</a>.

### Example `directoryProfilesUpdate` payload fragment

> Patch my Random SaaS variant with discovery and media fields from this draft before I open the submit form.

```json
{
  "tagline": "Launch your SaaS to the right audience",
  "profile_data": {
    "category": "SaaS",
    "gallery_urls": [
      "https://cdn.example.com/rs-1.png",
      "https://cdn.example.com/rs-2.png"
    ]
  }
}
```

<Callout type="note" title="Manual on Random SaaS">
<p>Magic link or Google sign-in, Free vs Premium plan choice, Premium checkout, and final submit stay manual on randomsaas.com.</p>
</Callout>

## Logo and screenshots

> Set my Random SaaS profile logo and screenshot URLs before I open randomsaas.com.

The agent calls <Badge text="directoryProfilesUpdate" variant="default" /> with <Badge text="logoUrl" variant="param" /> and <Badge text="profileData.gallery_urls" variant="param" /> (public <Badge text="https://" variant="param" /> URLs). Optional: <Badge text="uploadFromUrl" variant="default" /> for workspace media, then patch URLs on the profile.

## Submissions (read-only)

> List directory submissions recorded for my main product profile.

The agent calls <Badge text="directorySubmissionsList" variant="default" />.

## Directory SEO (cached metrics)

> What are my directory SEO ratings for my main profile, and when were they last checked?

The agent calls <Badge text="directorySeoOverview" variant="default" />. Read <Badge text="checkedAt" variant="param" /> before <Badge text="directorySeoRefresh" variant="default" />.

## End-to-end workflow

> Prepare my product for Random SaaS: ensure the randomsaas variant, show Random SaaS readiness on the listing summary, and give me the latest cached domain rating with checkedAt.

The agent chains <Badge text="directoryProfilesList" variant="default" /> → <Badge text="directoryVariantsEnsure" variant="default" /> → <Badge text="directoryListingSummary" variant="default" /> → <Badge text="directorySeoOverview" variant="default" />.

## Related

<CardGrid>
<LinkCard title="Random SaaS channel" description="Autofill, DR tracking, and launch paths on randomsaas.com" href="/channels/randomsaas" />
<LinkCard title="CLI examples — Random SaaS" description="The same flows with openquok directory:* commands" href="/docs/cli-examples/randomsaas" />
<LinkCard title="Directory launch CLI" description="Command-by-command directory:* reference" href="/docs/cli-usages/directory-launch" />
<LinkCard title="Tools reference — Directory launch" description="Input tables for directoryProfilesList through directorySubmissionsList" href="/docs/mcp-references/tools#directory-launch" />
<LinkCard title="MCP overview" description="Cross-platform scheduling and directory launch prompts" href="/docs/mcp-examples" />
</CardGrid>