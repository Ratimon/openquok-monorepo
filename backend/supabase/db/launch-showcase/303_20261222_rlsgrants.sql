-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261222
-- MODULE SCOPE: Row Level Security and Grants
-- ---------------------------

BEGIN;

GRANT SELECT ON public.launch_showcase_product_updates TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.launch_showcase_product_updates TO service_role;

GRANT SELECT ON public.launch_showcase_product_update_likes TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.launch_showcase_product_update_likes TO service_role;
GRANT INSERT, DELETE ON public.launch_showcase_product_update_likes TO authenticated;

GRANT SELECT ON public.launch_showcase_product_update_comments TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.launch_showcase_product_update_comments TO service_role;
GRANT INSERT, UPDATE ON public.launch_showcase_product_update_comments TO authenticated;

GRANT SELECT ON public.launch_showcase_product_update_comment_likes TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.launch_showcase_product_update_comment_likes TO service_role;
GRANT INSERT, DELETE ON public.launch_showcase_product_update_comment_likes TO authenticated;

ALTER TABLE public.launch_showcase_product_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_product_update_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_product_update_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_product_update_comment_likes ENABLE ROW LEVEL SECURITY;

-- ---------------------------
-- Product updates
-- ---------------------------

DROP POLICY IF EXISTS "Everyone can view launch showcase product updates on approved entries"
    ON public.launch_showcase_product_updates;
CREATE POLICY "Everyone can view launch showcase product updates on approved entries"
ON public.launch_showcase_product_updates
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    deleted_at IS NULL
    AND EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        WHERE e.id = launch_showcase_product_updates.entry_id
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Workspace members can insert launch showcase product updates"
    ON public.launch_showcase_product_updates;
CREATE POLICY "Workspace members can insert launch showcase product updates"
ON public.launch_showcase_product_updates
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE e.id = launch_showcase_product_updates.entry_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Authors and workspace members can update launch showcase product updates"
    ON public.launch_showcase_product_updates;
