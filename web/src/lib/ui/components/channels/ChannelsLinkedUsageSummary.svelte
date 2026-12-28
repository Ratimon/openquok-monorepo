<script lang="ts">
	import CircularProgressBar from '$lib/ui/circular-progress-bar/CircularProgressBar.svelte';
	import { ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS } from '$lib/ui/components/home/accountHomeDashboardTab';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		activeChannelCount: number;
		connectedChannelCount: number;
		channelLimit: number | null;
		atLimit?: boolean;
		headingId?: string;
		title?: string;
	};

	let {
		activeChannelCount,
		connectedChannelCount,
		channelLimit,
		atLimit = false,
		headingId = 'connected-channels-heading',
		title = 'Linked Channels'
	}: Props = $props();

	function activeUsagePercent(active: number, limit: number | null): number {
		if (limit == null || limit < 1) return 0;
		return Math.min(Math.round((active / limit) * 100), 100);
	}

	const usagePercent = $derived(activeUsagePercent(activeChannelCount, channelLimit));

	const usageSubtitle = $derived.by(() => {
		const activePart = `${activeChannelCount} active`;
		const connectedPart = `${connectedChannelCount} connected`;
		if (channelLimit == null) {
			return `${activePart} · ${connectedPart}`;
		}
		return `${activePart} · ${connectedPart} (${channelLimit} max)`;
	});

	const ringAriaLabel = $derived.by(() => {
		if (channelLimit != null) {
			return `Active channels: ${activeChannelCount} of ${channelLimit}, ${usagePercent} percent of plan limit. ${connectedChannelCount} connected.`;
		}
		return `Active channels: ${activeChannelCount}. ${connectedChannelCount} connected.`;
	});
</script>

<div class="flex min-w-0 items-center gap-3">
	<div
		class="relative flex shrink-0 items-center justify-center"
		role="img"
		aria-label={ringAriaLabel}
	>
		<CircularProgressBar value={usagePercent} size={64} strokeWidth={5} glow={false} />
	</div>
	<div class="min-w-0">
		<h2 id={headingId} class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>{title}</h2>
		<p
			class={cn(
				'text-sm tabular-nums',
				atLimit ? 'font-medium text-warning' : 'text-base-content/65'
			)}
		>
			{usageSubtitle}
		</p>
	</div>
</div>