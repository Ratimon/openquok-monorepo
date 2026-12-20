<script lang="ts">
	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { cn } from '$lib/ui/helpers/common';

	import { getEmblaContext } from './carouselContext';

	type Props = {
		class?: string;
	};

	let { class: className }: Props = $props();

	const emblaCtx = getEmblaContext('<Carousel.Next/>');
	const loop = $derived(Boolean(emblaCtx.options.loop));
	const disabled = $derived(!loop && !emblaCtx.canScrollNext);
</script>

<Button
	type="button"
	variant="outline"
	size="icon"
	class={cn(
		'absolute top-1/2 -right-4 size-10 -translate-y-1/2 rounded-full sm:-right-10 sm:size-11',
		className
	)}
	{disabled}
	aria-label="Next slide"
	onclick={() => emblaCtx.scrollNext()}
>
	<AbstractIcon name={icons.ChevronRight.name} width="20" height="20" aria-hidden="true" />
</Button>