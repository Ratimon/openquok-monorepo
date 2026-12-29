-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261229
-- MODULE SCOPE: Functions (local dev — extra approved listings, posts, owner notes for submit-gate smoke)
-- ---------------------------

BEGIN;

CREATE OR REPLACE FUNCTION public.launch_showcase_ensure_dev_submit_smoke_catalog(p_organization_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
    v_parent_profile_id uuid;
    v_profile_id uuid;
    v_customer_id uuid;
    v_entry_id uuid;
    v_integration_id uuid;
    v_group_id uuid;
    v_post_id uuid;
    v_seeded integer := 0;
    v_group_ord integer;
    v_rec record;
BEGIN
    IF NOT public.launch_showcase_dev_chart_demo_seed_enabled() THEN
        RETURN 0;
    END IF;

    IF p_organization_id IS NULL THEN
        RETURN 0;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.organizations AS o WHERE o.id = p_organization_id) THEN
        RETURN 0;
    END IF;

    v_parent_profile_id := public.auto_launch_ensure_openquok_business_profile(p_organization_id);
    IF v_parent_profile_id IS NULL THEN
        RETURN 0;
    END IF;

    SELECT ic.id
    INTO v_customer_id
    FROM public.integration_customers AS ic
    WHERE ic.organization_id = p_organization_id
    ORDER BY ic.created_at ASC
    LIMIT 1;

    IF v_customer_id IS NULL THEN
        INSERT INTO public.integration_customers (organization_id, name, created_at, updated_at)
        VALUES (p_organization_id, 'Submit smoke catalog channels', NOW(), NOW())
        RETURNING id INTO v_customer_id;
    END IF;

    FOR v_rec IN
        SELECT *
        FROM (
            VALUES
                (
                    'smoke-signalboard'::text,
                    'SignalBoard'::text,
                    'Synthetic analytics board for local chart smoke tests.'::text,
                    'smoke-signalboard-x'::text,
                    'Smoke SignalBoard X'::text,
                    'x'::text,
                    'x'::text,
                    'video'::text,
                    'SignalBoard — week-one launch clip'::text,
                    'Synthetic X post for local submit wizard: compare hooks and chart vitality without using openquok-chart-demo.',
                    'https://x.com/i/status/smoke-signalboard-dev-1'::text,
                    5200::bigint,
                    88::bigint,
                    11::bigint,
                    4::bigint,
                    2::integer
                ),
                (
                    'smoke-threadkit',
                    'ThreadKit',
                    'Thread carousel templates for onboarding screenshots.',
                    'smoke-threadkit-threads',
                    'Smoke ThreadKit Threads',
                    'threads',
                    'threads',
                    'image',
                    'ThreadKit carousel — onboarding screenshots',
                    'Second fixture product for multi-launch community gate smoke tests on /submit/new.',
                    'https://www.threads.net/@openquok/post/smoke-threadkit-dev',
                    3100,
                    64,
                    9,
                    2,
                    1
                ),
                (
                    'smoke-indie-radar',
                    'Indie Radar',
                    'Founder story fixtures for Instagram-style chart rows.',
                    'smoke-indie-radar-ig',
                    'Smoke Indie Radar IG',
                    'instagram',
                    'instagram',
                    'image',
                    'Indie Radar — founder story reel still',
                    'Instagram-styled showcase post; distinct slug and metrics from chart demo YouTube row.',
                    'https://www.instagram.com/p/smoke-indie-radar-dev/',
                    8900,
                    210,
                    34,
                    12,
                    2
                ),
                (
                    'smoke-launchbeam',
                    'LaunchBeam',
                    'Short-form hook experiments for TikTok-style posts.',
                    'smoke-launchbeam-tiktok',
                    'Smoke LaunchBeam TikTok',
                    'tiktok',
                    'tiktok',
                    'video',
                    'LaunchBeam vertical demo — 22s hook test',
                    'TikTok fixture for rating and noting across several published launches locally.',
                    'https://www.tiktok.com/@openquok/video/smoke-launchbeam-dev',
                    12400,
                    430,
                    52,
                    19,
                    1
                ),
                (
                    'smoke-metrics-mint',
                    'Metrics Mint',
                    'Changelog-style text posts for Facebook chart fixtures.',
                    'smoke-metrics-mint-fb',
                    'Smoke Metrics Mint FB',
                    'facebook',
                    'facebook',
                    'text',
                    'Metrics Mint — changelog teaser post',
                    'Text-first Facebook fixture; use for another community-note target after prior submissions.',
                    'https://www.facebook.com/openquok/posts/smoke-metrics-mint-dev',
                    1800,
                    45,
                    7,
                    1,
                    1
                )
        ) AS fixtures (
            slug,
            product_name,
            product_tagline,
            integration_internal_id,
            integration_name,
            provider_identifier,
            platform,
            media_kind,
            post_title,
            post_caption,
            post_url,
            view_count,
            like_count,
            comment_count,
            share_count,
            post_group_count
        )
    LOOP
        v_profile_id := NULL;

        SELECT e.id, e.product_profile_id
        INTO v_entry_id, v_profile_id
        FROM public.launch_showcase_entries AS e
        WHERE e.organization_id = p_organization_id
          AND e.slug = v_rec.slug
        LIMIT 1;

        IF v_profile_id IS NULL THEN
            SELECT p.id
            INTO v_profile_id
            FROM public.auto_launch_product_profiles AS p
            WHERE p.organization_id = p_organization_id
              AND p.deleted_at IS NULL
              AND p.profile_data ->> 'smoke_catalog_slug' = v_rec.slug
            LIMIT 1;
        END IF;

        IF v_profile_id IS NULL THEN
            INSERT INTO public.auto_launch_product_profiles (
                organization_id,
                name,
                tagline,
                description,
                website_url,
                logo_url,
                profile_data,
                profile_kind,
                parent_profile_id,
                directory_site_key
            )
            VALUES (
                p_organization_id,
                v_rec.product_name,
                v_rec.product_tagline,
                '<p>Local dev smoke fixture for submit-gate testing.</p>',
                'https://www.openquok.com',
                'https://www.openquok.com/pwa/favicon-512.png',
                jsonb_build_object(
                    'smoke_catalog_slug', v_rec.slug,
                    'slug', replace(v_rec.slug, 'smoke-', ''),
                    'categories', jsonb_build_array('SaaS'),
                    'pricing_type', 'free'
                ),
                'directory_variant',
                v_parent_profile_id,
                'dev-' || v_rec.slug
            )
            RETURNING id INTO v_profile_id;
        END IF;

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
                v_rec.slug,
                'approved',
                'free',
                NOW() - (v_seeded + 3) * INTERVAL '1 day',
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

        SELECT i.id
        INTO v_integration_id
        FROM public.integrations AS i
        WHERE i.organization_id = p_organization_id
          AND i.internal_id = v_rec.integration_internal_id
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
                v_rec.integration_internal_id,
                v_rec.integration_name,
                v_rec.provider_identifier,
                'social',
                'local-dev-submit-smoke',
                v_customer_id
            )
            RETURNING id INTO v_integration_id;
        END IF;

        FOR v_group_ord IN 1..GREATEST(v_rec.post_group_count, 1)
        LOOP
            SELECT g.id
            INTO v_group_id
            FROM public.launch_showcase_post_groups AS g
            WHERE g.entry_id = v_entry_id
            ORDER BY g.created_at ASC
            OFFSET v_group_ord - 1
            LIMIT 1;

            IF v_group_id IS NULL THEN
                INSERT INTO public.launch_showcase_post_groups (entry_id, on_chart, published_at)
                VALUES (
                    v_entry_id,
                    TRUE,
                    NOW() - (v_seeded + v_group_ord) * INTERVAL '18 hours'
                )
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
                    v_rec.slug || '-post-' || v_group_ord::text,
                    'native',
                    v_rec.media_kind,
                    v_rec.platform,
                    v_rec.post_title ||
                        CASE
                            WHEN v_group_ord > 1 THEN ' (follow-up)'
                            ELSE ''
                        END,
                    v_rec.post_caption,
                    v_rec.post_url,
                    NOW() - (v_seeded + v_group_ord) * INTERVAL '16 hours'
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
            VALUES (
                v_post_id,
                CURRENT_DATE,
                v_rec.view_count + (v_group_ord - 1) * 250,
                v_rec.like_count + (v_group_ord - 1) * 5,
                v_rec.comment_count + (v_group_ord - 1),
                v_rec.share_count
            )
            ON CONFLICT ON CONSTRAINT uq_launch_showcase_metric_snapshots_post_day DO UPDATE
            SET
                view_count = EXCLUDED.view_count,
                like_count = EXCLUDED.like_count,
                comment_count = EXCLUDED.comment_count,
                share_count = EXCLUDED.share_count;
        END LOOP;

        v_seeded := v_seeded + 1;
    END LOOP;

    RETURN v_seeded;
