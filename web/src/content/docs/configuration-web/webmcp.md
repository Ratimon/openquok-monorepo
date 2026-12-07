---
title: WebMCP on documentation pages
description: Expose documentation MCP tools in the browser via Chromium WebMCP preview.
order: 6
lastUpdated: 2026-12-07
---

<script>
import { Badge, Callout, CardGrid, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

OpenQuok can register the same **documentation** tools that HTTP <Badge text="/mcp" variant="path" /> exposes — <Badge text="search_docs" variant="default" />, <Badge text="read_page" variant="default" />, <Badge text="get_site_overview" variant="default" />, and <Badge text="submit_feedback" variant="default" /> — directly on <Badge text="/docs" variant="path" /> through the browser **WebMCP** API. Workspace automation still uses the **API** origin with an <Badge text="opo_" variant="default" /> key; WebMCP does not expose product tools in the tab.

Shared tool logic lives in <Badge text="web/src/lib/docs/mcp/docsToolExecutors.ts" variant="path" />. HTTP MCP and WebMCP are adapters with different dependencies (server content loaders vs same-origin <Badge text="fetch" variant="param" />).

## Enable locally

| Setting | Location | Default |
| --- | --- | --- |
| <Badge text="webMcpEnabled" variant="param" /> | <Badge text="web/src/lib/docs/constants/config.ts" variant="path" /> (<Badge text="docsSite" variant="param" />) | <Badge text="true" variant="default" /> in Vite dev; production follows <Badge text="VITE_WEB_MCP_ENABLED" variant="envWeb" /> |
| <Badge text="VITE_WEB_MCP_ENABLED" variant="envWeb" /> | Web build env | Set to <Badge text="true" variant="default" /> at build time to enable WebMCP on self-host or hosted production |

<Callout type="note">
<p>Production defaults to WebMCP off. Set <Badge text="VITE_WEB_MCP_ENABLED=true" variant="envWeb" /> when you are ready to validate browser agents on your public origin. Vitest evals in <Badge text="webOriginMcpEvals.unit.test.ts" variant="path" /> guard docs search, catalog index coverage, pricing tiers, and compare URLs without a browser flag.</p>
</Callout>

## Browser requirements

WebMCP is a **Chromium preview** feature. You need a recent Chromium build and the <Badge text="#enable-webmcp-testing" variant="param" /> flag (Chrome or Edge <Badge text="chrome://flags/#enable-webmcp-testing" variant="path" />). Tools register with <Badge text="document.modelContext.registerTool" variant="param" /> when the API is present; otherwise the host component is a no-op.

<Callout type="warning">
<p>If the browser console shows <Badge text="ERR_CONNECTION_REFUSED" variant="default" /> for <Badge text="localhost:5173" variant="path" /> or <Badge text="Failed to fetch dynamically imported module" variant="default" />, the Vite dev server is not reachable — start the web app (<Badge text="pnpm --filter ./web dev" variant="default" />) and hard-reload. Without the client bundle, <Badge text="WebMcpProvider" variant="default" /> never runs and <Badge text="getTools()" variant="param" /> stays empty even when <Badge text="document.modelContext" variant="param" /> exists.</p>
</Callout>

## Architecture

<CardGrid>
<LinkCard title="HTTP documentation MCP" description="Streamable HTTP /mcp on the web origin (no API key)" href="/docs/getting-started-for-mcp" />
<LinkCard title="AI crawlers and robots" description="llms.txt, /mcp, and crawler visibility" href="/docs/configuration-web/ai-crawlers-and-robots" />
<LinkCard title="Docs configuration" description="docsMcpPath, tabs, and site metadata" href="/docs/documentation-contribution/configuration" />
</CardGrid>

<Steps
	howToName="Test WebMCP on local docs"
	howToDescription="Register documentation tools in a Chromium tab while developing the web app."
>

### Run the web dev server

From the monorepo root, start the web app so <Badge text="/docs" variant="path" /> and the docs MCP index are available.

### Enable the Chromium flag

Open <Badge text="chrome://flags/#enable-webmcp-testing" variant="path" /> and enable <strong>WebMCP testing</strong>, then restart the browser.

### Open a docs page

Visit any <Badge text="/docs/…" variant="path" /> URL on your dev origin. When <Badge text="webMcpEnabled" variant="param" /> is true, <Badge text="WebMcpDocsHost" variant="default" /> lazy-loads and registers the four documentation tools for in-page agents.

### Open a public marketing page

On the same flag, <Badge text="WebMcpProvider" variant="default" /> on <Badge text="(public)" variant="path" /> layouts registers catalog tools from <a href="/docs/configuration-web/marketing-mcp-tools">Marketing catalog MCP tools</a> plus browser-only pSEO helpers (<Badge text="navigate_to_page" variant="default" />, <Badge text="list_public_channels" variant="default" />, <Badge text="get_public_channel" variant="default" />, <Badge text="list_agent_integrations" variant="default" />, and route-scoped <Badge text="get_public_page_context" variant="default" /> on channel, agent, and hub landings).

</Steps>

## Related

<CardGrid>
<LinkCard title="Configuration - Web" description="Vite env, SEO, and web feature flags" href="/docs/configuration-web" />
<LinkCard title="MCP overview" description="Product vs documentation MCP servers" href="/docs/getting-started-for-mcp" />
</CardGrid>