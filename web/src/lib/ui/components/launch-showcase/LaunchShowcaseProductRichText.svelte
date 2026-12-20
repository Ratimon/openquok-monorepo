<script lang="ts">
	import { page } from '$app/state';

	import { prepareLinkDirectoryRichTextForDisplay } from '$lib/link-directory/utils/content/linkDirectoryRichText';
	import { cn } from '$lib/ui/helpers/common';
	import { rewriteHtmlHostedMarketingHrefs } from '$lib/utils/hostedMarketingHref';

	type Props = {
		html: string;
		class?: string;
	};

	let { html, class: className = '' }: Props = $props();

	const renderedHtml = $derived(
		rewriteHtmlHostedMarketingHrefs(
			prepareLinkDirectoryRichTextForDisplay(html),
			page.url.origin
		)
	);
</script>

<div
	class={cn(
		'select-text [&_p]:m-0 [&_p+p]:mt-3 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:opacity-90',
		className
	)}
>
	{@html renderedHtml}
</div>