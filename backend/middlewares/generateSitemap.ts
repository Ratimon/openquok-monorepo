import type { RequestHandler } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "node:url";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logger } from "../utils/Logger";
import { mergeBuildBacklinksSitemapTagSlugs } from "../utils/linkDirectory/buildBacklinksVirtualTagSlugs";

function readImportMetaUrl(): string | null {
    if (process.env.__TSUP_BUNDLE__) {
        return null;
    }
    try {
        return eval("import.meta.url") as string;
    } catch {
        return null;
    }
}

const sitemapModuleUrl = readImportMetaUrl();
const sitemapModuleDir = sitemapModuleUrl
    ? path.dirname(fileURLToPath(sitemapModuleUrl))
    : path.join(process.cwd(), "middlewares");

const bundledRoutesManifestPath = path.join(sitemapModuleDir, "../static/routes-manifest.json");

const bundledSitemapProgrammaticPathsPath = path.join(
    sitemapModuleDir,
    "../static/sitemap-programmatic-paths.json",
);

interface SitemapProgrammaticPathsFile {
    compare?: string[];
    agentChannel?: string[];
}

interface FilteredProgrammaticSeoPaths {
    compare: string[];
    agentChannel: string[];
}

function readBundledRoutesManifest(): RouteManifest {
    return JSON.parse(fs.readFileSync(bundledRoutesManifestPath, "utf8")) as RouteManifest;
}

let bundledRoutesManifestCache: RouteManifest | undefined;

function getBundledRoutesManifest(): RouteManifest {
    if (!bundledRoutesManifestCache) {
        bundledRoutesManifestCache = readBundledRoutesManifest();
    }
    return bundledRoutesManifestCache;
}

let bundledSitemapProgrammaticPathsCache: FilteredProgrammaticSeoPaths | undefined;

function resolveSitemapProgrammaticPathsFile(manifestPath?: string): string | undefined {
    const candidates = [
        manifestPath
            ? path.join(path.dirname(manifestPath), "sitemap-programmatic-paths.json")
            : null,
        path.join(process.cwd(), "static/sitemap-programmatic-paths.json"),
        path.join(process.cwd(), "backend/static/sitemap-programmatic-paths.json"),
        bundledSitemapProgrammaticPathsPath,
    ].filter((candidate): candidate is string => Boolean(candidate));

    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
            return candidate;
        }
    }

    return undefined;
}

function parseSitemapProgrammaticPathsFile(filePath: string): FilteredProgrammaticSeoPaths {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as SitemapProgrammaticPathsFile;
    const compare = Array.isArray(parsed.compare)
        ? parsed.compare.filter((entry): entry is string => typeof entry === "string")
        : [];
    const agentChannel = Array.isArray(parsed.agentChannel)
        ? parsed.agentChannel.filter((entry): entry is string => typeof entry === "string")
        : [];

    return { compare, agentChannel };
}

