# Launch directory: platform compliance and production go-live

How to ship the **social chart** and **launch directory** on openquok.com without assuming platform APIs and display rules allow everything the v1 code can do today. This is **product and engineering guidance**, not legal advice. Run the legal and outreach items with counsel before you turn on paid launches at scale.

**Related:** [Social chart directory](./social-chart-directory.md) (product model), [Launch showcase](../auto-launch/launch-showcase.md) (schema prefix), **[platform go-live to-dos](./platform-go-live-todos.md)** (checkbox lists per network). Operator setup for OAuth apps: [social-integration docs](/docs/social-integration) (self-host); OpenQuok Cloud uses pre-registered apps.

---

## What to show on the public chart (safe baseline)

The leaderboard (`/`, `/charts`) should **not** republish platform post bodies from API storage. Visitors get **directory context + numbers + links**; the **post itself** is shown on `/products/{slug}` with **official embed/oEmbed** when embeds are required for that network.

### Show on chart rows (recommended)

| Element | Source | Notes |
| --- | --- | --- |
| **Rank** and rank delta | OpenQuok snapshots | Not bought; from `list_launch_showcase_chart_rows` |
| **Business name** and **logo** | `auto_launch_product_profiles` | Your listing data |
| **Product / launch title** | Profile tagline or owner-edited title | Prefer **your** copy over API `title` when both exist |
| **Platform badge** | `leadPost.platform` | One badge for the post that drives the row (lead post), not a collage of six networks |
| **Vitality metrics** | Daily snapshots | **View gain** (or lifetime views when window not eligible), comments, likes; shares only when the platform exposes them |
| **Metric footnote** | UI copy | e.g. “Views as {platform} counts them” on the active filter |
| **Link to listing** | `/products/{listingSlug}` | Primary CTA from chart row |
| **Community notes** (excerpt) | OpenQuok UGC | Your text, not platform text |
| **Optional: compact embed** | Official embed | Tier B only; keep paid site CTAs visually separate from embed (especially X) |

### Do not show on chart rows (until Tier B + platform OK)

| Element | Why |
| --- | --- |
| **Tweet / caption / IG caption body** from API | Display redistribution; use embed on product page or omit |
| **Media thumbnails** pulled from Graph/CDN URLs | Same; embed carries media |
| **Blended “views” across X + IG + YouTube** in one sort key | YouTube/Meta policy and honest semantics—use **per-platform** filter or lead-post-only metric |
| **Private or non-listed posts** | Already gated by approval + owner import |
| **Implying platform endorsement** | No “official chart of X/Instagram” without permission |

### Show on `/products/{listingSlug}` (listing detail)

| Element | Notes |
| --- | --- |
| Business profile (name, description, website, tags) | OpenQuok data |
| **Official embed per post** (X, YouTube iframe, Meta oEmbed, TikTok player) | Primary safe display |
| **Outbound link** “View on {platform}” | Always, including when embed loads |
| Per-post metrics | Labeled by platform |
| Listed posts over concurrent cap | History on product; may be off home chart (`on_chart`) |

### Behind login (owner / workspace)

| Element | Notes |
| --- | --- |
| Full caption from import | OK for owner calendar and submit wizard |
| Import wizard, slot usage, billing | Session routes |
| Admin review queue | Secret admin |

---

## Developer console / portal checklist (by platform)

These are **in addition to** scheduling publish setup in [social-integration](/docs/social-integration). For the **launch directory**, you must also justify **read/analytics**, **public display**, and (for OpenQuok) **commercial** use of the product.

**Legend:** **Ship (Tier A)** = minimum before that network appears on the **public** chart. **Proper (Tier B)** = durable production for monetized directory at scale.

### X (Twitter)

