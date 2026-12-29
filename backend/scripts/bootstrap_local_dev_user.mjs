#!/usr/bin/env node
/**
 * Local-only: create or refresh a dev login (Supabase Auth + public.users + default workspace).
 * Optional platform super admin — same RPC as promote_platform_admin.mjs.
 * Ensures the exemplar OpenQuok **main** business profile (My Products) on each workspace,
 * chart-demo workspace (org e2e04100-…) with /products/openquok-chart-demo plus smoke-* catalog listings owned by the primary dev user; peer community note by member@openquok.local,
 * matching backend/supabase/seeds/local_dev_openquok_business_profile.sql after db reset.
 *
 * Does not change app auth routes; uses service_role admin APIs only.
 *
 * Usage (from repo root):
 *   pnpm backend:db:bootstrap-local-dev-user
 *   pnpm backend:db:bootstrap-local-dev-user -- dev@example.com Dev123456!
 *   pnpm backend:db:bootstrap-local-dev-user -- --email you@example.com --password 'YourPass123!' --name 'Local Dev'
 *
 * Defaults: see scripts/lib/local_dev_bootstrap_constants.mjs (override with LOCAL_DEV_BOOTSTRAP_* / LOCAL_DEV_TEST_MEMBER_*).
 * Also ensures non-admin test member (or pnpm backend:db:bootstrap-local-test-member-user alone).
 *
 * Requires PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env.development.local
 */
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import {
    CHART_DEMO_LISTING_SLUG,
    DEFAULT_DEV_EMAIL,
    DEFAULT_DEV_FULL_NAME,
    DEFAULT_DEV_PASSWORD,
    DEFAULT_TEST_MEMBER_EMAIL,
    resolveTestMemberCredentials,
} from "./lib/local_dev_bootstrap_constants.mjs";
import {
    ensureLocalTestMemberUser,
    findAuthUserIdByEmail as findAuthUserIdByEmailShared,
} from "./lib/local_dev_bootstrap_members.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

const CHART_DEMO_ORG_NAME = "OpenQuok chart demo workspace";
/** Must match backend/supabase/seeds/local_dev_openquok_business_profile.sql */
const LOCAL_CHART_DEMO_ORG_ID = "e2e04100-0000-4000-8000-000000000001";

let bootstrapQuiet = false;

function logLine(message) {
    if (!bootstrapQuiet) console.log(message);
}

function logSection(title) {
    if (!bootstrapQuiet) {
        console.log("");
        console.log(`--- ${title} ---`);
    }
}

function loadEnvFile(relativePath) {
    const fullPath = path.join(backendRoot, relativePath);
    if (!fs.existsSync(fullPath)) return;
    const text = fs.readFileSync(fullPath, "utf8");
    for (const line of text.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eq = trimmed.indexOf("=");
        if (eq <= 0) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }
        if (process.env[key] === undefined) {
            process.env[key] = value;
        }
    }
}

function parseArgs(argv) {
    const out = {
        email: process.env.LOCAL_DEV_BOOTSTRAP_EMAIL?.trim() || DEFAULT_DEV_EMAIL,
        password: process.env.LOCAL_DEV_BOOTSTRAP_PASSWORD?.trim() || DEFAULT_DEV_PASSWORD,
        fullName: DEFAULT_DEV_FULL_NAME,
        superAdmin: true,
        allowRemote: false,
        quiet: false,
        help: false,
    };

    const positional = [];
    for (let i = 2; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "--") continue;
        if (arg === "-h" || arg === "--help") out.help = true;
        else if (arg === "--no-super-admin") out.superAdmin = false;
        else if (arg === "--super-admin") out.superAdmin = true;
        else if (arg === "--allow-remote") out.allowRemote = true;
        else if (arg === "--quiet") out.quiet = true;
        else if (arg === "--email" && argv[i + 1]) out.email = argv[++i];
        else if (arg === "--password" && argv[i + 1]) out.password = argv[++i];
        else if (arg === "--name" && argv[i + 1]) out.fullName = argv[++i];
        else if (arg.startsWith("-")) {
            console.error(`Unknown argument: ${arg}`);
            process.exit(1);
        } else positional.push(arg);
    }

    if (positional[0]) out.email = positional[0];
    if (positional[1]) out.password = positional[1];

    out.email = out.email.trim().toLowerCase();
    return out;
}

