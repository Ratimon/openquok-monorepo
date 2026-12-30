-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261218
-- MODULE SCOPE: Tables
-- ---------------------------

BEGIN;

CREATE TABLE IF NOT EXISTS public.launch_showcase_organization_entitlements (
    organization_id UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
    bundled_launch_sku TEXT
        CHECK (bundled_launch_sku IS NULL OR bundled_launch_sku IN ('standard', 'premium')),
    bundled_launch_grant_consumed BOOLEAN NOT NULL DEFAULT FALSE,
    credit_balance INTEGER NOT NULL DEFAULT 0 CHECK (credit_balance >= 0),
    extra_slot_expires_at TIMESTAMPTZ,
    default_import_product_profile_id UUID
        REFERENCES public.auto_launch_product_profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.launch_showcase_organization_entitlements IS
    'Workspace launch-showcase billing: bundled SKU grant (once), credit balance, optional extra listing slot expiry.';
COMMENT ON COLUMN public.launch_showcase_organization_entitlements.bundled_launch_grant_consumed IS
    'Set true when the subscription-bundled Standard or Premium launch SKU has been applied to an entry.';
COMMENT ON COLUMN public.launch_showcase_organization_entitlements.credit_balance IS
    'Credits for native import, 30-day extra slot, or one scheduler publish to one platform.';
COMMENT ON COLUMN public.launch_showcase_organization_entitlements.default_import_product_profile_id IS
    'Business profile used by default when importing native posts into the social chart for this workspace.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    product_profile_id UUID NOT NULL REFERENCES public.auto_launch_product_profiles(id) ON DELETE RESTRICT,
    slug TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'queued', 'approved', 'rejected', 'unpublished')),
    launch_sku TEXT NOT NULL DEFAULT 'free'
        CHECK (launch_sku IN ('free', 'standard', 'premium')),
    target_launch_sku TEXT NOT NULL DEFAULT 'free'
        CHECK (target_launch_sku IN ('free', 'standard', 'premium')),
    approved_at TIMESTAMPTZ,
    review_queued_at TIMESTAMPTZ,
    dofollow_override TEXT
        CHECK (dofollow_override IS NULL OR dofollow_override IN ('follow', 'nofollow')),
    submit_gate_waived BOOLEAN NOT NULL DEFAULT FALSE,
    top3_dofollow_grace_until TIMESTAMPTZ,
    preview_share_token_hash TEXT,
    preview_share_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    preview_share_rotated_at TIMESTAMPTZ,
    draft_lead_post_url TEXT,
    draft_integration_id UUID REFERENCES public.integrations(id) ON DELETE SET NULL,
    draft_updated_at TIMESTAMPTZ,
    last_rejection_reason TEXT,
    last_rejected_at TIMESTAMPTZ,
    last_rejected_by_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_by_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_entries_slug UNIQUE (slug),
    CONSTRAINT launch_showcase_entries_draft_lead_post_url_len CHECK (
        draft_lead_post_url IS NULL OR char_length(trim(draft_lead_post_url)) <= 2000
    ),
    CONSTRAINT launch_showcase_entries_last_rejection_reason_len CHECK (
        last_rejection_reason IS NULL OR char_length(trim(last_rejection_reason)) <= 2000
    ),
    CONSTRAINT uq_launch_showcase_entries_product_profile UNIQUE (product_profile_id)
);

COMMENT ON TABLE public.launch_showcase_entries IS
    'One public product page per business profile: slug, review status, launch SKU, and optional dofollow override.';
COMMENT ON COLUMN public.launch_showcase_entries.launch_sku IS
    'Paid tier entitled on this listing (set by checkout, bundled grant at queue, or free). Drives limits and billing.';
COMMENT ON COLUMN public.launch_showcase_entries.target_launch_sku IS
    'Launch plan the maker selected for this listing; may differ from launch_sku until checkout or grant applies.';
COMMENT ON COLUMN public.launch_showcase_entries.draft_lead_post_url IS
    'Submit wizard lead post URL persisted on workspace save (before or after ingest). Cleared when the listing is queued.';
COMMENT ON COLUMN public.launch_showcase_entries.draft_integration_id IS
    'Connected integration selected in the submit wizard for draft_lead_post_url. Cleared when the listing is queued.';
COMMENT ON COLUMN public.launch_showcase_entries.draft_updated_at IS
    'When draft_lead_post_url or draft_integration_id was last updated from the submit wizard.';
