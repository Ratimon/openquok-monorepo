/**
 * Declarative defaults for local Supabase user bootstrap scripts.
 * Override via env: LOCAL_DEV_BOOTSTRAP_EMAIL, LOCAL_DEV_BOOTSTRAP_PASSWORD,
 * LOCAL_DEV_TEST_MEMBER_EMAIL, LOCAL_DEV_TEST_MEMBER_PASSWORD.
 */

/** Primary dev admin (`db:local:bootstrap-dev-user`). */
export const DEFAULT_DEV_EMAIL = "dev@openquok.local";
export const DEFAULT_DEV_PASSWORD = "Dev123456!";
export const DEFAULT_DEV_FULL_NAME = "Local Dev";

/** Non-admin test member (`db:local:bootstrap-test-member-user`). */
export const DEFAULT_TEST_MEMBER_EMAIL = "member@openquok.local";
export const DEFAULT_TEST_MEMBER_PASSWORD = DEFAULT_DEV_PASSWORD;
export const DEFAULT_TEST_MEMBER_FULL_NAME = "Local test member";
export const DEFAULT_TEST_MEMBER_ORG_NAME = "Local test member workspace";

export const CHART_DEMO_LISTING_SLUG = "openquok-chart-demo";

/** @param {NodeJS.ProcessEnv} [env] */
export function resolvePrimaryDevCredentials(env = process.env) {
    return {
        email: (env.LOCAL_DEV_BOOTSTRAP_EMAIL ?? DEFAULT_DEV_EMAIL).trim().toLowerCase(),
        password: (env.LOCAL_DEV_BOOTSTRAP_PASSWORD ?? DEFAULT_DEV_PASSWORD).trim(),
        fullName: DEFAULT_DEV_FULL_NAME,
    };
}

/** @param {NodeJS.ProcessEnv} [env] */
export function resolveTestMemberCredentials(env = process.env) {
    const password =
        env.LOCAL_DEV_TEST_MEMBER_PASSWORD?.trim() ||
        env.LOCAL_DEV_BOOTSTRAP_PASSWORD?.trim() ||
        DEFAULT_TEST_MEMBER_PASSWORD;
    return {
        email: (env.LOCAL_DEV_TEST_MEMBER_EMAIL ?? DEFAULT_TEST_MEMBER_EMAIL).trim().toLowerCase(),
        password,
        fullName: DEFAULT_TEST_MEMBER_FULL_NAME,
        orgName: DEFAULT_TEST_MEMBER_ORG_NAME,
    };
}