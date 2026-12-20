<script lang="ts">
	import type { Snippet } from 'svelte';

	import HighlightedText from '$lib/ui/texts/HighlightedText.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		children?: Snippet;
		class?: string;
		delay?: number;
		triggerOnView?: boolean;
	};

	let { children, class: className, delay = 0, triggerOnView = true }: Props = $props();
</script>

<HighlightedText
	class={cn('-rotate-1 rounded-md', className)}
	backgroundClass="landing-hero-highlight-bg bg-neutral"
	textClass="landing-hero-highlight-label text-neutral-content px-2 py-0.5 sm:px-3 sm:py-1"
	{delay}
	{triggerOnView}
>
	{@render children?.()}
</HighlightedText>

<style>
	/** Forest (dark): white chip on marketing heroes. Light / lemonade use `neutral` utilities above. */
	:global(html[data-theme='forest'] .landing-hero-highlight-bg) {
		background-color: #fff !important;
	}
	:global(html[data-theme='forest'] .landing-hero-highlight-label) {
		color: #000 !important;
	}
</style>