function isLocalSupabaseUrl(url) {
    try {
        const { hostname } = new URL(url);
        const h = hostname.toLowerCase();
        return (
            h === "localhost" ||
            h === "127.0.0.1" ||
            h === "host.docker.internal" ||
            h.endsWith(".localhost")
        );
    } catch {
        return false;
    }
}

async function enableLocalOpenQuokProfileSeedFlag(admin) {
    const { data: existing, error: readErr } = await admin
        .from("module_configs")
        .select("config")
        .eq("module_name", "auto_launch")
        .maybeSingle();
    if (readErr) {
        throw new Error(`Failed to read auto_launch module config: ${readErr.message}`);
    }
    const merged = {
        ...(existing?.config && typeof existing.config === "object" ? existing.config : {}),
        SEED_OPENQUOK_BUSINESS_PROFILE_ON_ORG_CREATE: true,
        SEED_CHART_DEMO_LISTING_ON_LOCAL: true,
    };
    const { error: upsertErr } = await admin.from("module_configs").upsert(
        {
            module_name: "auto_launch",
            config: merged,
            updated_at: new Date().toISOString(),
        },
        { onConflict: "module_name" }
    );
    if (upsertErr) {
        throw new Error(`Failed to enable local OpenQuok profile seed flag: ${upsertErr.message}`);
    }
    logLine(
        "module_configs.auto_launch: SEED_OPENQUOK_BUSINESS_PROFILE_ON_ORG_CREATE and SEED_CHART_DEMO_LISTING_ON_LOCAL enabled."
    );
}

async function ensureChartDemoSampleProductUpdate(admin, listingOwnerUserId, listingOwnerEmail) {
    const { data: updateId, error: rpcErr } = await admin.rpc(
        "launch_showcase_ensure_dev_chart_demo_product_update",
        { p_author_user_id: listingOwnerUserId }
    );
    if (rpcErr) {
        throw new Error(`Failed to seed chart demo product update: ${rpcErr.message}`);
    }
    if (updateId) {
        logLine(
            `Chart demo product update ready on /products/${CHART_DEMO_LISTING_SLUG}#product-updates (update ${updateId}). Posted as ${listingOwnerEmail} (listing owner).`
        );
    } else {
        logLine(
            "Chart demo product update skipped (listing missing, author missing, or SEED_CHART_DEMO_LISTING_ON_LOCAL off)."
        );
    }
}

async function ensureChartDemoRateableCommunityNote(admin, peerNoteAuthorUserId, peerNoteAuthorEmail) {
    const { data: noteId, error: rpcErr } = await admin.rpc(
        "launch_showcase_ensure_dev_chart_demo_peer_note",
        { p_author_user_id: peerNoteAuthorUserId }
    );
    if (rpcErr) {
        throw new Error(`Failed to seed chart demo peer community note: ${rpcErr.message}`);
    }
    if (noteId) {
        logLine(
            `Chart demo peer community note ready (note ${noteId}, author ${peerNoteAuthorEmail}). Visible on /submit/new Notes; not rateable by the author.`
        );
    } else {
        logLine(
            "Chart demo peer community note skipped (listing missing or SEED_CHART_DEMO_LISTING_ON_LOCAL off)."
        );
    }
}

async function ensureSubmitSmokeCatalog(admin, chartDemoOrgId) {
    const { data: seededCount, error: catalogErr } = await admin.rpc(
        "launch_showcase_ensure_dev_submit_smoke_catalog",
        { p_organization_id: chartDemoOrgId }
    );
    if (catalogErr) {
        throw new Error(`Failed to seed submit smoke catalog: ${catalogErr.message}`);
    }
    const count = typeof seededCount === "number" ? seededCount : Number(seededCount ?? 0);
    if (count > 0) {
        logLine(
            `Submit smoke catalog ready (${count} listings at /products/smoke-*; chart demo org ${chartDemoOrgId}).`
        );
    } else {
        logLine(
            "Submit smoke catalog skipped (SEED_CHART_DEMO_LISTING_ON_LOCAL off or chart demo org unavailable)."
        );
    }
    return count;
}

