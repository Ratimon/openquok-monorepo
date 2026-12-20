import { config } from "../../config/GlobalConfig";

/** Web route prefix for opaque share-preview links (token appended on create/rotate). */
export const LAUNCH_SHOWCASE_PREVIEW_SHARE_PATH_PREFIX = "/products/preview";

export function buildLaunchShowcasePreviewShareRelativePath(token: string): string {
    return `${LAUNCH_SHOWCASE_PREVIEW_SHARE_PATH_PREFIX}/${encodeURIComponent(token)}`;
}

export function buildLaunchShowcasePreviewSharePublicUrl(token: string): string {
    const frontendDomainUrl =
        (config.server as { frontendDomainUrl?: string }).frontendDomainUrl?.trim() ??
        "http://localhost:5173";
    const base = frontendDomainUrl.replace(/\/$/, "");
    return `${base}${buildLaunchShowcasePreviewShareRelativePath(token)}`;
}