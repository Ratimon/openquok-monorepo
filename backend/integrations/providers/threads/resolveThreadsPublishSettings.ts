function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type ResolvedThreadsPublishSettings = {
    made_with_ai: boolean;
};

const DEFAULT_PUBLISH_SETTINGS: ResolvedThreadsPublishSettings = {
    made_with_ai: false,
};

function readBool(source: Record<string, unknown>, ...keys: string[]): boolean {
    for (const key of keys) {
        const value = source[key];
        if (value === true || value === "true") return true;
    }
    return false;
}

/**
 * Resolves Threads publish settings from scheduled post `PostDetails.settings`.
 *
 * Accepts flat CLI keys on `settings.providerSettings` (`made_with_ai`, …),
 * nested `settings.providerSettings.threads` (`madeWithAi`, …), and legacy `settings.threads`.
 */
export function resolveThreadsPublishSettings(postDetailsSettings: unknown): ResolvedThreadsPublishSettings {
    if (!isPlainObject(postDetailsSettings)) {
        return { ...DEFAULT_PUBLISH_SETTINGS };
    }

    let source: Record<string, unknown> = { ...postDetailsSettings };
    let threadsBucket: Record<string, unknown> | null = null;

    const providerSettings = postDetailsSettings.providerSettings;
    if (isPlainObject(providerSettings)) {
        const { threads: nestedThreads, ...flatProviderSettings } = providerSettings;
        source = { ...source, ...flatProviderSettings };
        if (isPlainObject(nestedThreads)) {
            threadsBucket = nestedThreads;
            source = { ...source, ...nestedThreads };
        }
    } else if (isPlainObject(postDetailsSettings.threads)) {
        threadsBucket = postDetailsSettings.threads;
        source = { ...source, ...postDetailsSettings.threads };
    }

    let made_with_ai = readBool(source, "made_with_ai", "madeWithAi");
    if (threadsBucket && ("made_with_ai" in threadsBucket || "madeWithAi" in threadsBucket)) {
        made_with_ai = readBool(threadsBucket, "made_with_ai", "madeWithAi");
    }

    return { made_with_ai };
}

/** Meta `is_made_with_ai` applies to text/single-media and carousel parent — not carousel children. */
export function shouldAppendThreadsMadeWithAi(opts: {
    enabled: boolean;
    isCarouselChild: boolean;
}): boolean {
    return opts.enabled && !opts.isCarouselChild;
}

export function appendThreadsMadeWithAiToForm(
    form: FormData,
    opts: { enabled: boolean; isCarouselChild: boolean }
): void {
    if (shouldAppendThreadsMadeWithAi(opts)) {
        form.append("is_made_with_ai", "true");
    }
}