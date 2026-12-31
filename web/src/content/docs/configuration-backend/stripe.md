---
title: Stripe billing
description: Set up paid plans or run without billing.
order: 13
lastUpdated: 2026-10-27
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

OpenQuok uses **Stripe** for **workspace (organization) subscriptions**. Plan limits are defined in <Badge text="openquok-common" variant="path" />.

Plan enforcement (limits + feature gates) lives in the backend guards module:

| Concern | Location |
| --- | --- |
| Guard service (plan evaluation + assertions) | <Badge text="backend/guards/subscription/SubscriptionGuardService.ts" variant="path" /> |
| Route guard middlewares (`requirePlanCapability`, `requireAccountPlanCapability`) | <Badge text="backend/guards/subscription/middleware.ts" variant="path" /> |


| Surface | Role |
| --- | --- |
| **Backend** | Checkout, customer portal, webhooks, subscription rows in Postgres |
| **Web** | <Badge text="/account/billing" variant="path" /> — unified billing hub (subscription, launch one-time, credits) |
| **Database** | <Badge text="organization_subscriptions" variant="param" />, <Badge text="organizations.stripe_customer_id" variant="param"/>, <Badge text="organizations.allow_trial" variant="param"/>, <Badge text="organizations.is_trialing" variant="param"/> (organization + billing migrations) |


## Environment variables

### Backend environment variables

Set these in <Badge text="backend/.env.development.local" variant="envBackend" /> (or your host’s secret store in production). They are read only from <Badge text="backend/config/GlobalConfig.ts" variant="path" />.

```bash
STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
STRIPE_SECRET_KEY=sk_test_your_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_signing_secret
```

| Variable | Used for Stripe API calls? | Role |
| --- | --- | --- |
| <Badge text="STRIPE_SECRET_KEY" variant="envBackend" /> | Yes | Checkout sessions, Customer Portal, price lookup, server-side Stripe SDK |
| <Badge text="STRIPE_WEBHOOK_SECRET" variant="envBackend" /> | Yes (signatures) | Verify webhook payloads on <Badge text="POST /api/v1/billing/webhooks/stripe" variant="path" /> |
| <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> | **No** | **Billing mode flag** — see below |

Also ensure <Badge text="FRONTEND_DOMAIN_URL" variant="envBackend" /> matches the origin where users open the app (for example <Badge text="https://localhost:5173" variant="param" /> in local HTTPS dev). Checkout success and cancel URLs point to <Badge text="/account/billing" variant="path" /> on that host.

Templates: <DocsExternalLink href="https://github.com/Ratimon/openquok-monorepo/blob/main/backend/.env.development.example"><Badge text="backend/.env.development.example" variant="envBackend" /></DocsExternalLink>.

### Billing mode

Backend <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> is not sent to Stripe. It only answers: **is paid billing enabled?** (`billingEnabled`).

#### Self-hosted or local

Leave <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> **unset** (you may also omit <Badge text="STRIPE_SECRET_KEY" variant="envBackend" /> and <Badge text="STRIPE_WEBHOOK_SECRET" variant="envBackend" /> if you are not testing Stripe at all).

| Behavior | Effect |
| --- | --- |
| `billingEnabled` | `false` |
| Effective tier (no <Badge text="organization_subscriptions" variant="param" /> row) | **SOLO** — see <Badge text="SubscriptionService.resolveTier" variant="path" /> |
| Plan limits | SOLO limits from <Badge text="pricing.ts" variant="path" /> (used for display/quota math when a value is needed) |
| <Badge text="SubscriptionGuardService.assert" variant="path" /> | **Skipped** — subscription policy checks do not run |
| Scheduler / auto-submit lock | **Off** — <Badge text="ProtectedAppBillingPresenter" variant="path" /> only sets <code>subscriptionSchedulerLocked</code> when billing is enabled and the tier is FREE (no full-app paywall) |
| <Badge text="/account/billing" variant="path" /> | Shows an info alert: billing is not configured; no upgrade cards |

Use this for contributors, Docker self-host, or internal instances where Stripe is intentionally disabled. Empty publishable key is the self-host / local default: no paywall, guards off.

#### SaaS or production