| Step | Where | Ship (Tier A) | Proper (Tier B) |
| --- | --- | --- | --- |
| Developer app + user authentication | [developer.x.com](https://developer.x.com) portal | App exists; callback `…/integration/oauth/x` matches prod | Same |
| **Commercial use** on monetized openquok.com | Developer Agreement / account tier | **Confirm** chart + paid launches fit your API tier; upgrade or request commercial approval if required | Written alignment with X commercial/display terms |
| OAuth scopes | App settings | `tweet.read`, `users.read`, `offline.access` (already used for read timeline + metrics) | Document showcase read use in app description |
| Display | Product/UI (not console) | Chart: **no** excerpted tweet text; product: **publish embed** | X logo/attribution on embed blocks; promos separated from embeds |
| Rate limits / billing | Portal usage | Monitor v2 timeline + lookup usage for daily job | Enterprise or elevated caps if chart scale demands |

### YouTube (Google Cloud)

| Step | Where | Ship (Tier A) | Proper (Tier B) |
| --- | --- | --- | --- |
| Project + APIs | Google Cloud Console | **YouTube Data API v3** enabled | Same |
| OAuth client (Web) | Credentials | Redirect `…/integration/oauth/youtube`; `YOUTUBE_CLIENT_ID` / secret in backend | Same |
| OAuth consent **Production** | OAuth Verification Center | Required before any public user connects | Privacy policy + homepage describe public metrics on opt-in listings |
| Sensitive scopes verification | Google | Scopes used for read/upload/analytics per `youtubeProvider.ts` (e.g. `youtube.readonly`, `youtube.upload`, `yt-analytics.readonly`) | Demo video includes **listing own video** + public product page |
| Quota | APIs & Services | Default quota for dev/beta | Request increase if daily snapshot volume hits limits |
| Policy | APIs & Services → OAuth | **API Services User Data Policy**; re-check channel owner auth for stored stats (~30-day practice) | Job + owner UI for stale integration |

### Facebook Page (Meta)

| Step | Where | Ship (Tier A) | Proper (Tier B) |
| --- | --- | --- | --- |
| Meta app | [developers.facebook.com](https://developers.facebook.com/apps) | Same app as IG if already configured | Business verification if Meta requests |
| Redirect URI | Facebook Login | `…/integration/oauth/facebook` | Same |
| **Advanced Access** App Review | App Review / Use cases | Already needed for `pages_manage_posts`, `read_insights`, etc. ([facebook.md](/docs/social-integration/facebook)) | **New submission:** opt-in **launch directory**—user connects **own** Page, selects **own** post; public page shows **oEmbed** + metrics; no scraping |
| Scopes used by showcase ingest | Permissions | `read_insights`, `pages_read_engagement`, `pages_show_list` (+ publish scopes for scheduler) | Screencast matches actual UI |
| Public chart | Product gate | **Do not** show FB rows on chart until App Review narrative approved | oEmbed on product; insights only for listed posts |
| Personal profiles | UI | Unsupported (Page only)—keep in copy | Same |

### Instagram professional (Meta)

| Step | Where | Ship (Tier A) | Proper (Tier B) |
| --- | --- | --- | --- |
| Same Meta app or Instagram product | Meta app dashboard | `INSTAGRAM_APP_ID` / secret or unified Facebook app | Same |
| Redirect URIs | Instagram / Facebook Login | Per [instagram.md](/docs/social-integration/instagram) | Same |
| **Advanced Access** | App Review | `instagram_basic`, `instagram_manage_insights` (+ publish scopes) | Directory use case: creator lists **own** media; public **oEmbed**; leaderboard metrics from authorized insights |
| Public chart | Product gate | **Block** IG on public chart until Meta display OK | No API caption on `/charts` |
| Account type | — | Business/Creator only; no personal IG | Same |

### Threads (Meta)

| Step | Where | Ship (Tier A) | Proper (Tier B) |
| --- | --- | --- | --- |
| Threads use case on Meta app | Add Threads product | [threads.md](/docs/social-integration/threads) | Same |
| Redirect URI | Threads settings | `…/integration/oauth/threads` | Same |
| Scopes | App Review | `threads_basic`, `threads_manage_insights` (+ publish scopes) | Ask Meta whether **public** directory showing Threads **metrics** (not only oEmbed) is allowed |
| Test users | Meta app roles | Required in dev | N/A in production |
| Public chart | Product gate | **No** Threads API-sourced body/metrics on anonymous chart in Tier A; product page **oEmbed** from public URL only | Written OK or App Review approval for public leaderboard |

### TikTok

| Step | Where | Ship (Tier A) | Proper (Tier B) |
| --- | --- | --- | --- |
| TikTok Developer app | [developers.tiktok.com](https://developers.tiktok.com) | Login Kit + Content Posting (scheduler) | **Display API** / website display use case |
| Redirect + PKCE | App settings | Per [tiktok.md](/docs/social-integration/tiktok) | Same |
| Scopes | Scopes section | `video.list`, `user.info.stats` (analytics/showcase) | Align App Review with “creator displays **their** videos on your website” |
| **App Review** | TikTok portal | Required for production beyond test users | Include openquok.com URL, privacy policy, embed on listing page |
| Public chart | Product gate | Off chart until Display review passes | **Embed player** on product + chart optional |

### OpenQuok Cloud vs self-host

| Who | Console work |
| --- | --- |
| **OpenQuok Cloud** customers | Connect channel in workspace only; no Meta/Google/X/TikTok console access |
| **OpenQuok operators** | Complete all rows above for the **production** apps that power Cloud; keep App Review videos in sync with launch-directory UI |

---

## Summary

| Layer | Risk today (v1 code) | Minimum path to ship | Proper production standard |
| --- | --- | --- | --- |
| **Display** | Public chart shows API-stored **captions** in our UI; no official embeds | **Link + business context only** on `/` and `/charts`; full post via **embed/oEmbed** on `/products/{slug}` | Embeds on chart and product; platform logos/attribution; no caption body off-platform unless embed fails |
| **Ranking** | Default chart **sums** view gain across networks in one post group | Default sort **per platform** (or split leaderboard); cross-platform groups ranked by **lead post platform** only | Separate scores per network in UI; optional “all platforms” tab with clear “not comparable” copy; SQL does not sum heterogeneous views for default tab |
| **Meta (IG / FB / Threads)** | Graph/Threads API data on **public** chart | **Do not list** IG/Threads/FB on public chart until Meta approves use case; owner dashboard + oEmbed on product only | Advanced Access + App Review narrative: opt-in directory, embed display, insights for owner + public metrics policy |
| **X** | Monetized site + excerpted post text | X **only** after commercial/display alignment; embed or title-only on chart; paid CTAs away from post block | Documented X API commercial tier; display requirements in components |
| **YouTube** | Combined “views” with other networks | YouTube-only filter works; disclose “YouTube view count” on rows | Enforce re-auth for stored stats; no single blended vitality number on default home |
| **TikTok** | Public chart + Display API scopes | Ship TikTok **after** Display API App Review; **embed player** on listing | Approved use case matches “creator showcases their videos” |
| **Money** | Stripe launch SKUs on same site as chart | Soft-launch **Free queue only** until display fixes land; then enable paid SKUs | Terms + privacy describe public chart, metrics storage, opt-in listing |

---

## What v1 does (compliance-relevant)

These behaviors drive policy risk. They are intentional product choices in code, not accidental.

1. **Owner-only import** — `importNativePost` resolves the post on the connected account (`LaunchShowcaseIngestService`). Good.
2. **Public chart** — `GET /launch-showcase/chart`; approved entries only (`list_launch_showcase_chart_rows`).
3. **Republication** — `PublicSocialChartRowCard` renders stored `caption` excerpts; product page shows caption text + outbound link (`products/[listingSlug]/+page.svelte`). No embed/oEmbed components under `launch-showcase/`.
4. **Cross-network rank** — When `platform` filter is null, SQL **sums** `view_gain` across all posts in a group (`401_*_functions.sql` → `group_metric`).
5. **All six networks** — Ingest and daily refresh run for X, YouTube, Facebook, Instagram, Threads, TikTok (`runDailyMetricRefresh`).
6. **Monetization** — One-time launch and credit checkout (`/billing/launch-showcase/checkout`) on the same marketing site as the chart.

---

## Solution tiers

### Tier A — Minimum viable compliance (ship sooner)

Goal: **Public production** with a **narrow platform set** and **reduced redistribution** of platform content, while keeping rank-from-metrics and paid listings.

1. **Feature-flag public chart by platform** — Allow chart listing only for platforms legal has cleared (recommended first wave: **X + YouTube**). Hide IG/FB/Threads/TikTok from submit/chart filters until Tier B gates pass. Backend: reject `importNativePost` / chart eligibility when platform not in allowlist (`GlobalConfig` or config table).
2. **Chart UI: no API caption on public surfaces** — On `/`, `/charts`, show business name, product title, rank, metrics, link to `/products/{slug}`. Do **not** render `leadPost.caption` on anonymous pages. Optional one-line **owner-written** blurb from product profile (your copy, not platform text).
3. **Product page: embed-first** — For each listed post, render official **embed/oEmbed** (X publish embed, YouTube iframe, Meta oEmbed where tokenless/public URL works, TikTok embed after approval). Fall back to “View on {platform}” link only if embed fails.
4. **Default chart filter** — Home and `/charts` default to **one platform** (e.g. X) or **require** explicit platform selection before showing a sorted list. Avoid default “all platforms” sort while groups can contain multiple networks.
5. **Ranking SQL (interim)** — For `p_platform IS NULL`, rank by **max** single-post `view_gain` in the group (or lead post only), not **sum**, until Tier B ships decomposed UI.
6. **Billing** — Enable Stripe launch prices only after (1)–(4) are live. Keep Free queue available throughout.
7. **Terms / privacy** — Add a launch-directory section: user opts in to list their content, public visibility, metrics snapshots, retention.

### Tier B — Proper production standard (durable)

Goal: All supported networks on the chart with **platform-approved** display and analytics use.

1. **Display components** — Shared `LaunchShowcasePostEmbed.svelte` (or per-platform children) used on product page and optionally compact embed on chart rows. X logo and link requirements; no modified tweet text beside embed.
2. **Meta** — Submit **Instagram / Facebook / Threads** for App Review with screencast: connect account → pick **own** post → public page shows **oEmbed** + vitality from authorized insights. Do not use Threads Graph media on anonymous chart until written OK.
3. **X commercial** — Register or upgrade API access for **commercial** use; document in internal runbook. Separate ad/promo modules from embed blocks on chart pages.
4. **YouTube** — Label metrics as YouTube statistics; job enforces integration token freshness for stored snapshots (policy-aligned refresh window). “All platforms” view shows per-network columns, not one blended view number.
5. **TikTok** — Display API approval; `embed_link` / player on every public TikTok row.
6. **Data minimization** — Store captions only for owner dashboard and search (if needed); public DTOs omit `caption` or return embed HTML cache with TTL, not raw Graph text long-term.
7. **Claims outreach** — Counsel-approved email templates; claim page only after owner-initiated or verified outreach; no scraping URLs into listings without review.

---

## Per-platform playbook

| Platform | Tier A (ship) | Tier B (proper) | Block import/chart until |
| --- | --- | --- | --- |
| **X** | Embed or title-only chart; commercial API check | X display requirements component; commercial agreement on file | Commercial/display sign-off |
| **YouTube** | Per-platform chart; “YouTube views” label | Re-auth enforcement for snapshots; no cross-network sum on home | Default home uses blended sum |
| **Facebook Page** | Owner import OK behind flag; **no** public chart row until embed path | Page insights + oEmbed; App Review if using insights on public site | Meta display approval |
| **Instagram** | Same: product embed only, no chart caption | Insights + oEmbed; Advanced Access use case “creator directory” | Meta §6-style display OK |
| **Threads** | **oEmbed URL only** on product; no Threads API body on public chart | Confirm with Meta whether public directory is allowed | Threads API on anonymous chart |
| **TikTok** | Off public chart until review | Display API + player embed | App Review passed |

---

## Engineering checklist

Use this before enabling **paid** launches and before opening each **platform** on the public chart.

### Display and public API responses

- [ ] Public chart DTO / VM does not expose platform **caption** body (or gated behind `showPlatformCaption: false` until embed-only proven).
- [ ] `PublicSocialChartRowCard` links to product page; embed optional on chart per design.
- [ ] Product page uses official **embed/oEmbed** per `launch_showcase_posts.platform` + `post_url`.
- [ ] X: attribution/logo where required; no using post content in site promos adjacent to embed against policy.
- [ ] Fallback when embed fails: outbound link only, no stored caption clone.

### Ranking and charts

- [ ] Default home sort does not **sum** incomparable view metrics across networks (SQL or product default filter).
- [ ] UI tooltip / footnote: “Views as each platform counts them” on every metric column (`social-chart-directory.md` already calls for honesty—implement on chart).
- [ ] `platform` query param documented; canonical URLs unchanged (no indexing every filter combo).

### Ingest and jobs

- [ ] Platform **allowlist** for new imports and `on_chart` eligibility (config-driven).
- [ ] Daily metric job respects allowlist or skips disabled platforms.
- [ ] Stories / personal profiles remain excluded (existing importer filters).
- [ ] YouTube: token freshness validated before persisting snapshots; stale integrations surface owner warning.

### Billing and gating

- [ ] `STRIPE_PRICE_ID_LAUNCH_*` and credit prices set in prod web + backend.
- [ ] Webhook grants bundled launch on first paid invoice only (existing billing service tests).
- [ ] Paid CTAs on chart pages visually separated from third-party embed blocks (layout pass).

### Security and abuse

- [ ] Approved-only public chart (already in SQL).
- [ ] Rate limits on public chart GET and note APIs.
- [ ] Claim URLs stay `noindex`; outreach tokens single-use.

### Docs and support

- [ ] Public docs: what listing means, opt-in, public metrics.
- [ ] Support macro: “remove my listing” / disconnect channel.

---

## Legal and operations checklist

Not exhaustive. Counsel should own wording and outreach.

- [ ] Terms of Service: launch directory, public display, user warrants they own listed posts, indemnity for mis-listing.
- [ ] Privacy policy: post URLs, external IDs, metric snapshots, public chart visibility, retention.
- [ ] Cookie / embed policy if third-party embeds load trackers (X, YouTube, Meta, TikTok).
- [ ] **X:** commercial use of API and content on monetized pages—written OK or tier upgrade.
- [ ] **Meta:** App Review submissions for IG/FB/Threads if Graph insights feed public leaderboard.
- [ ] **Google / YouTube:** API Services User Data Policy; project compliance review if storing analytics at scale.
- [ ] **TikTok:** Developer Terms + Display API review.
- [ ] **Claims:** CAN-SPAM / GDPR outreach rules; no false affiliation; admin-only claim creation.
- [ ] **Dofollow:** no paid sale of rank; dofollow rules documented (product doc)—align marketing copy.

---

## Phased go-live (recommended)

| Phase | Audience | Platforms | Monetization | Display |
| --- | --- | --- | --- | --- |
| **0** | Internal + seeds | X, YouTube | Off | Fix caption + default filter; embed on product |
| **1** | Public beta | X, YouTube | Free queue only | Tier A chart |
| **2** | GA launches | X, YouTube | Stripe launches + credits | Tier A + counsel sign-off |
| **3** | Expand | + TikTok | Same | After Display API approval + embed |
| **4** | Expand | + Meta (FB, IG, Threads) | Same | After Meta review + oEmbed-first public pages |

Do not skip Phase **1** with all six platforms enabled on the homepage.

---

## Implementation map (where to change)

| Change | Likely touchpoints |
| --- | --- |
| Platform allowlist | `backend/config/GlobalConfig.ts` → `launchShowcase`; ingest service; submit wizard platform list |
| Omit public caption | `LaunchShowcaseService.toChartRowDto`, chart row Svelte, optional OpenAPI if public route |
| Embed components | `web/src/lib/ui/.../launch-showcase/`, `products/[listingSlug]/+page.svelte` |
| Ranking sum → max/lead | `backend/supabase/db/launch-showcase/401_*_functions.sql` (re-aggregate migrations) |
| Default platform filter | `loadSocialChartPage.server.ts`, `+page.server.ts` home chart |
| Disable platform in UI | `LaunchShowcaseSubmitWizard.svelte`, `parseSocialPostUrl` error copy |

---

## Open follow-ups

1. Whether compact embeds on **home Top 3** are worth the performance cost vs product-only embeds (recommend product-only for Tier A).
2. Single **Meta** app review covering IG + FB + Threads directory use, or separate narratives per surface.
3. Store captions for **admin search** only vs delete from DB on public-approved entries (privacy minimization).

---

## Revision log

| Date | Change |
| --- | --- |
| 2026-12-15 | Initial compliance tiers, checklists, and phased go-live for social chart directory. |
| 2026-12-15 | Safe public chart display matrix and per-platform developer console tables. |
| 2026-12-15 | Link to [platform-go-live-todos.md](./platform-go-live-todos.md) for actionable per-platform checklists. |