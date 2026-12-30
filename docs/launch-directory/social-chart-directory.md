# Social chart directory

Product plan for the home-page pivot: OpenQuok becomes a public chart of social posts tied to business profiles, plus a launch queue. Rank comes from measured vitality. Money buys review speed, how many posts can be listed, and the dofollow rule on the product page.

This replaces the “pay to sit higher” reading of an auction board. [Launch showcase](../auto-launch/launch-showcase.md) still owns the `launch_showcase_*` table prefix and the split from auto-launch v1. Build on that prefix. Do not add a third product domain.

Status: draft for edit. Not an implementation spec until the open decisions at the bottom are closed.

**Production compliance:** Platform ToS and display rules in [platform-compliance-production.md](./platform-compliance-production.md). **Per-platform to-do lists** (developer console + engineering gates) in [platform-go-live-todos.md](./platform-go-live-todos.md). Treat both as gates before paid launches and before enabling each network on the public chart.

---

## What this is

| Question | Answer |
| --- | --- |
| What ranks a row? | View gain (then comments, then shares) over 7 / 30 / 90 days, from snapshots we store. |
| What does payment buy? | Faster admin review, a listing-slot cap, a dofollow rule, and (on paid launches) a promise the page stays published. |
| What does payment not buy? | A rank, a badge, or a place in This Week’s Top 3. |
| Who can be listed? | A signed-in user who connects the social account that published the post, then passes admin review. |
| What stays where it is? | `/social-media-management` keeps the current `LandingPage`. Scheduler and auto-submit stay subscription features. |

One business profile (`auto_launch_product_profiles`) can attach many connected accounts. One chart row is a **post group**: the same launch published on one or more of those accounts inside a **1 hour** window. The owner groups them (a scheduler batch, or an explicit “same launch” link on import). We do not merge posts only because their timestamps are close.

---

## Pricing corrections

The sketch has three inversions. The table below is the model to implement unless you change it.

### 1. Free volume beats paid volume

Free was “5 listed posts per week” (about 260 a year). Standard was “10 listed posts” total. Premium was “20” total. A free account would out-list every paid launch.

**Fix.** Caps are **new listings per rolling week**, not lifetime totals on paid tiers.

| Plan | Posts listed per week | On the public chart |
| --- | --- | --- |
| Free Launch | 5 | New groups list on the chart; buy credits to add more in the same week. |
| Standard Launch ($19 one-time) | 10 | Buy credits to list more in the same week. |
| Premium Launch ($59 one-time) | 30 | Same. |
| Paid workspace subscription | Unlimited | Applies while the subscription is active (not during the scheduler trial). |
| Credit pack | +1 credit per credit consumed | Extra scheduled post over monthly workspace cap, extra weekly post-list, or one chart attach step when auto-list does not apply — see credits below. |

Free launch stops rotating unlimited viral posts by capping **new** chart rows per week. Standard and Premium one-time launches raise the weekly cap; paid workspace subscriptions remove it.

### 2. “Unlimited retrieval” on Solo makes Premium worse than a subscription

Solo / Team were “one Standard launch + unlimited retrieval”. Ultimate / 10X (MAX) were “one Premium launch + unlimited retrieval”. A monthly subscriber would import without limit, while a $59 Premium buyer stops at 20. Credit packs would not sell to the people most likely to buy them.

**Fix.** A paid subscription **includes one launch SKU**. It does not include unlimited new imports.

| Existing plan | Included launch, granted on the first **paid** invoice only | New imports | Metric refresh on posts already listed | Extra business profiles |
| --- | --- | --- | --- | --- |
| Solo | 1 Standard | Unlimited weekly, same as Standard | Included | Unlimited profiles in the workspace. Each **additional** public product page needs its own purchased Standard or Premium launch. |
| Team | 1 Standard | Unlimited weekly | Included | Same. |
| Ultimate | 1 Premium | Unlimited weekly | Included | Same. |
| 10X (MAX) | 1 Premium | Unlimited weekly | Included | Same. |

Scheduling through OpenQuok stays on the subscription (today’s product). When the workspace is on a **paid subscription and not in scheduler trial**, scheduled publishes **auto-list** on the chart without per-channel credit charges. Launch-only and trial workspaces still spend credits for chart attach on scheduled publishes. Each billable scheduled post over the monthly **scheduling per month** cap can consume one launch credit instead of blocking the queue. Refreshing views on a row that is already listed does not consume a credit.

The included launch is **once per organization per subscription lifetime**. Cancel and resubscribe does not grant a second Standard or Premium. Trial, then cancel before the first charge, grants nothing.

### 3. Credits only after Premium

Gating credits behind Premium leaves Standard (and Solo / Team) with no way to list post 11. **Credits are available to any workspace that has at least one approved listing** (Free, Standard, or Premium, including the launch bundled with a paid subscription).

| Pack | Price | Credits | Unit |
| --- | --- | --- | --- |
| Single | $1 | 1 | 1 extra scheduled/queued post over monthly cap **or** 1 extra weekly post-list **or** 1 chart attach step (per platform channel when auto-list does not apply) |
| Bundle | $100 | 200 | Same unit. $0.50 per credit. |

A post group that publishes to four platforms from OpenQuok on a paid subscription costs **0 chart credits** (auto-list) and **1 weekly post-list slot** when that cap applies. On launch-only plans, the same batch may cost chart credits per channel. Scheduling overflow beyond **posts per month** costs **1 credit per billable scheduled post row**, independent of channel count on that row.

### Dofollow, without unpublishing the page

