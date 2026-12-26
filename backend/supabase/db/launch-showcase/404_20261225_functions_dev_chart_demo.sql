-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261225
-- MODULE SCOPE: Functions (local dev — chart demo listing, notes, product update for submit gate)
-- ---------------------------

BEGIN;

CREATE OR REPLACE FUNCTION public.launch_showcase_dev_chart_demo_seed_enabled()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(
        (
            SELECT (mc.config ->> 'SEED_CHART_DEMO_LISTING_ON_LOCAL')::boolean
            FROM public.module_configs AS mc
            WHERE mc.module_name = 'auto_launch'
        ),
        FALSE
    );
$$;

COMMENT ON FUNCTION public.launch_showcase_dev_chart_demo_seed_enabled() IS
    'When true (module_configs.auto_launch), local bootstrap can seed an approved chart listing for community-note submit gate testing.';

CREATE OR REPLACE FUNCTION public.launch_showcase_ensure_dev_chart_demo_listing(p_organization_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
    v_profile_id uuid;
    v_entry_id uuid;
    v_group_id uuid;
    v_post_id uuid;
    v_integration_id uuid;
    v_customer_id uuid;
    v_demo_slug text := 'openquok-chart-demo';
    v_external_id text := 'local-dev-chart-demo-post';
    v_post_url text := 'https://www.youtube.com/watch?v=iKNimZ9FBu8';
BEGIN
    IF NOT public.launch_showcase_dev_chart_demo_seed_enabled() THEN
        RETURN NULL;
    END IF;

    IF p_organization_id IS NULL THEN
        RETURN NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.organizations AS o WHERE o.id = p_organization_id) THEN
        RETURN NULL;
    END IF;

    v_profile_id := public.auto_launch_ensure_openquok_business_profile(p_organization_id);
    IF v_profile_id IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT e.id
    INTO v_entry_id
    FROM public.launch_showcase_entries AS e
    WHERE e.organization_id = p_organization_id
      AND e.slug = v_demo_slug
    LIMIT 1;

    IF v_entry_id IS NULL THEN
        INSERT INTO public.launch_showcase_entries (
            organization_id,
            product_profile_id,
            slug,
            status,
            launch_sku,
            approved_at,
            submit_gate_waived
        )
        VALUES (
            p_organization_id,
            v_profile_id,
            v_demo_slug,
            'approved',
            'free',
            NOW(),
            FALSE
        )
        RETURNING id INTO v_entry_id;
    ELSE
        UPDATE public.launch_showcase_entries AS e
        SET
            status = 'approved',
            approved_at = COALESCE(e.approved_at, NOW()),
            updated_at = NOW()
        WHERE e.id = v_entry_id;
    END IF;

    SELECT ic.id
    INTO v_customer_id
    FROM public.integration_customers AS ic
    WHERE ic.organization_id = p_organization_id
    ORDER BY ic.created_at ASC
    LIMIT 1;

    IF v_customer_id IS NULL THEN
        INSERT INTO public.integration_customers (organization_id, name, created_at, updated_at)
        VALUES (p_organization_id, 'Chart demo channels', NOW(), NOW())
        RETURNING id INTO v_customer_id;
    END IF;

    SELECT i.id
    INTO v_integration_id
    FROM public.integrations AS i
    WHERE i.organization_id = p_organization_id
      AND i.internal_id = 'chart-demo-youtube'
      AND i.deleted_at IS NULL
    LIMIT 1;

    IF v_integration_id IS NULL THEN
        INSERT INTO public.integrations (
            organization_id,
            internal_id,
            name,
            provider_identifier,
            type,
            token,
            customer_id
        )
        VALUES (
            p_organization_id,
            'chart-demo-youtube',
            'Chart demo YouTube',
            'youtube',
            'social',
            'local-dev-chart-demo',
            v_customer_id
        )
        RETURNING id INTO v_integration_id;
    END IF;

    SELECT g.id
    INTO v_group_id
    FROM public.launch_showcase_post_groups AS g
    WHERE g.entry_id = v_entry_id
    ORDER BY g.created_at ASC
    LIMIT 1;

    IF v_group_id IS NULL THEN
        INSERT INTO public.launch_showcase_post_groups (entry_id, on_chart, published_at)
        VALUES (v_entry_id, TRUE, NOW() - INTERVAL '2 days')
        RETURNING id INTO v_group_id;
    END IF;

    SELECT sp.id
    INTO v_post_id
    FROM public.launch_showcase_posts AS sp
    WHERE sp.post_group_id = v_group_id
    LIMIT 1;

    IF v_post_id IS NULL THEN
        INSERT INTO public.launch_showcase_posts (
            post_group_id,
            integration_id,
            external_id,
            source,
            media_kind,
            platform,
            title,
            caption,
            post_url,
            published_at
        )
        VALUES (
            v_group_id,
            v_integration_id,
            v_external_id,
            'native',
            'video',
            'youtube',
            'OpenQuok launch video',
            'Exemplar chart post for local dev community-note submit gate testing.',
            v_post_url,
            NOW() - INTERVAL '2 days'
        )
        RETURNING id INTO v_post_id;
    END IF;

    INSERT INTO public.launch_showcase_metric_snapshots (
        showcase_post_id,
        snapshot_date,
        view_count,
        like_count,
        comment_count,
        share_count
    )
    VALUES (v_post_id, CURRENT_DATE, 4200, 120, 18, 6)
    ON CONFLICT ON CONSTRAINT uq_launch_showcase_metric_snapshots_post_day DO UPDATE
    SET
        view_count = EXCLUDED.view_count,
        like_count = EXCLUDED.like_count,
        comment_count = EXCLUDED.comment_count,
        share_count = EXCLUDED.share_count;

    RETURN v_entry_id;
