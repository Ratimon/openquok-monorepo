-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261213
-- MODULE SCOPE: Functions
-- ---------------------------
-- updated_at trigger helper and table triggers (chart RPC lives in 402_functions_chart).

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

COMMIT;