Set **all three** backend Stripe variables. With <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> set:

| Behavior | Effect |
| --- | --- |
| `billingEnabled` | `true` |
| Effective tier  | **FREE** — paid limits until the user subscribes |
| Plan limits | Enforced from the active tier (FREE or paid plans) |
| <Badge text="SubscriptionGuardService.assert" variant="path" /> | **Active** — storage, team seats, share preview, public API, and related gates |
| <Badge text="/account/billing" variant="path" /> | Upgrade UI, hosted Checkout redirect (existing subs), Customer Portal when a Stripe customer exists |

Checkout and webhooks still require <Badge text="STRIPE_SECRET_KEY" variant="envBackend" /> and <Badge text="STRIPE_WEBHOOK_SECRET" variant="envBackend" />.

<Callout type="note" title="Two checkout paths">
<p><strong>Embedded</strong> (first-billing paywall and update card on Billing): Stripe.js with <Badge text="VITE_PUBLIC_STRIPE_PUBLISHABLE_KEY" variant="envWeb" />.</p>
<p><strong>Redirect</strong> (plan upgrades on Billing): hosted Checkout from <Badge text="POST /api/v1/billing/subscribe" variant="path" />.</p>
<p><strong>Redirect</strong> (launch Standard / Premium and credit packs): hosted Checkout from <Badge text="POST /api/v1/billing/launch-showcase/checkout" variant="path" /> → <Badge text="/account/billing?tab=launch" variant="path" /> or <Badge text="/account/billing?tab=credits" variant="path" /> (success includes <Badge text="checkout" variant="param" /> for polling).</p>
</Callout>

<Callout type="tip" title="Backend vs web publishable key">
<p>Backend <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> only toggles <Badge text="billingEnabled" variant="param" />. It is never passed to <code>loadStripe()</code>.</p>
<p>For SaaS with first-billing, set the <strong>same</strong> publishable key on the web as <Badge text="VITE_PUBLIC_STRIPE_PUBLISHABLE_KEY" variant="envWeb" />.</p>
</Callout>

### Web publishable key

