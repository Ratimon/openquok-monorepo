import { buildPublicIntegrationProfileUrl } from "./buildPublicIntegrationProfileUrl";

export type LaunchShowcasePublicConnectedChannelDto = {
    identifier: string;
    platform: string | null;
    label: string;
    displayHandle: string | null;
    profileUrl: string | null;
};

const SHOWCASE_PLATFORM_BY_PROVIDER: Record<string, string> = {
    x: "x",
    twitter: "x",
    youtube: "youtube",
    facebook: "facebook",
    instagram: "instagram",
    "instagram-business": "instagram",
    "instagram-standalone": "instagram",
    threads: "threads",
    tiktok: "tiktok",
};

function showcasePlatformForProvider(providerIdentifier: string): string | null {
    const id = providerIdentifier.trim().toLowerCase();
    return SHOWCASE_PLATFORM_BY_PROVIDER[id] ?? null;
}

export function buildLaunchShowcasePublicConnectedChannels(
    rows: Array<{
        name: string;
        provider_identifier: string;
        profile: string | null;
        internal_id: string;
    }>
): LaunchShowcasePublicConnectedChannelDto[] {
    const out: LaunchShowcasePublicConnectedChannelDto[] = [];
    for (const row of rows) {
        const identifier = row.provider_identifier.trim().toLowerCase();
        if (!identifier) continue;
        const displayHandle = row.profile?.trim() || null;
        const profileUrl = buildPublicIntegrationProfileUrl(
            row.provider_identifier,
            row.profile,
            row.internal_id
        );
        const label = row.name?.trim() || displayHandle || identifier;
        out.push({
            identifier,
            platform: showcasePlatformForProvider(identifier),
            label,
            displayHandle,
            profileUrl,
        });
    }
    out.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
    return out;
}