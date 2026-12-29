# Launch showcase (SQL module)

Source migrations aggregate into `backend/supabase/migrations/*_core_structure.sql` via `node backend/scripts/aggregate_migrations_all.mjs`.

## File layout

| Prefix | File | Contents |
| --- | --- | --- |
| 1xx | `102_*_tables.sql` | All `launch_showcase_*` tables (chart, notes, claims, product reviews). |
| 2xx | `201_*_indexes.sql` | Indexes for those tables. |
| 3xx | `302_*_rlsgrants.sql` | `GRANT`, `ENABLE ROW LEVEL SECURITY`, policies only (no triggers or functions). |
| 4xx | `401_*_functions.sql` | `update_launch_showcase_updated_at_column()`, `updated_at` triggers (core, reviews, product updates), and product-update comment parent validation. |
| 4xx | `402_*_functions_chart.sql` | Chart / vitality RPCs. |
| 4xx | `403_*_functions_public_catalog.sql` | Public catalog RPCs. |
| 4xx | `404_*_functions_dev_chart_demo.sql` | Local dev chart demo seed RPCs (listing, notes, product update). |
| 4xx | `405_*_functions_dev_submit_smoke_catalog.sql` | Local dev extra smoke-* listings, posts, and owner notes for submit-gate testing. |

## Conventions

- One scope per tier: DDL in 1xx, indexes in 2xx, RLS in 3xx, functions/triggers in 4xx.
- `updated_at` triggers always use `public.update_launch_showcase_updated_at_column()` from `401`, never a generic helper.
- Future add-ons after production: prefer a new subject suffix per tier (e.g. `103_*_tables_<subject>.sql`) instead of mixing unrelated DDL into `401` RPC files.