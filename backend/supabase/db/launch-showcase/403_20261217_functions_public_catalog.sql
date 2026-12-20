-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261217
-- MODULE SCOPE: Functions
-- ---------------------------
-- Public /products hub: tag slugs and approved product catalog RPCs.

BEGIN;

CREATE OR REPLACE FUNCTION public.launch_showcase_slugify_tag(p_label TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT NULLIF(
        trim(BOTH '-' FROM lower(regexp_replace(trim(COALESCE(p_label, '')), '[^a-zA-Z0-9]+', '-', 'g'))),
        ''
    );
$$;

COMMENT ON FUNCTION public.launch_showcase_slugify_tag(TEXT) IS
    'URL slug for a product profile tag label (launch directory tag hubs).';

CREATE OR REPLACE FUNCTION public.list_launch_showcase_public_products(
    p_search TEXT DEFAULT NULL,
    p_tag_slug TEXT DEFAULT NULL,
    p_launch_sku TEXT DEFAULT NULL,
    p_sort TEXT DEFAULT 'newest',
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    slug TEXT,
    launch_sku TEXT,
    approved_at TIMESTAMPTZ,
    name TEXT,
    tagline TEXT,
    logo_url TEXT,
    website_url TEXT,
    profile_data JSONB,
    total_count BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_search TEXT;
    v_tag_slug TEXT;
    v_sort TEXT;
    v_sku TEXT;
BEGIN
    v_search := NULLIF(trim(COALESCE(p_search, '')), '');
    v_tag_slug := NULLIF(trim(lower(COALESCE(p_tag_slug, ''))), '');
    v_sort := lower(trim(COALESCE(p_sort, 'newest')));
    IF v_sort NOT IN ('newest', 'name') THEN
        v_sort := 'newest';
    END IF;
    v_sku := NULLIF(trim(lower(COALESCE(p_launch_sku, ''))), '');
    IF v_sku IS NOT NULL AND v_sku NOT IN ('free', 'standard', 'premium') THEN
        v_sku := NULL;
    END IF;

    RETURN QUERY
    WITH base AS (
        SELECT
            e.slug,
            e.launch_sku,
            e.approved_at,
            p.name,
            p.tagline,
            p.logo_url,
            p.website_url,
            COALESCE(p.profile_data, '{}'::jsonb) AS profile_data
        FROM public.launch_showcase_entries AS e
        INNER JOIN public.auto_launch_product_profiles AS p ON p.id = e.product_profile_id
        WHERE e.status = 'approved'
          AND p.deleted_at IS NULL
          AND (v_sku IS NULL OR e.launch_sku = v_sku)
          AND (
              v_search IS NULL
              OR e.slug ILIKE '%' || v_search || '%'
              OR p.name ILIKE '%' || v_search || '%'
              OR COALESCE(p.tagline, '') ILIKE '%' || v_search || '%'
          )
          AND (
              v_tag_slug IS NULL
              OR EXISTS (
                  SELECT 1
                  FROM jsonb_array_elements_text(
                      CASE
                          WHEN jsonb_typeof(p.profile_data -> 'tags') = 'array'
                              THEN p.profile_data -> 'tags'
                          ELSE '[]'::jsonb
                      END
                  ) AS tag_elem(tag_label)
                  WHERE public.launch_showcase_slugify_tag(tag_elem.tag_label) = v_tag_slug
              )
          )
    ),
    counted AS (
        SELECT b.*, count(*) OVER ()::BIGINT AS total_count
        FROM base AS b
    )
    SELECT
        c.slug,
        c.launch_sku,
        c.approved_at,
        c.name,
        c.tagline,
        c.logo_url,
        c.website_url,
        c.profile_data,
        c.total_count
    FROM counted AS c
    ORDER BY
        CASE WHEN v_sort = 'name' THEN c.name END ASC NULLS LAST,
        CASE WHEN v_sort = 'newest' THEN c.approved_at END DESC NULLS LAST,
        c.slug ASC
    LIMIT GREATEST(LEAST(COALESCE(p_limit, 20), 100), 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$$;

COMMENT ON FUNCTION public.list_launch_showcase_public_products IS
    'Paginated approved launch directory products for /products hub (search, tag slug, launch SKU, sort).';

CREATE OR REPLACE FUNCTION public.list_launch_showcase_public_product_tags(
    p_limit INTEGER DEFAULT 200
)
RETURNS TABLE (
    tag_label TEXT,
    tag_slug TEXT,
    product_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    WITH approved AS (
        SELECT
            e.slug,
            COALESCE(p.profile_data, '{}'::jsonb) AS profile_data
        FROM public.launch_showcase_entries AS e
        INNER JOIN public.auto_launch_product_profiles AS p ON p.id = e.product_profile_id
        WHERE e.status = 'approved'
          AND p.deleted_at IS NULL
    ),
    exploded AS (
        SELECT
            a.slug,
            trim(tag_elem.value) AS tag_label
        FROM approved AS a,
        LATERAL jsonb_array_elements_text(
            CASE
                WHEN jsonb_typeof(a.profile_data -> 'tags') = 'array'
                    THEN a.profile_data -> 'tags'
                ELSE '[]'::jsonb
            END
        ) AS tag_elem(value)
        WHERE trim(tag_elem.value) <> ''
    ),
    grouped AS (
        SELECT
            e.tag_label,
            public.launch_showcase_slugify_tag(e.tag_label) AS tag_slug,
            count(DISTINCT e.slug)::BIGINT AS product_count
        FROM exploded AS e
        GROUP BY e.tag_label, public.launch_showcase_slugify_tag(e.tag_label)
        HAVING public.launch_showcase_slugify_tag(e.tag_label) IS NOT NULL
    )
    SELECT g.tag_label, g.tag_slug, g.product_count
    FROM grouped AS g
    ORDER BY g.product_count DESC, g.tag_label ASC
    LIMIT GREATEST(LEAST(COALESCE(p_limit, 200), 500), 1);
$$;

COMMENT ON FUNCTION public.list_launch_showcase_public_product_tags IS
    'Active product profile tags with listing counts for /products/tags.';

REVOKE ALL ON FUNCTION public.launch_showcase_slugify_tag(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_launch_showcase_public_products(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_launch_showcase_public_product_tags(INTEGER) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.launch_showcase_slugify_tag(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_launch_showcase_public_products(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_launch_showcase_public_product_tags(INTEGER) TO service_role;

COMMIT;