CREATE POLICY "Authors and workspace members can update launch showcase product updates"
ON public.launch_showcase_product_updates
AS PERMISSIVE FOR UPDATE TO authenticated
USING (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    OR EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE e.id = launch_showcase_product_updates.entry_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
)
WITH CHECK (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    OR EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE e.id = launch_showcase_product_updates.entry_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Service role manages launch showcase product updates"
    ON public.launch_showcase_product_updates;
CREATE POLICY "Service role manages launch showcase product updates"
ON public.launch_showcase_product_updates
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

-- ---------------------------
-- Product update likes
-- ---------------------------

DROP POLICY IF EXISTS "Everyone can view launch showcase product update likes"
    ON public.launch_showcase_product_update_likes;
CREATE POLICY "Everyone can view launch showcase product update likes"
ON public.launch_showcase_product_update_likes
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_product_updates u
        JOIN public.launch_showcase_entries e ON e.id = u.entry_id
        WHERE u.id = launch_showcase_product_update_likes.update_id
          AND u.deleted_at IS NULL
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Users can like launch showcase product updates"
    ON public.launch_showcase_product_update_likes;
CREATE POLICY "Users can like launch showcase product updates"
ON public.launch_showcase_product_update_likes
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
    user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.launch_showcase_product_updates u
        JOIN public.launch_showcase_entries e ON e.id = u.entry_id
        WHERE u.id = launch_showcase_product_update_likes.update_id
          AND u.deleted_at IS NULL
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Users can unlike launch showcase product updates"
    ON public.launch_showcase_product_update_likes;
CREATE POLICY "Users can unlike launch showcase product updates"
ON public.launch_showcase_product_update_likes
AS PERMISSIVE FOR DELETE TO authenticated
USING (
    user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
);

DROP POLICY IF EXISTS "Service role manages launch showcase product update likes"
    ON public.launch_showcase_product_update_likes;
CREATE POLICY "Service role manages launch showcase product update likes"
ON public.launch_showcase_product_update_likes
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

-- ---------------------------
-- Product update comments
-- ---------------------------

DROP POLICY IF EXISTS "Everyone can view launch showcase product update comments"
    ON public.launch_showcase_product_update_comments;
CREATE POLICY "Everyone can view launch showcase product update comments"
ON public.launch_showcase_product_update_comments
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    deleted_at IS NULL
    AND EXISTS (
        SELECT 1 FROM public.launch_showcase_product_updates u
        JOIN public.launch_showcase_entries e ON e.id = u.entry_id
        WHERE u.id = launch_showcase_product_update_comments.update_id
          AND u.deleted_at IS NULL
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Authenticated users can comment on launch showcase product updates"
    ON public.launch_showcase_product_update_comments;
CREATE POLICY "Authenticated users can comment on launch showcase product updates"
ON public.launch_showcase_product_update_comments
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.launch_showcase_product_updates u
        JOIN public.launch_showcase_entries e ON e.id = u.entry_id
        WHERE u.id = launch_showcase_product_update_comments.update_id
          AND u.deleted_at IS NULL
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Authors and workspace members can update launch showcase product update comments"
    ON public.launch_showcase_product_update_comments;
CREATE POLICY "Authors and workspace members can update launch showcase product update comments"
ON public.launch_showcase_product_update_comments
AS PERMISSIVE FOR UPDATE TO authenticated
USING (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    OR EXISTS (
        SELECT 1 FROM public.launch_showcase_product_updates u
        JOIN public.launch_showcase_entries e ON e.id = u.entry_id
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users usr ON usr.id = uo.user_id
        WHERE u.id = launch_showcase_product_update_comments.update_id
          AND usr.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
)
WITH CHECK (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    OR EXISTS (
        SELECT 1 FROM public.launch_showcase_product_updates u
        JOIN public.launch_showcase_entries e ON e.id = u.entry_id
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users usr ON usr.id = uo.user_id
        WHERE u.id = launch_showcase_product_update_comments.update_id
          AND usr.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Service role manages launch showcase product update comments"
    ON public.launch_showcase_product_update_comments;
CREATE POLICY "Service role manages launch showcase product update comments"
ON public.launch_showcase_product_update_comments
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

-- ---------------------------
-- Product update comment likes
-- ---------------------------

DROP POLICY IF EXISTS "Everyone can view launch showcase product update comment likes"
    ON public.launch_showcase_product_update_comment_likes;
CREATE POLICY "Everyone can view launch showcase product update comment likes"
ON public.launch_showcase_product_update_comment_likes
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_product_update_comments c
        JOIN public.launch_showcase_product_updates u ON u.id = c.update_id
        JOIN public.launch_showcase_entries e ON e.id = u.entry_id
        WHERE c.id = launch_showcase_product_update_comment_likes.comment_id
          AND c.deleted_at IS NULL
          AND u.deleted_at IS NULL
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Users can like launch showcase product update comments"
    ON public.launch_showcase_product_update_comment_likes;
CREATE POLICY "Users can like launch showcase product update comments"
ON public.launch_showcase_product_update_comment_likes
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
    user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.launch_showcase_product_update_comments c
        JOIN public.launch_showcase_product_updates u ON u.id = c.update_id
        JOIN public.launch_showcase_entries e ON e.id = u.entry_id
        WHERE c.id = launch_showcase_product_update_comment_likes.comment_id
          AND c.deleted_at IS NULL
          AND u.deleted_at IS NULL
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Users can unlike launch showcase product update comments"
    ON public.launch_showcase_product_update_comment_likes;
CREATE POLICY "Users can unlike launch showcase product update comments"
ON public.launch_showcase_product_update_comment_likes
AS PERMISSIVE FOR DELETE TO authenticated
USING (
    user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
);

DROP POLICY IF EXISTS "Service role manages launch showcase product update comment likes"
    ON public.launch_showcase_product_update_comment_likes;
CREATE POLICY "Service role manages launch showcase product update comment likes"
ON public.launch_showcase_product_update_comment_likes
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

-- ---------------------------
-- END OF FILE
-- ---------------------------

COMMIT;