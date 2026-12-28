import { httpGateway } from '$lib/core/index';
import type { BillingConfig } from '$lib/billing/Billing.repository.svelte';
import { BillingRepository } from '$lib/billing/Billing.repository.svelte';
import { BillingPresenter } from '$lib/billing/Billing.presenter.svelte';
import { ProtectedAppBillingPresenter } from '$lib/billing/ProtectedAppBilling.presenter.svelte';
import { OwnedAccountBillingPresenter } from '$lib/billing/OwnedAccountBilling.presenter.svelte';
import { GetBillingPresenter } from '$lib/billing/GetBilling.presenter.svelte';
import { GetPublicPricingPresenter } from '$lib/billing/GetPublicPricing.presenter.svelte';
import { workspaceSettingsPresenter } from '$lib/settings';

const billingConfig: BillingConfig = {
	endpoints: {
		plans: '/api/v1/billing/plans',
		current: '/api/v1/billing/current',
		accountOwned: '/api/v1/billing/account-owned',
		root: '/api/v1/billing',
		subscribe: '/api/v1/billing/subscribe',
		embedded: '/api/v1/billing/embedded',
		paymentMethodEmbedded: '/api/v1/billing/payment-method/embedded',
		portal: '/api/v1/billing/portal',
		checkCheckout: (id) => `/api/v1/billing/check/${encodeURIComponent(id)}`,
		checkDiscount: '/api/v1/billing/check-discount',
		applyDiscount: '/api/v1/billing/apply-discount',
		finishTrial: '/api/v1/billing/finish-trial',
		isTrialFinished: '/api/v1/billing/is-trial-finished',
		retryOpenInvoice: '/api/v1/billing/retry-open-invoice',
		prorate: '/api/v1/billing/prorate',
		cancel: '/api/v1/billing/cancel',
		launchShowcaseCheckout: '/api/v1/billing/launch-showcase/checkout'
	}
};

export const billingRepository = new BillingRepository(httpGateway, billingConfig);

export const getBillingPresenter = new GetBillingPresenter(billingRepository);

export const getPublicPricingPresenter = new GetPublicPricingPresenter();

export const billingPresenter = new BillingPresenter(billingRepository, workspaceSettingsPresenter);

export const protectedAppBillingPresenter = new ProtectedAppBillingPresenter(
	getBillingPresenter,
	workspaceSettingsPresenter
);

export const ownedAccountBillingPresenter = new OwnedAccountBillingPresenter(getBillingPresenter);

export { BillingPresenter } from '$lib/billing/Billing.presenter.svelte';
export {
	ProtectedAppBillingPresenter,
	type ProtectedAppBillingEvaluateOptions
} from '$lib/billing/ProtectedAppBilling.presenter.svelte';
export { OwnedAccountBillingPresenter } from '$lib/billing/OwnedAccountBilling.presenter.svelte';
export {
	GetBillingPresenter,
	buildPlanFeatureLinesVm,
	tierDisplayName,
	type BillingCurrentViewModel,
	type BillingPlanViewModel,
	type BillingPricingViewModel,
	type BillingSubscriptionViewModel,
	type PlanFeatureLineViewModel
} from '$lib/billing/GetBilling.presenter.svelte';
export {
	GetPublicPricingPresenter,
	type PublicPricingCompareCellViewModel,
	type PublicPricingCompareRowViewModel,
	type PublicPricingCompareSectionViewModel,
	type PublicPricingPageViewModel,
	type PublicPricingPlanCardViewModel
} from '$lib/billing/GetPublicPricing.presenter.svelte';
export {
	formatPostsPerMonthLimit,
	type FinishTrialResult,
	type RetryOpenInvoiceResult,
	type BillingCurrentProgrammerModel,
	type BillingPlanProgrammerModel,
	type BillingSubscriptionProgrammerModel,
	type ListBillingPlansProgrammerModel
} from '$lib/billing/Billing.repository.svelte';
export {
	launchShowcaseStripePriceId,
	stripePriceIdForTier,
	STRIPE_PUBLISHABLE_KEY,
	type LaunchShowcaseCheckoutProduct
} from '$lib/billing/constants/config';
export {
	getPublicPricingLandingPlanOverrides,
	getPublicPricingLandingSection,
	type PublicPricingLandingContext,
	type PublicPricingLandingPlanOverrides,
	type PublicPricingLandingPresetId,
	type PublicPricingLandingSection
} from '$lib/billing/constants/publicPricingLandingSectionConfig';
export { preloadStripe, ensureStripePreconnect } from '$lib/billing/stripe/loadStripeClient';
export {
	teamMemberDowngradeWarning,
	wouldRemoveTeamMembers,
	TEAM_MEMBER_DOWNGRADE_MESSAGE
} from '$lib/billing/utils/planChangeWarnings';
export {
	CLOUD_TRIAL_BROWSER_COOKIE_MAX_AGE_SECONDS,
	CLOUD_TRIAL_BROWSER_COOKIE_NAME
} from '$lib/billing/constants/cloudTrialBrowserSignal';
export {
	cloudTrialBrowserSignalRequestField,
	ensureCloudTrialBrowserSignal,
	getCloudTrialBrowserSignalId
} from '$lib/billing/utils/cloudTrialBrowserSignal';
export {
	ACCOUNT_BILLING_QUERY_PARAM_TAB,
	ACCOUNT_BILLING_TAB_CREDITS,
	ACCOUNT_BILLING_TAB_LAUNCH,
	ACCOUNT_BILLING_TAB_SOCIAL,
	accountBillingBasePathSegment,
	accountBillingCanonicalPathSegment,
	accountBillingRequestNeedsCanonicalRedirect,
	accountBillingTabHref,
	accountBillingTabPathSegment,
	accountLaunchesLegacyRedirectPathSegment,
	isAccountBillingLaunchCheckoutReturn,
	isAccountBillingTab,
	parseAccountBillingTab,
	type AccountBillingTab,
	type AccountBillingTabHrefOptions
} from '$lib/billing/constants/accountBillingTabs';
export {
	isAccountProductsLaunchCheckoutReturn,
	isHostedLaunchCheckoutReturn
} from '$lib/billing/constants/accountProductsCheckoutReturn';
export {
	accountProductsBasePathSegment,
	accountProductsHref,
	accountProductsHrefWithoutCheckout,
	accountProductsPathSegment,
	type AccountProductsHrefOptions
} from '$lib/billing/constants/accountProductsPaths';
export {
	isSchedulerSidebarSegment,
	isSubscriptionSchedulerLocked,
	SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT,
	SCHEDULER_SIDEBAR_SEGMENTS,
	schedulerBillingSubscribePathSegment
} from '$lib/billing/utils/subscriptionFeatureLocks';
export {
	isSchedulingNotIncludedOnPlan,
	isSocialSchedulerAccessBlocked
} from '$lib/billing/utils/schedulingAccess';
