import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";

function profile(organizationId: string) {
    return {
        organization_id: organizationId,
        profile_kind: "product",
        name: "Acme",
    };
}

describe("LaunchShowcaseEntriesService free launch limit", () => {
    it("allows draft upsert with free SKU without asserting free launch slot (enforced at queue)", async () => {
        const assertCanUseFreeLaunchSku = jest.fn().mockResolvedValue(undefined);
        const upsertEntry = jest.fn().mockResolvedValue({
            id: "entry-1",
            slug: "acme",
            status: "draft",
            launch_sku: "free",
            product_profile_id: "profile-1",
            approved_at: null,
        });
        const launchShowcaseRepository = {
            isSlugTaken: jest.fn().mockResolvedValue(false),
            listEntriesForOrganization: jest.fn().mockResolvedValue([]),
            upsertEntry,
            replaceProfileIntegrations: jest.fn().mockResolvedValue(undefined),
        };
        const service = new LaunchShowcaseEntriesService(
            launchShowcaseRepository as never,
            {
                findProfileById: jest.fn().mockResolvedValue(profile("org-1")),
            } as never,
            {} as never,
            {
                resolvePaidLaunchSkuForQueue: jest.fn(),
                assertCanUseFreeLaunchSku,
                entitledLaunchSkuForWorkspaceUpsert: jest.fn().mockReturnValue("free"),
            } as never,
            {} as never,
            {} as never,
            { notifyApproved: jest.fn(), notifyRejected: jest.fn() }
        );

        await service.upsertWorkspaceEntry({
            organizationId: "org-1",
            userId: "user-1",
            productProfileId: "profile-1",
            slug: "acme",
            targetLaunchSku: "free",
            integrationIds: [],
            postUrls: [],
        });

        expect(assertCanUseFreeLaunchSku).not.toHaveBeenCalled();
        expect(upsertEntry).toHaveBeenCalled();
    });

    it("persists standard target with free entitled tier before checkout", async () => {
        const upsertEntry = jest.fn().mockResolvedValue({
            id: "entry-1",
            slug: "acme",
            status: "draft",
            launch_sku: "free",
            target_launch_sku: "standard",
            product_profile_id: "profile-1",
            approved_at: null,
        });
        const service = new LaunchShowcaseEntriesService(
            {
                isSlugTaken: jest.fn().mockResolvedValue(false),
                listEntriesForOrganization: jest.fn().mockResolvedValue([]),
                upsertEntry,
                replaceProfileIntegrations: jest.fn().mockResolvedValue(undefined),
            } as never,
            {
                findProfileById: jest.fn().mockResolvedValue(profile("org-1")),
            } as never,
            {} as never,
            {
                resolvePaidLaunchSkuForQueue: jest.fn(),
                assertCanUseFreeLaunchSku: jest.fn(),
                entitledLaunchSkuForWorkspaceUpsert: jest.fn().mockReturnValue("free"),
            } as never,
            {} as never,
            {} as never,
            { notifyApproved: jest.fn(), notifyRejected: jest.fn() }
        );

        const row = await service.upsertWorkspaceEntry({
            organizationId: "org-1",
            userId: "user-1",
            productProfileId: "profile-1",
            slug: "acme",
            targetLaunchSku: "standard",
            integrationIds: [],
            postUrls: [],
        });

        expect(upsertEntry).toHaveBeenCalledWith(
            expect.objectContaining({
                launchSku: "free",
                targetLaunchSku: "standard",
                updateSubmitDraft: true,
                draftLeadPostUrl: null,
                draftIntegrationId: null,
            })
        );
        expect(row.launchSku).toBe("free");
        expect(row.targetLaunchSku).toBe("standard");
    });

    it("surfaces FREE_LAUNCH_LIMIT_REACHED from upsert", async () => {
        const assertCanUseFreeLaunchSku = jest.fn().mockRejectedValue(
            new AppError("limit", 402, { errorCode: "FREE_LAUNCH_LIMIT_REACHED" })
        );
        const upsertEntry = jest.fn();
        const service = new LaunchShowcaseEntriesService(
            {
                isSlugTaken: jest.fn().mockResolvedValue(false),
                listEntriesForOrganization: jest.fn().mockResolvedValue([
                    {
                        id: "entry-other",
                        product_profile_id: "profile-other",
                        slug: "other",
                        status: "queued",
                    } satisfies Partial<LaunchShowcaseEntryRow>,
                ]),
                upsertEntry,
                replaceProfileIntegrations: jest.fn(),
            } as never,
            {
                findProfileById: jest.fn().mockResolvedValue(profile("org-1")),
            } as never,
            {} as never,
            {
                resolvePaidLaunchSkuForQueue: jest.fn(),
                assertCanUseFreeLaunchSku,
                entitledLaunchSkuForWorkspaceUpsert: jest.fn().mockReturnValue("free"),
            } as never,
            {} as never,
            {} as never,
            { notifyApproved: jest.fn(), notifyRejected: jest.fn() }
        );

        await expect(
            service.upsertWorkspaceEntry({
                organizationId: "org-1",
                userId: "user-1",
                productProfileId: "profile-1",
                slug: "acme",
                targetLaunchSku: "free",
                integrationIds: [],
                postUrls: [],
            })
        ).rejects.toMatchObject({
            metadata: { errorCode: "FREE_LAUNCH_LIMIT_REACHED" },
        });
        expect(upsertEntry).not.toHaveBeenCalled();
    });
});