/**
 * Flowcraft + BullMQ: publish scheduled `posts` rows at `publish_date` to each social provider.
 * Set `orchestratorFlows.scheduledSocialPost.transport` to `bullmq` and `ORCHESTRATOR_SCHEDULED_SOCIAL_POST_TRANSPORT=bullmq` when using this.
 *
 * Run: pnpm worker:scheduled-social-post-bullmq
 */
import { bootstrapOrchestratorWorker } from "./bootstrapOrchestratorWorker.js";
import { startWorkerHealthServer } from "./workerHealthServer.js";
import { config } from "backend/config/GlobalConfig.js";
import { cacheInvalidationServiceConnection, cacheServiceConnection } from "backend/connections/index.js";
import {
    integrationRepository,
    plugRepository,
    notificationRepository,
    organizationRepository,
    postsRepository,
    storageSupabaseRepository,
    userRepository,
} from "backend/repositories/index.js";
import { invalidatePostsCalendarListCachesForOrganization } from "backend/services/PostsService.js";
import { launchShowcaseIngestService } from "backend/services/index.js";
import { createPublishScheduledGroupHandler, type ScheduledPostsRepository } from "../activities/scheduledSocialPostActivities.js";
import { IntegrationManager } from "backend/integrations/integrationManager.js";
import { EmailService } from "backend/services/EmailService.js";
import { NotificationService } from "backend/services/NotificationService.js";
import { RefreshIntegrationService } from "backend/services/RefreshIntegrationService.js";
import { TransactionalNotificationEmailService } from "backend/services/TransactionalNotificationEmailService.js";
import { createScheduledSocialPostBullMqAdapter } from "../adapters/flowcraft-bullmq/scheduled-social-post/createScheduledSocialPostBullMqAdapter.js";
import {
    buildScheduledSocialPostBlueprintDistributed,
    getScheduledSocialPostNodeRegistry,
} from "../blueprints/scheduledSocialPostBlueprint.js";
import { SCHEDULED_SOCIAL_POST_BLUEPRINT_ID } from "../blueprints/scheduledSocialPostFlowTypes.js";
import { logger } from "backend/utils/Logger.js";
import { runMissingScheduledPostRescan } from "../flows/missingScheduledPostReconciliation.js";
import { startFlowcraftBullMqReconciliationTimer } from "./flowcraftBullMqReconciliationTimer.js";
import { enqueueScheduledSocialPostDistributedRun } from "../adapters/flowcraft-bullmq/scheduled-social-post/enqueueScheduledSocialPostDistributedRun.js";

const scheduledSocialPostQueueName =
    (config.bullmq as { scheduledSocialPost?: { queueName?: string } }).scheduledSocialPost?.queueName ??
    "scheduled-social-post";
const { flushSentry } = bootstrapOrchestratorWorker({
    label: "scheduled-social-post",
    queueName: scheduledSocialPostQueueName,
});

const transport = (config.bullmq as { scheduledSocialPost?: { transport?: string } }).scheduledSocialPost?.transport;
if (transport !== "bullmq") {
    logger.warn({
        msg: "[Worker] scheduled social post transport is not bullmq; worker will still start. Set scheduledSocialPost.transport to bullmq when using this process.",
        transport: transport ?? "in_process",
    });
}

const emailCfg = config.email as { enabled?: boolean } | undefined;
const emailService = new EmailService({
    isEnabled: emailCfg?.enabled ?? false,
});
const transactionalNotificationEmailService = new TransactionalNotificationEmailService(organizationRepository);
const notificationService = new NotificationService(
    notificationRepository,
    userRepository,
    organizationRepository,
    emailService,
    transactionalNotificationEmailService
);

const integrationManager = new IntegrationManager();
const registeredSocialProviders = integrationManager.getAllowedSocialsIntegrations();
logger.info({
    msg: "[Worker] scheduled-social-post social provider registry",
    socialProviders: registeredSocialProviders,
    tiktokRegistered: registeredSocialProviders.includes("tiktok"),
});
const refreshIntegrationService = new RefreshIntegrationService(
    integrationRepository,
    integrationManager,
    storageSupabaseRepository,
    notificationService
);

