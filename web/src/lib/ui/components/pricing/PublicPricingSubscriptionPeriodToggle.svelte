<script lang="ts">
	import type { SubscriptionPeriod } from 'openquok-common';

	import * as Tabs from '$lib/ui/tabs';

	type Props = {
		period: SubscriptionPeriod;
		onPeriodChange: (period: SubscriptionPeriod) => void;
	};

	let { period, onPeriodChange }: Props = $props();

	let tabValue = $state<SubscriptionPeriod>('MONTHLY');

	$effect(() => {
		tabValue = period;
	});

	$effect(() => {
		if (tabValue !== period) {
			onPeriodChange(tabValue);
		}
	});

	const triggerClass =
		'h-auto min-h-0 rounded-full border-0 !border-b-0 bg-transparent px-4 py-1.5 text-xs font-medium capitalize text-base-content/55 hover:text-base-content [&.tab-active]:bg-base-100 [&.tab-active]:text-base-content [&.tab-active]:shadow-none';
</script>

<Tabs.Root bind:value={tabValue} defaultValue="MONTHLY" class="inline-flex">
	<Tabs.List
		class="inline-flex gap-0 rounded-full border border-base-content/10 bg-base-300/80 p-0.5 !border-solid"
		aria-label="Subscription billing period"
	>
		<Tabs.Trigger value="MONTHLY" class={triggerClass}>Monthly</Tabs.Trigger>
		<Tabs.Trigger value="YEARLY" class={triggerClass}>
			<span class="inline-flex items-center gap-1.5">
				Yearly
				<span
					class="rounded-md bg-primary/90 px-1.5 py-0.5 text-[10px] font-semibold normal-case text-primary-content"
				>
					20% Off
				</span>
			</span>
		</Tabs.Trigger>
	</Tabs.List>
</Tabs.Root>