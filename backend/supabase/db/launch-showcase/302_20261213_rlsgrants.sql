-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261213
-- MODULE SCOPE: Row Level Security and Grants
-- ---------------------------

BEGIN;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_organization_entitlements TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_organization_entitlements TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_entries TO service_role;
GRANT SELECT ON public.launch_showcase_entries TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_profile_integrations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_profile_integrations TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_post_groups TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_post_groups TO service_role;
GRANT SELECT ON public.launch_showcase_post_groups TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_posts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_posts TO service_role;
GRANT SELECT ON public.launch_showcase_posts TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_metric_snapshots TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_metric_snapshots TO service_role;
GRANT SELECT ON public.launch_showcase_metric_snapshots TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_notes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_notes TO service_role;
GRANT SELECT ON public.launch_showcase_notes TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_note_ratings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_note_ratings TO service_role;
GRANT SELECT ON public.launch_showcase_note_ratings TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_follows TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_follows TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_showcase_claims TO service_role;

GRANT SELECT ON public.launch_showcase_product_reviews TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.launch_showcase_product_reviews TO service_role;

GRANT SELECT ON public.launch_showcase_product_review_replies TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.launch_showcase_product_review_replies TO service_role;

GRANT SELECT, INSERT ON public.launch_showcase_product_review_reports TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.launch_showcase_product_review_reports TO service_role;

ALTER TABLE public.launch_showcase_organization_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_profile_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_post_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_metric_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_note_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_product_review_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_showcase_product_review_reports ENABLE ROW LEVEL SECURITY;

-- ---------------------------
-- Organization entitlements (workspace members read; writes via backend)
-- ---------------------------

DROP POLICY IF EXISTS "Members can view launch showcase entitlements"
    ON public.launch_showcase_organization_entitlements;
CREATE POLICY "Members can view launch showcase entitlements"
ON public.launch_showcase_organization_entitlements
AS PERMISSIVE FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_organizations uo
        JOIN public.users u ON u.id = uo.user_id
        WHERE uo.organization_id = launch_showcase_organization_entitlements.organization_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Service role manages launch showcase entitlements"
    ON public.launch_showcase_organization_entitlements;
CREATE POLICY "Service role manages launch showcase entitlements"
ON public.launch_showcase_organization_entitlements
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

-- ---------------------------
-- Entries
-- ---------------------------

DROP POLICY IF EXISTS "Everyone can view approved launch showcase entries"
    ON public.launch_showcase_entries;
CREATE POLICY "Everyone can view approved launch showcase entries"
ON public.launch_showcase_entries
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (status = 'approved');

DROP POLICY IF EXISTS "Members can view their launch showcase entries"
    ON public.launch_showcase_entries;
CREATE POLICY "Members can view their launch showcase entries"
ON public.launch_showcase_entries
AS PERMISSIVE FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_organizations uo
        JOIN public.users u ON u.id = uo.user_id
        WHERE uo.organization_id = launch_showcase_entries.organization_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Members can insert launch showcase entries"
    ON public.launch_showcase_entries;
CREATE POLICY "Members can insert launch showcase entries"
ON public.launch_showcase_entries
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.user_organizations uo
        JOIN public.users u ON u.id = uo.user_id
        WHERE uo.organization_id = launch_showcase_entries.organization_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Members can update launch showcase entries"
    ON public.launch_showcase_entries;
CREATE POLICY "Members can update launch showcase entries"
ON public.launch_showcase_entries
AS PERMISSIVE FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_organizations uo
        JOIN public.users u ON u.id = uo.user_id
        WHERE uo.organization_id = launch_showcase_entries.organization_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.user_organizations uo
        JOIN public.users u ON u.id = uo.user_id
        WHERE uo.organization_id = launch_showcase_entries.organization_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Members can delete launch showcase entries"
    ON public.launch_showcase_entries;
CREATE POLICY "Members can delete launch showcase entries"
ON public.launch_showcase_entries
AS PERMISSIVE FOR DELETE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_organizations uo
        JOIN public.users u ON u.id = uo.user_id
        WHERE uo.organization_id = launch_showcase_entries.organization_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Super admin admins editors can manage launch showcase entries"
    ON public.launch_showcase_entries;
CREATE POLICY "Super admin admins editors can manage launch showcase entries"
ON public.launch_showcase_entries
AS PERMISSIVE FOR ALL TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR EXISTS (
        SELECT 1 FROM public.users u
        JOIN public.user_roles ur ON ur.user_id = u.id
        WHERE u.auth_id = auth.uid() AND ur.role IN ('admin', 'editor')
    )
)
WITH CHECK (
    public.is_super_admin(auth.uid())
    OR EXISTS (
        SELECT 1 FROM public.users u
        JOIN public.user_roles ur ON ur.user_id = u.id
        WHERE u.auth_id = auth.uid() AND ur.role IN ('admin', 'editor')
    )
);

