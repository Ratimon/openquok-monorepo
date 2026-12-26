<script lang="ts">
	import type { AccountBillingTab } from '$lib/billing/constants/accountBillingTabs';

	import * as Tabs from '$lib/ui/tabs';

	type TabOption = {
		value: AccountBillingTab;
		title: string;
		subtitle?: string;
	};

	type Props = {
		value: AccountBillingTab;
		onChange: (tab: AccountBillingTab) => void;
		ariaLabel?: string;
		/** When true, tabs align to the start (plan column) instead of centered. */
		alignStart?: boolean;
	};

	const TAB_OPTIONS: TabOption[] = [
		{
			value: 'social',
			title: 'Scheduler & auto-submit',
			subtitle: 'Calendar, publish & directory'
		},
		{ value: 'launch', title: 'One-time launch', subtitle: 'Standard & Premium' },
		{ value: 'credits', title: 'Credits', subtitle: '1 & 200 packs' }
	];

	let { value, onChange, ariaLabel = 'Billing product area', alignStart = false }: Props = $props();

	let tabValue = $state<AccountBillingTab>('social');

	$effect(() => {
		tabValue = value;
	});

	$effect(() => {
		if (tabValue !== value) {
			onChange(tabValue);
		}
	});

	const triggerClass =
		'h-auto min-h-0 shrink-0 rounded-full border-0 !border-b-0 bg-transparent px-3 py-2 text-sm font-medium text-base-content/55 hover:text-base-content sm:px-4 [&.tab-active]:bg-base-100 [&.tab-active]:text-base-content [&.tab-active]:shadow-none';
</script>

<div
	class="flex w-full {alignStart ? 'justify-start' : 'justify-center max-lg:justify-stretch'}"
	role="group"
	aria-label={ariaLabel}
>
	<Tabs.Root
		bind:value={tabValue}
		defaultValue="social"
		class="inline-flex max-w-full w-full {alignStart ? 'lg:max-w-none' : ''}"
	>
		<Tabs.List
			class="inline-flex max-w-full flex-nowrap gap-0 overflow-x-auto rounded-full border border-base-content/15 bg-base-300 p-1 !border-solid [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:justify-center [&::-webkit-scrollbar]:hidden"
		>
			{#each TAB_OPTIONS as option (option.value)}
				<Tabs.Trigger value={option.value} class={triggerClass}>
					<span class="flex flex-col items-center gap-0.5 text-center leading-tight">
						<span class="whitespace-nowrap">{option.title}</span>
						{#if option.subtitle}
							<span
								class="text-[0.6875rem] font-normal normal-case tracking-normal text-base-content/45 sm:text-xs"
							>
								{option.subtitle}
							</span>
						{/if}
					</span>
				</Tabs.Trigger>
			{/each}
		</Tabs.List>
	</Tabs.Root>
</div>