export type ResolvedFacebookPublishSettings = {
    postType: "post" | "story";
    url?: string;
    isAiGenerated: boolean;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readBool(source: Record<string, unknown>, ...keys: string[]): boolean {
    for (const key of keys) {
        const value = source[key];
        if (value === true || value === "true") return true;
    }
    return false;
}

function readPostType(source: Record<string, unknown>): "post" | "story" {
    const pt = source.postType ?? source.post_type;
    return pt === "story" ? "story" : "post";
}

function readUrl(source: Record<string, unknown>): string | undefined {
    const url = source.url;
    return typeof url === "string" && url.trim() ? url.trim() : undefined;
}

/**
 * Resolves Facebook Page publish settings from scheduled post `PostDetails.settings`.
 *
 * Accepts flat keys on `settings.providerSettings` and nested `settings.providerSettings.facebook`
 * (web composer bucket). Legacy flat `settings.facebook` is also supported.
 */
export function resolveFacebookPublishSettings(settings: unknown): ResolvedFacebookPublishSettings {
    let source: Record<string, unknown> = {};

    if (isPlainObject(settings)) {
        source = { ...settings };
        const providerSettings = settings.providerSettings;
        if (isPlainObject(providerSettings)) {
            const { facebook: facebookBucket, ...flatProviderSettings } = providerSettings;
            source = { ...source, ...flatProviderSettings };
            if (isPlainObject(facebookBucket)) {
                source = { ...source, ...facebookBucket };
            }
        } else if (isPlainObject(settings.facebook)) {
            source = { ...source, ...settings.facebook };
        }
    }

    return {
        postType: readPostType(source),
        url: readUrl(source),
        isAiGenerated: readBool(source, "is_ai_generated", "isAiGenerated"),
    };
}