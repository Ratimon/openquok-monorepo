import { resolveThreadsPublishSettings } from "backend/integrations/providers/threads/resolveThreadsPublishSettings.js";
import { attachFollowUpCommentMedia } from "./scheduledPublish/followUpCommentMedia.js";
import { threadsThreadFinisherMessageFromSettings } from "./scheduledPublish/threadFinisherMessage.js";
import type { ScheduledPublishProviderHooks } from "./scheduledPublish/types.js";

export const threadsScheduledPublishHooks: ScheduledPublishProviderHooks = {
    displayName: "Threads",
    supportsFollowUpComments: true,
    supportsThreadFinisher: true,
    buildFollowUpCommentSettings: ({ media, rootProviderSettings }) => {
        const settings = attachFollowUpCommentMedia({}, media, "threads");
        const madeWithAi = resolveThreadsPublishSettings(
            rootProviderSettings ? { providerSettings: rootProviderSettings } : null
        ).made_with_ai;
        if (!madeWithAi) {
            return settings;
        }
        return { ...settings, made_with_ai: true };
    },
    threadFinisherMessage: threadsThreadFinisherMessageFromSettings,
};
