-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261222
-- MODULE SCOPE: Tables
-- ---------------------------

BEGIN;

-- ---------------------------
-- Product updates (public product page feed)
-- ---------------------------

CREATE TABLE IF NOT EXISTS public.launch_showcase_product_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id UUID NOT NULL REFERENCES public.launch_showcase_entries(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT,
    body TEXT NOT NULL,
    metrics_snapshot JSONB,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT launch_showcase_product_updates_title_len CHECK (
        title IS NULL OR char_length(trim(title)) <= 200
    ),
    CONSTRAINT launch_showcase_product_updates_body_len CHECK (
        char_length(trim(body)) >= 1 AND char_length(body) <= 20000
    )
);

COMMENT ON TABLE public.launch_showcase_product_updates IS
    'Maker posts on a chart product page (timeline feed); distinct from chart_changelog on the overview tab.';
COMMENT ON COLUMN public.launch_showcase_product_updates.title IS
    'Optional headline for the update; omitted or blank means body-only post.';
COMMENT ON COLUMN public.launch_showcase_product_updates.body IS
    'Required update text (markdown/plain at the application layer).';
COMMENT ON COLUMN public.launch_showcase_product_updates.metrics_snapshot IS
    'Optional counters captured at publish time (e.g. followerCount, reviewCount, averageRating).';
COMMENT ON COLUMN public.launch_showcase_product_updates.deleted_at IS
    'Soft-delete; hidden from public read while preserving aggregate counts where applicable.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_product_update_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    update_id UUID NOT NULL REFERENCES public.launch_showcase_product_updates(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_product_update_likes UNIQUE (update_id, user_id)
);

COMMENT ON TABLE public.launch_showcase_product_update_likes IS
    'One like per signed-in user per product update.';

CREATE TABLE IF NOT EXISTS public.launch_showcase_product_update_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    update_id UUID NOT NULL REFERENCES public.launch_showcase_product_updates(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    parent_comment_id UUID REFERENCES public.launch_showcase_product_update_comments(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT launch_showcase_product_update_comments_body_len CHECK (
        char_length(trim(body)) >= 1 AND char_length(body) <= 20000
    )
);

COMMENT ON TABLE public.launch_showcase_product_update_comments IS
    'Threaded comments on a product update (top-level row or one-level reply via parent_comment_id).';
COMMENT ON COLUMN public.launch_showcase_product_update_comments.parent_comment_id IS
    'When set, must reference a top-level comment on the same update (enforced by trigger).';

CREATE TABLE IF NOT EXISTS public.launch_showcase_product_update_comment_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    comment_id UUID NOT NULL REFERENCES public.launch_showcase_product_update_comments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_launch_showcase_product_update_comment_likes UNIQUE (comment_id, user_id)
);

COMMENT ON TABLE public.launch_showcase_product_update_comment_likes IS
    'One like per signed-in user per comment on a product update.';

-- ---------------------------
-- END OF FILE
-- ---------------------------

COMMIT;