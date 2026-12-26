<script lang="ts">
	import { icons } from '$data/icons';
	import {
		ACCOUNT_BILLING_TAB_LAUNCH,
		accountBillingTabHref
	} from '$lib/billing/constants/accountBillingTabs';
	import { schedulerBillingSubscribePathSegment } from '$lib/billing/utils/subscriptionFeatureLocks';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { route, url } from '$lib/utils/path';

	type Props = {
		title?: string;
		description?: string;
	};

	let {
		title = 'Scheduler & auto-submit require a plan',
		description = 'Start a free trial or choose a plan to schedule posts, publish from the calendar, and run directory auto-submit from your browser.'
	}: Props = $props();

	const billingHref = url(route(schedulerBillingSubscribePathSegment()));
	const launchesHref = url(accountBillingTabHref(ACCOUNT_BILLING_TAB_LAUNCH));
</script>

<div
	class="flex min-h-[min(70vh,520px)] flex-col items-center justify-center gap-4 rounded-xl border border-base-300 bg-base-100 px-6 py-12 text-center"
>
	<AbstractIcon name={icons.Lock.name} class="size-10 text-base-content/50" width="40" height="40" />
	<h2 class="text-lg font-semibold text-base-content">{title}</h2>
	<p class="max-w-md text-sm text-base-content/70">{description}</p>
	<div class="flex flex-wrap items-center justify-center gap-2">
		<Button href={billingHref} variant="primary">View plans</Button>
		<Button href={launchesHref} variant="outline">See launch plans</Button>
	</div>
</div>