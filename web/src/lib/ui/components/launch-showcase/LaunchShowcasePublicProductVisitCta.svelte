<script lang="ts">
	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		href: string;
		websiteFollow?: boolean;
		class?: string;
	};

	let { href, websiteFollow, class: className = '' }: Props = $props();
</script>

<ExternalLink
	{href}
	trusted={websiteFollow}
	follow={websiteFollow}
	class={cn(
		'btn btn-primary min-h-11 shrink-0 gap-1.5 px-5 sm:min-h-12',
		className
	)}
>
	Visit website
	<AbstractIcon name={icons.ArrowRight.name} width="16" height="16" aria-hidden="true" />
</ExternalLink>