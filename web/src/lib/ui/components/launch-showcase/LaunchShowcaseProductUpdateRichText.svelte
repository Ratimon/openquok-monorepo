<script lang="ts">
	import { prepareLaunchShowcaseProductUpdateRichTextForDisplay } from '$lib/launch-showcase/utils/product-updates/prepareLaunchShowcaseProductUpdateRichText';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		html: string;
		class?: string;
	};

	let { html, class: className = '' }: Props = $props();

	const renderedHtml = $derived(prepareLaunchShowcaseProductUpdateRichTextForDisplay(html));
</script>

<div
	class={cn(
		'select-text [&_p]:m-0 [&_p+p]:mt-3 [&_strong]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5',
		className
	)}
>
	{@html renderedHtml}
</div>