END;
$fn$;

COMMENT ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_listing(uuid) IS
    'Idempotently seeds an approved /products/openquok-chart-demo row with one showcased post when local chart demo seeding is enabled.';

CREATE OR REPLACE FUNCTION public.launch_showcase_ensure_dev_chart_demo_owner_note(p_author_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
    v_group_id uuid;
    v_note_id uuid;
    v_body text :=
        'Local dev seed note from the primary dev account. Sign in as member@openquok.local (test member workspace) and rate this note on /submit/new or /products/openquok-chart-demo to satisfy the submit gate.';
BEGIN
    IF NOT public.launch_showcase_dev_chart_demo_seed_enabled() THEN
        RETURN NULL;
    END IF;

    IF p_author_user_id IS NULL THEN
        RETURN NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.users AS u WHERE u.id = p_author_user_id) THEN
        RETURN NULL;
    END IF;

    SELECT g.id
    INTO v_group_id
    FROM public.launch_showcase_entries AS e
    INNER JOIN public.launch_showcase_post_groups AS g ON g.entry_id = e.id
    WHERE e.slug = 'openquok-chart-demo'
      AND e.status = 'approved'
    ORDER BY g.created_at ASC
    LIMIT 1;

    IF v_group_id IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT n.id
    INTO v_note_id
    FROM public.launch_showcase_notes AS n
    WHERE n.post_group_id = v_group_id
      AND n.author_user_id = p_author_user_id
      AND n.prompt_key = 'why_viral';

    IF v_note_id IS NOT NULL THEN
        UPDATE public.launch_showcase_notes AS n
        SET
            body = v_body,
            question_text = 'Why did this go viral or stall?',
            updated_at = NOW()
        WHERE n.id = v_note_id;
        RETURN v_note_id;
    END IF;

    INSERT INTO public.launch_showcase_notes (
        post_group_id,
        author_user_id,
        author_product_profile_id,
        prompt_key,
        question_text,
        body
    )
    VALUES (
        v_group_id,
        p_author_user_id,
        NULL,
        'why_viral',
        'Why did this go viral or stall?',
        v_body
    )
    RETURNING id INTO v_note_id;

    RETURN v_note_id;
END;
$fn$;

COMMENT ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_owner_note(uuid) IS
    'Idempotently seeds a dev-authored community note on /products/openquok-chart-demo so the test member can rate a peer note for local submit-gate smoke tests.';

