import { supabaseServiceClientConnection, cacheServiceConnection, cacheInvalidationServiceConnection } from "../connections/index";
import {
    refreshTokenRepository,
    userRepository,
    configRepository,
    organizationRepository,
    rbacRepository,
    feedbackRepository,
    blogRepository,
    listingRepository,
    listingCategoryRepository,
    listingTagRepository,
    linkDirectoryRepository,
    linkDirectoryCategoryRepository,
    linkDirectoryTagRepository,
    integrationRepository,
    plugRepository,
    notificationRepository,
    postsRepository,
    mediaRepository,
    signatureRepository,
    setsRepository,
    oauthAppRepository,
    storageSupabaseRepository,
    subscriptionRepository,
    acquisitionSurveyRepository,
    trialBrowserRepository,
    autoLaunchRepository,
    directorySeoRepository,
    launchShowcaseRepository,
} from "../repositories/index";
import { AuthenticationService } from "./AuthenticationService";
import { UserService } from "./UserService";
import { EmailService } from "./EmailService";
import { CompanyService } from "./CompanyService";
import { MarketingService } from "./MarketingService";
import { OrganizationService } from "./OrganizationService";
import { RbacService } from "../guards/rbac/RbacService";
import { FeedbackService } from "./FeedbackService";
import { BlogService } from "./BlogService";
import { ListingService } from "./ListingService";
import { ListingTagService } from "./ListingTagService";
import { LinkDirectoryService } from "./LinkDirectoryService";
import { ConfigService } from "./ConfigService";
import { IntegrationManager } from "../integrations/integrationManager";
import { RefreshIntegrationService } from "./RefreshIntegrationService";
import { IntegrationService } from "./IntegrationService";
import { PlugService } from "./PlugService";
import { IntegrationConnectionService } from "./IntegrationConnectionService";
import { NotificationService } from "./NotificationService";
import { TransactionalNotificationEmailService } from "./TransactionalNotificationEmailService";
import { PostsService } from "./PostsService";
import { MediaService } from "./MediaService";
import { SignatureService } from "./SignatureService";
import { SetsService } from "./SetsService";
import { AnalyticsService } from "./AnalyticsService";
import { OauthAppService } from "./OauthAppService";
import { OauthService } from "./OauthService";
import { SubscriptionService } from "./SubscriptionService";
import { UserSessionService } from "./UserSessionService";
import { SubscriptionGuardService } from "../guards/subscription/SubscriptionGuardService";
import { StripeService } from "./StripeService";
import { TrialBrowserService } from "./TrialBrowserService";
import { TrackService } from "./TrackService";
import { InternalOpsEmailService } from "./InternalOpsEmailService";
import { OpsIncidentEmailGate } from "./OpsIncidentEmailGate";
import { AcquisitionSurveyService } from "./AcquisitionSurveyService";
import { AutoLaunchService } from "./AutoLaunchService";
import { DirectorySeoService } from "./DirectorySeoService";
import { LinkDirectoryCatalogMetricsService } from "./LinkDirectoryCatalogMetricsService";
import { DirectorySeoWorkspaceService } from "./DirectorySeoWorkspaceService";
import { LaunchShowcaseIngestService } from "./LaunchShowcaseIngestService";
import { LaunchShowcaseService } from "./LaunchShowcaseService";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";
import { LaunchShowcaseCommunityService } from "./LaunchShowcaseCommunityService";
import { LaunchShowcaseProductReviewsService } from "./LaunchShowcaseProductReviewsService";
import { LaunchShowcaseProductUpdatesService } from "./LaunchShowcaseProductUpdatesService";
import { LaunchShowcaseProductUpdateNotificationService } from "./LaunchShowcaseProductUpdateNotificationService";
import { LaunchShowcaseListingReviewNotificationService } from "./LaunchShowcaseListingReviewNotificationService";
import { LaunchShowcaseDofollowService } from "./LaunchShowcaseDofollowService";
import { LaunchShowcaseBillingService } from "./LaunchShowcaseBillingService";
import { LaunchShowcaseWorkspaceService } from "./LaunchShowcaseWorkspaceService";
import { LaunchShowcaseClaimsService } from "./LaunchShowcaseClaimsService";
import { config } from "../config/GlobalConfig";

export const integrationManager = new IntegrationManager();

export const userService = new UserService(
    userRepository,
    cacheServiceConnection,
    rbacRepository,
    cacheInvalidationServiceConnection
);
export const emailService = new EmailService({
    isEnabled: (config.email as { enabled?: boolean } | undefined)?.enabled ?? false,
});
export const transactionalNotificationEmailService = new TransactionalNotificationEmailService(
    organizationRepository
);
export const companyService = new CompanyService(configRepository, cacheServiceConnection);
export const marketingService = new MarketingService(configRepository, cacheServiceConnection);
export const internalOpsEmailService = new InternalOpsEmailService(
    emailService,
    companyService,
    transactionalNotificationEmailService
);
export const opsIncidentEmailGate = new OpsIncidentEmailGate(
    internalOpsEmailService,
    cacheServiceConnection
);
export const notificationService = new NotificationService(
    notificationRepository,
    userRepository,
    organizationRepository,
    emailService,
    transactionalNotificationEmailService
);

