import { LaunchShowcaseService } from "./LaunchShowcaseService";
import type { LaunchShowcasePublicProductCatalogRowRpc } from "../data/types/launchShowcaseTypes";

function catalogRow(
    partial: Partial<LaunchShowcasePublicProductCatalogRowRpc> & Pick<LaunchShowcasePublicProductCatalogRowRpc, "slug">
): LaunchShowcasePublicProductCatalogRowRpc {
    return {
        launch_sku: "free",
        approved_at: "2026-06-01T00:00:00.000Z",
        name: partial.slug,
        tagline: null,
        logo_url: null,
        website_url: null,
        profile_data: {},
        total_count: 1,
        ...partial,
    };
}

describe("LaunchShowcaseService.listPublicProductCatalog", () => {
    it("maps RPC rows and uses total_count from the database", async () => {
        const listPublicProductCatalog = jest.fn().mockResolvedValue([
            catalogRow({
                slug: "acme",
                name: "Acme",
                tagline: "Build faster",
                profile_data: { tags: ["SaaS"], pricing: { label: "Free" } },
                total_count: 42,
            }),
        ]);
        const service = new LaunchShowcaseService(
            { listPublicProductCatalog } as never,
            { listNotesForPostGroups: jest.fn() } as never
        );

        const result = await service.listPublicProductCatalog({
            sort: "newest",
            limit: 20,
            offset: 0,
        });

        expect(listPublicProductCatalog).toHaveBeenCalledWith({
            search: null,
            tagSlug: null,
            launchSku: null,
            sort: "newest",
            limit: 20,
            offset: 0,
        });
        expect(result.total).toBe(42);
        expect(result.items).toEqual([
            {
                slug: "acme",
                name: "Acme",
                tagline: "Build faster",
                logoUrl: null,
                tags: ["SaaS"],
                approvedAt: "2026-06-01T00:00:00.000Z",
                launchSku: "free",
                pricingLabel: "Free",
            },
        ]);
    });

    it("passes a single tag slug filter to the repository", async () => {
        const listPublicProductCatalog = jest.fn().mockResolvedValue([]);
        const service = new LaunchShowcaseService(
            { listPublicProductCatalog } as never,
            { listNotesForPostGroups: jest.fn() } as never
        );

        await service.listPublicProductCatalog({
            tagSlug: "saas",
            sort: "name",
            limit: 10,
            offset: 5,
            search: "acme",
        });

        expect(listPublicProductCatalog).toHaveBeenCalledWith({
            search: "acme",
            tagSlug: "saas",
            launchSku: null,
            sort: "name",
            limit: 10,
            offset: 5,
        });
    });

    it("OR-filters multiple tag slugs in the service when more than one tag is requested", async () => {
        const listPublicProductCatalog = jest.fn().mockResolvedValue([
            catalogRow({
                slug: "alpha",
                name: "Alpha",
                profile_data: { tags: ["Developer Tools"] },
                total_count: 2,
            }),
            catalogRow({
                slug: "beta",
                name: "Beta",
                profile_data: { tags: ["Marketing"] },
                total_count: 2,
            }),
        ]);
        const service = new LaunchShowcaseService(
            { listPublicProductCatalog } as never,
            { listNotesForPostGroups: jest.fn() } as never
        );

        const result = await service.listPublicProductCatalog({
            tagSlugs: ["developer-tools", "design"],
            sort: "newest",
            limit: 20,
            offset: 0,
        });

        expect(listPublicProductCatalog).toHaveBeenCalledWith(
            expect.objectContaining({
                tagSlug: null,
                limit: 500,
                offset: 0,
            })
        );
        expect(result.total).toBe(1);
        expect(result.items.map((i) => i.slug)).toEqual(["alpha"]);
    });
});

describe("LaunchShowcaseService.listPublicProductTags", () => {
    it("maps tag rows to slug, label, and count", async () => {
        const listPublicProductTags = jest.fn().mockResolvedValue([
            { tag_slug: "saas", tag_label: "SaaS", product_count: 3 },
        ]);
        const service = new LaunchShowcaseService(
            { listPublicProductTags } as never,
            { listNotesForPostGroups: jest.fn() } as never
        );

        const tags = await service.listPublicProductTags(100);

        expect(listPublicProductTags).toHaveBeenCalledWith(100);
        expect(tags).toEqual([{ slug: "saas", label: "SaaS", count: 3 }]);
    });
});