async function ensureSubmitSmokeOwnerCommunityNotes(admin, listingOwnerUserId, listingOwnerEmail) {
    const { data: noteCount, error: rpcErr } = await admin.rpc(
        "launch_showcase_ensure_dev_submit_smoke_owner_notes",
        { p_author_user_id: listingOwnerUserId }
    );
    if (rpcErr) {
        throw new Error(`Failed to seed submit smoke owner community notes: ${rpcErr.message}`);
    }
    const count = typeof noteCount === "number" ? noteCount : Number(noteCount ?? 0);
    if (count > 0) {
        logLine(
            `Submit smoke owner community notes ready (${count} post groups, author ${listingOwnerEmail}). Rate from your main workspace on /submit/new.`
        );
    } else {
        logLine(
            "Submit smoke owner notes skipped (smoke listings missing, owner missing, or SEED_CHART_DEMO_LISTING_ON_LOCAL off)."
        );
    }
}

async function ensureChartDemoOwnerCommunityNote(admin, listingOwnerUserId, listingOwnerEmail) {
    const { data: noteId, error: rpcErr } = await admin.rpc(
        "launch_showcase_ensure_dev_chart_demo_owner_note",
        { p_author_user_id: listingOwnerUserId }
    );
    if (rpcErr) {
        throw new Error(`Failed to seed chart demo owner community note: ${rpcErr.message}`);
    }
    if (noteId) {
        logLine(
            `Chart demo owner community note ready (note ${noteId}, author ${listingOwnerEmail}). ${DEFAULT_TEST_MEMBER_EMAIL} can rate it on /submit/new → Notes (test member workspace).`
        );
    } else {
        logLine(
            "Chart demo owner community note skipped (listing missing, owner user missing, or SEED_CHART_DEMO_LISTING_ON_LOCAL off)."
        );
    }
}

async function findChartDemoListingEntryId(admin, organizationId) {
    const { data, error } = await admin
        .from("launch_showcase_entries")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("slug", CHART_DEMO_LISTING_SLUG)
        .maybeSingle();
    if (error) {
        throw new Error(`Failed to check chart demo listing: ${error.message}`);
    }
    return data?.id ?? null;
}

async function ensureChartDemoOrganization(admin) {
    const { data: seededOrg, error: seededOrgErr } = await admin
        .from("organizations")
        .select("id")
        .eq("id", LOCAL_CHART_DEMO_ORG_ID)
        .maybeSingle();
    if (seededOrgErr) {
        throw new Error(`Failed to resolve chart demo workspace: ${seededOrgErr.message}`);
    }
    if (seededOrg?.id) {
        return seededOrg.id;
    }
    const { error: insertErr } = await admin.from("organizations").insert({
        id: LOCAL_CHART_DEMO_ORG_ID,
        name: CHART_DEMO_ORG_NAME,
        description: "Local dev chart demo listing (community-note submit gate)",
    });
    if (insertErr) {
        throw new Error(`Failed to create chart demo workspace: ${insertErr.message}`);
    }
    logLine(`Created chart demo workspace ${CHART_DEMO_ORG_NAME} (${LOCAL_CHART_DEMO_ORG_ID}).`);
    return LOCAL_CHART_DEMO_ORG_ID;
}

