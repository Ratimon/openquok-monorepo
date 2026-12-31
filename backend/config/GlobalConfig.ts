import { getEnv, getEnvTrimmed, getEnvNumber, getEnvBoolean } from "./envHelper";
import { loadLaunchShowcaseStripePriceIds, loadStripePriceIds } from "./stripePriceConfig";
import { DEFAULT_API_PREFIX, normalizeApiPrefix } from "./apiPrefix";
import { isRecognizedMaintenanceMode, parseMaintenanceMode } from "./maintenanceMode";
import { logger } from "../utils/Logger";
import * as loadBackendDotenvCjs from "./loadBackendDotenv.cjs";

const { loadBackendDotenv } = loadBackendDotenvCjs as { loadBackendDotenv: () => void };
import { flowcraftBullmqDefaults, orchestratorFlows, type OrchestrationTransport } from "./orchestratorFlows";
import {
    DEFAULT_LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS_DEVELOPMENT,
    DEFAULT_LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS_PRODUCTION,
    DEFAULT_LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS,
    parseLaunchShowcasePlatformList,
} from "../utils/launchShowcase/launchShowcasePublicDisplayPolicyParsing";

/** Strips BOM, quotes (bad dashboard paste), trailing slashes — browser `Origin` must match exactly. */
const normalizeOrigin = (origin: string): string => {
	let s = String(origin).replace(/^\uFEFF/, "").trim().replace(/\/+$/, "");
	if (
		(s.startsWith('"') && s.endsWith('"')) ||
		(s.startsWith("'") && s.endsWith("'"))
	) {
		s = s.slice(1, -1).replace(/^\uFEFF/, "").trim().replace(/\/+$/, "");
	}
	return s;
};

const deriveWwwVariants = (origin: string): string[] => {
    try {
        const url = new URL(origin);
        if (url.hostname.startsWith("www.")) {
            const apex = url.hostname.replace(/^www\./, "");
            return [`${url.protocol}//${apex}`];
        }
        return [`${url.protocol}//www.${url.hostname}`];
    } catch {
        return [];
    }
};

loadBackendDotenv();
const isProductionEnv = (process.env.NODE_ENV ?? "development") === "production";
const notSecured = getEnvBoolean("NOT_SECURED", false);

const rawApiPrefix = getEnv("API_PREFIX", DEFAULT_API_PREFIX);
const resolvedApiPrefix = normalizeApiPrefix(rawApiPrefix);
if (rawApiPrefix.trim() && resolvedApiPrefix !== rawApiPrefix.trim().replace(/\/+$/, "")) {
	logger.warn({
		msg: "[Config] API_PREFIX normalized so mounted routes match /api/v1-style URLs",
		from: rawApiPrefix,
		to: resolvedApiPrefix,
	});
}

/**
 * Optional env override for `config.bullmq.*.transport` (see `orchestratorFlows.ts`).
 * Invalid non-empty values log a warning and fall back to `orchestratorFlows` defaults.
 */
function orchestrationTransportFromEnv(envKey: string, fallback: OrchestrationTransport): OrchestrationTransport {
    const raw = getEnv(envKey, "").trim().toLowerCase();
    if (raw === "in_process" || raw === "bullmq") {
        return raw;
    }
    if (raw !== "") {
        logger.warn({
            msg: "[Config] Invalid orchestrator transport env; using orchestratorFlows default",
            envKey,
            value: getEnv(envKey, ""),
            fallback,
        });
    }
    return fallback;
}

export type ConfigObject = { [key: string]: unknown };

