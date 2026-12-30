<script lang="ts">
	import { icons } from '$data/icons';

	import type { LaunchShowcaseChartRowViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import {
		formatSocialChartCount,
		formatSocialChartRankDelta
	} from '$lib/launch-showcase/utils/format/formatSocialChartMetric';
	import { buildLaunchShowcaseLeadPostPreview } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { route } from '$lib/utils/path';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	import PublicSocialChartCommunityPanel from '$lib/ui/templates/launch-showcase/PublicSocialChartCommunityPanel.svelte';

	type Props = {
		row: LaunchShowcaseChartRowViewModel;
		variant?: 'podium' | 'table';
		isLoggedIn?: boolean;
		workspaceOrganizationId?: string | null;
	};

	let {
		row,
		variant = 'table',
		isLoggedIn = false,
		workspaceOrganizationId = null
	}: Props = $props();

	const productHref = $derived(route(`products/${row.listingSlug}`));
	const leadPostPreview = $derived(
		buildLaunchShowcaseLeadPostPreview({
			leadPost: row.leadPost,
			businessName: row.businessName,
			listingSlug: row.listingSlug
		})
	);
	const titleText = $derived(leadPostPreview.titleText);
	const captionText = $derived(leadPostPreview.captionText);
	const leadPreviewImageUrl = $derived(row.leadPost?.previewImageUrl?.trim() || null);
	const rankDeltaLabel = $derived(formatSocialChartRankDelta(row.rankDelta));
	const gainLabel = $derived(row.gainIsLifetime ? 'Lifetime views' : 'View gain');
</script>

<article class="flex flex-col gap-3 rounded-2xl border border-base-300/80 bg-base-100 p-4 shadow-sm">
	<div
		class="flex w-full gap-3 {variant === 'table'
			? 'flex-col sm:flex-row sm:items-start'
			: 'flex-col'}"
	>
	<div class="flex shrink-0 flex-col items-center gap-0.5 text-center" aria-label="Rank">
		<span class="text-2xl font-bold tabular-nums text-primary">{row.rank}</span>
		{#if rankDeltaLabel}
			<span
				class="text-xs font-semibold {row.rankDelta != null && row.rankDelta > 0
					? 'text-success'
					: row.rankDelta != null && row.rankDelta < 0
						? 'text-error'
						: 'text-base-content/50'}"
			>
				{rankDeltaLabel}
			</span>
		{/if}
	</div>

	<div class="flex w-full min-w-0 flex-1 gap-3 items-start">
		<div class="flex shrink-0 items-start gap-2">
			<div
				class="flex size-12 items-center justify-center overflow-hidden rounded-xl bg-base-200 ring-1 ring-base-300/60"
			>
				{#if row.businessLogoUrl}
					<img
						src={row.businessLogoUrl}
						alt=""
						width="48"
						height="48"
						class="size-full object-cover"
						loading="lazy"
						decoding="async"
					/>
				{:else}
					<span class="text-lg font-bold text-base-content/40" aria-hidden="true">
						{row.businessName.slice(0, 1).toUpperCase()}
					</span>
				{/if}
			</div>
			{#if leadPreviewImageUrl}
				<div
					class="size-12 shrink-0 overflow-hidden rounded-xl bg-base-200 ring-1 ring-base-300/60"
					title="Post preview"
				>
					<img
						src={leadPreviewImageUrl}
						alt=""
						width="48"
						height="48"
						class="size-full object-cover"
						loading="lazy"
						decoding="async"
					/>
				</div>
			{/if}
		</div>

		<div class="min-w-0 flex-1 space-y-1.5">
			<InternalLink href={productHref} class="font-semibold text-base-content hover:text-primary">
				{row.businessName}
			</InternalLink>
			<p class="text-sm font-medium leading-snug text-base-content">{titleText}</p>
			{#if captionText}
				<p class="line-clamp-2 text-sm text-base-content/65">{captionText}</p>
			{/if}

			<div class="flex flex-wrap items-center gap-3 pt-1 text-xs text-base-content/70">
				<span class="flex items-center gap-1" title={gainLabel}>
					<AbstractIcon name={icons.Eye.name} width="14" height="14" aria-hidden="true" />
					{formatSocialChartCount(row.viewGain)}
				</span>
				<span class="flex items-center gap-1">
					<AbstractIcon name={icons.Heart.name} width="14" height="14" aria-hidden="true" />
					{formatSocialChartCount(row.likeGain)}
				</span>
				<span class="flex items-center gap-1">
					<AbstractIcon name={icons.MessageCircle.name} width="14" height="14" aria-hidden="true" />
					{formatSocialChartCount(row.commentGain)}
				</span>
				{#if row.showShareMetric}
					<span class="flex items-center gap-1">
						<AbstractIcon name={icons.Share2.name} width="14" height="14" aria-hidden="true" />
						{formatSocialChartCount(row.shareGain)}
					</span>
				{/if}
			</div>
		</div>
	</div>

	{#if variant === 'table' && (row.topNote || row.communityNotes?.[0])}
		<div class="w-full max-w-xs border-t border-base-300/60 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
			<p class="text-xs font-semibold uppercase tracking-wide text-base-content/50">
				{row.topNote ? 'Top note' : 'Latest note'}
			</p>
			{#if row.topNote}
				{#if row.topNote.questionText}
					<p class="mt-1 text-sm font-medium leading-snug text-base-content">{row.topNote.questionText}</p>
				{/if}
				<p class="mt-1 text-sm leading-snug text-base-content/80">{row.topNote.excerpt}</p>
				<p class="mt-1 text-xs text-base-content/55">
					Score {row.topNote.score} · {row.topNote.ratingCount} ratings
				</p>
			{:else if row.communityNotes[0]}
				{@const note = row.communityNotes[0]}
				{#if note.questionText}
					<p class="mt-1 text-sm font-medium leading-snug text-base-content">{note.questionText}</p>
				{/if}
				<p class="mt-1 line-clamp-4 text-sm leading-snug text-base-content/80">{note.body}</p>
				<p class="mt-1 text-xs text-base-content/55">
					Score {note.score} · {note.ratingCount} ratings
				</p>
			{/if}
		</div>
	{/if}
	</div>

	<div class="w-full border-t border-base-300/60 pt-3">
		<PublicSocialChartCommunityPanel {row} {isLoggedIn} {workspaceOrganizationId} />
	</div>
</article>