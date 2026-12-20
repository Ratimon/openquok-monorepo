# Launch directory: platform go-live to-dos

Action checklist per network before **public chart** (`/`, `/charts`) and **paid launches** include that platform. Scheduling OAuth setup lives in [social-integration](/docs/social-integration); this list is **launch-directory–specific**.

**Related:** [platform-compliance-production.md](./platform-compliance-production.md) (why), [social-chart-directory.md](./social-chart-directory.md) (product).

**Who does console work:** OpenQuok **operators** (Cloud production app). Self-host customers only connect channels in the workspace.

**Rollout order (recommended):** X + YouTube → TikTok → Facebook Page → Instagram → Threads.

---

## All platforms (once)

### Legal and site

- [ ] Terms: opt-in listing, user owns posts, public chart visibility, indemnity for mis-listing.
- [ ] Privacy: post URLs, external IDs, metric snapshots, retention, embed third parties.
- [ ] Cookie / embed notice if chart or product pages load X, Google, Meta, TikTok widgets.

### OpenQuok product (Tier A — before any network on public chart)

- [ ] Public chart rows: **no** API caption/tweet/IG body; business + title + **labeled** metrics + link to `/products/{slug}`.
- [ ] Product page: **embed/oEmbed** per listed post; fallback link only.
- [ ] Chart ranking: **no** silent sum of cross-network views on default home—or show **per-platform breakdown** and rank by lead post / max / active filter only.
- [ ] `GlobalConfig` (or equivalent) **platform allowlist** for import + `on_chart`; backend enforces, not UI-only.
- [ ] Stripe launch/credit prices configured in prod web + backend; webhooks tested.
- [ ] Counsel sign-off for monetized directory + claims outreach (if used).

### OpenQuok operators (env)

- [ ] Production redirect URIs match `https://www.openquok.com/integration/oauth/{platform}` (and localhost only in dev).
- [ ] Backend secrets for each provider in deployment (see each social-integration guide).

---

## X (Twitter)

**Self-host guide:** [social-integration/x](/docs/social-integration/x)

### Developer portal

