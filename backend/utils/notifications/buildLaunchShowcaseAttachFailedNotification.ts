import { AppError } from "../../errors/AppError";

/** Keep in sync with `LaunchShowcaseBillingService` exported error codes. */
const LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE = "LAUNCH_BLOCKED_DURING_TRIAL";
const FREE_WEEKLY_LAUNCH_LIMIT_REACHED_ERROR_CODE = "FREE_WEEKLY_LAUNCH_LIMIT_REACHED";

export const LAUNCH_SHOWCASE_ATTACH_FAILED_ACCOUNT_PATH = "/account/billing?tab=launch";

export type LaunchShowcaseAttachFailedNotification = { subject: string; message: string };

function errorCodeFrom(err: AppError): string | undefined {
    const code = err.metadata?.errorCode;
    return typeof code === "string" ? code : undefined;
}

/**
 * In-app copy when a scheduler publish succeeded on the network but Launchpad chart attach was blocked (billing).
 */
export function buildLaunchShowcaseAttachFailedNotification(err: AppError): LaunchShowcaseAttachFailedNotification {
    const code = errorCodeFrom(err);
    if (code === LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE) {
        return {
            subject: "Post published — Launchpad listing locked during trial",
            message:
                "Your post went live on the channel, but it was not added to the Launchpad leaderboard. " +
                "Launch credits unlock after your subscription trial ends and your first invoice is paid.",
        };
    }
    if (code === FREE_WEEKLY_LAUNCH_LIMIT_REACHED_ERROR_CODE) {
        const detail = err.message?.trim();
        return {
            subject: "Post published — weekly Launchpad listing limit reached",
            message: detail
                ? `Your post went live on the channel, but it was not added to the Launchpad leaderboard. ${detail}`
                : "Your post went live on the channel, but it was not added to the Launchpad leaderboard. " +
                  "Buy launch credits on Manage launches to list more posts this week.",
        };
    }
    if (err.message?.includes("Insufficient launch credits")) {
        return {
            subject: "Post published — need launch credits for leaderboard",
            message:
                "Your post went live on the channel, but it was not added to the Launchpad leaderboard. " +
                "Add launch credits on Manage launches, or upgrade for automatic listing after each scheduled publish.",
        };
    }
    const fallbackDetail = err.message?.trim();
    return {
        subject: "Post published — not on Launchpad leaderboard",
        message: fallbackDetail
            ? `Your post went live on the channel, but it was not added to the Launchpad leaderboard. ${fallbackDetail}`
            : "Your post went live on the channel, but it was not added to the Launchpad leaderboard. " +
              "Open Manage launches to buy credits or upgrade your plan.",
    };
}

export function isLaunchShowcaseAttachBillingFailure(err: unknown): err is AppError {
    return err instanceof AppError && err.statusCode === 402;
}