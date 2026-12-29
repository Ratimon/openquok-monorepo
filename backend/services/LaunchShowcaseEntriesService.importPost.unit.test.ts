import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";

jest.mock("../config/GlobalConfig", () => ({
    config: {
        auth: { securitySecret: "unit-test-secret" },
        server: { frontendDomainUrl: "https://www.example.test" },
    },
}));

const approvedEntry: LaunchShowcaseEntryRow = {
    id: "entry-1",
    organization_id: "org-1",
    product_profile_id: "profile-1",
    slug: "acme",
    status: "approved",
    launch_sku: "free",
    approved_at: new Date().toISOString(),
    dofollow_override: null,
    submit_gate_waived: false,
    created_by_user_id: "user-1",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    preview_share_enabled: false,
    preview_share_token_hash: null,
    preview_share_rotated_at: null,
} as LaunchShowcaseEntryRow;

describe("LaunchShowcaseEntriesService.importPostToWorkspaceEntry", () => {
    const importNativePost = jest.fn();

    const repository = {
        findEntryById: jest.fn(),
    };

    let service: LaunchShowcaseEntriesService;

    beforeEach(() => {
        jest.clearAllMocks();
        service = new LaunchShowcaseEntriesService(
            repository as never,
            {} as never,
            { importNativePost, listOwnedPostsForIntegration: jest.fn(), previewOwnedPost: jest.fn() },
            {} as never,
            { listNotesForPostGroups: jest.fn().mockResolvedValue(new Map()) },
            { listPublicSummaryByIds: jest.fn().mockResolvedValue([]) },
            { notifyApproved: jest.fn(), notifyRejected: jest.fn() }
        );
    });

    it("delegates to ingest for an approved listing", async () => {
        repository.findEntryById.mockResolvedValue(approvedEntry);
        importNativePost.mockResolvedValue({
            showcasePostId: "showcase-1",
            postGroupId: "group-1",
        });

        const result = await service.importPostToWorkspaceEntry({
            organizationId: "org-1",
            userId: "user-1",
            entryId: "entry-1",
            integrationId: "int-1",
            postUrl: "https://x.com/user/status/1",
        });

        expect(importNativePost).toHaveBeenCalledWith({
            organizationId: "org-1",
            entryId: "entry-1",
            integrationId: "int-1",
            postUrl: "https://x.com/user/status/1",
            createdByUserId: "user-1",
        });
        expect(result).toEqual({ showcasePostId: "showcase-1", postGroupId: "group-1" });
    });

    it("rejects when the listing is missing or not in the org", async () => {
        repository.findEntryById.mockResolvedValue(null);

        await expect(
            service.importPostToWorkspaceEntry({
                organizationId: "org-1",
                userId: "user-1",
                entryId: "entry-1",
                integrationId: "int-1",
                postUrl: "https://x.com/user/status/1",
            })
        ).rejects.toMatchObject({ message: "Listing not found", statusCode: 404 });
    });
});