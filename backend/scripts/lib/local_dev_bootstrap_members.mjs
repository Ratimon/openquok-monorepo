/**
 * Shared helpers for local-only test member accounts (non–super-admin).
 */

import {
    DEFAULT_TEST_MEMBER_EMAIL,
    DEFAULT_TEST_MEMBER_FULL_NAME,
    DEFAULT_TEST_MEMBER_ORG_NAME,
} from "./local_dev_bootstrap_constants.mjs";

export { DEFAULT_TEST_MEMBER_EMAIL as LOCAL_TEST_MEMBER_EMAIL };
export const LOCAL_TEST_MEMBER_FULL_NAME = DEFAULT_TEST_MEMBER_FULL_NAME;
export const LOCAL_TEST_MEMBER_ORG_NAME = DEFAULT_TEST_MEMBER_ORG_NAME;

export async function findAuthUserIdByEmail(admin, email) {
    let page = 1;
    const perPage = 200;
    const normalized = email.trim().toLowerCase();
    for (let guard = 0; guard < 50; guard++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
        if (error) throw new Error(`listUsers failed: ${error.message}`);
        const users = data?.users ?? [];
        const hit = users.find((u) => (u.email ?? "").toLowerCase() === normalized);
        if (hit?.id) return hit.id;
        if (users.length < perPage) break;
        page += 1;
    }
    return null;
}

/**
 * Create or refresh a verified local user with their own workspace (never super admin).
 */
export async function ensureLocalTestMemberUser(admin, options, log = console.log) {
    const email = (options.email ?? DEFAULT_TEST_MEMBER_EMAIL).trim().toLowerCase();
    const password = options.password;
    const fullName = options.fullName ?? DEFAULT_TEST_MEMBER_FULL_NAME;
    const orgName = options.orgName ?? DEFAULT_TEST_MEMBER_ORG_NAME;

    if (!email || password.length < 8) {
        throw new Error("Email required; password must be at least 8 characters.");
    }

    let authUserId = null;
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
    });

    if (createErr) {
        const msg = createErr.message ?? "";
        const duplicate =
            /already registered|User already registered|duplicate/i.test(msg) ||
            createErr.status === 422;
        if (!duplicate) {
            throw new Error(`Failed to create auth user: ${msg}`);
        }
        authUserId = await findAuthUserIdByEmail(admin, email);
        if (!authUserId) {
            throw new Error(`Auth user exists for ${email} but could not be resolved: ${msg}`);
        }
        const { error: updateErr } = await admin.auth.admin.updateUserById(authUserId, {
            password,
            email_confirm: true,
            user_metadata: { full_name: fullName },
        });
        if (updateErr) {
            throw new Error(`Failed to refresh existing auth user: ${updateErr.message}`);
        }
        log(`Refreshed existing test member auth user ${email}.`);
    } else {
        authUserId = created?.user?.id ?? null;
        if (!authUserId) {
            throw new Error("Auth user created but no id returned.");
        }
        log(`Created test member auth user ${email}.`);
    }

    const { error: upsertErr } = await admin.rpc("internal_upsert_user_from_auth", {
        p_id: authUserId,
        p_auth_id: authUserId,
        p_email: email,
        p_full_name: fullName,
    });
    if (upsertErr) {
        throw new Error(`Failed to ensure public.users row: ${upsertErr.message}`);
    }

    const { error: verifyErr } = await admin.rpc("internal_update_email_verification", {
        p_user_id: authUserId,
        p_is_verified: true,
    });
    if (verifyErr) {
        throw new Error(`Failed to mark email verified: ${verifyErr.message}`);
    }

    const { data: memberships, error: membErr } = await admin
        .from("user_organizations")
        .select("organization_id")
        .eq("user_id", authUserId)
        .limit(1);
    if (membErr) {
        throw new Error(`Failed to check workspaces: ${membErr.message}`);
    }

    if (!memberships?.length) {
        const { data: orgRows, error: orgErr } = await admin.rpc("internal_create_organization_with_owner", {
            p_user_id: authUserId,
            p_name: orgName,
            p_description: "Local dev test member (reviews, RBAC, non-admin flows)",
        });
        if (orgErr) {
            throw new Error(`Failed to create test member workspace: ${orgErr.message}`);
        }
        const org = Array.isArray(orgRows) ? orgRows[0] : orgRows;
        log(`Created workspace: ${org?.name ?? orgName} (${org?.id ?? ""}).`);
    } else {
        log("Test member workspace membership already exists; skipped org creation.");
    }

    const { error: demoteErr } = await admin.rpc("internal_set_is_super_admin", {
        p_email: email,
        p_is_super_admin: false,
    });
    if (demoteErr) {
        throw new Error(`Failed to ensure test member is not super admin: ${demoteErr.message}`);
    }

    return { authUserId, email, password, fullName };
}