import type {
	BillingPresenter,
	SubscribeResult
} from '$lib/billing/Billing.presenter.svelte';
import type {
	BillingCurrentViewModel,
	BillingPlanViewModel,
	BillingPricingViewModel,
	GetBillingPresenter
} from '$lib/billing/GetBilling.presenter.svelte';
import type { ProtectedAppBillingPresenter } from '$lib/billing/ProtectedAppBilling.presenter.svelte';
import type { PaidSubscriptionTier, SubscriptionPeriod, SubscriptionTier } from 'openquok-common';
import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import type { WorkspaceSettingsPresenter } from '$lib/settings/WorkspaceSettings.presenter.svelte';

import { teamMemberDowngradeWarning } from '$lib/billing/utils/planChangeWarnings';
import { ConversionTrackEvent, fireProductEvent, trackConversion } from '$lib/product-analytics';
import {
	hasPurchaseBeenTrackedForCheckout,
	markPurchaseTrackedForCheckout
} from '$lib/product-analytics/utils/purchaseCheckoutDedupe';
import { authenticationRepository } from '$lib/user-auth/index';
import { toast } from '$lib/ui/sonner';

export type HostedCheckoutReturnResult =
	| 'success'
	| 'already_active'
	| 'unauthorized'
	| 'pending_confirmation';

export type LaunchCheckoutReturnResult = 'success' | 'unauthorized' | 'pending_confirmation';

/**
 * Page presenter for `/account/billing` only: loads pricing for that hub, delegates checkout and
 * portal to {@link BillingPresenter}, and handles Stripe return URLs. For workspace-wide billing
 * context (tier cache, scheduler lock), see {@link ProtectedAppBillingPresenter}.
 */
export class ProtectedBillingPagePresenter {
	loading = $state(true);
	plansVm = $state<BillingPlanViewModel[]>([]);
	currentVm = $state<BillingCurrentViewModel | null>(null);
	billingEnabled = $state(false);

	private loadInFlight: Promise<void> | null = null;
	private subscriptionUpdatedNotified = false;
	private launchCheckoutReturnHandledFor: string | null = null;

	constructor(
		private readonly getBillingPresenter: GetBillingPresenter,
		private readonly workspaceSettingsPresenter: WorkspaceSettingsPresenter,
		readonly billingPresenter: BillingPresenter,
		private readonly protectedAppBillingPresenter: ProtectedAppBillingPresenter,
		private readonly launchShowcaseOwnerPresenter: LaunchShowcaseOwnerPresenter
	) {
		this.billingPresenter.bindReloadPricing(() => this.load({ force: true }));
	}

	get organizationId(): string {
		return this.workspaceSettingsPresenter.currentWorkspaceId ?? '';
	}

	async load(options?: { force?: boolean }): Promise<void> {
		if (this.loadInFlight) {
			return this.loadInFlight;
		}
		const force = options?.force ?? false;
		this.loadInFlight = this.loadInternal(force).finally(() => {
			this.loadInFlight = null;
		});
		return this.loadInFlight;
	}

	private async loadInternal(force: boolean): Promise<void> {
		this.loading = true;
		try {
			const orgId = this.organizationId;
			const canReuseGateVm =
				!force &&
				Boolean(orgId) &&
				this.protectedAppBillingPresenter.hasPricingVmForOrganization(orgId);

			const pricingVm: BillingPricingViewModel = canReuseGateVm
				? this.protectedAppBillingPresenter.pricingVm!
				: await this.getBillingPresenter.loadBillingPricingVmStateless(orgId || undefined);

			this.plansVm = pricingVm.plansVm;
			this.currentVm = pricingVm.currentVm;
			this.billingEnabled = pricingVm.billingEnabled;

			if (!canReuseGateVm) {
				this.protectedAppBillingPresenter.applyPricingVm(pricingVm, orgId || undefined);
			}
		} finally {
			this.loading = false;
		}
	}

	alignWorkspaceForCheckoutReturn(checkoutId: string): Promise<void> {
		return this.billingPresenter.alignWorkspaceForCheckoutReturn(checkoutId);
	}

	pollCheckout(checkoutId: string): Promise<boolean> {
		return this.billingPresenter.pollCheckout(checkoutId);
	}

	openPortal(): Promise<void> {
		return this.billingPresenter.openPortal();
	}

	loadEmbeddedPaymentMethodSetupSecret(): Promise<{
		clientSecret: string | null;
		errorMessage: string | null;
	}> {
		return this.billingPresenter.loadEmbeddedPaymentMethodSetupSecret();
	}

	reactivateSubscription(): Promise<void> {
		return this.billingPresenter.reactivateSubscription();
	}

	previewProration(tier: PaidSubscriptionTier, period: SubscriptionPeriod): Promise<number> {
		const organizationId = this.organizationId;
		if (!organizationId) return Promise.resolve(0);
		return this.billingPresenter.previewProration(organizationId, tier, period);
	}

	private currentPaidPlanVm(): BillingPlanViewModel | undefined {
		const tier: SubscriptionTier | null | undefined =
			this.currentVm?.subscription?.tier ?? this.currentVm?.tier;
		if (!tier || tier === 'FREE') return undefined;
		return this.plansVm.find((row) => row.tier === tier);
	}

