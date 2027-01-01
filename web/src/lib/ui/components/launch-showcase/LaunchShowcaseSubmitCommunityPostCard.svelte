<script lang="ts">
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';

	import { onDestroy, untrack } from 'svelte';

	import { icons } from '$data/icons';
	import { buildLaunchShowcaseLeadPostPreview } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { launchShowcaseCommunityPresenter } from '$lib/launch-showcase/index';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import {
		resolveSubmitWizardLeadPostPreviewDisplayUrl,
		resolveSubmitWizardLeadPostPersistedPreviewUrl,
		resolveSubmitWizardLeadPostProxiedSourceUrl,
		submitWizardLeadPostNeedsProxiedPreviewBlob,
		submitWizardLeadPostShowsPreviewThumbnail,
	} from '$lib/launch-showcase/utils/submit/submitWizardLeadPostPreviewImage';
	import { fetchExternalProxiedImageBlobCached } from '$lib/images/proxiedImageBlobCache';
	import {
		resolveLaunchShowcasePreviewFrame,
		resolveLaunchShowcasePreviewLoadingContainerClass
	} from '$lib/launch-showcase/utils/product/launchShowcaseProductPostPreview';
	import { route } from '$lib/utils/path';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { cn } from '$lib/ui/helpers/common';

	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL =
		'Community note applies to this showcased social post, not the business profile page.';

	type Props = {
		row: LaunchShowcaseChartRowViewModel;
		workspaceId: string | null;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onPostNote: () => void;
		onRateNotes: () => void;
		variant?: 'chart' | 'own';
		/** Hides community-note actions (add-post preview step). */
		previewOnly?: boolean;
		/** Bumps when owner refreshes post preview so proxied blob URLs are revoked. */
		previewImageResetKey?: number;
		onRefreshGate?: () => Promise<void>;
	};

	let {
		row,
		workspaceId: _workspaceId,
		submitGate,
		onPostNote,
		onRateNotes,
		variant = 'chart',
		previewOnly = false,
		previewImageResetKey = 0,
		onRefreshGate
	}: Props = $props();

	let followBusy = $state(false);
	let followed = $state(false);
	let proxiedPreviewBlobUrl = $state<string | null>(null);
	let proxiedPreviewLoading = $state(false);
	let proxiedPreviewFailed = $state(false);
	let proxiedPreviewLoadVersion = 0;

	const isOwner = $derived(row.viewerIsOwner === true);
	const showNoNotesBadge = $derived(!previewOnly && row.weekCommunityNoteCount === 0);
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
	const leadPost = $derived(row.leadPost);
	const persistedPreviewUrl = $derived(resolveSubmitWizardLeadPostPersistedPreviewUrl(leadPost));
	const previewImageDisplayUrl = $derived(
		resolveSubmitWizardLeadPostPreviewDisplayUrl(leadPost, proxiedPreviewBlobUrl)
	);
	const showLeadPostPreviewThumbnail = $derived(
		variant === 'own'
			? submitWizardLeadPostShowsPreviewThumbnail(leadPost, proxiedPreviewBlobUrl)
			: Boolean(
					persistedPreviewUrl &&
						(leadPost?.mediaKind === 'image' || leadPost?.mediaKind === 'video')
				)
	);
	const showVideoPreviewBadge = $derived(
		showLeadPostPreviewThumbnail && leadPost?.mediaKind === 'video'
	);
	const previewFrame = $derived(
		resolveLaunchShowcasePreviewFrame(leadPost?.platform, {
			mediaKind: leadPost?.mediaKind
		})
	);
	const previewLoadingContainerClass = $derived(
		resolveLaunchShowcasePreviewLoadingContainerClass(leadPost?.platform, {
			mediaKind: leadPost?.mediaKind
		})
	);
	const needsProxiedPreviewBlob = $derived(
		variant === 'own' && submitWizardLeadPostNeedsProxiedPreviewBlob(leadPost)
	);
	const showOwnerPreviewImageLoading = $derived(needsProxiedPreviewBlob && proxiedPreviewLoading);
	const showOwnerPreviewImageProxyFailed = $derived(
		needsProxiedPreviewBlob && proxiedPreviewFailed && !proxiedPreviewLoading
	);

	function revokeProxiedPreviewBlobUrl(): void {
		untrack(() => {
			const url = proxiedPreviewBlobUrl;
			if (url?.startsWith('blob:')) {
				URL.revokeObjectURL(url);
			}
			proxiedPreviewBlobUrl = null;
		});
	}

	$effect(() => {
		followed = row.viewerIsFollowing === true;
	});

	$effect(() => {
		void previewImageResetKey;
		const isOwn = variant === 'own';
		const mediaKind = leadPost?.mediaKind;
		const previewImageUrl = leadPost?.previewImageUrl?.trim() || null;
		const previewImageSourceUrl = leadPost?.previewImageSourceUrl?.trim() || null;
		const shouldProxy =
			isOwn &&
			submitWizardLeadPostNeedsProxiedPreviewBlob(
				leadPost
					? { mediaKind: mediaKind ?? 'text', previewImageUrl, previewImageSourceUrl }
					: null
			);
		const sourceUrl = shouldProxy ? previewImageSourceUrl : null;

		revokeProxiedPreviewBlobUrl();
		proxiedPreviewFailed = false;
		proxiedPreviewLoading = false;
		if (!sourceUrl) return;

		proxiedPreviewLoading = true;
		const loadVersion = ++proxiedPreviewLoadVersion;
		let cancelled = false;

		void (async () => {
			try {
				const blob = await fetchExternalProxiedImageBlobCached(sourceUrl);
				if (cancelled || loadVersion !== proxiedPreviewLoadVersion) return;
				if (!blob) {
					proxiedPreviewFailed = true;
					return;
				}
				proxiedPreviewFailed = false;
				proxiedPreviewBlobUrl = URL.createObjectURL(blob);
			} finally {
				if (!cancelled && loadVersion === proxiedPreviewLoadVersion) {
					proxiedPreviewLoading = false;
				}
			}
		})();

		return () => {
			cancelled = true;
			proxiedPreviewLoading = false;
			revokeProxiedPreviewBlobUrl();
		};
	});

	onDestroy(() => {
		revokeProxiedPreviewBlobUrl();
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
	{#if showLeadPostPreviewThumbnail && previewImageDisplayUrl}
		<div class={previewFrame.containerClass}>
			<img
				src={previewImageDisplayUrl}
				alt=""
				width={previewFrame.width}
				height={previewFrame.height}
				class={previewFrame.imageClass}
				loading="lazy"
				decoding="async"
			/>
			{#if showVideoPreviewBadge}
				<span
					class="pointer-events-none absolute inset-0 flex items-center justify-center bg-base-content/15"
					aria-hidden="true"
				>
					<span class="flex size-10 items-center justify-center rounded-full bg-base-100/90 shadow-sm">
						<AbstractIcon
							name={icons.ClapperBoard.name}
							class="size-5 text-base-content"
							width="20"
							height="20"
						/>
					</span>
				</span>
			{/if}
		</div>
	{:else if showOwnerPreviewImageLoading}
		<div
			class={cn(
				'mt-2 flex items-center justify-center gap-2 rounded-lg border border-base-300/70 bg-base-200/80 px-3 text-xs text-base-content/65',
				previewLoadingContainerClass
			)}
			role="status"
			aria-live="polite"
		>
			<AbstractIcon
				name={icons.LoaderCircle.name}
				class="size-4 shrink-0 animate-spin"
				width="16"
				height="16"
				aria-hidden="true"
			/>
			Loading preview image…
		</div>
	{:else if showOwnerPreviewImageProxyFailed}
		<p class="mt-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-base-content/85">
			Preview image could not load from your channel. Try Refresh post preview again.
		</p>
	{/if}
	{#if leadPostPreview.captionText}
		<p class="mt-1 line-clamp-3 text-sm leading-relaxed text-base-content/85">
			{leadPostPreview.captionText}
		</p>
	{/if}

	<InternalLink href={productPageHref} class="text-primary mt-2 inline-flex text-xs font-medium">
		View product page
	</InternalLink>

	{#if variant === 'own' && !previewOnly}
		<p class="mt-2 text-xs leading-snug text-base-content/55">
			{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL}
		</p>
	{/if}

	{#if !previewOnly}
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
	{/if}
</article>