<script lang="ts">
	import Button from '$lib/ui/buttons/Button.svelte';
	import CircularProgressBar from '$lib/ui/circular-progress-bar/CircularProgressBar.svelte';

	type Props = {
		open: boolean;
		loading: boolean;
		errorMessage: string | null;
		progressValue: number;
		queueOnNextSave: boolean;
		onClose: () => void;
	};

	let { open, loading, errorMessage, progressValue, queueOnNextSave, onClose }: Props = $props();
</script>

{#if open}
	<div
		class="fixed inset-0 z-[100] flex items-center justify-center bg-base-content/45 p-4 backdrop-blur-sm"
		role="dialog"
		aria-modal="true"
		aria-labelledby="submit-flow-modal-title"
		aria-busy={loading}
	>
		<div class="w-full max-w-md rounded-xl border border-base-300 bg-base-100 px-8 py-10 text-center shadow-xl">
			{#if loading}
				<div class="flex justify-center">
					<CircularProgressBar value={progressValue} size={108} strokeWidth={8} />
				</div>
				<h2 id="submit-flow-modal-title" class="mt-6 text-lg font-semibold text-base-content">
					{queueOnNextSave ? 'Submitting for review…' : 'Saving your listing…'}
				</h2>
				<p class="mt-2 text-sm text-base-content/70">
					Validating your profile, slug, and showcase post. This can take a moment.
				</p>
			{:else if errorMessage}
				<h2 id="submit-flow-modal-title" class="text-lg font-semibold text-base-content">
					Could not save listing
				</h2>
				<p class="mt-3 text-sm text-base-content/80">{errorMessage}</p>
				<Button type="button" variant="primary" class="mt-6" onclick={onClose}>Back to editor</Button>
			{/if}
		</div>
	</div>
{/if}