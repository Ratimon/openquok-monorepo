-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261219
-- MODULE SCOPE: Functions (local dev — rateable peer community note on chart demo post)
-- ---------------------------

BEGIN;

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
        'Local dev seed note from the test member account. The primary dev (listing owner) can rate this on /products/openquok-chart-demo after posting their own note for the submit gate.';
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
    'Idempotently seeds a community note on /products/openquok-chart-demo for local submit-gate smoke tests (author is p_author_user_id; bootstrap uses member@openquok.local so the listing owner dev can rate a peer note).';

REVOKE ALL ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_peer_note(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.launch_showcase_ensure_dev_chart_demo_peer_note(uuid) TO service_role;

COMMIT;