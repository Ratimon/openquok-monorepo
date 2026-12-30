/** Infers MIME type from common image file signatures (CDN bodies with wrong/missing Content-Type). */
export function sniffImageContentType(buffer: Buffer): string | null {
    if (buffer.length < 4) return null;

    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return "image/jpeg";
    }

    if (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return "image/png";
    }

    if (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return "image/webp";
    }

    const gifHeader = buffer.subarray(0, 6).toString("ascii");
    if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
        return "image/gif";
    }

    return null;
}

export function resolveFetchedImageContentType(
    headerContentType: string,
    buffer: Buffer
): string | null {
    const normalized = headerContentType.split(";")[0]?.trim().toLowerCase() ?? "";
    if (normalized.startsWith("image/")) {
        return normalized;
    }
    if (
        !normalized ||
        normalized === "application/octet-stream" ||
        normalized === "binary/octet-stream"
    ) {
        return sniffImageContentType(buffer);
    }
    return null;
}