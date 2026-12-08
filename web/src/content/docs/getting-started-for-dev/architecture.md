---
title: Project Architecture
description: OpenQuok's architecture — project layout and key files for OpenQuok.
order: 1
lastUpdated: 2026-12-09
---

<script>
import { Badge, CardGrid, LinkCard, FileTree, Mermaid } from '$lib/ui/components/docs/mdx/index.js';

const runtimeArchitecture = `flowchart LR
    classDef ext fill:#8ED14F,color:black,stroke:#fff
    classDef svc fill:#9900e6,color:white,stroke:#fff
    classDef client fill:#e1f5fe,color:black,stroke:#fff

    web[Web]:::svc
    backend[Backend API]:::svc
    orchestrator[Orchestrator workers]:::svc
    agent[CLI / SDK / MCP]:::client
    browserExt[Browser extension]:::client
    redis[Redis / BullMQ]:::ext
    supabase[Supabase]:::ext
    storage[Storage]:::ext
    resend[Resend]:::ext

    web --> backend
    web --> browserExt
    browserExt --> backend
    agent --> backend
    backend --> supabase
    backend --> redis
    backend --> storage
    redis --> orchestrator
    orchestrator --> supabase
    orchestrator --> storage
    orchestrator --> resend
`;

/** Literal path templates for programmatic SEO tables (avoid `{slug}` in markdown table cells). */
const programmaticSeoPaths = {
	channelsSlugTs: 'channels/catalog/platforms/{slug}.ts',
	apisPlatformsSlugTs: 'channels/api/posting/platforms/{slug}.ts',
	agentsHostsSlugTs: 'agents/hosts/{slug}.ts',
	channelsUrlSlug: '/channels/{slug}',
	agentsUrlSlug: '/agents/{slug}',
	mcpsHostsSlugTs: 'mcps/hosts/{slug}.ts',
	mcpsChannelsMaintainerIndex: 'mcps/channels/index.ts',
	agentsHostChannelSlugUrl: '/agents/{host}/{channelSlug}',
	agentsChannelsHostTs: 'agents/channels/hosts/{host}.ts',
	mcpsChannelsChannelSlugTs: 'mcps/channels/{channelSlug}.ts',
	channelsChannelSlugTs: 'channels/catalog/platforms/{channelSlug}.ts',
	apiSurfaceSlugSegment: '/{slug}',
	channelsApiPostingPlatformsSlugTs: 'channels/api/posting/platforms/{slug}.ts',
	channelsToolsToolFaqTs: 'channels/tools/{tool}/faq.ts',
	channelsToolsToolGeneralTs: 'channels/tools/{tool}/general.ts',
	channelsToolSurfacesSlugTs: 'channels/tool-surfaces/{slug}.ts',
	competitorsProductTs: 'competitors/{product}.ts'
};
</script>

## Overview

The repository is a **pnpm monorepo**: the root holds the workspace manifest, shared tooling, and top-level packages.

The customer-facing **SvelteKit** app lives in <Badge text="web/" variant="path" />. It serves the marketing site, and authenticated product UI. The docs runtime (content loading, navigation, search) lives under <Badge text="web/src/lib/docs/" variant="path" />.

## Tech stack

- PNPM workspace
- Supabase DB & Auth
- Express.js
- Svelte 5
- Tailwind CSS
- DaisyUI
- Redis
- Stripe
- Resend
- Sentry
- Vercel

## Runtime architecture

OpenQuok has **three main services** (web, API, and workers), a **browser extension** for some networks, **CLI and SDK tools**, and **four external systems** (database, queues, files, and email). The web app calls the API over the network. The extension works with the dashboard when you connect a channel. Workers run jobs from a queue — for example they publish scheduled posts, including posts for channels that use the extension.

<Mermaid string={runtimeArchitecture} />

