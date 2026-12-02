-- ---------------------------
-- MODULE NAME: Listing Tags
-- MODULE DATE: 20251202
-- MODULE SCOPE: Seed
-- ---------------------------

BEGIN;

UPDATE public.listing_tags
SET
    name = 'Claude',
    slug = 'claude',
    description = 'Anthropic Claude desktop organization connector and MCP workflows.'
WHERE id = 'd5f7c000-0000-4000-a000-00000000000d';

COMMIT;