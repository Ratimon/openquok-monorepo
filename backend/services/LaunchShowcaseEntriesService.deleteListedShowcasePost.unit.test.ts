import type { LaunchShowcaseEntryRow, LaunchShowcasePostRow } from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";

const baseEntry = (overrides: Partial<LaunchShowcaseEntryRow> = {}): LaunchShowcaseEntryRow =>
    ({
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
        ...overrides,
    }) as LaunchShowcaseEntryRow;

const basePost = (overrides: Partial<LaunchShowcasePostRow> = {}): LaunchShowcasePostRow =>
    ({
        id: "showcase-post-1",
        post_group_id: "group-1",
        integration_id: "int-1",
        external_id: "ext-1",
        post_id: null,
        source: "native",
        media_kind: "image",
        platform: "instagram",
        title: null,
        caption: "Hi",
        post_url: "https://www.instagram.com/p/abc/",
        published_at: new Date().toISOString(),
        preview_storage_key: null,
        ...overrides,
    }) as LaunchShowcasePostRow;

describe("LaunchShowcaseEntriesService deleteListedShowcasePost", () => {
    let repository: {
        findEntryById: jest.Mock;
        findShowcasePostById: jest.Mock;
        findPostGroupById: jest.Mock;
        deleteShowcasePostById: jest.Mock;
        listPostsForPostGroups: jest.Mock;
        deletePostGroupById: jest.Mock;
        deleteEmptyPostGroupsForEntry: jest.Mock;
    };

    let service: LaunchShowcaseEntriesService;

    beforeEach(() => {
        repository = {
            findEntryById: jest.fn(),
            findShowcasePostById: jest.fn(),
            findPostGroupById: jest.fn(),
            deleteShowcasePostById: jest.fn().mockResolvedValue(undefined),
            listPostsForPostGroups: jest.fn(),
            deletePostGroupById: jest.fn().mockResolvedValue(undefined),
            deleteEmptyPostGroupsForEntry: jest.fn().mockResolvedValue(0),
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

    it("deletes showcase post and removes empty post group", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry());
        repository.findShowcasePostById.mockResolvedValue(basePost());
        repository.findPostGroupById.mockResolvedValue({
            id: "group-1",
            entry_id: "entry-1",
        });
        repository.listPostsForPostGroups.mockResolvedValue([]);

        await service.deleteListedShowcasePost("org-1", "entry-1", "showcase-post-1");

        expect(repository.deleteShowcasePostById).toHaveBeenCalledWith("showcase-post-1");
        expect(repository.deletePostGroupById).toHaveBeenCalledWith("group-1");
    });

    it("keeps post group when other posts remain", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry());
        repository.findShowcasePostById.mockResolvedValue(basePost());
        repository.findPostGroupById.mockResolvedValue({
            id: "group-1",
            entry_id: "entry-1",
        });
        repository.listPostsForPostGroups.mockResolvedValue([
            basePost({ id: "showcase-post-2", platform: "x" }),
        ]);

        await service.deleteListedShowcasePost("org-1", "entry-1", "showcase-post-1");

        expect(repository.deletePostGroupById).not.toHaveBeenCalled();
    });

    it("returns 404 when post is not on the entry", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry());
        repository.findShowcasePostById.mockResolvedValue(basePost());
        repository.findPostGroupById.mockResolvedValue({
            id: "group-1",
            entry_id: "other-entry",
        });

        await expect(
            service.deleteListedShowcasePost("org-1", "entry-1", "showcase-post-1")
        ).rejects.toMatchObject({ statusCode: 404 });
        expect(repository.deleteShowcasePostById).not.toHaveBeenCalled();
    });
});