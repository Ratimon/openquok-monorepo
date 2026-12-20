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

	const emblaCtx = getEmblaContext('<Carousel.Previous/>');
	const loop = $derived(Boolean(emblaCtx.options.loop));
	const disabled = $derived(!loop && !emblaCtx.canScrollPrev);
</script>

<Button
	type="button"
	variant="outline"
	size="icon"
	class={cn(
		'absolute top-1/2 -left-4 size-10 -translate-y-1/2 rounded-full sm:-left-10 sm:size-11',
		className
	)}
	{disabled}
	aria-label="Previous slide"
	onclick={() => emblaCtx.scrollPrev()}
>
	<AbstractIcon name={icons.ChevronLeft.name} width="20" height="20" aria-hidden="true" />
</Button>