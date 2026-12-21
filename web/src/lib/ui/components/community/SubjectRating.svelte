<script lang="ts">
	import StarRatingRow from './StarRatingRow.svelte';
	import StarRatingSummary from './StarRatingSummary.svelte';

	type MutationResult = { ok: true } | { ok: false; error: string };

	type Props = {
		subjectId: string;
		averageRating: number;
		ratingsCount: number;
		isLoggedIn?: boolean;
		communityEnabled?: boolean;
		submitRating: (subjectId: string, rating: number) => Promise<MutationResult>;
		submitting?: boolean;
		onSignInRequired?: () => void;
		onUpgradeRequired?: () => void;
		signInHint?: string;
		upgradeHint?: string;
	};

	let {
		subjectId,
		averageRating,
		ratingsCount,
		isLoggedIn = false,
		communityEnabled = true,
		submitRating,
		submitting = false,
		onSignInRequired,
		onUpgradeRequired,
		signInHint = 'Sign in with community access to leave a star rating.',
		upgradeHint = 'Upgrade to leave a star rating on listings.'
	}: Props = $props();

	let hoverRating = $state<number | null>(null);

	const displayHighlight = $derived(hoverRating ?? Math.round(averageRating));

	async function handleRate(value: number) {
		if (!isLoggedIn) {
			onSignInRequired?.();
			return;
		}
		if (!communityEnabled) {
			onUpgradeRequired?.();
			return;
		}
		await submitRating(subjectId, value);
	}
</script>

<div class="space-y-2">
	<StarRatingSummary {averageRating} {ratingsCount} />
	<StarRatingRow
		value={displayHighlight}
		interactive
		disabled={submitting}
		emptyClass="text-base-content/30"
		filledClass="text-warning"
		onHover={(star) => (hoverRating = star)}
		onSelect={(star) => void handleRate(star)}
	/>
	{#if !isLoggedIn}
		<p class="text-xs text-base-content/60">{signInHint}</p>
	{:else if !communityEnabled}
		<p class="text-xs text-base-content/60">{upgradeHint}</p>
	{/if}
</div>