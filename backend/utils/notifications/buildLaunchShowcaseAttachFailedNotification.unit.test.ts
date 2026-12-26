import { AppError } from "../../errors/AppError";
import {
    buildLaunchShowcaseAttachFailedNotification,
    isLaunchShowcaseAttachBillingFailure,
} from "./buildLaunchShowcaseAttachFailedNotification";

describe("buildLaunchShowcaseAttachFailedNotification", () => {
    it("isLaunchShowcaseAttachBillingFailure matches 402 AppError only", () => {
        expect(isLaunchShowcaseAttachBillingFailure(new AppError("nope", 402))).toBe(true);
        expect(isLaunchShowcaseAttachBillingFailure(new AppError("nope", 400))).toBe(false);
        expect(isLaunchShowcaseAttachBillingFailure(new Error("nope"))).toBe(false);
    });

    it("trial policy copy", () => {
        const out = buildLaunchShowcaseAttachFailedNotification(
            new AppError("trial", 402, { errorCode: "LAUNCH_BLOCKED_DURING_TRIAL" })
        );
        expect(out.subject).toContain("trial");
        expect(out.message).toContain("not added to the Launchpad leaderboard");
    });

    it("weekly limit includes server message", () => {
        const out = buildLaunchShowcaseAttachFailedNotification(
            new AppError("Free Launch allows at most 1 posts listed per week. Buy credits for more.", 402, {
                errorCode: "FREE_WEEKLY_LAUNCH_LIMIT_REACHED",
            })
        );
        expect(out.message).toContain("Free Launch allows at most 1");
    });

    it("scheduler channel credit copy", () => {
        const out = buildLaunchShowcaseAttachFailedNotification(
            new AppError("Insufficient launch credits for scheduler listing", 402)
        );
        expect(out.subject).toContain("launch credits");
    });
});