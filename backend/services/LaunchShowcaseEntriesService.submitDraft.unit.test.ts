import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";

function profile(organizationId: string) {
    return {
        organization_id: organizationId,
        profile_kind: "product",
        name: "Acme",
    };
}

describe("LaunchShowcaseEntriesService submit draft columns", () => {
    it("persists lead post URL and integration on workspace upsert", async () => {
        const upsertEntry = jest.fn().mockResolvedValue({
            id: "entry-1",
            slug: "acme",
            status: "draft",
            launch_sku: "free",
            target_launch_sku: "standard",
            product_profile_id: "profile-1",
            approved_at: null,
            draft_lead_post_url: "https://x.com/acme/status/1",
            draft_integration_id: "int-1",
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
            {
                importNativePost: jest.fn().mockResolvedValue({}),
                listOwnedPostsForIntegration: jest.fn(),
                previewOwnedPost: jest.fn(),
            } as never,
            {
                resolvePaidLaunchSkuForQueue: jest.fn(),
                assertCanUseFreeLaunchSku: jest.fn(),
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
            targetLaunchSku: "standard",
            integrationIds: ["int-1"],
            postUrls: ["https://x.com/acme/status/1"],
        });

        expect(upsertEntry).toHaveBeenCalledWith(
            expect.objectContaining({
                updateSubmitDraft: true,
                draftLeadPostUrl: "https://x.com/acme/status/1",
                draftIntegrationId: "int-1",
            })
        );
    });
});