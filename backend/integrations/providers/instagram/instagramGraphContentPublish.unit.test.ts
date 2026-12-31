import {
    buildInstagramAiDisclosureQuery,
    extractComposerMedia,
    normalizeInstagramCollaborators,
    publishInstagramGraphFeedPost,
    resolveInstagramPublishSettings,
} from "./instagramGraphContentPublish.js";

const PUBLIC_JPEG = "https://cdn.example.com/photo-a.jpg";

function graphOkJson(body: unknown): Response {
    return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(body),
    } as Response;
}

function mediaContainerPostUrls(fetchMock: jest.Mock): string[] {
    return fetchMock.mock.calls
        .filter(
            ([url, init]: [string, RequestInit?]) =>
                typeof url === "string" &&
                init?.method === "POST" &&
                url.includes("/media?") &&
                !url.includes("media_publish")
        )
        .map(([url]: [string]) => url);
}

describe("resolveInstagramPublishSettings", () => {
    it("reads flat API keys from providerSettings", () => {
        expect(
            resolveInstagramPublishSettings({
                isGlobal: true,
                providerSettings: {
                    post_type: "story",
                    is_trial_reel: true,
                    graduation_strategy: "SS_PERFORMANCE",
                    collaborators: [{ label: "openquok" }],
                },
            })
        ).toEqual({
            post_type: "story",
            is_trial_reel: true,
            graduation_strategy: "SS_PERFORMANCE",
            collaborators: [{ label: "openquok" }],
            is_ai_generated: false,
        });
    });

    it("reads web composer nested instagram bucket", () => {
        expect(
            resolveInstagramPublishSettings({
                providerSettings: {
                    instagram: {
                        postType: "story",
                        trialReel: false,
                        graduationStrategy: "MANUAL",
                        collaborators: ["creator_one", "@creator_two"],
                    },
                },
            })
        ).toEqual({
            post_type: "story",
            is_trial_reel: false,
            graduation_strategy: "MANUAL",
            collaborators: [{ label: "creator_one" }, { label: "creator_two" }],
            is_ai_generated: false,
        });
    });

    it("prefers nested instagram bucket over flat providerSettings keys", () => {
        expect(
            resolveInstagramPublishSettings({
                providerSettings: {
                    post_type: "post",
                    instagram: { postType: "story" },
                },
            }).post_type
        ).toBe("story");
    });

    it("falls back to defaults when settings are empty", () => {
        expect(resolveInstagramPublishSettings(null)).toEqual({
            post_type: "post",
            is_trial_reel: false,
            graduation_strategy: "MANUAL",
            collaborators: [],
            is_ai_generated: false,
        });
    });

    it("reads flat is_ai_generated from providerSettings", () => {
        expect(
            resolveInstagramPublishSettings({
                providerSettings: { is_ai_generated: true },
            }).is_ai_generated
        ).toBe(true);
    });

    it("reads nested instagram.isAiGenerated", () => {
        expect(
            resolveInstagramPublishSettings({
                providerSettings: {
                    is_ai_generated: false,
                    instagram: { isAiGenerated: true },
                },
            }).is_ai_generated
        ).toBe(true);
    });

    it("reads isAiGenerated string true from root legacy settings", () => {
        expect(resolveInstagramPublishSettings({ isAiGenerated: "true" }).is_ai_generated).toBe(
            true
        );
    });

    it("reads flat isAiGenerated camelCase on providerSettings", () => {
        expect(
            resolveInstagramPublishSettings({
                providerSettings: { isAiGenerated: true },
            }).is_ai_generated
        ).toBe(true);
    });

    it("merges nested instagram bucket over flat is_ai_generated", () => {
        expect(
            resolveInstagramPublishSettings({
                providerSettings: {
                    is_ai_generated: true,
                    instagram: { is_ai_generated: false },
                },
            }).is_ai_generated
        ).toBe(false);
    });
});

describe("buildInstagramAiDisclosureQuery", () => {
    it("appends param for single media and stories when enabled", () => {
        expect(
            buildInstagramAiDisclosureQuery({ enabled: true, isCarouselChild: false })
        ).toBe("&is_ai_generated=true");
    });

    it("omits when disabled", () => {
        expect(
            buildInstagramAiDisclosureQuery({ enabled: false, isCarouselChild: false })
        ).toBe("");
    });

    it("omits on carousel child containers", () => {
        expect(buildInstagramAiDisclosureQuery({ enabled: true, isCarouselChild: true })).toBe("");
    });

    it("appends on carousel parent create (not treated as a child)", () => {
        expect(buildInstagramAiDisclosureQuery({ enabled: true, isCarouselChild: false })).toBe(
            "&is_ai_generated=true"
        );
    });
});