	teamMemberDowngradeWarningForTier(targetTier: PaidSubscriptionTier): string | null {
		const targetPlan = this.plansVm.find((row) => row.tier === targetTier);
		return teamMemberDowngradeWarning(targetPlan, this.currentPaidPlanVm());
	}

	cancelTeamMemberDowngradeWarning(): string | null {
		const freePlan = this.plansVm.find((row) => row.tier === 'FREE');
		return teamMemberDowngradeWarning(freePlan, this.currentPaidPlanVm());
	}

	/**
	 * Plan checkout and changes (POST /billing/subscribe): hosted redirect for new subscribers,
	 * in-place Stripe update when a subscription already exists. Embedded checkout lives on `/account/billing` (social tab).
	 */
	async subscribeWithTracking(
		tier: PaidSubscriptionTier,
		period: SubscriptionPeriod
	): Promise<SubscribeResult> {
		const planVm = this.plansVm.find((row) => row.tier === tier);
		const price = planVm ? (period === 'MONTHLY' ? planVm.monthPrice : planVm.yearPrice) : 0;
		await trackConversion(ConversionTrackEvent.InitiateCheckout, {
			authenticated: true,
			additional: { value: price }
		});
		return this.billingPresenter.subscribe(tier, period);
	}

	onPurchaseComplete(): void {
		fireProductEvent('purchase', undefined, authenticationRepository.currentUser);
	}

	notifySubscriptionUpdated(): void {
		if (this.subscriptionUpdatedNotified) return;
		this.subscriptionUpdatedNotified = true;
		toast.success('Subscription updated.');
	}

	private notifyPurchaseComplete(checkoutId: string): void {
		const id = checkoutId.trim();
		if (!id || hasPurchaseBeenTrackedForCheckout(id)) return;
		markPurchaseTrackedForCheckout(id);
		this.notifySubscriptionUpdated();
		this.onPurchaseComplete();
		void trackConversion(ConversionTrackEvent.Purchase, { authenticated: true });
	}

	/** After Stripe hosted or embedded checkout redirect (`?checkout=`). */
	async completeHostedCheckoutReturn(checkoutId: string): Promise<HostedCheckoutReturnResult> {
		await this.workspaceSettingsPresenter.load({ includeTeam: false });
		await this.alignWorkspaceForCheckoutReturn(checkoutId);
		await this.load();

		if (!this.workspaceSettingsPresenter.canManageSentInvitesInCurrentWorkspace) {
			toast.error('Only the workspace owner can complete checkout for this workspace.');
			return 'unauthorized';
		}

		const tierAfterLoad = this.currentVm?.tier ?? 'FREE';
		const alreadyActive =
			Boolean(this.currentVm?.subscription?.id) ||
			(tierAfterLoad !== 'FREE' && tierAfterLoad !== null);
		if (alreadyActive) {
			this.notifyPurchaseComplete(checkoutId);
			return 'already_active';
		}

		const confirmed = await this.pollCheckout(checkoutId);
		if (confirmed) {
			this.notifyPurchaseComplete(checkoutId);
			return 'success';
		}

		toast.error('We could not confirm your subscription yet. Refresh the page in a moment.');
		return 'pending_confirmation';
	}

	async refreshLaunchEntitlements(): Promise<void> {
		const organizationId = this.organizationId;
		if (!organizationId) return;
		await Promise.all([
			this.launchShowcaseOwnerPresenter.loadWorkspaceSettings(organizationId),
			this.launchShowcaseOwnerPresenter.loadEntries(organizationId)
		]);
	}

	/**
	 * After Stripe hosted checkout redirect (`/account/products?checkout=&entryId=` or billing credits).
	 * Idempotent per checkout id for this page session.
	 */
	async completeLaunchCheckoutReturn(checkoutId: string): Promise<LaunchCheckoutReturnResult> {
		const id = checkoutId.trim();
		if (!id || this.launchCheckoutReturnHandledFor === id) {
			return 'pending_confirmation';
		}
		this.launchCheckoutReturnHandledFor = id;

		await this.workspaceSettingsPresenter.load({ includeTeam: false });
		await this.alignWorkspaceForCheckoutReturn(id);
		await this.load();

		if (!this.workspaceSettingsPresenter.canManageSentInvitesInCurrentWorkspace) {
			toast.error('Only the workspace owner can complete checkout for this workspace.');
			return 'unauthorized';
		}

		const confirmed = await this.pollCheckout(id);
		await this.refreshLaunchEntitlements();

		if (confirmed) {
			toast.success(
				'Payment confirmed. Your listing has the paid launch tier — submit it for review when ready.'
			);
			return 'success';
		}

		toast.error('We could not confirm your purchase yet. Refresh the page in a moment.');
		return 'pending_confirmation';
	}

	finishTrial() {
		return this.billingPresenter.finishTrial();
	}

	retryOpenInvoice() {
		return this.billingPresenter.retryOpenInvoice();
	}

	pollTrialFinished(): Promise<boolean> {
		return this.billingPresenter.pollTrialFinished();
	}

	checkRetentionOffer(): Promise<boolean> {
		return this.billingPresenter.checkRetentionOffer();
	}

	applyRetentionDiscount(): Promise<boolean> {
		return this.billingPresenter.applyRetentionDiscount();
	}

	cancelWithFeedback(feedback: string): Promise<boolean> {
		return this.billingPresenter.cancelWithFeedback(feedback);
	}
}