export const config: ConfigObject = {

    /** Sender identity for transactional email (Resend/SES). */
    basic: {
        siteName: getEnv("SITE_NAME", "OpenQuok"),
        senderEmailAddress: getEnv("SENDER_EMAIL_ADDRESS", "noreply@example.com"),
    },

    admin: {
        bullBoard: {
            enabled: getEnvBoolean("BULL_BOARD_ENABLED", false),
            /**
             * Path relative to `API_PREFIX` (default `/api/v1`), e.g. `/admin-queues` → `/api/v1/admin-queues`.
             * Not nested under the REST `AdminRoute` at `/api/v1/admin/*` (e.g. avoid `/admin/queues` unless you
             * also mount this router before `use("/admin", adminRouter)` in `routes/index.ts`).
             * You may set an absolute public path that starts with `API_PREFIX`.
             */
            path: getEnvTrimmed("BULL_BOARD_PATH", "/admin-queues"),
        },
    },

    server: {
        nodeEnv: getEnv("NODE_ENV", "development"),
        frontendDomainUrl: getEnvTrimmed("FRONTEND_DOMAIN_URL", "http://localhost:5173"),
        backendDomainUrl: getEnvTrimmed("BACKEND_DOMAIN_URL", "http://localhost:3000"),
        port: getEnvNumber("PORT", 3000),
        /**
         * When true, rate limiting prefers CF-Connecting-IP over req.ip.
         * Default on in production (not NOT_SECURED); off in local dev so headers cannot be spoofed directly.
         */
        trustCloudflareHeaders: getEnvBoolean(
            "TRUST_CLOUDFLARE_HEADERS",
            isProductionEnv && !notSecured
        ),
        /**
         * When true with TRUST_CLOUDFLARE_HEADERS, only accept CF-Connecting-IP when the
         * immediate peer (req.ip / socket) is a published Cloudflare edge address.
         */
        verifyCloudflareIpRange: getEnvBoolean("VERIFY_CLOUDFLARE_IP_RANGE", false),
    },

    /**
     * Tiered maintenance: `off` (normal), `banner` (web-only notice), `freeze_writes`
     * (block API mutations, redirect auth/app UI, workers exit without consuming).
     */
    maintenance: (() => {
        const rawMode = getEnvTrimmed("MAINTENANCE_MODE", "off");
        const underJest =
            getEnv("OPENQUOK_JEST_HARNESS", "") === "1" || getEnv("JEST_WORKER_ID", "") !== "";
        if (!isRecognizedMaintenanceMode(rawMode) && !underJest) {
            logger.warn({
                msg: "[Config] Invalid MAINTENANCE_MODE; using off",
                value: rawMode,
            });
        }
        return {
            mode: parseMaintenanceMode(rawMode),
            retryAfterSeconds: getEnvNumber("MAINTENANCE_RETRY_AFTER_SECONDS", 3600),
            bypassSecret: getEnvTrimmed("MAINTENANCE_BYPASS_SECRET", ""),
        };
    })(),

    api: {
        prefix: resolvedApiPrefix,
    },

    /** Short-lived diagnostics toggles (Vercel log drains, attribution). */
    observability: {
        /**
         * When true, emit one structured `http_access` log per finished request (request id, user, path template, status, duration).
         * Default on in production; off under Jest unless `HTTP_ACCESS_LOG_ENABLED` is set.
         */
        accessLogEnabled: (() => {
            const underJest =
                getEnv("OPENQUOK_JEST_HARNESS", "") === "1" || getEnv("JEST_WORKER_ID", "") !== "";
            if (underJest) {
                return getEnvBoolean("HTTP_ACCESS_LOG_ENABLED", false);
            }
            return getEnvBoolean("HTTP_ACCESS_LOG_ENABLED", isProductionEnv);
        })(),
        /**
         * When true, emit one structured `http_path` log per finished request with a collapsed path template
         * (enable briefly in production to attribute backend CDN volume).
         */
        logHttpPathTemplates: getEnvBoolean("LOG_HTTP_PATH_TEMPLATES", false),
    },

    cors: {
        allowedOrigins: (() => {
            const feRaw = getEnvTrimmed("FRONTEND_DOMAIN_URL");
            const frontendUrl = normalizeOrigin(feRaw || "http://localhost:5173");
            const origins: string[] = [frontendUrl, ...deriveWwwVariants(frontendUrl)];
            const extra = getEnv("ALLOWED_FRONTEND_ORIGINS", "");
            if (extra) {
                for (const origin of extra.split(",").map((o) => normalizeOrigin(o)).filter(Boolean)) {
                    origins.push(origin, ...deriveWwwVariants(origin));
                }
            }
            // SvelteKit sets this Origin on server fetch during `vite build` / prerender (not a browser).
            origins.push("http://sveltekit-prerender");

            if (!isProductionEnv) {
                origins.push(
                    "http://localhost:5173",
                    "https://localhost:5173",
                    "http://localhost:3000",
                    "http://127.0.0.1:5173",
                    "https://127.0.0.1:5173",
                    "http://127.0.0.1:3000"
                );
            }
            const unique = [...new Set(origins.map(normalizeOrigin))];
            if (isProductionEnv && unique.some((origin) => origin.includes("*"))) {
                throw new Error("CORS wildcard origins are not allowed in production");
            }
            if (isProductionEnv) {
                logger.info({
                    msg: "[CORS] Allowed origins (check this matches the browser Origin if requests fail)",
                    count: unique.length,
                    origins: unique,
                });
            }
            return unique;
        })(),
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowedHeaders: (() => {
            const base = [
                "Content-Type",
                "Authorization",
                "X-Requested-With",
                "X-CSRF-Token",
                "X-Maintenance-Bypass",
            ];
            if (getEnvBoolean("NOT_SECURED", false)) {
                base.push("showorg", "joinOrg", "impersonate");
            }
            return base;
        })(),
        credentials: true,
        maxAge: 86400,
    },

    auth: {
    /** When true, registration is disabled (unless DISABLE_REGISTRATION is not set). */
        disableRegistration: getEnvBoolean("DISABLE_REGISTRATION", false),
        /** When true, allow cookie in header for dev (NOT_SECURED). */
        notSecured: notSecured,
        /** Shared secret for security-sensitive deterministic signing/hashing. */
        securitySecret: getEnv("SECURITY_SECRET", ""),
        /** Secret for signing organization invite tokens. Required for invite-by-email. */
        inviteTokenSecret: getEnv("SECURITY_SECRET", ""),
        /**
         * Secret key used for hashing programmatic OAuth2 secrets/tokens (HMAC).
         * Required in production; fallback keeps local dev friction low.
         */
        programmaticTokenSecret: getEnv("SECURITY_SECRET", ""),
    },

    /**
     * Email (verification, welcome).
     * When `enabled` is false: no outbound mail, and signup treats users as verified (no verification gate).
     * When `enabled` is true: verification emails are sent and unverified users cannot sign in.
     */
    email: {
        enabled: getEnvBoolean("EMAIL_ENABLED", false),
        /** When true, use local SES mock (e.g. aws-ses-v2-local) for email. */
        isEmailServerOffline: getEnvBoolean("IS_EMAIL_SERVER_OFFLINE", false),
        // fromName: getEnv("EMAIL_FROM_NAME", "OpenQuok"),
        // fromAddress: getEnv("EMAIL_FROM_ADDRESS", "noreply@example.com"),
    },

    /**
     * Supabase API keys. Uses the new key format (`sb_publishable_…` / `sb_secret_…`) only;
     * see https://github.com/orgs/supabase/discussions/29260 and
     * https://supabase.com/docs/guides/getting-started/api-keys.
     *
     * Local development requires Supabase CLI **2.45+** (September 2025), which prints
     * `Publishable key` and `Secret key` in `supabase status -o env`
     * (https://github.com/supabase/cli/pull/4167).
     */
    supabase: {
        supabaseUrl: getEnv("PUBLIC_SUPABASE_URL", ""),
        /** Publishable key (`sb_publishable_…`). Safe to expose in public clients. */
        supabasePublishableKey: getEnv("PUBLIC_SUPABASE_PUBLISHABLE_KEY", ""),
        /** Secret key (`sb_secret_…`). Server-side only — bypasses RLS. */
        supabaseSecretKey: getEnv("SUPABASE_SECRET_KEY", ""),
    },

    /**
     * S3-compatible object storage (Cloudflare R2) for `/api/v1/media/*` (user-owned composer objects).
     * When required keys are missing, media routes cannot talk to object storage until configured.
     */
    storage: {
        /** Storage provider for user media uploads. */
        provider: getEnv("STORAGE_PROVIDER", "r2"),
        r2: {
            accountId: getEnvTrimmed("STORAGE_R2_ACCOUNT_ID"),
            accessKeyId: getEnvTrimmed("STORAGE_R2_ACCESS_KEY_ID"),
            secretAccessKey: getEnvTrimmed("STORAGE_R2_SECRET_ACCESS_KEY"),
            bucket: getEnvTrimmed("STORAGE_R2_BUCKET"),
            region: getEnvTrimmed("STORAGE_R2_REGION", "APAC"),
            /** Public origin for browser `<img src>` (R2 custom domain or r2.dev); no trailing slash. */
            publicBaseUrl: getEnvTrimmed("STORAGE_R2_PUBLIC_BASE_URL"),
        },
        local: {
            /** Absolute path on disk where uploads are written (for STORAGE_PROVIDER=local). */
            uploadDirectory: getEnvTrimmed("UPLOAD_DIRECTORY", ""),
        },
    },

    /** AWS (SES) for local/dev email. */
    aws: {
        accessKeyId: getEnv("AWS_ACCESS_KEY_ID", ""),
        secretAccessKey: getEnv("AWS_SECRET_ACCESS_KEY", ""),
    },

    /** Resend (production) email. */
    resend: {
        secretKey: getEnv("RESEND_SECRET_KEY", ""),
    },

    /** Sentry error monitoring. When SENTRY_DSN is set and enabled, errors are reported to Sentry. */
    sentry: {
        dsn: getEnv("SENTRY_DSN", ""),
        enabled: getEnvBoolean("SENTRY_ENABLED", true),
    },

    /** Cache (memory or redis). Used by CompanyService / MarketingService for module_configs. */
    cache: {
        provider: getEnv("CACHE_PROVIDER", "memory"),
        defaultTTL: getEnvNumber("CACHE_DEFAULT_TTL", 300),
        logHits: getEnvBoolean("CACHE_LOG_HITS", true),
        logMisses: getEnvBoolean("CACHE_LOG_MISSES", true),
        checkPeriod: getEnvNumber("CACHE_CHECK_PERIOD", 60),
        useClones: getEnvBoolean("CACHE_USE_CLONES", false),
        enabled: getEnv("CACHE_ENABLED", "true") !== "false",
        enablePatterns: getEnv("CACHE_ENABLE_PATTERNS", "true") !== "false",
        redis: {
            host: getEnvTrimmed("REDIS_HOST", "localhost"),
            port: getEnvNumber("REDIS_PORT", 6379),
            password: getEnvTrimmed("REDIS_PASSWORD", ""),
            db: getEnvNumber("REDIS_DB", 0),
            /**
             * Managed Redis providers frequently require TLS.
             * When enabled, `RedisCacheProvider` and BullMQ `ioredis` clients use TLS sockets.
             */
            tls: getEnv("REDIS_TLS", "false") === "true",
            /**
             * When `REDIS_TLS=true`, you may need to disable cert verification in some dev/test environments.
             * Production should keep the default (`true`) unless you know your provider requires otherwise.
             */
            tlsRejectUnauthorized: getEnv("REDIS_TLS_REJECT_UNAUTHORIZED", "true") !== "false",
            /** Logical Redis DB for BullMQ / Flowcraft queues (defaults to REDIS_DB). */
            bullmqDb: getEnvNumber("REDIS_BULLMQ_DB", getEnvNumber("REDIS_DB", 0)),
            prefix: getEnv("REDIS_PREFIX", "app:cache:"),
            maxReconnectAttempts: getEnvNumber("REDIS_MAX_RECONNECT_ATTEMPTS", 10),
            enableOfflineQueue: getEnv("REDIS_ENABLE_OFFLINE_QUEUE", "true") !== "false",
            useScan: getEnv("REDIS_USE_SCAN", "true") !== "false",
        },
    },

    /**
     * BullMQ + integration token refresh orchestration (Flowcraft).
     * Queue connection uses `cache.redis` / `REDIS_*` and optional `REDIS_BULLMQ_DB`.
     */
    bullmq: {
        /**
         * [Flowcraft BullMQ reconciler](https://flowcraft.js.org/guide/adapters/bullmq#reconciliation): shared by all
         * `*BullMqWorker` processes. `reconcilerIntervalMs: 0` disables the timer.
         */
        flowcraft: {
            reconcilerStalledThresholdSeconds: flowcraftBullmqDefaults.reconcilerStalledThresholdSeconds,
            reconcilerIntervalMs: flowcraftBullmqDefaults.reconcilerIntervalMs,
            /** Override via `BULLMQ_WORKER_LOCK_DURATION_MS` (milliseconds). */
            workerLockDurationMs: getEnvNumber("BULLMQ_WORKER_LOCK_DURATION_MS", flowcraftBullmqDefaults.workerLockDurationMs),
        },
        /**
         * Long-running refresh supervisor for OAuth-connected integrations with refreshCron (not provider-specific secrets).
         * Enabled state from `config/orchestratorFlows.ts`; forced off under Jest (`JEST_WORKER_ID`) so tests do not sleep.
         */
        integrationRefresh: {
            queueName: orchestratorFlows.integrationRefresh.queueName,
            enabled: (() => {
                const underJest = getEnv("JEST_WORKER_ID", "") !== "";
                return underJest ? false : orchestratorFlows.integrationRefresh.enabled;
            })(),
            transport: orchestrationTransportFromEnv(
                "ORCHESTRATOR_INTEGRATION_REFRESH_TRANSPORT",
                orchestratorFlows.integrationRefresh.transport
            ),
        },
        notificationEmail: {
            queueName: orchestratorFlows.notificationEmail.queueName,
            transport: orchestrationTransportFromEnv(
                "ORCHESTRATOR_NOTIFICATION_EMAIL_TRANSPORT",
                orchestratorFlows.notificationEmail.transport
            ),
            digestFlushIntervalMs: orchestratorFlows.notificationEmail.digestFlushIntervalMs,
            sendPlainMinIntervalMs: orchestratorFlows.notificationEmail.sendPlainMinIntervalMs,
        },
        scheduledSocialPost: {
            queueName: orchestratorFlows.scheduledSocialPost.queueName,
            transport: orchestrationTransportFromEnv(
                "ORCHESTRATOR_SCHEDULED_SOCIAL_POST_TRANSPORT",
                orchestratorFlows.scheduledSocialPost.transport
            ),
            missingPostRescanIntervalMs: orchestratorFlows.scheduledSocialPost.missingPostRescanIntervalMs,
            enabled: (() => {
                const underJest = getEnv("JEST_WORKER_ID", "") !== "";
                return underJest ? false : orchestratorFlows.scheduledSocialPost.enabled;
            })(),
        },
    },

    /**
     * Long-running BullMQ workers (`orchestrator/worker/*`): health HTTP and observability.
     * Health port: `ORCHESTRATOR_WORKER_HEALTH_PORT=0` disables; else explicit
     * `ORCHESTRATOR_WORKER_HEALTH_PORT` (local dev worker scripts set `3091` so API `PORT` can stay `3000`);
     * else host `PORT` (Railway); else `3091`.
     */
    orchestratorWorker: {
        healthPort: (() => {
            const configured = getEnvNumber("ORCHESTRATOR_WORKER_HEALTH_PORT", -1);
            if (configured === 0) return 0;
            if (configured > 0) return configured;
            const hostPort = getEnvNumber("PORT", 0);
            if (hostPort > 0) return hostPort;
            return 3091;
        })(),
    },

    /** Rate limiting. When enabled, applies global and route-specific limits. */
    rateLimit: {
        /** Off by default when NOT_SECURED (self-host / local HTTP); set RATE_LIMIT_ENABLED=true to test limits. */
        enabled: getEnv("RATE_LIMIT_ENABLED", notSecured ? "false" : "true") !== "false",
        global: {
            windowMs: getEnvNumber("RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("RATE_LIMIT_MAX", isProductionEnv && !notSecured ? 120 : 1000),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many requests from this IP, please try again later",
        },
        publicRead: {
            windowMs: getEnvNumber("PUBLIC_READ_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("PUBLIC_READ_RATE_LIMIT_MAX", isProductionEnv && !notSecured ? 600 : 10000),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many public read requests from this IP, please try again later",
        },
        publicImageRead: {
            windowMs: getEnvNumber("PUBLIC_IMAGE_READ_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber(
                "PUBLIC_IMAGE_READ_RATE_LIMIT_MAX",
                isProductionEnv && !notSecured ? 2400 : 10000
            ),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many public image requests from this IP, please try again later",
        },
        session: {
            windowMs: getEnvNumber("SESSION_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("SESSION_RATE_LIMIT_MAX", isProductionEnv && !notSecured ? 2000 : 10000),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many requests for this session, please try again later",
        },
        auth: {
            windowMs: getEnvNumber("AUTH_RATE_LIMIT_WINDOW_MS", 900000),
            max: getEnvNumber("AUTH_RATE_LIMIT_MAX", 50),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many authentication attempts, please try again later",
        },
        oauth: {
            windowMs: getEnvNumber("OAUTH_RATE_LIMIT_WINDOW_MS", 300000), // 5 minutes
            max: getEnvNumber("OAUTH_RATE_LIMIT_MAX", 20),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many OAuth requests, please try again later",
        },
        publicApi: {
            windowMs: getEnvNumber("PUBLIC_API_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("PUBLIC_API_RATE_LIMIT_MAX", 30),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many public API requests for this token, please try again later",
        },
        mcp: {
            windowMs: getEnvNumber("MCP_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("MCP_RATE_LIMIT_MAX", 120),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many MCP requests for this token, please try again later",
        },
        upload: {
            windowMs: getEnvNumber("UPLOAD_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("UPLOAD_RATE_LIMIT_MAX", 20),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many upload requests, please try again later",
        },
        feedback: {
            windowMs: getEnvNumber("FEEDBACK_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("FEEDBACK_RATE_LIMIT_MAX", 10),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many feedback submissions, please try again later",
        },
        bookmarkSaved: {
            windowMs: getEnvNumber("BOOKMARK_SAVED_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("BOOKMARK_SAVED_RATE_LIMIT_MAX", 120),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many bookmark or saved-site updates, please try again later",
        },
        integrationConnect: {
            windowMs: getEnvNumber("INTEGRATION_CONNECT_RATE_LIMIT_WINDOW_MS", 900000), // 15 minutes
            max: getEnvNumber("INTEGRATION_CONNECT_RATE_LIMIT_MAX", 30),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many integration connect attempts, please try again later",
        },
        oauthToken: {
            windowMs: getEnvNumber("OAUTH_TOKEN_RATE_LIMIT_WINDOW_MS", 900000), // 15 minutes
            max: getEnvNumber("OAUTH_TOKEN_RATE_LIMIT_MAX", 30),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many OAuth token requests, please try again later",
        },
        publicWrite: {
            windowMs: getEnvNumber("PUBLIC_WRITE_RATE_LIMIT_WINDOW_MS", 3600000), // 1 hour
            max: getEnvNumber("PUBLIC_WRITE_RATE_LIMIT_MAX", 60),
            standardHeaders: true,
            legacyHeaders: false,
            message: "Too many requests for this public action, please try again later",
        },
        redis: {
            enabled: getEnvBoolean("RATE_LIMIT_REDIS_ENABLED", isProductionEnv),
            keyPrefix: getEnv("RATE_LIMIT_REDIS_PREFIX", "rl:"),
            /** Logical Redis DB for rate-limit keys (defaults to REDIS_DB). */
            db: getEnvNumber("RATE_LIMIT_REDIS_DB", getEnvNumber("REDIS_DB", 0)),
        },
    },

    /** HTTP Cache-Control for public CMS/catalog GET responses (SSR + crawlers). */
    publicCmsCache: {
        enabled: getEnvBoolean("PUBLIC_CMS_CACHE_ENABLED", isProductionEnv && !notSecured),
        maxAgeSeconds: getEnvNumber("PUBLIC_CMS_CACHE_MAX_AGE", 60),
        staleWhileRevalidateSeconds: getEnvNumber("PUBLIC_CMS_CACHE_STALE_WHILE_REVALIDATE", 300),
        rssMaxAgeSeconds: getEnvNumber("PUBLIC_CMS_RSS_CACHE_MAX_AGE", 86400),
        imageMaxAgeSeconds: getEnvNumber("PUBLIC_CMS_IMAGE_CACHE_MAX_AGE", 3600),
        imageStaleWhileRevalidateSeconds: getEnvNumber(
            "PUBLIC_CMS_IMAGE_CACHE_STALE_WHILE_REVALIDATE",
            86400
        ),
    },

    /** Product analytics (Meta Conversions API). */
    marketing: {
        facebookPixelId: getEnvTrimmed("FACEBOOK_PIXEL_ID", ""),
        facebookPixelAccessToken: getEnvTrimmed("FACEBOOK_PIXEL_ACCESS_TOKEN", ""),
    },

    /** DataForSEO credentials (Directory SEO domain rating). */
    dataforseo: {
        /** Base64-encoded `login:password` for HTTP Basic auth. */
        apiKey: getEnvTrimmed("DATAFORSEO_API_KEY", ""),
    },

    /**
     * Directory SEO — global domain rating cache (main product site + workspace competitors).
     * Snapshots in `seo_domain_metric_snapshots` are rebuildable; TTL avoids repeat paid calls.
     */
    /** Launch showcase ingest: X / YouTube owned-post reads and daily metric snapshots. */
    launchShowcase: {
        dailyMetricsRefreshEnabled: getEnvBoolean("LAUNCH_SHOWCASE_DAILY_METRICS_REFRESH_ENABLED", true),
        /** Housekeeping worker interval (default 24h). */
        dailyMetricsRefreshIntervalMs: getEnvNumber(
            "LAUNCH_SHOWCASE_DAILY_METRICS_REFRESH_INTERVAL_MS",
            24 * 60 * 60 * 1000
        ),
        dailyDofollowRefreshEnabled: getEnvBoolean("LAUNCH_SHOWCASE_DAILY_DOFOLLOW_REFRESH_ENABLED", true),
        xOwnedPostsMaxResults: getEnvNumber("LAUNCH_SHOWCASE_X_OWNED_POSTS_MAX_RESULTS", 100),
        /** Public chart + product page display compliance (see docs/launch-directory/platform-compliance-production.md). */
        publicDisplay: {
            chartEligiblePlatforms: parseLaunchShowcasePlatformList(
                getEnvTrimmed(
                    "LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS",
                    isProductionEnv
                        ? DEFAULT_LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS_PRODUCTION
                        : DEFAULT_LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS_DEVELOPMENT
                )
            ),
            redactPlatformCaptionOnPublicChart: getEnvBoolean(
                "LAUNCH_SHOWCASE_PUBLIC_REDACT_PLATFORM_CAPTION",
                true
            ),
            redactPlatformPreviewImageOnPublicChart: getEnvBoolean(
                "LAUNCH_SHOWCASE_PUBLIC_REDACT_PLATFORM_PREVIEW_IMAGE",
                true
            ),
            productEmbedPlatforms: parseLaunchShowcasePlatformList(
                getEnvTrimmed(
                    "LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS",
                    DEFAULT_LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS
                )
            ),
            redactProductCaptionWhenEmbed: getEnvBoolean(
                "LAUNCH_SHOWCASE_PUBLIC_PRODUCT_REDACT_CAPTION_WHEN_EMBED",
                true
            ),
        },
    },

    directorySeo: {
        enabled: getEnvBoolean("DIRECTORY_SEO_ENABLED", true),
        /** Default 168h (7 days) global cache per domain. */
        cacheTtlHours: getEnvNumber("DIRECTORY_SEO_CACHE_TTL_HOURS", 168),
        weeklyRefreshEnabled: getEnvBoolean("DIRECTORY_SEO_WEEKLY_REFRESH_ENABLED", true),
        /** How often the housekeeping worker runs `DirectorySeoService.runWeeklyRefresh()` (default 7 days). */
        weeklyRefreshIntervalMs: getEnvNumber(
            "DIRECTORY_SEO_WEEKLY_REFRESH_INTERVAL_MS",
            7 * 24 * 60 * 60 * 1000
        ),
        /** Max daily history window imported from DataForSEO timeseries (default 90 days). */
        historyBackfillMaxDays: getEnvNumber("DIRECTORY_SEO_HISTORY_BACKFILL_MAX_DAYS", 90),
        /** Skip repeat timeseries imports per domain until this TTL elapses (default 7 days). */
        historyBackfillTtlDays: getEnvNumber("DIRECTORY_SEO_HISTORY_BACKFILL_TTL_DAYS", 7),
    },

    /**
     * Post-conversion acquisition survey — subscriptions created before `eligibleFrom` are never prompted.
     * ISO-8601 instant (e.g. `2026-08-28T00:00:00.000Z`).
     */
    acquisitionSurvey: {
        eligibleFrom: getEnvTrimmed("ACQUISITION_SURVEY_ELIGIBLE_FROM", "2026-08-28T00:00:00.000Z"),
    },

    /** Internal platform ops alerts (acquisition survey, feedback, authenticated 5xx incidents). */
    ops: {
        alertEmail: getEnvTrimmed("OPS_ALERT_EMAIL", ""),
        clientIncidentEmailEnabled: getEnvBoolean("OPS_CLIENT_INCIDENT_EMAIL_ENABLED", true),
        clientIncidentUserRouteDedupeSec: getEnvNumber("OPS_INCIDENT_USER_ROUTE_DEDUPE_SEC", 900),
        clientIncidentGlobalCapPerMinute: getEnvNumber("OPS_INCIDENT_GLOBAL_CAP_PER_MINUTE", 20),
    },

    /** Stripe billing (workspace subscriptions). */
    stripe: {
        publishableKey: getEnvTrimmed("STRIPE_PUBLISHABLE_KEY", ""),
        secretKey: getEnvTrimmed("STRIPE_SECRET_KEY", ""),
        webhookSecret: getEnvTrimmed("STRIPE_WEBHOOK_SECRET", ""),
        /** Stripe Coupon id applied via POST /billing/apply-discount when eligible. */
        discountCouponId: getEnvTrimmed("STRIPE_DISCOUNT_ID", ""),
        /** Recurring subscription Price ids; see stripePriceEnvKey in config/stripePriceEnv. */
        priceIds: loadStripePriceIds(),
        /** One-time launch showcase Price ids (Standard, Premium, credit packs). */
        launchShowcasePriceIds: loadLaunchShowcaseStripePriceIds(),
    },

    /** Social integration OAuth (per-provider secrets). */
    /** Hosted HTTP MCP server (`GET/POST /mcp`). */
    mcp: {
        enabled: getEnvBoolean("MCP_ENABLED", true),
    },

    integrations: {
        /**
         * AES-256-GCM key material for `integrations.token` / `refresh_token` at rest.
         * Prefer a dedicated secret; falls back to SECURITY_SECRET so self-host stacks that
         * already set one secret still encrypt. Empty disables encryption (legacy plaintext).
         */
        tokenEncryptionKey:
            getEnv("INTEGRATIONS_TOKEN_ENCRYPTION_KEY", "").trim() ||
            getEnv("SECURITY_SECRET", "").trim(),
        threads: {
            appId: getEnvTrimmed("THREADS_APP_ID"),
            appSecret: getEnvTrimmed("THREADS_APP_SECRET"),
        },
        /** Facebook Login — used for Instagram (Business) / Marketing API OAuth in the same Meta app. */
        facebook: {
            appId: getEnvTrimmed("FACEBOOK_APP_ID"),
            appSecret: getEnvTrimmed("FACEBOOK_APP_SECRET"),
        },
        /** Instagram Login (standalone professional accounts). */
        instagramStandalone: {
            appId: getEnv("INSTAGRAM_APP_ID", ""),
            appSecret: getEnv("INSTAGRAM_APP_SECRET", ""),
        },
        /** Google — YouTube Data API + YouTube Analytics OAuth. */
        youtube: {
            clientId: getEnvTrimmed("YOUTUBE_CLIENT_ID"),
            clientSecret: getEnvTrimmed("YOUTUBE_CLIENT_SECRET"),
        },
        /** TikTok — Login Kit + Content Posting API (OAuth v2 + PKCE). */
        tiktok: {
            clientId: getEnvTrimmed("TIKTOK_CLIENT_ID"),
            clientSecret: getEnvTrimmed("TIKTOK_CLIENT_SECRET"),
        },
        /** LinkedIn — personal profile and company Page OAuth (same developer app). */
        linkedin: {
            clientId: getEnvTrimmed("LINKEDIN_CLIENT_ID"),
            clientSecret: getEnvTrimmed("LINKEDIN_CLIENT_SECRET"),
        },
        /** X (Twitter) — OAuth 1.0a Native App with Read + Write. */
        x: {
            apiKey: getEnvTrimmed("X_API_KEY"),
            apiSecret: getEnvTrimmed("X_API_SECRET"),
            disableAnalytics: getEnvBoolean("DISABLE_X_ANALYTICS", false),
        },
    },


};

const server = config.server as { nodeEnv?: string };
const underJestHarness =
    getEnv("OPENQUOK_JEST_HARNESS", "") === "1" || getEnv("JEST_WORKER_ID", "") !== "";

if (!underJestHarness) {
    logger.info({ msg: "[Config] Loaded", env: server?.nodeEnv });
}

const stripeCfg = config.stripe as { webhookSecret?: string; secretKey?: string } | undefined;
if (!underJestHarness && server?.nodeEnv === "development" && stripeCfg?.secretKey?.trim()) {
    const wh = stripeCfg.webhookSecret?.trim() ?? "";
    if (wh) {
        logger.info({
            msg: "[Stripe] STRIPE_WEBHOOK_SECRET loaded (must match current `stripe listen` session)",
            secretPrefix: `${wh.slice(0, 12)}…`,
            secretLength: wh.length,
        });
    } else {
        logger.warn({
            msg: "[Stripe] STRIPE_SECRET_KEY is set but STRIPE_WEBHOOK_SECRET is empty; webhooks will fail signature verification",
        });
    }
}