COMMENT ON COLUMN public.launch_showcase_entries.submit_gate_waived IS
    'When true, admin waives the community-note submit gate for queue (seed listings only).';
COMMENT ON COLUMN public.launch_showcase_entries.review_queued_at IS
    'Set when status becomes queued; not cleared on reject or approve. Anchors per-launch community-note gate for the submitting user.';
COMMENT ON COLUMN public.launch_showcase_entries.dofollow_override IS
    'When set, overrides computed rel on the product page primary outbound link.';
COMMENT ON COLUMN public.launch_showcase_entries.top3_dofollow_grace_until IS
    'Free-tier: extends primary outbound dofollow for seven days after the listing last appeared in the seven-day Top 3 chart.';
COMMENT ON COLUMN public.launch_showcase_entries.preview_share_token_hash IS
    'HMAC hash of opaque share-preview token; raw token is shown once on create/rotate only.';
COMMENT ON COLUMN public.launch_showcase_entries.preview_share_enabled IS
    'When true, GET /products/preview/:token resolves to this entry (never chart-listed).';
COMMENT ON COLUMN public.launch_showcase_entries.preview_share_rotated_at IS
    'Last time the share-preview token was created or rotated.';
COMMENT ON COLUMN public.launch_showcase_entries.last_rejection_reason IS
    'Latest secret-admin rejection message for the submitter; cleared on approve.';
COMMENT ON COLUMN public.launch_showcase_entries.last_rejected_at IS
    'When the listing was last rejected; cleared on approve.';
COMMENT ON COLUMN public.launch_showcase_entries.last_rejected_by_user_id IS
    'Secret-admin user who last rejected; cleared on approve.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_profile_integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_profile_id UUID NOT NULL REFERENCES public.auto_launch_product_profiles(id) ON DELETE CASCADE,
    integration_id UUID NOT NULL REFERENCES public.integrations(id) ON DELETE CASCADE,
    claimed_by_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_profile_integrations_pair
        UNIQUE (product_profile_id, integration_id)
);

COMMENT ON TABLE public.launch_showcase_profile_integrations IS
    'Social accounts claimed by a business profile for showcase import and ownership checks.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_post_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id UUID NOT NULL REFERENCES public.launch_showcase_entries(id) ON DELETE CASCADE,
    scheduler_post_group TEXT,
    on_chart BOOLEAN NOT NULL DEFAULT TRUE,
    published_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.launch_showcase_post_groups IS
    'One chart row (listing slot). scheduler_post_group mirrors posts.post_group for OpenQuok publish batches.';
COMMENT ON COLUMN public.launch_showcase_post_groups.on_chart IS
    'False when concurrent slot cap drops the row from / and /charts; still shown on the product page.';
COMMENT ON COLUMN public.launch_showcase_post_groups.published_at IS
    'Earliest member post publish time in this group.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_group_id UUID NOT NULL REFERENCES public.launch_showcase_post_groups(id) ON DELETE CASCADE,
    integration_id UUID NOT NULL REFERENCES public.integrations(id) ON DELETE RESTRICT,
    external_id TEXT NOT NULL,
    post_id TEXT REFERENCES public.posts(id) ON DELETE SET NULL,
    source TEXT NOT NULL
        CHECK (source IN ('openquok', 'native')),
    media_kind TEXT NOT NULL
        CHECK (media_kind IN ('video', 'text', 'image')),
    platform TEXT NOT NULL
        CHECK (platform IN ('x', 'facebook', 'instagram', 'threads', 'tiktok', 'youtube')),
    title TEXT,
    caption TEXT,
    post_url TEXT NOT NULL,
    preview_storage_key TEXT,
    published_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_posts_integration_external UNIQUE (integration_id, external_id)
);

COMMENT ON TABLE public.launch_showcase_posts IS
    'One platform post in a showcase group; optional FK to public.posts for scheduler and calendar continuity.';
COMMENT ON COLUMN public.launch_showcase_posts.post_id IS
    'Links native or OpenQuok scheduler rows in public.posts when present.';
COMMENT ON COLUMN public.launch_showcase_posts.preview_storage_key IS
    'Stable object-store key for a compressed post preview image copied at ingest; video posts use a thumbnail frame only.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_metric_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    showcase_post_id UUID NOT NULL REFERENCES public.launch_showcase_posts(id) ON DELETE CASCADE,
    snapshot_date DATE NOT NULL,
    view_count BIGINT,
    like_count BIGINT,
    comment_count BIGINT,
    share_count BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_metric_snapshots_post_day
        UNIQUE (showcase_post_id, snapshot_date)
);