async function ensureChartDemoListingWorkspace(admin, listingOwnerUserId, listingOwnerEmail) {
    const chartDemoOrgId = await ensureChartDemoOrganization(admin);

    const { error: joinErr } = await admin.from("user_organizations").upsert(
        {
            user_id: listingOwnerUserId,
            organization_id: chartDemoOrgId,
            role: "owner",
            disabled: false,
            updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,organization_id" }
    );
    if (joinErr) {
        throw new Error(`Failed to join chart demo workspace as listing owner: ${joinErr.message}`);
    }
    logLine(
        `Chart demo listing owner: ${listingOwnerEmail} (owner on workspace ${chartDemoOrgId}).`
    );

    const { data: entryId, error: seedErr } = await admin.rpc(
        "launch_showcase_ensure_dev_chart_demo_listing",
        { p_organization_id: chartDemoOrgId }
    );
    if (seedErr) {
        throw new Error(`Failed to seed chart demo listing: ${seedErr.message}`);
    }

    let listingEntryId = entryId ?? null;
    if (!listingEntryId) {
        listingEntryId = await findChartDemoListingEntryId(admin, chartDemoOrgId);
    }

    if (listingEntryId) {
        const verb = entryId ? "ready" : "already present";
        logLine(
            `Chart demo listing ${verb} at /products/${CHART_DEMO_LISTING_SLUG} (entry ${listingEntryId}).`
        );
    } else {
        logLine("Chart demo listing seed skipped (SEED_CHART_DEMO_LISTING_ON_LOCAL off or org unavailable).");
    }

    return { listingEntryId, chartDemoOrgId };
}

async function ensureOpenQuokMainBusinessProfilesForUser(admin, authUserId) {
    const { data: memberships, error: membErr } = await admin
        .from("user_organizations")
        .select("organization_id")
        .eq("user_id", authUserId);
    if (membErr) {
        throw new Error(`Failed to list workspaces for profile seed: ${membErr.message}`);
    }
    const orgIds = [
        ...new Set(
            (memberships ?? [])
                .map((row) => row.organization_id)
                .filter((id) => typeof id === "string" && id.length > 0)
        ),
    ];
    if (orgIds.length === 0) {
        console.warn("No workspace membership; skipped OpenQuok business profile seed.");
        return;
    }

    for (const orgId of orgIds) {
        const { data: profileId, error: seedErr } = await admin.rpc(
            "auto_launch_ensure_openquok_business_profile",
            { p_organization_id: orgId }
        );
        if (seedErr) {
            throw new Error(
                `Failed to ensure OpenQuok business profile for org ${orgId}: ${seedErr.message}`
            );
        }
        if (profileId) {
            logLine(`OpenQuok main business profile ready (${profileId}) for workspace ${orgId}.`);
        } else {
            logLine(`Workspace ${orgId}: main business profile unchanged or already present.`);
        }
    }
}

function printBootstrapSummary(args, chartDemo, testMember) {
    if (bootstrapQuiet) {
        console.log(`Bootstrap complete for ${args.email}.`);
        return;
    }
    console.log("");
    console.log("--- Sign in (day-to-day local dev) ---");
    console.log(`  email:    ${args.email}`);
    console.log(`  password: ${args.password}`);
    console.log("  Email is already verified (no separate verify-dev-user-email step needed).");
    if (args.superAdmin) {
        console.log(
            "  Platform super admin is enabled (no separate promote-platform-admin step needed unless you used a custom email and skipped bootstrap)."
        );
        console.log("  Sign out and sign in again if the app cached roles before promotion.");
    } else {
        console.log("  Super admin was skipped (--no-super-admin). Use db:local:promote-platform-admin if needed.");
    }
    console.log("");
    console.log("--- Chart demo (listing owner + submit gate) ---");
    if (chartDemo.listingEntryId) {
        console.log(`  Listing:   /products/${CHART_DEMO_LISTING_SLUG}`);
        console.log(`  Org id:    ${chartDemo.chartDemoOrgId}`);
        console.log(`  Owner:     ${args.email} (product reviews maker reply, submit gate as listing workspace)`);
        if (chartDemo.peerNoteAuthorEmail) {
            console.log(
                `  Submit gate smoke: ${chartDemo.peerNoteAuthorEmail} → post a note on chart demo; ${args.email} → dev-authored note on chart demo for member to rate.`
            );
            console.log(
                `  Listing-org members cannot rate on chart demo posts — ${args.email} posts notes on outside launches for gate credit; member rates dev note on /submit/new.`
            );
        }
        console.log(
            `  Reviews:   ${DEFAULT_TEST_MEMBER_EMAIL} can star/review; ${args.email} can post maker replies.`
        );
        console.log(
            `  Manager:   Account → switch workspace to "${CHART_DEMO_ORG_NAME}" → /account/products (listing is not on your default workspace).`
        );
    } else {
        console.log("  Chart demo listing was not seeded. Re-run bootstrap after db reset or check module_configs.auto_launch flags.");
    }
    console.log("");
    console.log("--- Test member (non-admin) ---");
    if (testMember?.email) {
        console.log(`  email:    ${testMember.email}`);
        console.log(`  password: ${testMember.password}`);
        console.log(
            `  Use for product reviews on /products/${CHART_DEMO_LISTING_SLUG}, submit gate (rate dev note on /submit/new → Notes), and other member flows.`
        );
    } else {
        console.log(`  Not seeded — run pnpm backend:db:bootstrap-local-test-member-user`);
    }
}

async function findAuthUserIdByEmail(admin, email) {
    return findAuthUserIdByEmailShared(admin, email);
}

function printHelp() {
    console.log(`Usage:
  pnpm backend:db:bootstrap-local-dev-user
  pnpm backend:db:bootstrap-local-dev-user -- [email] [password]
  pnpm backend:db:bootstrap-local-dev-user -- --email you@example.com --password 'Pass123456!' --name 'You'

Options:
  --email <email>       Default: ${DEFAULT_DEV_EMAIL} or LOCAL_DEV_BOOTSTRAP_EMAIL
  --password <password> Default: ${DEFAULT_DEV_PASSWORD} or LOCAL_DEV_BOOTSTRAP_PASSWORD
  --name <full name>    Default: ${DEFAULT_DEV_FULL_NAME}
  Test member defaults: ${DEFAULT_TEST_MEMBER_EMAIL} / LOCAL_DEV_TEST_MEMBER_* (see local_dev_bootstrap_constants.mjs)
  --super-admin         Set is_super_admin (default)
  --no-super-admin      Skip platform admin promotion
  --allow-remote        Allow non-localhost PUBLIC_SUPABASE_URL (dangerous)
  --quiet               Minimal output (errors only plus one-line summary)
  -h, --help            Show this help
`);
}

loadEnvFile(".env.development.local");
loadEnvFile(".env");

const args = parseArgs(process.argv);
bootstrapQuiet = args.quiet;
if (args.help) {
    printHelp();
    process.exit(0);
}

if (!args.email || args.password.length < 8) {
    console.error("Email required; password must be at least 8 characters.");
    process.exit(1);
}

const supabaseUrl = process.env.PUBLIC_SUPABASE_URL?.trim();
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY?.trim();

if (!supabaseUrl || !supabaseSecretKey) {
    console.error(
        "Set PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env.development.local"
    );
    process.exit(1);
}

if (!args.allowRemote && !isLocalSupabaseUrl(supabaseUrl)) {
    console.error(
        `Refusing to run against non-local Supabase URL (${supabaseUrl}). Use --allow-remote only if you intend to mutate a remote project.`
    );
    process.exit(1);
}

const admin = createClient(supabaseUrl, supabaseSecretKey);

logSection("Primary dev");

let authUserId = null;
const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: args.email,
    password: args.password,
    email_confirm: true,
    user_metadata: { full_name: args.fullName },
});

