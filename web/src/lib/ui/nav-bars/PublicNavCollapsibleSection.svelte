<script lang="ts">
	import type { Snippet } from 'svelte';

	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';

	type Props = {
		title: string;
		tabClass?: string;
		whenSelected?: string;
		whenUnselected?: string;
		isActive?: boolean;
		contentClass?: string;
		/** Show a dismiss control on the expanded panel (mobile sidebar). */
		showCloseButton?: boolean;
		children: Snippet;
	};

	let {
		title,
		tabClass = '',
		whenSelected = '',
		whenUnselected = '',
		isActive = false,
		contentClass = '',
		showCloseButton = false,
		children
	}: Props = $props();

	let expanded = $state(false);

	function closePanel() {
		expanded = false;
	}
</script>

<div class="flex w-full flex-col items-center">
	<button
		type="button"
		class="{tabClass} inline-flex cursor-pointer items-center gap-1 border-none bg-transparent {isActive
			? whenSelected
			: whenUnselected}"
		aria-expanded={expanded}
		onclick={() => (expanded = !expanded)}
	>
		{title}
		<span aria-hidden="true">
			<AbstractIcon
				name={icons.ChevronDown.name}
				width="16"
				height="16"
				class="size-4 shrink-0 opacity-70 transition-transform {expanded ? 'rotate-180' : ''}"
				focusable="false"
			/>
		</span>
	</button>
	{#if expanded}
		<div
			class="relative mt-3 w-full max-w-md rounded-xl border border-base-content/10 bg-base-200 p-4 shadow-xl {showCloseButton
				? 'pt-3 pr-10'
				: ''} {contentClass}"
		>
			{#if showCloseButton}
				<button
					type="button"
					class="text-base-content/60 hover:text-base-content hover:bg-base-300/60 absolute top-2 right-2 shrink-0 rounded-md p-1 transition-colors"
					aria-label="Close"
					onclick={closePanel}
				>
					<AbstractIcon name={icons.X2.name} class="size-4" width="16" height="16" focusable="false" />
				</button>
			{/if}
			{@render children()}
		</div>
	{/if}
</div>
