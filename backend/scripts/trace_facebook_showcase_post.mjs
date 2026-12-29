#!/usr/bin/env node
/**
 * Trace Facebook showcase post lookup against live Graph (local debugging).
 *
 * Usage:
 *   node scripts/trace_facebook_showcase_post.mjs <page-id> <page-access-token> <post-url>
 */
import { fetchFacebookOwnedPostById } from "../dist/integrations/providers/facebook/launchShowcaseOwnedPosts.js";

const [pageId, token, postUrl] = process.argv.slice(2);
if (!pageId || !token || !postUrl) {
    console.error(
        "Usage: node scripts/trace_facebook_showcase_post.mjs <page-id> <page-access-token> <post-url>"
    );
    process.exit(1);
}

const owned = await fetchFacebookOwnedPostById({
    accessToken: token,
    pageId,
    postId: postUrl,
    permalinkUrl: postUrl,
});

if (!owned) {
    console.error("Result: not found (null)");
    process.exit(2);
}

console.log(
    JSON.stringify(
        {
            externalId: owned.externalId,
            captionPreview: owned.caption.slice(0, 160),
            captionLength: owned.caption.length,
            postUrl: owned.postUrl,
            mediaKind: owned.mediaKind,
        },
        null,
        2
    )
);