<script lang="ts">
	import { onMount } from 'svelte';

	import { page } from '$app/state';

	import { icons } from '$data/icons';
	import { prepareBlogRichTextForDisplay } from '$lib/blogs/utils';
	import { rewriteHtmlHostedMarketingHrefs } from '$lib/utils/hostedMarketingHref';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import * as Collapsible from '$lib/ui/collapsible/index.js';

	type Props = {
		title: string;
		description: string;
		/** Initial expanded state (first item on the product FAQ). */
		startOpen?: boolean;
	};

	let { title, description, startOpen = false }: Props = $props();

	let open = $state(false);

	onMount(() => {
		if (startOpen) open = true;
	});

	const htmlDescription = $derived(
		rewriteHtmlHostedMarketingHrefs(
			prepareBlogRichTextForDisplay(description),
			page.url.origin
		)
	);
</script>

<Collapsible.Root
	class="rounded-lg border border-base-300 bg-base-100"
	{open}
	onOpenChange={(next) => {
		open = next;
	}}
>
	<Collapsible.Trigger
		type="button"
		class="flex w-full cursor-pointer items-center gap-3 p-4 text-left text-base font-semibold text-base-content sm:p-5 sm:text-lg"
	>
		<span class="min-w-0 flex-1">{title}</span>
		<span class="flex h-8 w-8 shrink-0 items-center justify-center" aria-hidden="true">
			<AbstractIcon
				name={open ? icons.Minus.name : icons.Plus.name}
				width={open ? '32' : '24'}
				height={open ? '32' : '24'}
			/>
		</span>
	</Collapsible.Trigger>
	<Collapsible.Content class="border-t border-base-300/70 px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
		<div
			class="max-w-prose text-sm leading-relaxed text-base-content/80 select-text sm:text-base [&_p]:m-0 [&_p+p]:mt-3 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:opacity-90"
		>
			{@html htmlDescription}
		</div>
	</Collapsible.Content>
</Collapsible.Root>