import type { LaunchShowcaseEntryRow, LaunchShowcaseSku } from "../../data/types/launchShowcaseTypes";

/** Max new post groups listed on the chart per rolling week on Free Launch. */
export const FREE_WEEKLY_NEW_POST_GROUP_LIMIT = 5;

/** One-time Standard Launch weekly chart listing cap. */
export const STANDARD_WEEKLY_NEW_POST_GROUP_LIMIT = 10;

/** One-time Premium Launch weekly chart listing cap. */
export const PREMIUM_WEEKLY_NEW_POST_GROUP_LIMIT = 30;

export const EXTRA_SLOT_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

const ROLLING_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Free launch SKU counts against the org limit once the listing leaves draft/rejected. */
export const FREE_LAUNCH_SLOT_STATUSES: readonly LaunchShowcaseEntryRow["status"][] = [
    "queued",
    "approved",
    "unpublished",
] as const;

export const FREE_LAUNCH_SLOT_STATUS_SET = new Set<LaunchShowcaseEntryRow["status"]>(
    FREE_LAUNCH_SLOT_STATUSES
);

/** Weekly cap for a launch SKU (`null` = unlimited). Active paid subscriptions bypass via billing service. */
export function weeklyNewPostGroupLimitForSku(launchSku: LaunchShowcaseSku): number | null {
    if (launchSku === "free") return FREE_WEEKLY_NEW_POST_GROUP_LIMIT;
    if (launchSku === "standard") return STANDARD_WEEKLY_NEW_POST_GROUP_LIMIT;
    if (launchSku === "premium") return PREMIUM_WEEKLY_NEW_POST_GROUP_LIMIT;
    return null;
}

export function rollingWeekStartIso(nowMs: number = Date.now()): string {
    return new Date(nowMs - ROLLING_WEEK_MS).toISOString();
}