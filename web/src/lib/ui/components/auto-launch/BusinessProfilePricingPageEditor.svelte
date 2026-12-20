<script lang="ts">
	import {
		BUSINESS_PROFILE_PRICE_PERIODS,
		BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT,
		type BusinessProfilePricePeriod,
	} from 'openquok-common';

	import {
		newPricingPlanEditorRow,
		type PricingPlanEditorRow,
	} from '$lib/auto-launch/utils/businessProfilePricingPageForm';
	import { businessProfilePricingPlanFieldKey } from '$lib/auto-launch/businessProfileFormValidation';
	import { cn } from '$lib/ui/helpers/common';

	import Button from '$lib/ui/buttons/Button.svelte';
	import ProviderHttpUrlInput from '$lib/ui/components/posts/providers/ProviderHttpUrlInput.svelte';

	type Props = {
		summary: string;
		sourceUrl: string;
		plans: PricingPlanEditorRow[];
		submitting?: boolean;
		onSummaryChange: (value: string) => void;
		onSourceUrlChange: (value: string) => void;
		onPlansChange: (plans: PricingPlanEditorRow[]) => void;
		fieldError?: (fieldKey: string) => string | undefined;
	};

	let {
		summary,
		sourceUrl,
		plans,
		submitting = false,
		onSummaryChange,
		onSourceUrlChange,
		onPlansChange,
		fieldError
	}: Props = $props();

	function planFieldErr(index: number, field: string): string | undefined {
		return fieldError?.(businessProfilePricingPlanFieldKey(index, field));
	}

	function addPlan(): void {
		if (plans.length >= BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT) return;
		onPlansChange([...plans, newPricingPlanEditorRow()]);
	}

	function removePlan(index: number): void {
		onPlansChange(plans.filter((_, i) => i !== index));
	}

	function updatePlan(index: number, patch: Partial<PricingPlanEditorRow>): void {
		onPlansChange(plans.map((row, i) => (i === index ? { ...row, ...patch } : row)));
	}

</script>

<p class="text-sm text-base-content/70">
	Public pricing for your OpenQuok product page. Directory auto-submit still uses the
	<strong class="font-semibold">Pricing type</strong> field on the General tab.
</p>

