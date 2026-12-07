---
title: Marketing catalog MCP tools
description: Read-only web /mcp tools for playbooks, building blocks, Build backlinks, pricing, compare, and alternatives pages.
order: 7
lastUpdated: 2026-12-07
---

<script>
import { Badge, Callout, CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

HTTP <Badge text="/mcp" variant="path" /> on the **website** exposes documentation tools plus **marketing catalog** tools. They use the same public CMS APIs as the Playbooks, Building blocks, Build backlinks, Pricing, Compare, and Alternatives hubs. No <Badge text="opo_" variant="default" /> API key is required.

Workspace scheduling still uses <Badge text="https://api.openquok.com/mcp" variant="new" /> (or your <Badge text="BACKEND_DOMAIN_URL" variant="envBackend" /> + <Badge text="/mcp" variant="path" />).

<Callout type="note">
<p>Tool implementations live in <Badge text="web/src/lib/catalog-mcp/" variant="path" />. HTTP MCP and WebMCP on the public site share the same executor functions and JSON shapes. Text-only <Badge text="search_*" variant="default" /> calls prefer the build-time catalog index from <Badge text="pnpm --filter ./web run generate:catalog-mcp-index" variant="path" /> and fall back to live CMS APIs when filters are set or the index misses.</p>
</Callout>

## Tool list

| Tool | Purpose |
| --- | --- |
| <Badge text="search_playbooks" variant="default" /> | Find marketing playbooks by keywords, category, or tags |
| <Badge text="search_building_blocks" variant="default" /> | Find skills, MCP servers, and extensions for agents |
| <Badge text="get_listing" variant="default" /> | Get full details for one playbook or building block |
| <Badge text="search_build_backlinks_sites" variant="default" /> | Find backlink and directory opportunities for SEO |
| <Badge text="get_build_backlinks_site" variant="default" /> | Get one Build Backlinks site and placement options |
| <Badge text="get_pricing_summary" variant="default" /> | See plan prices and comparison page counts |
| <Badge text="list_compare_pages" variant="default" /> | List OpenQuok vs competitor comparison URLs |
| <Badge text="list_alternatives_pages" variant="default" /> | List competitor alternatives directory page URLs |

Documentation-only tools (<Badge text="search_docs" variant="default" />, <Badge text="read_page" variant="default" />, <Badge text="get_site_overview" variant="default" />, <Badge text="submit_feedback" variant="default" />) are described in <a href="/docs/getting-started-for-mcp">Introduction to OpenQuok MCP</a>.

## Example calls

Point your MCP client at your public web origin + <Badge text="/mcp" variant="path" /> (same host as <Badge text="/docs" variant="path" />).

```json
{
  "name": "search_playbooks",
  "arguments": {
    "query": "threads",
    "limit": 10
  }
}
```

```json
{
  "name": "get_pricing_summary",
  "arguments": {
    "period": "MONTHLY",
    "productLine": "social"
  }
}
```

```json
{
  "name": "list_compare_pages",
  "arguments": {
    "category": "social_scheduling"
  }
}
```

```json
{
  "name": "list_alternatives_pages",
  "arguments": {
    "category": "directory_submission"
  }
}
```

## Discovery

<CardGrid>
<LinkCard title="llms.txt" description="Curated site index names catalog MCP tools" href="/llms.txt" />
<LinkCard title="AI crawlers and robots" description="/mcp vs API MCP and crawler visibility" href="/docs/configuration-web/ai-crawlers-and-robots" />
<LinkCard title="Documentation MCP" description="Docs tools and product vs web origins" href="/docs/getting-started-for-mcp" />
</CardGrid>