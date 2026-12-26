<script lang="ts">
	import type { SidebarLinkItem } from './types';
	import { fly } from 'svelte/transition';
	import { vopen } from '$lib/ui/sidebar-expandable/svelteContent';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import { icons } from '$data/icons';

	type Props = {
		link: SidebarLinkItem;
		active?: boolean;
	};

	let { link, active = false }: Props = $props();

	const lockedNavigateHref = $derived(link.lockedHref ?? link.href);
</script>

{#if link.locked}
	<a
		href={lockedNavigateHref}
		class="flex items-center justify-start gap-2 rounded-lg py-2 text-base-content/55 transition-colors hover:bg-base-content/10 hover:text-base-content/80"
		title="Upgrade to unlock"
	>
		<AbstractIcon
			name={link.iconName}
			width="20"
			height="20"
			class="flex-shrink-0 text-current"
			focusable="false"
		/>
		{#if $vopen}
			<div
				class="flex min-w-0 flex-1 items-center gap-2"
				in:fly={{ x: -8, duration: 150 }}
				out:fly={{ x: -8, duration: 100 }}
			>
				<span class="inline-block truncate text-sm font-medium !m-0 !p-0 whitespace-pre">
					{link.label}
				</span>
				<AbstractIcon
					name={icons.Lock.name}
					width="14"
					height="14"
					class="shrink-0 text-current"
					focusable="false"
				/>
			</div>
		{/if}
	</a>
{:else}
	<a
		href={link.href}
		class="flex items-center justify-start gap-2 group/sidebar py-2 rounded-lg transition-colors {active
			? 'bg-primary/15 text-primary'
			: 'text-base-content hover:bg-base-content/10'}"
	>
		<AbstractIcon
			name={link.iconName}
			width="20"
			height="20"
			class="flex-shrink-0 text-current"
			focusable="false"
		/>
		{#if $vopen}
			<div in:fly={{ x: -8, duration: 150 }} out:fly={{ x: -8, duration: 100 }}>
				<span class="inline-block text-sm font-medium !m-0 !p-0 whitespace-pre">
					{link.label}
				</span>
			</div>
		{/if}
	</a>
{/if}