- [Web](#web) — SvelteKit UI; talks to the backend API. Screen logic uses [presenters and repositories](#presenters-repositories), not HTTP calls inside templates.
- [Backend API](#backend-api) — Express API, Supabase assets, and workflow enqueue.
- [Orchestrator](#orchestrator) — BullMQ workers for posts, email, and token refresh.
- [Programmatic clients](#programmatic-clients) — CLI, SDK, and MCP against the public API.
- [Browser extension](#browser-extension) — Chrome add-on for networks like Skool; keeps your site sign-in in sync with OpenQuok.
- **Supabase** — Postgres, Auth, and optional Storage buckets. See <a href="/docs/configuration-backend/supabase">Supabase</a> and <a href="/docs/configuration-backend/database">Database &amp; migrations</a>.
- **Redis / BullMQ** — Job queues and shared cache between API and workers. See <a href="/docs/configuration-backend/redis">Redis</a> and <a href="/docs/configuration-worker">Configuration - Worker</a>.
- **Storage** — User media (Supabase Storage, R2, or local disk in self-host). See <a href="/docs/configuration-backend/cloudflare-r2">Cloudflare R2</a> for composer media; bucket setup lives with <a href="/docs/configuration-backend/supabase">Supabase</a>.
- **Resend** — Transactional email when <Badge text="EMAIL_ENABLED" variant="envBackend" /> is enabled. See <a href="/docs/configuration-backend/resend">Email (Resend / local)</a>.

**Maintenance mode** — When <Badge text="MAINTENANCE_MODE=freeze_writes" variant="envBackend" /> is set, mutations are blocked while public SEO pages stay live. See <a href="/docs/installation/maintenance-mode">Maintenance mode</a>.

<h3 id="web">Web</h3>

The web app is what users see in the browser — workspace, admin, and in-app docs.

<h3 id="backend-api">Backend API</h3>

The backend coordinates product logic: REST API for the web and public clients, Supabase migrations and RLS, and uploads.

<h3 id="orchestrator">Orchestrator</h3>

Orchestrator workers run Flowcraft graphs backed by BullMQ. They handle:

- Publishing scheduled content to social platforms
- Refreshing OAuth tokens for connected integrations
- Sending notification and digest email
- Reconciling missing scheduled posts

See <a href="/docs/developer-guidelines/orchestrator-workflows">Orchestrator workflows</a>.

<h3 id="programmatic-clients">Programmatic clients</h3>

The CLI, Node SDK, and **API-hosted** MCP server call <Badge text="/api/v1/public/*" variant="path" /> with an <Badge text="opo_" variant="default" /> key for workspace tools. The CLI may use the device-flow auth server in <Badge text="agent/server/" variant="path" /> for login — see <a href="/docs/configuration-agent/architecture">Auth server architecture</a>.

The website also offers read-only MCP for docs and public marketing pages (no <Badge text="opo_" variant="default" /> key). See <a href="#web-origin-mcp">Agents and docs on the website</a> under the web package.

<h3 id="browser-extension">Browser extension</h3>

The OpenQuok **Chrome extension** (<Badge text="extension/" variant="path" />) does not schedule posts on your computer. When you add a channel in the dashboard, the extension reads your sign-in on the network site and sends it to OpenQuok. OpenQuok stores it safely and uses it when a post is due. The extension updates that sign-in on a regular schedule.

See <a href="/docs/installation/chrome-extension">Chrome extension</a> to install, build, or self-host. See [Project layout](#project-layout) below for where the extension package lives in the repo.

## Project Layout

Repository layout at the root:

<FileTree>

- LICENSE
- README.md
- .backups/
  - README.md
  - migration/
- .cursor/
  - rules/
- agent/
  - server/
  - skills/
  - src/
- backend/
- common/
- extension/
- infra/
  - self-host/
  - docker-compose.yml
- orchestrator/
- web/
- sdk/
- scripts/
- package.json
- pnpm-workspace.yaml
- .railway/railway.ts
- vercel.backend.json
- vercel.web.json

</FileTree>

- <Badge text="agent/" variant="path" /> — Published as <Badge text="@openquok/auto-cli" variant="default" />: the programmatic CLI, agent skills under <Badge text="skills/" variant="path" />, and the OAuth2 device-flow auth server in <Badge text="server/" variant="path" />. See <a href="/docs/getting-started-for-cli">Getting Started - CLI</a> and <a href="/docs/configuration-agent">Configuration - Agent</a>.
- <Badge text=".backups/" variant="path" /> See <a href="/docs/configuration-backend/supabase-backup">Supabase backup</a>.
- <Badge text="backend/" variant="path" /> — Supabase project assets (migrations, RLS, modules) and the Express API that talks to Supabase (database + auth, and Storage).
- <Badge text="common/" variant="path" /> — Shared workspace package (`openquok-common`): types and small utilities imported by <Badge text="backend/" variant="path" />, <Badge text="orchestrator/" variant="path" />, <Badge text="web/" variant="path" />, and <Badge text="extension/" variant="path" /> (including <Badge text="browser-extension/" variant="path" /> message protocol and cookie-session provider registry).
- <Badge text="extension/" variant="path" /> — Published as <Badge text="@openquok/browser-extension" variant="default" />: Chrome MV3 service worker, cookie harvest, and refresh alarms. Build output in <Badge text="extension/dist/" variant="path" />. See <a href="/docs/installation/chrome-extension">Chrome extension</a>.
- <Badge text=".github/" variant="path" /> — CI workflows (for example release automation under <Badge text="workflows/" variant="path" />).
- <Badge text="infra/" variant="path" /> — Docker Compose and self-host env templates. Dev dependencies live in <Badge text="infra/docker-compose.yml" variant="path" />; the full operator stack is under <Badge text="infra/self-host/" variant="path" />. See <a href="/docs/installation/docker-compose">Docker Compose</a>.
- <Badge text="orchestrator/" variant="path" /> — Workspace package: Flowcraft blueprints, BullMQ adapters, and worker entrypoints. See <a href="/docs/developer-guidelines/orchestrator-workflows">Orchestrator workflows</a>, <a href="/docs/configuration-worker">Configuration - Worker</a>, and <a href="/docs/configuration-worker/railway">Railway (workers)</a>.
- <Badge text=".railway/" variant="path" /> — Railway infrastructure-as-code (<Badge text="railway.ts" variant="path" />).
- <Badge text="sdk/" variant="path" /> — Published as <Badge text="@openquok/node-sdk" variant="default" />: a typed Node.js client for the programmatic API.
- <Badge text="scripts/" variant="path" /> — Monorepo automation: Vercel env sync/deploy helpers (<Badge text="vercelSync*.mjs" variant="path" />, <Badge text="vercelDeploy*.mjs" variant="path" />), Railway worker service setup (<Badge text="railwaySetupWorkerService.mjs" variant="path" />), and <Badge text="prod-backup/" variant="path" /> for Supabase export/restore scripts.
- <Badge text="web/" variant="path" /> — SvelteKit frontend; public static files live under <Badge text="web/static/" variant="path" />.
- <Badge text=".cursor/" variant="path" /> — Cursor rules that encode repository conventions. Contributors and agents should follow the matching <Badge text=".cursor/rules/*.mdc" variant="path" /> files when editing code or using them as chat context in each area.

## Key Directories

### <Badge text="backend/" variant="path" />

<FileTree>

- backend/
  - api/
  - handler/
  - app.ts
  - config/
  - connections/
  - controllers/
  - data/
  - emails/
  - errors/
  - guards/
  - integrations/
  - mcp/
  - middlewares/
  - public/
  - repositories/
  - routes/
    - publicApi/
  - scripts/
  - services/
  - supabase/
  - swagger/
  - tests/
  - types/
  - utils/

</FileTree>

- <Badge text="api/" variant="path" /> and <Badge text="handler/" variant="path" /> — HTTP entrypoints shaped or types for Vercel. Use them as the deployment shell.
- <Badge text="services/" variant="path" /> — Domain orchestration and use-cases; this layer is also where caching belongs when you need to reuse or shorten expensive work across requests (in-memory, keyed stores, or upstream cache). Services may also call `openquok-orchestrator` to enqueue Flowcraft runs.
- <Badge text="supabase/" variant="path" /> — Database source of truth: modular SQL under <Badge text="db/" variant="path" /> tables, RLS, functions, seeds, and migration files.
- <Badge text="integrations/" variant="path" /> — Social provider adapters (OAuth, credentials-in-app, cookie-session via extension, publish, analytics) consumed by services and orchestrator activities. Extension refresh and connect paths are handled in <Badge text="services/IntegrationConnectionService.ts" variant="path" />.
- <Badge text="routes/publicApi/" variant="path" /> — Programmatic API surface mounted at <Badge text="/api/v1/public/*" variant="path" /> (SDK, CLI, MCP clients).
- <Badge text="mcp/" variant="path" /> — Hosted MCP server tools and auth wired into the API process.
- <Badge text="swagger/" variant="path" /> — OpenAPI JSDoc sources merged into <Badge text="/api/v1/openapi.json" variant="path" /> for docs and SDK alignment.
- <Badge text="repositories/" variant="path" />, <Badge text="controllers/" variant="path" />, <Badge text="routes/" variant="path" /> — Persistence adapters, request/response handling, and route tables; prefer Supabase clients and SQL in migrations over ad hoc SQL in the web app.
- <Badge text="middlewares/" variant="path" />, <Badge text="errors/" variant="path" />, <Badge text="connections/" variant="path" />, <Badge text="config/" variant="path" />, <Badge text="types/" variant="path" />, <Badge text="utils/" variant="path" />, <Badge text="data/" variant="path" />, <Badge text="guards/" variant="path" /> — Cross-cutting behavior (including <Badge text="maintenanceMode.ts" variant="path" /> write-freeze), Supabase/client wiring, shared types, helpers, and supporting data fixtures or reference payloads.
- <Badge text="emails/" variant="path" /> — Transactional templates and send flows.
- <Badge text="scripts/" variant="path" /> and <Badge text="tests/" variant="path" /> — Migration aggregation (<Badge text="aggregate_migrations_all.mjs" variant="path" />), one-off backend scripts, and automated tests.
- **Storage** — User or system files go through <Badge text="Supabase Storage" variant="param" /> (buckets and policies live with the rest of the backend).

### <Badge text="orchestrator/" variant="path" />

<FileTree>

- orchestrator/
  - adapters/
  - activities/
  - blueprints/
  - flows/
  - nodes/
  - stores/
  - worker/
  - scripts/
  - index.ts

</FileTree>

- <Badge text="blueprints/" variant="path" /> and <Badge text="nodes/" variant="path" /> — Flowcraft graph definitions (scheduled social posts, notification email, integration token refresh).
- <Badge text="flows/" variant="path" /> — Workflow implementations and reconciliation helpers (for example missing scheduled post rescans).
- <Badge text="adapters/" variant="path" /> — BullMQ transport: enqueue helpers used from the API and worker bootstrap code.
- <Badge text="worker/" variant="path" /> — Process entrypoints plus health checks and Sentry init.
- <Badge text="activities/" variant="path" /> — Side-effecting steps invoked from flows (publish, email send, OAuth refresh).
- <Badge text="stores/" variant="path" /> — Redis-backed state for rate limits and notification digests.
- <Badge text="scripts/" variant="path" /> — Operator utilities (env validation, queue cleanup, Railway env setup).

When <Badge text="config/orchestratorFlows.ts" variant="path" /> keeps transport on `in_process`, the API runs flows inline; with `bullmq`, these workers execute jobs from Redis queues shared with the API.


### <Badge text="agent/" variant="path" />

<FileTree>

- agent/
  - src/
    - commands/
  - server/
    - app.ts
  - skills/
    - openquok-core/
  - tests/
  - package.json
  - tsup.config.ts

</FileTree>

- <Badge text="src/" variant="path" /> — CLI implementation published as <Badge text="@openquok/auto-cli" variant="default" /> (`openquok` binary): auth, posts, integrations, analytics, uploads, and config commands.
- <Badge text="server/" variant="path" /> — Standalone OAuth2 device-flow auth server (Postgres-backed device codes, token polling). Deployed separately from the main API; the web app proxies browser routes under <Badge text="web/src/routes/(public)/cli/device" variant="path" />.
- <Badge text="skills/" variant="path" /> — Agent skill packs (for example <Badge text="openquok-core" variant="default" />) with channel recipes, provider settings, and command references for MCP clients.
- <Badge text="tests/" variant="path" /> — Vitest unit tests and CLI e2e helpers.

See <a href="/docs/configuration-agent/architecture">Auth server architecture</a> for the device-login sequence and endpoint map.

### <Badge text="extension/" variant="path" />

Chrome Manifest V3 package for **cookie-session** social channels:

<FileTree>

- extension/
  - manifest.json
  - src/
    - background.ts
    - messageHandler.ts
    - cookies/
    - refresh/
    - providers/
    - storage/
  - dist/
  - package.json
  - vite.config.ts

</FileTree>

- <Badge text="src/background.ts" variant="path" /> and <Badge text="messageHandler.ts" variant="path" /> — Entrypoints for `chrome.runtime` messages from the dashboard (<Badge text="externally_connectable" variant="param" /> in <Badge text="manifest.json" variant="path" />).
- <Badge text="src/cookies/" variant="path" /> — Read provider cookies from the user’s browser profile (requires matching <Badge text="host_permissions" variant="param" /> per platform).
- <Badge text="src/refresh/" variant="path" /> — Alarms and <Badge text="POST /integrations/extension-refresh" variant="path" /> calls using the signed <Badge text="extensionToken" variant="param" /> from channel connect.
- <Badge text="src/providers/" variant="path" /> — Extension-side provider registry aligned with <Badge text="common/src/browser-extension/cookieSessionProviders.ts" variant="path" />.

### <Badge text="infra/" variant="path" />

Docker and self-host operator assets:

<FileTree>

- infra/
  - docker-compose.yml
  - self-host/
    - docker-compose.yml
    - .env.example

</FileTree>

- <Badge text="infra/docker-compose.yml" variant="path" /> — Contributor development environment only.
- <Badge text="infra/self-host/" variant="path" /> — full stack: Redis, API, web, BullMQ workers, uploads volume; optional `cli` profile for Postgres + agent server. Default UI: <Badge text="http://localhost:4007" variant="default" />.
- <Badge text="infra/self-host/.env.example" variant="path" /> — Template for self-host env vars; operators copy to `.env` beside the Compose file.

User-facing bring-up steps live under <a href="/docs/installation">Installation</a> (especially <a href="/docs/installation/docker-compose">Docker Compose</a> — open the UI at <code>http://localhost:4007</code> after <code>up --build</code>).

### <Badge text="web/" variant="path" />

The SvelteKit app root:

<FileTree>

- web/
  - package.json
  - web-config.json
  - scripts/
    - generate-catalog-mcp-index.mjs
  - static/
  - src/
    - content/
      - docs/
    - data/
      - docs.ts
      - icons.ts
    - lib/
      - area-admin/
      - area-protected/
      - area-public/
      - catalog-mcp/
      - core/
      - docs/
        - mcp/
      - ui/
      - webmcp/
    - params/
    - routes/
      - (auth)/
      - (docs)/
      - (legal)/
      - (protected)/
      - (public)/
      - maintenance/
      - …
    - styles/
    - tests/

</FileTree>

- <Badge text="src/routes/" variant="path" /> — File-based routing. Route groups <Badge text="(public)" variant="path" />, <Badge text="(auth)" variant="path" />, <Badge text="(protected)" variant="path" />, <Badge text="(docs)" variant="path" />, <Badge text="(legal)" variant="path" /> share layouts and auth boundaries without affecting the URL prefix. <Badge text="maintenance/" variant="path" /> is the write-freeze landing page when <Badge text="MAINTENANCE_MODE=freeze_writes" variant="envBackend" /> (see <Badge text="src/lib/maintenance/" variant="path" /> and <Badge text="hooks.server.ts" variant="path" />).
- <Badge text="src/data/" variant="path" /> — Small typed registries and config imported from <Badge text="$data/…" variant="path" />(e.g. `docs.ts`, `icons.ts`).
- <Badge text="src/lib/core/" variant="path" /> — HttpGateway, cookies, shared presenters that sit next to I/O. DTOs from the API are parsed here and in repositories, not in `.svelte` files.
- <Badge text="src/lib/integrations/browser-extension/" variant="path" /> — Dashboard bridge to <Badge text="@openquok/browser-extension" variant="default" /> (connect flow, cookie encode, refresh registration after <Badge text="social-connect" variant="param" />).
- <Badge text="src/lib/area-admin/" variant="path" />, <Badge text="src/lib/area-protected/" variant="path" />, <Badge text="src/lib/area-public/" variant="path" /> — Page-level presenters, including admin console, signed-in app, public/marketing and etc. Routes import singletons from these indexes.
- <Badge text="src/lib/ui/" variant="path" /> — Reusable UI components (buttons, dialogs, docs chrome, DaisyUI-styled patterns). Feature routes pass view models and callbacks into these components.
- **Theming (DaisyUI)** — Styling favors **semantic DaisyUI + Tailwind** tokens (<Badge text="bg-base-100" variant="param" />, <Badge text="text-base-content" variant="param" />, <Badge text="border-base-300" variant="param" />, <Badge text="primary" variant="param" />, and  etc.) so theme presets swap via CSS variables instead of hand-maintained color pairs per component.
- <Badge text="src/content/" variant="path" /> — In-app docs Markdown.
- <Badge text="static/" variant="path" /> — Public assets (favicon, PWA icons, doc images under <Badge text="docs/_assets/" variant="path" />).

<h4 id="web-origin-mcp">Agents and docs on the website (MCP)</h4>

An AI assistant can connect to OpenQuok in two different ways. **Workspace MCP** runs on the API. It schedules posts and manages channels. You need an <Badge text="opo_" variant="default" /> API key. See <a href="/docs/getting-started-for-mcp">Introduction to OpenQuok MCP</a>.

The **website** offers a second, read-only connection. It helps assistants search this docs site, open a page, or look up public catalog content (playbooks, pricing, compare pages, and similar). No API key is required.

- **HTTP** — Point your MCP client at your site origin plus <Badge text="/mcp" variant="path" /> (the same host as <Badge text="/docs" variant="path" />).
- **WebMCP (browser)** — Optional Chromium preview. The assistant can use the same read-only tools while you view <Badge text="/docs" variant="path" /> or a public marketing page. Workspace tools are not available in the tab.

To enable or test WebMCP on your build, use <a href="/docs/configuration-web/webmcp">WebMCP</a> and <a href="/docs/configuration-web/marketing-mcp-tools">marketing catalog MCP</a> under Configuration - Web.

<p><strong>Contributors</strong> — Implementation lives under <Badge text="web/src/lib/docs/mcp/" variant="path" />, <Badge text="web/src/lib/catalog-mcp/" variant="path" />, and <Badge text="web/src/lib/webmcp/" variant="path" />. Product MCP stays in <Badge text="backend/mcp/" variant="path" /> only. Follow <Badge text=".cursor/rules/web-webmcp.mdc" variant="path" />; run <Badge text="pnpm --filter ./web run generate:mcp-indexes" variant="path" /> and web unit tests when you change catalog or tool behavior. See <a href="/docs/developer-guidelines/submit-a-pr">Submit a pull request</a>.</p>

#### Marketing copy (programmatic SEO)

Routes under <Badge text="src/routes/(public)/" variant="path" /> stay **generic** (one `+page` per surface). Hero, FAQ, meta strings, and hub blurbs live under <Badge text="web/src/lib/content/constants/" variant="path" />. Import from the **canonical module** for each public URL (e.g. <Badge text="agents/index.ts" variant="path" />, <Badge text="channels/index.ts" variant="path" />) — not legacy root <Badge text="public*Config.ts" variant="path" /> shims. Tool-specific marketing config may also live under feature libs (e.g. <Badge text="web/src/lib/best-time-to-post/constants/" variant="path" />).

| Kind | Edit when | Examples |
| --- | --- | --- |
| **Generic** | Hub or shared builders for every slug on a surface | <Badge text="hubs/channels.ts" variant="path" />, <Badge text="channels/api/_shared/publicApiCapabilityAudienceConfig.ts" variant="path" />, <Badge text="channels/api/posting/general.ts" variant="path" /> |
| **Tailored** | One URL needs its own hero, meta, or feature copy | <Badge text={programmaticSeoPaths.channelsSlugTs} variant="path" />, <Badge text={programmaticSeoPaths.apisPlatformsSlugTs} variant="path" />, <Badge text={programmaticSeoPaths.agentsHostsSlugTs} variant="path" /> |

**Rule:** match the public URL. Example: <Badge text="/social-media-posting-api/x" variant="path" /> → <Badge text="channels/api/posting/platforms/x.ts" variant="path" />; the posting API hub → generic capability configs under <Badge text="channels/api/_shared/" variant="path" /> and <Badge text="channels/api/index.ts" variant="path" />.

Paths below are repo-relative from <Badge text="web/src/lib/content/constants/" variant="path" /> unless noted.

| Public surface | Canonical import | Tailored per slug |
| --- | --- | --- |
| <Badge text="/channels" variant="path" />, <Badge text={programmaticSeoPaths.channelsUrlSlug} variant="path" /> | <Badge text="channels/index.ts" variant="path" />, <Badge text="hubs/channels.ts" variant="path" /> | <Badge text={programmaticSeoPaths.channelsSlugTs} variant="path" /> + <Badge text="channels/catalog/seeds.ts" variant="path" /> |
| <Badge text="/agents" variant="path" />, host <Badge text={programmaticSeoPaths.agentsUrlSlug} variant="path" /> | <Badge text="agents/index.ts" variant="path" />, <Badge text="hubs/agents.ts" variant="path" /> | <Badge text={programmaticSeoPaths.agentsHostsSlugTs} variant="path" /> + <Badge text="agents/seeds.ts" variant="path" /> |
| MCP client on <Badge text={programmaticSeoPaths.agentsUrlSlug} variant="path" /> | <Badge text="mcps/index.ts" variant="path" /> | <Badge text={programmaticSeoPaths.mcpsHostsSlugTs} variant="path" /> + <Badge text="mcps/seeds.ts" variant="path" /> |
| <Badge text={programmaticSeoPaths.agentsHostChannelSlugUrl} variant="path" /> (skill host) | <Badge text="agents/channels/index.ts" variant="path" /> | <Badge text={programmaticSeoPaths.agentsChannelsHostTs} variant="path" /> + <Badge text={programmaticSeoPaths.channelsChannelSlugTs} variant="path" /> |
| <Badge text={programmaticSeoPaths.agentsHostChannelSlugUrl} variant="path" /> (MCP client) | <Badge text={programmaticSeoPaths.mcpsChannelsMaintainerIndex} variant="path" /> | <Badge text={programmaticSeoPaths.mcpsHostsSlugTs} variant="path" /> + <Badge text={programmaticSeoPaths.channelsChannelSlugTs} variant="path" /> + <Badge text="buildMcpChannelLandingVm.ts" variant="path" /> (no <Badge text={programmaticSeoPaths.mcpsChannelsChannelSlugTs} variant="path" /> files) |
| <Badge text="/social-media-posting-api" variant="path" />, <Badge text="/social-media-scheduling-api" variant="path" /> (+ <Badge text={programmaticSeoPaths.apiSurfaceSlugSegment} variant="path" />) | <Badge text="channels/api/index.ts" variant="path" />, <Badge text="channels/api/_shared/*" variant="path" /> | <Badge text={programmaticSeoPaths.channelsApiPostingPlatformsSlugTs} variant="path" />; scheduling hub in <Badge text="channels/api/scheduling/" variant="path" /> |
| <Badge text="/tools/*" variant="path" /> | <Badge text="hubs/tools.ts" variant="path" /> | <Badge text={programmaticSeoPaths.channelsToolsToolGeneralTs} variant="path" />, <Badge text={programmaticSeoPaths.channelsToolsToolFaqTs} variant="path" />; optional Tier 3 <Badge text={programmaticSeoPaths.channelsToolSurfacesSlugTs} variant="path" /> |
| <Badge text="/compare" variant="path" />, <Badge text="/alternatives" variant="path" /> | <Badge text="competitors/index.ts" variant="path" />, <Badge text="hubs/compare.ts" variant="path" /> | <Badge text={programmaticSeoPaths.competitorsProductTs} variant="path" /> |
| <Badge text="/self-hosting" variant="path" /> | <Badge text="marketing/self-hosting-landing.ts" variant="path" />, <Badge text="marketing/self-hosting-who-is-for.ts" variant="path" /> | — |
| <Badge text="/social-media-management" variant="path" /> (legacy <Badge text="/run-social-media-on-autopilot" variant="path" /> → 308 in <Badge text="hooks.server.ts" variant="path" />), <Badge text="/directory-submission-tool" variant="path" /> | <Badge text="marketing/social-autopilot-landing.ts" variant="path" />, <Badge text="marketing/directory-submission-landing.ts" variant="path" /> | — |
| <Badge text="/" variant="path" /> and shared hub chrome | <Badge text="landing/index.ts" variant="path" /> (hero, breadcrumbs, who-is-for, setup-steps-footer) — not channel or self-host landings | — |
| Shared FAQ pool | <Badge text="faq/index.ts" variant="path" /> (<Badge text="PUBLIC_FAQ_ITEMS" variant="param" />, <Badge text="appendPublicGeneralFaqItems" variant="param" />, <Badge text="PUBLIC_*_FAQ_ITEM_IDS" variant="param" />) | Tailored arrays in catalogs and <Badge text="hubs/*.ts" variant="path" /> |

**Channels:** per-slug VMs in <Badge text="channels/catalog/platforms/" variant="path" />; register in <Badge text="channels/catalog/seeds.ts" variant="path" /> (<Badge text="PUBLIC_CHANNEL_LANDING_PAGES" variant="param" />). Maintainer map: <Badge text="channels/catalog/index.ts" variant="path" />. Shared: <Badge text="types.ts" variant="path" />, <Badge text="shared.ts" variant="path" />, <Badge text="feature-bento.ts" variant="path" /> in <Badge text="catalog/" variant="path" />. Optional fourth WhoIsFor: <Badge text="audienceTailoredCard" variant="param" /> on the platform file; <Badge text="channels/index.ts" variant="path" /> merges for agent/API pages. **Do not** confuse <Badge text="landing/" variant="path" /> (home/hub chrome) or <Badge text="marketing/self-hosting-landing.ts" variant="path" /> (`/self-hosting` only) with channel catalog files.

**FAQs:** tailored Q&A in each catalog or hub file; append shared rows with <Badge text="appendPublicGeneralFaqItems" variant="param" /> and the matching <Badge text="PUBLIC_*_FAQ_ITEM_IDS" variant="param" /> from <Badge text="faq/index.ts" variant="path" />. Link helpers: <Badge text="web/src/lib/content/utils/publicFaqLinks.ts" variant="path" />.

**Agents:** CLI install snippets → <Badge text="agents/cli-command-reference.ts" variant="path" />; skill example JSON → <Badge text="agents/core-example-json.ts" variant="path" />.

Route path helpers (not copy): <Badge text="web/src/lib/area-public/constants/getRootPathPublic*.ts" variant="path" />.

**Maintainer-only (do not import from app code, routes, or presenters):** <Badge text="_dev/programmatic-landing/publicProgrammaticLandingRegistry.ts" variant="path" /> — surface list, page counts, <Badge text="estimateNewProviderMarketingPages(slug)" variant="param" />. Verify after catalog changes:

```bash
pnpm --filter ./web run test:pseo-registry
```

Route-shaped catalogs also live under <Badge text="channels/api/" variant="path" />, <Badge text="channels/catalog/" variant="path" />, <Badge text="channels/tools/" variant="path" />, <Badge text="hubs/" variant="path" />, <Badge text="faq/" variant="path" />, <Badge text="landing/" variant="path" />, <Badge text="marketing/" variant="path" />, and <Badge text="self-hosting/" variant="path" />.

**Related Cursor rules:** programmatic SEO (constants, templates, FAQ funnel, footer) — <Badge text=".cursor/rules/web-seo-pseo.mdc" variant="path" />; FAQ ids and append sets — <Badge text="web-landing-faqs.mdc" variant="path" />; adding channels / agents — <Badge text="add-social-provider-integration.mdc" variant="path" />, <Badge text="add-agent.mdc" variant="path" />.

<h4 id="presenters-repositories">Presenters, repositories, and tests</h4>

OpenQuok separates **UI templates** from **data and screen logic** so the SvelteKit app stays maintainable when marketing surfaces, the workspace, and admin tools grow together. Routes and shared <Badge text="$lib/ui/" variant="path" /> components render **view models**; they do not call <Badge text="HttpGateway" variant="param" /> or repositories directly.

**Data flow:** API **DTO** (gateway) → **programmer model** (<Badge text="*Pm" variant="param" />, repository) → **view model** (<Badge text="*Vm" variant="param" />, presenter) → Svelte markup.

| Layer | Role | Typical files |
|-------|------|----------------|
| **UI (Svelte)** | Layout and inputs only; bind to <Badge text="*Vm" variant="param" /> fields; forward actions to the page or feature presenter. | <Badge text="+page.svelte" variant="param" />, <Badge text="$lib/ui/**" variant="path" /> |
| **Page presenter** | One screen: loading, toasts, which feature presenters to call; wired from <Badge text="area-protected/" variant="path" />, <Badge text="area-public/" variant="path" />, <Badge text="area-admin/" variant="path" /> indexes. | <Badge text="*Page.presenter.svelte.ts" variant="param" /> under <Badge text="area-*/" variant="path" /> |
| **Feature presenter** | Reusable slice (scheduler, blog upsert, settings); owns domain <Badge text="$state" variant="param" />; calls repositories. | <Badge text="*.presenter.svelte.ts" variant="param" /> under each <Badge text="$lib/" variant="path" /> feature module |
| **Get presenter** | Stateless **PM → VM** mappers for reads and lists (<Badge text="loadXxxVm" variant="param" />). | <Badge text="Get*.presenter.svelte.ts" variant="param" /> |
| **Repository** | HTTP via config endpoints; maps DTO → PM; returns PM only to presenters. | <Badge text="*.repository.svelte.ts" variant="param" /> |
| **Gateway** | Fetch and transport errors at the wire boundary. | <Badge text="$lib/core/HttpGateway" variant="path" /> |

#### Why separate repository and presenter?

**Separation of concerns:** repositories answer *what the backend returned and what the domain allows*; presenters answer *what this screen shows and does next*. Templates stay thin, so you can change API shapes in one repository file without rewriting every modal and table.

**Maintainability:** the same pattern covers the signed-in workspace, <Badge text="secret-admin/blog-manager" variant="path" />, and public compare pages—business rules do not scatter across <Badge text="*.svelte" variant="param" /> files. That also helps AI-assisted edits: assistants can target a presenter or repository file instead of mixing fetch logic into markup.

**Testing:** stub the gateway to test repositories; stub repositories to test presenters—assert on <Badge text="*Pm" variant="param" /> / <Badge text="*Vm" variant="param" /> state instead of the DOM. Example: <Badge text="web/src/lib/user-auth/Authentication.test.ts" variant="path" />.

**Convention reference:** layering rules, naming (<Badge text="*Pm" variant="param" /> / <Badge text="*Vm" variant="param" /> / <Badge text="*ViewModel" variant="param" />), page vs child routes, and toast patterns live in <Badge text=".cursor/rules/web-repository-presenter-architecture.mdc" variant="path" /> and <Badge text="web-page-presenter-conventions.mdc" variant="path" /> under <Badge text=".cursor/rules/" variant="path" />.

## Document Directories

### <Badge text="src/content/docs/" variant="path" />

This is where in-app documentation markdown lives. Each <Badge text=".md" variant="path" /> file becomes a page; URLs follow the folder path. Locale mirrors live beside <Badge text="docs/" variant="path" /> (e.g. <Badge text="docs-es/" variant="path" /> → <Badge text="/docs/es/…" variant="path" />).

Sidebar tabs and section order are declared in <Badge text="src/lib/docs/constants/config.ts" variant="path" /> as <code>docsTabs</code>: General, Cloud, Self-hosting, CLI, MCP, Public API, Add OpenQuok to your app, Contributing.

<FileTree>

- src/content/docs/
  - getting-started/
  - channels/
  - creating-posts/
  - posts-management/
  - saved/
  - settings/
  - platforms/
  - automations/
  - insights/
  - media/
  - troubleshooting/
  - help/
  - cloud/
  - billing/
  - getting-started-for-dev/
  - installation/
  - configuration-backend/
  - configuration-web/
  - configuration-worker/
  - configuration-agent/
  - admin/
  - social-integration/
  - getting-started-for-cli/
  - cli-usages/
  - cli-examples/
  - agent-setup-guides/
  - other-skills/
  - getting-started-for-mcp/
  - mcp-examples/
  - mcp-references/
  - mcp-setup-guides/
  - getting-started-for-public-api/
  - public-api-providers/
  - oauth2-for-apps/
  - apis-integrations/
  - apis-posts/
  - apis-analytics/
  - apis-notifications/
  - apis-uploads/
  - developer-guidelines/
  - contribution-opportunities/
  - publish-listings/
  - documentation-contribution/

</FileTree>

- **General tab** — Product usage: <Badge text="getting-started/" variant="path" /> through <Badge text="help/" variant="path" /> (including <Badge text="saved/" variant="path" />, <Badge text="insights/" variant="path" />, <Badge text="media/" variant="path" />, <Badge text="troubleshooting/" variant="path" />).
- **Cloud tab** — <Badge text="cloud/" variant="path" /> and <Badge text="billing/" variant="path" />.
- **Self-hosting tab** — Operator install and config: <Badge text="installation/" variant="path" /> (including <Badge text="maintenance-mode.md" variant="path" />), <Badge text="configuration-*" variant="path" />, <Badge text="admin/" variant="path" />, and <Badge text="social-integration/" variant="path" />.
- **Public API tab** — <Badge text="getting-started-for-public-api/" variant="path" />, <Badge text="public-api-providers/" variant="path" />, <Badge text="apis-*" variant="path" />, and <Badge text="oauth2-for-apps/" variant="path" />.
- **Contributing tab** — <Badge text="developer-guidelines/" variant="path" />, <Badge text="contribution-opportunities/" variant="path" />, <Badge text="publish-listings/" variant="path" />, and <Badge text="documentation-contribution/" variant="path" />.

### <Badge text="src/lib/docs/" variant="path" />

The documentation engine:

- <Badge text="constants/config.ts" variant="path" /> — Defines docs site metadata, <code>docsTabs</code> (General, Cloud, Self-hosting, CLI, MCP, Public API, Add OpenQuok to your app, Contributing), <Badge text="docsMcpPath" variant="param" />, <Badge text="webMcpEnabled" variant="param" />, i18n, and assembles `docsConfig`
- <Badge text="content.ts" variant="path" /> — Content loader that discovers and parses markdown files
- <Badge text="navigation.ts" variant="path" /> — Generates sidebar navigation and maps paths/slugs to the active tab
- <Badge text="types.ts" variant="path" /> — TypeScript types for docs, navigation, and config
- <Badge text="mcp/" variant="path" /> — Streamable HTTP <Badge text="/mcp" variant="path" /> handler, shared <Badge text="docsToolExecutors.ts" variant="path" />, <Badge text="webOriginMcpEvals.ts" variant="path" />, and <Badge text="webOriginMcpToolIds.ts" variant="path" /> (canonical id list for HTTP and tests)
- <Badge text="utils/site/buildLlmsTxt.ts" variant="path" /> — <Badge text="llms.txt" variant="path" /> includes web-origin MCP tool summaries for crawlers
- <Badge text="utils/ui/tocState.svelte.ts" variant="path" /> — Table of contents state management

### <Badge text="src/lib/ui/components/docs/" variant="path" />

Documentation UI (layouts, MDX helpers, search, nav):

- <Badge text="layout/" variant="path" /> — Header, footers, sidebars
- <Badge text="nav/" variant="path" /> — Breadcrumbs, keyboard nav, social links
- <Badge text="search/" variant="path" /> — Command palette search
- <Badge text="mdx/" variant="path" /> — Callout, tabs, cards, and other markdown components

## Configuration Files

### Root (monorepo)

| File | Purpose |
|------|---------|
| <Badge text="package.json" variant="path" /> | Workspace scripts (`pnpm` filters), shared devDependencies, `packageManager` pin |
| <Badge text="pnpm-workspace.yaml" variant="path" /> | Workspace package globs |
| <Badge text=".railway/railway.ts" variant="path" /> | Railway Infrastructure as Code for orchestrator worker services |
| <Badge text="vercel.backend.json" variant="path" /> / <Badge text="vercel.web.json" variant="path" /> | Vercel project wiring templates for API and web packages |
| <Badge text=".dockerignore" variant="path" /> | Excludes local artifacts from Docker build context |

### Backend

| File | Purpose |
|------|---------|
| <Badge text="package.json" variant="path" /> | Scripts, dependencies, and workspace metadata for the API package |
| <Badge text="vercel.json" variant="path" /> | Vercel deployment: routes, builds, and serverless/function wiring |
| <Badge text="tsconfig.json" variant="path" /> / <Badge text="tsconfig.build.json" variant="path" /> / <Badge text="tsconfig.tsup.json" variant="path" /> | TypeScript: editor vs production compile targets |
| <Badge text="tsup.config.ts" variant="path" /> | Bundles the deployable API surface |
| <Badge text="eslint.config.js" variant="path" /> | ESLint rules for the backend source |
| <Badge text="jest.config.js" variant="path" /> | Jest entry; see also <Badge text="jest.*.cjs" variant="path" /> / <Badge text="jest.*.js" variant="path" /> env files and <Badge text="babel.config.jest.cjs" variant="path" /> for test transforms |

### Orchestrator

| File | Purpose |
|------|---------|
| <Badge text="package.json" variant="path" /> | Worker scripts and `openquok-orchestrator` package metadata |
| <Badge text="tsconfig.json" variant="path" /> / <Badge text="tsconfig.build.json" variant="path" /> | TypeScript compile targets for workers |
| <Badge text="Dockerfile" variant="path" /> | Production worker image (one image; Compose overrides `command` per queue) |
| <Badge text="railpack.*.json" variant="path" /> | Railway buildpack configs per worker flavor |
| <Badge text="jest.config.js" variant="path" /> / <Badge text="jest.bullmq.config.js" variant="path" /> | Unit and BullMQ integration test entrypoints |
| <Badge text="babel.config.jest.cjs" variant="path" /> | Jest transform config |

### Agent

| File | Purpose |
|------|---------|
| <Badge text="package.json" variant="path" /> | CLI package (`@openquok/auto-cli`) scripts and dependencies |
| <Badge text="tsconfig.json" variant="path" /> | TypeScript for CLI sources |
| <Badge text="tsup.config.ts" variant="path" /> | Bundles the `openquok` CLI binary |
| <Badge text="vitest.config.mjs" variant="path" /> / <Badge text="run-vitest.mjs" variant="path" /> | Vitest runner for CLI tests |
| <Badge text="server/package.json" variant="path" /> | Auth server dependencies and start scripts |
| <Badge text="server/tsconfig.json" variant="path" /> | TypeScript for the device-flow server |
| <Badge text="server/vercel.json" variant="path" /> | Vercel deployment for the hosted auth server |
| <Badge text="server/Dockerfile" variant="path" /> | Optional self-host `cli` profile image |

### Common

| File | Purpose |
|------|---------|
| <Badge text="package.json" variant="path" /> | `openquok-common` workspace package metadata |
| <Badge text="tsconfig.json" variant="path" /> | TypeScript compile settings for shared types and utilities |

### SDK

| File | Purpose |
|------|---------|
| <Badge text="package.json" variant="path" /> | `@openquok/node-sdk` publish metadata and scripts |
| <Badge text="tsconfig.json" variant="path" /> | TypeScript compile settings |
| <Badge text="tsup.config.ts" variant="path" /> | Bundles the published SDK entrypoint |

### Infra

| File | Purpose |
|------|---------|
| <Badge text="infra/docker-compose.yml" variant="path" /> | Contributor Redis (+ optional CLI Postgres) for local dev |
| <Badge text="infra/self-host/docker-compose.yml" variant="path" /> | Full self-host stack (API, web, workers, Redis; optional `cli` profile) |
| <Badge text="infra/self-host/.env.example" variant="path" /> | Operator env template (Supabase keys, Redis, OAuth apps, self-host defaults) |

### Web

| File | Purpose |
|------|---------|
| <Badge text="svelte.config.js" variant="path" /> | SvelteKit + MDSvex configuration |
| <Badge text="vite.config.ts" variant="path" /> | Vite + Tailwind CSS setup |
| <Badge text="package.json" variant="path" /> | Scripts and dependencies for the SvelteKit app |
| <Badge text="web-config.json" variant="path" /> | Web package metadata consumed by tooling |
| <Badge text="vercel.json" variant="path" /> | Vercel adapter and deployment settings |
| <Badge text="tsconfig.json" variant="path" /> | TypeScript for the SvelteKit app |
| <Badge text="eslint.config.js" variant="path" /> | ESLint rules for web sources |
| <Badge text="scripts/generate-catalog-mcp-index.mjs" variant="path" /> | Build-time JSON index for catalog <Badge text="search_*" variant="default" /> MCP tools |
| <Badge text="scripts/webmcp-e2e-smoke.mjs" variant="path" /> | Optional Chromium WebMCP smoke (see <Badge text="test:webmcp-e2e" variant="param" /> script) |
| <Badge text="src/lib/docs/constants/config.ts" variant="path" /> | Docs site title, sidebar tabs/sections, <Badge text="docsMcpPath" variant="param" />, <Badge text="webMcpEnabled" variant="param" />, locales; assembles `docsConfig` |
| <Badge text="src/data/docs.ts" variant="path" /> | Docs site social URLs and shared docs data |

## Related Section(s)

<CardGrid>
<LinkCard title="General" description="What OpenQuok is and how to use the social scheduler" href="/docs" />
<LinkCard title="Cloud" description="Hosted plans, trial, and billing" href="/docs/cloud" />
<LinkCard title="Quick Start" description="Get started with OpenQuok installation" href="/docs/getting-started-for-dev/quick-start" />
<LinkCard title="Supabase backup" description="Layers 1–3 and cutover scripts under .backups/" href="/docs/configuration-backend/supabase-backup" />
<LinkCard title="Maintenance mode" description="Cross-stack write-freeze for cutover windows" href="/docs/installation/maintenance-mode" />
<LinkCard title="Documentation contribution" description="Tabs, sidebar config, and how to author docs pages" href="/docs/documentation-contribution" />
<LinkCard title="WebMCP (browser)" description="Enable in-browser MCP on docs and public pages" href="/docs/configuration-web/webmcp" />
<LinkCard title="Marketing catalog MCP" description="HTTP /mcp tools for hubs, pricing, and compare" href="/docs/configuration-web/marketing-mcp-tools" />
<LinkCard title="Adding a social provider" description="Channel catalog, pSEO routes, bento, and footer wiring" href="/docs/contribution-opportunities/add-provider" />
<LinkCard title="Adding a directory channel" description="Auto-launch fixtures, extension autofill, and migration sync" href="/docs/contribution-opportunities/add-directory" />
</CardGrid>