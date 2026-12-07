---
title: Configuration - Web
description: Getting Started to web frontend configuration in OpenQuok.
order: 0
lastUpdated: 2026-11-13
sidebar:
  label: Overview
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

The **web** (Vite + SvelteKit) is configured from:

- <Badge text="web/.env.*" variant="envWeb" /> environment files
- <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/src/web-config.json"><Badge text="web/src/web-config.json" variant="path" /></DocsExternalLink> for PWA metadata

<Callout type="note">
Any change to environment values requires restarting your dev server. Local HTTPS and how <Badge text="VITE_API_BASE_URL" variant="envWeb" /> interacts with the dev proxy are documented under <a href="/docs/configuration-web/vite#https-local-development-and-the-api-base-url">Vite (SvelteKit)</a>.
</Callout>

## Common setup steps

<Steps
	howToName="Web Frontend Setup Steps"
	howToDescription="Configuration for the OpenQuok's in web application."
>

### Configure your web env files

Copy <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/.env.development.example"><Badge text="web/.env.development.example" variant="envWeb" /></DocsExternalLink> to <Badge text="web/.env.development.local" variant="envWeb" /> and fill in values (see the Vite env guide below).

### Set production env values

Maintain <Badge text="web/.env.production.local" variant="envWeb" /> from <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/.env.production.example"><Badge text="web/.env.production.example" variant="envWeb" /></DocsExternalLink> and set matching production values for your deployment. Set <Badge text="VITE_FRONTEND_DOMAIN_URL" variant="envWeb" /> to the same canonical origin as the backend’s <Badge text="FRONTEND_DOMAIN_URL" variant="envBackend" /> so OAuth redirect URIs stay consistent (see <a href="/docs/configuration-web/vite">Vite (SvelteKit)</a> and <a href="/docs/installation/production-deployment">Production deployment</a>).

For CLI device login browser routes (<Badge text="/cli/device/*" variant="path" />), set server-only <Badge text="CLI_AUTH_SERVER_URL" variant="envBackend" /> to your auth server API origin (OpenQuok production: <Badge text="https://cli-auth.openquok.com" variant="new" />). See <a href="/docs/configuration-agent">Configuration - Agent</a>.

For Supabase region cutover or other maintenance windows, set server-only <Badge text="MAINTENANCE_MODE" variant="envBackend" /> (<Badge text="off" variant="default" />, <Badge text="banner" variant="default" />, or <Badge text="freeze_writes" variant="default" />). During <Badge text="freeze_writes" variant="default" />, auth and app routes redirect to <Badge text="/maintenance" variant="path" /> while public SEO pages stay live. See <a href="/docs/installation/maintenance-mode">Maintenance mode</a>.

### Update PWA settings

Edit <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/src/web-config.json"><Badge text="web/src/web-config.json" variant="path" /></DocsExternalLink> to customize PWA metadata (name/title/description/theme, and icon references).

</Steps>

## Browser extension IDs

The dashboard talks to the OpenQuok browser extension with <Badge text="chrome.runtime.sendMessage" variant="param" />. Set at least one extension ID:

| Variable | Purpose |
| --- | --- |
| <Badge text="VITE_OPENQUOK_BROWSER_EXTENSION_ID" variant="envWeb" /> | Single extension ID (self-host, unpacked dev builds, or one store listing). |
| <Badge text="VITE_OPENQUOK_BROWSER_EXTENSION_IDS" variant="envWeb" /> | Optional. Use when you ship separate Chrome Web Store, Microsoft Edge Add-ons, and/or Firefox. |

<Callout type="note">
<p>Formats for <Badge text="VITE_OPENQUOK_BROWSER_EXTENSION_IDS" variant="envWeb" />: comma map <Badge text="chromium:id,edge:id" variant="param" />(<Badge text={"chromium"} variant="param" />, <Badge text={"edge"} variant="param" />, and so on). If both multi-ID and single-ID env vars are set, listed IDs are tried first; <Badge text="VITE_OPENQUOK_BROWSER_EXTENSION_ID" variant="envWeb" /> is appended when it is not already in the map.</p>
</Callout>

Install guides: <a href="/docs/installation/chrome-extension">Chrome extension</a>, <a href="/docs/installation/edge-extension">Edge extension</a>, <a href="/docs/installation/firefox-extension">Firefox extension</a>. Self-host build and load per browser:

<CardGrid>
<LinkCard title="Extension (Chrome)" description="Build, install, and connect your dashboard host" href="/docs/configuration-web/browser-extension-chrome" />
<LinkCard title="Extension (Edge)" description="Edge install and extension ID on the web app" href="/docs/configuration-web/browser-extension-edge" />
<LinkCard title="Extension (Firefox)" description="Firefox build, test load, and web app setup" href="/docs/configuration-web/browser-extension-firefox" />
</CardGrid>

## Guides

<CardGrid>
<LinkCard title="Vite (SvelteKit)" description="VITE_* variables, HTTPS dev server, and API proxy" href="/docs/configuration-web/vite" />
<LinkCard title="Chrome extension" description="Side panel, context menu, verification checklists" href="/docs/installation/chrome-extension" />
<LinkCard title="Edge extension" description="Edge Add-ons install; same Chromium features" href="/docs/installation/edge-extension" />
<LinkCard title="Firefox extension" description="Firefox Add-ons install; sidebar UI" href="/docs/installation/firefox-extension" />
<LinkCard title="SEO & marketing defaults" description="Meta tags, keywords, and social links (CONFIG_SCHEMA_MARKETING)" href="/docs/configuration-web/seo" />
<LinkCard title="AI crawlers & robots.txt" description="Cloudflare AI Crawl Control and Claude/Gemini visibility" href="/docs/configuration-web/ai-crawlers-and-robots" />
<LinkCard title="WebMCP (browser)" description="Enable and verify in-browser MCP on your web build (Chromium preview flag, VITE_WEB_MCP_ENABLED)" href="/docs/configuration-web/webmcp" />
<LinkCard title="Marketing catalog MCP" description="Read-only /mcp tools for hubs, pricing, and compare pages " href="/docs/configuration-web/marketing-mcp-tools" />
<LinkCard title="Config defaults" description="Backend URL, company, landing, and navigation schema defaults" href="/docs/configuration-web/config-defaults" />
<LinkCard title="PWA configuration" description="Edit web-config.json for app name and icon metadata" href="/docs/configuration-web/pwa" />
<LinkCard title="Configuration - Agent" description="CLI auth server API, BROWSER_ORIGIN, and OAuth callback" href="/docs/configuration-agent" />
<LinkCard title="Maintenance mode" description="MAINTENANCE_MODE on the web project (server env)" href="/docs/installation/maintenance-mode" />
</CardGrid>

For the full checklist, see the repository <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo#frontend-setup">README</DocsExternalLink> (**Frontend Setup**).

## Related Section(s)

<CardGrid>
<LinkCard title="Production deployment" description="Canonical origins, CORS, and redeploying API + web" href="/docs/installation/production-deployment" />
<LinkCard title="Installation" description="Deploy and configure OpenQuok" href="/docs/installation" />
<LinkCard title="Developer guidelines" description="Conventions for working in this repository" href="/docs/developer-guidelines" />
</CardGrid>
