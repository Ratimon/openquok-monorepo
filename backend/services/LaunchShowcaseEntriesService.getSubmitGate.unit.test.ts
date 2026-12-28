import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";

const baseEntry = (overrides: Partial<LaunchShowcaseEntryRow> = {}): LaunchShowcaseEntryRow =>
    ({
        id: "entry-1",
        organization_id: "org-1",
        product_profile_id: "profile-1",
        slug: "acme",
        status: "draft",
        launch_sku: "free",
        target_launch_sku: "free",
        approved_at: null,
        review_queued_at: null,
        dofollow_override: null,
        submit_gate_waived: false,
        created_by_user_id: "user-1",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        preview_share_enabled: false,
        preview_share_token_hash: null,
        preview_share_rotated_at: null,
        draft_lead_post_url: null,
        draft_integration_id: null,
        draft_updated_at: null,
        top3_dofollow_grace_until: null,
        last_rejection_reason: null,
        last_rejected_at: null,
        last_rejected_by_user_id: null,
        ...overrides,
    }) as LaunchShowcaseEntryRow;

describe("LaunchShowcaseEntriesService.getSubmitGate", () => {
    let repository: {
        findEntryById: jest.Mock;
        getLatestReviewQueuedAtForUser: jest.Mock;
        userHasQualifyingNoteOutsideOrganizationSince: jest.Mock;
        userHasQualifyingNoteOnEntrySince: jest.Mock;
        userHasQualifyingRatingOutsideOrganizationSince: jest.Mock;
    };

    let service: LaunchShowcaseEntriesService;

    beforeEach(() => {
        repository = {
            findEntryById: jest.fn(),
            getLatestReviewQueuedAtForUser: jest.fn().mockResolvedValue("2026-01-01T00:00:00.000Z"),
            userHasQualifyingNoteOutsideOrganizationSince: jest.fn().mockResolvedValue(false),
            userHasQualifyingNoteOnEntrySince: jest.fn().mockResolvedValue(false),
            userHasQualifyingRatingOutsideOrganizationSince: jest.fn().mockResolvedValue(false),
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

    it("credits the community gate when resubmitting a rejected listing that was previously queued", async () => {
        repository.findEntryById.mockResolvedValue(
            baseEntry({
                status: "rejected",
                review_queued_at: "2026-01-02T00:00:00.000Z",
            })
        );

        const gate = await service.getSubmitGate("user-1", "org-1", "entry-1");

        expect(gate.gateCreditedForResubmit).toBe(true);
        expect(gate.waived).toBe(false);
        expect(gate.noteSatisfied).toBe(true);
        expect(gate.ratingSatisfied).toBe(true);
        expect(gate.canQueue).toBe(true);
        expect(gate.noteRequiredAfter).toBe("2026-01-01T00:00:00.000Z");
        expect(repository.userHasQualifyingNoteOutsideOrganizationSince).not.toHaveBeenCalled();
        expect(repository.userHasQualifyingRatingOutsideOrganizationSince).not.toHaveBeenCalled();
    });

    it("still evaluates note and rating when the rejected listing was never queued", async () => {
        repository.findEntryById.mockResolvedValue(
            baseEntry({
                status: "rejected",
                review_queued_at: null,
            })
        );
        repository.userHasQualifyingNoteOutsideOrganizationSince.mockResolvedValue(true);
        repository.userHasQualifyingRatingOutsideOrganizationSince.mockResolvedValue(true);

        const gate = await service.getSubmitGate("user-1", "org-1", "entry-1");

        expect(gate.gateCreditedForResubmit).toBe(false);
        expect(gate.canQueue).toBe(true);
        expect(repository.userHasQualifyingNoteOutsideOrganizationSince).toHaveBeenCalled();
        expect(repository.userHasQualifyingRatingOutsideOrganizationSince).toHaveBeenCalled();
    });

    it("always excludes the current entry from the queue watermark when entryId is in-org", async () => {
        repository.findEntryById.mockResolvedValue(
            baseEntry({
                status: "queued",
                review_queued_at: "2026-03-01T12:00:00.000Z",
            })
        );
        repository.userHasQualifyingNoteOutsideOrganizationSince.mockResolvedValue(true);
        repository.userHasQualifyingRatingOutsideOrganizationSince.mockResolvedValue(true);

        await service.getSubmitGate("user-1", "org-1", "entry-1");

        expect(repository.getLatestReviewQueuedAtForUser).toHaveBeenCalledWith(
            "org-1",
            "user-1",
            "entry-1"
        );
    });

    it("counts a qualifying note on the listing entry post group", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry());
        repository.userHasQualifyingNoteOnEntrySince.mockResolvedValue(true);
        repository.userHasQualifyingRatingOutsideOrganizationSince.mockResolvedValue(true);

        const gate = await service.getSubmitGate("user-1", "org-1", "entry-1");

        expect(gate.noteSatisfied).toBe(true);
        expect(gate.canQueue).toBe(true);
        expect(repository.userHasQualifyingNoteOnEntrySince).toHaveBeenCalledWith(
            "user-1",
            "entry-1",
            "2026-01-01T00:00:00.000Z"
        );
    });

    it("returns waived and gate credit when submit_gate_waived is set on a rejected resubmit", async () => {
        repository.findEntryById.mockResolvedValue(
            baseEntry({
                submit_gate_waived: true,
                status: "rejected",
                review_queued_at: "2026-01-02T00:00:00.000Z",
            })
        );

        const gate = await service.getSubmitGate("user-1", "org-1", "entry-1");

        expect(gate.waived).toBe(true);
        expect(gate.gateCreditedForResubmit).toBe(true);
        expect(gate.canQueue).toBe(true);
        expect(repository.userHasQualifyingNoteOutsideOrganizationSince).not.toHaveBeenCalled();
    });
});