Uneed’s public rule (checked 2026-12-12 on [how it works](https://www.uneed.best/how-it-works)): free launches stay published only above an upvote bar, and dofollow is a higher bar. Fast-track stays published and earns dofollow above a lower bar. Skip-the-line is published with dofollow for life.

Taking a page **down** because a note was missed deletes the URL people already shared and trains makers to disappear. **Missed notes flip `rel` to nofollow. The page stays up.** Unpublish only for admin rejection, spam, or the owner taking it down.

| Path | Page stays published | Primary outbound link on `/products/{listingSlug}` |
| --- | --- | --- |
| Free, in review or waiting | No. Owner preview only. | No public link yet. |
| Free, approved, none of the earn-rules below | Yes | `nofollow` |
| Free, currently in the home Top 3 (7-day view gain), plus 7 days after falling out | Yes | `dofollow` while that window holds |
| Free, author of the current top-rated note on a Top 3 post, and at least one note on someone else’s post in the last 30 days | Yes | `dofollow` while both are true |
| Standard, first 6 months after approval | Yes, guaranteed | `dofollow` |
| Standard, after 6 months, with at least one note on someone else’s post in the last 30 days | Yes, guaranteed | `dofollow` |
| Standard, after 6 months, no note in 30 days | Yes, guaranteed | `nofollow` until a new qualifying note |
| Premium | Yes, guaranteed, for life | `dofollow` for life. No monthly note. |
| Active paid subscription (not trialing) | Creator page only | `/creators/{userSlug}` outbound links are `dofollow` for the life of the paid subscription. Product-page dofollow still follows the launch row above. |

“Another dofollow” means the **note author’s** product page, not a second link on the viral post. A note written **as the business that owns the post** cannot earn this. A person cannot rate their own note, a note on their own business, or a note written by someone in the same organization.

Top 3 dofollow is not permanent. One viral week must not buy a link forever.

Public pricing copy should sell **review speed, a published page, and listing slots**. Do not write “buy a dofollow link”. Selling links as the product is the pattern Google treats as a link scheme, and it attracts buyers who will not post. The `rel` rules above can still ship.

### Trial abuse

`is_trialing` on the subscription row is not a launch. Grant the bundled Standard or Premium only from the Stripe webhook when an invoice is **paid** and the amount paid is greater than zero. The first-billing browser cookie (`cloud_trial_browser_consumptions`) stays the scheduler-trial control. Launch eligibility is a separate flag on the organization, set once, never on trial start.

Admin still approves the listing. Payment does not skip review. Paid review SLA is 1–2 days. Free SLA is 1–2 weeks. Either can be rejected (illegal, impersonation, empty page). A rejected paid launch is refunded.

### What we are not copying from the auction board

[outbid.lol](https://outbid.lol/) sells position. If we sell position, the chart stops meaning “what is winning” and the hero sentence is false. Keep the chart honest. The commercial cousins we are actually using:

- Uneed: free queue vs paid skip, dofollow as a publish property, manual moderation.
- AppSumo charts: a home podium, a full chart, rank with a delta, a one-line community quote.
- Fazier: a small contribution before each submit is accepted. See the gate below (note-only; follow optional).
- Nick Launches: owner sidebar (overview, core details, badge, changelog, history) and the peach/black theme.
- X Community Notes, in miniature: a note is helpful when **other people** say so, including people who are not the author’s friends. v1 does not implement the matrix-factorization bridge. v1 is a count with conflict rules.

---

## Hero and home (`/`)

`web/src/routes/+page.svelte` stops rendering `LandingPage`. Leave the component in the repo. `/social-media-management` keeps using it.

Layout, desktop: hero copy and search on the left, two existing banner templates stacked on the right (`web/src/lib/ui/templates/banners`). Mobile: copy, search, filters, then the two banners, then the podium.

**Title:** See what's winning on social right now.

**Line under the title:** Stop overpaying with attention → Top ranks & curated content → Autopilot with AI agents

**Support line:** Ranked Reels, Shorts, and TikTok in one feed; adapt what wins, schedule from one workspace via Grok bot, Claude Duet, OpenAIDot, OpenClaw

Confirm the four agent names against the shipped brands before UI (the blog set uses Dots for the OpenAI agent, plus Gemini Task and Meta Muse). Keep the sentence as written until that confirmation.

**Search** (LinkedIn-style single field): business name, post caption, or listing slug. Submit goes to `/charts?q=`.

**Filters**, applied to the podium and carried into `/charts`:

- Platform: All, X, Facebook, Instagram, Threads, TikTok, YouTube
- Window: 7, 30, 90 days

Filter query params are not the canonical URL. The canonical for `/` and `/charts` is the path, so we do not index every platform/window pair.

**Right banners**

| Banner | Destination |
| --- | --- |
| Social Scheduler | `/social-media-management` |
| Auto Submit | `/directory-submission-tool` |

### This Week’s Top 3 Performers

Three cards under the hero. Default sort: largest **view gain over 7 days**, all platforms. Each card shows business logo, post title, caption excerpt, and view / comment / share counts (share hidden when that platform has no share metric). Footer link: **See the Full Chart** → `/charts`.

### Full chart (`/charts`)

Tabs: **Top**, **Rising**, **New**, **Video**, **Text**, **Images**, **Useful Insights**.

| Tab | Sort |
| --- | --- |
| Top | View gain in the selected window. Tie-break: comments, then shares, then newer post. |
| Rising | View gain this window minus view gain in the previous window of the same length. |
| New | First approved in the last 7 days, then view gain. |
| Video / Text / Images | Same as Top, restricted to that media kind. A group is Video if any member is video. |
| Useful Insights | Posts whose top note is at least “helpful” from two raters outside the author’s org. Sort by note score, not views. |

Columns, in order:

1. **Rank**, with the change versus the previous equal window under the number (up, down, or new).
2. **Business logo**.
3. **Post**: business name, post title, caption excerpt, then like, comment, and share counts with icons. Omit an icon the platform does not provide.
4. **Community note**: the current top note (author, one excerpt, helpful / somewhat / not helpful counts). Empty state links to “Add a note” for signed-in users.

Rank math uses **our snapshots**, not a platform “last 7 days” parameter. Most of these APIs return lifetime counters.

- Store a snapshot at import and then at most once per post per day.
- If the post is younger than the window, the gain is the lifetime count (a two-day-old video can chart immediately).
- If the post is older, the gain is the delta between the newest snapshot and the snapshot closest to the start of the window.
- Until a second snapshot exists, an older import shows in **New** only, with gain labeled as lifetime, not as a 7-day gain.

### Daily metric refresh (housekeeping)

Snapshots are **not** refreshed when a competitor asks. A shared job runs on a timer (housekeeping worker, default about once per 24 hours). The same path exists for manual ops: `pnpm --filter ./backend db:refresh-launch-showcase-metrics`. Each listed post gets **at most one** snapshot row per **UTC calendar day**; the chart reads stored rows, not live API calls on every page view.

**Do not refresh only the home-page Top 3.** That slice is marketing on `/`. **Top**, **Rising**, **New**, and the media tabs need snapshots for every post group that can rank (`on_chart`), plus window math needs a start-of-window snapshot and a latest snapshot over time. Refreshing only current leaders would freeze everyone else and break fair competition.

**Fairness within a day.** The job may finish post A before post B on the same UTC date. Both get `snapshot_date = today`, but counts reflect the platform at refresh time. That is modest **intraday** skew until the next pass—not a standing perk for one team to refresh on their own schedule. Metric refresh does **not** spend listing credits; credits are for new imports, slots, and scheduler publishes.

**Scope and scale (review as the directory grows).** v1 implementation refreshes showcase posts on approved entries for all supported platforms, not only rows with `on_chart = true`. Groups that fell off the concurrent slot cap can still accumulate daily snapshots while they remain on the product page. That matches “listed post, once a day” in the platform table, but API volume grows with `(posts) × (platforms per group)` (X pay-per-use, Meta insights per post, worker runtime, dead tokens). Acceptable at small scale; revisit when cost or job duration bites.

| Tighten-up (later, if needed) | Why |
| --- | --- |
| Prefer **`on_chart` groups** for the ranking refresh pass | Cuts API spend while keeping `/charts` honest. |
| Optional lighter pass for off-chart product-page posts | Product page counters vs chart competition. |
| Fixed UTC batch time + alert if the job does not finish | Reduces intraday spread; surfaces partial failures. |
| Per-platform rate limits and retries | Avoids one platform stalling the whole run. |

**Top 3 stays special for dofollow**, not for whether metrics exist. The daily dofollow job uses chart Top 3 for grace rules; it is separate from the metric snapshot job.

**Domain rank is out of v1.** We have no first-party source, and third-party rank APIs are paid and licensed. A later signal can sit beside social gain. It does not block the chart.

---

## Public pages

| URL | Who | Index |
| --- | --- | --- |
| `/` | Everyone | Yes. Chart home. |
| `/charts` | Everyone | Yes. Path-only canonical. |
| `/products` | Everyone | Yes. Approved product catalog hub (search, sort). |
| `/products/categories` | Everyone | Yes. Curated category index with listing counts. |
| `/products/categories/{slug}` | Everyone | Yes. Hub filtered to one category (tag OR groups). |
| `/products/tags` | Everyone | Yes. Tag index with listing counts. |
| `/products/tags/{slug}` | Everyone | Yes. Hub filtered to one tag slug. |
| `/products/{listingSlug}` | Everyone, once `status` is **approved** | Yes, when `rel` rules apply. In chart and sitemap feeds when approved. |
| `/products/{listingSlug}` while draft, in queue, or rejected | Signed-in **workspace member** (owner preview banner) or **platform admin** (same banner) | `noindex`. Not in the sitemap or chart feeds. Opens from **Preview product** in the owner manager. |
| `/products/preview/{token}` | Anyone with the opaque share link | **No.** `noindex, nofollow`, `X-Robots-Tag`, omitted from the sitemap, disallowed in `robots.txt`. Never chart-listed. Owner creates or rotates the link under **Share a preview** on the listing overview. |
| `/claim/{claimId}` | Recipient of an outreach link | **No.** `noindex, nofollow`, `X-Robots-Tag`, omitted from the sitemap, disallowed in `robots.txt`. Unchanged outreach flow; not a product preview URL. |
| `/submit` | Everyone | Yes. Two choices. |
| `/creators/{userSlug}` | Everyone | Yes. Existing page, plus two tabs. |
| `/creators/{userSlug}/top-posts` | Everyone | Yes. |
| `/creators/{userSlug}/helpful-notes` | Everyone | Yes. |

### Product page (`/products/{listingSlug}`)

Layout reference: Uneed tool page (logo, name, tagline, visit, status). Visual reference: Nick Launches (peach ground, black type, orange actions). One route, not both `/products/...` and `/profile/products/...`.

Show: logo, name, tagline, pricing label, tags, website (`ExternalLink` with `follow` from the dofollow rule), on **Overview** a merged **Publishing on the chart** block (OAuth-claimed channels from `launch_showcase_profile_integrations`, outbound profile links only) plus **More links** from profile `social_*` fields (deduped by showcase platform; GitHub and other auto-launch URLs stay here for directory submit), listed post groups, owner-authored **changelog** on the Overview tab (`chart_changelog`), a scroll-spy **Updates** feed (maker posts distinct from changelog), star **Reviews**, a scroll-spy **FAQ** accordion (owner-edited or auto-generated — see [Product FAQ](#product-faq-v1)), and a badge embed snippet the owner copies from the manager. The right sidebar no longer duplicates social URLs.

**Public tabs** (scroll-spy on the product page): Overview, Pricing, Reviews, Updates (label shows a count when &gt; 0), **FAQ**, All Posts, Sell. Deep link with `#product-updates` and `#product-faq`. Reviews, Updates, and FAQ tabs render only on **approved** listings and are hidden on **share-preview** URLs so preview links stay lean.

Three ways to see the page before or beside the public chart URL:

| Mode | URL | Who | Chart / SEO |
| --- | --- | --- | --- |
| **Live** | `/products/{listingSlug}` | Everyone when approved | Listed on `/charts` when eligible; indexable per dofollow rules. |
| **Owner preview** | `/products/{listingSlug}` (+ workspace context so the API treats the viewer as a member) | Workspace members | `noindex` banner: not on the chart yet. Use **Preview product** from `/account/products` while status is draft, queued, or rejected. |
| **Share preview** | `/products/preview/{token}` | Anyone with the link | `noindex` banner: preview only; not on the chart. Enable **Share a preview** on the listing overview; rotate or turn off invalidates old tokens. |

Owner preview uses the same slug as the live page, not a second slug. Platform admins reviewing the queue can open non-approved listings the same way. `/claim/{claimId}` stays separate for outreach prefills — do not merge claim tokens with share-preview tokens.

### Claim page (`/claim/{claimId}`)

Outreach creates a claim row: prefilled business name, logo, tagline, and a source URL. The page shows that card and **Claim my free spot**, which sends the visitor through sign-up and lands them on `/submit/new` with the claim id attached.

The token is unguessable. The page has no public nav path. Copy on this page is not how we want the product to be indexed. The indexed URL is `/products/{listingSlug}` after approval.

### Submit (`/submit`)

Two cards:

1. **Launch in your browser** → sign-in if needed, then `/submit/new`.
2. **Launch from your agent** → MCP connect snippet and a one-line prompt, same idea as the Nick Launches agent card. The agent writes a draft the human approves in `/submit/new`. Shipping the MCP tool is a later phase; the card can link to the existing MCP setup docs until then.

### Creator tabs

`/creators/{userSlug}` gains:

- **Top posts** → `/creators/{userSlug}/top-posts`
- **Community notes** → `/creators/{userSlug}/helpful-notes`

Product links on these tabs use the same dofollow rule as the product page. While a paid subscription is active, the creator profile’s own outbound links stay dofollow even when a given product page is nofollow.

---

## Protected pages

### `/submit/new`

Signed in. Not behind the first-billing gate.

The form is the business-profile composer already used by `MyProductsTab.svelte` (`ProductProfileComposer`), plus:

- Listing slug the user wants (`/products/{listingSlug}`), checked for uniqueness.
- One or more post URLs, or a picker of posts from a connected account.
- Which connected accounts this profile claims.
- Launch plan: Free queue, Standard, or Premium (checkout before the row enters the paid SLA).

**Before each listing can enter the review queue**, the submitting user in that workspace must publish one **qualifying community note** on **someone else’s** published **chart post** (a `launch_showcase_post_groups` row on `/charts`, not the business profile page alone). This is the Fazier-style gate, scoped **per launch** for that user in the workspace.

| Rule | Detail |
| --- | --- |
| First submission in the workspace | Any qualifying note on another organization’s approved listing counts, plus at least one qualifying rating on someone else’s note in the same window. |
| Additional listing in the same workspace | Only a qualifying note and rating with `created_at` **after** that user’s latest `review_queued_at` on any of their listings in that workspace count. |
| Resubmit after admin reject (same listing) | No new note or rating. The prior gate for that entry is **credited** when status is `rejected` and `review_queued_at` is already set. Additional **new** listings in the workspace still need a fresh gate. |
| Body | At least 20 trimmed characters; preset question or custom (custom questions 10–200 characters). |
| Own workspace | Notes on your own listing or organization never count. |
| Waive (`submit_gate_waived`) | **Seeds and local bootstrap SQL only** — not an admin UI control. Dev chart-demo RPC / bootstrap may set the flag so demo listings queue without a fresh gate. |

Following a listed business profile is **optional** and does **not** satisfy the gate. It is for **product updates**: when a workspace member posts a new update on that listing, each follower (except the publisher) gets an **in-app** workspace notification with a deep link to `/products/{listingSlug}#product-updates`. **No email** for update, comment, reply, or like events in v1.

The default note prompt is **“Why is this working?”** (a specific claim: hook, format, or audience). A tag for “looks generated” can exist on the note form. It is not the assignment. Leading with “is this AI slop?” fills the corpus with dunks and makes the first action feel like a trick.

When status becomes `queued`, set `review_queued_at` on the entry and never clear it on reject or approve so the watermark stays honest for the next submission.

Empty directory at launch: seed OpenQuok’s own approved chart posts so the first makers have something to note. Seed entries may set `submit_gate_waived` in SQL; operators do not toggle it from the review queue.

When an admin **rejects** a queued listing, persist `last_rejection_reason` (and reviewer metadata) on the entry until the next **approve**. The submitter sees the reason on `/account/products`, gets an in-app workspace notification, and an email with a link back to fix the listing. On **approve**, clear rejection fields, notify the submitter in-app and by email with a link to the live `/products/{listingSlug}` page.

### `/account` and `/account/products`

Keep the account accordion and the directory-launch flow on `/account`.

`/account/products` today redirects to `/account?tab=products`. Replace that redirect with the manager:

- **Launch product** → `/submit`.
- One row per business profile. Choosing a row opens `/account/products/{listingSlug}`.
- When status is **rejected**, show the persisted **last rejection reason** from admin review so the owner knows what to fix before re-queueing (resubmit does not require a new community gate on that same listing).

Owner sidebar (Nick Launches theme), same profile switcher on every page:

| Item | Route |
| --- | --- |
| Overview | `/account/products/{listingSlug}` |
| Core details | `/account/products/{listingSlug}/core-details` |
| Badge | `/account/products/{listingSlug}/badge` |
| Changelog | `/account/products/{listingSlug}/changelog` |
| FAQ | `/account/products/{listingSlug}/faq` |
| Product updates | `/account/products/{listingSlug}/updates` |
| Post history | `/account/products/{listingSlug}/history` |

Switch-product modal lists the workspace’s profiles and navigates to the same section on the other slug. Do not also mount `/profile/products/...` or `/account/product/...` (singular). Public visitors never see this sidebar. They see `/products/{listingSlug}`.

### Settings (`/account/settings?section=profile`)

Add, on the profile section:

- Creator slug used by `/creators/{userSlug}` (already the public handle if one exists; do not invent a second slug).
- Which business profile is the default for new imports.
- A read-only entitlement line: plan, slots used, dofollow state, next note deadline (Standard after month 6, and Free when they are living on the note rule).

### Admin (`/secret-admin`)

New manager, two jobs:

1. **Listing review.** Queue of free and paid submissions at `/secret-admin/launch-showcase/review` (Launch showcase manager in platform admin). Each row shows organization name, submitter, `review_queued_at`, **submission kind** (`first_listing`, `additional_listing`, or `resubmit_after_reject`), and **submit gate** status (note/rating satisfied, gate credited for resubmit, or waived for seed/bootstrap only). When gate evidence exists, show a short note excerpt, rating label, and a link to the chart post. One **Approve** action (no separate “waive gate” approve). **Reject** opens a modal with a required reason (minimum length enforced server-side). Notifications on approve/reject go to the **submitter** (`created_by_user_id`) in-app and by email only. Paid rejections still trigger a refund note for the operator.
2. **Claims.** Create a claim (prefill + recipient email), copy the `/claim/{id}` URL, mark it sent, see whether it was claimed. Sending mail can be manual at first. The page must exist before any mailer.

---

## Access control

The protected app no longer uses a full-page billing paywall. Free workspaces stay in the shell; `ProtectedAppBillingPresenter` locks scheduler and directory auto-submit until a subscription is active. That matches Launchpad: a free account must be able to submit a listing.

Split capabilities. Use `icons.Lock` on the locked ones.

| Capability | Free signed-in | Trialing Solo / Team / Ultimate / 10X | Paid subscription, first invoice paid | Launch SKU only (no subscription) |
| --- | --- | --- | --- | --- |
| Submit a business profile and enter the free queue | Yes | Yes, free queue only. Bundled launch is not granted. | Yes, and one bundled launch is granted | Yes |
| Social scheduler | Locked | Unlocked (existing trial) | Unlocked | Locked |
| Auto-submit / directory launch extension flow | Locked | Unlocked if the trial already includes it | Unlocked | Locked |
| List on `/products/{slug}` | After free approval, inside the free cap | Same as free until the first paid invoice | After approval, inside the bundled cap | After approval, inside that SKU’s cap |
| Buy Standard, Premium, or credits | Yes | Yes. Purchase does not depend on ending the trial. The bundled grant still waits for the first subscription invoice. | Yes, for profiles beyond the included one | Yes |

An approved free listing does not unlock the scheduler. A subscriber does not get a second public product page without another launch purchase.

---

## Ownership and history

Listing a post requires proof the connected account published it. A pasted URL is a shortcut to find that post. It is not a proof by itself.

Accepted flow:

1. User connects the account (existing OAuth integrations).
2. User pastes a URL or picks a post from the account’s recent list.
3. We parse provider + external id and require that id to appear in the **user-context** API response for that connection.
4. We store our own row: external id, canonical URL, text, media kind, published time, and the first metric snapshot.
5. Later scheduler publishes write the same row shape, with `source = openquok` instead of `source = native`. The calendar at `/account/calendar` reads this table for both.

If the URL does not belong to a connected account, reject it. Do not scrape public HTML. Scrapes break, violate platform terms, and cannot show private metrics.

Posts OpenQuok already published are backfilled from the provider id we stored at publish time, without a second OAuth prompt, as long as the token still refreshes.

### Platform feasibility (v1 set)

Checked against current vendor docs (December 2026). “Views” in the chart is the closest official counter, named in the column tooltip.

| Platform | Own past posts | Counts we can store | Blockers |
| --- | --- | --- | --- |
| **X** | Yes. `GET /2/users/:id/tweets` with the user’s token (`tweet.read`, `users.read`). | Public metrics include impressions, likes, replies, reposts, quotes, bookmarks. | Pay-per-use. Owned reads are about $0.001 per post; other post reads about $0.005. Cap sync to listed posts, once a day, and rely on the “same resource within a UTC day is not charged again” rule. Private click metrics expire after 30 days; do not depend on them for rank. |
| **Facebook** | Yes, for a **Page** the user administers (`pages_read_engagement`, `read_insights`). | Post reactions, comments, shares, and post media views. | **Personal profiles are not available.** Insights history is about two years. Page insight metric names are in flux through 2026; pin the Graph version we already ship and read post-level fields (`shares`, reactions, comments) rather than deprecated page-impression names. |
| **Instagram** | Yes, for a **professional** account (business or creator) via the existing Instagram or Facebook login. | Likes, comments, views, and (with Facebook Login) shares on feed and reels. | **Personal accounts are not available.** Insights lag up to 48 hours and are kept about two years. Album children have no insights. Story metrics die in 24 hours; do not list stories in v1. |
| **Threads** | Yes. User’s own media plus `GET /{media-id}/insights` (`threads_basic`, `threads_manage_insights`). | Views, likes, replies, reposts, quotes. Shares is marked in development by Meta. | Views/shares can be missing. Hide share when the field is absent. Account insights are not guaranteed before 2024-06-01. |
| **TikTok** | Yes. `POST /v2/video/list/` and `/v2/video/query/` with `video.list`. | View, like, comment, share on the user’s **public** videos. | App review. The Display API is for showing videos, not only numbers: the chart and product page should embed or link the video. Private videos are out. Page size is 20. |
| **YouTube** | Yes. OAuth `mine` uploads playlist, then `videos.list` `part=statistics`. | Views, likes, comments. | **No share count.** Hide the share icon. Public statistics also exist with an API key; ownership still requires the channel OAuth so we only list that channel. |

Later, not v1: LinkedIn (member posts and share statistics are not a general-purpose read API), Reddit, Bluesky, Dev.to. The search box is inspired by LinkedIn’s layout only.

### Normalized counters

| Chart icon | X | Facebook Page | Instagram | Threads | TikTok | YouTube |
| --- | --- | --- | --- | --- | --- | --- |
| Views (sort key) | `impression_count` | post media views | `views` | `views` | `view_count` | `viewCount` |
| Likes | `like_count` | reactions | `like_count` | `likes` | `like_count` | `likeCount` |
| Comments | `reply_count` | comments | `comments_count` | `replies` | `comment_count` | `commentCount` |
| Shares | reposts + quotes | `shares.count` | `shares_count` when present | reposts; quotes folded in | `share_count` | omit |

Cross-platform “views” are not the same unit. The chart is honest about that in the tooltip (“views, as that platform counts them”). The default home sort still uses this number because it is the only vitality signal every v1 platform returns.

---

## Community notes (v1)

A note is a short specific comment on a listed post group. The author posts as themselves or as one of their business profiles. The business label is visible.

Ratings: **not helpful**, **somewhat helpful**, **helpful**. One rating per user per note. Somewhat helpful scores 0. Helpful scores +1. Not helpful scores −1.

A rating is rejected when the rater is the author, belongs to the post’s organization, or belongs to the note author’s organization.

A note can be “top” only with at least two counted ratings and a positive score. Useful Insights and the extra dofollow rule use that bar. This is the small version of the bridging idea: a note the author’s own circle cannot certify alone. It is not the X algorithm (that one needs a large rater matrix and a published open-source model we should not pretend to run).

Notes are unlimited on every plan. They are the free path to dofollow and the reason the per-launch submit gate exists (one qualifying note on another workspace’s chart post before each queue).

---

## Product updates (v1)

**Updates** are maker posts on the public product page—a timeline separate from the Overview **changelog** (`chart_changelog`). They answer “what shipped lately?” for people following the listing, not the structured release notes the owner edits on Changelog. The public **Updates** tab shows only the **latest** post (`limit=1`); the tab badge still reflects the full count. Owners manage the full history under **Account → Products → … → Updates**.

| Surface | Behavior |
| --- | --- |
| **Read** | Anyone on an **approved** listing (same visibility gate as product reviews). |
| **Write** | Workspace members of the listing organization (owner/maker compose in `/account/products/{listingSlug}/updates`). |
| **Comments** | Signed-in users; not limited to followers. Top-level comments and one level of replies (`parent_comment_id`). |
| **Likes** | Signed-in toggle on updates and comments. |
| **Delete** | Author or listing workspace member; soft-delete via `deleted_at`. |
| **Maker badge** | UI marks **Maker** when the author belongs to the entry’s `organization_id`. |

**Notifications (in-app only, v1)**

| Event | Who is notified | Email |
| --- | --- | --- |
| New update | Each **follower** of the listing (publisher skipped), at the follower’s primary workspace | No |
| New comment on an update | Listing workspace (`entry.organization_id`) | No |
| Reply to a comment | Parent comment author’s primary workspace | No |

Followers do **not** get notified on every comment—only the listing workspace and the replied-to author.

Local dev: when `SEED_CHART_DEMO_LISTING_ON_LOCAL` is on, bootstrap seeds one sample update on `/products/openquok-chart-demo` (listing owner as author) after the chart-demo listing RPC runs. The same flag enables **submit smoke catalog** RPCs that add five more approved listings (`/products/smoke-signalboard`, `smoke-threadkit`, `smoke-indie-radar`, `smoke-launchbeam`, `smoke-metrics-mint`) with multi-platform showcased posts and listing-owner community notes for repeated submit-gate smoke tests.

---

## Product FAQ (v1)

**FAQ** is a scroll-spy tab on the public product page—a Q&amp;A block for readers and search, separate from the Overview **changelog** and the **Updates** timeline. Answers use the same rich HTML FAQ display as site-wide FAQ pages (internal chart links allowed).

| Surface | Behavior |
| --- | --- |
| **Read** | Anyone on an **approved** listing (same visibility gate as product reviews and updates). Section title: **Questions about {productName}**, plus a short intro and accordion rows. Deep link: `/products/{listingSlug}#product-faq`. |
| **Resolved content** | Saved `profile_data.chart_product_faq` when at least one row has a non-empty question after trim; otherwise a **basic auto-generated FAQ** built from the live profile (pricing type, tags, categories, alternatives, approval date, review summary, website). |
| **Write** | Workspace members edit under **Account → Products → … → FAQ** (`/account/products/{listingSlug}/faq`). The editor seeds from saved rows, or from the same basic template when nothing is saved yet (editable before first save). Save merges into `auto_launch_product_profiles.profile_data` like changelog—no new showcase table. |
| **Limits** | Up to **12** Q&amp;A pairs; question ≤ **200** characters; answer ≤ **8_000** characters. Rows with an empty question are dropped on normalize. Clearing all rows and saving stores `null`; the public page falls back to regenerated basics. |

Default basic questions (when owners have not saved custom copy):

1. What is {name}?
2. Is {name} legit?
3. Is {name} free?
4. How much does {name} cost?
5. What are alternatives to {name}?
6. What category does {name} belong to?

Approved listings append a **`FAQPage`** JSON-LD node to the product page graph (`{canonical}#product-faq`), using the same resolved Q&amp;A list as the Svelte section.

Share-preview and draft/queued/rejected owner-preview URLs do not show the FAQ tab (same gate as Reviews and Updates).

---

## Data, on the launch-showcase prefix

New tables under `backend/supabase/db/launch-showcase/`, following migration naming.

**No paid chart boost.** Rank is never for sale; do not add paid placement tables. See [Launch showcase](../auto-launch/launch-showcase.md).

| Table | Role |
| --- | --- |
| `launch_showcase_entries` | One public product page. FK to `auto_launch_product_profiles`. Slug, status (`draft`, `queued`, `approved`, `rejected`, `unpublished`), launch SKU, approved_at, dofollow_override, `review_queued_at` (set when status becomes `queued`; per-user submit-gate watermark), `submit_gate_waived` (seed/bootstrap SQL only — not set from admin review), `last_rejection_reason` / `last_rejected_at` / `last_rejected_by_user_id` (set on reject, cleared on approve). |
| `launch_showcase_profile_integrations` | Which connected accounts a profile claims. Many accounts per profile. |
| `launch_showcase_post_groups` | One chart row. Listing slot. `published_at` is the earliest member. |
| `launch_showcase_posts` | One platform post. External id, URL, source (`openquok` or `native`), media kind, text, title. Unique on (integration, external id). |
| `launch_showcase_metric_snapshots` | Daily counters for the four icons. |
| `launch_showcase_notes` | Body, author user, optional author profile, post group. |
| `launch_showcase_note_ratings` | One row per rater. |
| `launch_showcase_follows` | User follows a profile. Optional chart feature; does not satisfy the submit gate. |
| `launch_showcase_claims` | Outreach prefill, token hash, claimed_by, claimed_at. |
| `launch_showcase_product_reviews` | Star rating and optional body per signed-in reviewer per listing. |
| `launch_showcase_product_review_replies` | One maker reply per review. |
| `launch_showcase_product_review_reports` | Abuse reports; backend may hide after threshold. |
| `launch_showcase_product_updates` | Maker timeline posts on the product page (optional title, required body, optional `metrics_snapshot` at publish). |
| `launch_showcase_product_update_likes` | One row per user per update. |
| `launch_showcase_product_update_comments` | Thread on an update; optional `parent_comment_id` for replies (two levels max). |
| `launch_showcase_product_update_comment_likes` | One row per user per comment. |
| Entitlements | Organization flags and Stripe price ids, next to existing billing. Not a showcase table. |

Calendar reads `launch_showcase_posts` where the workspace owns the profile. Scheduler success upserts into that table inside the same transaction as today’s publish record, then attaches the post to a group when the publish batch id matches.

Listing-slot checks happen before insert of a new group, in the service, not only in the UI.

---

## Routes and files to touch when build starts

Web:

- `web/src/routes/+page.svelte` — chart home. Keep `LandingPage` for `web/src/routes/(public)/social-media-management`.
- New `web/src/routes/(public)/charts/`.
- New `web/src/routes/(public)/products/` (hub), `products/categories/`, `products/tags/`, and `products/[listingSlug]/` (detail).
- New `web/src/routes/(public)/claim/[claimId]/` with robots noindex.
- New `web/src/routes/(public)/submit/` and protected `web/src/routes/(protected)/submit/new/`.
- Replace the redirect in `web/src/routes/(protected)/account/products/+page.ts`.
- Nested owner routes under `account/products/[listingSlug]/`.
- Creator tabs under `web/src/routes/(public)/creators/[userSlug]/`.
- `web/src/routes/(public)/pricing` and `web/.env.development.example` price ids for Standard, Premium, credit 1, credit 200.
- `web/src/lib/billing/ProtectedAppBilling.presenter.svelte.ts` — workspace billing context; `subscriptionSchedulerLocked` gates scheduler and auto-submit only (not the whole app).
- `web/src/lib/ui/components/account/MyProductsTab.svelte` — slug, post URLs, connected accounts, on the composer used by `/account` and `/submit/new`.
- `web/src/routes/(protected)/secret-admin` — review queue and claims.
- `web/src/routes/(protected)/account/settings` — entitlement line.

Backend:

- Providers already under `backend/integrations/providers/{x,facebook,instagram,threads,tiktok,youtube}`. Add read/list/insights methods beside the existing publish paths. Config keys go through `GlobalConfig`, not `process.env` in services.
- Session routes for submit, notes, ratings, follows, claims. Public read routes for the chart and product page.
- If a route is mounted at `/api/v1/public/*`, update Swagger, SDK, docs, and CLI in the same change. Prefer session routes for owner writes. Public chart reads can be unauthenticated GETs and then follow the public-API sync rule if they live on that surface.

**Local showcase ingest trace (Facebook + Instagram + TikTok):** After `pnpm --filter backend build`, run from `backend/` with `.env.development.local` loaded (same Supabase + token encryption as the API). These scripts mirror the native-import path: URL parse → Graph id resolve (Instagram) or permalink lookup (Facebook) or TikTok video id from URL → owned-post fetch.

```bash
# Facebook — integration id from the dashboard channel row, or page id + page access token
node scripts/trace_facebook_showcase_post_from_integration.mjs <integration-id> <post-url>
node scripts/trace_facebook_showcase_post_from_integration.mjs <page-id> <page-access-token> <post-url>

# Instagram — integration id, or IG user id + token; optional provider slug (default instagram-business)
node scripts/trace_instagram_showcase_post_from_integration.mjs <integration-id> <post-url>
node scripts/trace_instagram_showcase_post_from_integration.mjs <ig-user-id> <access-token> <post-url> [provider-identifier]

# TikTok — integration id (UUID), or user access token + post URL; optional @-less username for canonical post URL
node scripts/trace_tiktok_showcase_post_from_integration.mjs <integration-id> <post-url>
node scripts/trace_tiktok_showcase_post_from_integration.mjs <access-token> <post-url> [username-without-@]
```

Exit code `2` means URL parse failed, Graph could not resolve the media id (Instagram), or the post is not owned by the connected account. Exit code `1` is usage or integration lookup failure.

**Preview image ingest (Instagram + YouTube + TikTok):** At native import, the API copies a platform preview URL into R2 (`launch_showcase_posts.preview_storage_key`, object key `launch-showcase/{organizationId}/{showcasePostId}/preview.webp`). Instagram `media_url` / `thumbnail_url` and TikTok `cover_image_url` (from `video/query` / `video.list`) expire in a few hours — public chart and product pages must use the stored key, not hotlinks. **Public display:** anonymous chart DTOs redact caption and preview URLs by default; owner submit preview and workspace flows keep thumbs; Meta product pages prefer oEmbed over R2 thumbs — see [platform-compliance-production.md](./platform-compliance-production.md). Public chart **display** for TikTok stays off per [platform-go-live-todos.md](./platform-go-live-todos.md) until Display API review passes; preview storage still applies for owner flows and future go-live.

Manual verification after a successful add-post or trace:

1. Trace output should include `previewSourceUrl` on the owned-post JSON when the platform returns a preview URL (Instagram `media_url` / `thumbnail_url`, TikTok `cover_image_url`, YouTube thumbnail).
2. Import the post from `/account/products/{slug}/add-post` with a connected channel that owns the URL.
3. Confirm the row in Supabase: `select id, preview_storage_key from launch_showcase_posts where post_url ilike '%<video-id-or-shortcode>%';` — non-null key after import (TikTok: match the numeric id from `https://www.tiktok.com/@…/video/{id}`).
4. Open `/` or `/products/{slug}` and confirm the chart row or post card shows the preview (CDN URL from the key) on networks already enabled on the public chart.

Unit tests: `backend/utils/launchShowcase/instagramPreviewSourceUrl.unit.test.ts`, `backend/integrations/providers/instagram/launchShowcaseOwnedPosts.unit.test.ts`, `backend/utils/launchShowcase/tiktokPreviewSourceUrl.unit.test.ts`, `backend/integrations/providers/tiktok/launchShowcaseOwnedPosts.unit.test.ts`, `backend/integrations/providers/tiktok/tiktokVideoApi.unit.test.ts`, `backend/utils/launchShowcase/persistShowcasePreviewImage.unit.test.ts`.

Billing env keys to add beside the existing monthly price ids:

```
VITE_PUBLIC_STRIPE_PRICE_ID_LAUNCH_STANDARD=
VITE_PUBLIC_STRIPE_PRICE_ID_LAUNCH_PREMIUM=
VITE_PUBLIC_STRIPE_PRICE_ID_CREDIT_1=
VITE_PUBLIC_STRIPE_PRICE_ID_CREDIT_200=
```

These are one-time prices, not the monthly Solo / Team / Ultimate / MAX prices.

**Local dual paywall smoke test:** Configure Stripe Test mode (backend + web env), forward webhooks with the Stripe CLI, seed `member@openquok.local` (`pnpm backend:db:bootstrap-local-test-member-user`), then verify scheduler locks on Calendar vs open Products/Submit and the one-free-launch limit → `/account/billing?tab=launch`. Full steps: [Stripe billing (docs)](https://www.openquok.com/docs/configuration-backend/stripe#local-dual-paywall-testing) (`web/src/content/docs/configuration-backend/stripe.md`).

---

## Build order

0. **Platform compliance (Tier A).** See [platform-compliance-production.md](./platform-compliance-production.md): platform allowlist, no public caption excerpts, embed-first product pages, safe default chart filter, interim ranking fix. Gate Stripe launch SKUs on this step.
1. **Schema and ingest.** Tables, X + YouTube read path, snapshot job, calendar rows for native imports. No public UI.
2. **Home and `/charts`.** Read-only, seeded with posts we already published. `LandingPage` stays on `/social-media-management`.
3. **Product page, `/submit`, `/submit/new`, admin review.** Free queue only. Preview `noindex`.
4. **Notes, follows, ratings, per-launch submit gate, dofollow job.** Daily job flips `rel` from the rules table.
5. **Stripe one-time prices, bundled grant on first paid invoice, slot enforcement, credits.**
6. **Owner manager** (`/account/products/{slug}/…`) and creator tabs.
7. **Claims manager and `/claim/{id}`.**
8. **Facebook, Instagram, Threads, TikTok** read paths, each behind the same post-group importer. Personal Facebook and personal Instagram stay unsupported in the UI copy.

---

## Open decisions

Edit these in place before plan mode.

1. Agent names in the support line (OpenAIDot vs Dots, and whether Gemini Task and Meta Muse belong in that sentence).
2. Standard price $19 and Premium $59, versus Uneed’s $19.99 / $39.99. The gap versus Premium is large on purpose so lifetime dofollow is the Premium reason. Confirm.
3. Credit bundle at 200 for $100. Confirm, or use 100 credits for $100 if the discount feels too steep.
4. Whether a dropped-off post (over the concurrent cap) remains on the product page as history or disappears from the public page entirely. Recommendation: stay on the product page, leave the home chart.
5. Whether the agent card on `/submit` ships in the first UI slice or waits for the MCP tool.
