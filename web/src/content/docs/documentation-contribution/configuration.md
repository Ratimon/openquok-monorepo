---
title: Documentation Configuration
description: Configure docs tabs, sidebars, and site metadata in OpenQuok doc system.
order: 2
lastUpdated: 2026-12-09
---

<script>
import { Badge, Callout, CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Site Configuration

Edit the docs config in:

-  <Badge text="web/src/lib/docs/constants/config.ts" variant="path" /> — site metadata, <Badge text="docsTabs" variant="param" /> (one sidebar per tab), i18n, optional <Badge text="docsMcpPath" variant="param" /> (relative path to HTTP MCP, typically <Badge text="/mcp" variant="path" />), and <Badge text="webMcpEnabled" variant="param" /> (browser WebMCP on docs and public layouts)
- <Badge text="web/src/lib/docs/constants/config.ts" variant="path" /> — assembled <Badge text="docsConfig" variant="param" /> (merged sidebar, and TOC defaults)

<Callout type="note" title="MCP on the web vs the API">
<p><Badge text="docsMcpPath" variant="param" /> enables <strong>Copy MCP URL</strong> and <strong>Connect to Cursor</strong> on docs pages. The same web origin serves read-only HTTP <Badge text="/mcp" variant="path" /> (documentation tools plus marketing catalog tools; no <Badge text="opo_" variant="default" /> key). Optional <Badge text="webMcpEnabled" variant="param" /> registers those tools in Chromium via WebMCP — see <a href="/docs/configuration-web/webmcp">WebMCP</a> and <a href="/docs/configuration-web/marketing-mcp-tools">marketing catalog MCP</a>. Workspace scheduling MCP stays on the API at <Badge text="BACKEND_DOMAIN_URL" variant="envBackend" /><Badge text="/mcp" variant="path" /> with an <Badge text="opo_" variant="default" /> key — see <a href="/docs/getting-started-for-mcp">MCP overview</a>. Layout and file map: <a href="/docs/getting-started-for-dev/architecture#web-origin-mcp">Web-origin MCP</a> in project architecture.</p>
</Callout>

The header tab bar is <Badge text="docsTabs" variant="param" />, left to right: **General**, **Cloud**, **Self-hosting**, **CLI**, **MCP**, **Public API**, **Add OpenQuok to your app**, **Contributing**.

<Callout type="note">
<p><Badge text="/docs" variant="path" /> loads the General introduction (the <Badge text="/getting-started" variant="path" /> folder) without redirecting. The same page is also available at <Badge text="/docs/getting-started" variant="path" />. There is no separate root <Badge text="docs/index.md" variant="path" /> — use <Badge text="getting-started/index.md" variant="path" /> for the General tab home.</p>
</Callout>

```typescript
export const docsTabs: DocsTabDefinition[] = [
  { id: 'general', label: 'General', sidebar: docsSidebarGeneral },
  { id: 'cloud', label: 'Cloud', sidebar: docsSidebarCloud },
  { id: 'self-hosting', label: 'Self-hosting', sidebar: docsSidebarSelfHosting },
  { id: 'cli', label: 'CLI', sidebar: docsSidebarCli },
  { id: 'mcp', label: 'MCP', sidebar: docsSidebarMcp },
  { id: 'public-api', label: 'Public API', sidebar: docsSidebarPublicApi },
  { id: 'oauth-for-apps', label: 'Add OpenQuok to your app', sidebar: docsSidebarOAuthForApps },
  { id: 'contributing', label: 'Contributing', sidebar: docsSidebarContributing }
];

export const docsConfig: DocsConfig = {
  site: docsSite,
  sidebar: docsSidebarMerged, // flattened from docsTabs (search, prev/next, llms.txt)
  tabs: docsTabs,
  toc: {
    minDepth: 2,
    maxDepth: 3
  }
};
```

| Tab | Sidebar constant | Tab home |
| --- | --- | --- |
| General | <Badge text="docsSidebarGeneral" variant="param" /> (<Badge text="getting-started" variant="path" />) | <Badge text="/docs" variant="path" /> |
| Cloud | <Badge text="docsSidebarCloud" variant="param" /> | <Badge text="/docs/cloud" variant="path" /> |
| Self-hosting | <Badge text="docsSidebarSelfHosting" variant="param" /> | <Badge text="/docs/getting-started-for-dev" variant="path" /> |
| CLI | <Badge text="docsSidebarCli" variant="param" /> | <Badge text="/docs/getting-started-for-cli" variant="path" /> |
| MCP | <Badge text="docsSidebarMcp" variant="param" /> | <Badge text="/docs/getting-started-for-mcp" variant="path" /> |
| Public API | <Badge text="docsSidebarPublicApi" variant="param" /> | <Badge text="/docs/getting-started-for-public-api" variant="path" /> |
| Add OpenQuok to your app | <Badge text="docsSidebarOAuthForApps" variant="param" /> (<Badge text="oauth2-for-apps" variant="path" />) | <Badge text="/docs/oauth2-for-apps" variant="path" /> |
| Contributing | <Badge text="docsSidebarContributing" variant="param" /> | <Badge text="/docs/developer-guidelines" variant="path" /> |

Third-party app OAuth lives on the <strong>Add OpenQuok to your app</strong> tab. Operator OAuth server setup stays under Self-hosting (<Badge text="admin" variant="path" />).

Path matching lives in <Badge text="web/src/lib/docs/navigation.ts" variant="path" />. Unknown slugs resolve to <strong>General</strong>, not Self-hosting.

## Sidebar Configuration

### Auto-generated Sections

Use <Badge text="autogenerate" variant="param" /> to build sidebar sections from a directory. Attach each section to the tab that should show it:

```typescript
export const docsSidebarGeneral: DocsSidebarSection[] = [
  {
    label: 'Get started',
    autogenerate: { directory: 'getting-started' }
  },
  {
    label: 'Channels',
    autogenerate: { directory: 'channels' }
  }
];
```

This scans <Badge text="src/content/docs/getting-started/" variant="path" /> and creates nav items for each `.md` file.

### Manual Sections

You can also define items manually:

```typescript
{
  label: 'Resources',
  items: [
    { label: 'GitHub', href: 'https://github.com' },
    { label: 'Discord', href: 'https://discord.gg/example' }
  ]
}
```

## Frontmatter Options

Each markdown file supports these frontmatter fields:

```yaml
---
title: Page Title        # Required — displayed as the page heading
description: A summary   # Optional — shown below the title and in meta tags
order: 1                 # Optional — controls sidebar ordering (lower = higher)
draft: true              # Optional — hides the page from navigation
sidebar:
  label: Custom Label    # Optional — overrides the title in the sidebar
---
```

## Related Section(s)

<CardGrid>
<LinkCard title="Writing content" description="Pages, Markdown, FileTree, callouts, and authoring conventions" href="/docs/documentation-contribution/writing-content" />
<LinkCard title="Project Architecture" description="Docs folders, tabs, and web-origin MCP layout" href="/docs/getting-started-for-dev/architecture" />
<LinkCard title="WebMCP (browser)" description="VITE_WEB_MCP_ENABLED and Chromium preview testing" href="/docs/configuration-web/webmcp" />
<LinkCard title="General" description="Product usage introduction loaded at /docs" href="/docs" />
</CardGrid>
