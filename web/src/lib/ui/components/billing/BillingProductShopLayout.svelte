<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { IconName } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import BillingProductShopHero from '$lib/ui/components/billing/BillingProductShopHero.svelte';

	type Props = {
		headingId: string;
		iconName: IconName;
		title: string;
		description: string;
		/** Shown under the header (trial bullets on scheduler). */
		showTrialHero?: boolean;
		allowTrial?: boolean;
		planChooserTitle?: string;
		beforePlanGrid?: Snippet;
		planChooserExtra?: Snippet;
		leadColumn: Snippet;
		planColumn: Snippet;
		planFooter?: Snippet;
	};

	let {
		headingId,
		iconName,
		title,
		description,
		showTrialHero = false,
		allowTrial = false,
		planChooserTitle = 'Choose a plan',
		beforePlanGrid,
		planChooserExtra,
		leadColumn,
		planColumn,
		planFooter
	}: Props = $props();
</script>

<div class="space-y-6" aria-labelledby={headingId}>
	<div class="flex items-start gap-3">
		<AbstractIcon
			name={iconName}
			class="mt-0.5 size-8 shrink-0 text-primary"
			width="32"
			height="32"
		/>
		<div class="min-w-0 space-y-2">
			<h2 id={headingId} class="text-xl font-bold text-base-content">
				{title}
			</h2>
			<p class="text-sm text-base-content/75">
				{description}
			</p>
		</div>
	</div>

	{#if showTrialHero}
		<BillingProductShopHero {allowTrial} />
	{/if}

	<div class="grid gap-8 lg:grid-cols-2 lg:gap-10">
		<div class="flex min-w-0 flex-col gap-6">
			{@render leadColumn()}
		</div>

		<aside class="flex min-w-0 flex-col gap-4">
			{#if beforePlanGrid}
				<div class="w-full">
					{@render beforePlanGrid()}
				</div>
			{/if}

			<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<h3 class="text-lg font-semibold text-base-content">{planChooserTitle}</h3>
				{#if planChooserExtra}
					{@render planChooserExtra()}
				{/if}
			</div>

			{@render planColumn()}

			{#if planFooter}
				{@render planFooter()}
			{/if}
		</aside>
	</div>
</div>