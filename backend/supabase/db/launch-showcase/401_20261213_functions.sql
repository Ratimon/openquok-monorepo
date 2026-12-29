-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261213
-- MODULE SCOPE: Functions
-- ---------------------------
-- updated_at trigger helper and table triggers; product-update comment validation (tables in 103).
-- Chart RPC in 402; catalog in 403; local dev seed in 404–405.

BEGIN;

CREATE OR REPLACE FUNCTION public.update_launch_showcase_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.update_launch_showcase_updated_at_column() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_launch_showcase_updated_at_column() FROM anon, authenticated;

DROP TRIGGER IF EXISTS update_launch_showcase_organization_entitlements_updated_at
    ON public.launch_showcase_organization_entitlements;
CREATE TRIGGER update_launch_showcase_organization_entitlements_updated_at
    BEFORE UPDATE ON public.launch_showcase_organization_entitlements
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

DROP TRIGGER IF EXISTS update_launch_showcase_entries_updated_at ON public.launch_showcase_entries;
CREATE TRIGGER update_launch_showcase_entries_updated_at
    BEFORE UPDATE ON public.launch_showcase_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

DROP TRIGGER IF EXISTS update_launch_showcase_post_groups_updated_at
    ON public.launch_showcase_post_groups;
CREATE TRIGGER update_launch_showcase_post_groups_updated_at
    BEFORE UPDATE ON public.launch_showcase_post_groups
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

DROP TRIGGER IF EXISTS update_launch_showcase_posts_updated_at ON public.launch_showcase_posts;
CREATE TRIGGER update_launch_showcase_posts_updated_at
    BEFORE UPDATE ON public.launch_showcase_posts
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

DROP TRIGGER IF EXISTS update_launch_showcase_notes_updated_at ON public.launch_showcase_notes;
CREATE TRIGGER update_launch_showcase_notes_updated_at
    BEFORE UPDATE ON public.launch_showcase_notes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

-- Product reviews (tables in 102_tables)
DROP TRIGGER IF EXISTS update_launch_showcase_product_reviews_updated_at
    ON public.launch_showcase_product_reviews;
CREATE TRIGGER update_launch_showcase_product_reviews_updated_at
    BEFORE UPDATE ON public.launch_showcase_product_reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

DROP TRIGGER IF EXISTS update_launch_showcase_product_review_replies_updated_at
    ON public.launch_showcase_product_review_replies;
CREATE TRIGGER update_launch_showcase_product_review_replies_updated_at
    BEFORE UPDATE ON public.launch_showcase_product_review_replies
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

-- Product updates (tables in 103_tables)
CREATE OR REPLACE FUNCTION public.validate_launch_showcase_product_update_comment_parent()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.parent_comment_id IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1
            FROM public.launch_showcase_product_update_comments p
            WHERE p.id = NEW.parent_comment_id
              AND p.update_id = NEW.update_id
              AND p.parent_comment_id IS NULL
              AND p.deleted_at IS NULL
        ) THEN
            RAISE EXCEPTION
                'parent_comment_id must reference a top-level comment on the same product update';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_launch_showcase_product_update_comment_parent() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.validate_launch_showcase_product_update_comment_parent() FROM anon, authenticated;

DROP TRIGGER IF EXISTS validate_launch_showcase_product_update_comment_parent
    ON public.launch_showcase_product_update_comments;
CREATE TRIGGER validate_launch_showcase_product_update_comment_parent
    BEFORE INSERT OR UPDATE OF parent_comment_id, update_id
    ON public.launch_showcase_product_update_comments
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_launch_showcase_product_update_comment_parent();

DROP TRIGGER IF EXISTS update_launch_showcase_product_updates_updated_at
    ON public.launch_showcase_product_updates;
CREATE TRIGGER update_launch_showcase_product_updates_updated_at
    BEFORE UPDATE ON public.launch_showcase_product_updates
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

DROP TRIGGER IF EXISTS update_launch_showcase_product_update_comments_updated_at
    ON public.launch_showcase_product_update_comments;
CREATE TRIGGER update_launch_showcase_product_update_comments_updated_at
    BEFORE UPDATE ON public.launch_showcase_product_update_comments
    FOR EACH ROW
    EXECUTE FUNCTION public.update_launch_showcase_updated_at_column();

COMMIT;