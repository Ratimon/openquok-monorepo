-- Local Supabase only (see backend/supabase/config.toml [db.seed]).
-- Runs after migrations on `supabase db reset` — not applied to remote/production pushes.

BEGIN;

-- Stable chart-demo org id: e2e04100-0000-4000-8000-000000000001 (also in bootstrap_local_dev_user.mjs).

INSERT INTO public.module_configs (module_name, config)
VALUES (
    'auto_launch',
    jsonb_build_object(
        'SEED_OPENQUOK_BUSINESS_PROFILE_ON_ORG_CREATE',
        TRUE,
        'SEED_CHART_DEMO_LISTING_ON_LOCAL',
        TRUE
    )
)
ON CONFLICT (module_name) DO UPDATE
SET config = public.module_configs.config || EXCLUDED.config,
    updated_at = NOW();

DO $$
DECLARE
    v_org_id uuid := 'e2e04100-0000-4000-8000-000000000001'::uuid;
    v_entry_id uuid;
BEGIN
    INSERT INTO public.organizations (id, name, description)
    VALUES (
        v_org_id,
        'OpenQuok chart demo workspace',
        'Local dev chart demo listing (community-note submit gate)'
    )
    ON CONFLICT (id) DO UPDATE
    SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        updated_at = NOW();

    IF public.launch_showcase_dev_chart_demo_seed_enabled() THEN
        v_entry_id := public.launch_showcase_ensure_dev_chart_demo_listing(v_org_id);
        IF v_entry_id IS NULL THEN
            RAISE WARNING 'local seed: chart demo listing RPC returned NULL for org %', v_org_id;
        END IF;
        PERFORM public.launch_showcase_ensure_dev_submit_smoke_catalog(v_org_id);
    END IF;

    IF NOT public.auto_launch_dev_openquok_profile_seed_enabled() THEN
        RETURN;
    END IF;

    FOR v_org_id IN
        SELECT o.id
        FROM public.organizations AS o
    LOOP
        PERFORM public.auto_launch_ensure_openquok_business_profile(v_org_id);
    END LOOP;
END;
$$;

COMMIT;