- [ ] App exists on [developer.x.com](https://developer.x.com) with user authentication enabled.
- [ ] **Callback URI** exactly: `https://www.openquok.com/integration/oauth/x` (plus local dev URI if needed).
- [ ] App permissions support read timeline / metrics (`tweet.read`, `users.read`, `offline.access` per `xProvider.ts`).
- [ ] **Commercial use:** confirm Developer Agreement tier allows **monetized** openquok.com + public chart + API-derived metrics; upgrade or request commercial approval if required.
- [ ] Monitor API usage for daily showcase snapshot job (rate limits / billing).

### OpenQuok engineering

- [ ] Allowlist includes `x` when gate opens.
- [ ] Chart: no excerpted tweet text; optional platform badge + per-platform metrics.
- [ ] Product page: official **post embed** + outbound link; paid CTAs not wrapped around embed block.
- [ ] Display: X attribution/logo on embed per current display requirements.

### Gate: enable on public chart

- [ ] Commercial/display posture documented or approved.
- [ ] Tier A chart + product embeds shipped.

---

## YouTube

**Self-host guide:** [social-integration/youtube](/docs/social-integration/youtube)

### Google Cloud Console

- [ ] Project with **YouTube Data API v3** enabled (Analytics API if already used for channel analytics).
- [ ] OAuth **Web client**; redirect `https://www.openquok.com/integration/oauth/youtube`.
- [ ] OAuth consent screen **In production** (not Testing-only for public users).
- [ ] **Sensitive scope verification** submitted; demo video shows connect → list **own** video → public product/listing page.
- [ ] Privacy policy URL and app homepage listed on consent screen.
- [ ] Quota review if daily metric refresh volume grows.

### OpenQuok engineering

- [ ] Allowlist includes `youtube` when gate opens.
- [ ] Chart metrics labeled **YouTube** (views as YouTube counts them).
- [ ] Product page: YouTube **iframe/embed** from `post_url` / video id.
- [ ] Stale OAuth: owner warning + skip or refresh snapshots when channel re-auth needed (~30-day policy practice).

### Gate: enable on public chart

- [ ] OAuth verification **approved** for production users.
- [ ] Tier A chart shipped; default filter or breakdown avoids misleading cross-network totals.

---

## Facebook Page

**Self-host guide:** [social-integration/facebook](/docs/social-integration/facebook)

### Meta developer app

- [ ] Same Meta app as IG (typical); Facebook Login redirect: `https://www.openquok.com/integration/oauth/facebook`.
- [ ] **Advanced Access** App Review for Page scopes already used for publish (`pages_manage_posts`, `pages_read_engagement`, `read_insights`, etc.—see [facebook.md](/docs/social-integration/facebook)).
- [ ] **Additional App Review submission** for **launch directory** use case:
  - [ ] Written: opt-in; user connects **own** Page; selects **own** post; public **oEmbed** + insights only for listed posts; no scraping; rank not sold.
  - [ ] Screencast: connect → submit listing → admin approve → public product page + chart row (if showing metrics post-approval).
- [ ] Business verification completed if Meta requests it.

### OpenQuok engineering

- [ ] Allowlist: `facebook` **off** until Meta directory narrative approved.
- [ ] Product page: Meta **oEmbed** for public post URL; not Graph CDN media on chart.
- [ ] Chart: no FB caption; per-platform **view gain** line if multi-network group.
- [ ] UI: Pages only (no personal profiles)—copy matches importer.

### Gate: enable on public chart

- [ ] App Review approved for directory use case (or explicit Meta OK).
- [ ] oEmbed + Tier A chart rules live.

---

## Instagram (professional)

**Self-host guide:** [social-integration/instagram](/docs/social-integration/instagram)

### Meta developer app

- [ ] Instagram product / Login configured; redirects per [instagram.md](/docs/social-integration/instagram).
- [ ] **Advanced Access** for `instagram_basic`, `instagram_manage_insights` (+ existing publish scopes).
- [ ] **App Review** addresses **Developer Policy §6.2** (display): not a generic IG viewer—**creator opt-in directory**, user picks posts, public surface uses **oEmbed**, insights for listed posts only.
  - [ ] Screencast matches shipped UI (connect → import own post URL → approve → product embed).
- [ ] Business/Creator accounts only; personal IG blocked in product copy and UI.

### OpenQuok engineering

- [ ] Allowlist: `instagram` **off** until review passes.
- [ ] Chart: **no** IG caption or media from Graph on `/` or `/charts`.
- [ ] Product page: oEmbed from `post_url` / permalink.
- [ ] Daily snapshots use insights only for approved listed posts.

### Gate: enable on public chart

- [ ] `instagram_manage_insights` + directory use case **approved** for public leaderboard (or embed-only product until then).

---

## Threads

**Self-host guide:** [social-integration/threads](/docs/social-integration/threads)

### Meta developer app

- [ ] **Threads** use case added to app; redirect `https://www.openquok.com/integration/oauth/threads`.
- [ ] **Advanced Access** for `threads_basic`, `threads_manage_insights` (+ publish scopes as today).
- [ ] Test users / roles for dev; separate note in review if `threads_manage_mentions` is unrelated to directory.
- [ ] App Review: ask explicitly whether **public** directory may show Threads **metrics** from API, or **oEmbed-only** on public pages.

### OpenQuok engineering

- [ ] Allowlist: `threads` **off** on public chart until Meta OK.
- [ ] Tier A: product page **oEmbed** from public Threads URL; **no** Threads API body on anonymous chart.
- [ ] Hide share metric on chart where already configured (`SHARE_HIDDEN_PLATFORMS`).

### Gate: enable on public chart

- [ ] Written or review-approved path for public metrics (or permanent oEmbed-only public display for Threads).

---

## TikTok

**Self-host guide:** [social-integration/tiktok](/docs/social-integration/tiktok)

### TikTok Developer Portal

- [ ] App with **Login Kit** + **Content Posting API** (scheduler—existing).
- [ ] Redirect URIs + PKCE per [tiktok.md](/docs/social-integration/tiktok).
- [ ] Scopes for showcase ingest: `video.list`, `user.info.stats` (align with portal).
- [ ] **App Review** for production users beyond test list.
- [ ] **Display API / website display** use case: creator showcases **their** videos on openquok.com with **official embed/player**; privacy policy + site URL in submission.

### OpenQuok engineering

- [ ] Allowlist: `tiktok` **off** until Display-related review passes.
- [ ] Product page: TikTok **embed player** per approved Display flow.
- [ ] Chart: labeled TikTok view gain; no downloaded video files.

### Gate: enable on public chart

- [ ] TikTok App Review approved for display + list/metrics as submitted.

---

## Meta bundle (optional single review pass)

One screencast can cover **Facebook Page + Instagram + Threads** if the UI flow is consistent:

- [ ] One “Launch directory” paragraph in App Review describing all three.
- [ ] Same rules: own account, own post, oEmbed public, insights for listed posts, no paid rank.
- [ ] Enable each platform on the **allowlist** only when that permission set is approved.

---

## Tracking

| Platform | Console / review done | Tier A engineering | Public chart ON | Paid launches ON |
| --- | --- | --- | --- | --- |
| X | | | | |
| YouTube | | | | |
| Facebook | | | | |
| Instagram | | | | |
| Threads | | | | |
| TikTok | | | | |

Dates and links to Meta/Google/TikTok/X case IDs can be added in this table when submissions are filed.

---

## Revision log

| Date | Change |
| --- | --- |
| 2026-12-15 | Per-platform go-live to-do checklists for launch directory. |