export const refreshIntegrationService = new RefreshIntegrationService(
    integrationRepository,
    integrationManager,
    storageSupabaseRepository,
    notificationService
);
export const authenticationService = new AuthenticationService(
    supabaseServiceClientConnection,
    refreshTokenRepository,
    userRepository,
    userService,
    emailService
);
export const rbacService = new RbacService(
    rbacRepository,
    cacheServiceConnection,
    cacheInvalidationServiceConnection
);
export const feedbackService = new FeedbackService(
    feedbackRepository,
    cacheServiceConnection,
    cacheInvalidationServiceConnection,
    internalOpsEmailService
);
export const configService = new ConfigService(
    configRepository,
    cacheServiceConnection,
    cacheInvalidationServiceConnection
);
export const integrationService = new IntegrationService(
    integrationRepository,
    cacheServiceConnection,
    cacheInvalidationServiceConnection
);
export const plugService = new PlugService(
    plugRepository,
    integrationRepository,
    cacheServiceConnection,
    cacheInvalidationServiceConnection
);
export const subscriptionService = new SubscriptionService(
    subscriptionRepository,
    mediaRepository,
    organizationRepository
);
export const subscriptionGuard = new SubscriptionGuardService(
    subscriptionService,
    integrationService,
    organizationRepository,
    postsRepository,
    rbacRepository,
    directorySeoRepository,
    launchShowcaseRepository,
    subscriptionRepository
);
subscriptionService.setSubscriptionGuard(subscriptionGuard);
subscriptionService.setIntegrationService(integrationService);
export const blogService = new BlogService(
    blogRepository,
    internalOpsEmailService,
    cacheServiceConnection,
    cacheInvalidationServiceConnection,
    configRepository,
    subscriptionGuard
);
export const listingService = new ListingService(
    listingRepository,
    listingCategoryRepository,
    internalOpsEmailService,
    cacheServiceConnection,
    cacheInvalidationServiceConnection,
    configRepository,
    subscriptionGuard,
    userRepository
);
export const listingTagService = new ListingTagService(
    listingTagRepository,
    cacheServiceConnection,
    cacheInvalidationServiceConnection
);
export const userSessionService = new UserSessionService(
    organizationRepository,
    subscriptionGuard,
    subscriptionService,
    subscriptionRepository
);
export const integrationConnectionService = new IntegrationConnectionService(
    integrationService,
    plugService,
    organizationRepository,
    integrationManager,
    refreshIntegrationService,
    storageSupabaseRepository,
    postsRepository,
    cacheServiceConnection,
    cacheInvalidationServiceConnection,
    subscriptionGuard
);

export const oauthAppService = new OauthAppService(
    oauthAppRepository,
    organizationRepository,
    mediaRepository,
    subscriptionGuard
);

export const trialBrowserService = new TrialBrowserService(trialBrowserRepository, userRepository);

export const organizationService = new OrganizationService(
    organizationRepository,
    userRepository,
    emailService,
    cacheServiceConnection,
    cacheInvalidationServiceConnection,
    subscriptionGuard,
    oauthAppService,
    trialBrowserService
);
export const oauthService = new OauthService(oauthAppRepository, organizationRepository, mediaRepository);

export const launchShowcaseBillingService = new LaunchShowcaseBillingService(
    launchShowcaseRepository,
    subscriptionRepository
);

export const launchShowcaseIngestService = new LaunchShowcaseIngestService({
    launchShowcaseRepository,
    launchShowcaseBillingService,
    postsRepository,
    integrationRepository,
    integrationManager,
    refreshIntegrationService,
    notificationService,
});

export const launchShowcaseCommunityService = new LaunchShowcaseCommunityService(launchShowcaseRepository);

export const launchShowcaseProductReviewsService = new LaunchShowcaseProductReviewsService(
    launchShowcaseRepository
);

export const launchShowcaseProductUpdateNotificationService =
    new LaunchShowcaseProductUpdateNotificationService(
        launchShowcaseRepository,
        userRepository,
        notificationService
    );

export const launchShowcaseListingReviewNotificationService =
    new LaunchShowcaseListingReviewNotificationService(
        userRepository,
        notificationService,
        emailService,
        transactionalNotificationEmailService
    );

export const launchShowcaseProductUpdatesService = new LaunchShowcaseProductUpdatesService(
    launchShowcaseRepository,
    launchShowcaseProductUpdateNotificationService
);

export const launchShowcaseService = new LaunchShowcaseService(
    launchShowcaseRepository,
    launchShowcaseCommunityService
);

export const launchShowcaseEntriesService = new LaunchShowcaseEntriesService(
    launchShowcaseRepository,
    autoLaunchRepository,
    launchShowcaseIngestService,
    launchShowcaseBillingService,
    launchShowcaseCommunityService,
    integrationService,
    launchShowcaseListingReviewNotificationService
);

