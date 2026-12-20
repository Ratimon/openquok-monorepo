# Launch showcase (schema prefix)

> **Product direction:** The social chart, launch queue, pricing, and routes are specified in [Social chart directory](../launch-directory/social-chart-directory.md). **Platform compliance:** [platform-compliance-production.md](../launch-directory/platform-compliance-production.md). **Per-platform to-dos:** [platform-go-live-todos.md](../launch-directory/platform-go-live-todos.md). This file documents how **`launch_showcase_*`** relates to **auto-launch** execution and **link_directory_*** editorial work. Rank on `/` and `/charts` comes from **stored social metrics only**. Payment buys review speed, listing slots, dofollow rules, and credits for imports or publishes—it does **not** buy chart position or paid visibility on the chart.

Launch showcase is the **database and backend prefix** for public discovery of business profiles and their **verified social posts**. It is **not** the same as auto-launch v1 (extension handoff, profiles, destinations, submissions). Auto-launch answers: *“Help me fill and track a launch on Uneed, Product Hunt, etc.”* The social chart answers: *“Show real post performance on OpenQuok and let the community annotate what is working.”*

---

## How it relates to other domains

| Domain | Table prefix | Scope |
| --- | --- | --- |
| Build backlinks (editorial) | `link_directory_*` | Guides and CTAs into the directory-launch modal |
| Auto-launch (execution) | `auto_launch_*` | Profiles, destinations, extension submissions |
| Launch showcase (social chart) | `launch_showcase_*` | Entries, post groups, snapshots, notes—see social chart doc |

```mermaid
flowchart TB
  subgraph editorial [link_directory editorial]
    Sites[link_directory_sites]
    Opps[link_directory_opportunities]
  end
  subgraph execution [auto_launch v1]
    Profiles[auto_launch_product_profiles]
    Dest[auto_launch_destinations]
    Subs[auto_launch_submissions]
  end
  subgraph showcase [launch_showcase social chart]
    Entries[launch_showcase_entries]
    Groups[launch_showcase_post_groups]
    Posts[launch_showcase_posts]
    Snaps[launch_showcase_metric_snapshots]
  end
  Opps -->|"catalog + steps"| Dest
  Profiles --> Subs
  Profiles --> Entries
  Posts --> Snaps
  Groups --> Entries
```

There is **no** product path from submissions or payments into **chart rank**. Directory spend reported on `auto_launch_submissions` is for the member’s own tracking, not for reordering the OpenQuok chart.

---

## Chart rank vs paid SKUs (locked)

| Paid / entitled | Affects chart rank? |
| --- | --- |
| Faster admin review, published product page, concurrent listing slots | **No** |
| Dofollow rules on `/products/{slug}` | **No** |
| Credits (native import, extra slot, scheduler publish to one platform) | **No**—only what posts enter the chart and how many slots you may occupy |
| Subscription bundles (Standard / Premium launch SKU) | **No**—same as above |

Competitors are ordered by **view gain** (then comments, shares, recency) from **daily metric snapshots**, not by spend on OpenQuok or third-party directories.

---

## `launch_showcase_boost_events` — removed

Early planning created an empty `launch_showcase_boost_events` stub on some databases. **We do not use it for boost, spend, or chart placement.** Paid rank would undermine metric-based competition.

Module SQL drops the table in `105_20261213_tables.sql` (after real tables in `102_*`). RLS no longer references it. Fresh installs never create it; production applies the drop when the aggregated migration ships.

All showcase billing and entitlements live in **`launch_showcase_organization_entitlements`**, entry SKUs, and credits—documented in the social chart directory—not in boost events.

---

## Schema source of truth

Executable SQL modules live under `backend/supabase/db/launch-showcase/` (aggregated into `backend/supabase/migrations/`). Core product tables include:

- `launch_showcase_entries`, `launch_showcase_profile_integrations`
- `launch_showcase_post_groups`, `launch_showcase_posts`, `launch_showcase_metric_snapshots`
- `launch_showcase_notes`, `launch_showcase_note_ratings`, `launch_showcase_follows`, `launch_showcase_claims`
- `launch_showcase_organization_entitlements`

Indexes, RLS, and `list_launch_showcase_chart_rows` ship in the same module tier files (`201_*`, `302_*`, `401_*`).

---

## Implementation pointers

When changing behavior, start with [Social chart directory](../launch-directory/social-chart-directory.md) and the backend session routes under launch showcase services—not this file.

Related v1 auto-launch docs (unchanged execution path):

- `docs/auto-launch/extension-ui-patterns.md`
- Extension directory launch handoff (`extension/README.md`)