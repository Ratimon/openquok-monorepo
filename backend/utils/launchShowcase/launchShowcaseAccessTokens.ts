import { randomBytes } from "node:crypto";

import { config } from "../../config/GlobalConfig";
import {
    hashProgrammaticToken,
    hashProgrammaticTokenCandidates,
    timingSafeEqualHexOrPrefixed,
} from "../auth/tokenHash";

export function generateLaunchShowcaseClaimRawToken(): string {
    return randomBytes(32).toString("base64url");
}

export function hashLaunchShowcaseClaimToken(rawToken: string, secret: string): string {
    return hashProgrammaticToken(rawToken, secret);
}

export function verifyLaunchShowcaseClaimToken(
    rawToken: string,
    storedHash: string,
    secret: string
): boolean {
    const candidates = hashProgrammaticTokenCandidates(rawToken, secret);
    for (const candidate of candidates) {
        if (timingSafeEqualHexOrPrefixed(candidate, storedHash)) {
            return true;
        }
    }
    return false;
}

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