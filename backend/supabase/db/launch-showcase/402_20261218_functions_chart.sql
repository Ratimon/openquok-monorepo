-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261218
-- MODULE SCOPE: Functions
-- ---------------------------
-- Chart list RPC (metrics, tabs, week_community_note_count, total_count for pagination).

BEGIN;

CREATE OR REPLACE FUNCTION public.list_launch_showcase_chart_rows(
    p_window_days INTEGER,
    p_tab TEXT DEFAULT 'top',
    p_platform TEXT DEFAULT NULL,
    p_search TEXT DEFAULT NULL,
    p_limit INTEGER DEFAULT 100,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    post_group_id UUID,
    entry_id UUID,
    listing_slug TEXT,
    business_name TEXT,
    business_logo_url TEXT,
    rank BIGINT,
    rank_delta INTEGER,
    view_gain BIGINT,
    comment_gain BIGINT,
    share_gain BIGINT,
    like_gain BIGINT,
    gain_is_lifetime BOOLEAN,
    group_published_at TIMESTAMPTZ,
    has_video BOOLEAN,
    has_text BOOLEAN,
    has_image BOOLEAN,
    top_note_id UUID,
    top_note_score INTEGER,
    top_note_rating_count INTEGER,
    rising_view_gain_delta BIGINT,
    week_community_note_count BIGINT,
    total_count BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_window_start TIMESTAMPTZ;
    v_prev_window_start TIMESTAMPTZ;
    v_prev_window_end TIMESTAMPTZ;
    v_new_cutoff TIMESTAMPTZ;
    v_tab TEXT;
    v_search TEXT;
BEGIN
    IF p_window_days NOT IN (7, 30, 90) THEN
        RAISE EXCEPTION 'p_window_days must be 7, 30, or 90';
    END IF;

    v_tab := lower(trim(coalesce(p_tab, 'top')));
    IF v_tab NOT IN ('top', 'rising', 'new', 'video', 'text', 'images', 'useful_insights') THEN
        RAISE EXCEPTION 'invalid chart tab';
    END IF;

    IF p_platform IS NOT NULL AND p_platform NOT IN ('x', 'facebook', 'instagram', 'threads', 'tiktok', 'youtube') THEN
        RAISE EXCEPTION 'invalid platform filter';
    END IF;

    v_window_start := NOW() - make_interval(days => p_window_days);
    v_prev_window_end := v_window_start;
    v_prev_window_start := v_window_start - make_interval(days => p_window_days);
    v_new_cutoff := NOW() - make_interval(days => 7);
    v_search := NULLIF(trim(coalesce(p_search, '')), '');

    RETURN QUERY
    WITH chart_groups AS (
        SELECT
            g.id AS post_group_id,
            g.entry_id,
            g.published_at AS group_published_at,
            e.slug AS listing_slug,
            p.name AS business_name,
            p.logo_url AS business_logo_url
        FROM public.launch_showcase_post_groups g
        INNER JOIN public.launch_showcase_entries e ON e.id = g.entry_id
        INNER JOIN public.auto_launch_product_profiles p ON p.id = e.product_profile_id
        WHERE e.status = 'approved'
          AND g.on_chart = TRUE
          AND p.deleted_at IS NULL
          AND (
              v_search IS NULL
              OR e.slug ILIKE '%' || v_search || '%'
              OR p.name ILIKE '%' || v_search || '%'
              OR EXISTS (
                  SELECT 1
                  FROM public.launch_showcase_posts sp_q
                  WHERE sp_q.post_group_id = g.id
                    AND (
                        coalesce(sp_q.caption, '') ILIKE '%' || v_search || '%'
                        OR coalesce(sp_q.title, '') ILIKE '%' || v_search || '%'
                    )
              )
          )
          AND (
              p_platform IS NULL
              OR EXISTS (
                  SELECT 1
                  FROM public.launch_showcase_posts sp_pf
                  WHERE sp_pf.post_group_id = g.id
                    AND sp_pf.platform = p_platform
              )
          )
    ),
    week_notes AS (
        SELECT
            n.post_group_id,
            count(*)::BIGINT AS week_community_note_count
        FROM public.launch_showcase_notes AS n
        INNER JOIN chart_groups AS cg ON cg.post_group_id = n.post_group_id
        WHERE n.created_at >= v_window_start
        GROUP BY n.post_group_id
    ),
    post_metric AS (
        SELECT
            cg.post_group_id,
            sp.id AS showcase_post_id,
            sp.platform,
            sp.media_kind,
            sp.published_at,
            coalesce(latest.view_count, 0) AS latest_views,
            coalesce(latest.comment_count, 0) AS latest_comments,
            coalesce(latest.share_count, 0) AS latest_shares,
            coalesce(latest.like_count, 0) AS latest_likes,
            coalesce(start_snap.view_count, 0) AS start_views,
            coalesce(start_snap.comment_count, 0) AS start_comments,
            coalesce(start_snap.share_count, 0) AS start_shares,
            coalesce(start_snap.like_count, 0) AS start_likes,
            coalesce(prev_latest.view_count, 0) AS prev_latest_views,
            coalesce(prev_start.view_count, 0) AS prev_start_views,
            coalesce(snap_counts.cnt, 0) AS snapshot_count,
            CASE
                WHEN sp.published_at > v_window_start THEN TRUE
                WHEN coalesce(snap_counts.cnt, 0) >= 2 AND start_snap.snapshot_date IS NOT NULL THEN TRUE
                ELSE FALSE
            END AS window_gain_eligible,
            CASE
                WHEN sp.published_at > v_window_start THEN coalesce(latest.view_count, 0)
                WHEN coalesce(snap_counts.cnt, 0) >= 2 AND start_snap.snapshot_date IS NOT NULL
                    THEN greatest(coalesce(latest.view_count, 0) - coalesce(start_snap.view_count, 0), 0)
                ELSE coalesce(latest.view_count, 0)
            END AS view_gain,
            CASE
                WHEN sp.published_at > v_window_start THEN coalesce(latest.comment_count, 0)
                WHEN coalesce(snap_counts.cnt, 0) >= 2 AND start_snap.snapshot_date IS NOT NULL
                    THEN greatest(coalesce(latest.comment_count, 0) - coalesce(start_snap.comment_count, 0), 0)
                ELSE coalesce(latest.comment_count, 0)
            END AS comment_gain,
            CASE
                WHEN sp.published_at > v_window_start THEN coalesce(latest.share_count, 0)
                WHEN coalesce(snap_counts.cnt, 0) >= 2 AND start_snap.snapshot_date IS NOT NULL
                    THEN greatest(coalesce(latest.share_count, 0) - coalesce(start_snap.share_count, 0), 0)
                ELSE coalesce(latest.share_count, 0)
            END AS share_gain,
            CASE
                WHEN sp.published_at > v_window_start THEN coalesce(latest.like_count, 0)
                WHEN coalesce(snap_counts.cnt, 0) >= 2 AND start_snap.snapshot_date IS NOT NULL
                    THEN greatest(coalesce(latest.like_count, 0) - coalesce(start_snap.like_count, 0), 0)
                ELSE coalesce(latest.like_count, 0)
            END AS like_gain,
            CASE
                WHEN sp.published_at > v_prev_window_start AND sp.published_at <= v_prev_window_end
                    THEN coalesce(prev_latest.view_count, 0)
                WHEN sp.published_at <= v_prev_window_start
                    AND coalesce(snap_counts.cnt, 0) >= 2
                    AND prev_start.snapshot_date IS NOT NULL
                    THEN greatest(
                        coalesce(prev_latest.view_count, 0) - coalesce(prev_start.view_count, 0),
                        0
                    )
                ELSE 0
            END AS prev_window_view_gain
        FROM chart_groups cg
        INNER JOIN public.launch_showcase_posts sp ON sp.post_group_id = cg.post_group_id
        LEFT JOIN LATERAL (
            SELECT ms.view_count, ms.comment_count, ms.share_count, ms.like_count, ms.snapshot_date
            FROM public.launch_showcase_metric_snapshots ms
            WHERE ms.showcase_post_id = sp.id
            ORDER BY ms.snapshot_date DESC
            LIMIT 1
        ) latest ON TRUE
        LEFT JOIN LATERAL (
            SELECT ms.view_count, ms.comment_count, ms.share_count, ms.like_count, ms.snapshot_date
            FROM public.launch_showcase_metric_snapshots ms
            WHERE ms.showcase_post_id = sp.id
            ORDER BY abs(ms.snapshot_date - (CURRENT_DATE - p_window_days)) ASC
            LIMIT 1
        ) start_snap ON TRUE
        LEFT JOIN LATERAL (
            SELECT ms.view_count, ms.snapshot_date
            FROM public.launch_showcase_metric_snapshots ms
            WHERE ms.showcase_post_id = sp.id
              AND ms.snapshot_date <= v_prev_window_end::date
            ORDER BY ms.snapshot_date DESC
            LIMIT 1
        ) prev_latest ON TRUE
        LEFT JOIN LATERAL (
            SELECT ms.view_count, ms.snapshot_date
            FROM public.launch_showcase_metric_snapshots ms
            WHERE ms.showcase_post_id = sp.id
            ORDER BY abs(ms.snapshot_date - (CURRENT_DATE - (p_window_days * 2))) ASC
            LIMIT 1
        ) prev_start ON TRUE
        LEFT JOIN LATERAL (
            SELECT count(*)::INTEGER AS cnt
            FROM public.launch_showcase_metric_snapshots ms
            WHERE ms.showcase_post_id = sp.id
        ) snap_counts ON TRUE
    ),
    group_metric AS (
        SELECT
            pm.post_group_id,
            sum(pm.view_gain)::BIGINT AS view_gain,
            sum(pm.comment_gain)::BIGINT AS comment_gain,
            sum(pm.share_gain)::BIGINT AS share_gain,
            sum(pm.like_gain)::BIGINT AS sum_like_gain,
            sum(pm.prev_window_view_gain)::BIGINT AS prev_window_view_gain,
            bool_or(NOT pm.window_gain_eligible AND pm.published_at <= v_window_start) AS gain_is_lifetime,
            bool_and(pm.window_gain_eligible OR pm.published_at > v_window_start) AS window_rank_eligible,
            max(pm.published_at) AS newest_member_published_at,
            bool_or(pm.media_kind = 'video') AS has_video,
            bool_or(pm.media_kind = 'text') AS has_text,
            bool_or(pm.media_kind = 'image') AS has_image
        FROM post_metric pm
        GROUP BY pm.post_group_id
    ),
    note_scores AS (
        SELECT
            n.post_group_id,
            n.id AS note_id,
            sum(
                CASE r.rating
                    WHEN 'helpful' THEN 1
                    WHEN 'somewhat_helpful' THEN 0
                    WHEN 'not_helpful' THEN -1
                    ELSE 0
                END
            )::INTEGER AS note_score,
            count(r.id)::INTEGER AS rating_count
        FROM public.launch_showcase_notes n
        INNER JOIN chart_groups cg ON cg.post_group_id = n.post_group_id
        LEFT JOIN public.launch_showcase_note_ratings r ON r.note_id = n.id
        GROUP BY n.post_group_id, n.id
    ),
    top_notes AS (
        SELECT DISTINCT ON (ns.post_group_id)
            ns.post_group_id,
            ns.note_id,
            ns.note_score,
            ns.rating_count
        FROM note_scores ns
        WHERE ns.rating_count >= 2
          AND ns.note_score > 0
        ORDER BY ns.post_group_id, ns.note_score DESC, ns.rating_count DESC, ns.note_id
    ),
    useful_groups AS (
        SELECT DISTINCT ns.post_group_id
        FROM note_scores ns
        WHERE ns.rating_count >= 2
          AND ns.note_score > 0
    ),
    ranked_base AS (
        SELECT
            cg.post_group_id,
            cg.entry_id,
            cg.listing_slug,
            cg.business_name,
            cg.business_logo_url,
            gm.view_gain,
            gm.comment_gain,
            gm.share_gain,
            gm.sum_like_gain AS like_gain,
            coalesce(gm.gain_is_lifetime, FALSE) AS gain_is_lifetime,
            cg.group_published_at,
            coalesce(gm.has_video, FALSE) AS has_video,
            coalesce(gm.has_text, FALSE) AS has_text,
            coalesce(gm.has_image, FALSE) AS has_image,
            tn.note_id AS top_note_id,
            tn.note_score AS top_note_score,
            tn.rating_count AS top_note_rating_count,
            (gm.view_gain - gm.prev_window_view_gain) AS rising_view_gain_delta,
            coalesce(wn.week_community_note_count, 0) AS week_community_note_count,
            gm.window_rank_eligible,
            row_number() OVER (
                ORDER BY
                    gm.view_gain DESC,
                    gm.comment_gain DESC,
                    gm.share_gain DESC,
                    cg.group_published_at DESC
            ) AS current_rank,
            row_number() OVER (
                ORDER BY
                    gm.prev_window_view_gain DESC,
                    gm.comment_gain DESC,
                    gm.share_gain DESC,
                    cg.group_published_at DESC
            ) AS previous_rank
        FROM chart_groups cg
        INNER JOIN group_metric gm ON gm.post_group_id = cg.post_group_id
        LEFT JOIN top_notes tn ON tn.post_group_id = cg.post_group_id
        LEFT JOIN week_notes wn ON wn.post_group_id = cg.post_group_id
    ),
    filtered AS (
        SELECT rb.*
        FROM ranked_base rb
        LEFT JOIN useful_groups ug ON ug.post_group_id = rb.post_group_id
        WHERE CASE v_tab
            WHEN 'new' THEN
                rb.group_published_at >= v_new_cutoff
                OR rb.gain_is_lifetime
            WHEN 'rising' THEN
                rb.window_rank_eligible
            WHEN 'video' THEN
                rb.has_video AND rb.window_rank_eligible
            WHEN 'text' THEN
                rb.has_text AND NOT rb.has_video AND rb.window_rank_eligible
            WHEN 'images' THEN
                rb.has_image AND NOT rb.has_video AND rb.window_rank_eligible
            WHEN 'useful_insights' THEN
                ug.post_group_id IS NOT NULL
            ELSE
                rb.window_rank_eligible
        END
    ),
    sorted AS (
        SELECT
            f.*,
            CASE v_tab
                WHEN 'rising' THEN row_number() OVER (
                    ORDER BY f.rising_view_gain_delta DESC, f.view_gain DESC, f.group_published_at DESC
                )
                WHEN 'new' THEN row_number() OVER (
                    ORDER BY f.group_published_at DESC, f.view_gain DESC
                )
                WHEN 'useful_insights' THEN row_number() OVER (
                    ORDER BY f.top_note_score DESC NULLS LAST,
                             f.top_note_rating_count DESC NULLS LAST,
                             f.group_published_at DESC
                )
                ELSE row_number() OVER (
                    ORDER BY f.view_gain DESC,
                             f.comment_gain DESC,
                             f.share_gain DESC,
                             f.group_published_at DESC
                )
            END AS display_rank
        FROM filtered f
    ),
    counted AS (
        SELECT
            s.*,
            count(*) OVER ()::BIGINT AS total_count
        FROM sorted s
    )
    SELECT
        c.post_group_id,
        c.entry_id,
        c.listing_slug,
        c.business_name,
        c.business_logo_url,
        c.display_rank AS rank,
        CASE
            WHEN c.previous_rank IS NULL THEN NULL
            WHEN c.previous_rank > c.current_rank THEN (c.previous_rank - c.current_rank)::INTEGER
            WHEN c.previous_rank < c.current_rank THEN (c.previous_rank - c.current_rank)::INTEGER
            ELSE 0
        END AS rank_delta,
        c.view_gain,
        c.comment_gain,
        c.share_gain,
        c.like_gain,
        c.gain_is_lifetime,
        c.group_published_at,
        c.has_video,
        c.has_text,
        c.has_image,
        c.top_note_id,
        c.top_note_score,
        c.top_note_rating_count,
        c.rising_view_gain_delta,
        c.week_community_note_count,
        c.total_count
    FROM counted c
    ORDER BY c.display_rank
    LIMIT greatest(p_limit, 0)
    OFFSET greatest(p_offset, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.list_launch_showcase_chart_rows(INTEGER, TEXT, TEXT, TEXT, INTEGER, INTEGER)
    FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_launch_showcase_chart_rows(INTEGER, TEXT, TEXT, TEXT, INTEGER, INTEGER)
    FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_launch_showcase_chart_rows(INTEGER, TEXT, TEXT, TEXT, INTEGER, INTEGER)
    TO service_role;

COMMIT;