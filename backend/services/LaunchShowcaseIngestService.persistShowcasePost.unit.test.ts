import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";
import { LaunchShowcaseIngestService } from "./LaunchShowcaseIngestService";

jest.mock("../config/GlobalConfig", () => ({
    config: {
        auth: { securitySecret: "unit-test-secret" },
        server: { frontendDomainUrl: "https://www.example.test" },
        launchShowcase: {
            publicDisplay: {
                chartEligiblePlatforms: ["x", "youtube"],
                redactPlatformCaptionOnPublicChart: true,
                redactPlatformPreviewImageOnPublicChart: true,
                productEmbedPlatforms: ["instagram", "facebook", "threads"],
                redactProductCaptionWhenEmbed: true,
            },
        },
    },
}));

const draftEntry = {
    id: "entry-1",
    organization_id: "org-1",
    product_profile_id: "profile-1",
    slug: "acme",
    status: "draft",
    launch_sku: "free",
    target_launch_sku: "standard",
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
} as LaunchShowcaseEntryRow;

const ownedPost = {
    externalId: "tweet-1",
    postUrl: "https://x.com/acme/status/tweet-1",
    title: null,
    caption: "Hello",
    publishedAt: new Date().toISOString(),
    mediaKind: "text" as const,
    metrics: { viewCount: 1, likeCount: 0, commentCount: 0, shareCount: 0 },
};

async function callPersist(
    service: LaunchShowcaseIngestService,
    params: {
        organizationId: string;
        entryId: string;
        integrationId: string;
        owned: typeof ownedPost;
        source: "native" | "openquok";
        existingSchedulerPostId?: string | null;
    }
) {
    const persist = (
        service as unknown as {
            persistShowcasePost: (p: {
                organizationId: string;
                entryId: string;
                integrationId: string;
                owned: typeof ownedPost;
                source: "native" | "openquok";
                schedulerPostGroup: string | null;
                existingSchedulerPostId: string | null;
                createdByUserId: string | null;
                attachPostGroupId: string | null;
            }) => Promise<{ showcasePostId: string; postGroupId: string }>;
        }
    ).persistShowcasePost;

    return persist.call(service, {
        organizationId: params.organizationId,
        entryId: params.entryId,
        integrationId: params.integrationId,
        owned: params.owned,
        source: params.source,
        schedulerPostGroup: null,
        existingSchedulerPostId: params.existingSchedulerPostId ?? null,
        createdByUserId: "user-1",
        attachPostGroupId: null,
    });
}

describe("LaunchShowcaseIngestService.persistShowcasePost native re-import", () => {
    const findEntryById = jest.fn();
    const findShowcasePostByIntegrationExternal = jest.fn();
    const findPostGroupById = jest.fn();
    const insertPostGroup = jest.fn();
    const upsertShowcasePost = jest.fn();
    const upsertMetricSnapshot = jest.fn();
    const deleteEmptyPostGroupsForEntry = jest.fn();
    const insertPostGroupPosts = jest.fn();

    const launchShowcaseRepository = {
        findEntryById,
        findShowcasePostByIntegrationExternal,
        findPostGroupById,
        insertPostGroup,
        upsertShowcasePost,
        upsertMetricSnapshot,
        deleteEmptyPostGroupsForEntry,
    };

    const integrationRepository = {
        getById: jest.fn().mockResolvedValue({ provider_identifier: "x" }),
    };

    let service: LaunchShowcaseIngestService;

    beforeEach(() => {
        jest.clearAllMocks();
        findEntryById.mockResolvedValue(draftEntry);
        upsertShowcasePost.mockResolvedValue({ id: "showcase-1" });
        upsertMetricSnapshot.mockResolvedValue(undefined);
        deleteEmptyPostGroupsForEntry.mockResolvedValue(1);
        service = new LaunchShowcaseIngestService({
            launchShowcaseRepository: launchShowcaseRepository as never,
            launchShowcaseBillingService: {
                requireCreditForNewShowcasePost: jest.fn().mockResolvedValue(undefined),
                planNewPostGroup: jest.fn().mockResolvedValue({ onChart: true }),
            } as never,
            postsRepository: {
                newPostGroup: jest.fn().mockReturnValue("sched-group-1"),
                insertPostGroup: insertPostGroupPosts.mockResolvedValue([{ id: "sched-1" }]),
            } as never,
            integrationRepository: integrationRepository as never,
            integrationManager: { getSocialIntegration: jest.fn() } as never,
            refreshIntegrationService: {} as never,
        });
    });

    it("reuses an existing chart row for the same integration post on the same listing", async () => {
        findShowcasePostByIntegrationExternal.mockResolvedValue({
            id: "showcase-1",
            post_group_id: "group-1",
            post_id: "sched-1",
        });
        findPostGroupById.mockResolvedValue({ id: "group-1", entry_id: "entry-1" });

        await callPersist(service, {
            organizationId: "org-1",
            entryId: "entry-1",
            integrationId: "int-1",
            owned: ownedPost,
            source: "native",
        });

        expect(insertPostGroup).not.toHaveBeenCalled();
        expect(insertPostGroupPosts).not.toHaveBeenCalled();
        expect(upsertShowcasePost).toHaveBeenCalledWith(
            expect.objectContaining({ postGroupId: "group-1", postId: "sched-1" })
        );
        expect(deleteEmptyPostGroupsForEntry).toHaveBeenCalledWith("entry-1", {
            keepPostGroupIds: ["group-1"],
        });
    });

    it("creates a chart row when the post is not yet showcased", async () => {
        findShowcasePostByIntegrationExternal.mockResolvedValue(null);
        insertPostGroup.mockResolvedValue({ id: "group-new" });

        await callPersist(service, {
            organizationId: "org-1",
            entryId: "entry-1",
            integrationId: "int-1",
            owned: ownedPost,
            source: "native",
        });

        expect(insertPostGroup).toHaveBeenCalledTimes(1);
        expect(insertPostGroup).toHaveBeenCalledWith(
            expect.objectContaining({ entryId: "entry-1", onChart: true })
        );
        expect(insertPostGroupPosts).toHaveBeenCalledTimes(1);
        expect(upsertShowcasePost).toHaveBeenCalledWith(
            expect.objectContaining({ postGroupId: "group-new" })
        );
    });
});