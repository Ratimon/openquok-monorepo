import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/launch-showcase.types';

/**
 * Launchpad footer balances use **remaining entitlements** from workspace settings (not listing rows).
 *
 * - `freeLaunchAvailable` — one free queue listing per workspace (lifetime); enforced on entries server-side.
 * - `bundledLaunchSku` + `bundledLaunchGrantConsumed` — one included Standard or Premium launch from subscription.
 * - `creditBalance` — scheduling / overflow wallet (post lists over cap, leaderboard steps, etc.).
 *
 * Paid tier on each table row is checkout or bundled grant already applied; do not count entries here.
 */
export function formatEntryWeeklyPostListsLabel(
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'weeklyNewListingsUsed' | 'weeklyNewListingsLimit'>,
	options?: { creditBalance?: number }
): string {
	const used = entry.weeklyNewListingsUsed;
	const limit = entry.weeklyNewListingsLimit;
	if (limit == null) {
		return `Unlimited (${used})`;
	}
	const atCap = used >= limit;
	const base = `${used}/${limit}`;
	if (atCap && options?.creditBalance != null && options.creditBalance > 0) {
		return `${base} (+ extra list)`;
	}
	return base;
}

function bundledLaunchCreditRemaining(
	settings: LaunchShowcaseWorkspaceSettingsViewModel,
	tier: 'standard' | 'premium'
): number {
	if (settings.bundledLaunchGrantConsumed) return 0;
	if (settings.bundledLaunchSku !== tier) return 0;
	return 1;
}

/** One-line footer: credits and grants left to spend (settings-only). */
export function formatLaunchWorkspaceEntitlementsOneLiner(
	settings: LaunchShowcaseWorkspaceSettingsViewModel
): string {
	const parts: string[] = [
		settings.freeLaunchAvailable ? 'Free launch: available' : 'Free launch: used',
		`Standard launch credit: ${bundledLaunchCreditRemaining(settings, 'standard')}`,
		`Premium launch credit: ${bundledLaunchCreditRemaining(settings, 'premium')}`,
		`Launch credits: ${settings.creditBalance}`
	];
	return parts.join(' · ');
}