if (createErr) {
    const msg = createErr.message ?? "";
    const duplicate =
        /already registered|User already registered|duplicate/i.test(msg) ||
        createErr.status === 422;
    if (!duplicate) {
        console.error(`Failed to create auth user: ${msg}`);
        process.exit(1);
    }
    authUserId = await findAuthUserIdByEmail(admin, args.email);
    if (!authUserId) {
        console.error(`Auth user exists for ${args.email} but could not be resolved: ${msg}`);
        process.exit(1);
    }
    const { error: updateErr } = await admin.auth.admin.updateUserById(authUserId, {
        password: args.password,
        email_confirm: true,
        user_metadata: { full_name: args.fullName },
    });
    if (updateErr) {
        console.error(`Failed to refresh existing auth user: ${updateErr.message}`);
        process.exit(1);
    }
    logLine(`Refreshed existing auth user ${args.email}.`);
} else {
    authUserId = created?.user?.id ?? null;
    if (!authUserId) {
        console.error("Auth user created but no id returned.");
        process.exit(1);
    }
    logLine(`Created auth user ${args.email}.`);
}

const { error: upsertErr } = await admin.rpc("internal_upsert_user_from_auth", {
    p_id: authUserId,
    p_auth_id: authUserId,
    p_email: args.email,
    p_full_name: args.fullName,
});
if (upsertErr) {
    console.error(`Failed to ensure public.users row: ${upsertErr.message}`);
    process.exit(1);
}