END;
$fn$;

COMMENT ON FUNCTION public.launch_showcase_ensure_dev_submit_smoke_catalog(uuid) IS
    'Idempotently seeds five additional approved /products/smoke-* listings (multi-platform posts on chart) when local chart demo seeding is enabled. Complements openquok-chart-demo for submit-gate smoke tests.';

CREATE OR REPLACE FUNCTION public.launch_showcase_ensure_dev_submit_smoke_owner_notes(p_author_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
    v_note_id uuid;
    v_notes_seeded integer := 0;
    v_row record;
BEGIN
    IF NOT public.launch_showcase_dev_chart_demo_seed_enabled() THEN
        RETURN 0;
    END IF;

    IF p_author_user_id IS NULL THEN
        RETURN 0;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.users AS u WHERE u.id = p_author_user_id) THEN
        RETURN 0;
    END IF;

    FOR v_row IN
        SELECT
            g.id AS post_group_id,
            e.slug,
            g.created_at,
            ROW_NUMBER() OVER (PARTITION BY e.id ORDER BY g.created_at ASC) AS group_ord
        FROM public.launch_showcase_entries AS e
        INNER JOIN public.launch_showcase_post_groups AS g ON g.entry_id = e.id
        WHERE e.slug LIKE 'smoke-%'
          AND e.status = 'approved'
        ORDER BY e.slug ASC, g.created_at ASC
    LOOP
        SELECT n.id
        INTO v_note_id
        FROM public.launch_showcase_notes AS n
        WHERE n.post_group_id = v_row.post_group_id
          AND n.author_user_id = p_author_user_id
        LIMIT 1;

        IF v_note_id IS NOT NULL THEN
            UPDATE public.launch_showcase_notes AS n
            SET
                body =
                    'Local dev owner note on /products/'
                    || v_row.slug
                    || ' (post group '
                    || v_row.group_ord::text
                    || '). Sign in from your main workspace, post a fresh note or rate this note after each review submission.',
                updated_at = NOW()
            WHERE n.id = v_note_id;
            v_notes_seeded := v_notes_seeded + 1;
            CONTINUE;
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
            v_row.post_group_id,
            p_author_user_id,
            NULL,
            CASE (v_row.group_ord % 4)
                WHEN 0 THEN 'audience_fit'
                WHEN 1 THEN 'hook_payoff'
                WHEN 2 THEN 'commercial_sells'
                ELSE 'steal_vs_avoid'
            END,
            CASE (v_row.group_ord % 4)
                WHEN 0 THEN 'Who is the audience and why does it fit?'
                WHEN 1 THEN 'What hook paid off in the first seconds?'
                WHEN 2 THEN 'Did the commercial angle sell without feeling spammy?'
                ELSE 'What would you steal vs avoid from this launch post?'
            END,
            'Local dev owner note on /products/'
            || v_row.slug
            || ' (post group '
            || v_row.group_ord::text
            || '). Use this showcased post for community-note submit gate smoke tests — each new review needs a new note and rating since your last queue.'
        )
        RETURNING id INTO v_note_id;

        v_notes_seeded := v_notes_seeded + 1;
    END LOOP;

    RETURN v_notes_seeded;
END;
$fn$;

COMMENT ON FUNCTION public.launch_showcase_ensure_dev_submit_smoke_owner_notes(uuid) IS
    'Seeds listing-owner community notes on every smoke-* post group so main-workspace devs can rate outside-org notes across multiple launches locally.';

REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_submit_smoke_catalog(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_submit_smoke_owner_notes(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_submit_smoke_catalog(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_submit_smoke_owner_notes(uuid) TO service_role;

COMMIT;