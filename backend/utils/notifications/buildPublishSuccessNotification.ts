import { resolveDevtoSettings } from "../../integrations/providers/devto/resolveDevtoSettings.js";
import { resolveTiktokSettings } from "../../integrations/providers/tiktok/resolveTiktokSettings.js";
import { isXArticleSettings, resolveXSettings } from "../../integrations/providers/x/xPublish.js";
import type { PostDetails } from "../../integrations/social.integrations.interface.js";

function providerSettingsFromPost(details: PostDetails): Record<string, unknown> {
    const settings = details.settings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return {};
    const root = settings as Record<string, unknown>;
    const nested = root.providerSettings;
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
        return nested as Record<string, unknown>;
    }
    return root;
}

function providerDisplayName(identifier: string): string {
    const id = identifier.trim().toLowerCase();
    if (id === "devto") return "Dev.to";
    if (id === "x") return "X";
    if (id === "tiktok") return "TikTok";
    return identifier;
}

export type PublishSuccessNotification = { subject: string; message: string };

/**
 * Subject/body for post-publish email. Distinguishes live posts from platform drafts
 * (X article draft, Dev.to draft, TikTok inbox/upload handoff).
 */
export function buildPublishSuccessNotification(input: {
    providerIdentifier: string;
    channelName: string;
    releaseUrl?: string | null;
    postDetails: PostDetails;
    postResponseStatus?: string;
}): PublishSuccessNotification {
    const label = providerDisplayName(input.providerIdentifier);
    const atUrl = input.releaseUrl?.trim() ? ` at ${input.releaseUrl.trim()}` : "";
    const settings = providerSettingsFromPost(input.postDetails);
    const id = input.providerIdentifier.trim().toLowerCase();

    if (id === "x") {
        const xSettings = resolveXSettings(settings);
        if (isXArticleSettings(xSettings) && xSettings.article_status === "draft") {
            return {
                subject: `Your ${label} article draft is ready to edit`,
                message:
                    `OpenQuok saved your long-form article as a draft on ${label}${atUrl}. ` +
                    `Open the link on X for web to finish editing and publish when ready. ` +
                    `Draft articles do not appear on your public timeline until you publish on X.`,
            };
        }
    }

    if (id === "devto") {
        const devto = resolveDevtoSettings({ providerSettings: settings });
        if (!devto.published) {
            return {
                subject: `Your ${label} article draft is ready to edit`,
                message:
                    `OpenQuok created an unpublished draft on ${label}${atUrl}. ` +
                    `Open Dev.to to edit, add images, and click Publish when you are ready. ` +
                    `This post is not in public feeds until you publish in the Dev.to editor.`,
            };
        }
    }

    if (id === "tiktok") {
        const tiktok = resolveTiktokSettings({ providerSettings: settings });
        const inbox =
            input.postResponseStatus === "SEND_TO_USER_INBOX" ||
            tiktok.content_posting_method === "UPLOAD";
        if (inbox) {
            return {
                subject: `Finish your ${label} post in the TikTok app`,
                message:
                    `OpenQuok sent your video to ${label}${atUrl ? atUrl : ""}. ` +
                    `Open the TikTok app, find the draft in your inbox or uploads, add sounds or edits if needed, then publish from TikTok.`,
            };
        }
    }

    return {
        subject: `Your post has been published on ${label}`,
        message: `Your post has been published on ${label}${atUrl}`,
    };
}