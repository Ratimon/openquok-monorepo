---
title: Configuration - Backend
description: Getting Started to Backend configuration and its services in OpenQuok.
order: 0
lastUpdated: 2027-01-01
sidebar:
  label: Overview
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

The **backend** reads its runtime settings from **environment variables**, and you also configure your **Supabase** project in the <DocsExternalLink href="https://supabase.com/dashboard">Supabase Dashboard</DocsExternalLink> (database, authentication, API keys, and related project settings).

An example file with the most commonly used settings is checked in at <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/backend/.env.development.example"><Badge text="backend/.env.development.example" variant="envBackend" /></DocsExternalLink>. Copy it to <Badge text="backend/.env.development.local" variant="envBackend" /> under <Badge text="backend/" variant="path" /> (the example header explains load order and how it relates to <Badge text="backend/.env" variant="path" />). Use that local file for secrets and overrides you do not commit.

For **production**, follow the same naming convention: maintain <Badge text="backend/.env.production.local" variant="envBackend" /> . In local development, keep <Badge text="NODE_ENV" variant="envRuntime" /> set to **development**; for deployment, use **production**.

```bash
NODE_ENV=development
FRONTEND_DOMAIN_URL=https://localhost:5173
```

<Callout type="warning">
<p><Badge text="FRONTEND_DOMAIN_URL" variant="envBackend" /> must be the <strong>exact</strong> browser origin (<code>http</code>/<code>https</code>, <code>www</code> vs apex). The backend builds OAuth callbacks from it. Local dev: <code>https://localhost:5173</code> (HTTPS).</p>
</Callout>

<Callout type="tip">
<p>Keep it equal to <Badge text="VITE_FRONTEND_DOMAIN_URL" variant="envWeb" />. Provider consoles (Meta, Stripe, …) must use that <strong>same</strong> origin in every redirect URI, or OAuth fails with invalid-redirect errors.</p>
</Callout>

## Common setup steps

<Steps
	howToName="Backend Setup Steps"
	howToDescription="Getting Started to Backend configuration"
>

### Start with the example env file

Copy <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/backend/.env.development.example"><Badge text="backend/.env.development.example" variant="envBackend" /></DocsExternalLink> to <Badge text="backend/.env.development.local" variant="envBackend" /> and fill in values. Restart the backend after changes.

### Configure Supabase in the dashboard

Create a Supabase project, then collect the URL + keys you need (API keys and JWT settings). Some features (like cron  on Supabase Cloud) require enabling a dashboard integration before running migrations.

### Add optional services as needed

Configure Redis, Sentry (optional), Google OAuth (optional), email (Resend in production), and storage (Cloudflare R2 or local disk) depending on what you enable in your environment variables.

</Steps>

## Guides

<CardGrid>
<LinkCard title="Docker (local services)" description="Local Redis for contributors, plus pointer to the self-host Compose stack" href="/docs/configuration-backend/docker" />
<LinkCard title="Supabase" description="Project setup, keys, dashboard settings, and local vs cloud notes" href="/docs/configuration-backend/supabase" />
<LinkCard title="Redis cache" description="Switch cache provider to Redis and configure REDIS_* variables" href="/docs/configuration-backend/redis" />
<LinkCard title="Cache design" description="Where data lives, how caching works, and stale public pages after edits." href="/docs/configuration-backend/cache-design" />
<LinkCard title="Sentry" description="Enable error monitoring with SENTRY_DSN" href="/docs/configuration-backend/sentry" />
<LinkCard title="Observability" description="Request ids, log drains, and ops email for production" href="/docs/configuration-backend/observability" />
<LinkCard title="Cloudflare R2" description="S3-compatible storage for social composer and canvas exports" href="/docs/configuration-backend/cloudflare-r2" />
<LinkCard title="Database & migrations" description="Supabase CLI, migrations, cron extension, and type generation" href="/docs/configuration-backend/database" />
<LinkCard title="Google OAuth" description="Supabase Auth, Google Cloud, and backend callback URLs" href="/docs/configuration-backend/google-oauth" />
<LinkCard title="Supabase backup" description="Backup layers, and freeze-before-dump cutover runbook" href="/docs/configuration-backend/supabase-backup" />
<LinkCard title="Email (Resend / local)" description="Supabase email confirmations, local inbox, and Resend production setup" href="/docs/configuration-backend/resend" />
<LinkCard title="Rate limiting" description="Traffic caps for sign-in, the workspace, public pages, and API keys." href="/docs/configuration-backend/rate-limiting" />
<LinkCard title="Stripe billing" description="Workspace subscriptions, webhooks, and media storage quotas" href="/docs/configuration-backend/stripe" />
<LinkCard title="Directory SEO" description="DATAFORSEO_API_KEY, cache TTL, and metric tables" href="/docs/configuration-backend/directory-seo" />
</CardGrid>

## Related Section(s)

<CardGrid>
<LinkCard title="Docker Compose (self-host)" description="Run API, web, Redis, and workers from infra/self-host/" href="/docs/installation/docker-compose" />
<LinkCard title="Production deployment" description="Align FRONTEND_DOMAIN_URL with VITE_FRONTEND_DOMAIN_URL in production" href="/docs/installation/production-deployment" />
<LinkCard title="Vite (SvelteKit)" description="VITE_FRONTEND_DOMAIN_URL and OAuth alignment" href="/docs/configuration-web/vite" />
<LinkCard title="Browser extension" description="Cookie-session channels (Skool); extension ID on the web app" href="/docs/installation/chrome-extension" />
<LinkCard title="Installation" description="Deploy and configure OpenQuok" href="/docs/installation" />
<LinkCard title="Configuration - Worker" description="BullMQ workers, Docker, Redis, and Railway" href="/docs/configuration-worker" />
<LinkCard title="Developer guidelines" description="Conventions for working in this repository" href="/docs/developer-guidelines" />
</CardGrid>