---
title: Vite (SvelteKit)
description: Set web environment variables for local and production.
order: 0.5
lastUpdated: 2026-12-07
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

The **web** app is built with **SvelteKit on Vite**. At runtime it reads public env vars in the <Badge text="VITE_*" variant="envWeb" /> family from <Badge text="web/.env.*" variant="envWeb" /> (Vite loads these at dev and build time).

When you change values in <Badge text="web/.env.development.local" variant="envWeb" /> or <Badge text="web/.env.production.local" variant="envWeb" />, restart the web dev server or rebuild so Vite can load the new values.

## Steps

<Steps
	howToName="Vite Configuration Steps"
	howToDescription="Configure VITE_* variables for the SvelteKit web app"
>

### Copy the development env template

Copy <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/web/.env.development.example"><Badge text="web/.env.development.example" variant="envWeb" /></DocsExternalLink> to <Badge text="web/.env.development.local" variant="envWeb" />.

### Set required variables

Set these in <Badge text="web/.env.development.local" variant="envWeb" /> (values from your backend, Supabase, Stripe, and analytics setup):

```bash
VITE_API_BASE_URL=
VITE_FRONTEND_DOMAIN_URL=
VITE_PUBLIC_SUPABASE_URL=
VITE_PUBLIC_STRIPE_PUBLISHABLE_KEY=
VITE_PUBLIC_STRIPE_PRICE_ID_SOLO_MONTHLY=
VITE_PUBLIC_STRIPE_PRICE_ID_SOLO_YEARLY=
VITE_PUBLIC_STRIPE_PRICE_ID_TEAM_MONTHLY=
VITE_PUBLIC_STRIPE_PRICE_ID_TEAM_YEARLY=
VITE_PUBLIC_STRIPE_PRICE_ID_ULTIMATE_MONTHLY=
VITE_PUBLIC_STRIPE_PRICE_ID_ULTIMATE_YEARLY=
VITE_PUBLIC_STRIPE_PRICE_ID_MAX_MONTHLY=
VITE_PUBLIC_STRIPE_PRICE_ID_MAX_YEARLY=
VITE_PUBLIC_GOOGLE_ANALYTICS_MEASUREMENT_ID=
```

<Callout type="note">
<p>Treat <code>www</code> and the apex host as different origins—for example <code>https://www.example.com</code> and <code>https://example.com</code> are not interchangeable for OAuth.</p>
<p>In <strong>production</strong>, set <Badge text="VITE_FRONTEND_DOMAIN_URL" variant="envWeb" /> to the <strong>same</strong> string as <Badge text="FRONTEND_DOMAIN_URL" variant="envBackend" /> on the backend (see <a href="/docs/configuration-backend">Configuration - Backend</a> and <a href="/docs/installation/production-deployment">Production deployment</a>). The backend builds provider redirect URIs from <Badge text="FRONTEND_DOMAIN_URL" variant="envBackend" /> only; Meta and similar dashboards must list those full URLs character-for-character.</p>
<p>Do not add a trailing slash after the host. If you change either variable, rebuild the web app and restart or redeploy the API so both pick up the new origin.</p>
</Callout>

<h3 id="https-local-development-and-the-api-base-url">HTTPS local development and the API base URL</h3>

The web dev server in this repo uses <strong>HTTPS</strong> on <code>https://localhost:5173</code> (local certificates under <Badge text="web/.cert/" variant="path" />). Session cookies for sign-in must be issued on the <strong>same site</strong> as the page origin, so the browser should call the API as <strong>same-origin</strong> <code>/api/...</code> in development, not a separate <code>http://localhost:3000</code> origin.

<Callout type="warning">
<p>Do not point VITE_API_BASE_URL at http://localhost:3000 when the app runs on HTTPS. If <Badge text="VITE_API_BASE_URL" variant="envWeb" /> is set to <code>http://localhost:3000</code> while you open the app on <code>https://localhost:5173</code>, the scheme differs and the browser treats that as a different site: refresh cookies may not be sent and Google sign-in can loop or fail.</p>
<p>For local HTTPS, <strong>omit</strong> <Badge text="VITE_API_BASE_URL" variant="envWeb" /> from <Badge text="web/.env.development.local" variant="envWeb" /> (or set it to an empty value). The web app then uses a relative API base so requests go to <code>https://localhost:5173/api/...</code>.</p>
</Callout>

