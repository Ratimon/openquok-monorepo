<script lang="ts">
	import type { LaunchShowcaseProductPublicProfileViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import {
		formatLaunchProductPlanPrice,
		resolveLaunchProductPricingSummary
	} from '$lib/launch-showcase/utils/product/launchProductPricingPage';

	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';

	type Props = {
		productName: string;
		profile: LaunchShowcaseProductPublicProfileViewModel;
	};

	let { productName, profile }: Props = $props();

	const pricingPage = $derived(profile.pricingPage);
	const plans = $derived(pricingPage?.plans ?? []);
	const summary = $derived(resolveLaunchProductPricingSummary(productName, profile));
</script>

{#if summary}
	<p class="mt-4 text-sm leading-relaxed text-base-content/85">
		{summary}
		{#if pricingPage?.sourceUrl && !summary.includes(pricingPage.sourceUrl.replace(/^https?:\/\//i, ''))}
			{' '}
			<ExternalLink href={pricingPage.sourceUrl} class="link link-primary font-medium" trusted>
				View pricing
			</ExternalLink>
		{/if}
	</p>
{/if}

{#if plans.length > 0}
	<div class="mt-6 overflow-x-auto rounded-xl border border-base-300/80">
		<table class="table table-zebra table-sm w-full min-w-[32rem]">
			<thead>
				<tr class="text-xs uppercase tracking-wide text-base-content/55">
					<th class="bg-base-200/80">Plan</th>
					<th class="bg-base-200/80">Price</th>
					<th class="bg-base-200/80">What&apos;s included</th>
				</tr>
			</thead>
			<tbody>
				{#each plans as plan (plan.name + plan.sortOrder)}
					<tr class={plan.highlighted ? 'bg-primary/5' : ''}>
						<td class="align-top font-medium text-base-content">
							{plan.name}
							{#if plan.highlighted}
								<span class="badge badge-primary badge-xs ml-1">Popular</span>
							{/if}
							{#if plan.description?.trim()}
								<p class="mt-1 text-xs font-normal text-base-content/65">{plan.description}</p>
							{/if}
						</td>
						<td class="align-top whitespace-nowrap font-semibold text-base-content">
							{formatLaunchProductPlanPrice(plan)}
						</td>
						<td class="align-top text-sm text-base-content/75">
							{#if plan.features.length > 0}
								<ul class="list-inside list-disc space-y-0.5">
									{#each plan.features as feature (feature)}
										<li>{feature}</li>
									{/each}
								</ul>
							{:else}
								<span class="text-base-content/45">—</span>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else if !summary}
	<p class="mt-4 text-sm text-base-content/65">No public pricing details published yet.</p>
{/if}