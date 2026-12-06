import {
    configuredPublicMediaBaseUrl,
    publicUrlForObjectKey,
} from "../../../repositories/MediaRepository.js";

/** Only http(s) media we host (or explicit object keys) may be inlined in article HTML. */
export function isAllowedXInlineImageSrc(src: string): boolean {
    const trimmed = (src ?? "").trim();
    if (!trimmed) return false;

    if (!/^https?:\/\//i.test(trimmed)) {
        return Boolean(publicUrlForObjectKey(trimmed));
    }

    const base = configuredPublicMediaBaseUrl();
    if (!base) return true;
    return trimmed.startsWith(`${base}/`);
}