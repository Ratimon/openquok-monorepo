-- ---------------------------
-- MODULE NAME: Auto Launch
-- MODULE DATE: 20261202
-- MODULE SCOPE: Seed (Random SaaS free listing + Premium listing destinations)
-- ---------------------------
-- extension_config: embedded on INSERT from destination-configs/*.ts; refreshed via 502_*_extension_configs.sql
-- Joins link_directory_opportunities on site slug randomsaas (catalog backfill / listing manager).
-- Sign-in, Free vs Premium plan choice, checkout, and queue timing stay manual after the submit form is filled.

BEGIN;

INSERT INTO public.auto_launch_destinations (
    id,
    provider_slug,
    link_directory_opportunity_id,
    name,
    short_description,
    submission_path,
    start_url,
    extension_config,
    is_published,
    sort_order,
    picker_group_key,
    picker_group_title
)
SELECT
    'd5f7d000-0030-4000-a000-000000000028'::uuid,
    'randomsaas-premium-listing'::text,
    (
        SELECT o.id
        FROM public.link_directory_opportunities o
        INNER JOIN public.link_directory_sites s ON s.id = o.site_id
        WHERE s.slug = 'randomsaas'
          AND o.slug = 'premium-listing'
        LIMIT 1
    ),
    'Random SaaS — Premium listing',
    'Premium listing on Random SaaS; extension autofills submit at randomsaas.com/submit after you sign in.',
    'extension',
    'https://randomsaas.com/submit',
    $json${
    "version": 1,
    "startUrlPatterns": [
        "https://randomsaas.com/*",
        "https://www.randomsaas.com/*"
    ],
    "readyUrlHint": "submit",
    "readyStatusHint": "Sign in on Random SaaS, then open the submit wizard before Fill. OpenQuok fills product name, website, additional note (from profile description), and other mapped fields when the submit wizard is visible. Sign in (magic link or Google), Free vs Premium plan choice, and checkout stay manual on Random SaaS. After publish, confirm the website button on your live listing uses the link treatment you expect.",
    "steps": [
        {
            "id": "submit_product",
            "label": "Submit product",
            "fields": [
                {
                    "key": "name",
                    "label": "Name",
                    "labelAliases": [
                        "Product name",
                        "SaaS name"
                    ],
                    "profilePath": "name",
                    "fillMode": "text",
                    "required": true,
                    "selectorHint": "input[name*='name' i], input[aria-label*='product name' i], input[placeholder*='product name' i], input[placeholder*='name' i]"
                },
                {
                    "key": "tagline",
                    "label": "Tagline",
                    "labelAliases": [
                        "One-line pitch",
                        "Headline",
                        "Description"
                    ],
                    "profilePath": "tagline",
                    "fillMode": "text",
                    "required": false,
                    "selectorHint": "input[name*='tagline' i], textarea[name*='tagline' i], input[placeholder*='tagline' i], textarea[placeholder*='tell visitors about your product' i]"
                },
                {
                    "key": "website",
                    "label": "Website URL",
                    "labelAliases": [
                        "Website",
                        "Product URL"
                    ],
                    "profilePath": "website_url",
                    "fillMode": "text",
                    "required": true,
                    "selectorHint": "input[type='url'], input[name*='website' i], input[name*='url' i], input[placeholder*='website' i]"
                },
                {
                    "key": "description",
                    "label": "Additional note",
                    "labelAliases": [
                        "Additional Note",
                        "Additional information"
                    ],
                    "profilePath": "description",
                    "fillMode": "text",
                    "required": true,
                    "selectorHint": "textarea[name*='note' i], textarea[placeholder*='additional information' i], textarea[placeholder*='Any additional' i], textarea[aria-label*='additional note' i]"
                },
                {
                    "key": "logo",
                    "label": "Logo",
                    "profilePath": "logo_url",
                    "fillMode": "file",
                    "fileInputIndex": 0,
                    "required": true,
                    "selectorHint": "input[type='file'][accept*='image']"
                },
                {
                    "key": "gallery",
                    "label": "Screenshots",
                    "labelAliases": [
                        "Product screenshots",
                        "Gallery"
                    ],
                    "profilePath": "profile_data.gallery_urls",
                    "fillMode": "files",
                    "fileInputIndex": 1,
                    "maxItems": 5,
                    "selectorHint": "input[type='file'][accept*='image']"
                },
                {
                    "key": "category",
                    "label": "Category",
                    "profilePath": "profile_data.category",
                    "fillMode": "select",
                    "required": true,
                    "selectorHint": "select[name*='categor' i], [role='combobox'][aria-label*='categor' i], button[aria-label*='categor' i]"
                }
            ]
        }
    ],
    "proof": {
        "successPathRegex": "/submit|/[a-z0-9-]+",
        "listingUrlSelector": "a[href*='randomsaas.com/'][href*='http']"
    }
}$json$::jsonb,
    true,
    80,
    'randomsaas'::text,
    'Random SaaS'::text
ON CONFLICT (provider_slug) DO UPDATE SET
    link_directory_opportunity_id = EXCLUDED.link_directory_opportunity_id,
    name = EXCLUDED.name,
    short_description = EXCLUDED.short_description,
    submission_path = EXCLUDED.submission_path,
    start_url = EXCLUDED.start_url,
    extension_config = EXCLUDED.extension_config,
    is_published = EXCLUDED.is_published,
    sort_order = EXCLUDED.sort_order,
    picker_group_key = EXCLUDED.picker_group_key,
    picker_group_title = EXCLUDED.picker_group_title,
    updated_at = NOW();

INSERT INTO public.auto_launch_destinations (
    id,
    provider_slug,
    link_directory_opportunity_id,
    name,
    short_description,
    submission_path,
    start_url,
    extension_config,
    is_published,
    sort_order,
    picker_group_key,
    picker_group_title
)
SELECT
    'd5f7d000-0030-4000-a000-000000000029'::uuid,
    'randomsaas-free-listing'::text,
    (
        SELECT o.id
        FROM public.link_directory_opportunities o
        INNER JOIN public.link_directory_sites s ON s.id = o.site_id
        WHERE s.slug = 'randomsaas'
          AND o.slug = 'free-listing'
        LIMIT 1
    ),
    'Random SaaS — Free listing',
    'Free listing queue on Random SaaS; extension autofills submit after you open pricing and sign in.',
    'extension',
    'https://randomsaas.com/pricing',
    $json${
    "version": 1,
    "startUrlPatterns": [
        "https://randomsaas.com/*",
        "https://www.randomsaas.com/*"
    ],
    "readyUrlHint": "pricing",
    "readyStatusHint": "Open Random SaaS pricing, sign in if needed, then continue on the Free path or upgrade to Premium before submit. Sign in on Random SaaS, then open the submit wizard before Fill. Sign in (magic link or Google), Free vs Premium plan choice, and checkout stay manual on Random SaaS.",
    "steps": [
        {
            "id": "submit_product",
            "label": "Submit product",
            "fields": [
                {
                    "key": "name",
                    "label": "Name",
                    "labelAliases": [
                        "Product name",
                        "SaaS name"
                    ],
                    "profilePath": "name",
                    "fillMode": "text",
                    "required": true,
                    "selectorHint": "input[name*='name' i], input[aria-label*='product name' i], input[placeholder*='product name' i], input[placeholder*='name' i]"
                },
                {
                    "key": "tagline",
                    "label": "Tagline",
                    "labelAliases": [
                        "One-line pitch",
                        "Headline",
                        "Description"
                    ],
                    "profilePath": "tagline",
                    "fillMode": "text",
                    "required": false,
                    "selectorHint": "input[name*='tagline' i], textarea[name*='tagline' i], input[placeholder*='tagline' i], textarea[placeholder*='tell visitors about your product' i]"
                },
                {
                    "key": "website",
                    "label": "Website URL",
                    "labelAliases": [
                        "Website",
                        "Product URL"
                    ],
                    "profilePath": "website_url",
                    "fillMode": "text",
                    "required": true,
                    "selectorHint": "input[type='url'], input[name*='website' i], input[name*='url' i], input[placeholder*='website' i]"
                },
                {
                    "key": "description",
                    "label": "Additional note",
                    "labelAliases": [
                        "Additional Note",
                        "Additional information"
                    ],
                    "profilePath": "description",
                    "fillMode": "text",
                    "required": true,
                    "selectorHint": "textarea[name*='note' i], textarea[placeholder*='additional information' i], textarea[placeholder*='Any additional' i], textarea[aria-label*='additional note' i]"
                },
                {
                    "key": "logo",
                    "label": "Logo",
                    "profilePath": "logo_url",
                    "fillMode": "file",
                    "fileInputIndex": 0,
                    "required": true,
                    "selectorHint": "input[type='file'][accept*='image']"
                },
                {
                    "key": "gallery",
                    "label": "Screenshots",
                    "labelAliases": [
                        "Product screenshots",
                        "Gallery"
                    ],
                    "profilePath": "profile_data.gallery_urls",
                    "fillMode": "files",
                    "fileInputIndex": 1,
                    "maxItems": 5,
                    "selectorHint": "input[type='file'][accept*='image']"
                },
                {
                    "key": "category",
                    "label": "Category",
                    "profilePath": "profile_data.category",
                    "fillMode": "select",
                    "required": true,
                    "selectorHint": "select[name*='categor' i], [role='combobox'][aria-label*='categor' i], button[aria-label*='categor' i]"
                }
            ]
        }
    ],
    "proof": {
        "successPathRegex": "/submit|/[a-z0-9-]+",
        "listingUrlSelector": "a[href*='randomsaas.com/'][href*='http']"
    }
}$json$::jsonb,
    true,
    79,
    'randomsaas'::text,
    'Random SaaS'::text
ON CONFLICT (provider_slug) DO UPDATE SET
    link_directory_opportunity_id = EXCLUDED.link_directory_opportunity_id,
    name = EXCLUDED.name,
    short_description = EXCLUDED.short_description,
    submission_path = EXCLUDED.submission_path,
    start_url = EXCLUDED.start_url,
    extension_config = EXCLUDED.extension_config,
    is_published = EXCLUDED.is_published,
    sort_order = EXCLUDED.sort_order,
    picker_group_key = EXCLUDED.picker_group_key,
    picker_group_title = EXCLUDED.picker_group_title,
    updated_at = NOW();

COMMIT;