// Auth admin API may confirm auth.users without syncing public.users (upsert leaves default false).
// Sign-in checks public.users.is_email_verified when EMAIL_ENABLED=true.
const { error: verifyErr } = await admin.rpc("internal_update_email_verification", {
    p_user_id: authUserId,
    p_is_verified: true,
});
if (verifyErr) {
    console.error(`Failed to mark email verified: ${verifyErr.message}`);
    process.exit(1);
}
logLine(`Email verified for ${args.email} (public.users.is_email_verified).`);

const { data: memberships, error: membErr } = await admin
    .from("user_organizations")
    .select("organization_id")
    .eq("user_id", authUserId)
    .limit(1);
if (membErr) {
    console.error(`Failed to check workspaces: ${membErr.message}`);
    process.exit(1);
}

if (!memberships?.length) {
    const { data: orgRows, error: orgErr } = await admin.rpc("internal_create_organization_with_owner", {
        p_user_id: authUserId,
        p_name: `${args.fullName}'s workspace`,
        p_description: "Local dev bootstrap",
    });
    if (orgErr) {
        console.error(`Failed to create default workspace: ${orgErr.message}`);
        process.exit(1);
    }
    const org = Array.isArray(orgRows) ? orgRows[0] : orgRows;
    logLine(`Created workspace: ${org?.name ?? "(unknown)"} (${org?.id ?? ""})`);
} else {
    logLine("Workspace membership already exists; skipped org creation.");
}

if (args.superAdmin) {
    const { error: promoteErr } = await admin.rpc("internal_set_is_super_admin", {
        p_email: args.email,
        p_is_super_admin: true,
    });
    if (promoteErr) {
        console.error(`Failed to promote platform admin: ${promoteErr.message}`);
        process.exit(1);
    }
    logLine("Platform super admin enabled.");
} else {
    logLine("Skipped platform super admin (--no-super-admin).");
}

let chartDemoResult = { listingEntryId: null, chartDemoOrgId: LOCAL_CHART_DEMO_ORG_ID };
let testMemberResult = null;

try {
    logSection("Local seed flags");
    await enableLocalOpenQuokProfileSeedFlag(admin);

    logSection("Chart demo (listing + workspace)");
    const chartDemoBase = await ensureChartDemoListingWorkspace(admin, authUserId, args.email);
    chartDemoResult = { ...chartDemoBase, peerNoteAuthorEmail: null };

    await ensureSubmitSmokeCatalog(admin, chartDemoBase.chartDemoOrgId);

    logSection("OpenQuok main business profile");
    await ensureOpenQuokMainBusinessProfilesForUser(admin, authUserId);

    logSection("Test member (non-admin)");
    const testMemberDefaults = resolveTestMemberCredentials(process.env);
    const memberPassword =
        process.env.LOCAL_DEV_TEST_MEMBER_PASSWORD?.trim() || args.password;
    testMemberResult = await ensureLocalTestMemberUser(
        admin,
        {
            email: testMemberDefaults.email,
            password: memberPassword,
            fullName: testMemberDefaults.fullName,
        },
        logLine
    );

    if (chartDemoResult.listingEntryId) {
        logSection("Chart demo product update");
        await ensureChartDemoSampleProductUpdate(admin, authUserId, args.email);
    }

    if (chartDemoResult.listingEntryId && testMemberResult?.authUserId) {
        logSection("Chart demo community notes (submit gate)");
        await ensureChartDemoOwnerCommunityNote(admin, authUserId, args.email);
        await ensureChartDemoRateableCommunityNote(
            admin,
            testMemberResult.authUserId,
            testMemberResult.email
        );
        chartDemoResult.peerNoteAuthorEmail = testMemberResult.email;
    }

    if (chartDemoResult.listingEntryId) {
        logSection("Submit smoke catalog (community targets)");
        await ensureSubmitSmokeOwnerCommunityNotes(admin, authUserId, args.email);
    }
} catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
}

printBootstrapSummary(args, chartDemoResult, testMemberResult);