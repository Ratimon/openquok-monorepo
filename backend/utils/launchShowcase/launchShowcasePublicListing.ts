import {
    type BusinessProfilePricingPage,
    type BusinessProfilePricingPlan,
    type BusinessProfilePricingType,
    normalizeBusinessProfileData,
    normalizeBusinessProfilePricingPage,
} from "openquok-common";
import { resolveAutoLaunchProfileImageUrl } from "../images/autoLaunchProfileMediaImages";
import { pricingLabelFromProfileData, tagsFromProfileData } from "./launchShowcaseCommunity";

type ProfileData = Record<string, unknown>;

export type LaunchShowcasePublicProductPricingPlanFields = {
    name: string;
    priceAmount: number | null;
    priceCurrency: string | null;
    pricePeriod: BusinessProfilePricingPlan["price_period"];
    priceDisplay: string | null;
    description: string | null;
    features: string[];
    highlighted: boolean;
    sortOrder: number;
};

export type LaunchShowcasePublicProductPricingPageFields = {
    summary: string | null;
    sourceUrl: string | null;
    verifiedAt: string | null;
    plans: LaunchShowcasePublicProductPricingPlanFields[];
};

function pricingTypeFromProfileData(data: ProfileData): BusinessProfilePricingType | null {
    const raw = data.pricing_type;
    if (raw === "free" || raw === "freemium" || raw === "paid") return raw;
    return null;
}

function pricingPageFromProfileData(data: ProfileData): LaunchShowcasePublicProductPricingPageFields {
    const normalized = normalizeBusinessProfilePricingPage(data.pricing_page) ?? null;
    const page: BusinessProfilePricingPage | null = normalized ?? null;
    const plans = (page?.plans ?? []).map((plan, index): LaunchShowcasePublicProductPricingPlanFields => ({
        name: plan.name,
        priceAmount: plan.price_amount ?? null,
        priceCurrency: plan.price_currency?.trim() || null,
        pricePeriod: plan.price_period ?? null,
        priceDisplay: plan.price_display?.trim() || null,
        description: plan.description?.trim() || null,
        features: plan.features ?? [],
        highlighted: plan.highlighted === true,
        sortOrder: plan.sort_order ?? index,
    }));
    plans.sort((a, b) => a.sortOrder - b.sortOrder);
    return {
        summary: page?.summary?.trim() || null,
        sourceUrl: page?.source_url?.trim() || null,
        verifiedAt: page?.verified_at?.trim() || null,
        plans,
    };
}

export type LaunchShowcasePublicProductSocialLink = {
    key: string;
    label: string;
    url: string;
};

export type LaunchShowcasePublicProductPageFaqItem = {
    question: string;
    answer: string;
};

export type LaunchShowcasePublicProductProfileFields = {
    name: string;
    tagline: string | null;
    description: string | null;
    websiteUrl: string | null;
    logoUrl: string | null;
    galleryUrls: string[];
    pricingLabel: string | null;
    pricingType: BusinessProfilePricingType | null;
    pricingPage: LaunchShowcasePublicProductPricingPageFields;
    tags: string[];
    launchVideoUrl: string | null;
    categories: string[];
    useCases: string[];
    targetAudiences: string[];
    platforms: string[];
    techStack: string[];
    alternatives: string[];
    isOpenSource: boolean;
    repositoryUrl: string | null;
    socialLinks: LaunchShowcasePublicProductSocialLink[];
    acquisitionListed: boolean;
    askingPriceUsd: number | null;
    sellingReason: string | null;
    productPageFaq: LaunchShowcasePublicProductPageFaqItem[];
};

const SOCIAL_LINK_FIELDS: Array<{ key: string; label: string }> = [
    { key: "social_x", label: "X" },
    { key: "social_github", label: "GitHub" },
    { key: "social_instagram", label: "Instagram" },
    { key: "social_linkedin", label: "LinkedIn" },
    { key: "social_tiktok", label: "TikTok" },
    { key: "social_facebook", label: "Facebook" },
    { key: "social_youtube", label: "YouTube" },
    { key: "social_bluesky", label: "Bluesky" },
];

function profileData(profile: { profile_data: unknown }): ProfileData {
    return (profile.profile_data ?? {}) as ProfileData;
}

function stringList(data: ProfileData, key: string): string[] {
    const raw = data[key];
    if (!Array.isArray(raw)) return [];
    return raw.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0);
}

function optionalHttpUrl(data: ProfileData, key: string): string | null {
    const raw = data[key];
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!/^https?:\/\//i.test(trimmed)) return null;
    return trimmed;
}