/** Filtered compare and agent×channel paths — keep in sync with web `listSitemapCompareAndAgentChannelPaths`. */
function loadFilteredProgrammaticSeoPaths(routesManifestPath?: string): FilteredProgrammaticSeoPaths {
    if (bundledSitemapProgrammaticPathsCache) {
        return bundledSitemapProgrammaticPathsCache;
    }

    const filePath = resolveSitemapProgrammaticPathsFile(routesManifestPath);
    if (filePath) {
        try {
            bundledSitemapProgrammaticPathsCache = parseSitemapProgrammaticPathsFile(filePath);
            return bundledSitemapProgrammaticPathsCache;
        } catch (error) {
            logger.warn({
                msg: "Failed to read sitemap programmatic paths file",
                filePath,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }

    bundledSitemapProgrammaticPathsCache = { compare: [], agentChannel: [] };
    return bundledSitemapProgrammaticPathsCache;
}

export interface GenerateSitemapOptions {
    supabaseClient: SupabaseClient;
    baseURL: string;
    routesPath?: string;
    routesManifestPath?: string;
}

interface SitemapUrl {
    url: string;
    lastMod?: string;
    changeFreq?: string;
}

interface RouteManifest {
    generated: string;
    version: string;
    routes: Array<{
        path: string;
        priority?: number;
        changeFreq?: string;
        type: string;
    }>;
    metadata: {
        totalRoutes: number;
        excludedPatterns: unknown;
        excludedPaths?: string[];
    };
}

const EXCLUDED_PATHS: string[] = ["/robots.txt", "/sitemap.xml"];

const CUSTOM_CHANGEFREQ: Record<string, string> = {
    "/blog": "daily",
};

/** Keep in sync with scripts/sitemapRouteChangeFreq.mjs (WEEKLY_MARKETING_HUB_PATHS). */
const WEEKLY_MARKETING_HUB_PATHS = new Set([
    "/alternatives",
    "/alternatives/categories",
    "/compare",
    "/agents",
    "/channels",
    "/tools",
    "/pricing",
    "/build-backlinks",
    "/build-backlinks/categories",
    "/build-backlinks/tags",
    "/browser-extension",
    "/building-blocks",
    "/building-blocks/categories",
    "/building-blocks/tags",
    "/playbooks",
    "/playbooks/categories",
    "/playbooks/tags",
    "/docs",
    "/directory-submission-tool",
]);

/** Overrides manifest / fallback rows when changefreq hints lag a deploy (hubs + active SEO landings). */
function applySitemapChangefreqHints(url: SitemapUrl): SitemapUrl {
    const exact = CUSTOM_CHANGEFREQ[url.url];
    if (exact) {
        return { ...url, changeFreq: exact };
    }

    if (WEEKLY_MARKETING_HUB_PATHS.has(url.url)) {
        return { ...url, changeFreq: "weekly" };
    }

    if (url.url.startsWith("/alternatives/") && url.url !== "/alternatives/categories") {
        return { ...url, changeFreq: "weekly" };
    }

    if (/^\/agents\/[^/]+$/.test(url.url) || /^\/channels\/[^/]+$/.test(url.url)) {
        return { ...url, changeFreq: "weekly" };
    }

    for (const hubPath of PUBLIC_API_MARKETING_HUB_PATHS) {
        if (url.url === hubPath || url.url.startsWith(`${hubPath}/`)) {
            return { ...url, changeFreq: "weekly" };
        }
    }

    return url;
}

const MANIFEST_EXCLUDED = new Set(["sitemap.xml", "robots.txt", "api", "favicon.ico"]);

/** Keep in sync with scripts/generate-routes-manifest.mjs (MANIFEST_NON_INDEXABLE_*). */
const COMPARE_HUB_BASE_SLUG = "openquok";

const MANIFEST_NON_INDEXABLE_EXACT = new Set([
    "/p",
    "/docs/markdown",
    "/llms.txt",
    "/llms-full.txt",
    "/rss.xml",
]);

const MANIFEST_NON_INDEXABLE_PREFIXES = [
  "/oauth",
  "/integration",
  "/join-org",
  "/cli",
  "/claim",
  "/products/preview",
];

/** Keep in sync with scripts/generate-routes-manifest.mjs. */
const PUBLIC_TOOL_CHANNEL_PATHS = [
  "/tools/photo-editor",
  "/tools/skill-builder",
  "/tools/best-time-to-post",
  "/tools/humanizer",
  "/tools/payload-wizard",
] as const;

/** Humanizer rewrites locally, so coming-soon scheduler slugs still get sample pages. */
const PUBLIC_TOOL_CHANNEL_PATH_HUMANIZER = "/tools/humanizer";

/** Payload Wizard channel pages follow API marketing platform slugs. */
const PUBLIC_TOOL_CHANNEL_PATH_PAYLOAD_WIZARD = "/tools/payload-wizard";

const LISTING_HUB_PREFIXES = ["/playbooks", "/building-blocks"] as const;

const BUILD_BACKLINKS_HUB_PREFIX = "/build-backlinks";

/** Keep in sync with web/src/lib/content/constants/channels/api/index.ts and generate-routes-manifest.mjs. */
const PUBLIC_API_MARKETING_HUB_PATHS = [
    "/social-media-posting-api",
    "/social-media-scheduling-api",
] as const;

const PUBLIC_API_POSTING_PLATFORM_SLUGS_REGEX =
    /export const PUBLIC_API_POSTING_PLATFORM_SLUGS:\s*readonly[^=]*=\s*\[([\s\S]*?)\]/;

/** Keep parsing logic in sync with scripts/generate-routes-manifest.mjs. */
const AGENT_HOST_PAGE_REGEX =
    /pageType:\s*['"]agent-host['"][\s\S]*?slug:\s*['"]([^'"]+)['"][\s\S]*?available:\s*(true|false)/g;

/** Host seed files omit `pageType`; they still export `slug` + `available`. */
const AGENT_HOST_SEED_REGEX =
    /slug:\s*['"]([^'"]+)['"][\s\S]*?available:\s*(true|false)/g;

const CHANNEL_PAGE_REGEX =
    /slug:\s*['"]([^'"]+)['"],\s*\n\s*platformId:[\s\S]*?available:\s*(true|false)/g;

const CATALOG_TS_SKIP = new Set(["index.ts", "types.ts", "shared.ts", "hub.ts", "builders.ts"]);

const CHANNEL_SLUG_REGEX = /slug:\s*['"]([^'"]+)['"],\s*\n\s*platformId:/g;

const COMPARE_PRODUCT_SLUG_REGEX = /slug:\s*['"]([^'"]+)['"],/;

interface PublicCatalogSlugs {
    agents: string[];
    channels: string[];
}

function isCatalogSeedTsFile(name: string): boolean {
    if (!name.endsWith(".ts")) return false;
    if (name.endsWith(".test.ts") || name.endsWith(".d.ts")) return false;
    return !CATALOG_TS_SKIP.has(name);
}

function readCatalogDirFiles(dirPath: string): string[] {
    if (!fs.existsSync(dirPath)) return [];

    const contents: string[] = [];

    const walk = (currentDir: string) => {
        for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
            const fullPath = path.join(currentDir, entry.name);
            if (entry.isDirectory()) {
                walk(fullPath);
                continue;
            }
            if (entry.isFile() && isCatalogSeedTsFile(entry.name)) {
                contents.push(fs.readFileSync(fullPath, "utf-8"));
            }
        }
    };

    walk(dirPath);
    return contents;
}

function readCatalogFiles(
    constantsDir: string,
    preferredSegments: string[],
    fallbackSegment: string,
): string[] {
    const preferredDir = path.join(constantsDir, ...preferredSegments);
    if (fs.existsSync(preferredDir)) {
        const preferredFiles = readCatalogDirFiles(preferredDir);
        if (preferredFiles.length > 0) return preferredFiles;
    }
    return readCatalogDirFiles(path.join(constantsDir, fallbackSegment));
}

function extractAgentHostSlugs(content: string): string[] {
    const fromPageType = extractAvailableSlugs(content, AGENT_HOST_PAGE_REGEX);
    if (fromPageType.length > 0) return fromPageType;
    return extractAvailableSlugs(content, AGENT_HOST_SEED_REGEX);
}

function extractMcpSeedSlugs(content: string): string[] {
    const slugs: string[] = [];
    const slugRegex = /slug:\s*['"]([^'"]+)['"]/g;

    for (const match of content.matchAll(slugRegex)) {
        if (match[1]) slugs.push(match[1]);
    }

    return slugs;
}

function extractAvailableSlugs(content: string, regex: RegExp): string[] {
    const slugs: string[] = [];

    for (const match of content.matchAll(regex)) {
        const slug = match[1];
        const available = match[2];
        if (slug && available === "true") {
            slugs.push(slug);
        }
    }

    return slugs;
}

function extractPublicCatalogSlugsFromDir(constantsDir: string): PublicCatalogSlugs {
    const agentFiles = readCatalogFiles(constantsDir, ["agents", "hosts"], "agents");
    const channelFiles = readCatalogFiles(
        constantsDir,
        ["channels", "catalog", "platforms"],
        "channels",
    );
    const mcpFiles = readCatalogFiles(constantsDir, ["mcps", "hosts"], "mcps");

    const agentHosts = agentFiles.flatMap((content) => extractAgentHostSlugs(content));
    const mcpClients = mcpFiles.flatMap((content) => extractMcpSeedSlugs(content));
    const channels = channelFiles.flatMap((content) =>
        extractAvailableSlugs(content, CHANNEL_PAGE_REGEX),
    );

    return {
        agents: [...new Set([...agentHosts, ...mcpClients])],
        channels: [...new Set(channels)],
    };
}

function resolveWebConstantsDir(routesPath?: string): string | undefined {
    const candidates = [
        routesPath ? path.join(routesPath, "../lib/content/constants") : null,
        path.join(process.cwd(), "../web/src/lib/content/constants"),
        path.join(process.cwd(), "web/src/lib/content/constants"),
    ].filter((candidate): candidate is string => Boolean(candidate));

    for (const dir of candidates) {
        if (fs.existsSync(path.join(dir, "channels", "index.ts"))) {
            return dir;
        }
    }

    return undefined;
}

function loadPublicCatalogSlugs(routesPath?: string): PublicCatalogSlugs | null {
    const constantsDir = resolveWebConstantsDir(routesPath);
    if (!constantsDir) return null;

    try {
        return extractPublicCatalogSlugsFromDir(constantsDir);
    } catch {
        return null;
    }
}

function publicCatalogSlugsToSitemapPaths(catalog: PublicCatalogSlugs): {
    agents: string[];
    channels: string[];
} {
    return {
        agents: catalog.agents.map((slug) => `/agents/${encodeURIComponent(slug)}`),
        channels: catalog.channels.map((slug) => `/channels/${encodeURIComponent(slug)}`),
    };
}

function isIndexableManifestPath(url: string): boolean {
    if (MANIFEST_NON_INDEXABLE_EXACT.has(url)) return false;

    for (const prefix of MANIFEST_NON_INDEXABLE_PREFIXES) {
        if (url === prefix || url.startsWith(`${prefix}/`)) {
            return false;
        }
    }

    return true;
}

function extractAllChannelSlugs(constantsDir: string): string[] {
    const channelFiles = readCatalogFiles(
        constantsDir,
        ["channels", "catalog", "platforms"],
        "channels",
    );
    const slugs: string[] = [];

    for (const content of channelFiles) {
        for (const match of content.matchAll(CHANNEL_SLUG_REGEX)) {
            if (match[1]) slugs.push(match[1]);
        }
    }

    return [...new Set(slugs)];
}

function extractCompareProductSlugs(constantsDir: string): string[] {
    const competitorFiles = readCatalogDirFiles(path.join(constantsDir, "competitors"));
    const slugs: string[] = [];

    for (const content of competitorFiles) {
        const match = content.match(COMPARE_PRODUCT_SLUG_REGEX);
        if (match?.[1]) slugs.push(match[1]);
    }

    return [...new Set(slugs)];
}

function extractPublicApiPlatformSlugs(constantsDir: string): string[] {
    const indexPath = path.join(constantsDir, "apis", "index.ts");
    if (!fs.existsSync(indexPath)) return [];

    const content = fs.readFileSync(indexPath, "utf-8");
    const blockMatch = content.match(PUBLIC_API_POSTING_PLATFORM_SLUGS_REGEX);
    if (!blockMatch?.[1]) return [];

    const slugs: string[] = [];
    const slugRegex = /['"]([^'"]+)['"]/g;

    for (const match of blockMatch[1].matchAll(slugRegex)) {
        if (match[1]) slugs.push(match[1]);
    }

    return [...new Set(slugs)];
}

function buildPublicApiMarketingSitemapPaths(constantsDir: string): string[] {
    const platformSlugs = extractPublicApiPlatformSlugs(constantsDir);
    const paths: string[] = [];

    for (const hubPath of PUBLIC_API_MARKETING_HUB_PATHS) {
        paths.push(hubPath);
        for (const slug of platformSlugs) {
            paths.push(`${hubPath}/${encodeURIComponent(slug)}`);
        }
    }

    return paths;
}

function buildProgrammaticSitemapPaths(
    constantsDir: string,
    filteredSeoPaths: FilteredProgrammaticSeoPaths,
): string[] {
    const catalog = extractPublicCatalogSlugsFromDir(constantsDir);
    const compareSlugs = extractCompareProductSlugs(constantsDir);
    const allChannels = extractAllChannelSlugs(constantsDir);
    const paths: string[] = [];

    paths.push(...filteredSeoPaths.compare);

    for (const slug of compareSlugs) {
        if (slug !== COMPARE_HUB_BASE_SLUG) {
            paths.push(`/alternatives/${encodeURIComponent(slug)}`);
        }
    }

    paths.push("/alternatives/categories");
    for (const categorySlug of ["social-scheduler", "directory-submission"] as const) {
        paths.push(`/alternatives/categories/${encodeURIComponent(categorySlug)}`);
    }

    paths.push(...filteredSeoPaths.agentChannel);

    const apiPlatformSlugs = extractPublicApiPlatformSlugs(constantsDir);

    for (const toolPrefix of PUBLIC_TOOL_CHANNEL_PATHS) {
        const channelSlugs =
            toolPrefix === PUBLIC_TOOL_CHANNEL_PATH_HUMANIZER
                ? allChannels
                : toolPrefix === PUBLIC_TOOL_CHANNEL_PATH_PAYLOAD_WIZARD
                  ? apiPlatformSlugs
                  : catalog.channels;
        for (const channelSlug of channelSlugs) {
            paths.push(`${toolPrefix}/${encodeURIComponent(channelSlug)}`);
        }
    }

    paths.push(...buildPublicApiMarketingSitemapPaths(constantsDir));

    return paths;
}

function pushSitemapPaths(
    urls: SitemapUrl[],
    paths: string[],
    changeFreq: string,
    lastMod?: string,
): void {
    for (const urlPath of paths) {
        urls.push(lastMod ? { url: urlPath, lastMod, changeFreq } : { url: urlPath, changeFreq });
    }
}

/** Stable YYYY-MM-DD from routes-manifest `generated` (updates on deploy / manifest regen, not per request). */
function lastModFromManifestGenerated(manifest: RouteManifest): string {
    return manifest.generated.slice(0, 10);
}

function readFolderStructure(
    dirPath: string,
    previousFolder = "",
    staticLastMod?: string,
): SitemapUrl[] {
    const urls: SitemapUrl[] = [];
    const disabledIncludes = ["(protected)", "(auth)", "not-found"];
    const disabledStartsWith = ["_", "["];

    try {
        const dirents = fs.readdirSync(dirPath, { withFileTypes: true });

        for (const dirent of dirents) {
            if (!dirent.isDirectory()) continue;

            const dirName = dirent.name;

            if (
                disabledIncludes.some((d) => dirName.includes(d)) ||
                disabledStartsWith.some((d) => dirName.startsWith(d)) ||
                MANIFEST_EXCLUDED.has(dirName)
            ) {
                continue;
            }

            const fullPath = path.join(dirPath, dirName);
            const isRouteGroup = dirName.match(/^\(.*\)$/);

            if (!isRouteGroup) {
                const urlPath =
                    previousFolder === "" ? `/${dirName}` : `/${previousFolder}/${dirName}`;

                if (!EXCLUDED_PATHS.some((ex) => urlPath === ex || urlPath.startsWith(ex + "/"))) {
                    urls.push(
                        staticLastMod
                            ? { url: urlPath, lastMod: staticLastMod, changeFreq: "weekly" }
                            : { url: urlPath, changeFreq: "weekly" },
                    );
                }
            }

            const childUrls = readFolderStructure(
                fullPath,
                isRouteGroup ? previousFolder : previousFolder ? `${previousFolder}/${dirName}` : dirName,
                staticLastMod,
            );
            urls.push(...childUrls);
        }
    } catch (error) {
        logger.error({
            msg: "Error reading folder structure for sitemap",
            error: error instanceof Error ? error.message : String(error),
            dirPath,
        });
    }

    return urls;
}

interface LoadedRoutesManifest {
    urls: SitemapUrl[];
    staticLastMod: string;
}

function sitemapUrlsFromManifest(manifest: RouteManifest, source: string): LoadedRoutesManifest {
    const staticLastMod = lastModFromManifestGenerated(manifest);

    logger.info({
        msg: "Loaded routes from manifest",
        source,
        routeCount: manifest.routes.length,
        generated: manifest.generated,
        staticLastMod,
    });

    const urls = manifest.routes.map((route) => ({
        url: route.path,
        lastMod: staticLastMod,
        changeFreq: route.changeFreq || "monthly",
    }));

    return { urls, staticLastMod };
}

/**
 * Prefer the on-disk manifest (Docker / local refresh), then the JSON bundled into the
 * serverless build. Vercel only ships the tsup `api/*.js` output — `static/` is not on disk
 * at runtime, so without the bundled fallback hubs like `/alternatives` never enter the sitemap.
 */
function loadRoutesFromManifest(manifestPath?: string): LoadedRoutesManifest {
    if (manifestPath && fs.existsSync(manifestPath)) {
        try {
            const manifestData = fs.readFileSync(manifestPath, "utf-8");
            const manifest = JSON.parse(manifestData) as RouteManifest;
            return sitemapUrlsFromManifest(manifest, manifestPath);
        } catch (error) {
            logger.error({
                msg: "Error loading routes manifest from disk; falling back to bundled copy",
                error,
                manifestPath,
            });
        }
    } else if (manifestPath) {
        logger.warn({
            msg: "Routes manifest path missing on disk; using bundled copy",
            manifestPath,
        });
    }

    return sitemapUrlsFromManifest(getBundledRoutesManifest(), "bundled");
}

function escapeXml(s: string): string {
    return s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function dedupeByUrl(urls: SitemapUrl[]): SitemapUrl[] {
    const seen = new Map<string, SitemapUrl>();
    for (const u of urls) {
        if (!seen.has(u.url)) seen.set(u.url, u);
    }
    return [...seen.values()];
}

const POST_PAGE_SIZE = 1000;
const LISTING_PAGE_SIZE = 1000;

async function fetchPublishedPostSlugs(supabase: SupabaseClient): Promise<
    Array<{ slug: string; updated_at: string | null }>
> {
    const rows: Array<{ slug: string; updated_at: string | null }> = [];
    let from = 0;

    for (;;) {
        const { data, error } = await supabase
            .from("blog_posts")
            .select("slug, updated_at")
            .match({ is_user_published: true, is_admin_approved: true })
            .order("published_at", { ascending: false })
            .range(from, from + POST_PAGE_SIZE - 1);

        if (error) {
            logger.error({
                msg: "Error fetching blog posts for sitemap",
                error: error.message,
                code: error.code,
            });
            break;
        }

        const batch = data ?? [];
        for (const row of batch) {
            if (row.slug) {
                rows.push({ slug: row.slug, updated_at: row.updated_at ?? null });
            }
        }

        if (batch.length < POST_PAGE_SIZE) break;
        from += POST_PAGE_SIZE;
    }

    return rows;
}

async function fetchPublishedListingSlugs(
    supabase: SupabaseClient,
    listingKind: "extension" | "stack"
): Promise<Array<{ slug: string; owner_username: string | null; updated_at: string | null }>> {
    const rows: Array<{ slug: string; owner_username: string | null; updated_at: string | null }> = [];
    let from = 0;

    for (;;) {
        const { data, error } = await supabase
            .from("listings")
            .select("slug, updated_at, owner:users!owner_id(username)")
            .match({
                is_user_published: true,
                is_admin_published: true,
                listing_kind: listingKind,
            })
            .order("published_at", { ascending: false })
            .range(from, from + LISTING_PAGE_SIZE - 1);

        if (error) {
            logger.error({
                msg: "Error fetching listings for sitemap",
                listingKind,
                error: error.message,
                code: error.code,
            });
            break;
        }

        const batch = data ?? [];
        for (const row of batch) {
            if (row.slug) {
                const ownerRaw = row.owner as { username?: string | null } | { username?: string | null }[] | null;
                const owner = Array.isArray(ownerRaw) ? ownerRaw[0] : ownerRaw;
                rows.push({
                    slug: row.slug,
                    owner_username: owner?.username?.trim() || null,
                    updated_at: row.updated_at ?? null,
                });
            }
        }

        if (batch.length < LISTING_PAGE_SIZE) break;
        from += LISTING_PAGE_SIZE;
    }

    return rows;
}

async function fetchListingCreatorUsernames(supabase: SupabaseClient): Promise<string[]> {
    const { data, error } = await supabase.rpc("get_listing_creators");

    if (error) {
        logger.error({
            msg: "Error fetching listing creators for sitemap",
            error: error.message,
            code: error.code,
        });
        return [];
    }

    const usernames: string[] = [];
    for (const row of (data ?? []) as Array<{ username: string | null }>) {
        const username = row.username?.trim();
        if (username) usernames.push(username);
    }

    return usernames;
}

async function fetchActiveListingCategorySlugs(supabase: SupabaseClient): Promise<string[]> {
    const { data, error } = await supabase.rpc("get_active_listing_categories");

    if (error) {
        logger.error({
            msg: "Error fetching listing categories for sitemap",
            error: error.message,
            code: error.code,
        });
        return [];
    }

    const slugs: string[] = [];
    for (const row of (data ?? []) as Array<{ slug: string | null }>) {
        const slug = row.slug?.trim();
        if (slug) slugs.push(slug);
    }

    return slugs;
}

async function fetchActiveListingTagSlugs(supabase: SupabaseClient): Promise<string[]> {
    const { data, error } = await supabase.rpc("get_active_listing_tags");

    if (error) {
        logger.error({
            msg: "Error fetching listing tags for sitemap",
            error: error.message,
            code: error.code,
        });
        return [];
    }

    const slugs: string[] = [];
    for (const row of (data ?? []) as Array<{ slug: string | null }>) {
        const slug = row.slug?.trim();
        if (slug) slugs.push(slug);
    }

    return slugs;
}

function listingHubPathsFromSlugs(categorySlugs: string[], tagSlugs: string[]): string[] {
    const paths: string[] = [];

    for (const hubPrefix of LISTING_HUB_PREFIXES) {
        for (const slug of categorySlugs) {
            paths.push(`${hubPrefix}/categories/${encodeURIComponent(slug)}`);
        }
        for (const slug of tagSlugs) {
            paths.push(`${hubPrefix}/tags/${encodeURIComponent(slug)}`);
        }
    }

    return paths;
}

function buildBacklinksHubPathsFromSlugs(categorySlugs: string[], tagSlugs: string[]): string[] {
    const paths: string[] = [];

    for (const slug of categorySlugs) {
        paths.push(`${BUILD_BACKLINKS_HUB_PREFIX}/categories/${encodeURIComponent(slug)}`);
    }
    for (const slug of tagSlugs) {
        paths.push(`${BUILD_BACKLINKS_HUB_PREFIX}/tags/${encodeURIComponent(slug)}`);
    }

    return paths;
}

async function fetchPublishedLinkDirectorySiteSlugs(
    supabase: SupabaseClient,
): Promise<Array<{ slug: string; updated_at: string | null }>> {
    const rows: Array<{ slug: string; updated_at: string | null }> = [];
    let from = 0;

    for (;;) {
        const { data, error } = await supabase
            .from("link_directory_sites")
            .select("slug, updated_at")
            .eq("is_admin_published", true)
            .not("published_at", "is", null)
            .order("published_at", { ascending: false })
            .range(from, from + LISTING_PAGE_SIZE - 1);

        if (error) {
            logger.error({
                msg: "Error fetching link directory sites for sitemap",
                error: error.message,
                code: error.code,
            });
            break;
        }

        const batch = data ?? [];
        for (const row of batch) {
            if (row.slug) {
                rows.push({ slug: row.slug, updated_at: row.updated_at ?? null });
            }
        }

        if (batch.length < LISTING_PAGE_SIZE) break;
        from += LISTING_PAGE_SIZE;
    }

    return rows;
}

async function fetchLinkDirectoryCategorySlugs(supabase: SupabaseClient): Promise<string[]> {
    const { data, error } = await supabase
        .from("link_directory_categories")
        .select("slug")
        .order("sort_order", { ascending: true });

    if (error) {
        logger.error({
            msg: "Error fetching link directory categories for sitemap",
            error: error.message,
            code: error.code,
        });
        return [];
    }

    const slugs: string[] = [];
    for (const row of data ?? []) {
        const slug = row.slug?.trim();
        if (slug) slugs.push(slug);
    }

    return slugs;
}

async function fetchLinkDirectoryTagSlugs(supabase: SupabaseClient): Promise<string[]> {
    const { data, error } = await supabase.from("link_directory_tags").select("slug").order("name", {
        ascending: true,
    });

    if (error) {
        logger.error({
            msg: "Error fetching link directory tags for sitemap",
            error: error.message,
            code: error.code,
        });
        return [];
    }

    const slugs: string[] = [];
    for (const row of data ?? []) {
        const slug = row.slug?.trim();
        if (slug) slugs.push(slug);
    }

    return slugs;
}

async function generateSitemapUrls(options: GenerateSitemapOptions): Promise<SitemapUrl[]> {
    const { supabaseClient, routesPath, routesManifestPath } = options;
    const urls: SitemapUrl[] = [];

    const { urls: manifestRoutes, staticLastMod } = loadRoutesFromManifest(routesManifestPath);
    const indexableManifestUrls = manifestRoutes.filter((entry) =>
        isIndexableManifestPath(entry.url),
    );

    urls.push({
        url: "/",
        lastMod: staticLastMod,
        changeFreq: "weekly",
    });

    if (routesManifestPath) {
        logger.info({
            msg: "Using routes manifest for static and programmatic pages",
            path: routesManifestPath,
        });
        urls.push(...indexableManifestUrls);
    } else if (routesPath && fs.existsSync(routesPath)) {
        logger.info({ msg: "Scanning file system for routes", path: routesPath });
        try {
            urls.push(...readFolderStructure(routesPath, "", staticLastMod));
        } catch (error) {
            logger.error({ msg: "Error reading routes folder for sitemap", error, routesPath });
        }
    } else {
        logger.warn({
            msg: "No routesPath; using bundled routes manifest for static and programmatic pages",
            manifestPath: routesManifestPath,
            routesPath,
        });
        urls.push(...indexableManifestUrls);
    }

    try {
        const posts = await fetchPublishedPostSlugs(supabaseClient);
        for (const p of posts) {
            urls.push({
                url: `/blog/${p.slug}`,
                lastMod: p.updated_at
                    ? new Date(p.updated_at).toISOString().slice(0, 10)
                    : staticLastMod,
                changeFreq: "weekly",
            });
        }
        logger.info({ msg: `Added ${posts.length} blog post URLs to sitemap` });
    } catch (error) {
        logger.error({
            msg: "Error processing blog posts for sitemap",
            error: error instanceof Error ? error.message : String(error),
        });
    }

    try {
        const { data: topicRows, error: topicsError } = await supabaseClient.rpc("get_active_blog_topics");

        if (topicsError) {
            logger.error({
                msg: "Error fetching topics for sitemap",
                error: topicsError.message,
                code: topicsError.code,
            });
        } else if (topicRows && topicRows.length > 0) {
            for (const t of topicRows as Array<{ slug: string }>) {
                if (t.slug) {
                    urls.push({
                        url: `/blog/topic/${encodeURIComponent(t.slug)}`,
                        lastMod: staticLastMod,
                        changeFreq: "weekly",
                    });
                }
            }
            logger.info({ msg: `Added ${topicRows.length} blog topic URLs to sitemap` });
        }
    } catch (error) {
        logger.error({
            msg: "Error processing blog topics for sitemap",
            error: error instanceof Error ? error.message : String(error),
        });
    }

    try {
        const { data: authorRows, error: authorsError } =
            await supabaseClient.rpc("get_published_blog_authors");

        if (authorsError) {
            logger.error({
                msg: "Error fetching authors for sitemap",
                error: authorsError.message,
                code: authorsError.code,
            });
        } else if (authorRows && authorRows.length > 0) {
            for (const a of authorRows as Array<{ id: string; username: string | null }>) {
                const segment = (a.username && a.username.trim()) || a.id;
                urls.push({
                    url: `/blog/author/${encodeURIComponent(segment)}`,
                    lastMod: staticLastMod,
                    changeFreq: "monthly",
                });
            }
            logger.info({ msg: `Added ${authorRows.length} blog author URLs to sitemap` });
        }
    } catch (error) {
        logger.error({
            msg: "Error processing blog authors for sitemap",
            error: error instanceof Error ? error.message : String(error),
        });
    }

    try {
        const catalog = loadPublicCatalogSlugs(routesPath);
        if (catalog) {
            const { agents, channels } = publicCatalogSlugsToSitemapPaths(catalog);
            for (const agentUrl of agents) {
                urls.push({ url: agentUrl, lastMod: staticLastMod, changeFreq: "weekly" });
            }
            for (const channelUrl of channels) {
                urls.push({ url: channelUrl, lastMod: staticLastMod, changeFreq: "weekly" });
            }

            logger.info({
                msg: "Added public catalog URLs to sitemap",
                agentCount: agents.length,
                channelCount: channels.length,
            });

            const constantsDir = resolveWebConstantsDir(routesPath);
            const filteredSeoPaths = loadFilteredProgrammaticSeoPaths(routesManifestPath);
            if (constantsDir) {
                const programmaticPaths = buildProgrammaticSitemapPaths(constantsDir, filteredSeoPaths);
                pushSitemapPaths(urls, programmaticPaths, "monthly", staticLastMod);
                logger.info({
                    msg: "Added programmatic SEO URLs to sitemap",
                    count: programmaticPaths.length,
                });
            }
        } else {
            logger.warn({ msg: "Public catalog config not found for sitemap", routesPath });
        }
    } catch (error) {
        logger.error({
            msg: "Error processing public catalog for sitemap",
            error: error instanceof Error ? error.message : String(error),
        });
    }

    try {
        const [buildingBlocks, playbooks, creatorUsernames] = await Promise.all([
            fetchPublishedListingSlugs(supabaseClient, "extension"),
            fetchPublishedListingSlugs(supabaseClient, "stack"),
            fetchListingCreatorUsernames(supabaseClient),
        ]);

        for (const listing of buildingBlocks) {
            if (!listing.owner_username) continue;
            urls.push({
                url: `/creators/${encodeURIComponent(listing.owner_username)}/building-blocks/${encodeURIComponent(listing.slug)}`,
                lastMod: listing.updated_at
                    ? new Date(listing.updated_at).toISOString().slice(0, 10)
                    : staticLastMod,
                changeFreq: "weekly",
            });
        }

        for (const listing of playbooks) {
            if (!listing.owner_username) continue;
            urls.push({
                url: `/creators/${encodeURIComponent(listing.owner_username)}/playbooks/${encodeURIComponent(listing.slug)}`,
                lastMod: listing.updated_at
                    ? new Date(listing.updated_at).toISOString().slice(0, 10)
                    : staticLastMod,
                changeFreq: "weekly",
            });
        }

        for (const username of creatorUsernames) {
            urls.push({
                url: `/creators/${encodeURIComponent(username)}`,
                lastMod: staticLastMod,
                changeFreq: "monthly",
            });
        }

        logger.info({
            msg: "Added listing catalog URLs to sitemap",
            buildingBlockCount: buildingBlocks.length,
            playbookCount: playbooks.length,
            creatorCount: creatorUsernames.length,
        });
    } catch (error) {
        logger.error({
            msg: "Error processing listing catalog for sitemap",
            error: error instanceof Error ? error.message : String(error),
        });
    }

    try {
        const [categorySlugs, tagSlugs] = await Promise.all([
            fetchActiveListingCategorySlugs(supabaseClient),
            fetchActiveListingTagSlugs(supabaseClient),
        ]);
        const hubPaths = listingHubPathsFromSlugs(categorySlugs, tagSlugs);
        pushSitemapPaths(urls, hubPaths, "weekly", staticLastMod);
        logger.info({
            msg: "Added listing hub filter URLs to sitemap",
            categoryCount: categorySlugs.length,
            tagCount: tagSlugs.length,
            urlCount: hubPaths.length,
        });
    } catch (error) {
        logger.error({
            msg: "Error processing listing hub filters for sitemap",
            error: error instanceof Error ? error.message : String(error),
        });
    }

    try {
        const [sites, categorySlugs, tagSlugs] = await Promise.all([
            fetchPublishedLinkDirectorySiteSlugs(supabaseClient),
            fetchLinkDirectoryCategorySlugs(supabaseClient),
            fetchLinkDirectoryTagSlugs(supabaseClient),
        ]);

        for (const site of sites) {
            urls.push({
                url: `${BUILD_BACKLINKS_HUB_PREFIX}/${encodeURIComponent(site.slug)}`,
                lastMod: site.updated_at
                    ? new Date(site.updated_at).toISOString().slice(0, 10)
                    : staticLastMod,
                changeFreq: "weekly",
            });
        }

        const sitemapTagSlugs = mergeBuildBacklinksSitemapTagSlugs(tagSlugs);
        const hubPaths = buildBacklinksHubPathsFromSlugs(categorySlugs, sitemapTagSlugs);
        pushSitemapPaths(urls, hubPaths, "weekly", staticLastMod);

        logger.info({
            msg: "Added link directory URLs to sitemap",
            siteCount: sites.length,
            categoryCount: categorySlugs.length,
            editorialTagCount: tagSlugs.length,
            tagCount: sitemapTagSlugs.length,
            filterUrlCount: hubPaths.length,
        });
    } catch (error) {
        logger.error({
            msg: "Error processing link directory for sitemap",
            error: error instanceof Error ? error.message : String(error),
        });
    }

    const filtered = urls.filter((u) => {
        const exclude = EXCLUDED_PATHS.some(
            (excluded) => u.url === excluded || u.url.startsWith(excluded + "/")
        );
        return !exclude;
    });

    const withChangefreq = filtered.map((u) => applySitemapChangefreqHints(u));

    return dedupeByUrl(withChangefreq);
}

function toSitemapXml(urls: SitemapUrl[], baseURL: string): string {
    const base = baseURL.replace(/\/$/, "");
    const urlEntries = urls
        .map((u) => {
            const pathPart = u.url.startsWith("/") ? u.url : `/${u.url}`;
            const loc = escapeXml(`${base}${pathPart}`);
            const lastmod = u.lastMod ? `<lastmod>${escapeXml(u.lastMod)}</lastmod>` : "";
            const cf = u.changeFreq ? `<changefreq>${escapeXml(u.changeFreq)}</changefreq>` : "";
            return `  <url><loc>${loc}</loc>${lastmod}${cf}</url>`;
        })
        .join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>`;
}

export function generateSitemapMiddleware(options: GenerateSitemapOptions): RequestHandler {
    const { baseURL } = options;
    return async (_req, res) => {
        try {
            const urls = await generateSitemapUrls(options);
            const xml = toSitemapXml(urls, baseURL);
            logger.info({ msg: "Sitemap generated", urlCount: urls.length });
            res.type("application/xml").send(xml);
        } catch (error) {
            logger.error({
                msg: "Sitemap generation error",
                error: error instanceof Error ? error.message : String(error),
            });
            const fallbackLastMod = lastModFromManifestGenerated(getBundledRoutesManifest());
            const fallback = toSitemapXml(
                [{ url: "/", changeFreq: "daily", lastMod: fallbackLastMod }],
                baseURL
            );
            res.type("application/xml").send(fallback);
        }
    };
}
