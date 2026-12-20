<script lang="ts">
	import { icons } from '$data/icons';
	import { getRootPathAccount } from '$lib/area-protected';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { route, url } from '$lib/utils/path';

	type Props = {
		title?: string;
		description?: string;
	};

	let {
		title = 'Social scheduler requires a plan',
		description = 'Start a free trial or choose a plan to schedule posts, publish from the calendar, and run directory auto-submit from your browser.'
	}: Props = $props();

	const billingHref = url(route(`${getRootPathAccount()}/billing`));
</script>

<div
	class="flex min-h-[min(70vh,520px)] flex-col items-center justify-center gap-4 rounded-xl border border-base-300 bg-base-100 px-6 py-12 text-center"
>
	<AbstractIcon name={icons.Lock.name} class="size-10 text-base-content/50" width="40" height="40" />
	<h2 class="text-lg font-semibold text-base-content">{title}</h2>
	<p class="max-w-md text-sm text-base-content/70">{description}</p>
	<Button href={billingHref} variant="primary">View plans</Button>
</div>