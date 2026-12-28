<script lang="ts">
	import { SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL } from '$lib/launch-showcase/utils/submit/submitLaunchWizardCopy';
	import Button from '$lib/ui/buttons/Button.svelte';

	type Props = {
		step: number;
		totalSteps: number;
		saveDraftDisabled: boolean;
		saveDraftDisabledTitle?: string;
		submitPrimaryActionLabel: string;
		submitForReviewDisabled: boolean;
		submitForReviewTitle?: string;
		onBack: () => void;
		onSaveDraft: () => void;
		onNext: () => void;
		onSubmitForReview: () => void;
	};

	let {
		step,
		totalSteps,
		saveDraftDisabled,
		saveDraftDisabledTitle,
		submitPrimaryActionLabel,
		submitForReviewDisabled,
		submitForReviewTitle,
		onBack,
		onSaveDraft,
		onNext,
		onSubmitForReview
	}: Props = $props();
</script>

<div class="flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-4">
	<Button type="button" variant="ghost" disabled={step <= 1} onclick={onBack}>Back</Button>
	<div class="flex flex-wrap gap-2">
		<Button
			type="button"
			variant="outline"
			disabled={saveDraftDisabled}
			title={saveDraftDisabledTitle}
			onclick={onSaveDraft}
		>
			{SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL}
		</Button>
		{#if step < totalSteps}
			<Button type="button" variant="primary" onclick={onNext}>Next</Button>
		{:else}
			<Button
				type="button"
				variant="primary"
				disabled={submitForReviewDisabled}
				title={submitForReviewTitle}
				onclick={onSubmitForReview}
			>
				{submitPrimaryActionLabel}
			</Button>
		{/if}
	</div>
</div>