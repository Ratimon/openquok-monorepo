import twitterText from "twitter-text";

import type { SocialProvider } from "../../integrations/social.integrations.interface.js";
import { extractFollowUpRepliesFromProviderSettingsObject } from "../dtos/PostDTO.js";
import {
    isVerifiedFromAdditionalSettings,
    parseAdditionalSettings,
} from "../integrations/additionalSettings.js";
import { blueskyGraphemeLength, validateBlueskyText } from "../../integrations/providers/bluesky/blueskyText.js";
import { resolveXSettings, isXArticleSettings, resolveXMaxCaptionLength } from "../../integrations/providers/x/xPublish.js";
import { stripComposerBodyForEditor } from "./stripComposerBodyForEditor.js";

const CROSS_ACCOUNT_PLUG_BUCKETS = ["threads", "x", "linkedin"] as const;

export type CaptionTextWithLabel = {
    text: string;
    label: string;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function providerCaptionDisplayName(providerIdentifier: string): string {
    const id = providerIdentifier.trim().toLowerCase();
    switch (id) {
        case "threads":
            return "Threads";
        case "x":
            return "X";
        case "linkedin":
            return "LinkedIn";
        case "linkedin-page":
            return "LinkedIn Page";
        case "instagram":
        case "instagram-business":
        case "instagram-standalone":
            return "Instagram";
        case "facebook":
            return "Facebook";
        case "tiktok":
            return "TikTok";
        case "youtube":
            return "YouTube";
        case "devto":
            return "Dev.to";
        case "bluesky":
            return "Bluesky";
        default:
            return providerIdentifier.trim() || "Channel";
    }
}

function pushCaptionText(out: CaptionTextWithLabel[], text: unknown, label: string): void {
    if (typeof text !== "string") return;
    if (!text.trim()) return;
    out.push({ text, label });
}

/**
 * Caption length after editor stripping: plain string length, or X weighted length when
 * `providerIdentifier` is `x`.
 */
export function measureProviderCaptionLength(
    providerIdentifier: string,
    strippedText: string,
    options?: { providerSettings?: unknown }
): number {
    const text = typeof strippedText === "string" ? strippedText : "";
    const id = providerIdentifier.trim().toLowerCase();
    if (id === "x") {
        const xSettings = resolveXSettings(options?.providerSettings ?? {});
        if (isXArticleSettings(xSettings)) {
            return text.length;
        }
        return twitterText.parseTweet(text).weightedLength;
    }
    if (id === "bluesky") {
        return blueskyGraphemeLength(text);
    }
    return text.length;
}

/** Channel caption cap, including X Verified (4000) vs standard (280). */
export function resolveProviderMaxLength(
    provider: Pick<SocialProvider, "maxLength">,
    additionalSettingsJson: string | null | undefined,
    options?: { providerIdentifier?: string; providerSettings?: unknown }
): number {
    const verified = isVerifiedFromAdditionalSettings(parseAdditionalSettings(additionalSettingsJson));
    const providerId = options?.providerIdentifier?.trim().toLowerCase() ?? "";
    if (providerId === "x") {
        return resolveXMaxCaptionLength(verified, resolveXSettings(options?.providerSettings ?? {}));
    }
    return provider.maxLength(verified);
}

export function validateProviderCaptionLength(input: {
    providerIdentifier: string;
    provider: Pick<SocialProvider, "maxLength" | "editor" | "name">;
    additionalSettings?: string | null;
    message: string;
    rawMessage?: string;
    providerSettings?: unknown;
    label?: string;
}): string | null {
    const providerId = input.providerIdentifier.trim().toLowerCase();
    const xSettings = providerId === "x" ? resolveXSettings(input.providerSettings ?? {}) : undefined;
    const isArticle = xSettings ? isXArticleSettings(xSettings) : false;
    const bodySource =
        isArticle && typeof input.rawMessage === "string" && input.rawMessage.trim()
            ? input.rawMessage
            : input.message;
    const stripped = isArticle
        ? stripComposerBodyForEditor("html", bodySource ?? "", { inlineImages: true })
        : stripComposerBodyForEditor(input.provider.editor ?? "normal", bodySource ?? "");
    if (!stripped) return null;
    if (providerId === "bluesky") {
        const blueskyError = validateBlueskyText(stripped);
        if (blueskyError) {
            const label =
                (input.label ?? `${input.provider.name} caption`).trim() || `${input.provider.name} caption`;
            return `${label} ${blueskyError}`;
        }
        return null;
    }

    const used = measureProviderCaptionLength(input.providerIdentifier, stripped, {
        providerSettings: input.providerSettings,
    });
    const max = resolveProviderMaxLength(input.provider, input.additionalSettings, {
        providerIdentifier: input.providerIdentifier,
        providerSettings: input.providerSettings,
    });
    if (used <= max) return null;

    const label = (input.label ?? `${input.provider.name} caption`).trim() || `${input.provider.name} caption`;
    return `${label} exceeds ${max} characters (${used}/${max}).`;
}

/**
 * Secondary caption bodies that publish with a scheduled post: follow-up replies, Threads
 * finisher / delayed engagement, and cross-account plug comments.
 */
export function collectCaptionTextsFromProviderSettings(
    providerIdentifier: string,
    providerSettings: Record<string, unknown> | null | undefined,
    displayName = providerCaptionDisplayName(providerIdentifier)
): CaptionTextWithLabel[] {
    const out: CaptionTextWithLabel[] = [];
    if (!providerSettings || typeof providerSettings !== "object") return out;

    const replies = extractFollowUpRepliesFromProviderSettingsObject(providerSettings, providerIdentifier);
    for (const reply of replies) {
        pushCaptionText(out, reply.message, `${displayName} follow-up reply`);
    }

    const id = providerIdentifier.trim().toLowerCase();
    if (id === "threads") {
        const threads = isPlainObject(providerSettings.threads) ? providerSettings.threads : null;
        if (threads) {
            if (threads.enabled === true) {
                pushCaptionText(out, threads.message, `${displayName} thread finisher`);
            }
            const engagement = isPlainObject(threads.internalEngagementPlug)
                ? threads.internalEngagementPlug
                : null;
            if (engagement?.enabled === true) {
                pushCaptionText(out, engagement.message, `${displayName} delayed engagement`);
            }
        }
    }

    for (const bucket of CROSS_ACCOUNT_PLUG_BUCKETS) {
        const bucketSettings = providerSettings[bucket];
        if (!isPlainObject(bucketSettings)) continue;
        const plugs = bucketSettings.crossAccountPlugs;
        if (!Array.isArray(plugs)) continue;
        for (const plug of plugs) {
            if (!isPlainObject(plug)) continue;
            const fields = isPlainObject(plug.fields) ? plug.fields : null;
            pushCaptionText(out, fields?.comment, `${displayName} cross-account plug comment`);
        }
    }

    return out;
}

export function validateScheduledCaptionsForIntegration(input: {
    providerIdentifier: string;
    provider: Pick<SocialProvider, "maxLength" | "editor" | "name">;
    additionalSettings?: string | null;
    mainMessage: string;
    mainRawMessage?: string;
    providerSettings?: Record<string, unknown> | null;
}): string | null {
    const { providerIdentifier, provider, additionalSettings, mainMessage, mainRawMessage, providerSettings } =
        input;
    const shared = { providerIdentifier, provider, additionalSettings, providerSettings };

    const mainError = validateProviderCaptionLength({
        ...shared,
        message: mainMessage,
        rawMessage: mainRawMessage,
        label: `${provider.name} caption`,
    });
    if (mainError) return mainError;

    const secondaries = collectCaptionTextsFromProviderSettings(
        providerIdentifier,
        providerSettings,
        provider.name
    );
    for (const { text, label } of secondaries) {
        const error = validateProviderCaptionLength({
            ...shared,
            message: text,
            label,
        });
        if (error) return error;
    }

    return null;
}
