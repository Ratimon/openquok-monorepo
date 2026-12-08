function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export const DEVTO_MAX_TAGS = 4;
export const DEVTO_TITLE_MIN_LENGTH = 2;
export const DEVTO_MAX_LENGTH = 100_000;

export type DevtoArticleStatus = "draft" | "published";

/** Forem `ai_disclosure_level` values for Dev.to articles. */
export type DevtoAiDisclosureLevel = "not_disclosed" | "no_ai" | "some_ai" | "fully_autonomous";

export type DevtoResolvedPublishSettings = {
    title: string;
    tags: string[];
    /** When true (default), Forem lists the article in feeds; false saves a Dev.to draft. */
    published: boolean;
    aiDisclosureLevel?: DevtoAiDisclosureLevel;
    canonical?: string;
    organizationId?: number;
    mainImagePath?: string;
    /** Free-text series name; creates the series on Dev.to if it does not exist. */
    series?: string;
};

export function devtoArticleStatusFromPublished(published: boolean): DevtoArticleStatus {
    return published ? "published" : "draft";
}

export function isDevtoArticlePublished(status: DevtoArticleStatus | undefined): boolean {
    return status !== "draft";
}

function readTitle(source: Record<string, unknown>): string {
    const title = source.title;
    return typeof title === "string" ? title.trim() : "";
}

function readCanonical(source: Record<string, unknown>): string | undefined {
    const raw = source.canonical ?? source.canonical_url ?? source.canonicalUrl;
    if (typeof raw === "string" && raw.trim()) return raw.trim();
    return undefined;
}

function readSeries(source: Record<string, unknown>): string | undefined {
    const raw = source.series;
    if (typeof raw === "string" && raw.trim()) return raw.trim();
    return undefined;
}

function parsePositiveInt(value: unknown): number | undefined {
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
        return Math.trunc(value);
    }
    if (typeof value === "string" && /^\d+$/.test(value.trim())) {
        const n = Number.parseInt(value.trim(), 10);
        return n > 0 ? n : undefined;
    }
    return undefined;
}

function readOrganizationId(source: Record<string, unknown>): number | undefined {
    const raw = source.organization ?? source.organization_id ?? source.organizationId;
    const direct = parsePositiveInt(raw);
    if (direct !== undefined) return direct;
    if (isPlainObject(raw)) {
        return parsePositiveInt(raw.id ?? raw.value);
    }
    return undefined;
}

function tagNameFromItem(item: unknown): string {
    if (typeof item === "string") return item.trim();
    if (!isPlainObject(item)) return "";
    const label = typeof item.label === "string" ? item.label.trim() : "";
    if (label) return label;
    if (typeof item.value === "string") return item.value.trim();
    return "";
}

function normalizeTags(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of raw) {
        const name = tagNameFromItem(item);
        if (!name) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(name);
        if (out.length >= DEVTO_MAX_TAGS) break;
    }
    return out;
}

function readMainImagePath(source: Record<string, unknown>): string | undefined {
    const main = source.main_image ?? source.mainImage;
    if (typeof main === "string" && main.trim()) return main.trim();
    if (isPlainObject(main) && typeof main.path === "string" && main.path.trim()) {
        return main.path.trim();
    }
    return undefined;
}

function readArticleStatusString(source: Record<string, unknown>): DevtoArticleStatus | undefined {
    const raw = source.article_status ?? source.articleStatus;
    if (raw === "draft" || raw === "published") return raw;
    return undefined;
}

/** `published` boolean wins; else `article_status` / `articleStatus`; else live (`true`). */
const DEVTO_AI_DISCLOSURE_LEVELS: DevtoAiDisclosureLevel[] = [
    "not_disclosed",
    "no_ai",
    "some_ai",
    "fully_autonomous",
];

function readAiDisclosureLevel(source: Record<string, unknown>): DevtoAiDisclosureLevel | undefined {
    const raw =
        source.ai_disclosure_level ??
        source.aiDisclosureLevel ??
        source.ai_disclosure ??
        source.aiDisclosure;
    if (typeof raw !== "string") return undefined;
    const normalized = raw.trim() as DevtoAiDisclosureLevel;
    return DEVTO_AI_DISCLOSURE_LEVELS.includes(normalized) ? normalized : undefined;
}

export function readDevtoPublished(source: Record<string, unknown>): boolean {
    if (typeof source.published === "boolean") return source.published;
    const status = readArticleStatusString(source);
    if (status === "draft") return false;
    if (status === "published") return true;
    return true;
}

/**
 * Resolves Dev.to publish settings from scheduled post `PostDetails.settings`.
 *
 * Accepts flat CLI keys on `settings.providerSettings` and nested `settings.providerSettings.devto`
 * (web composer bucket). Legacy flat `settings.devto` is also supported.
 */
export function resolveDevtoSettings(postDetailsSettings: unknown): DevtoResolvedPublishSettings {
    if (!isPlainObject(postDetailsSettings)) {
        return { title: "", tags: [], published: true };
    }

    let source: Record<string, unknown> = { ...postDetailsSettings };

    const providerSettings = postDetailsSettings.providerSettings;
    if (isPlainObject(providerSettings)) {
        const { devto: devtoBucket, ...flatProviderSettings } = providerSettings;
        source = { ...source, ...flatProviderSettings };
        if (isPlainObject(devtoBucket)) {
            source = { ...source, ...devtoBucket };
        }
    } else if (isPlainObject(postDetailsSettings.devto)) {
        source = { ...source, ...postDetailsSettings.devto };
    }

    const aiDisclosureLevel = readAiDisclosureLevel(source);

    return {
        title: readTitle(source),
        tags: normalizeTags(source.tags),
        published: readDevtoPublished(source),
        ...(aiDisclosureLevel ? { aiDisclosureLevel } : {}),
        canonical: readCanonical(source),
        organizationId: readOrganizationId(source),
        mainImagePath: readMainImagePath(source),
        series: readSeries(source),
    };
}

/** JSON Schema for `GET /public/integration-settings/:id` (title required, tags max 4). */
export const DEVTO_SETTINGS_SCHEMA = {
    type: "object",
    required: ["title"],
    properties: {
        title: { type: "string", minLength: DEVTO_TITLE_MIN_LENGTH, description: "Article title" },
        tags: {
            type: "array",
            maxItems: DEVTO_MAX_TAGS,
            items: { type: "string" },
            description: "Up to 4 tag names",
        },
        main_image: {
            type: "object",
            properties: { path: { type: "string" } },
            description: "Cover image object key or public URL",
        },
        canonical: { type: "string", description: "Canonical URL for syndication" },
        organization: {
            description: "Organization id to publish under",
            oneOf: [{ type: "integer" }, { type: "string" }],
        },
        series: {
            type: "string",
            description: "Series name; creates the series on Dev.to if missing",
        },
        published: {
            type: "boolean",
            description:
                "When true (default), publish live on Dev.to; false saves a draft on Dev.to. Prefer article_status when using the composer.",
        },
        article_status: {
            type: "string",
            enum: ["draft", "published"],
            description: "draft saves on Dev.to without going live; published (default) lists in feeds.",
        },
        ai_disclosure_level: {
            type: "string",
            enum: ["not_disclosed", "no_ai", "some_ai", "fully_autonomous"],
            description: "Dev.to AI content disclosure (matches the editor AI label).",
        },
    },
} as const;
