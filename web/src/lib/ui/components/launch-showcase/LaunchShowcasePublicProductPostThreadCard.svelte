<script lang="ts">
	import type { PublicLaunchProductPostGroupCommunityBindingViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
	import type { LaunchShowcaseProductPostExportContext } from '$lib/launch-showcase/utils/product/launchShowcaseProductPostExport';
	import type { LaunchProductChannelPostItem } from '$lib/launch-showcase/utils/product/groupLaunchProductPostsByChannel';
	import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { resolveLaunchShowcaseLeadPostPlatformLabel } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { communityNotesForLaunchShowcaseProductPostExport } from '$lib/launch-showcase/utils/product/launchShowcaseProductPostExportNotes';

	import { icons } from '$data/icons';
	import { socialProviderIcon } from '$data/social-providers';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import IntegrationChannelPicture from '$lib/ui/components/posts/IntegrationChannelPicture.svelte';
	import LaunchShowcaseCommunityNoteCard from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteCard.svelte';
	import LaunchShowcaseProductPostExportMenu from '$lib/ui/components/launch-showcase/LaunchShowcaseProductPostExportMenu.svelte';
	import LaunchShowcaseProductPostGroupCommunity from '$lib/ui/components/launch-showcase/LaunchShowcaseProductPostGroupCommunity.svelte';
	import LaunchShowcasePostEmbed from '$lib/ui/components/launch-showcase/LaunchShowcasePostEmbed.svelte';
	import { launchShowcaseProductPostHasStoredPreview } from '$lib/launch-showcase/utils/product/launchShowcaseProductPostStoredPreview';
	import { resolveLaunchShowcasePreviewFrame } from '$lib/launch-showcase/utils/product/launchShowcasePreviewFrame';
	import { cn } from '$lib/ui/helpers/common';

	type PostGroupSlice = {
		id: string;
		onChart: boolean;
		publishedAt: string;
		communityNotes: LaunchShowcaseNoteViewModel[];
	};

	type Props = {
		item: LaunchProductChannelPostItem;
		channelLabel: string;
		channelIdentifier: string;
		pictureUrl: string | null;
		listingSlug: string;
		productName: string;
		postGroup: PostGroupSlice;
		communityBinding: PublicLaunchProductPostGroupCommunityBindingViewModel | null;
		showPostGroupCommunity: boolean;
	};

	let {
		item,
		channelLabel,
		channelIdentifier,
		pictureUrl,
		listingSlug,
		productName,
		postGroup,
		communityBinding,
		showPostGroupCommunity
	}: Props = $props();

	const post = $derived(item.post);
	const platformLabel = $derived(
		resolveLaunchShowcaseLeadPostPlatformLabel(post.platform) ?? post.platform
	);
	const providerIcon = $derived(socialProviderIcon(channelIdentifier || post.platform));
	const captionPlain = $derived(post.caption?.trim() ?? '');
	const previewImageUrl = $derived(post.previewImageUrl?.trim() || null);
	const useEmbed = $derived(post.displayMode === 'embed');
	const hasStoredPreview = $derived(launchShowcaseProductPostHasStoredPreview(post));
	const showPreviewImage = $derived(!useEmbed && hasStoredPreview);
	const embedFallbackPreviewUrl = $derived(hasStoredPreview ? previewImageUrl : null);
	const previewFrame = $derived(resolveLaunchShowcasePreviewFrame(post.platform));

	const publishedLabel = $derived(
		item.publishedAt
			? new Date(item.publishedAt).toLocaleDateString(undefined, {
					year: 'numeric',
					month: 'short',
					day: 'numeric'
				})
			: null
	);

	const notesAnchorId = $derived(`post-group-${item.postGroupId}-notes`);

	const exportNotes = $derived(
		communityNotesForLaunchShowcaseProductPostExport(postGroup, communityBinding)
	);

	const exportContext = $derived<LaunchShowcaseProductPostExportContext>({
		listingSlug,
		productName,
		postGroupId: postGroup.id,
		publishedAt: postGroup.publishedAt,
		onChart: postGroup.onChart,
		communityNotes: exportNotes
	});

	const readOnlyHeroNote = $derived(postGroup.communityNotes[0] ?? null);
</script>

<article class="w-full rounded-xl border border-base-300/80 bg-base-100 shadow-sm">
	<header
		class="flex flex-wrap items-center justify-between gap-2 border-b border-base-300/60 px-4 py-3 sm:px-5"
	>
		<div class="flex min-w-0 items-center gap-2">
			<div class="relative h-9 w-9 shrink-0">
				<div class="relative h-full w-full overflow-hidden rounded-full ring-1 ring-base-300/80">
					<IntegrationChannelPicture
						profilePictureUrl={pictureUrl}
						alt=""
						class="h-full w-full object-cover"
						fallbackIcon={providerIcon}
					/>
				</div>
				<span
					class="absolute -bottom-0.5 -right-0.5 flex size-[14px] items-center justify-center rounded-full border border-base-300 bg-base-100 shadow-sm"
					aria-hidden="true"
				>
					<AbstractIcon name={providerIcon} class="size-2.5" width="10" height="10" />
				</span>
			</div>
			<div class="min-w-0">
				<p class="truncate text-sm font-semibold text-base-content">{channelLabel}</p>
				<p class="text-xs text-base-content/55">
					{#if publishedLabel}
						{publishedLabel}
					{:else}
						{platformLabel}
					{/if}
				</p>
			</div>
		</div>
		<div class="flex shrink-0 items-center gap-1">
			{#if item.onChart}
				<span class="badge badge-primary badge-sm">On leaderboard</span>
			{/if}
			<LaunchShowcaseProductPostExportMenu {post} {exportContext} />
			<ExternalLink
				href={post.postUrl}
				class="inline-flex h-8 w-8 items-center justify-center rounded-md text-base-content/45 transition-colors hover:bg-base-200/60 hover:text-primary"
				aria-label="Open post on {platformLabel}"
				trusted
			>
				<AbstractIcon
					name={icons.ArrowRight.name}
					class="size-4 -rotate-45"
					width="16"
					height="16"
					aria-hidden="true"
				/>
			</ExternalLink>
		</div>
	</header>

	<div class="px-4 py-4 sm:px-5">
		{#if post.title?.trim()}
			<h3 class="text-base font-bold leading-snug text-base-content">{post.title.trim()}</h3>
		{/if}
		{#if useEmbed}
			<LaunchShowcasePostEmbed
				postUrl={post.postUrl}
				platform={post.platform}
				displayMode={post.displayMode}
				fallbackPreviewImageUrl={embedFallbackPreviewUrl}
				class={post.title?.trim() ? 'mt-3' : ''}
			/>
		{/if}
		{#if showPreviewImage && previewImageUrl}
			<div class={cn(previewFrame.containerClass, post.title?.trim() ? 'mt-3' : 'mt-0')}>
				<img
					src={previewImageUrl}
					alt=""
					width={previewFrame.width}
					height={previewFrame.height}
					class={previewFrame.imageClass}
					loading="lazy"
					decoding="async"
				/>
			</div>
		{/if}
		{#if !useEmbed && captionPlain}
			<p class={cn('text-base leading-relaxed text-base-content/90', post.title?.trim() && 'mt-2')}>
				{captionPlain}
			</p>
		{/if}
		<div class="mt-2 flex flex-wrap gap-1">
			<span class="badge badge-xs badge-ghost capitalize">{post.mediaKind}</span>
			<span class="badge badge-xs badge-ghost">{platformLabel}</span>
		</div>

		{#if item.isNotesAnchor}
			<div id={notesAnchorId} class="mt-4 border-t border-base-300/70 pt-4">
				{#if showPostGroupCommunity && communityBinding}
					<LaunchShowcaseProductPostGroupCommunity
						panelVm={communityBinding.panelVm}
						handlers={communityBinding.handlers}
						layout="thread"
						class="mt-0"
					/>
				{:else if readOnlyHeroNote}
					<p class="text-xs font-medium text-base-content/55">Comments</p>
					<div class="mt-3 border-l-2 border-base-300/80 pl-3">
						<LaunchShowcaseCommunityNoteCard note={readOnlyHeroNote} spotlightKind="default" />
					</div>
				{:else if showPostGroupCommunity}
					<p class="text-xs text-base-content/55">
						Sign in to read and post community notes on this showcase.
					</p>
				{/if}
			</div>
		{:else if item.notesAnchorPostId !== post.id}
			<p class="mt-3 text-xs text-base-content/55">
				<a class="link link-primary" href="#post-group-{item.postGroupId}-notes">
					Community notes on this launch
				</a>
			</p>
		{/if}
	</div>
</article>