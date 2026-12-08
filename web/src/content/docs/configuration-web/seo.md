---
title: SEO & marketing defaults
description: Set default page titles, keywords, and social links.
order: 4
lastUpdated: 2026-12-04
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

Public SEO and marketing copy defaults live in the same schema file as other web defaults:

<DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/src/lib/config/constants/config.ts"><Badge text="web/src/lib/config/constants/config.ts" variant="path" /></DocsExternalLink>

The section <Badge text="CONFIG_SCHEMA_MARKETING" variant="path" /> drives **meta title**, **description**, **keywords**, and **social profile links** used when the app falls back to built-in defaults (before or alongside backend-stored config).

## What it controls

- **Meta title & description** — <code>META_TITLE</code>, <code>META_DESCRIPTION</code>
- **Meta keywords** — <code>META_KEYWORDS</code>
- **Social links** — <code>SOCIAL_LINKS_*</code> (icons and URLs shown in marketing surfaces)

Landing hero copy and feature toggles for the public home page are under <Badge text="CONFIG_SCHEMA_LANDING_PAGE" variant="path" /> in the same file; see <a href="/docs/configuration-web/config-defaults">Config defaults</a> for that section.

## Organization `sameAs` (JSON-LD)

Schema.org <strong>Organization</strong> nodes use a merged <code>sameAs</code> list built by <Badge text="resolveOrganizationSameAsUrls" variant="default" /> in <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/src/lib/config/utils/resolveOrganizationSameAsUrls.ts"><Badge text="web/src/lib/config/utils/resolveOrganizationSameAsUrls.ts" variant="path" /></DocsExternalLink>.

<p>{' '}</p>

- **Social profiles** — non-empty <code>SOCIAL_LINKS_*</code> values from <Badge text="CONFIG_SCHEMA_MARKETING" variant="path" /> (stored marketing config overrides git defaults the same way as footer and follow bars).
- **Reviews & listings** — git-only defaults in <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/src/lib/config/constants/organizationWebProfiles.ts"><Badge text="web/src/lib/config/constants/organizationWebProfiles.ts" variant="path" /></DocsExternalLink> (for example G2, PeerPush, Capterra, and Trustpilot). These are not secret-admin fields in this pass.

Order is social channels first ( <Badge text="SOCIAL_PROFILE_LINKS" variant="path" /> order), then listing profiles in <Badge text="ORGANIZATION_WEB_PROFILES" variant="path" /> order. URLs are deduplicated after normalizing trailing slashes and hash fragments.

<p>{' '}</p>

<Badge text="createOrganizationSEOSchema" variant="default" /> calls this resolver when no explicit <code>sameAs</code> override is passed. That JSON-LD is emitted on the home page (<Badge text="/" variant="path" />), marketing landings that include an <strong>Organization</strong> node, <Badge text="/about" variant="path" />, and on docs pages that reuse the same builder.

## Listings in <code>sameAs</code> vs <code>Review</code> markup

<p>{' '}</p>

Organization <code>sameAs</code> can include **review-site listing URLs** (for example G2, Capterra, Trustpilot, and the OpenQuok profile on PeerPush) from <Badge text="ORGANIZATION_WEB_PROFILES" variant="path" />. Those URLs tell search engines where the company is listed. They are <strong>not</strong> substitutes for per-quote <a href="https://schema.org/Review">Review</a> structured data.

<p>{' '}</p>

- <strong>Listings</strong> — merged into <code>Organization.sameAs</code> via <Badge text="resolveOrganizationSameAsUrls" variant="default" />. No review body, rating, or author is asserted in JSON-LD for a listing URL alone.
- <strong>Reviews</strong> — one Schema.org <code>Review</code> node per row in <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/src/lib/content/constants/testimonials/publicOpenQuokTestimonials.ts"><Badge text="PUBLIC_OPENQUOK_TESTIMONIALS" variant="path" /></DocsExternalLink>, built by <Badge text="createPublicTestimonialsSEOSchema" variant="default" /> in <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/src/lib/content/utils/createPublicTestimonialsSEOSchema.ts"><Badge text="web/src/lib/content/utils/createPublicTestimonialsSEOSchema.ts" variant="path" /></DocsExternalLink>. Each entry must match copy shown in <Badge text="PublicTestimonialsSection" variant="default" /> on the page.