CREATE OR REPLACE FUNCTION public.launch_showcase_ensure_dev_chart_demo_peer_note(p_author_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
    v_group_id uuid;
    v_note_id uuid;
    v_body text :=
        'Local dev seed note from the test member account. Authors cannot rate their own notes; post qualifying notes on other org launches for submit-gate credit.';
BEGIN
    IF NOT public.launch_showcase_dev_chart_demo_seed_enabled() THEN
        RETURN NULL;
    END IF;

    IF p_author_user_id IS NULL THEN
        RETURN NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.users AS u WHERE u.id = p_author_user_id) THEN
        RETURN NULL;
    END IF;

    SELECT g.id
    INTO v_group_id
    FROM public.launch_showcase_entries AS e
    INNER JOIN public.launch_showcase_post_groups AS g ON g.entry_id = e.id
    WHERE e.slug = 'openquok-chart-demo'
      AND e.status = 'approved'
    ORDER BY g.created_at ASC
    LIMIT 1;

    IF v_group_id IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT n.id
    INTO v_note_id
    FROM public.launch_showcase_notes AS n
    WHERE n.post_group_id = v_group_id
      AND n.author_user_id = p_author_user_id
    LIMIT 1;

    IF v_note_id IS NOT NULL THEN
        UPDATE public.launch_showcase_notes AS n
        SET body = v_body, updated_at = NOW()
        WHERE n.id = v_note_id;
        RETURN v_note_id;
    END IF;

    INSERT INTO public.launch_showcase_notes (
        post_group_id,
        author_user_id,
        author_product_profile_id,
        prompt_key,
        question_text,
        body
    )
    VALUES (
        v_group_id,
        p_author_user_id,
        NULL,
        'why_working',
        'Why is this working?',
        v_body
    )
    RETURNING id INTO v_note_id;

    RETURN v_note_id;
END;
$fn$;

COMMENT ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_peer_note(uuid) IS
    'Idempotently seeds a member-authored community note on /products/openquok-chart-demo for local visibility smoke tests (bootstrap uses member@openquok.local).';

CREATE OR REPLACE FUNCTION public.launch_showcase_ensure_dev_chart_demo_product_update(p_author_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
    v_entry_id uuid;
    v_update_id uuid;
    v_title text := 'Local dev sample update';
    v_body text :=
        'This is a seeded product update on /products/openquok-chart-demo. Workspace members compose real posts under Product updates in the owner manager; followers get an in-app bell notification (no email) when a new update ships.';
BEGIN
    IF NOT public.launch_showcase_dev_chart_demo_seed_enabled() THEN
        RETURN NULL;
    END IF;

    IF p_author_user_id IS NULL THEN
        RETURN NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.users AS u WHERE u.id = p_author_user_id) THEN
        RETURN NULL;
    END IF;

    SELECT e.id
    INTO v_entry_id
    FROM public.launch_showcase_entries AS e
    WHERE e.slug = 'openquok-chart-demo'
      AND e.status = 'approved'
    LIMIT 1;

    IF v_entry_id IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT u.id
    INTO v_update_id
    FROM public.launch_showcase_product_updates AS u
    WHERE u.entry_id = v_entry_id
      AND u.author_user_id = p_author_user_id
      AND u.deleted_at IS NULL
    ORDER BY u.created_at ASC
    LIMIT 1;

    IF v_update_id IS NOT NULL THEN
        RETURN v_update_id;
    END IF;

    INSERT INTO public.launch_showcase_product_updates (
        entry_id,
        author_user_id,
        title,
        body,
        metrics_snapshot
    )
    VALUES (
        v_entry_id,
        p_author_user_id,
        v_title,
        v_body,
        jsonb_build_object(
            'followerCount', 0,
            'reviewCount', 0,
            'averageRating', NULL
        )
    )
    RETURNING id INTO v_update_id;

    RETURN v_update_id;
END;
$fn$;

COMMENT ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_product_update(uuid) IS
    'Idempotently seeds one product update on /products/openquok-chart-demo when local chart demo seeding is enabled (author is p_author_user_id; bootstrap uses the primary dev listing owner).';

REVOKE ALL ON FUNCTION public.launch_showcase_dev_chart_demo_seed_enabled() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_listing(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_owner_note(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_peer_note(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_product_update(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.launch_showcase_dev_chart_demo_seed_enabled() TO service_role;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_listing(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_owner_note(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_peer_note(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_product_update(uuid) TO service_role;

COMMIT;