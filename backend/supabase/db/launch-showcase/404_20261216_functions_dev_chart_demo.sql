-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261216
-- MODULE SCOPE: Functions (local dev — chart demo listing for submit gate)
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

REVOKE ALL ON FUNCTION public.launch_showcase_dev_chart_demo_seed_enabled() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_listing(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.launch_showcase_dev_chart_demo_seed_enabled() TO service_role;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_listing(uuid) TO service_role;

COMMIT;