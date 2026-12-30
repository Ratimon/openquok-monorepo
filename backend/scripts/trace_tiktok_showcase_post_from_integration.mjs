#!/usr/bin/env node
/**
 * Trace TikTok showcase lookup (local dev).
 *
 * Usage:
 *   node scripts/trace_tiktok_showcase_post_from_integration.mjs <integration-id> <post-url>
 *   node scripts/trace_tiktok_showcase_post_from_integration.mjs <access-token> <post-url> [username-without-@]
 *
 * Two-arg mode treats the first argument as an integration id when it is a UUID; otherwise
 * access-token + post-url.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";

import { config } from "../dist/config/GlobalConfig.js";
import { decryptIntegrationSecret } from "../dist/utils/auth/integrationTokenCrypto.js";
import { fetchTiktokOwnedPostById } from "../dist/integrations/providers/tiktok/launchShowcaseOwnedPosts.js";
import { parseSocialPostUrl } from "../dist/utils/launchShowcase/launchShowcaseIngest.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

const INTEGRATION_ID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function loadEnvFile(relativePath) {
    const fullPath = path.join(backendRoot, relativePath);
    if (!fs.existsSync(fullPath)) return;
    for (const line of fs.readFileSync(fullPath, "utf8").split("\n")) {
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
        if (process.env[key] === undefined) process.env[key] = value;
    }
}

function isTiktokIntegrationId(value) {
    return INTEGRATION_ID_RE.test(String(value ?? "").trim());
}

loadEnvFile(".env.development.local");
loadEnvFile(".env.development");

const argv = process.argv.slice(2);
if (argv.length < 2 || argv.length > 3) {
    console.error(
        "Usage:\n" +
            "  node scripts/trace_tiktok_showcase_post_from_integration.mjs <integration-id> <post-url>\n" +
            "  node scripts/trace_tiktok_showcase_post_from_integration.mjs <access-token> <post-url> [username-without-@]"
    );
    process.exit(1);
}

if (argv.length === 3 && isTiktokIntegrationId(argv[0])) {
    console.error("Integration mode accepts exactly two arguments: <integration-id> <post-url>");
    process.exit(1);
}

let token;
let postUrl;
let username = null;

if (argv.length === 2 && isTiktokIntegrationId(argv[0])) {
    const [integrationId, url] = argv;
    postUrl = url;
    const sb = createClient(process.env.PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
    const { data: row, error } = await sb
        .from("integrations")
        .select("token, deleted_at, provider_identifier, name")
        .eq("id", integrationId)
        .maybeSingle();

    if (error || !row) {
        console.error("Integration not found", error?.message ?? "");
        process.exit(1);
    }
    if (row.provider_identifier !== "tiktok") {
        console.error("Integration is not tiktok");
        process.exit(1);
    }
    if (row.deleted_at) {
        console.error("Integration is soft-deleted; reconnect or pick the active channel row.");
        process.exit(1);
    }

    const keyMaterial =
        (config.integrations && config.integrations.tokenEncryptionKey) || config.security.secret;
    token = decryptIntegrationSecret(row.token, keyMaterial) ?? "";
    username = row.name?.replace(/^@/, "").trim() || null;
    console.log("integrationId:", integrationId);
    if (username) console.log("username:", username);
} else {
    [token, postUrl] = argv;
    username = argv[2]?.replace(/^@/, "").trim() || null;
}

const parsed = parseSocialPostUrl(postUrl);
if (!parsed) {
    console.error("Step parseSocialPostUrl: unsupported or invalid post URL");
    process.exit(2);
}
if (parsed.platform !== "tiktok") {
    console.error("Step parseSocialPostUrl: URL is not TikTok", parsed.platform);
    process.exit(2);
}
console.log("parseSocialPostUrl:", JSON.stringify(parsed, null, 2));

const owned = await fetchTiktokOwnedPostById({
    accessToken: token,
    videoId: parsed.externalId,
    username,
});

if (!owned) {
    console.error("Step fetchTiktokOwnedPostById: not found or not owned by this TikTok account");
    process.exit(2);
}

console.log(
    JSON.stringify(
        {
            externalId: owned.externalId,
            mediaKind: owned.mediaKind,
            captionPreview: owned.caption.slice(0, 200),
            captionLength: owned.caption.length,
            postUrl: owned.postUrl,
            previewSourceUrl: owned.previewSourceUrl ?? null,
            publishedAt: owned.publishedAt,
        },
        null,
        2
    )
);