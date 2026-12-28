<script lang="ts">
	import { formatBytes } from '$lib/medias';

	import { ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS } from '$lib/ui/components/home/accountHomeDashboardTab';
	import AccountStatsRadialGrid, {
		type AccountStatsRadialItem
	} from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';

	type Props = {
		planLabel: string;
		billingHref: string;
		ownedWorkspaceCount: number;
		allowedWorkspaceCount: number | null;
		teamMemberCount: number;
		allowedTeamMemberCount: number | null;
		storageUsedBytes: number;
		storageTotalBytes: number;
	};

	let {
		planLabel,
		billingHref,
		ownedWorkspaceCount,
		allowedWorkspaceCount,
		teamMemberCount,
		allowedTeamMemberCount,
		storageUsedBytes,
		storageTotalBytes
	}: Props = $props();

	function usagePercent(current: number, allowed: number | null): number {
		if (allowed == null || allowed < 1) return 0;
		return Math.min(Math.round((current / allowed) * 100), 100);
	}

	function countUsageLabel(current: number, allowed: number | null): string {
		if (allowed == null || allowed < 1) return `${current} used`;
		return `${current} of ${allowed} used`;
	}

	function isCountAtCap(current: number, allowed: number | null): boolean {
		return allowed != null && allowed >= 1 && current >= allowed;
	}

	function capLockedStat(
		name: string,
		current: number,
		allowed: number | null,
		opts: {
			modalTitle: string;
			modalDescription: string;
			shortDescription: string;
		}
	): AccountStatsRadialItem {
		const usageLabel = countUsageLabel(current, allowed);
		return {
			name,
			capacity: 0,
			usageLabel,
			locked: {
				title: 'Limit reached',
				description: `${usageLabel}. ${opts.shortDescription}`,
				href: billingHref,
				modalTitle: opts.modalTitle,
				modalDescription: opts.modalDescription
			}
		};
	}

	const stats = $derived.by((): AccountStatsRadialItem[] => [
		isCountAtCap(ownedWorkspaceCount, allowedWorkspaceCount)
			? capLockedStat('Workspaces', ownedWorkspaceCount, allowedWorkspaceCount, {
					shortDescription: 'Upgrade your plan to add another workspace.',
					modalTitle: 'Upgrade for more workspaces',
					modalDescription:
						"You've used every workspace slot on your plan. Upgrade to add another workspace for a separate team or brand."
				})
			: {
					name: 'Workspaces',
					capacity: usagePercent(ownedWorkspaceCount, allowedWorkspaceCount),
					usageLabel: countUsageLabel(ownedWorkspaceCount, allowedWorkspaceCount)
				},
		isCountAtCap(teamMemberCount, allowedTeamMemberCount)
			? capLockedStat('Team members', teamMemberCount, allowedTeamMemberCount, {
					shortDescription: 'Upgrade your plan to invite more collaborators.',
					modalTitle: 'Upgrade for more team seats',
					modalDescription:
						"You've used every team seat on this workspace for your plan. Upgrade to invite more collaborators."
				})
			: {
					name: 'Team members',
					capacity: usagePercent(teamMemberCount, allowedTeamMemberCount),
					usageLabel: countUsageLabel(teamMemberCount, allowedTeamMemberCount)
				},
		{
			name: 'Storage',
			capacity: usagePercent(storageUsedBytes, storageTotalBytes > 0 ? storageTotalBytes : null),
			usageLabel:
				storageTotalBytes > 0
					? `${formatBytes(storageUsedBytes)} of ${formatBytes(storageTotalBytes)} used`
					: `${formatBytes(storageUsedBytes)} used`
		}
	]);
</script>

<section class="mt-6" aria-labelledby="plan-overview-heading">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 id="plan-overview-heading" class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>
			Plan overview
			<span class="font-normal text-base-content/45" aria-hidden="true">·</span>
			{planLabel}
		</h2>
		<a href={billingHref} class="link link-hover shrink-0 text-sm font-medium">View plans</a>
	</div>

	<AccountStatsRadialGrid class="mt-4 sm:grid-cols-2 lg:grid-cols-3" items={stats} />
</section>