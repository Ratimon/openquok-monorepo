<script lang="ts">
	import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';

	import Button from '$lib/ui/buttons/Button.svelte';

	type SpotlightKind = 'top' | 'latest' | 'default';

	type Props = {
		note: LaunchShowcaseNoteViewModel;
		spotlightKind?: SpotlightKind;
		showRatingActions?: boolean;
		isOwner?: boolean;
		onRate?: (rating: 'helpful' | 'somewhat_helpful' | 'not_helpful') => void;
	};

	let {
		note,
		spotlightKind = 'default',
		showRatingActions = false,
		isOwner = false,
		onRate
	}: Props = $props();

	const heading = $derived(
		spotlightKind === 'top'
			? 'Top community note'
			: spotlightKind === 'latest'
				? 'Latest community note'
				: 'Community note'
	);

	const questionText = $derived(note.questionText?.trim() || 'Why is this working?');

	const viewerRatingLabel = $derived(
		note.viewerRating === 'helpful'
			? 'Helpful'
			: note.viewerRating === 'somewhat_helpful'
				? 'Somewhat helpful'
				: note.viewerRating === 'not_helpful'
					? 'Not helpful'
					: null
	);
</script>

<div class="space-y-2 rounded-lg border border-base-300/50 bg-base-100/80 p-3">
	<p class="text-xs font-semibold uppercase tracking-wide text-primary/80">{heading}</p>
	{#if questionText}
		<p class="text-sm font-medium text-base-content">{questionText}</p>
	{/if}
	<p class="text-sm leading-relaxed text-base-content/85 whitespace-pre-wrap">{note.body}</p>
	<p class="text-xs text-base-content/55">
		Score {note.score} · {note.ratingCount} ratings
		{#if note.ratingCount < 2 && spotlightKind === 'latest'}
			· Needs ratings before it can become the top note on the chart
		{/if}
	</p>
	{#if viewerRatingLabel}
		<p class="text-xs text-base-content/60">You rated this note: {viewerRatingLabel}.</p>
	{:else if showRatingActions && !isOwner && onRate}
		<div class="flex flex-wrap gap-1 pt-1">
			<p class="w-full text-xs text-base-content/60">Was this helpful?</p>
			<Button type="button" variant="ghost" size="sm" onclick={() => onRate('helpful')}>
				Helpful
			</Button>
			<Button type="button" variant="ghost" size="sm" onclick={() => onRate('somewhat_helpful')}>
				Somewhat
			</Button>
			<Button type="button" variant="ghost" size="sm" onclick={() => onRate('not_helpful')}>
				Not helpful
			</Button>
		</div>
	{/if}
</div>