-- ---------------------------
-- Profile integrations (via product profile workspace)
-- ---------------------------

DROP POLICY IF EXISTS "Members can manage launch showcase profile integrations"
    ON public.launch_showcase_profile_integrations;
CREATE POLICY "Members can manage launch showcase profile integrations"
ON public.launch_showcase_profile_integrations
AS PERMISSIVE FOR ALL TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.auto_launch_product_profiles p
        JOIN public.user_organizations uo ON uo.organization_id = p.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE p.id = launch_showcase_profile_integrations.product_profile_id
          AND p.deleted_at IS NULL
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.auto_launch_product_profiles p
        JOIN public.user_organizations uo ON uo.organization_id = p.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE p.id = launch_showcase_profile_integrations.product_profile_id
          AND p.deleted_at IS NULL
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Everyone can view launch showcase profile integrations for approved entries"
    ON public.launch_showcase_profile_integrations;
CREATE POLICY "Everyone can view launch showcase profile integrations for approved entries"
ON public.launch_showcase_profile_integrations
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        WHERE e.product_profile_id = launch_showcase_profile_integrations.product_profile_id
          AND e.status = 'approved'
    )
);

-- ---------------------------
-- Post groups + posts + snapshots (public when listing approved)
-- ---------------------------

DROP POLICY IF EXISTS "Everyone can view launch showcase post groups for approved entries"
    ON public.launch_showcase_post_groups;
CREATE POLICY "Everyone can view launch showcase post groups for approved entries"
ON public.launch_showcase_post_groups
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        WHERE e.id = launch_showcase_post_groups.entry_id
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Members can manage launch showcase post groups"
    ON public.launch_showcase_post_groups;
CREATE POLICY "Members can manage launch showcase post groups"
ON public.launch_showcase_post_groups
AS PERMISSIVE FOR ALL TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE e.id = launch_showcase_post_groups.entry_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE e.id = launch_showcase_post_groups.entry_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Everyone can view launch showcase posts for approved entries"
    ON public.launch_showcase_posts;
CREATE POLICY "Everyone can view launch showcase posts for approved entries"
ON public.launch_showcase_posts
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_post_groups g
        JOIN public.launch_showcase_entries e ON e.id = g.entry_id
        WHERE g.id = launch_showcase_posts.post_group_id
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Members can manage launch showcase posts"
    ON public.launch_showcase_posts;
CREATE POLICY "Members can manage launch showcase posts"
ON public.launch_showcase_posts
AS PERMISSIVE FOR ALL TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_post_groups g
        JOIN public.launch_showcase_entries e ON e.id = g.entry_id
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE g.id = launch_showcase_posts.post_group_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_post_groups g
        JOIN public.launch_showcase_entries e ON e.id = g.entry_id
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE g.id = launch_showcase_posts.post_group_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

DROP POLICY IF EXISTS "Everyone can view launch showcase metric snapshots for approved entries"
    ON public.launch_showcase_metric_snapshots;
CREATE POLICY "Everyone can view launch showcase metric snapshots for approved entries"
ON public.launch_showcase_metric_snapshots
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_posts sp
        JOIN public.launch_showcase_post_groups g ON g.id = sp.post_group_id
        JOIN public.launch_showcase_entries e ON e.id = g.entry_id
        WHERE sp.id = launch_showcase_metric_snapshots.showcase_post_id
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Members can manage launch showcase metric snapshots"
    ON public.launch_showcase_metric_snapshots;
CREATE POLICY "Members can manage launch showcase metric snapshots"
ON public.launch_showcase_metric_snapshots
AS PERMISSIVE FOR ALL TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_posts sp
        JOIN public.launch_showcase_post_groups g ON g.id = sp.post_group_id
        JOIN public.launch_showcase_entries e ON e.id = g.entry_id
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE sp.id = launch_showcase_metric_snapshots.showcase_post_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_posts sp
        JOIN public.launch_showcase_post_groups g ON g.id = sp.post_group_id
        JOIN public.launch_showcase_entries e ON e.id = g.entry_id
        JOIN public.user_organizations uo ON uo.organization_id = e.organization_id
        JOIN public.users u ON u.id = uo.user_id
        WHERE sp.id = launch_showcase_metric_snapshots.showcase_post_id
          AND u.auth_id = auth.uid()
          AND uo.disabled = FALSE
    )
);

