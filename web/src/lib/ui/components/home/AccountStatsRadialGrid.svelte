<script lang="ts">
	import { icons } from '$data/icons';

	import Card from '$lib/ui/card/Card.svelte';
	import CardContent from '$lib/ui/card/CardContent.svelte';
	import CircularProgressBar from '$lib/ui/circular-progress-bar/CircularProgressBar.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import { cn } from '$lib/ui/helpers/common';

	import AccountStatsLockedUpgradeModal from '$lib/ui/components/home/AccountStatsLockedUpgradeModal.svelte';

	export type AccountStatsLockedTile = {
		title: string;
		description: string;
		href: string;
		/** Dialog title when the locked tile is clicked; defaults to a generic upgrade line. */
		modalTitle?: string;
		/** Dialog body; defaults to {@link AccountStatsLockedTile.description}. */
		modalDescription?: string;
	};

	export type AccountStatsRadialItem = {
		name: string;
		usageLabel: string;
		capacity: number;
		/** When set, shown in the ring center instead of a percentage. */
		centerLabel?: string;
		/** Replaces the progress ring with a compact upgrade tile (e.g. Free plan scheduling). */
		locked?: AccountStatsLockedTile;
	};

	type Props = {
		items: AccountStatsRadialItem[];
		class?: string;
	};

	let { items, class: className = '' }: Props = $props();

	let lockedUpgradeOpen = $state(false);
	let activeLocked: AccountStatsRadialItem | null = $state(null);

	function openLockedUpgrade(item: AccountStatsRadialItem) {
		if (!item.locked) return;
		activeLocked = item;
		lockedUpgradeOpen = true;
	}

	const lockedModalTitle = $derived.by(() => {
		if (!activeLocked?.locked) return 'Upgrade your plan';
		return activeLocked.locked.modalTitle ?? `Upgrade for ${activeLocked.name.toLowerCase()}`;
	});

	const lockedModalDescription = $derived.by(() => {
		if (!activeLocked?.locked) return '';
		return activeLocked.locked.modalDescription ?? activeLocked.locked.description;
	});

	const lockedUpgradeHref = $derived(activeLocked?.locked?.href);
</script>

<dl class={cn('grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4', className)}>
	{#each items as item (item.name)}
		{#if item.locked}
			<button
				type="button"
				class="flex min-h-[6.5rem] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-warning/35 bg-base-200/25 p-4 text-center shadow-sm transition-colors hover:border-warning/50 hover:bg-warning/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
				onclick={() => openLockedUpgrade(item)}
			>
				<span
					class="flex size-12 items-center justify-center rounded-full border border-warning/30 bg-base-100 text-warning"
					aria-hidden="true"
				>
					<AbstractIcon name={icons.Lock.name} class="size-6" width="24" height="24" />
				</span>
				<dt class="text-sm font-semibold text-base-content/70">{item.name}</dt>
				<dd class="text-xs leading-snug text-base-content/60">
					<span class="block font-medium text-base-content/75">{item.locked.title}</span>
					{item.locked.description}
				</dd>
			</button>
		{:else}
			<Card class="gap-0 p-4 shadow-sm">
				<CardContent class="flex items-center gap-4 p-0">
					<div class="relative flex shrink-0 items-center justify-center">
						<CircularProgressBar
							value={item.capacity}
							size={80}
							strokeWidth={6}
							glow={false}
							showLabel={item.centerLabel == null}
						/>
						{#if item.centerLabel != null}
							<div class="pointer-events-none absolute inset-0 flex items-center justify-center">
								<span class="text-sm font-semibold tabular-nums tracking-tight text-primary">
									{item.centerLabel}
								</span>
							</div>
						{/if}
					</div>
					<div class="min-w-0">
						<dt class="text-sm font-medium text-base-content">{item.name}</dt>
						<dd class="text-sm text-base-content/65">{item.usageLabel}</dd>
					</div>
				</CardContent>
			</Card>
		{/if}
	{/each}
</dl>

<AccountStatsLockedUpgradeModal
	bind:open={lockedUpgradeOpen}
	title={lockedModalTitle}
	description={lockedModalDescription}
	upgradeHref={lockedUpgradeHref}
	onOpenChange={(next) => {
		if (!next) activeLocked = null;
	}}
/>
