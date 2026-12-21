<script lang="ts">
	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		/** Stars 1..value render as filled. */
		value: number;
		interactive?: boolean;
		disabled?: boolean;
		starSize?: number;
		ariaLabel?: string;
		filledClass?: string;
		emptyClass?: string;
		onSelect?: (rating: number) => void;
		onHover?: (rating: number | null) => void;
	};

	const props: Props = $props();

	const clamped = $derived(
		Math.min(5, Math.max(0, Number.isFinite(props.value) ? props.value : 0))
	);

	const filledClass = $derived(props.filledClass ?? 'text-warning');
	const emptyClass = $derived(props.emptyClass ?? 'text-base-content/30');
	const starSize = $derived(props.starSize ?? 18);
</script>

<div
	class="flex items-center gap-0.5"
	role={props.interactive ? 'group' : undefined}
	aria-label={props.interactive ? (props.ariaLabel ?? 'Rate this item') : undefined}
	onpointerleave={props.interactive ? () => props.onHover?.(null) : undefined}
>
	{#each [1, 2, 3, 4, 5] as star (star)}
		{#if props.interactive}
			<button
				type="button"
				class={cn(
					'inline-flex items-center justify-center rounded-md p-0.5 transition-colors',
					'hover:bg-base-content/10',
					'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-warning',
					props.disabled && 'pointer-events-none opacity-50'
				)}
				disabled={props.disabled}
				aria-label={`Rate ${star} stars`}
				onpointerenter={() => props.onHover?.(star)}
				onfocus={() => props.onHover?.(star)}
				onblur={() => props.onHover?.(null)}
				onclick={() => props.onSelect?.(star)}
			>
				<AbstractIcon
					name={icons.Star.name}
					width={String(starSize)}
					height={String(starSize)}
					class={cn('shrink-0', star <= clamped ? filledClass : emptyClass)}
				/>
			</button>
		{:else}
			<AbstractIcon
				name={icons.Star.name}
				width={String(starSize)}
				height={String(starSize)}
				class={cn('shrink-0', star <= clamped ? filledClass : emptyClass)}
				aria-hidden="true"
			/>
		{/if}
	{/each}
</div>