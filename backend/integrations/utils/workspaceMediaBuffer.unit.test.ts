import { loadWorkspaceMediaBuffer } from "./workspaceMediaBuffer";

const downloadObjectMock = jest.fn();

jest.mock("../../connections/upload/upload.factory", () => ({
    UploadFactory: {
        createStorage: () => ({
            downloadObject: downloadObjectMock,
        }),
    },
}));

jest.mock("../../repositories/index", () => ({
    storageR2Repository: {},
}));

jest.mock("../../repositories/MediaRepository", () => ({
    objectKeyFromPublicMediaUrl: jest.fn((url: string) => {
        if (url.startsWith("https://cdn.example.com/")) {
            return url.replace("https://cdn.example.com/", "");
        }
        return null;
    }),
    publicUrlForObjectKey: jest.fn((key: string) => `https://cdn.example.com/${key}`),
}));

describe("loadWorkspaceMediaBuffer", () => {
    beforeEach(() => {
        downloadObjectMock.mockReset();
        global.fetch = jest.fn();
    });

    it("reads object keys from storage without HTTP", async () => {
        downloadObjectMock.mockResolvedValue({ buffer: Buffer.from("disk") });

        const buf = await loadWorkspaceMediaBuffer("org/upload/cover.jpg");

        expect(downloadObjectMock).toHaveBeenCalledWith("org/upload/cover.jpg");
        expect(global.fetch).not.toHaveBeenCalled();
        expect(buf.toString()).toBe("disk");
    });

    it("prefers storage when URL is a hosted public URL", async () => {
        downloadObjectMock.mockResolvedValue({ buffer: Buffer.from("r2") });

        const buf = await loadWorkspaceMediaBuffer("https://cdn.example.com/org/a.jpg");

        expect(downloadObjectMock).toHaveBeenCalledWith("org/a.jpg");
        expect(global.fetch).not.toHaveBeenCalled();
        expect(buf.toString()).toBe("r2");
    });

    it("falls back to HTTP when storage misses for object key", async () => {
        downloadObjectMock.mockRejectedValue(new Error("missing"));
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
        });

        const buf = await loadWorkspaceMediaBuffer("org/fallback.jpg");

        expect(buf).toEqual(Buffer.from([1, 2, 3]));
        expect(global.fetch).toHaveBeenCalledWith(
            "https://cdn.example.com/org/fallback.jpg",
            expect.objectContaining({ signal: expect.anything() })
        );
    });

    it("rejects browser-only blob URLs", async () => {
        await expect(loadWorkspaceMediaBuffer("blob:http://localhost/abc")).rejects.toThrow(/browser-only/i);
    });
});