-- ---------------------------
-- Notes and ratings
-- ---------------------------

DROP POLICY IF EXISTS "Everyone can view launch showcase notes for approved entries"
    ON public.launch_showcase_notes;
CREATE POLICY "Everyone can view launch showcase notes for approved entries"
ON public.launch_showcase_notes
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_post_groups g
        JOIN public.launch_showcase_entries e ON e.id = g.entry_id
        WHERE g.id = launch_showcase_notes.post_group_id
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Authenticated users can insert launch showcase notes"
    ON public.launch_showcase_notes;
CREATE POLICY "Authenticated users can insert launch showcase notes"
ON public.launch_showcase_notes
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
);

DROP POLICY IF EXISTS "Authors can update their launch showcase notes"
    ON public.launch_showcase_notes;
CREATE POLICY "Authors can update their launch showcase notes"
ON public.launch_showcase_notes
AS PERMISSIVE FOR UPDATE TO authenticated
USING (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
)
WITH CHECK (
    author_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
);

DROP POLICY IF EXISTS "Everyone can view launch showcase note ratings"
    ON public.launch_showcase_note_ratings;
CREATE POLICY "Everyone can view launch showcase note ratings"
ON public.launch_showcase_note_ratings
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Users can insert their launch showcase note ratings"
    ON public.launch_showcase_note_ratings;
CREATE POLICY "Users can insert their launch showcase note ratings"
ON public.launch_showcase_note_ratings
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
    rater_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can update their launch showcase note ratings"
    ON public.launch_showcase_note_ratings;
CREATE POLICY "Users can update their launch showcase note ratings"
ON public.launch_showcase_note_ratings
AS PERMISSIVE FOR UPDATE TO authenticated
USING (
    rater_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
)
WITH CHECK (
    rater_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
);

-- ---------------------------
-- Follows
-- ---------------------------

DROP POLICY IF EXISTS "Users can manage their launch showcase follows"
    ON public.launch_showcase_follows;
CREATE POLICY "Users can manage their launch showcase follows"
ON public.launch_showcase_follows
AS PERMISSIVE FOR ALL TO authenticated
USING (
    user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
)
WITH CHECK (
    user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
);

-- ---------------------------
-- Product reviews (public read; writes via backend)
-- ---------------------------

DROP POLICY IF EXISTS "Everyone can view visible launch showcase product reviews"
    ON public.launch_showcase_product_reviews;
CREATE POLICY "Everyone can view visible launch showcase product reviews"
ON public.launch_showcase_product_reviews
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    is_hidden = FALSE
    AND EXISTS (
        SELECT 1 FROM public.launch_showcase_entries e
        WHERE e.id = launch_showcase_product_reviews.entry_id
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Service role manages launch showcase product reviews"
    ON public.launch_showcase_product_reviews;
CREATE POLICY "Service role manages launch showcase product reviews"
ON public.launch_showcase_product_reviews
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Everyone can view launch showcase product review replies"
    ON public.launch_showcase_product_review_replies;
CREATE POLICY "Everyone can view launch showcase product review replies"
ON public.launch_showcase_product_review_replies
AS PERMISSIVE FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.launch_showcase_product_reviews r
        JOIN public.launch_showcase_entries e ON e.id = r.entry_id
        WHERE r.id = launch_showcase_product_review_replies.review_id
          AND r.is_hidden = FALSE
          AND e.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Service role manages launch showcase product review replies"
    ON public.launch_showcase_product_review_replies;
CREATE POLICY "Service role manages launch showcase product review replies"
ON public.launch_showcase_product_review_replies
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can report launch showcase product reviews"
    ON public.launch_showcase_product_review_reports;
CREATE POLICY "Users can report launch showcase product reviews"
ON public.launch_showcase_product_review_reports
AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
    reporter_user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
);

DROP POLICY IF EXISTS "Service role manages launch showcase product review reports"
    ON public.launch_showcase_product_review_reports;
CREATE POLICY "Service role manages launch showcase product review reports"
ON public.launch_showcase_product_review_reports
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

-- ---------------------------
-- Claims (backend only)
-- ---------------------------

DROP POLICY IF EXISTS "Service role manages launch showcase claims"
    ON public.launch_showcase_claims;
CREATE POLICY "Service role manages launch showcase claims"
ON public.launch_showcase_claims
AS PERMISSIVE FOR ALL TO service_role
USING (true) WITH CHECK (true);

-- ---------------------------
-- END OF FILE
-- ---------------------------

COMMIT;