<div class="mt-4 grid gap-3">
	<label class="form-control gap-1">
		<span class="text-sm font-medium text-base-content">Summary (optional)</span>
		<p class="text-xs text-base-content/60">
			Leave blank to auto-generate from plans and directory pricing type on the public page.
		</p>
		<textarea
			class={cn(
				'textarea textarea-bordered min-h-24 w-full text-sm',
				fieldError?.('profileData.pricing_page.summary') && 'textarea-error'
			)}
			maxlength={4000}
			value={summary}
			disabled={submitting}
			oninput={(e) => onSummaryChange(e.currentTarget.value)}
		></textarea>
		{#if fieldError?.('profileData.pricing_page.summary')}
			<p class="text-xs text-error" role="alert">{fieldError('profileData.pricing_page.summary')}</p>
		{/if}
	</label>

	<label class="form-control gap-1">
		<span class="text-sm font-medium text-base-content">Official pricing URL</span>
		<ProviderHttpUrlInput
			id="business-profile-pricing-source-url"
			class={cn('w-full', fieldError?.('profileData.pricing_page.source_url') && 'input-error')}
			placeholder="https://example.com/pricing"
			value={sourceUrl}
			disabled={submitting}
			oninput={(e) => onSourceUrlChange((e.currentTarget as HTMLInputElement).value)}
		/>
		{#if fieldError?.('profileData.pricing_page.source_url')}
			<p class="text-xs text-error" role="alert">{fieldError('profileData.pricing_page.source_url')}</p>
		{/if}
	</label>
</div>

<div class="mt-6 flex items-center justify-between gap-2">
	<h3 class="text-sm font-semibold text-base-content">Plans</h3>
	<Button
		type="button"
		variant="outline"
		size="sm"
		disabled={submitting || plans.length >= BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT}
		onclick={addPlan}
	>
		Add plan
	</Button>
</div>

{#if plans.length === 0}
	<p class="mt-2 text-sm text-base-content/60">No plans yet. Add at least one row for the pricing table.</p>
{:else}
	<div class="mt-3 flex flex-col gap-4">
		{#each plans as plan, index (index)}
			<div class="rounded-xl border border-base-300/80 bg-base-200/40 p-4">
				<div class="mb-3 flex items-center justify-between gap-2">
					<p class="text-xs font-semibold uppercase tracking-wide text-base-content/55">
						Plan {index + 1}
					</p>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						class="text-error"
						disabled={submitting}
						onclick={() => removePlan(index)}
					>
						Remove
					</Button>
				</div>
				<div class="grid gap-3 sm:grid-cols-2">
					<label class="form-control gap-1 sm:col-span-2">
						<span class="text-sm font-medium">Name</span>
						<input
							class={cn('input input-bordered w-full', planFieldErr(index, 'name') && 'input-error')}
							type="text"
							value={plan.name}
							maxlength={80}
							disabled={submitting}
							aria-invalid={Boolean(planFieldErr(index, 'name'))}
							oninput={(e) => updatePlan(index, { name: e.currentTarget.value })}
						/>
						{#if planFieldErr(index, 'name')}
							<p class="text-xs text-error" role="alert">{planFieldErr(index, 'name')}</p>
						{/if}
					</label>
					<label class="form-control gap-1">
						<span class="text-sm font-medium">Amount</span>
						<input
							class={cn(
								'input input-bordered w-full',
								planFieldErr(index, 'price_amount') && 'input-error'
							)}
							type="text"
							inputmode="decimal"
							placeholder="29"
							value={plan.priceAmount}
							disabled={submitting}
							aria-invalid={Boolean(planFieldErr(index, 'price_amount'))}
							oninput={(e) => updatePlan(index, { priceAmount: e.currentTarget.value })}
						/>
						{#if planFieldErr(index, 'price_amount')}
							<p class="text-xs text-error" role="alert">{planFieldErr(index, 'price_amount')}</p>
						{/if}
					</label>
					<label class="form-control gap-1">
						<span class="text-sm font-medium">Currency</span>
						<input
							class="input input-bordered w-full font-mono text-sm uppercase"
							type="text"
							maxlength={8}
							value={plan.priceCurrency}
							disabled={submitting}
							oninput={(e) => updatePlan(index, { priceCurrency: e.currentTarget.value })}
						/>
					</label>
					<label class="form-control gap-1">
						<span class="text-sm font-medium">Billing period</span>
						<select
							class="select select-bordered w-full"
							value={plan.pricePeriod}
							disabled={submitting}
							onchange={(e) =>
								updatePlan(index, {
									pricePeriod: e.currentTarget.value as BusinessProfilePricePeriod | ''
								})}
						>
							<option value="">Not set</option>
							{#each BUSINESS_PROFILE_PRICE_PERIODS as period (period)}
								<option value={period}>{period}</option>
							{/each}
						</select>
					</label>
					<label class="form-control gap-1">
						<span class="text-sm font-medium">Display price override</span>
						<input
							class="input input-bordered w-full"
							type="text"
							placeholder="$29/mo"
							value={plan.priceDisplay}
							disabled={submitting}
							oninput={(e) => updatePlan(index, { priceDisplay: e.currentTarget.value })}
						/>
					</label>
					<label class="form-control gap-1 sm:col-span-2">
						<span class="text-sm font-medium">Short description</span>
						<input
							class="input input-bordered w-full"
							type="text"
							value={plan.description}
							disabled={submitting}
							oninput={(e) => updatePlan(index, { description: e.currentTarget.value })}
						/>
					</label>
					<label class="form-control gap-1 sm:col-span-2">
						<span class="text-sm font-medium">Features (one per line)</span>
						<textarea
							class="textarea textarea-bordered min-h-20 w-full text-sm"
							value={plan.featuresText}
							disabled={submitting}
							oninput={(e) => updatePlan(index, { featuresText: e.currentTarget.value })}
						></textarea>
					</label>
					<label class="label cursor-pointer justify-start gap-2 sm:col-span-2">
						<input
							type="checkbox"
							class="checkbox checkbox-sm"
							checked={plan.highlighted}
							disabled={submitting}
							onchange={(e) => updatePlan(index, { highlighted: e.currentTarget.checked })}
						/>
						<span class="label-text">Highlight as popular plan</span>
					</label>
				</div>
			</div>
		{/each}
	</div>
{/if}