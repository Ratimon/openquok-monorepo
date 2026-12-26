<script lang="ts">
	import type { PublicPricingCadence } from '$lib/billing/constants/publicPricingCadence';

	import * as Tabs from '$lib/ui/tabs';

	type Props = {
		cadence: PublicPricingCadence;
		onCadenceChange: (cadence: PublicPricingCadence) => void;
		/** When true, monthly/yearly are disabled and cadence is forced to One-time. */
		lockOneTime?: boolean;
		/** When true, one-time launch deals are hidden (Social Scheduler / Auto Submit tabs). */
		disableOneTimeDeals?: boolean;
	};

	let {
		cadence,
		onCadenceChange,
		lockOneTime = false,
		disableOneTimeDeals = false
	}: Props = $props();

	let tabValue = $state<PublicPricingCadence>('MONTHLY');

	$effect(() => {
		if (lockOneTime) {
			tabValue = 'ONE_TIME';
			return;
		}
		if (disableOneTimeDeals && cadence === 'ONE_TIME') {
			tabValue = 'MONTHLY';
			return;
		}
		tabValue = cadence;
	});

	$effect(() => {
		if (lockOneTime) {
			if (cadence !== 'ONE_TIME') {
				onCadenceChange('ONE_TIME');
			}
			return;
		}
		if (disableOneTimeDeals && cadence === 'ONE_TIME') {
			onCadenceChange('MONTHLY');
			return;
		}
		if (tabValue !== cadence) {
			onCadenceChange(tabValue);
		}
	});

	const triggerClass =
		'h-auto min-h-0 rounded-full border-0 !border-b-0 bg-transparent px-5 py-2 text-sm font-medium capitalize text-base-content/55 hover:text-base-content [&.tab-active]:bg-base-100 [&.tab-active]:text-base-content [&.tab-active]:shadow-none';
</script>

<Tabs.Root
	bind:value={tabValue}
	defaultValue="ALL"
	class="inline-flex"
>
	<Tabs.List
		class="inline-flex flex-wrap justify-center gap-0 rounded-full border border-base-content/15 bg-base-300 p-1 !border-solid"
	>
		<Tabs.Trigger value="ALL" class={triggerClass} disabled={lockOneTime}>
			All
		</Tabs.Trigger>
		<Tabs.Trigger value="MONTHLY" class={triggerClass} disabled={lockOneTime}>
			Monthly
		</Tabs.Trigger>
		<Tabs.Trigger value="YEARLY" class={triggerClass} disabled={lockOneTime}>
			<span class="inline-flex items-center gap-2">
				Yearly
				<span
					class="rounded-md bg-primary px-2 py-0.5 text-xs font-semibold normal-case text-primary-content"
				>
					20% Off
				</span>
			</span>
		</Tabs.Trigger>
		<Tabs.Trigger
			value="ONE_TIME"
			class="{triggerClass} disabled:pointer-events-none disabled:opacity-40"
			disabled={disableOneTimeDeals}
		>
			<span class="inline-flex items-center gap-2">
				One-time
				<span
					class="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold normal-case text-secondary-content"
				>
					Launch deals
				</span>
			</span>
		</Tabs.Trigger>
	</Tabs.List>
</Tabs.Root>