<Callout type="warning" title="Do not ship listing-only reviews">
<p>Do not add <code>aggregateRating</code> or extra <code>Review</code> nodes for G2, Trustpilot, or Capterra until verified quotes live in <Badge text="PUBLIC_OPENQUOK_TESTIMONIALS" variant="path" /> and appear in the testimonial section. Listing links in <code>sameAs</code> stay identity signals only.</p>
</Callout>

## Testimonial pages: JSON-LD graph

<p>{' '}</p>

These routes render <Badge text="PublicTestimonialsSection" variant="default" /> and merge review JSON-LD in the server load:

- <Badge text="/" variant="path" /> — <Badge text="loadPublicCmsLandingPage.server.ts" variant="path" />
- <Badge text="/social-media-management" variant="path" /> and <Badge text="/directory-submission-tool" variant="path" /> — each route <Badge text="+page.server.ts" variant="path" />
- <Badge text="/blog/[slug]" variant="path" /> — when the post has a filled product summary (<Badge text="blogPostHasProductSeoBlock" variant="default" />); <Badge text="Product" variant="default" /> + <Badge text="Review" variant="default" /> nodes via <Badge text="createBlogPostSEOSchema" variant="default" />; on-page <Badge text="PublicTestimonialsSection" variant="default" /> in <Badge text="BlogPostSeoBlocks" variant="default" /> under the product card

<p>{' '}</p>

The <code>@graph</code> ties entities by stable <code>@id</code> fragments on the page canonical URL:

- <strong>Organization</strong> — <code>{'{canonical}#organization'}</code> from <Badge text="createOrganizationSEOSchema" variant="default" /> (same <code>sameAs</code> rules as above).
- <strong>WebPage</strong> — <code>{'{canonical}#webpage'}</code> with <code>mainEntity</code> pointing at <code>{'{canonical}#software'}</code>.
- <strong>SoftwareApplication</strong> — <code>{'{canonical}#software'}</code>; <Badge text="attachOrganizationEntityRefsToSoftwareApplication" variant="default" /> sets <code>publisher</code> and <code>brand</code> to the Organization <code>@id</code>. Review <code>@id</code>s are attached on the product node; <code>mainEntityOfPage</code> references the WebPage.
- <strong>Review</strong> — <code>{'{canonical}#review-<item-id>'}</code> per catalog row (<code>item-id</code> matches <Badge text="PublicTestimonialItem" variant="default" /> <code>id</code>); linked from <code>SoftwareApplication.review</code> by <code>@id</code> only (no <code>itemReviewed</code> on each node — avoids Google Review snippet directional conflicts). PeerPush reviews use the OpenQuok listing URL for the review <code>publisher.sameAs</code> (from <Badge text="organizationWebProfiles.ts" variant="path" />), not the PeerPush home page.

<Callout type="tip" title="About page">
<p><Badge text="/about" variant="path" /> emits <strong>Organization</strong> (with listing <code>sameAs</code> URLs) but does <strong>not</strong> emit testimonial <code>Review</code> nodes.</p>
</Callout>

<Callout type="tip" title="Defaults vs stored config">
If your backend provides stored marketing configuration, pages typically prefer the stored values and fall back to these schema defaults when a field is missing.
</Callout>

## Related configuration

<CardGrid>
<LinkCard title="Vite (SvelteKit)" description="VITE_* variables for API, Supabase, Stripe, and analytics" href="/docs/configuration-web/vite" />
<LinkCard title="AI crawlers & robots.txt" description="Cloudflare settings for Claude, Gemini, and other AI bots" href="/docs/configuration-web/ai-crawlers-and-robots" />
<LinkCard title="Config defaults" description="Backend URL, company, landing page, and navigation defaults" href="/docs/configuration-web/config-defaults" />
<LinkCard title="Configuration - Web" description="Back to the web configuration hub" href="/docs/configuration-web" />
</CardGrid>
