<script lang="ts">
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';

	import { icons } from '$data/icons';
	import { buildLaunchShowcaseLeadPostPreview } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { launchShowcaseCommunityPresenter } from '$lib/launch-showcase/index';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { route } from '$lib/utils/path';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL =
		'Community note applies to this showcased social post, not the business profile page.';

	type Props = {
		row: LaunchShowcaseChartRowViewModel;
		workspaceId: string | null;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onPostNote: () => void;
		onRateNotes: () => void;
		variant?: 'chart' | 'own';
		onRefreshGate?: () => Promise<void>;
	};

	let {
		row,
		workspaceId: _workspaceId,
		submitGate,
		onPostNote,
		onRateNotes,
		variant = 'chart',
		onRefreshGate
	}: Props = $props();

	let followBusy = $state(false);
	let followed = $state(false);

	const isOwner = $derived(row.viewerIsOwner === true);
	const showNoNotesBadge = $derived(row.weekCommunityNoteCount === 0);
	const noteCountBadge = $derived(
		Math.max(row.weekCommunityNoteCount, row.communityNotes?.length ?? 0)
	);
	const productPageHref = $derived(route(`${getRootPathPublicProducts()}/${row.listingSlug}`));
	const leadPostPreview = $derived(
		buildLaunchShowcaseLeadPostPreview({
			leadPost: row.leadPost,
			businessName: row.businessName,
			listingSlug: row.listingSlug
		})
	);
	const showFollow = $derived(variant === 'chart');

	$effect(() => {
		followed = row.viewerIsFollowing === true;
	});

	async function onFollowToggle() {
		if (isOwner || followBusy || !onRefreshGate) return;
		followBusy = true;
		try {
			const result = followed
				? await launchShowcaseCommunityPresenter.unfollowListing(row.entryId)
				: await launchShowcaseCommunityPresenter.followListing(row.entryId);
			if (result === 'ok') {
				followed = !followed;
				await onRefreshGate();
			}
		} finally {
			followBusy = false;
		}
	}
</script>

<article class="rounded-xl border border-base-300/80 bg-base-200/25 p-4">
	<header class="flex items-start gap-2">
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
				<p class="text-sm font-semibold text-base-content">{row.businessName}</p>
				{#if showNoNotesBadge}
					<span class="badge badge-warning badge-sm">No notes</span>
				{/if}
			</div>
			{#if leadPostPreview.platformLabel}
				<p class="mt-0.5 flex items-center gap-1.5 text-xs text-base-content/55">
					{#if leadPostPreview.platformIconName}
						<AbstractIcon
							name={leadPostPreview.platformIconName}
							class="size-3.5 shrink-0 opacity-80"
							width="14"
							height="14"
							aria-hidden="true"
						/>
					{/if}
					<span>{leadPostPreview.platformLabel}</span>
				</p>
			{/if}
		</div>
	</header>

	<p class="mt-2 text-sm font-medium leading-snug text-base-content line-clamp-2">
		{leadPostPreview.titleText}
	</p>
	{#if leadPostPreview.captionText}
		<p class="mt-1 line-clamp-3 text-sm leading-relaxed text-base-content/85">
			{leadPostPreview.captionText}
		</p>
	{/if}

	<InternalLink href={productPageHref} class="text-primary mt-2 inline-flex text-xs font-medium">
		View product page
	</InternalLink>

	{#if variant === 'own'}
		<p class="mt-2 text-xs leading-snug text-base-content/55">
			{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL}
		</p>
	{/if}

	<div
		class="mt-3 flex flex-wrap items-center gap-2 border-t border-base-300/60 pt-3"
		role="group"
		aria-label="Community actions"
	>
		{#if showFollow}
			<Button
				type="button"
				variant={followed ? 'outline' : 'ghost'}
				size="sm"
				class="gap-1.5"
				disabled={followBusy || isOwner}
				onclick={() => void onFollowToggle()}
			>
				<AbstractIcon name={icons.UserPlus.name} width="14" height="14" aria-hidden="true" />
				{followed ? 'Unfollow' : 'Follow'}
			</Button>
		{/if}
		<Button
			type="button"
			variant="primary"
			size="sm"
			disabled={submitGate?.waived === true}
			onclick={onPostNote}
		>
			Post note
		</Button>
		<Button type="button" variant="outline" size="sm" class="gap-1.5" onclick={onRateNotes}>
			Rate notes
			{#if noteCountBadge > 0}
				<span class="badge badge-sm badge-ghost tabular-nums">{noteCountBadge}</span>
			{/if}
		</Button>
	</div>
</article>