import type { YoutubeResolvedPublishSettings } from "./resolveYoutubeSettings";

export function buildYoutubeVideoInsertStatus(
    settings: Pick<YoutubeResolvedPublishSettings, "privacyStatus" | "selfDeclaredMadeForKids" | "made_with_ai">
): {
    privacyStatus: YoutubeResolvedPublishSettings["privacyStatus"];
    selfDeclaredMadeForKids: boolean;
    containsSyntheticMedia?: true;
} {
    const status = {
        privacyStatus: settings.privacyStatus,
        selfDeclaredMadeForKids: settings.selfDeclaredMadeForKids,
    };
    if (settings.made_with_ai) {
        return { ...status, containsSyntheticMedia: true };
    }
    return status;
}