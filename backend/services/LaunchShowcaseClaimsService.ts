import { config } from "../config/GlobalConfig";
import { AppError } from "../errors/AppError";
import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type { LaunchShowcaseClaimPrefill, LaunchShowcaseClaimRow } from "../data/types/launchShowcaseTypes";
import {
    generateLaunchShowcaseClaimRawToken,
    hashLaunchShowcaseClaimToken,
    verifyLaunchShowcaseClaimToken,
} from "../utils/launchShowcase/launchShowcaseAccessTokens";

export type LaunchShowcaseAdminClaimRowDto = {
    id: string;
    recipientEmail: string;
    businessName: string;
    tagline: string | null;
    logoUrl: string | null;
    sourceUrl: string | null;
    outreachSentAt: string | null;
    claimedAt: string | null;
    claimedByUserId: string | null;
    createdAt: string;
    expiresAt: string | null;
    isExpired: boolean;
};

export type LaunchShowcaseAdminCreateClaimResultDto = {
    claim: LaunchShowcaseAdminClaimRowDto;
    outreachToken: string;
};

export type LaunchShowcasePublicClaimPageDto = {
    claimId: string;
    businessName: string;
    tagline: string | null;
    logoUrl: string | null;
    sourceUrl: string | null;
    alreadyClaimed: boolean;
    isExpired: boolean;
};

const DEFAULT_CLAIM_TTL_DAYS = 90;

function claimSecret(): string {
    return (config.auth as { securitySecret?: string }).securitySecret?.trim() ?? "";
}

function parsePrefill(row: LaunchShowcaseClaimRow): LaunchShowcaseClaimPrefill {
    const raw = row.prefill;
    if (!raw || typeof raw !== "object") {
        return {
            recipientEmail: "",
            businessName: "Your product",
        };
    }
    const o = raw as Record<string, unknown>;
    return {
        recipientEmail: typeof o.recipientEmail === "string" ? o.recipientEmail : "",
        businessName: typeof o.businessName === "string" ? o.businessName : "Your product",
        tagline: typeof o.tagline === "string" ? o.tagline : null,
        logoUrl: typeof o.logoUrl === "string" ? o.logoUrl : null,
        sourceUrl: typeof o.sourceUrl === "string" ? o.sourceUrl : null,
        outreachSentAt: typeof o.outreachSentAt === "string" ? o.outreachSentAt : null,
    };
}

function isClaimExpired(row: LaunchShowcaseClaimRow): boolean {
    if (!row.expires_at) return false;
    return new Date(row.expires_at).getTime() < Date.now();
}

function toAdminDto(row: LaunchShowcaseClaimRow): LaunchShowcaseAdminClaimRowDto {
    const prefill = parsePrefill(row);
    return {
        id: row.id,
        recipientEmail: prefill.recipientEmail,
        businessName: prefill.businessName,
        tagline: prefill.tagline ?? null,
        logoUrl: prefill.logoUrl ?? null,
        sourceUrl: prefill.sourceUrl ?? null,
        outreachSentAt: prefill.outreachSentAt ?? null,
        claimedAt: row.claimed_at,
        claimedByUserId: row.claimed_by_user_id,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        isExpired: isClaimExpired(row),
    };
}

export class LaunchShowcaseClaimsService {
    constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

    async listAdminClaims(): Promise<LaunchShowcaseAdminClaimRowDto[]> {
        const rows = await this.launchShowcaseRepository.listLaunchShowcaseClaims();
        return rows.map(toAdminDto);
    }

    async createAdminClaim(params: {
        recipientEmail: string;
        businessName: string;
        tagline?: string;
        logoUrl?: string;
        sourceUrl?: string;
        productProfileId?: string;
        expiresAt?: string;
    }): Promise<LaunchShowcaseAdminCreateClaimResultDto> {
        const secret = claimSecret();
        if (!secret) {
            throw new AppError("Claim tokens are not configured", 503);
        }
        const rawToken = generateLaunchShowcaseClaimRawToken();
        const tokenHash = hashLaunchShowcaseClaimToken(rawToken, secret);
        const prefill: LaunchShowcaseClaimPrefill = {
            recipientEmail: params.recipientEmail,
            businessName: params.businessName,
            tagline: params.tagline ?? null,
            logoUrl: params.logoUrl ?? null,
            sourceUrl: params.sourceUrl ?? null,
            outreachSentAt: null,
        };
        const expiresAt =
            params.expiresAt ??
            new Date(Date.now() + DEFAULT_CLAIM_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
        const row = await this.launchShowcaseRepository.insertLaunchShowcaseClaim({
            tokenHash,
            prefill,
            productProfileId: params.productProfileId ?? null,
            expiresAt,
        });
        return {
            claim: toAdminDto(row),
            outreachToken: rawToken,
        };
    }

    async markAdminClaimSent(claimId: string): Promise<LaunchShowcaseAdminClaimRowDto> {
        const row = await this.launchShowcaseRepository.findLaunchShowcaseClaimById(claimId);
        if (!row) {
            throw new AppError("Claim not found", 404);
        }
        const prefill = parsePrefill(row);
        const updated = await this.launchShowcaseRepository.updateLaunchShowcaseClaimPrefill(claimId, {
            ...prefill,
            outreachSentAt: new Date().toISOString(),
        });
        return toAdminDto(updated);
    }

    async getPublicClaimPage(claimId: string, rawToken: string): Promise<LaunchShowcasePublicClaimPageDto> {
        const secret = claimSecret();
        if (!secret) {
            throw new AppError("Claim not found", 404);
        }
        const row = await this.launchShowcaseRepository.findLaunchShowcaseClaimById(claimId);
        if (!row || !verifyLaunchShowcaseClaimToken(rawToken, row.token_hash, secret)) {
            throw new AppError("Claim not found", 404);
        }
        const prefill = parsePrefill(row);
        const expired = isClaimExpired(row);
        return {
            claimId: row.id,
            businessName: prefill.businessName,
            tagline: prefill.tagline ?? null,
            logoUrl: prefill.logoUrl ?? null,
            sourceUrl: prefill.sourceUrl ?? null,
            alreadyClaimed: Boolean(row.claimed_at),
            isExpired: expired,
        };
    }
}