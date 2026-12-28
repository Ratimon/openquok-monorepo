import {
    CommunityNotePromptValidationError,
    formatCommunityNoteExcerpt,
    getPromptQuestionTextByKey,
    isKnownPromptKey,
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS,
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
    resolveCommunityNotePrompt as resolveCommunityNotePromptShared,
    type LaunchShowcaseCommunityNotePromptKey,
    type LaunchShowcaseCommunityNotePromptPreset,
} from "openquok-common";

import { AppError } from "../../errors/AppError";

export const LAUNCH_SHOWCASE_PRODUCT_REVIEW_BODY_MAX_LENGTH = 4_000;
export const LAUNCH_SHOWCASE_PRODUCT_REVIEW_MIN_RATINGS_FOR_AVERAGE = 3;
export const LAUNCH_SHOWCASE_PRODUCT_REVIEW_REPORT_AUTO_HIDE_THRESHOLD = 3;

export {
    formatCommunityNoteExcerpt,
    getPromptQuestionTextByKey,
    isKnownPromptKey,
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
    type LaunchShowcaseCommunityNotePromptKey,
};

export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPTS: LaunchShowcaseCommunityNotePromptPreset[] =
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS;

export function resolveCommunityNotePrompt(input: {
    promptKey: string;
    questionText?: string | null;
}): { promptKey: LaunchShowcaseCommunityNotePromptKey; questionText: string } {
    try {
        return resolveCommunityNotePromptShared(input);
    } catch (error) {
        if (error instanceof CommunityNotePromptValidationError) {
            throw new AppError(error.message, 400);
        }
        throw error;
    }
}

/** Mirrors `launch_showcase_slugify_tag` in Postgres (product tag hub slugs). */
export function slugifyLaunchProductTag(label: string): string {
    const trimmed = label.trim();
    if (!trimmed) return "";
    const slug = trimmed
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    return slug;
}

export function tagsFromProfileData(profileData: Record<string, unknown> | null | undefined): string[] {
    const raw = profileData?.tags;
    if (!Array.isArray(raw)) return [];
    return raw.filter((t): t is string => typeof t === "string" && t.trim().length > 0);
}

export function pricingLabelFromProfileData(
    profileData: Record<string, unknown> | null | undefined
): string | null {
    const pricing = profileData?.pricing as { label?: string } | undefined;
    const label = pricing?.label;
    return typeof label === "string" && label.trim() ? label.trim() : null;
}