---
title: Claude
description: Connect OpenQuok MCP to Claude on the desktop app via custom connectors or managedMcpServers organization settings.
order: 3
lastUpdated: 2026-12-02
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps, TabItem, Tabs } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Prerequisites

- Access to Claude organization settings on the desktop app (admin or connector manager).
- An OpenQuok programmatic token (<Badge text="opo_" variant="default" />) scoped to the workspace whose channels agents should manage.

## Overview

Claude registers remote MCP servers at the **organization** level — either through the **Custom connectors** UI or a <Badge text="managedMcpServers" variant="param" /> JSON block in org settings. OpenQuok uses **streamable HTTP** transport; server name should be <Badge text="openquok" variant="default" />. This is the desktop MCP surface (formerly branded Cowork). It is not <a href="/agents/claude-code">Claude Code</a> and not <a href="/agents/claude-duet">Claude Duet</a>.

## Setup

<Steps
	howToName="Claude desktop MCP setup"
	howToDescription="Connect OpenQuok MCP to Claude via custom connectors."
>

### Generate your token

In the OpenQuok app, open <Badge text="Account" variant="default" /> → <Badge text="Settings" variant="default" /> → <Badge text="Developers" variant="default" /> → <Badge text="Access" variant="default" />. Create an OAuth app if prompted, then generate an <Badge text="opo_…" variant="default" /> token.

![Generate programmatic token](/docs/_assets/mcp-setup-guides/generate-programmatic-token.webp)

### Add the connector JSON

Paste one of the following arrays into Custom connectors or <Badge text="managedMcpServers" variant="param" /> (exact field name depends on your organization admin console):

<Tabs items={["Authorization header", "API key in URL"]}>
<TabItem label="Authorization header">

```json
[
  {
    "name": "openquok",
    "url": "https://api.openquok.com/mcp",
    "transport": "http",
    "headers": {
      "Authorization": "Bearer opo_your_programmatic_token"
    }
  }
]
```

</TabItem>
<TabItem label="API key in URL">

```json
[
  {
    "name": "openquok",
    "url": "https://api.openquok.com/mcp/opo_your_programmatic_token",
    "transport": "http"
  }
]
```

</TabItem>
</Tabs>

### Save and propagate

Save organization settings. Members may need to start a **new session** before <Badge text="openquok" variant="default" /> tools appear.

### Verify

In a Claude desktop chat, ask:

Paste the prompts under **Copy-paste prompts** below.

The agent should call <Badge text="integrationList" variant="default" /> for the workspace tied to the token.

</Steps>

<Callout type="warning" title="Workspace scope">
<p>Each <Badge text="opo_" variant="default" /> token is bound to one OpenQuok workspace. Use separate tokens or connectors if different teams need isolated channel lists.</p>
</Callout>

## Copy-paste prompts

Start a **new** chat after the client shows <Badge text="openquok" variant="default" /> as connected, then paste:

<blockquote><p>List my connected social media accounts</p></blockquote>

<blockquote><p>Draft a TikTok post for tomorrow at 10am for my connected channel — do not schedule until I approve on OpenQuok.</p></blockquote>

## Self-hosted API

Replace <Badge text="https://api.openquok.com" variant="new" /> with your <Badge text="BACKEND_DOMAIN_URL" variant="envBackend" /> origin.

## Related Section(s)

<CardGrid>
<LinkCard title="Claude Code" description="Terminal claude mcp add setup" href="/docs/mcp-setup-guides/claude-code" />
<LinkCard title="Claude + OpenQuok" description="Agent landing for Claude desktop MCP" href="/agents/claude" />
<LinkCard title="MCP clients overview" description="All supported MCP client guides" href="/docs/mcp-setup-guides" />
<LinkCard title="MCP introduction" description="Endpoints and authentication" href="/docs/getting-started-for-mcp" />
<LinkCard title="Tools reference" description="v1 tool schemas" href="/docs/mcp-references/tools" />
</CardGrid>