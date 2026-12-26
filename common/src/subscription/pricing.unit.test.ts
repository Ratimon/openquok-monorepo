import {
    DEFAULT_MEDIA_STORAGE_QUOTA_BYTES,
    FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE,
    planLimitsForTier,
    pricing,
    resolveWorkspaceMediaStorageQuotaBytes,
} from "./pricing.js";

describe("subscription pricing", () => {
    describe("FREE tier launch limits", () => {
        it("exposes small channel and media caps for unpaid Cloud workspaces", () => {
            expect(pricing.FREE.channel_per_workspace).toBe(3);
            expect(pricing.FREE.media_storage_bytes_per_workspace).toBe(
                FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE
            );
        });
    });

    describe("resolveWorkspaceMediaStorageQuotaBytes", () => {
        it("uses catalog bytes when positive", () => {
            const soloLimits = planLimitsForTier("SOLO");
            expect(resolveWorkspaceMediaStorageQuotaBytes(soloLimits, true)).toBe(
                soloLimits.media_storage_bytes_per_workspace
            );
        });

        it("falls back to self-host default when billing is disabled and catalog is 0", () => {
            const zeroStorage = { ...planLimitsForTier("FREE"), media_storage_bytes_per_workspace: 0 };
            expect(resolveWorkspaceMediaStorageQuotaBytes(zeroStorage, false)).toBe(
                DEFAULT_MEDIA_STORAGE_QUOTA_BYTES
            );
        });

        it("returns 0 when billing is enabled and catalog is unset", () => {
            const zeroStorage = { ...planLimitsForTier("FREE"), media_storage_bytes_per_workspace: 0 };
            expect(resolveWorkspaceMediaStorageQuotaBytes(zeroStorage, true)).toBe(0);
        });
    });
});