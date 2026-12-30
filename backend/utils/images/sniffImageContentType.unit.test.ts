import { describe, expect, it } from "@jest/globals";

import { resolveFetchedImageContentType, sniffImageContentType } from "./sniffImageContentType";

describe("sniffImageContentType", () => {
    it("detects JPEG", () => {
        const buf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
        expect(sniffImageContentType(buf)).toBe("image/jpeg");
    });

    it("resolveFetchedImageContentType prefers image/* header", () => {
        const buf = Buffer.from([0xff, 0xd8, 0xff]);
        expect(resolveFetchedImageContentType("image/webp", buf)).toBe("image/webp");
    });

    it("resolveFetchedImageContentType sniffs when header is application/octet-stream", () => {
        const buf = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
        expect(resolveFetchedImageContentType("application/octet-stream", buf)).toBe("image/jpeg");
    });

    it("resolveFetchedImageContentType sniffs when header is missing", () => {
        const buf = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
        expect(resolveFetchedImageContentType("", buf)).toBe("image/jpeg");
    });

    it("resolveFetchedImageContentType rejects non-image binary", () => {
        expect(resolveFetchedImageContentType("text/html", Buffer.from("<html>"))).toBeNull();
    });
});