In development, <Badge text="web/src/hooks.server.ts" variant="path" /> forwards <code>/api/*</code> to the process listening on <code>http://localhost:3000</code> (see <Badge text="web/vite.config.ts" variant="path" /> for the same target). Optional override: set <code>DEV_BACKEND_PROXY_TARGET</code> in <Badge text="web/.env.development.local" variant="envWeb" /> if the API is not on port 3000.


### Set production env values

For deployment, ensure <Badge text="web/.env.production.local" variant="envWeb" /> (or your host’s production env) sets the same key names with production values. Double-check <Badge text="VITE_FRONTEND_DOMAIN_URL" variant="envWeb" /> against <Badge text="FRONTEND_DOMAIN_URL" variant="envBackend" /> on the API before you register OAuth redirect URIs in external dashboards.

<Callout type="note">
<p>Vercel builds need <Badge text="VITE_API_BASE_URL" variant="envWeb" /> and <Badge text="VITE_FRONTEND_DOMAIN_URL" variant="envWeb" />. Details: <a href="/docs/installation/vercel#prerendered-marketing-html-web-build">Prerendered marketing HTML</a>.</p>
<p>When the API is on a separate host (for example <code>https://api.openquok.com</code> while the SPA is on <code>https://www.openquok.com</code>), <Badge text="VITE_API_BASE_URL" variant="envWeb" /> is enough: <Badge text="web/src/hooks.server.ts" variant="path" /> forwards <Badge text="/api/*" variant="path" /> on the web domain to that origin. Self-host Docker can override the proxy with <Badge text="OPENQUOK_API_PROXY_TARGET" variant="envRuntime" /> when the container must reach an internal API URL (see <a href="/docs/installation/docker">Docker</a>).</p>
</Callout>

Stripe subscription price ids are configured on the **web** (`VITE_PUBLIC_STRIPE_PRICE_ID_SOLO_MONTHLY`, and so on). See <a href="/docs/configuration-backend/stripe">Stripe billing</a>.

<h3 id="production-build-phases">Production build phases</h3>

From <Badge text="web/" variant="path" />, <Badge text="pnpm build" variant="path" /> (or <Badge text="pnpm run build:vite" variant="path" />) runs <Badge text="generate:mcp-indexes" variant="path" />, then Vite, then <Badge text="pagefind-index.mjs" variant="path" />.

<Callout type="note">
<p>Client Rollup finishing (<code>✓ built in …</code>) is <strong>not</strong> the end of the build. SvelteKit then prerenders docs and marketing routes, runs the adapter, and (full <code>pnpm build</code>) indexes search. That phase can take <strong>15–30+ minutes</strong> with sparse console output (<code>Prerendering</code> and one line per URL).</p>
<p>If logs stop after the client chunk table, the build may still be running. Watch progress with <code>find .svelte-kit/output/prerendered -type f | wc -l</code>, or read <code>[openquok-build]</code> lines on <strong>stderr</strong> from <Badge text="web/scripts/vite-build.mjs" variant="path" />.</p>
<p>Avoid piping huge client chunk output through <code>| tee</code> — when the pipe buffer fills, Vite can block on <code>stdout</code> and look hung. Prefer <code>pnpm run build:vite &gt; /tmp/vite-build.log 2&gt;&amp;1</code> or <code>stdbuf -oL</code> with <code>tee</code>.</p>
<p>Only one build at a time: <Badge text=".svelte-kit/.build.lock" variant="path" /> from <Badge text="vite-build.mjs" variant="path" />. Remove the lock only when no <code>vite build</code> process is active.</p>
<p><Badge text="NODE_OPTIONS=--max-old-space-size=8192" variant="envRuntime" /> is set in <Badge text="web/package.json" variant="path" /> for production builds.</p>
</Callout>

</Steps>

<Callout type="note" title="Tip: keep secrets in env files">
Do not hard-code secrets in the source code. Use <Badge text="web/.env.development.local" variant="envWeb" /> (and production equivalents) for secrets; commit only templates such as <Badge text="web/.env.development.example" variant="envWeb" />.
</Callout>

## Related configuration

<CardGrid>
<LinkCard title="Production deployment" description="Canonical FRONTEND_DOMAIN_URL, CORS, and redeploy notes" href="/docs/installation/production-deployment" />
<LinkCard title="Configuration - Backend" description="FRONTEND_DOMAIN_URL and OAuth redirect construction" href="/docs/configuration-backend" />
<LinkCard title="Config defaults" description="CONFIG_SCHEMA_* and fallbacks beyond Vite env" href="/docs/configuration-web/config-defaults" />
<LinkCard title="PWA configuration" description="Edit web-config.json for app name and icon metadata" href="/docs/configuration-web/pwa" />
<LinkCard title="Configuration - Web" description="Back to the web configuration hub" href="/docs/configuration-web" />
</CardGrid>
