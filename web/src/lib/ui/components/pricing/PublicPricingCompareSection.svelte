<script lang="ts">
	import type {
		PublicPricingCompareRowViewModel,
		PublicPricingCompareSectionViewModel,
		PublicPricingPlanCardViewModel
	} from '$lib/billing/GetPublicPricing.presenter.svelte';
	import type { SubscriptionPeriod } from 'openquok-common';

	import { icons } from '$data/icons';
	import { publicPricingCompareSectionFragmentId } from '$lib/billing/constants/publicPricingCompareSections';
	import type { PublicPricingCompareSectionTheme } from '$lib/billing/constants/publicPricingCompareSectionTheme';
	import { publicPricingCompareSectionTheme } from '$lib/billing/constants/publicPricingCompareSectionTheme';
	import { url } from '$lib/utils/path';
	import { cn } from '$lib/ui/helpers/common';
	import { landingHeroTheme } from '$lib/ui/templates/landing-page/landingHeroTheme';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import PublicPricingCompareRowIconStack from '$lib/ui/components/pricing/PublicPricingCompareRowIconStack.svelte';
	import PublicPricingCadenceToggle from '$lib/ui/components/pricing/PublicPricingCadenceToggle.svelte';
	import type { PublicPricingCadence } from '$lib/billing/constants/publicPricingCadence';
	import Button from '$lib/ui/buttons/Button.svelte';
	import FeaturesSectionHeader from '$lib/ui/templates/feature-grid/FeaturesSectionHeader.svelte';
	import * as Table from '$lib/ui/table';
	import * as Tooltip from '$lib/ui/tooltip';

	type Props = {
		plans: PublicPricingPlanCardViewModel[];
		compareSections: PublicPricingCompareSectionViewModel[];
		pricingKind: 'subscription' | 'launch';
		cadence: PublicPricingCadence;
		period: SubscriptionPeriod;
		onPeriodChange: (period: SubscriptionPeriod) => void;
		onCadenceChange: (cadence: PublicPricingCadence) => void;
		lockLaunchCadence?: boolean;
		disableOneTimeDeals?: boolean;
		ctaHref: string;
		showCadenceToggle?: boolean;
		sectionTitle?: string;
		compareSectionId?: string;
		class?: string;
	};

	let {
		plans,
		compareSections,
		pricingKind,
		cadence,
		period,
		onPeriodChange,
		onCadenceChange,
		lockLaunchCadence = false,
		disableOneTimeDeals = false,
		ctaHref,
		showCadenceToggle = true,
		sectionTitle = 'Compare plans and find the best fit',
		compareSectionId = 'pricing-compare',
		class: className = ''
	}: Props = $props();

	const headingId = $derived(`${compareSectionId}-heading`);
	const planColumnCount = $derived(plans.length + 1);
	const isLaunchPricing = $derived(pricingKind === 'launch');
</script>

<section
	id={compareSectionId}
	class={cn('mt-24 scroll-mt-24', className)}
	aria-labelledby={headingId}