export const launchShowcaseDofollowService = new LaunchShowcaseDofollowService(launchShowcaseRepository);

export const launchShowcaseWorkspaceService = new LaunchShowcaseWorkspaceService(
    launchShowcaseRepository,
    autoLaunchRepository,
    launchShowcaseBillingService,
    listingRepository
);

export const launchShowcaseClaimsService = new LaunchShowcaseClaimsService(launchShowcaseRepository);

export const postsService = new PostsService(
    postsRepository,
    integrationConnectionService,
    integrationService,
    organizationRepository,
    integrationManager,
    refreshIntegrationService,
    cacheServiceConnection,
    cacheInvalidationServiceConnection,
    subscriptionGuard,
    launchShowcaseIngestService
);
export const stripeService = new StripeService(
    subscriptionRepository,
    subscriptionService,
    organizationRepository,
    userRepository,
    trialBrowserService,
    launchShowcaseBillingService
);
export const trackService = new TrackService();
export const acquisitionSurveyService = new AcquisitionSurveyService(
    acquisitionSurveyRepository,
    subscriptionService,
    userService,
    internalOpsEmailService
);
export const mediaService = new MediaService(mediaRepository);
export const signatureService = new SignatureService(
    signatureRepository,
    integrationConnectionService,
    cacheServiceConnection,
    cacheInvalidationServiceConnection
);

export const setsService = new SetsService(
    setsRepository,
    integrationConnectionService,
    cacheServiceConnection,
    cacheInvalidationServiceConnection
);

export const autoLaunchService = new AutoLaunchService(
    autoLaunchRepository,
    integrationConnectionService,
    subscriptionGuard
);

export const directorySeoService = new DirectorySeoService(
    directorySeoRepository,
    subscriptionService
);

export const linkDirectoryCatalogMetricsService = new LinkDirectoryCatalogMetricsService(
    linkDirectoryRepository,
    directorySeoService
);

export const linkDirectoryService = new LinkDirectoryService(
    linkDirectoryRepository,
    linkDirectoryCategoryRepository,
    linkDirectoryTagRepository,
    subscriptionGuard,
    internalOpsEmailService,
    cacheServiceConnection,
    cacheInvalidationServiceConnection,
    linkDirectoryCatalogMetricsService
);

export const directorySeoWorkspaceService = new DirectorySeoWorkspaceService(
    directorySeoRepository,
    autoLaunchRepository,
    directorySeoService,
    integrationConnectionService,
    subscriptionGuard
);

export const analyticsService = new AnalyticsService(
    integrationService,
    integrationManager,
    refreshIntegrationService
);
export { AuthenticationService } from "./AuthenticationService";
export { UserService } from "./UserService";
export { EmailService } from "./EmailService";
export { CompanyService } from "./CompanyService";
export { MarketingService } from "./MarketingService";
export { OrganizationService } from "./OrganizationService";
export { RbacService } from "../guards/rbac/RbacService";
export { FeedbackService } from "./FeedbackService";
export { BlogService } from "./BlogService";
export { ListingService } from "./ListingService";
export { LinkDirectoryService } from "./LinkDirectoryService";
export { ConfigService } from "./ConfigService";
export { IntegrationService } from "./IntegrationService";
export { PlugService } from "./PlugService";
export { IntegrationConnectionService } from "./IntegrationConnectionService";
export { RefreshIntegrationService } from "./RefreshIntegrationService";
export { NotificationService } from "./NotificationService";
export { TransactionalNotificationEmailService, type SendPlainJobPayload } from "./TransactionalNotificationEmailService";
export { PostsService } from "./PostsService";
export { MediaService } from "./MediaService";
export { SignatureService } from "./SignatureService";
export { SetsService } from "./SetsService";
export { AutoLaunchService } from "./AutoLaunchService";
export { DirectorySeoService } from "./DirectorySeoService";
export { DirectorySeoWorkspaceService } from "./DirectorySeoWorkspaceService";
export { AnalyticsService } from "./AnalyticsService";
export { SubscriptionService } from "./SubscriptionService";
export { SubscriptionGuardService } from "../guards/subscription/SubscriptionGuardService";
export { StripeService } from "./StripeService";
export { TrialBrowserService } from "./TrialBrowserService";
export { TrackService } from "./TrackService";
export { InternalOpsEmailService } from "./InternalOpsEmailService";
export { OpsIncidentEmailGate } from "./OpsIncidentEmailGate";
export { AcquisitionSurveyService } from "./AcquisitionSurveyService";
export { LaunchShowcaseIngestService } from "./LaunchShowcaseIngestService";
export { LaunchShowcaseService } from "./LaunchShowcaseService";
export { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";
export { LaunchShowcaseCommunityService } from "./LaunchShowcaseCommunityService";
export { LaunchShowcaseDofollowService } from "./LaunchShowcaseDofollowService";
export { LaunchShowcaseBillingService } from "./LaunchShowcaseBillingService";
export { LaunchShowcaseWorkspaceService } from "./LaunchShowcaseWorkspaceService";