COMMENT ON TABLE public.launch_showcase_metric_snapshots IS
    'At most one counter row per showcase post per calendar day (import + daily refresh).';

CREATE TABLE IF NOT EXISTS public.launch_showcase_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_group_id UUID NOT NULL REFERENCES public.launch_showcase_post_groups(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    author_product_profile_id UUID REFERENCES public.auto_launch_product_profiles(id) ON DELETE SET NULL,
    prompt_key TEXT NOT NULL DEFAULT 'why_working',
    question_text TEXT NOT NULL DEFAULT 'Why is this working?',
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT launch_showcase_notes_prompt_key_check
        CHECK (prompt_key IN (
            'why_working',
            'why_viral',
            'ai_slop',
            'commercial_sells',
            'audience_fit',
            'steal_vs_avoid',
            'hook_payoff',
            'custom'
        ))
);

COMMENT ON TABLE public.launch_showcase_notes IS
    'Community note on a chart post group; author may represent a business profile.';
COMMENT ON COLUMN public.launch_showcase_notes.prompt_key IS
    'Preset community-note question id (why_working, custom, etc.); validated at insert.';
COMMENT ON COLUMN public.launch_showcase_notes.question_text IS
    'Question shown above the note body; preset label or member-supplied text when prompt_key is custom.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_note_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    note_id UUID NOT NULL REFERENCES public.launch_showcase_notes(id) ON DELETE CASCADE,
    rater_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    rating TEXT NOT NULL
        CHECK (rating IN ('not_helpful', 'somewhat_helpful', 'helpful')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_note_ratings_rater UNIQUE (note_id, rater_user_id)
);

COMMENT ON TABLE public.launch_showcase_note_ratings IS
    'One rating per user per note: helpful (+1), somewhat (0), not helpful (-1) in chart logic.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_follows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    entry_id UUID NOT NULL REFERENCES public.launch_showcase_entries(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_follows_user_entry UNIQUE (user_id, entry_id)
);

COMMENT ON TABLE public.launch_showcase_follows IS
    'User follows a published business listing on the social chart (optional; not required for launch submit gate).';

CREATE TABLE IF NOT EXISTS public.launch_showcase_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_hash TEXT NOT NULL,
    product_profile_id UUID REFERENCES public.auto_launch_product_profiles(id) ON DELETE SET NULL,
    prefill JSONB NOT NULL DEFAULT '{}'::jsonb,
    claimed_by_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    claimed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_claims_token_hash UNIQUE (token_hash)
);

COMMENT ON TABLE public.launch_showcase_claims IS
    'Outreach claim links with hashed token; public route uses id, verification uses token_hash server-side.';

-- ---------------------------
-- Product reviews (public product page)
-- ---------------------------

CREATE TABLE IF NOT EXISTS public.launch_showcase_product_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id UUID NOT NULL REFERENCES public.launch_showcase_entries(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    body TEXT,
    is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
    report_count INTEGER NOT NULL DEFAULT 0 CHECK (report_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_product_reviews_author_entry UNIQUE (entry_id, author_user_id)
);

COMMENT ON TABLE public.launch_showcase_product_reviews IS
    'Star ratings and optional written reviews on a public chart product page (one row per reviewer per listing).';
COMMENT ON COLUMN public.launch_showcase_product_reviews.body IS
    'Optional review text; empty means a star-only rating.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_product_review_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.launch_showcase_product_reviews(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_product_review_replies_review UNIQUE (review_id),
    CONSTRAINT launch_showcase_product_review_replies_body_len CHECK (char_length(trim(body)) >= 1)
);

COMMENT ON TABLE public.launch_showcase_product_review_replies IS
    'Single public reply from the listing workspace (maker) on a product review.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_product_review_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.launch_showcase_product_reviews(id) ON DELETE CASCADE,
    reporter_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_product_review_reports UNIQUE (review_id, reporter_user_id)
);

COMMENT ON TABLE public.launch_showcase_product_review_reports IS
    'Abuse reports from signed-in users; duplicate reports per user per review are blocked.';

-- ---------------------------
-- END OF FILE
-- ---------------------------

COMMIT;