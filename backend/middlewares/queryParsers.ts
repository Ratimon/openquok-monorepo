import type { Request, RequestHandler } from "express";

/** Primitive query parsers for reuse. */
export const QueryParsers = {
    string: (value: string | string[] | undefined): string | null => {
        if (!value) return null;
        if (typeof value === "string") return value;
        if (Array.isArray(value)) return value[0] ?? null;
        return null;
    },
    number: (value: string | string[] | undefined): number | undefined => {
        if (!value) return undefined;
        const str = Array.isArray(value) ? value[0] : value;
        if (typeof str !== "string") return undefined;
        const parsed = Number.parseInt(str, 10);
        return Number.isNaN(parsed) ? undefined : parsed;
    },
    boolean: (value: string | string[] | undefined): boolean | null => {
        if (!value) return null;
        const str = Array.isArray(value) ? value[0] : value;
        if (typeof str !== "string") return null;
        return str.toLowerCase() === "true";
    },
    json: <T = unknown>(value: string | string[] | undefined): T | null => {
        if (!value) return null;
        const str = Array.isArray(value) ? value[0] : value;
        if (typeof str !== "string") return null;
        try {
            return JSON.parse(str) as T;
        } catch {
            return null;
        }
    },
};

const stringArray = (value: string | string[] | undefined): string[] | null => {
    if (!value) return null;
    if (Array.isArray(value)) return value;
    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [value];
        } catch {
            if (value.includes(",")) {
                return value
                    .split(",")
                    .map((item) => item.trim())
                    .filter((item) => item.length > 0);
            }
            return [value];
        }
    }
    return null;
};

interface QueryParseRules {
    [key: string]: (value: string | string[] | undefined) => unknown;
}

function createQueryParser<TQuery extends Record<string, unknown>>(
    rules: QueryParseRules
): RequestHandler {
    return (req, _res, next) => {
        try {
            const parsedQuery: Partial<TQuery> = {};
            for (const [key, parser] of Object.entries(rules)) {
                (parsedQuery as Record<string, unknown>)[key] = parser(
                    req.query[key] as string | string[] | undefined
                );
            }
            (req as Request & { parsedQuery: Partial<TQuery> }).parsedQuery = parsedQuery;
            next();
        } catch (error) {
            next(error);
        }
    };
}

export interface ParsedConfigPropertiesQuery {
    properties?: string[] | null;
}

export function createConfigPropertiesParser(): RequestHandler {
    return createQueryParser<Record<string, unknown> & ParsedConfigPropertiesQuery>({
        properties: stringArray,
    });
}

export interface ParsedCombinedConfigPropertiesQuery {
    companyProperties?: string[] | null;
    marketingProperties?: string[] | null;
}

export function createCombinedConfigPropertiesParser(): RequestHandler {
    return createQueryParser<Record<string, unknown> & ParsedCombinedConfigPropertiesQuery>({
        companyProperties: stringArray,
        marketingProperties: stringArray,
    });
}

/** Published blog posts list query (limit, skipId, skip, searchTerm, topicId, sortByKey, sortByOrder, range, authorId). */
export interface ParsedPublishedBlogPostsQuery extends Record<string, unknown> {
    limit?: number;
    skipId?: string | null;
    skip?: number;
    searchTerm?: string | null;
    topicId?: string | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
    authorId?: string | null;
    isFeatured?: boolean | null;
}

const combineParsers = (...parserSets: QueryParseRules[]): QueryParseRules =>
    parserSets.reduce((combined, parsers) => ({ ...combined, ...parsers }), {});

const CommonQueryParsers = {
    pagination: { limit: QueryParsers.number, skipId: QueryParsers.string },
    skip: { skip: QueryParsers.number },
    search: { searchTerm: QueryParsers.string },
    blogFiltering: {
        topicId: QueryParsers.string,
        authorId: QueryParsers.string,
        isFeatured: QueryParsers.boolean,
    },
    sorting: { sortByKey: QueryParsers.string, sortByOrder: QueryParsers.boolean },
    range: { range: QueryParsers.json<{ start: number; end: number }> },
};

const publishedBlogPostsRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.skip,
    CommonQueryParsers.search,
    CommonQueryParsers.blogFiltering,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range
);

export function createPublishedBlogPostsParser(): RequestHandler {
    return createQueryParser<ParsedPublishedBlogPostsQuery>(publishedBlogPostsRules);
}

/** Admin blog posts list query (limit, searchTerm, topicId, sortByKey, sortByOrder, range). No skipId/skip/authorId. */
export interface ParsedAdminBlogPostsQuery extends Record<string, unknown> {
    limit?: number;
    searchTerm?: string | null;
    topicId?: string | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
}

const adminBlogPostsRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.search,
    CommonQueryParsers.blogFiltering,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range
);

export function createAdminBlogPostsParser(): RequestHandler {
    return createQueryParser<ParsedAdminBlogPostsQuery>(adminBlogPostsRules);
}

/** Admin blog comments list query (limit, searchTerm, sortByKey, sortByOrder, range). No topicId. */
export interface ParsedAdminBlogCommentsQuery extends Record<string, unknown> {
    limit?: number;
    searchTerm?: string | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
}

const adminBlogCommentsRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.search,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range
);

export function createAdminBlogCommentsParser(): RequestHandler {
    return createQueryParser<ParsedAdminBlogCommentsQuery>(adminBlogCommentsRules);
}

/** Admin blog activities list query (limit, sortByKey, sortByOrder, range, post_id, activity_type). */
export interface ParsedAdminBlogActivitiesQuery extends Record<string, unknown> {
    limit?: number;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
    post_id?: string | null;
    activity_type?: string | null;
}

const adminBlogActivitiesRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range,
    { post_id: QueryParsers.string, activity_type: QueryParsers.string }
);

export function createAdminBlogActivitiesParser(): RequestHandler {
    return createQueryParser<ParsedAdminBlogActivitiesQuery>(adminBlogActivitiesRules);
}

/** Resend list received emails query (limit, after, before) — see AdminRoute GET /emails/receiving. */
export interface ParsedListReceivedEmailsQuery extends Record<string, unknown> {
    limit?: number;
    after?: string | null;
    before?: string | null;
}

const listReceivedEmailsRules = {
    limit: QueryParsers.number,
    after: QueryParsers.string,
    before: QueryParsers.string,
};

export function createListReceivedEmailsParser(): RequestHandler {
    return createQueryParser<ParsedListReceivedEmailsQuery>(listReceivedEmailsRules);
}

/** Notifications list/count query (`organizationId`). Expect Zod validation on the route before this runs. */
export interface ParsedNotificationOrganizationQuery extends Record<string, unknown> {
    organizationId: string | null;
}

export function createNotificationOrganizationQueryParser(): RequestHandler {
    return createQueryParser<ParsedNotificationOrganizationQuery>({
        organizationId: QueryParsers.string,
    });
}

const notificationPageParser = (value: string | string[] | undefined): number => {
    const n = QueryParsers.number(value);
    if (n === undefined || n < 0) {
        return 0;
    }
    return n;
};

const notificationLimitParser = (value: string | string[] | undefined): number => {
    const n = QueryParsers.number(value);
    if (n === undefined || n < 1) {
        return 10;
    }
    return Math.min(n, 100);
};

/** Notifications paginated query (`organizationId`, `page` default 0, `limit` default 10). Expect Zod validation on the route before this runs. */
export interface ParsedNotificationPaginatedQuery extends Record<string, unknown> {
    organizationId: string | null;
    page: number;
    limit: number;
}

export function createNotificationPaginatedQueryParser(): RequestHandler {
    return createQueryParser<ParsedNotificationPaginatedQuery>({
        organizationId: QueryParsers.string,
        page: notificationPageParser,
        limit: notificationLimitParser,
    });
}

/** Published listings list query. */
export interface ParsedPublishedListingsQuery extends Record<string, unknown> {
    limit?: number;
    skipId?: string | null;
    skip?: number;
    searchTerm?: string | null;
    tagSlugs?: string[] | null;
    categorySlug?: string | null;
    extensionType?: string | null;
    listingKind?: string | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
}

const publishedListingsRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.skip,
    CommonQueryParsers.search,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range,
    {
        tagSlugs: stringArray,
        categorySlug: QueryParsers.string,
        extensionType: QueryParsers.string,
        listingKind: QueryParsers.string,
    }
);

export function createPublishedListingsParser(): RequestHandler {
    return createQueryParser<ParsedPublishedListingsQuery>(publishedListingsRules);
}

/** Admin listings list query. */
export interface ParsedAdminListingsQuery extends Record<string, unknown> {
    limit?: number;
    searchTerm?: string | null;
    listingKind?: string | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
}

const adminListingsRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.search,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range,
    { listingKind: QueryParsers.string }
);

export function createAdminListingsParser(): RequestHandler {
    return createQueryParser<ParsedAdminListingsQuery>(adminListingsRules);
}

/** Category/tag pagination (limit, offset). */
export interface ParsedCategoriesPaginationQuery extends Record<string, unknown> {
    limit?: number;
    offset?: number;
}

export function createCategoriesPaginationParser(): RequestHandler {
    return createQueryParser<ParsedCategoriesPaginationQuery>({
        limit: QueryParsers.number,
        offset: QueryParsers.number,
    });
}

/** Admin listing comments list query. */
export interface ParsedAdminListingCommentsQuery extends Record<string, unknown> {
    limit?: number;
    searchTerm?: string | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
}

const adminListingCommentsRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.search,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range
);

export function createAdminListingCommentsParser(): RequestHandler {
    return createQueryParser<ParsedAdminListingCommentsQuery>(adminListingCommentsRules);
}

/** Admin link directory site comments list query. */
export interface ParsedAdminLinkDirectorySiteCommentsQuery extends Record<string, unknown> {
    limit?: number;
    searchTerm?: string | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
}

export function createAdminLinkDirectorySiteCommentsParser(): RequestHandler {
    return createQueryParser<ParsedAdminLinkDirectorySiteCommentsQuery>(adminListingCommentsRules);
}

/** Admin listing activities list query. */
export interface ParsedAdminListingActivitiesQuery extends Record<string, unknown> {
    limit?: number;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
    listing_id?: string | null;
    activity_type?: string | null;
}

const adminListingActivitiesRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range,
    { listing_id: QueryParsers.string, activity_type: QueryParsers.string }
);

export function createAdminListingActivitiesParser(): RequestHandler {
    return createQueryParser<ParsedAdminListingActivitiesQuery>(adminListingActivitiesRules);
}

/** Published link directory hub list query. */
export interface ParsedPublishedLinkDirectoryQuery extends Record<string, unknown> {
    limit?: number;
    skip?: number;
    searchTerm?: string | null;
    tagSlugs?: string[] | null;
    categorySlug?: string | null;
    costTiers?: string[] | null;
    dofollow?: string[] | null;
    effort?: string[] | null;
    approvalMode?: string[] | null;
    opportunityTypeSlugs?: string[] | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
}

const publishedLinkDirectoryRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.skip,
    CommonQueryParsers.search,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range,
    {
        tagSlugs: stringArray,
        categorySlug: QueryParsers.string,
        costTiers: stringArray,
        dofollow: stringArray,
        effort: stringArray,
        approvalMode: stringArray,
        opportunityTypeSlugs: stringArray,
    }
);

export function createPublishedLinkDirectoryParser(): RequestHandler {
    return createQueryParser<ParsedPublishedLinkDirectoryQuery>(publishedLinkDirectoryRules);
}

/** Admin link directory sites list query. */
export interface ParsedAdminLinkDirectoryQuery extends Record<string, unknown> {
    limit?: number;
    searchTerm?: string | null;
    sortByKey?: string | null;
    sortByOrder?: boolean | null;
    range?: { start: number; end: number } | null;
}

const adminLinkDirectoryRules = combineParsers(
    CommonQueryParsers.pagination,
    CommonQueryParsers.search,
    CommonQueryParsers.sorting,
    CommonQueryParsers.range
);

export function createAdminLinkDirectoryParser(): RequestHandler {
    return createQueryParser<ParsedAdminLinkDirectoryQuery>(adminLinkDirectoryRules);
}