>
	<FeaturesSectionHeader
		heroTheme={landingHeroTheme}
		{headingId}
		subtitle="Compare"
		title={sectionTitle}
		description="Line up limits and features side by side, then pick the tier that matches how you and your team work."
	/>

	<div class="mt-10 overflow-x-auto">
		<Table.Root class="min-w-[56rem] border-separate border-spacing-x-2 border-spacing-y-2">
			<Table.Header>
				<Table.Row class="border-0 hover:bg-transparent">
					<Table.Head class="w-[18rem] min-w-[18rem] align-bottom border-0 bg-transparent p-3">
						<div class="text-lg font-bold">Plans</div>
						<p class="mt-1 text-sm font-normal text-base-content/60">
							{isLaunchPricing ? 'One-time launch SKUs' : 'Save with yearly billing'}
						</p>
						{#if showCadenceToggle}
							<div class="mt-4 w-max">
								<PublicPricingCadenceToggle
									{cadence}
									onCadenceChange={onCadenceChange}
									lockOneTime={lockLaunchCadence}
									{disableOneTimeDeals}
								/>
							</div>
						{/if}
					</Table.Head>
					{#each plans as plan (plan.planKey)}
						{@const featured = plan.isFeatured}
						<Table.Head
							class={cn(
								'min-w-[10rem] rounded-2xl border-0 p-4 align-top',
								featured ? 'bg-primary text-primary-content' : 'bg-base-200 text-base-content'
							)}
						>
							<div class="flex items-start justify-between gap-2">
								<span class="text-lg font-semibold">{plan.name}</span>
								{#if featured}
									<span class="rounded-full bg-primary-content/20 px-2 py-0.5 text-xs font-semibold">
										Popular
									</span>
								{/if}
							</div>
							<div class="mt-3 flex items-end gap-1">
								<span class="text-3xl font-bold tabular-nums">${plan.displayPrice}</span>
								<span class={cn('pb-0.5 text-xs', featured ? 'text-primary-content/80' : 'text-base-content/60')}>
									{plan.periodLabel}
								</span>
							</div>
							<Button
								href={url(ctaHref)}
								variant={featured ? 'ghost' : 'outline'}
								class={cn(
									'mt-4 w-full !rounded-full text-sm',
									featured &&
										'!border-transparent !bg-primary-content !text-primary hover:!bg-primary-content/90'
								)}
							>
								Get started
							</Button>
							{#if plan.compareFootnote}
								<p class={cn('mt-2 text-xs', featured ? 'text-primary-content/80' : 'text-warning')}>
									{plan.compareFootnote}
								</p>
							{/if}
						</Table.Head>
					{/each}
				</Table.Row>
			</Table.Header>
			<Table.Body>
				<Tooltip.Provider delayDuration={200}>
					{#each compareSections as section, sectionIndex (section.id)}
						{@const theme = publicPricingCompareSectionTheme(section.id)}
						<Table.Row
							id={publicPricingCompareSectionFragmentId(section.id)}
							class="scroll-mt-28 border-0 hover:bg-transparent"
						>
							<Table.Cell
								colspan={planColumnCount}
								class={cn(
									'rounded-r-xl border-0 border-y-0 py-3 pl-3 pr-4 align-middle',
									theme.headerCellClass,
									sectionIndex > 0 ? 'pt-8' : 'pt-4'
								)}
							>
								<div class="flex items-center gap-2.5">
									<AbstractIcon
										name={theme.icon}
										class={cn('size-5 shrink-0', theme.headerIconClass)}
										width="20"
										height="20"
										aria-hidden="true"
									/>
									<span
										class={cn(
											'text-xs font-bold tracking-[0.14em] uppercase',
											theme.headerTitleClass
										)}
									>
										{section.title}
									</span>
								</div>
							</Table.Cell>
						</Table.Row>
						{#each section.rows as row (row.id)}
							{@render compareFeatureRow(row, theme)}
						{/each}
					{/each}
				</Tooltip.Provider>
			</Table.Body>
		</Table.Root>
	</div>
</section>

{#snippet compareFeatureRow(row: PublicPricingCompareRowViewModel, theme: PublicPricingCompareSectionTheme)}
	<Table.Row class="border-0 hover:bg-transparent">
		<Table.Cell
			class={cn(
				'rounded-r-xl border-y-0 border-r-0 p-4 align-middle font-medium',
				theme.labelCellClass
			)}
		>
			<div class="flex items-center gap-2.5">
				{#if row.labelIcons?.length}
					<PublicPricingCompareRowIconStack icons={row.labelIcons} />
				{/if}
				<div class="flex min-w-0 items-center gap-1.5">
				<span>{row.label}</span>
				{#if row.tooltip}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props: triggerProps })}
								{@const { class: tipClass, ...tipRest } = triggerProps}
								<span
									{...tipRest}
									class={`inline-flex shrink-0 ${String(tipClass ?? '')} cursor-help text-base-content/50`}
									aria-label="More info"
								>
									<AbstractIcon
										name={icons.Info.name}
										class="size-4"
										width="16"
										height="16"
									/>
								</span>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content side="top" sideOffset={8} class="max-w-sm whitespace-pre-line">
							{row.tooltip}
						</Tooltip.Content>
					</Tooltip.Root>
				{/if}
				</div>
			</div>
		</Table.Cell>
		{#each plans as plan (plan.planKey)}
			{@const featured = plan.isFeatured}
			{@const cell = row.cells[plan.planKey] ?? { kind: 'excluded' as const }}
			<Table.Cell
				class={cn(
					'rounded-xl border-0 p-4 text-center align-middle',
					featured ? 'bg-primary/15 font-medium' : cn('bg-base-200/50', theme.planCellClass)
				)}
			>
				{#if cell.kind === 'text'}
					<span class="tabular-nums">{cell.text}</span>
				{:else if cell.kind === 'included'}
					<span class="mx-auto inline-flex" aria-label="Included">
						<AbstractIcon
							name={icons.CircleCheck.name}
							class="size-5 text-success"
							width="20"
							height="20"
						/>
					</span>
				{:else}
					<span class="mx-auto inline-flex" aria-label="Not included">
						<AbstractIcon
							name={icons.CircleX.name}
							class="size-5 text-error"
							width="20"
							height="20"
						/>
					</span>
				{/if}
			</Table.Cell>
		{/each}
	</Table.Row>
{/snippet}