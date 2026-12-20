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