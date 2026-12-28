-- ---------------------------
-- MODULE NAME: Launch Showcase
-- MODULE DATE: 20261227
-- MODULE SCOPE: Tables
-- ---------------------------

BEGIN;

ALTER TABLE public.launch_showcase_entries
    ADD COLUMN IF NOT EXISTS last_rejection_reason TEXT,
    ADD COLUMN IF NOT EXISTS last_rejected_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_rejected_by_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.launch_showcase_entries
    DROP CONSTRAINT IF EXISTS launch_showcase_entries_last_rejection_reason_len;

ALTER TABLE public.launch_showcase_entries
    ADD CONSTRAINT launch_showcase_entries_last_rejection_reason_len CHECK (
        last_rejection_reason IS NULL OR char_length(trim(last_rejection_reason)) <= 2000
    );

COMMENT ON COLUMN public.launch_showcase_entries.last_rejection_reason IS
    'Latest secret-admin rejection message for the submitter; cleared on approve.';
COMMENT ON COLUMN public.launch_showcase_entries.last_rejected_at IS
    'When the listing was last rejected; cleared on approve.';
COMMENT ON COLUMN public.launch_showcase_entries.last_rejected_by_user_id IS
    'Secret-admin user who last rejected; cleared on approve.';

-- ---------------------------
-- END OF FILE
-- ---------------------------

COMMIT;