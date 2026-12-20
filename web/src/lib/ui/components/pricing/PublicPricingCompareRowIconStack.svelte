<script lang="ts">
	import type { IconName } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';

	type IconStackSize = 'compact' | 'prominent';

	type Props = {
		icons: readonly IconName[];
		size?: IconStackSize;
		overlap?: boolean;
		class?: string;
	};

	let {
		icons: iconNames,
		size = 'compact',
		overlap = true,
		class: className = ''
	}: Props = $props();

	const prominent = $derived(size === 'prominent');
</script>

<div
	class={[
		'flex shrink-0 flex-wrap',
		overlap
			? [prominent ? '-space-x-2 gap-y-1' : '-space-x-1.5', 'justify-center']
			: 'gap-1.5 justify-start',
		className
	]}
	aria-hidden="true"
>
	{#each iconNames as iconName, i (`${iconName}-${i}`)}
		<span
			class={[
				'relative grid place-items-center rounded-full border border-base-200 bg-base-100 shadow-sm ring-1 ring-base-content/5',
				prominent ? 'size-9 sm:size-10' : 'size-7'
			]}
			style="z-index: {iconNames.length - i}"
		>
			<AbstractIcon
				name={iconName}
				class={prominent ? 'size-[1.125rem] sm:size-5' : 'size-3.5'}
				width={prominent ? 20 : 14}
				height={prominent ? 20 : 14}
				focusable="false"
			/>
		</span>
	{/each}
</div>