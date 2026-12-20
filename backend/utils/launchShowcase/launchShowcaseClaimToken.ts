import { randomBytes } from "node:crypto";

import { hashProgrammaticToken, hashProgrammaticTokenCandidates, timingSafeEqualHexOrPrefixed } from "../auth/tokenHash";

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