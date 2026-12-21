#!/usr/bin/env node
/**
 * Local-only: create or refresh a non-admin test member (separate workspace).
 * Use for product reviews, RBAC, and flows that should not run as the primary dev admin.
 *
 * Usage (from repo root):
 *   pnpm backend:db:bootstrap-local-test-member-user
 *
 * Defaults: see scripts/lib/local_dev_bootstrap_constants.mjs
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
    DEFAULT_TEST_MEMBER_EMAIL,
    DEFAULT_TEST_MEMBER_FULL_NAME,
    DEFAULT_TEST_MEMBER_PASSWORD,
    resolveTestMemberCredentials,
} from "./lib/local_dev_bootstrap_constants.mjs";
import { ensureLocalTestMemberUser } from "./lib/local_dev_bootstrap_members.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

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
    const defaults = resolveTestMemberCredentials(process.env);
    const out = {
        email: defaults.email,
        password: defaults.password,
        fullName: defaults.fullName,
        allowRemote: false,
        help: false,
    };
    for (let i = 2; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "-h" || arg === "--help") out.help = true;
        else if (arg === "--allow-remote") out.allowRemote = true;
        else if (arg === "--email" && argv[i + 1]) out.email = argv[++i];
        else if (arg === "--password" && argv[i + 1]) out.password = argv[++i];
        else if (arg === "--name" && argv[i + 1]) out.fullName = argv[++i];
        else if (arg.startsWith("-")) {
            console.error(`Unknown argument: ${arg}`);
            process.exit(1);
        }
    }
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

function printHelp() {
    console.log(`Usage:
  pnpm backend:db:bootstrap-local-test-member-user
  pnpm backend:db:bootstrap-local-test-member-user -- --email ${DEFAULT_TEST_MEMBER_EMAIL} --password '${DEFAULT_TEST_MEMBER_PASSWORD}'

Options:
  --email <email>       Default: ${DEFAULT_TEST_MEMBER_EMAIL} or LOCAL_DEV_TEST_MEMBER_EMAIL
  --password <password> Default: ${DEFAULT_TEST_MEMBER_PASSWORD} or LOCAL_DEV_TEST_MEMBER_PASSWORD / LOCAL_DEV_BOOTSTRAP_PASSWORD
  --name <full name>    Default: ${DEFAULT_TEST_MEMBER_FULL_NAME}
  --allow-remote        Allow non-localhost PUBLIC_SUPABASE_URL (dangerous)
  -h, --help            Show this help
`);
}

loadEnvFile(".env.development.local");
loadEnvFile(".env");

const args = parseArgs(process.argv);
if (args.help) {
    printHelp();
    process.exit(0);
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

try {
    console.log("--- Local test member ---");
    const member = await ensureLocalTestMemberUser(
        admin,
        {
            email: args.email,
            password: args.password,
            fullName: args.fullName,
        },
        (msg) => console.log(msg)
    );
    console.log("");
    console.log("--- Sign in (non-admin test member) ---");
    console.log(`  email:    ${member.email}`);
    console.log(`  password: ${member.password}`);
    console.log("  Not a platform super admin — use for reviews and member-only flows.");
    console.log("");
    console.log("--- Suggested flows ---");
    console.log(
        `  Product reviews: sign in as this user, open /products/${CHART_DEMO_LISTING_SLUG}, rate or review (not the listing owner).`
    );
    console.log(
        `  Primary admin dev: ${process.env.LOCAL_DEV_BOOTSTRAP_EMAIL?.trim() || DEFAULT_DEV_EMAIL} — run db:local:bootstrap-dev-user for chart demo + admin.`
    );
} catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
}