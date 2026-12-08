---
title: Overview - Documentation contribution
description: Improve OpenQuok docs and submit changes.
order: 0
lastUpdated: 2026-08-22
sidebar:
  label: Overview
---

<script>
import { CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

# Documentation contribution

This section is for anyone who wants to **improve OpenQuok documentation** — fix typos, add examples, clarify setup steps, or extend the docs site itself. You do not need to be a core maintainer; contributions via GitHub pull requests are welcome.

Use the sidebar or jump to a guide below.

<CardGrid>
<LinkCard title="Submit a pull request" description="Fork the repo, edit docs, preview locally, and open a PR on GitHub" href="/docs/documentation-contribution/submit-a-pr" />
<LinkCard title="Configuration" description="Site metadata, docs tabs, sidebar sections, TOC, and docs config files" href="/docs/documentation-contribution/configuration" />
<LinkCard title="Writing content" description="Pages, Markdown, Mermaid, FileTree, callouts, steps, and authoring conventions" href="/docs/documentation-contribution/writing-content" />
<LinkCard title="Built-in components" description="Callouts, tabs, cards, badges, Mermaid, FileTree, and OpenAPI panels" href="/docs/documentation-contribution/components" />
<LinkCard title="Versioning" description="Optional version selector across doc deployments" href="/docs/documentation-contribution/versioning" />
</CardGrid>

## Related Section(s)

<CardGrid>
<LinkCard title="General" description="What OpenQuok is and how to use the social scheduler" href="/docs" />
<LinkCard title="Getting Started" description="Architecture, quick start, and self-hosted defaults" href="/docs/getting-started-for-dev" />
<LinkCard title="Publish listings" description="Share building blocks and playbooks on the OpenQuok catalog" href="/docs/publish-listings" />
<LinkCard title="Developer guidelines" description="Conventions for auth, RBAC, SSR safety, and secrets handling" href="/docs/developer-guidelines" />
<LinkCard title="Configuration - Web" description="Vite env vars and web configuration" href="/docs/configuration-web" />
<LinkCard title="WebMCP (browser)" description="In-browser MCP on docs and public marketing pages" href="/docs/configuration-web/webmcp" />
<LinkCard title="Project architecture" description="Monorepo layout including web-origin MCP" href="/docs/getting-started-for-dev/architecture#web-origin-mcp" />
</CardGrid>
