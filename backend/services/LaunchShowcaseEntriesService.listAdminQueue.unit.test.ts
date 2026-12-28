/// <reference types="jest" />
import { faker } from "@faker-js/faker";
import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";
import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";

describe("LaunchShowcaseEntriesService.listAdminQueue", () => {
    const organizationId = faker.string.uuid();
    const submitterUserId = faker.string.uuid();
    const entryId = faker.string.uuid();

    let repository: jest.Mocked<
        Pick<
            LaunchShowcaseRepository,
            | "listEntriesForAdminReview"
            | "listOrganizationNamesByIds"
            | "listSubmitterContactsByUserIds"
            | "getLatestReviewQueuedAtForUser"
            | "findLatestQualifyingNoteOutsideOrganizationSince"
            | "findLatestQualifyingRatingOutsideOrganizationSince"
            | "userHasQualifyingNoteOutsideOrganizationSince"
            | "userHasQualifyingRatingOutsideOrganizationSince"
            | "findEntryById"
        >
    >;
    let service: LaunchShowcaseEntriesService;

    function queuedRow(overrides: Partial<LaunchShowcaseEntryRow> = {}) {
        return {
            id: entryId,
            organization_id: organizationId,
            product_profile_id: faker.string.uuid(),
            slug: "demo-product",
            status: "queued" as const,
            launch_sku: "free" as const,
            target_launch_sku: "free" as const,
            approved_at: null,
            review_queued_at: "2026-12-27T10:00:00.000Z",
            dofollow_override: null,
            submit_gate_waived: false,
            created_by_user_id: submitterUserId,
            last_rejected_at: null,
            ...overrides,
            product_profile: {
                id: faker.string.uuid(),
                name: "Demo Product",
                tagline: "Tagline",
                description: null,
                website_url: "https://example.com",
                logo_url: null,
                profile_data: null,
            },
        };
    }

    beforeEach(() => {
        repository = {
            listEntriesForAdminReview: jest.fn().mockResolvedValue([queuedRow()]),
            listOrganizationNamesByIds: jest
                .fn()
                .mockResolvedValue(new Map([[organizationId, "Acme Workspace"]])),
            listSubmitterContactsByUserIds: jest.fn().mockResolvedValue(
                new Map([
                    [
                        submitterUserId,
                        { email: "maker@example.com", displayName: "Maker" },
                    ],
                ])
            ),
            getLatestReviewQueuedAtForUser: jest.fn().mockResolvedValue(null),
            findLatestQualifyingNoteOutsideOrganizationSince: jest.fn().mockResolvedValue({
                noteId: faker.string.uuid(),
                postGroupId: faker.string.uuid(),
                bodySnippet: "A qualifying community note for the gate.",
                createdAt: "2026-12-27T09:00:00.000Z",
                chartEntrySlug: "peer-product",
                chartProductName: "Peer",
            }),
            findLatestQualifyingRatingOutsideOrganizationSince: jest.fn().mockResolvedValue({
                noteId: faker.string.uuid(),
                rating: "helpful",
                createdAt: "2026-12-27T09:30:00.000Z",
                chartEntrySlug: "peer-product",
                chartProductName: "Peer",
            }),
            userHasQualifyingNoteOutsideOrganizationSince: jest.fn().mockResolvedValue(true),
            userHasQualifyingRatingOutsideOrganizationSince: jest.fn().mockResolvedValue(true),
            findEntryById: jest.fn().mockImplementation(async () => queuedRow()),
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

    it("returns submitter, organization, gate, and evidence for a first listing", async () => {
        const rows = await service.listAdminQueue();

        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
            id: entryId,
            organizationName: "Acme Workspace",
            submitterUserId,
            submitterEmail: "maker@example.com",
            submitterDisplayName: "Maker",
            reviewQueuedAt: "2026-12-27T10:00:00.000Z",
            submissionKind: "first_listing",
            submitGate: {
                noteSatisfied: true,
                ratingSatisfied: true,
                gateCreditedForResubmit: false,
                waived: false,
            },
        });
        expect(rows[0]?.gateEvidence?.note?.chartEntrySlug).toBe("peer-product");
        expect(rows[0]?.gateEvidence?.rating?.rating).toBe("helpful");
    });

    it("credits the gate and omits evidence after a prior rejection", async () => {
        repository.listEntriesForAdminReview.mockResolvedValue([
            queuedRow({ last_rejected_at: "2026-12-26T12:00:00.000Z" }),
        ]);

        const rows = await service.listAdminQueue();

        expect(rows[0]?.submissionKind).toBe("resubmit_after_reject");
        expect(rows[0]?.submitGate.gateCreditedForResubmit).toBe(true);
        expect(rows[0]?.gateEvidence).toBeNull();
        expect(repository.findLatestQualifyingNoteOutsideOrganizationSince).not.toHaveBeenCalled();
    });

    it("marks additional listings when a prior queue watermark exists", async () => {
        repository.getLatestReviewQueuedAtForUser.mockResolvedValue("2026-12-20T08:00:00.000Z");

        const rows = await service.listAdminQueue();

        expect(rows[0]?.submissionKind).toBe("additional_listing");
        expect(repository.findLatestQualifyingNoteOutsideOrganizationSince).toHaveBeenCalledWith(
            submitterUserId,
            organizationId,
            "2026-12-20T08:00:00.000Z"
        );
    });
});