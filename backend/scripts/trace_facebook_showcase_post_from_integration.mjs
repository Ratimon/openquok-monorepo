#!/usr/bin/env node
/**
 * Trace Facebook showcase lookup using a workspace integration id (local dev).
 *
 * Usage:
 *   node scripts/trace_facebook_showcase_post_from_integration.mjs <integration-id> <post-url>
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";

import { config } from "../dist/config/GlobalConfig.js";
import { decryptIntegrationSecret } from "../dist/utils/auth/integrationTokenCrypto.js";
import { fetchFacebookOwnedPostById } from "../dist/integrations/providers/facebook/launchShowcaseOwnedPosts.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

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

loadEnvFile(".env.development.local");
loadEnvFile(".env.development");

const [integrationId, postUrl] = process.argv.slice(2);
if (!integrationId || !postUrl) {
    console.error(
        "Usage: node scripts/trace_facebook_showcase_post_from_integration.mjs <integration-id> <post-url>"
    );
    process.exit(1);
}

const sb = createClient(process.env.PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
const { data: row, error } = await sb
    .from("integrations")
    .select("internal_id, token, deleted_at, provider_identifier")
    .eq("id", integrationId)
    .maybeSingle();

if (error || !row) {
    console.error("Integration not found", error?.message ?? "");
    process.exit(1);
}
if (row.provider_identifier !== "facebook") {
    console.error("Integration is not facebook");
    process.exit(1);
}
if (row.deleted_at) {
    console.error("Integration is soft-deleted; reconnect or pick the active Openquok row.");
    process.exit(1);
}

const keyMaterial =
    (config.integrations && config.integrations.tokenEncryptionKey) || config.security.secret;
const token = decryptIntegrationSecret(row.token, keyMaterial) ?? "";
const pageId = row.internal_id?.trim() ?? "";

console.log("pageId:", pageId);
const owned = await fetchFacebookOwnedPostById({
    accessToken: token,
    pageId,
    postId: postUrl,
    permalinkUrl: postUrl,
});

if (!owned) {
    console.error("Result: not found");
    process.exit(2);
}

console.log(
    JSON.stringify(
        {
            externalId: owned.externalId,
            captionPreview: owned.caption.slice(0, 200),
            captionLength: owned.caption.length,
            postUrl: owned.postUrl,
        },
        null,
        2
    )
);