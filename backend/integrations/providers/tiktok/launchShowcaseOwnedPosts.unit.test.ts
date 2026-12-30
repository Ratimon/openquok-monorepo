import { beforeEach, describe, expect, it, jest } from "@jest/globals";

jest.mock("./tiktokVideoApi.js", () => {
    const actual = jest.requireActual<typeof import("./tiktokVideoApi.js")>("./tiktokVideoApi.js");
    return {
        ...actual,
        listTiktokVideos: jest.fn(),
        queryTiktokVideoMetrics: jest.fn(),
        queryTiktokVideosById: jest.fn(),
    };
});

import {
    fetchTiktokOwnedPostById,
    listTiktokOwnedPosts,
} from "./launchShowcaseOwnedPosts.js";
import {
    listTiktokVideos,
    queryTiktokVideoMetrics,
    queryTiktokVideosById,
} from "./tiktokVideoApi.js";

const mockListTiktokVideos = jest.mocked(listTiktokVideos);
const mockQueryTiktokVideoMetrics = jest.mocked(queryTiktokVideoMetrics);
const mockQueryTiktokVideosById = jest.mocked(queryTiktokVideosById);

describe("tiktok launchShowcaseOwnedPosts", () => {
    beforeEach(() => {
        mockListTiktokVideos.mockReset();
        mockQueryTiktokVideoMetrics.mockReset();
        mockQueryTiktokVideosById.mockReset();
    });

    it("maps previewSourceUrl and create_time on listTiktokOwnedPosts", async () => {
        mockListTiktokVideos.mockResolvedValue([
            {
                id: "7123456789012345678",
                title: "Launch clip",
                cover_image_url: "https://p16.tiktokcdn.com/cover.jpg",
                create_time: 1_700_000_000,
            },
        ]);
        mockQueryTiktokVideoMetrics.mockResolvedValue([
            {
                id: "7123456789012345678",
                view_count: 100,
                like_count: 10,
                comment_count: 2,
                share_count: 1,
            },
        ]);

        const posts = await listTiktokOwnedPosts({
            accessToken: "token",
            username: "openquok",
        });

        expect(posts).toHaveLength(1);
        expect(posts[0]?.previewSourceUrl).toBe("https://p16.tiktokcdn.com/cover.jpg");
        expect(posts[0]?.publishedAt).toBe(new Date(1_700_000_000 * 1000).toISOString());
        expect(posts[0]?.caption).toBe("Launch clip");
        expect(posts[0]?.postUrl).toBe(
            "https://www.tiktok.com/@openquok/video/7123456789012345678"
        );
    });

    it("maps previewSourceUrl, caption, and metrics on fetchTiktokOwnedPostById", async () => {
        mockQueryTiktokVideosById.mockResolvedValue([
            {
                id: "7123456789012345678",
                title: "Title fallback",
                video_description: "  Showcase caption  ",
                cover_image_url: "https://p16.tiktokcdn.com/query-cover.jpg",
                create_time: 1_700_000_100,
                view_count: 50,
                like_count: 5,
                comment_count: 0,
                share_count: 0,
            },
        ]);

        const owned = await fetchTiktokOwnedPostById({
            accessToken: "token",
            videoId: "7123456789012345678",
            username: "brand",
        });

        expect(mockQueryTiktokVideosById).toHaveBeenCalledWith("token", ["7123456789012345678"]);
        expect(owned).not.toBeNull();
        expect(owned?.previewSourceUrl).toBe("https://p16.tiktokcdn.com/query-cover.jpg");
        expect(owned?.caption).toBe("Showcase caption");
        expect(owned?.title).toBe("Showcase caption");
        expect(owned?.publishedAt).toBe(new Date(1_700_000_100 * 1000).toISOString());
    });

    it("returns owned row when fetch query has no engagement counts", async () => {
        mockQueryTiktokVideosById.mockResolvedValue([
            {
                id: "99",
                cover_image_url: "https://p16.tiktokcdn.com/empty-metrics.jpg",
                create_time: 1_700_000_200,
            },
        ]);

        const owned = await fetchTiktokOwnedPostById({
            accessToken: "token",
            videoId: "99",
        });

        expect(owned).not.toBeNull();
        expect(owned?.previewSourceUrl).toBe("https://p16.tiktokcdn.com/empty-metrics.jpg");
        expect(owned?.metrics.viewCount).toBeNull();
        expect(owned?.metrics.likeCount).toBeNull();
    });

    it("returns null from fetch when video.query returns no row", async () => {
        mockQueryTiktokVideosById.mockResolvedValue([]);
        await expect(
            fetchTiktokOwnedPostById({ accessToken: "token", videoId: "missing" })
        ).resolves.toBeNull();
    });
});