function optionalUsd(data: ProfileData, key: string): number | null {
    const raw = data[key];
    if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    if (typeof raw === "string" && raw.trim()) {
        const parsed = Number(raw.replace(/,/g, ""));
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

function galleryUrlsFromProfileData(data: ProfileData): string[] {
    if (!Array.isArray(data.gallery_urls)) return [];
    return data.gallery_urls
        .filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
        .map((entry) => resolveAutoLaunchProfileImageUrl(entry) ?? entry.trim())
        .filter((url) => url.length > 0);
}

function socialLinksFromProfileData(data: ProfileData): LaunchShowcasePublicProductSocialLink[] {
    const links: LaunchShowcasePublicProductSocialLink[] = [];
    for (const field of SOCIAL_LINK_FIELDS) {
        const url = optionalHttpUrl(data, field.key);
        if (!url) continue;
        links.push({ key: field.key, label: field.label, url });
    }
    return links;
}

function productPageFaqFromProfileData(data: ProfileData): LaunchShowcasePublicProductPageFaqItem[] {
    const normalized = normalizeBusinessProfileData({ chart_product_faq: data.chart_product_faq });
    const rows = normalized.chart_product_faq;
    if (!rows?.length) return [];
    return rows.map((row) => ({
        question: row.question,
        answer: row.answer,
    }));
}

export function buildLaunchShowcasePublicProductProfileFields(profile: {
    name: string;
    tagline: string | null;
    description: string | null;
    website_url: string | null;
    logo_url: string | null;
    profile_data: unknown;
}): LaunchShowcasePublicProductProfileFields {
    const data = profileData(profile);
    return {
        name: profile.name,
        tagline: profile.tagline,
        description: profile.description,
        websiteUrl: profile.website_url,
        logoUrl: resolveAutoLaunchProfileImageUrl(profile.logo_url) ?? profile.logo_url,
        galleryUrls: galleryUrlsFromProfileData(data),
        pricingLabel: pricingLabelFromProfileData(data),
        pricingType: pricingTypeFromProfileData(data),
        pricingPage: pricingPageFromProfileData(data),
        tags: tagsFromProfileData(data),
        launchVideoUrl: optionalHttpUrl(data, "launch_video_url"),
        categories: stringList(data, "categories"),
        useCases: stringList(data, "use_cases"),
        targetAudiences: stringList(data, "target_audiences"),
        platforms: stringList(data, "platforms"),
        techStack: stringList(data, "tech_stack"),
        alternatives: stringList(data, "alternatives"),
        isOpenSource: data.is_open_source === true,
        repositoryUrl: optionalHttpUrl(data, "repository_url"),
        socialLinks: socialLinksFromProfileData(data),
        acquisitionListed: data.acquisition_listed === true,
        askingPriceUsd: optionalUsd(data, "asking_price_usd"),
        sellingReason:
            typeof data.selling_reason === "string" && data.selling_reason.trim()
                ? data.selling_reason.trim()
                : null,
        productPageFaq: productPageFaqFromProfileData(data),
    };
}

/** Public profile URL for a connected channel — links only, no API media. */
function buildPublicIntegrationProfileUrl(
    providerIdentifier: string,
    profile: string | null,
    internalId: string
): string | null {
    const id = providerIdentifier.trim().toLowerCase();
    const rawProfile = (profile ?? "").trim();
    const handle = rawProfile.replace(/^@/, "");
    const internal = internalId.trim();

    if (rawProfile && /^https?:\/\//i.test(rawProfile)) {
        return rawProfile;
    }

    switch (id) {
        case "x":
        case "twitter":
            return handle ? `https://x.com/${encodeURIComponent(handle)}` : null;
        case "youtube":
            if (handle) {
                return `https://www.youtube.com/@${encodeURIComponent(handle.replace(/^@/, ""))}`;
            }
            return internal ? `https://www.youtube.com/channel/${encodeURIComponent(internal)}` : null;
        case "facebook":
            if (internal) return `https://www.facebook.com/${encodeURIComponent(internal)}`;
            return handle ? `https://www.facebook.com/${encodeURIComponent(handle)}` : null;
        case "instagram":
        case "instagram-business":
        case "instagram-standalone":
            return handle ? `https://www.instagram.com/${encodeURIComponent(handle)}/` : null;
        case "threads":
            return handle ? `https://www.threads.net/@${encodeURIComponent(handle)}` : null;
        case "tiktok":
            return handle ? `https://www.tiktok.com/@${encodeURIComponent(handle)}` : null;
        case "bluesky":
            return handle.includes(".")
                ? `https://bsky.app/profile/${encodeURIComponent(handle)}`
                : null;
        default:
            return null;
    }
}

export type LaunchShowcasePublicConnectedChannelDto = {
    identifier: string;
    platform: string | null;
    label: string;
    displayHandle: string | null;
    profileUrl: string | null;
    pictureUrl: string | null;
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
        picture?: string | null;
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
        const pictureUrl = row.picture?.trim() || null;
        out.push({
            identifier,
            platform: showcasePlatformForProvider(identifier),
            label,
            displayHandle,
            profileUrl,
            pictureUrl,
        });
    }
    out.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
    return out;
}