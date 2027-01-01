<script lang="ts">
	import type { PublicLaunchProductPageTabId } from '$lib/launch-showcase/utils/product/publicLaunchProductPageChrome';
	import LaunchShowcasePublicProductVisitCta from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductVisitCta.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type TabDef = { id: PublicLaunchProductPageTabId; label: string };

	type Props = {
		tabs: readonly TabDef[];
		activeTab: PublicLaunchProductPageTabId;
		variant?: 'inline' | 'sticky';
		productName?: string;
		logoUrl?: string | null;
		websiteUrl?: string | null;
		websiteFollow?: boolean;
		onSelect: (id: PublicLaunchProductPageTabId) => void;
		class?: string;
	};

	let {
		tabs,
		activeTab,
		variant = 'inline',
		productName = '',
		logoUrl = null,
		websiteUrl = null,
		websiteFollow,
		onSelect,
		class: className = ''
	}: Props = $props();

	const tabButtonClass =
		'h-auto min-h-0 shrink-0 rounded-lg border-0 bg-transparent px-3 py-1.5 text-sm font-semibold text-base-content/70 transition-colors hover:text-base-content';

	function tabIsActive(tabId: PublicLaunchProductPageTabId): boolean {
		return activeTab === tabId;
	}
</script>

{#if variant === 'inline'}
	<nav
		class={cn('flex flex-wrap items-center gap-1', className)}
		aria-label="Product page sections"
	>
		{#each tabs as tab (tab.id)}
			<button
				type="button"
				class={cn(
					tabButtonClass,
					tabIsActive(tab.id) &&
						'bg-base-content text-base-100 hover:bg-base-content hover:text-base-100'
				)}
				aria-current={tabIsActive(tab.id) ? 'page' : undefined}
				onclick={() => onSelect(tab.id)}
			>
				{tab.label}
			</button>
		{/each}
	</nav>
{:else}
	<div
		class={cn(
			'flex flex-col gap-2 bg-base-100/95 py-2.5 sm:flex-row sm:items-center sm:gap-3',
			className
		)}
	>
		<div class="flex min-w-0 items-center gap-2 sm:max-w-[12rem] sm:shrink-0">
			{#if logoUrl}
				<img
					src={logoUrl}
					alt=""
					class="h-8 w-8 shrink-0 rounded-lg border border-base-300 object-cover"
					width="32"
					height="32"
				/>
			{/if}
			<span class="truncate text-sm font-semibold text-base-content">{productName}</span>
		</div>

		<nav
			class="flex min-w-0 flex-1 flex-wrap items-center justify-start gap-1"
			aria-label="Product page sections"
		>
			{#each tabs as tab (tab.id)}
				<button
					type="button"
					class={cn(
						tabButtonClass,
						tabIsActive(tab.id) &&
							'bg-base-content text-base-100 hover:bg-base-content hover:text-base-100'
					)}
					aria-current={tabIsActive(tab.id) ? 'page' : undefined}
					onclick={() => onSelect(tab.id)}
				>
					{tab.label}
				</button>
			{/each}
		</nav>

		{#if websiteUrl}
			<LaunchShowcasePublicProductVisitCta
				href={websiteUrl}
				{websiteFollow}
				class="btn-sm w-full shrink-0 sm:ml-auto sm:w-auto sm:self-center"
			/>
		{/if}
	</div>
{/if}