describe("publishInstagramGraphFeedPost AI disclosure query placement", () => {
    const originalFetch = global.fetch;
    let creationSeq = 0;

    afterEach(() => {
        global.fetch = originalFetch;
        jest.restoreAllMocks();
        creationSeq = 0;
    });

    function installPublishFetchMock() {
        const fetchMock = jest.fn(async (url: string, init?: RequestInit) => {
            const method = init?.method ?? "GET";
            if (method === "HEAD") {
                return graphOkJson({});
            }
            if (method === "GET" && url.includes("fields=status_code")) {
                return graphOkJson({ status_code: "FINISHED" });
            }
            if (method === "GET" && url.includes("fields=permalink")) {
                return graphOkJson({ permalink: "https://www.instagram.com/p/abc/" });
            }
            if (method === "POST" && url.includes("/media?")) {
                creationSeq += 1;
                return graphOkJson({ id: `container-${creationSeq}` });
            }
            if (method === "POST" && url.includes("media_publish")) {
                return graphOkJson({ id: "published-media" });
            }
            throw new Error(`unexpected fetch: ${method} ${url}`);
        });
        global.fetch = fetchMock as typeof fetch;
        return fetchMock;
    }

    const basePost = {
        id: "post-1",
        message: "Hello",
        settings: {
            providerSettings: { is_ai_generated: true },
            media: { items: [{ path: PUBLIC_JPEG }] },
        },
    };

    it("includes is_ai_generated on single-image container create", async () => {
        const fetchMock = installPublishFetchMock();

        await publishInstagramGraphFeedPost("ig-user", "token", basePost, {
            graphHostname: "graph.facebook.com",
            apiVersion: "v21.0",
        });

        const creates = mediaContainerPostUrls(fetchMock);
        expect(creates).toHaveLength(1);
        expect(creates[0]).toContain("is_ai_generated=true");
        expect(creates[0]).not.toContain("is_carousel_item=true");
    });

    it("omits is_ai_generated on carousel children and adds it on carousel parent", async () => {
        const fetchMock = installPublishFetchMock();
        const carouselPost = {
            ...basePost,
            settings: {
                providerSettings: { is_ai_generated: true },
                media: {
                    items: [
                        { path: PUBLIC_JPEG },
                        { path: "https://cdn.example.com/photo-b.jpg" },
                    ],
                },
            },
        };

        await publishInstagramGraphFeedPost("ig-user", "token", carouselPost, {
            graphHostname: "graph.facebook.com",
            apiVersion: "v21.0",
        });

        const creates = mediaContainerPostUrls(fetchMock);
        expect(creates).toHaveLength(3);
        expect(creates[0]).toContain("is_carousel_item=true");
        expect(creates[0]).not.toContain("is_ai_generated=true");
        expect(creates[1]).toContain("is_carousel_item=true");
        expect(creates[1]).not.toContain("is_ai_generated=true");
        expect(creates[2]).toContain("media_type=CAROUSEL");
        expect(creates[2]).toContain("is_ai_generated=true");
    });

    it("includes is_ai_generated on each story container when enabled", async () => {
        const fetchMock = installPublishFetchMock();
        const storyPost = {
            ...basePost,
            settings: {
                providerSettings: { post_type: "story", is_ai_generated: true },
                media: {
                    items: [
                        { path: PUBLIC_JPEG },
                        { path: "https://cdn.example.com/photo-b.jpg" },
                    ],
                },
            },
        };

        await publishInstagramGraphFeedPost("ig-user", "token", storyPost, {
            graphHostname: "graph.facebook.com",
            apiVersion: "v21.0",
        });

        const creates = mediaContainerPostUrls(fetchMock);
        expect(creates).toHaveLength(2);
        expect(creates.every((u) => u.includes("media_type=STORIES"))).toBe(true);
        expect(creates.every((u) => u.includes("is_ai_generated=true"))).toBe(true);
    });
});

describe("extractComposerMedia", () => {
    it("preserves thumbnailTimestamp on media items", () => {
        expect(
            extractComposerMedia({
                media: {
                    items: [
                        {
                            id: "m1",
                            path: "social_media/org/reel.mp4",
                            thumbnailTimestamp: 3.5,
                        },
                    ],
                },
            })
        ).toEqual([
            {
                id: "m1",
                path: "social_media/org/reel.mp4",
                thumbnailTimestamp: 3.5,
            },
        ]);
    });
});

describe("normalizeInstagramCollaborators", () => {
    it("caps at three collaborators", () => {
        expect(
            normalizeInstagramCollaborators(["a", "b", "c", "d"]).map((c) => c.label)
        ).toEqual(["a", "b", "c"]);
    });

    it("parses comma-separated legacy string", () => {
        expect(normalizeInstagramCollaborators("one, @two")).toEqual([
            { label: "one" },
            { label: "two" },
        ]);
    });
});
