import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";

const baseEntry = (overrides: Partial<LaunchShowcaseEntryRow> = {}): LaunchShowcaseEntryRow =>
    ({
        id: "entry-1",
        organization_id: "org-1",
        product_profile_id: "profile-1",
        slug: "acme",
        status: "draft",
        launch_sku: "free",
        approved_at: null,
        dofollow_override: null,
        submit_gate_waived: false,
        created_by_user_id: "user-1",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        preview_share_enabled: false,
        preview_share_token_hash: null,
        preview_share_rotated_at: null,
        ...overrides,
    }) as LaunchShowcaseEntryRow;

describe("LaunchShowcaseEntriesService deleteWorkspaceEntry", () => {
    let repository: {
        findEntryById: jest.Mock;
        deleteEntry: jest.Mock;
    };

    let service: LaunchShowcaseEntriesService;

    beforeEach(() => {
        repository = {
            findEntryById: jest.fn(),
            deleteEntry: jest.fn().mockResolvedValue(undefined),
        };
        service = new LaunchShowcaseEntriesService(
            repository as never,
            {} as never,
            {} as never,
            {} as never,
            { listNotesForPostGroups: jest.fn() },
            { listPublicSummaryByIds: jest.fn() },
            { notifyApproved: jest.fn(), notifyRejected: jest.fn() }
        );
    });

    it("deletes non-approved workspace entries", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry({ status: "draft" }));

        await service.deleteWorkspaceEntry("org-1", "entry-1");

        expect(repository.deleteEntry).toHaveBeenCalledWith("entry-1");
    });

    it("rejects delete for approved listings", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry({ status: "approved" }));

        await expect(service.deleteWorkspaceEntry("org-1", "entry-1")).rejects.toBeInstanceOf(AppError);
        expect(repository.deleteEntry).not.toHaveBeenCalled();
    });

    it("returns 404 when entry is outside the workspace", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry({ organization_id: "other-org" }));

        await expect(service.deleteWorkspaceEntry("org-1", "entry-1")).rejects.toMatchObject({
            statusCode: 404,
        });
    });
});