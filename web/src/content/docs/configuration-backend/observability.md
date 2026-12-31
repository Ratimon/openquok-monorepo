---
title: Observability
description: Trace API errors, send logs to one place, and tune ops email when you self-host OpenQuok.
order: 6
lastUpdated: 2027-01-01
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

Each API request gets a **request id**. You see it in the <Badge text="X-Request-Id" variant="path" /> header and in <code>error.requestId</code> on errors. The backend also writes one <code>http_access</code> line per request to stdout.

Use <a href="/docs/configuration-backend/sentry">Sentry</a> for exceptions. Use access logs and optional ops email when you debug production.

## Environment variables

Set production values in your host env or <Badge text="backend/.env.production.local" variant="envBackend" />. Keys are listed in <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/backend/.env.development.example"><Badge text="backend/.env.development.example" variant="envBackend" /></DocsExternalLink>.

| Variable | What it does |
| --- | --- |
| <Badge text="HTTP_ACCESS_LOG_ENABLED" variant="envBackend" /> | One access log line per request. On in production by default. |
| <Badge text="LOG_HTTP_PATH_TEMPLATES" variant="envBackend" /> | Extra path lines for CDN debug. Leave off unless you need them. |
| <Badge text="OPS_ALERT_EMAIL" variant="envBackend" /> | Comma-separated ops inbox. If unset, mail goes to company support email. |
| <Badge text="OPS_CLIENT_INCIDENT_EMAIL_ENABLED" variant="envBackend" /> | Email on signed-in user 5xx errors. Default on. |
| <Badge text="OPS_INCIDENT_USER_ROUTE_DEDUPE_SEC" variant="envBackend" /> | Limit repeat incident mail per user and route (default 900). |
| <Badge text="OPS_INCIDENT_GLOBAL_CAP_PER_MINUTE" variant="envBackend" /> | Max incident emails per minute for the whole fleet (default 20). |
| <Badge text="CACHE_LOG_HITS" variant="envBackend" /> / <Badge text="CACHE_LOG_MISSES" variant="envBackend" /> | Very chatty. Set both to false in production. |

<Callout type="tip" title="Redis">
<p>Run <Badge text="CACHE_PROVIDER=redis" variant="envBackend" /> in production. Incident email dedupe works best with Redis. See <a href="/docs/configuration-backend/redis">Redis cache</a>.</p>
</Callout>

Recommended production noise settings:

```bash
HTTP_ACCESS_LOG_ENABLED=true
CACHE_LOG_HITS=false
CACHE_LOG_MISSES=false
LOG_HTTP_PATH_TEMPLATES=false
```

If ops mail floods during an outage, set <Badge text="OPS_CLIENT_INCIDENT_EMAIL_ENABLED=false" variant="envBackend" /> and use Sentry plus logs until you recover.

## Trace one error

1. Copy the request id from the user error, incident email, or feedback with technical details.
2. In your log tool, search for that <code>request_id</code>.
3. Read the matching <code>http_access</code> line and any error lines nearby.

Worker job logs may not include the API request id. Use time, queue name, and Sentry together when a job fails later.

## Log drains

The app does not embed a log vendor SDK. Point your platform log drain at one dataset (for example <DocsExternalLink href="https://axiom.co/docs/send-data/vercel">Axiom</DocsExternalLink>).

<Steps
	howToName="Send production logs to one dataset"
	howToDescription="Collect API and worker stdout in one place for self-hosted or hosted OpenQuok."
>

### Create a dataset

Use one dataset for API and workers.

### Drain the API

Add a log drain from the Vercel project that runs the backend.

### Drain each worker

Add a Railway log drain for each orchestrator worker. Health checks live at <Badge text="GET /health" variant="path" /> — see <a href="/docs/configuration-worker">Configuration - Worker</a>.

### Save a few queries

```text
['request_id'] == "<id-from-user>"
['msg'] == "http_access" and ['status'] >= 500
['level'] == "error"
```

</Steps>

## Monitoring checklist

- <strong>Sentry</strong> — alerts on new issues and spikes (API and workers).
- <strong>Uptime</strong> — monitor API health and each worker <Badge text="GET /health" variant="path" />.
- <strong>Logs</strong> — saved queries above; optional alerts on 5xx spikes.
- <strong>Email storm</strong> — know <Badge text="OPS_CLIENT_INCIDENT_EMAIL_ENABLED=false" variant="envBackend" /> and the global cap vars. User feedback with technical details still emails ops and skips auto-5xx caps.

## Related

<CardGrid>
<LinkCard title="Sentry" description="Error monitoring with SENTRY_DSN" href="/docs/configuration-backend/sentry" />
<LinkCard title="Redis cache" description="Redis for cache and incident dedupe" href="/docs/configuration-backend/redis" />
<LinkCard title="Configuration - Worker" description="Worker health checks" href="/docs/configuration-worker" />
<LinkCard title="Email (Resend)" description="Outbound mail for ops alerts" href="/docs/configuration-backend/resend" />
<LinkCard title="Production deployment" description="Deploy API and workers" href="/docs/installation/production-deployment" />
</CardGrid>