const supabaseCfg = config.supabase as { supabaseUrl?: string };
const notifTransport = (config.bullmq as { notificationEmail?: { transport?: string } }).notificationEmail?.transport;
logger.info({
    msg: "[Worker] scheduled-social-post notification wiring",
    supabaseHost: (() => {
        try {
            return new URL(supabaseCfg?.supabaseUrl ?? "").host;
        } catch {
            return supabaseCfg?.supabaseUrl ?? "";
        }
    })(),
    emailEnabled: emailCfg?.enabled ?? false,
    notificationEmailTransport: notifTransport ?? "in_process",
});

const publishScheduledGroup = createPublishScheduledGroupHandler({
    postsRepository: postsRepository as unknown as ScheduledPostsRepository,
    integrationRepository,
    integrationManager,
    refreshService: refreshIntegrationService,
    notificationService,
    plugPipeline: {
        plugRepository,
        integrationRepository,
        integrationManager,
        refreshService: refreshIntegrationService,
    },
    invalidatePostsCalendarListForOrganization: async (organizationId) => {
        await invalidatePostsCalendarListCachesForOrganization(
            organizationId,
            cacheInvalidationServiceConnection,
            cacheServiceConnection
        );
    },
    onPostPublished: (input) =>
        launchShowcaseIngestService.afterOpenQuokPublish({
            organizationId: input.organizationId,
            post: input.post,
            releaseId: input.releaseId,
            releaseUrl: input.releaseUrl,
        }),
});

// Debug: confirm blueprint `uses` keys match registry (no `fn_*`).
try {
    const b = buildScheduledSocialPostBlueprintDistributed();
    const reg = getScheduledSocialPostNodeRegistry() as Record<string, unknown>;
    const nodeUses = (b.nodes ?? []).map((n) => n.uses);
    const missing = nodeUses.filter((u) => typeof u === "string" && typeof reg[u] !== "function");
    logger.info({
        msg: "[Worker] scheduled-social-post blueprint registry sanity check",
        nodeUses,
        missingUses: missing,
    });
} catch (err) {
    logger.warn({
        msg: "[Worker] scheduled-social-post blueprint sanity check failed",
        error: err instanceof Error ? err.message : String(err),
    });
}

const { adapter, redis } = createScheduledSocialPostBullMqAdapter({
    publishScheduledGroup,
    startChildScheduledSocialPost: async ({ organizationId, postGroup, delayMs }) => {
        await enqueueScheduledSocialPostDistributedRun({ organizationId, postGroup, delayMs });
    },
});

const health = startWorkerHealthServer({
    label: "scheduled-social-post",
    queueName: scheduledSocialPostQueueName,
    redis,
});

adapter.start();
const flowcraftReconciler = startFlowcraftBullMqReconciliationTimer({
    adapter,
    redis,
    label: "scheduled-social-post",
    allowedBlueprintIds: [SCHEDULED_SOCIAL_POST_BLUEPRINT_ID],
});
const rescanEveryMs = (config.bullmq as { scheduledSocialPost?: { missingPostRescanIntervalMs?: number } })
    .scheduledSocialPost?.missingPostRescanIntervalMs;
let missingPostInterval: ReturnType<typeof setInterval> | undefined;
if (rescanEveryMs && rescanEveryMs > 0) {
    void runMissingScheduledPostRescan();
    missingPostInterval = setInterval(() => {
        void runMissingScheduledPostRescan();
    }, rescanEveryMs);
}
logger.info({
    msg: "[Worker] Flowcraft BullMQ adapter listening for scheduled social post workflows",
    queueName: scheduledSocialPostQueueName,
    missingPostRescanIntervalMs: rescanEveryMs ?? 0,
});

async function shutdown(signal: string): Promise<void> {
    logger.info({ msg: "[Worker] Shutting down scheduled social post adapter", signal });
    flowcraftReconciler.stop();
    if (missingPostInterval) clearInterval(missingPostInterval);
    try {
        await health.stop();
        await adapter.close();
        await redis.quit();
    } catch (err) {
        logger.error({
            msg: "[Worker] Error closing scheduled social post adapter",
            error: err instanceof Error ? err.message : String(err),
        });
    }
    await flushSentry();
    process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
