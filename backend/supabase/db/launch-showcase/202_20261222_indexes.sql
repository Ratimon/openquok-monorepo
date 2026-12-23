-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261222
-- MODULE SCOPE: Indexes
-- ---------------------------

BEGIN;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_product_updates_entry_created
    ON public.launch_showcase_product_updates (entry_id, created_at DESC)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_product_update_likes_update
    ON public.launch_showcase_product_update_likes (update_id);

CREATE INDEX IF NOT EXISTS idx_launch_showcase_product_update_comments_update_created
    ON public.launch_showcase_product_update_comments (update_id, created_at ASC)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_product_update_comments_parent
    ON public.launch_showcase_product_update_comments (parent_comment_id)
    WHERE parent_comment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_launch_showcase_product_update_comment_likes_comment
    ON public.launch_showcase_product_update_comment_likes (comment_id);

-- ---------------------------
-- END OF FILE
-- ---------------------------

COMMIT;