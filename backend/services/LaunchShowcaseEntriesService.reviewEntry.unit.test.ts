/// <reference types="jest" />
import { faker } from "@faker-js/faker";
import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";
import type { LaunchShowcaseListingReviewNotificationService } from "./LaunchShowcaseListingReviewNotificationService";

describe("LaunchShowcaseEntriesService.reviewEntry", () => {
    const entryId = faker.string.uuid();
    const reviewerUserId = faker.string.uuid();
    const organizationId = faker.string.uuid();

    let repository: jest.Mocked<
        Pick<
            LaunchShowcaseRepository,
            | "findEntryById"
            | "setEntryStatus"
            | "setEntryReviewRejection"
            | "getProductProfileForEntry"
        >
    >;
    let listingReviewNotification: jest.Mocked<
        Pick<LaunchShowcaseListingReviewNotificationService, "notifyApproved" | "notifyRejected">
    >;
    let service: LaunchShowcaseEntriesService;

    function queuedEntry(): LaunchShowcaseEntryRow {
        return {
            id: entryId,
            organization_id: organizationId,
            product_profile_id: faker.string.uuid(),
            slug: "acme",
            status: "queued",
            launch_sku: "free",
            target_launch_sku: "free",
            approved_at: null,
            review_queued_at: new Date().toISOString(),
            dofollow_override: null,
            submit_gate_waived: false,
            created_by_user_id: faker.string.uuid(),
        };
    }

    beforeEach(() => {
        repository = {
            findEntryById: jest.fn().mockResolvedValue(queuedEntry()),
            setEntryStatus: jest.fn().mockResolvedValue(queuedEntry()),
            setEntryReviewRejection: jest.fn().mockResolvedValue(queuedEntry()),
            getProductProfileForEntry: jest.fn().mockResolvedValue({ name: "Acme Widget" }),
        };
        listingReviewNotification = {
            notifyApproved: jest.fn().mockResolvedValue(undefined),
            notifyRejected: jest.fn().mockResolvedValue(undefined),
        };
        service = new LaunchShowcaseEntriesService(
            repository as never,
            {} as never,
            {} as never,
            {} as never,
            { listNotesForPostGroups: jest.fn() },
            { listPublicSummaryByIds: jest.fn() },
            listingReviewNotification
        );
    });

    it("approves, clears rejection via status update, and notifies submitter", async () => {
        await service.reviewEntry({
            entryId,
            status: "approved",
            reviewerUserId,
        });

        expect(repository.setEntryStatus).toHaveBeenCalledWith(
            entryId,
            "approved",
            expect.any(String)
        );
        expect(repository.setEntryReviewRejection).not.toHaveBeenCalled();
        expect(listingReviewNotification.notifyApproved).toHaveBeenCalledWith(
            expect.objectContaining({
                organizationId,
                entrySlug: "acme",
                productName: "Acme Widget",
            })
        );
    });

    it("rejects with persisted reason and notifies submitter", async () => {
        const entry = queuedEntry();
        repository.findEntryById.mockResolvedValue(entry);

        await service.reviewEntry({
            entryId,
            status: "rejected",
            reviewerUserId,
            rejectionReason: "Please update the product screenshots.",
        });

        expect(repository.setEntryStatus).toHaveBeenCalledWith(entryId, "rejected", null);
        expect(repository.setEntryReviewRejection).toHaveBeenCalledWith(entryId, {
            reason: "Please update the product screenshots.",
            rejectedByUserId: reviewerUserId,
        });
        expect(listingReviewNotification.notifyRejected).toHaveBeenCalledWith(
            expect.objectContaining({
                organizationId,
                entryId,
                rejectionReason: "Please update the product screenshots.",
            })
        );
    });

    it("requires a rejection reason of at least 10 characters", async () => {
        await expect(
            service.reviewEntry({
                entryId,
                status: "rejected",
                reviewerUserId,
                rejectionReason: "short",
            })
        ).rejects.toBeInstanceOf(AppError);

        expect(repository.setEntryStatus).not.toHaveBeenCalled();
        expect(listingReviewNotification.notifyRejected).not.toHaveBeenCalled();
    });
});