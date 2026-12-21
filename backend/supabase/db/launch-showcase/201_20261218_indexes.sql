-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261218
-- MODULE SCOPE: Indexes
-- ---------------------------

BEGIN;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_entries_org_status
    ON public.launch_showcase_entries (organization_id, status);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_entries_status_approved_at
    ON public.launch_showcase_entries (status, approved_at DESC NULLS LAST)
    WHERE status = 'approved';

CREATE INDEX IF NOT EXISTS idx_launch_showcase_entries_queued
    ON public.launch_showcase_entries (created_at ASC)
    WHERE status = 'queued';

CREATE UNIQUE INDEX IF NOT EXISTS uq_launch_showcase_entries_preview_share_token_hash
    ON public.launch_showcase_entries (preview_share_token_hash)
    WHERE preview_share_token_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_profile_integrations_integration
    ON public.launch_showcase_profile_integrations (integration_id);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_post_groups_entry_chart
    ON public.launch_showcase_post_groups (entry_id, on_chart, published_at DESC)
    WHERE on_chart = TRUE;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_post_groups_scheduler_group
    ON public.launch_showcase_post_groups (scheduler_post_group)
    WHERE scheduler_post_group IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_posts_group_published
    ON public.launch_showcase_posts (post_group_id, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_posts_post_id
    ON public.launch_showcase_posts (post_id)
    WHERE post_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_posts_platform
    ON public.launch_showcase_posts (platform, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_metric_snapshots_post_date
    ON public.launch_showcase_metric_snapshots (showcase_post_id, snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_notes_post_group
    ON public.launch_showcase_notes (post_group_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_note_ratings_note
    ON public.launch_showcase_note_ratings (note_id);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_follows_entry
    ON public.launch_showcase_follows (entry_id);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_claims_unclaimed
    ON public.launch_showcase_claims (created_at DESC)
    WHERE claimed_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_product_reviews_entry_created
    ON public.launch_showcase_product_reviews (entry_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_product_review_reports_review
    ON public.launch_showcase_product_review_reports (review_id);

-- ---------------------------
-- END OF FILE
-- ---------------------------

COMMIT;