import type { LaunchShowcaseSku } from "../../data/types/launchShowcaseTypes";

/** Max new chart rows (imports or scheduler listings) per rolling week on Free Launch. */
export const FREE_WEEKLY_NEW_POST_GROUP_LIMIT = 5;

export const EXTRA_SLOT_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

const CONCURRENT_CAP_BY_SKU: Record<LaunchShowcaseSku, number> = {
    free: 5,
    standard: 10,
    premium: 20,
};

export function concurrentListingCapForSku(launchSku: LaunchShowcaseSku): number {
    return CONCURRENT_CAP_BY_SKU[launchSku] ?? CONCURRENT_CAP_BY_SKU.free;
}

/** When `extraSlotExpiresAt` is in the future, add one concurrent chart slot. */
export function resolveConcurrentListingCap(
    launchSku: LaunchShowcaseSku,
    extraSlotExpiresAt: string | null | undefined,
    nowMs: number = Date.now()
): number {
    let cap = concurrentListingCapForSku(launchSku);
    if (extraSlotExpiresAt) {
        const t = Date.parse(extraSlotExpiresAt);
        if (!Number.isNaN(t) && t > nowMs) {
            cap += 1;
        }
    }
    return cap;
}