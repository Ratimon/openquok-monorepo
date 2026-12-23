-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261222
-- MODULE SCOPE: Functions (local dev — sample product update on chart demo listing)
-- ---------------------------

BEGIN;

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

REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_product_update(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_product_update(uuid) TO service_role;

COMMIT;