-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261222
-- MODULE SCOPE: Functions
-- ---------------------------

BEGIN;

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