import {
    FREE_WEEKLY_NEW_POST_GROUP_LIMIT,
    PREMIUM_WEEKLY_NEW_POST_GROUP_LIMIT,
    STANDARD_WEEKLY_NEW_POST_GROUP_LIMIT,
    weeklyNewPostGroupLimitForSku,
} from "./launchShowcaseLimits";

describe("launchShowcaseLimits", () => {
    it("weekly cap per one-time launch SKU", () => {
        expect(weeklyNewPostGroupLimitForSku("free")).toBe(FREE_WEEKLY_NEW_POST_GROUP_LIMIT);
        expect(weeklyNewPostGroupLimitForSku("standard")).toBe(STANDARD_WEEKLY_NEW_POST_GROUP_LIMIT);
        expect(weeklyNewPostGroupLimitForSku("premium")).toBe(PREMIUM_WEEKLY_NEW_POST_GROUP_LIMIT);
    });

    it("documents the free weekly new-group cap", () => {
        expect(FREE_WEEKLY_NEW_POST_GROUP_LIMIT).toBe(5);
    });
});