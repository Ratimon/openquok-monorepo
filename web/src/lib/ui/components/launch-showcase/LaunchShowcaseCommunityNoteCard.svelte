<script lang="ts">
	import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { launchShowcaseCommunityNotePostedByLine } from '$lib/launch-showcase/utils/community/launchShowcaseCommunityNoteAuthorLabel';

	import Button from '$lib/ui/buttons/Button.svelte';

	type SpotlightKind = 'top' | 'latest' | 'default';

	type Props = {
		note: LaunchShowcaseNoteViewModel;
		spotlightKind?: SpotlightKind;
		showRatingActions?: boolean;
		isOwner?: boolean;
		/** Shown when rating buttons are hidden (e.g. own note, listing owner). */
		rateBlockedReason?: string | null;
		onRate?: (rating: 'helpful' | 'somewhat_helpful' | 'not_helpful') => void;
	};

	let {
		note,
		spotlightKind = 'default',
		showRatingActions = false,
		isOwner = false,
		rateBlockedReason = null,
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

	const postedByLine = $derived(launchShowcaseCommunityNotePostedByLine(note.author));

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
	<div class="flex items-start justify-between gap-3">
		<p class="text-xs font-semibold uppercase tracking-wide text-primary/80">{heading}</p>
		<p class="max-w-[55%] shrink-0 text-right text-xs leading-snug text-base-content/60">
			{postedByLine}
		</p>
	</div>
	{#if questionText}
		<p class="text-base font-semibold leading-snug text-base-content sm:text-lg">{questionText}</p>
	{/if}
	<p class="text-base leading-relaxed text-base-content whitespace-pre-wrap sm:text-lg">{note.body}</p>
	<p class="text-xs text-base-content/55">
		Score {note.score} · {note.ratingCount} ratings
		{#if note.ratingCount < 2 && spotlightKind === 'latest'}
			· Needs ratings before it can become the top note on the chart
		{/if}
	</p>
	{#if viewerRatingLabel}
		<p class="text-xs text-base-content/60">You rated this note: {viewerRatingLabel}.</p>
	{:else if rateBlockedReason?.trim()}
		<p class="text-xs text-base-content/60">{rateBlockedReason.trim()}</p>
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