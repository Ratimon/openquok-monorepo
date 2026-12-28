import type { BillingPlanViewModel } from '$lib/billing/GetBilling.presenter.svelte';
import { accountTeamMemberSeatTotal } from 'openquok-common';

export const TEAM_MEMBER_DOWNGRADE_MESSAGE =
	'Your team members will be removed from this workspace.';

/** Total team member seats included in the plan (across all workspaces on the account). */
export function totalTeamMemberSeats(plan: BillingPlanViewModel): number {
	return accountTeamMemberSeatTotal(plan.workspaces, plan.teamMembersPerWorkspace);
}

/** True when the target plan allows fewer team seats than the current plan (and current has multi-seat). */
export function wouldRemoveTeamMembers(
	targetPlan: BillingPlanViewModel | null | undefined,
	currentPlan: BillingPlanViewModel | null | undefined
): boolean {
	if (!targetPlan || !currentPlan) return false;
	const currentSeats = totalTeamMemberSeats(currentPlan);
	const targetSeats = totalTeamMemberSeats(targetPlan);
	return currentSeats > 1 && targetSeats < currentSeats;
}

export function teamMemberDowngradeWarning(
	targetPlan: BillingPlanViewModel | null | undefined,
	currentPlan: BillingPlanViewModel | null | undefined
): string | null {
	return wouldRemoveTeamMembers(targetPlan, currentPlan) ? TEAM_MEMBER_DOWNGRADE_MESSAGE : null;
}

const RESOLVED_CHECKOUT_IDS_STORAGE_KEY = 'openquok:resolvedCheckoutIds';

function readResolvedCheckoutIds(): Set<string> {
	if (typeof sessionStorage === 'undefined') return new Set();
	try {
		const raw = sessionStorage.getItem(RESOLVED_CHECKOUT_IDS_STORAGE_KEY);
		if (!raw) return new Set();
		const parsed = JSON.parse(raw) as unknown;
		if (!Array.isArray(parsed)) return new Set();
		return new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0));
	} catch {
		return new Set();
	}
}

function writeResolvedCheckoutIds(ids: Set<string>): void {
	if (typeof sessionStorage === 'undefined') return;
	try {
		sessionStorage.setItem(RESOLVED_CHECKOUT_IDS_STORAGE_KEY, JSON.stringify([...ids]));
	} catch {
		// Best-effort; in-memory gate state still applies for this tab session.
	}
}

export function isCheckoutIdResolved(checkoutId: string): boolean {
	const id = checkoutId.trim();
	if (!id) return false;
	return readResolvedCheckoutIds().has(id);
}

export function persistResolvedCheckoutId(checkoutId: string): void {
	const id = checkoutId.trim();
	if (!id) return;
	const ids = readResolvedCheckoutIds();
	if (ids.has(id)) return;
	ids.add(id);
	writeResolvedCheckoutIds(ids);
}