```bash
VITE_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

Required for **embedded** Checkout.

<Badge text="billingEnabled" variant="param" /> still comes from the API (backend <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" />), not from this Vite variable. Leave both empty for self-host.

For SaaS, set the **same** publishable key on backend and web.

This key also gates PostHog product analytics when empty — see <a href="/docs/admin/product-analytics">Product analytics</a>.

### Price IDs

In the Stripe Dashboard (Test mode first), create **recurring** prices for **SOLO**, **TEAM**, **ULTIMATE**, and **10x Max** (monthly and yearly), plus **one-time** prices for launch **Standard**, **Premium**, and credit packs. Each `price_…` must match on web and backend — same id, different env var prefix (see <Badge text="web/src/lib/billing/constants/config.ts" variant="path" /> and <Badge text="backend/.env.development.example" variant="envBackend" />).

**Web** — <Badge text="web/.env.development.local" variant="envWeb" /> (embedded subscribe + billing UI):

```bash
# Subscriptions (recurring)
VITE_PUBLIC_STRIPE_PRICE_ID_SOLO_MONTHLY=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_SOLO_YEARLY=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_TEAM_MONTHLY=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_TEAM_YEARLY=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_ULTIMATE_MONTHLY=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_ULTIMATE_YEARLY=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_MAX_MONTHLY=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_MAX_YEARLY=price_...
# Launchpad one-time (Standard / Premium / credits)
VITE_PUBLIC_STRIPE_PRICE_ID_LAUNCH_STANDARD=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_LAUNCH_PREMIUM=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_CREDIT_1=price_...
VITE_PUBLIC_STRIPE_PRICE_ID_CREDIT_200=price_...
```

**Backend** — <Badge text="backend/.env.development.local" variant="envBackend" /> (proration preview; <Badge text="POST /api/v1/billing/launch-showcase/checkout" variant="path" />):

```bash
# Subscriptions (recurring) — pair with VITE_PUBLIC_STRIPE_PRICE_ID_* above
STRIPE_PRICE_ID_SOLO_MONTHLY=price_...
STRIPE_PRICE_ID_SOLO_YEARLY=price_...
STRIPE_PRICE_ID_TEAM_MONTHLY=price_...
STRIPE_PRICE_ID_TEAM_YEARLY=price_...
STRIPE_PRICE_ID_ULTIMATE_MONTHLY=price_...
STRIPE_PRICE_ID_ULTIMATE_YEARLY=price_...
STRIPE_PRICE_ID_MAX_MONTHLY=price_...
STRIPE_PRICE_ID_MAX_YEARLY=price_...
# Launchpad one-time — pair with VITE_PUBLIC_STRIPE_PRICE_ID_LAUNCH_* / CREDIT_*
STRIPE_PRICE_ID_LAUNCH_STANDARD=price_...
STRIPE_PRICE_ID_LAUNCH_PREMIUM=price_...
STRIPE_PRICE_ID_CREDIT_1=price_...
STRIPE_PRICE_ID_CREDIT_200=price_...
```

Launch checkout is **hosted** Stripe Checkout (redirect). Success and cancel URLs return to <Badge text="/account/billing" variant="path" /> on the matching tab (<Badge text="launch" variant="param" /> or <Badge text="credits" variant="param" />). Bookmarked <Badge text="/account/launches" variant="path" /> URLs **308 redirect** to the launch tab (preserving <Badge text="checkout" variant="param" /> and <Badge text="entryId" variant="param" />).

Plan limits are edited in <Badge text="pricing.ts" variant="path" />, not in Stripe metadata.

## Adaptive Pricing

List prices are **USD**. To let customers pay in a local currency at checkout:

1. Turn on **Adaptive Pricing** in the <DocsExternalLink href="https://dashboard.stripe.com/settings/adaptive-pricing">Stripe Dashboard</DocsExternalLink> and include **USD** in settlement currencies.
2. Ship OpenQuok with billing enabled — checkout sessions and the embedded Billing form already opt in and show a **currency selector** when Stripe offers one.

<Callout type="note" title="Card limits">
<p>Local currency at checkout works with common card and wallet methods. If a charge fails after trial or renewal, the customer can update their card under <strong>Payment details</strong> on <Badge text="/account/billing" variant="path" />.</p>
</Callout>

## Steps for Stripe Dashboard

<Callout type="note">
<p>Use Test mode before going live. Complete setup in <strong>Test mode</strong> in the <DocsExternalLink href="https://dashboard.stripe.com/test/dashboard">Stripe Dashboard</DocsExternalLink>. Repeat with live keys only when checkout and webhooks work end-to-end.</p>
</Callout>

<Steps
	howToName="Stripe Setup Steps"
	howToDescription="Complete setup in Test mode in the Stripe Dashboard."
>

### Create API keys

In the Stripe Dashboard, open **Developers** → **API keys**.

Copy:

- **Publishable key** → <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> (billing mode flag; required for SaaS-style enforcement). Mirror the **same** value on web as <Badge text="VITE_PUBLIC_STRIPE_PUBLISHABLE_KEY" variant="envWeb" /> for embedded Checkout (first-billing).
- **Secret key** → <Badge text="STRIPE_SECRET_KEY" variant="envBackend" /> (required for Checkout, Portal, and API calls).

### Configure the Customer Portal

Open <DocsExternalLink href="https://dashboard.stripe.com/test/settings/billing/portal">Customer portal settings (test)</DocsExternalLink> or <DocsExternalLink href="https://dashboard.stripe.com/settings/billing/portal">Customer portal settings (live)</DocsExternalLink> and save a default configuration (payment method updates, cancellation, and so on). The API opens the portal with return URL built from <Badge text="FRONTEND_DOMAIN_URL" variant="envBackend" /> plus <Badge text="/account/billing" variant="path" />.

### Create a webhook endpoint

In **Developers** → **Webhooks**, add an endpoint whose URL is your **public API base** plus:

```txt
/api/v1/billing/webhooks/stripe
```

**Production** (API on its own host):

```bash
https://api.yourdomain.com/api/v1/billing/webhooks/stripe
```

**Local** (Stripe CLI only) — use forwarding below; do not register `localhost` in the Dashboard.

Subscribe at least these events:

```bash
customer.subscription.created
customer.subscription.updated
customer.subscription.deleted
checkout.session.completed
invoice.payment_succeeded
```

<p><Badge text="checkout.session.completed" variant="param" /> applies launch one-time purchases and credit packs. <Badge text="invoice.payment_succeeded" variant="param" /> covers paid subscription invoices (including bundled launch entitlements on the first paid invoice).</p>

<Callout type="warning">
After creating the endpoint, open it and reveal the <Badge text="Signing secret" variant="param" /> (starts with <code>whsec_</code>). Copy that value to <Badge text="STRIPE_WEBHOOK_SECRET" variant="envBackend" />. Do NOT paste the webhook id (<code>we_...</code>).
</Callout>

### Align frontend and backend origins

Set <Badge text="FRONTEND_DOMAIN_URL" variant="envBackend" /> and <Badge text="VITE_FRONTEND_DOMAIN_URL" variant="envWeb" /> to the **same** scheme and host users use in the browser.

</Steps>

## Local webhook testing (Stripe CLI)

Stripe cannot call `localhost` directly. Use the **Stripe CLI** to forward events to your API process (default port **3000**).

<Steps
	howToName="Local webhook testing"
	howToDescription="Stripe cannot call `localhost` directly. Use the Stripe CLI to forward events to your API process (default port 3000)."
>

### Install and log in

Install the <DocsExternalLink href="https://stripe.com/docs/stripe-cli">Stripe CLI</DocsExternalLink>, then:

```bash
stripe login
```

### Forward events to the API

With the backend running on port 3000:

```bash
pnpm --filter ./backend test:webhook:stripe
```

That runs <Badge text="stripe listen" variant="default" /> with <Badge text="--forward-to localhost:3000/api/v1/billing/webhooks/stripe" variant="param" /> and the subscription + launch events from **Create a webhook endpoint** above. Stripe CLI v1.57+ requires explicit <Badge text="--events" variant="param" /> (or <Badge text="--all-thin" variant="param" />).

The CLI prints a **webhook signing secret** for this session. Put that value in <Badge text="STRIPE_WEBHOOK_SECRET" variant="envBackend" /> in <Badge text="backend/.env.development.local" variant="envBackend" /> and restart the API.

<Callout type="warning" title="CLI vs Dashboard secret">
<p>The signing secret from <code>stripe listen</code> is <strong>different</strong> from the secret on a Dashboard webhook endpoint. Use the CLI secret only while forwarding locally; use the Dashboard <code>whsec_</code> in deployed environments.</p>
</Callout>

### Trigger a test subscription flow

1. Open the web app → **Account** → **Billing** (<Badge text="/account/billing" variant="path" />).
2. Choose a plan (for example **SOLO**) and complete Stripe Checkout (test card <Badge text="4242 4242 4242 4242" variant="param" />).
3. Confirm the CLI shows <Badge text="customer.subscription.created" variant="param" /> (or <Badge text="customer.subscription.updated" variant="param" />) and the API returns `200`.
4. Refresh billing: tier and **media storage** quota should match the plan in <Badge text="openquok-common" variant="path" /> pricing.

</Steps>

## How plans map to product behavior

| Concern | Where it is defined |
| --- | --- |
| Tier names, limits, and USD amounts | <Badge text="common/src/subscription/pricing.ts" variant="path" /> |
| Stripe Checkout `price_…` | Web <Badge text="VITE_PUBLIC_STRIPE_PRICE_ID_SOLO_MONTHLY" variant="envWeb" /> (one key per tier and cadence; see env list above) |
| Media library **total** bytes per workspace | <Badge text="media_storage_bytes_per_workspace" variant="default" /> on each tier |
| Per-file upload cap | 30 MB images / 1 GB videos (frontend); 10 MB images / 1 GB videos (API); separate from storage quota |
| Active subscription row | <Badge text="organization_subscriptions" variant="default" /> |
| Stripe customer id | <Badge text="organizations.stripe_customer_id" variant="default" /> |

Tiers: <Badge text="FREE" variant="param" />(authenticated, no paid row), <Badge text="SOLO" variant="param" />, <Badge text="TEAM" variant="param" />, <Badge text="ULTIMATE" variant="param" /> ($69/mo), <Badge text="MAX" variant="param" /> (10x Max, $129/mo).Changing features or list prices is a code change in <Badge text="pricing.ts" variant="path" /> plus matching Stripe prices in the Dashboard.

## API routes (reference)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/billing/plans` | Public plan catalog and limits |
| `GET` | `/api/v1/billing/current?organizationId=` | Tier, drive usage, trial flags, `billing.subscriptionPaymentStatus`, `billing.requiresPaymentUpdate` |
| `POST` | `/api/v1/billing/embedded` | Embedded subscription checkout (client secret) |
| `POST` | `/api/v1/billing/payment-method/embedded` | Embedded form to update card on Billing |
| `POST` | `/api/v1/billing/subscribe` | Hosted Checkout redirect or upgrade existing sub |
| `POST` | `/api/v1/billing/launch-showcase/checkout` | Hosted Checkout for launch Standard / Premium and credit packs |
| `POST` | `/api/v1/billing/finish-trial` | End trial now and return payment result |
| `POST` | `/api/v1/billing/retry-open-invoice` | Retry an unpaid invoice after a new card is saved |
| `GET` | `/api/v1/billing/portal?organizationId=` | Stripe Customer Portal URL |
| `GET` | `/api/v1/billing/check/:id?organizationId=` | Poll after Checkout return |
| `POST` | `/api/v1/billing/webhooks/stripe` | Stripe webhooks (raw body; no JWT) |

