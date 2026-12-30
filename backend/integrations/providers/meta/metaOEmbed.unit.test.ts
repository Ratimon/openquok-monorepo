import {
    MetaOEmbedError,
    buildMetaOEmbedRequestUrl,
    clearMetaOEmbedCacheForTests,
    fetchMetaOEmbed,
    normalizeThreadsOEmbedUrl,
    sanitizeMetaOEmbedHtml,
} from "./metaOEmbed";

jest.mock("../../../utils/http/fetchWithTimeout", () => ({
    fetchWithTimeout: jest.fn(),
}));

import { fetchWithTimeout } from "../../../utils/http/fetchWithTimeout";

const mockFetchWithTimeout = jest.mocked(fetchWithTimeout);

function jsonResponse(body: unknown, status = 200): Response {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
    } as Response;
}

describe("normalizeThreadsOEmbedUrl", () => {
    it("rewrites threads.net permalinks to threads.com", () => {
        expect(
            normalizeThreadsOEmbedUrl("https://www.threads.net/@user/post/abc123")
        ).toBe("https://www.threads.com/@user/post/abc123");
    });
});

describe("buildMetaOEmbedRequestUrl", () => {
    it("targets instagram_oembed on the Facebook Graph host", () => {
        const url = buildMetaOEmbedRequestUrl(
            "instagram",
            "https://www.instagram.com/p/AbCdEf/"
        );
        expect(url).toContain("https://graph.facebook.com/");
        expect(url).toContain("/instagram_oembed?");
        expect(url).toContain(encodeURIComponent("https://www.instagram.com/p/AbCdEf/"));
    });

    it("targets oembed_post for Facebook permalinks", () => {
        const url = buildMetaOEmbedRequestUrl(
            "facebook",
            "https://www.facebook.com/555/posts/777"
        );
        expect(url).toContain("/oembed_post?");
    });

    it("targets Threads Graph oembed", () => {
        const url = buildMetaOEmbedRequestUrl(
            "threads",
            "https://www.threads.com/@user/post/xyz"
        );
        expect(url.startsWith("https://graph.threads.com/v1.0/oembed?")).toBe(true);
    });
});

describe("sanitizeMetaOEmbedHtml", () => {
    it("returns trimmed embed markup", () => {
        const html = '<blockquote class="instagram-media">ok</blockquote>';
        expect(sanitizeMetaOEmbedHtml(`  ${html}  `)).toBe(html);
    });

    it("rejects javascript URLs", () => {
        expect(() => sanitizeMetaOEmbedHtml('<a href="javascript:alert(1)">x</a>')).toThrow(MetaOEmbedError);
    });
});

describe("fetchMetaOEmbed", () => {
    beforeEach(() => {
        clearMetaOEmbedCacheForTests();
        mockFetchWithTimeout.mockReset();
    });

    it("rejects URLs that are not showcase permalinks", async () => {
        await expect(fetchMetaOEmbed("https://example.com/post")).rejects.toMatchObject({
            code: "invalid_url",
        });
        expect(mockFetchWithTimeout).not.toHaveBeenCalled();
    });

    it("rejects non-Meta showcase platforms", async () => {
        await expect(fetchMetaOEmbed("https://x.com/user/status/123")).rejects.toMatchObject({
            code: "unsupported_platform",
        });
    });

    it("fetches and caches Instagram oEmbed HTML", async () => {
        mockFetchWithTimeout.mockResolvedValue(
            jsonResponse({
                html: '<blockquote class="instagram-media">embed</blockquote>',
                provider_name: "Instagram",
            })
        );

        const first = await fetchMetaOEmbed("https://www.instagram.com/p/AbCdEf/");
        expect(first).toEqual({
            html: '<blockquote class="instagram-media">embed</blockquote>',
            providerName: "Instagram",
        });
        expect(mockFetchWithTimeout).toHaveBeenCalledTimes(1);

        const second = await fetchMetaOEmbed("https://www.instagram.com/p/AbCdEf/");
        expect(second).toEqual(first);
        expect(mockFetchWithTimeout).toHaveBeenCalledTimes(1);
    });

    it("normalizes threads.net URLs before calling Meta", async () => {
        mockFetchWithTimeout.mockResolvedValue(
            jsonResponse({
                html: "<blockquote>threads</blockquote>",
                provider_name: "Threads",
            })
        );

        await fetchMetaOEmbed("https://www.threads.net/@user/post/shortcode");

        expect(mockFetchWithTimeout).toHaveBeenCalledWith(
            expect.stringContaining(encodeURIComponent("https://www.threads.com/@user/post/shortcode")),
            expect.objectContaining({ timeoutMs: 25_000 })
        );
    });

    it("maps fetch timeouts to upstream MetaOEmbedError", async () => {
        mockFetchWithTimeout.mockRejectedValue(
            new Error("HTTP request timed out after 25000ms (https://graph.facebook.com/)")
        );

        await expect(fetchMetaOEmbed("https://www.instagram.com/p/AbCdEf/")).rejects.toMatchObject({
            code: "upstream",
            message: "Meta oEmbed timed out",
        });
    });

    it("maps Meta Graph errors to upstream failures", async () => {
        mockFetchWithTimeout.mockResolvedValue(
            jsonResponse({ error: { message: "Invalid OAuth access token" } }, 400)
        );

        await expect(fetchMetaOEmbed("https://www.facebook.com/1/posts/2")).rejects.toMatchObject({
            code: "upstream",
        });
    });
});