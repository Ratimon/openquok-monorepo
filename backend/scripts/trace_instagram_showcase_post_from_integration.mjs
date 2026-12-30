#!/usr/bin/env node
/**
 * Trace Instagram showcase lookup (local dev).
 *
 * Usage:
 *   node scripts/trace_instagram_showcase_post_from_integration.mjs <integration-id> <post-url>
 *   node scripts/trace_instagram_showcase_post_from_integration.mjs <ig-user-id> <access-token> <post-url> [provider-identifier]
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";

import { config } from "../dist/config/GlobalConfig.js";
import { decryptIntegrationSecret } from "../dist/utils/auth/integrationTokenCrypto.js";
import {
    fetchInstagramOwnedPostById,
    instagramGraphRootForProvider,
} from "../dist/integrations/providers/instagram/launchShowcaseOwnedPosts.js";
import { metaGraphIdFromPublicUrl } from "../dist/integrations/providers/meta/metaGraphPublicUrlLookup.js";
import { parseSocialPostUrl } from "../dist/utils/launchShowcase/launchShowcaseIngest.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

const INSTAGRAM_PROVIDER_IDS = new Set(["instagram", "instagram-business", "instagram-standalone"]);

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

function isInstagramProvider(identifier) {
    const id = String(identifier ?? "")
        .trim()
        .toLowerCase();
    return INSTAGRAM_PROVIDER_IDS.has(id);
}

loadEnvFile(".env.development.local");
loadEnvFile(".env.development");

const argv = process.argv.slice(2);
if (argv.length !== 2 && argv.length !== 3 && argv.length !== 4) {
    console.error(
        "Usage:\n" +
            "  node scripts/trace_instagram_showcase_post_from_integration.mjs <integration-id> <post-url>\n" +
            "  node scripts/trace_instagram_showcase_post_from_integration.mjs <ig-user-id> <access-token> <post-url> [provider-identifier]"
    );
    process.exit(1);
}

let igUserId;
let token;
let postUrl;
let providerIdentifier;

if (argv.length === 2) {
    const [integrationId, url] = argv;
    postUrl = url;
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
    if (!isInstagramProvider(row.provider_identifier)) {
        console.error("Integration is not an Instagram channel (instagram / instagram-business / instagram-standalone)");
        process.exit(1);
    }
    if (row.deleted_at) {
        console.error("Integration is soft-deleted; reconnect or pick the active channel row.");
        process.exit(1);
    }

    const keyMaterial =
        (config.integrations && config.integrations.tokenEncryptionKey) || config.security.secret;
    token = decryptIntegrationSecret(row.token, keyMaterial) ?? "";
    igUserId = row.internal_id?.trim() ?? "";
    providerIdentifier = row.provider_identifier?.trim() ?? "instagram-business";
} else {
    [igUserId, token, postUrl] = argv;
    providerIdentifier = argv[3]?.trim() || "instagram-business";
    if (!isInstagramProvider(providerIdentifier)) {
        console.error("provider-identifier must be instagram, instagram-business, or instagram-standalone");
        process.exit(1);
    }
}

console.log("igUserId:", igUserId);
console.log("providerIdentifier:", providerIdentifier);

const parsed = parseSocialPostUrl(postUrl);
if (!parsed) {
    console.error("Step parseSocialPostUrl: unsupported or invalid post URL");
    process.exit(2);
}
if (parsed.platform !== "instagram") {
    console.error("Step parseSocialPostUrl: URL is not Instagram", parsed.platform);
    process.exit(2);
}
console.log("parseSocialPostUrl:", JSON.stringify(parsed, null, 2));

const graphRoot = instagramGraphRootForProvider(providerIdentifier);
console.log("graphRoot:", graphRoot);

const lookupUrl = parsed.graphLookupUrl?.trim() || postUrl;
const mediaId = await metaGraphIdFromPublicUrl(graphRoot, token, lookupUrl);
if (!mediaId) {
    console.error("Step metaGraphIdFromPublicUrl: could not resolve media id from", lookupUrl);
    process.exit(2);
}
console.log("resolvedMediaId:", mediaId);

const owned = await fetchInstagramOwnedPostById({
    accessToken: token,
    igUserId,
    mediaId,
    providerIdentifier,
});

if (!owned) {
    console.error("Step fetchInstagramOwnedPostById: not found or not owned by this ig user");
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
        },
        null,
        2
    )
);