Webhook requests must use the raw JSON body for signature verification; the route is registered **before** the global JSON parser.

## Production checklist

<Steps
	howToName="Production checklist"
	howToDescription="Production checklist: Configure Stripe for workspace subscriptions, media storage quotas, checkout, and webhooks in OpenQuok — including self-host with billing disabled."
>

### Use live keys

Switch Dashboard to **Live mode**, create live API keys and a live webhook endpoint (same path suffix), and set live values in your host’s secrets.

### Confirm webhook delivery

In Stripe → **Webhooks** → your endpoint, verify recent events show **Succeeded**. Failed deliveries usually mean wrong <Badge text="STRIPE_WEBHOOK_SECRET" variant="envBackend" />, a blocked URL, or TLS issues.

### Verify billing UI

Signed-in users with a workspace should see usage on **Billing** and in the media library sidebar (**used / total** from the subscription tier).

</Steps>

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Billing page says Stripe is not configured | <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> empty on the API (`billingEnabled: false`) — expected for self-host; set it for SaaS |
| Self-host wants full product without Stripe | Leave <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> unset; effective tier **SOLO**, guards skipped, no First Billing paywall |
| SaaS user stuck on FREE limits | Set <Badge text="STRIPE_PUBLISHABLE_KEY" variant="envBackend" /> **and** complete Checkout; confirm webhooks update <Badge text="organization_subscriptions" variant="param" /> |
| Checkout works but tier never updates | Webhook not reaching the API; wrong signing secret; migrations not applied |
| `402` on media upload | Workspace over <Badge text="media_storage_bytes_per_workspace" variant="default" /> for its tier |
| Webhook `400` / signature error | Body parsed as JSON before the webhook handler; use CLI forward URL on port **3000** |
| Trial ends but subscription stays unpaid | Ask the customer to update their card under **Payment details** on Billing; confirm Adaptive Pricing is on in Stripe |
| No currency selector at checkout | Turn on Adaptive Pricing in the Stripe Dashboard |

## Related configuration

<CardGrid>
<LinkCard title="Configuration - Backend" description="FRONTEND_DOMAIN_URL, env templates, and service overview" href="/docs/configuration-backend" />
<LinkCard title="Vite (SvelteKit)" description="VITE_* variables and HTTPS dev proxy" href="/docs/configuration-web/vite" />
<LinkCard title="Cloudflare R2" description="Object storage for workspace media files" href="/docs/configuration-backend/cloudflare-r2" />
<LinkCard title="Database & migrations" description="Apply billing tables before subscriptions" href="/docs/configuration-backend/database" />
<LinkCard title="Production deployment" description="Deploy API and web with matching origins" href="/docs/installation/production-deployment" />
</CardGrid>
