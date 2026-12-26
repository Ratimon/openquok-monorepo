import type { BillingPricingViewModel, GetBillingPresenter } from '$lib/billing/GetBilling.presenter.svelte';
import type { WorkspaceSettingsPresenter } from '$lib/settings/WorkspaceSettings.presenter.svelte';

import { shouldAutoProvisionDefaultWorkspace } from '$lib/billing/utils/shouldAutoProvisionDefaultWorkspace';
import {
	isCheckoutIdResolved,
	persistResolvedCheckoutId
} from '$lib/billing/utils/resolvedCheckoutIds';
import { authenticationRepository } from '$lib/user-auth/index';

/**
 * Workspace billing context for the protected app shell: pricing VM cache, scheduler/auto-submit
 * lock for free tiers, and checkout-return bypass state. Loaded from `(protected)/+layout.svelte`;
 * shared with `/account/billing` via {@link applyPricingVm}.
 *
 * `evaluate()` options:
 * - `force` — refetch billing even when this workspace is already cached (checkout, workspace switch).
 * - `blocking` — kept for call-site compatibility; the layout uses {@link hasResolvedBillingContext}.
 */
export type ProtectedAppBillingEvaluateOptions = {
	/** Kept for call-site compatibility; resolution UI keys off {@link hasResolvedBillingContext}. */
	blocking?: boolean;
	/** Skip workspace cache and refetch (checkout return, workspace switch, plan change). */
	force?: boolean;
};

export class ProtectedAppBillingPresenter {
	loading = $state(true);
	/** True when billing is on, tier is FREE, and there is no active subscription — locks scheduler and auto-submit. */
	subscriptionSchedulerLocked = $state(false);
	pricingVm = $state<BillingPricingViewModel | null>(null);
	/** Checkout id already handled this session — avoids `replaceState` (conflicts with PostHog rrweb). */
	resolvedCheckoutId = $state<string | null>(null);
	checkoutReturnInFlightFor = $state<string | null>(null);
	/** Workspace list failed while billing needed an org — UI should offer retry, not auto-create. */
	workspaceListError = $state(false);

	private evaluateInflight: Promise<void> | null = null;
	/** Workspace key last passed through {@link evaluate}; drives {@link hasResolvedBillingContext}. */
	private lastEvaluatedOrganizationKey = $state<string | null>(null);

	constructor(
		private readonly getBillingPresenter: GetBillingPresenter,
		private readonly workspaceSettingsPresenter: WorkspaceSettingsPresenter
	) {}

	/** True when billing context is already loaded for this workspace. */
	hasPricingVmForOrganization(organizationId: string): boolean {
		const orgKey = organizationId.trim();
		if (!orgKey) return false;
		return Boolean(this.pricingVm) && this.lastEvaluatedOrganizationKey === orgKey;
	}

	/**
	 * True after billing has been evaluated for the active workspace (or `__none__`).
	 * Until then the protected layout shows a spinner instead of the app shell.
	 */
	hasResolvedBillingContext(organizationId: string | null | undefined): boolean {
		const orgKey = organizationId?.trim() || '__none__';
		return this.lastEvaluatedOrganizationKey === orgKey;
	}

	/** Sync billing context from `/account/billing` loads without another HTTP round-trip. */
	applyPricingVm(pricingVm: BillingPricingViewModel, organizationId?: string): void {
		const orgKey = organizationId?.trim() || '__none__';
		this.lastEvaluatedOrganizationKey = orgKey;
		this.updateFromPricingVm(pricingVm);
		this.loading = false;
	}

	async evaluate(options?: ProtectedAppBillingEvaluateOptions): Promise<void> {
		const organizationId = this.workspaceSettingsPresenter.currentWorkspaceId ?? undefined;
		const orgKey = organizationId?.trim() || '__none__';

		if (
			!options?.force &&
			this.pricingVm &&
			this.lastEvaluatedOrganizationKey === orgKey
		) {
			this.loading = false;
			return;
		}

		if (this.evaluateInflight) {
			return this.evaluateInflight;
		}

		this.evaluateInflight = this.evaluateInternal(organizationId, orgKey).finally(() => {
			this.evaluateInflight = null;
		});
		return this.evaluateInflight;
	}

	private async evaluateInternal(
		organizationId: string | undefined,
		orgKey: string
	): Promise<void> {
		this.loading = true;
		this.workspaceListError = false;
		try {
			if (!organizationId) {
				await this.workspaceSettingsPresenter.load({ includeTeam: false });
			}
			let resolvedOrganizationId =
				this.workspaceSettingsPresenter.currentWorkspaceId ?? undefined;

			const isPlatformAdmin =
				authenticationRepository.currentUser?.isPlatformAdmin === true;
			const listOutcome = this.workspaceSettingsPresenter.workspaceListOutcome;
			const ownedWorkspaceCount = this.workspaceSettingsPresenter.workspacesVm.length;

			if (
				!resolvedOrganizationId &&
				shouldAutoProvisionDefaultWorkspace(
					listOutcome,
					ownedWorkspaceCount,
					isPlatformAdmin
				)
			) {
				const created = await this.workspaceSettingsPresenter.createWorkspace(
					'My Organization',
					{ silent: true }
				);
				if (created.success) {
					resolvedOrganizationId =
						this.workspaceSettingsPresenter.currentWorkspaceId ?? undefined;
				}
			} else if (
				!resolvedOrganizationId &&
				this.workspaceSettingsPresenter.workspaceListOutcome === 'error'
			) {
				this.workspaceListError = true;
			}

			const resolvedOrgKey = resolvedOrganizationId?.trim() || '__none__';
			const pricingVm = await this.getBillingPresenter.loadBillingPricingVmStateless(
				resolvedOrganizationId
			);
			this.lastEvaluatedOrganizationKey = resolvedOrgKey;
			this.updateFromPricingVm(pricingVm);
		} catch (error) {
			this.lastEvaluatedOrganizationKey = orgKey;
			throw error;
		} finally {
			this.loading = false;
		}
	}

	private updateFromPricingVm(pricingVm: BillingPricingViewModel): void {
		this.pricingVm = pricingVm;

		const tier = pricingVm.currentVm?.tier ?? 'FREE';
		const hasActiveSubscription =
			Boolean(pricingVm.currentVm?.subscription?.id) ||
			(tier !== 'FREE' && tier !== null);

		this.subscriptionSchedulerLocked =
			pricingVm.billingEnabled && !hasActiveSubscription && tier === 'FREE';
	}

	/** True while `?checkout=` should bypass the layout spinner (until marked resolved). */
	isCheckoutBypassed(checkoutId: string | null): boolean {
		if (!checkoutId) return false;
		if (checkoutId === this.resolvedCheckoutId) return false;
		if (isCheckoutIdResolved(checkoutId)) return false;
		return true;
	}

	tryBeginCheckoutReturn(checkoutId: string): boolean {
		const id = checkoutId.trim();
		if (!id || !this.isCheckoutBypassed(id)) return false;
		if (this.checkoutReturnInFlightFor === id) return false;
		this.checkoutReturnInFlightFor = id;
		return true;
	}

	endCheckoutReturn(): void {
		this.checkoutReturnInFlightFor = null;
	}

	markCheckoutResolved(checkoutId: string): void {
		const id = checkoutId.trim();
		if (!id) return;
		this.resolvedCheckoutId = id;
		persistResolvedCheckoutId(id);
	}
}