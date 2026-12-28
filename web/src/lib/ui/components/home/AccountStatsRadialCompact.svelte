<script lang="ts">
	import { icons } from '$data/icons';

	import CircularProgressBar from '$lib/ui/circular-progress-bar/CircularProgressBar.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import AccountStatsLockedUpgradeModal from '$lib/ui/components/home/AccountStatsLockedUpgradeModal.svelte';
	import type { AccountStatsRadialItem } from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';
	import { ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS } from '$lib/ui/components/home/accountHomeDashboardTab';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		item: AccountStatsRadialItem;
		headingId?: string;
		atLimit?: boolean;
		ringSize?: number;
	};

	let { item, headingId, atLimit = false, ringSize = 64 }: Props = $props();

	let lockedUpgradeOpen = $state(false);

	function openLockedUpgrade() {
		if (!item.locked) return;
		lockedUpgradeOpen = true;
	}

	const lockedModalTitle = $derived.by(() => {
		if (!item.locked) return 'Upgrade your plan';
		return item.locked.modalTitle ?? `Upgrade for ${item.name.toLowerCase()}`;
	});

	const lockedModalDescription = $derived.by(() => {
		if (!item.locked) return '';
		return item.locked.modalDescription ?? item.locked.description;
	});

	const lockedUpgradeHref = $derived(item.locked?.href);

	const ringAriaLabel = $derived.by(() => {
		if (item.locked) {
			return `${item.name}: ${item.locked.title}. ${item.locked.description}`;
		}
		return `${item.name}: ${item.usageLabel}`;
	});
</script>

<div class="flex min-w-0 items-center gap-3">
	{#if item.locked}
		<button
			type="button"
			class="flex min-w-0 items-center gap-3 rounded-lg text-start outline-none transition-colors hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
			aria-labelledby={headingId}
			onclick={openLockedUpgrade}
		>
			<span
				class="flex size-16 shrink-0 items-center justify-center rounded-full border border-dashed border-warning/35 bg-base-200/25 text-warning"
				aria-hidden="true"
			>
				<AbstractIcon name={icons.Lock.name} class="size-6" width="24" height="24" />
			</span>
			<div class="min-w-0">
				{#if headingId}
					<h3 id={headingId} class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>{item.name}</h3>
				{:else}
					<p class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>{item.name}</p>
				{/if}
				<p class="text-sm text-base-content/65">
					<span class="font-medium text-base-content/80">{item.locked.title}</span>
					<span class="text-base-content/55"> — </span>
					<span class="text-base-content/60">{item.locked.description}</span>
				</p>
			</div>
		</button>
	{:else}
		<div
			class="relative flex shrink-0 items-center justify-center"
			role="img"
			aria-label={ringAriaLabel}
		>
			<CircularProgressBar
				value={item.capacity}
				size={ringSize}
				strokeWidth={5}
				glow={false}
				showLabel={item.centerLabel == null}
			/>
			{#if item.centerLabel != null}
				<div class="pointer-events-none absolute inset-0 flex items-center justify-center">
					<span class="text-[10px] font-semibold tabular-nums tracking-tight text-primary sm:text-xs">
						{item.centerLabel}
					</span>
				</div>
			{/if}
		</div>
		<div class="min-w-0">
			{#if headingId}
				<h3 id={headingId} class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>{item.name}</h3>
			{:else}
				<p class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>{item.name}</p>
			{/if}
			<p
				class={cn(
					'text-sm tabular-nums',
					atLimit ? 'font-medium text-warning' : 'text-base-content/65'
				)}
			>
				{item.usageLabel}
			</p>
		</div>
	{/if}
</div>

<AccountStatsLockedUpgradeModal
	bind:open={lockedUpgradeOpen}
	title={lockedModalTitle}
	description={lockedModalDescription}
	upgradeHref={lockedUpgradeHref}
	onOpenChange={(next) => {
		if (!next) lockedUpgradeOpen = false;
	}}
/>