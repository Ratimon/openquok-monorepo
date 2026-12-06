<script module lang="ts">
	import type { CreateSocialPostChannelViewModel } from '$lib/area-protected/ProtectedHomePage.presenter.svelte';
	import type { PublicPreviewThreadReplyViewModel } from '$lib/posts/GetScheduledPost.presenter.svelte';

	export type XHtmlBodyPreviewMode = 'formatted' | 'html';

	export type XPreviewProps = {
		channel: CreateSocialPostChannelViewModel;
		previewText: string;
		maximumCharacters?: number;
		weightedCharCount?: number;
		mediaUrls?: string[];
		mediaStoragePaths?: string[];
		threadReplies?: PublicPreviewThreadReplyViewModel[];
		threadFinisher?: { enabled: boolean; message: string } | null;
		previewMetaLabel?: string | null;
		providerSettings?: Record<string, unknown>;
		crossAccountPlugs?: CrossAccountPlugPreviewItem[];
		/** When the composer body is HTML (X articles), controls formatted vs source preview. */
		htmlBodyPreviewMode?: XHtmlBodyPreviewMode;
		/** Local blob preview before deferred cover upload on save. */
		articleCoverPreviewUrlOverride?: string | null;
	};
</script>

<script lang="ts">
	import { icons } from '$data/icons';
	import { publicUrlForMediaStorageKey } from '$lib/medias/utils/mediaUrls';
	import { stripHtmlToPlainText } from '$lib/utils/plainTextFromHtml';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import IntegrationChannelPicture from '$lib/ui/components/posts/IntegrationChannelPicture.svelte';
	import ImageSlider from '$lib/ui/media-files/ImageSlider.svelte';
	import VideoOrImage from '$lib/ui/media-files/VideoOrImage.svelte';
	import type { CrossAccountPlugPreviewItem } from '$lib/ui/components/preview/crossAccountPlugPreview';
	import {
		formatEngagementCountLabel,
		summarizeScheduledSocialPreviewEngagement
	} from '$lib/ui/components/preview/crossAccountPlugPreview';
	import PreviewScheduledSocialReplies from '$lib/ui/components/preview/PreviewScheduledSocialReplies.svelte';
	import XCrossAccountPlugsPreview from '$lib/ui/components/posts/providers/x/XCrossAccountPlugsPreview.svelte';
	import { renderXArticlePreviewBodyHtml } from '$lib/ui/components/posts/providers/x/xArticlePreviewBody';
	import { xWeightedLength } from '$lib/posts/utils/composer/xWeightedLength';
	import { classifyComposerPreviewMediaMode } from '$lib/posts/utils/composer/mediaDrop';
	import { isXArticleLaunchSettings, readXLaunchSettings } from '$lib/ui/components/posts/providers/x/xLaunchSettings';

	let {
		channel,
		previewText,
		maximumCharacters = 280,
		weightedCharCount,
		mediaUrls = [],
		mediaStoragePaths = [],
		threadReplies = [],
		threadFinisher = null,
		previewMetaLabel = null,
		providerSettings = {},
		crossAccountPlugs = [],
		htmlBodyPreviewMode = 'formatted',
		articleCoverPreviewUrlOverride = null
	}: XPreviewProps = $props();

	const settings = $derived(readXLaunchSettings(providerSettings));
	const isArticle = $derived(isXArticleLaunchSettings(settings));
	const effectiveWeighted = $derived(weightedCharCount ?? xWeightedLength(previewText));
	const overLimit = $derived(effectiveWeighted > maximumCharacters);
	const handle = $derived((channel.name || '').trim() || 'username');
	const showSettingsLabels = $derived(
		settings.paidPartnership === true ||
			settings.madeWithAi === true ||
			Boolean(settings.communityUrl?.trim())
	);
	const communityLabel = $derived(formatCommunityLabel(settings.communityUrl));

	const articleTitle = $derived(settings.articleTitle?.trim() || 'Untitled article');
	const articleCoverUrl = $derived(
		articleCoverPreviewUrlOverride?.trim() ||
			resolveArticleCoverUrl(settings.articleCover?.path, mediaUrls)
	);
	const articleCoverStoragePath = $derived(settings.articleCover?.path?.trim() || '');

	const bodyLooksLikeHtml = $derived(/<[a-z][\s\S]*>/i.test(previewText));
	const usesHtmlBodyPreview = $derived(isArticle || bodyLooksLikeHtml);
	const bodyHtml = $derived(
		usesHtmlBodyPreview && htmlBodyPreviewMode === 'formatted'
			? renderXArticlePreviewBodyHtml(previewText)
			: ''
	);
	const plainBodyText = $derived(
		usesHtmlBodyPreview ? stripHtmlToPlainText(previewText) : previewText
	);

	const previewEngagement = $derived(
		summarizeScheduledSocialPreviewEngagement({
			threadReplyCount: threadReplies.length,
			threadFinisher,
			crossAccountPlugs
		})
	);

	const scheduledRepostLabel = $derived(
		previewEngagement.repostCount > 0
			? formatEngagementCountLabel(
					previewEngagement.repostCount,
					'scheduled repost',
					'scheduled reposts'
				)
			: null
	);

	/**
	 * X post layout (composer preview approximation).
	 * max-w 340px card · media 16:9 rounded tile · photos letterbox (light bg) · videos cover.
	 */
	const mediaMode = $derived(classifyComposerPreviewMediaMode(mediaUrls, mediaStoragePaths));
	const isVideo = $derived(mediaMode === 'video');
	const sliderVariant = $derived<'default' | 'instagram'>(isVideo ? 'default' : 'instagram');
	const showTweetMedia = $derived(!isArticle && mediaUrls.length > 0);

	function formatCommunityLabel(url: string | undefined): string {
		const trimmed = url?.trim();
		if (!trimmed) return '';
		try {
			const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
			return parsed.hostname.replace(/^www\./, '');
		} catch {
			return trimmed.length > 32 ? `${trimmed.slice(0, 29)}…` : trimmed;
		}
	}

	function resolveArticleCoverUrl(coverPath: string | undefined, urls: string[]): string {
		const path = coverPath?.trim();
		if (path) {
			if (path.startsWith('/') || path.startsWith('http://') || path.startsWith('https://')) {
				return path;
			}
			const publicUrl = publicUrlForMediaStorageKey(path);
			if (publicUrl) return publicUrl;
		}
		return urls[0] ?? '';
	}
</script>

{#if isArticle}
	<!-- X Premium article card (title, cover, HTML body) -->
	<div
		class="mx-auto w-full max-w-[340px] overflow-hidden rounded-xl border border-base-300 bg-base-100 text-base-content"
	>
		{#if articleCoverUrl}
			<div class="relative aspect-[16/9] bg-base-200">
				<VideoOrImage
					src={articleCoverUrl}
					storagePath={articleCoverStoragePath}
					autoplay={true}
					fit="cover"
					imageClass="h-full w-full object-cover"
					videoClass="h-full w-full object-cover"
				/>
			</div>
		{/if}

		<div class="space-y-3 p-4">
			<div class="flex items-start gap-3">
				<IntegrationChannelPicture
					profilePictureUrl={channel.picture}
					fallbackIcon={icons.User1.name}
					alt={channel.name}
					class="h-9 w-9 shrink-0 rounded-full bg-base-200 object-cover"
				/>
				<div class="min-w-0 flex-1">
					<div class="truncate text-sm font-bold">{channel.name}</div>
					<div class="truncate text-xs text-base-content/50">
						@{handle.replace(/^@/, '')}
						{#if previewMetaLabel?.trim()}
							· {previewMetaLabel.trim()}
						{/if}
					</div>
				</div>
			</div>

			<h3 class="text-xl font-bold leading-snug">{articleTitle}</h3>

			{#if settings.articleStatus === 'draft'}
				<p class="text-xs font-medium text-base-content/55">Saves as draft on X at publish time</p>
			{/if}

			{#if previewText.length === 0}
				<p class="text-sm text-base-content/60">Article body appears here</p>
			{:else if htmlBodyPreviewMode === 'html'}
				<pre
					class="max-h-48 overflow-auto rounded-lg border border-base-300 bg-base-200/60 p-3 text-xs leading-relaxed whitespace-pre-wrap break-words"
				>{previewText}</pre>
			{:else if bodyHtml}
				<div class="x-article-preview-prose text-[15px] leading-6">
					{@html bodyHtml}
				</div>
			{:else}
				<p class="whitespace-pre-wrap text-[15px] leading-6">{plainBodyText}</p>
			{/if}

			{#if overLimit}
				<p class="text-xs text-error">
					{effectiveWeighted}/{maximumCharacters} characters
				</p>
			{/if}

			{#if showSettingsLabels}
				<div class="flex flex-wrap gap-2">
					{#if settings.paidPartnership}
						<span
							class="rounded-full border border-base-300 px-2 py-0.5 text-[11px] font-medium text-base-content/70"
						>
							Paid partnership
						</span>
					{/if}
					{#if settings.madeWithAi}
						<span
							class="rounded-full border border-base-300 px-2 py-0.5 text-[11px] font-medium text-base-content/70"
						>
							Made with AI
						</span>
					{/if}
					{#if communityLabel}
						<span
							class="rounded-full border border-base-300 px-2 py-0.5 text-[11px] font-medium text-base-content/70"
						>
							Community · {communityLabel}
						</span>
					{/if}
				</div>
			{/if}
		</div>

		{#if threadReplies.length > 0 || (threadFinisher?.enabled && (threadFinisher.message ?? '').trim()) || crossAccountPlugs.length > 0}
			<div class="px-4 pb-4">
				<PreviewScheduledSocialReplies
					replies={threadReplies}
					{threadFinisher}
					variant="threads"
					replyActor={{ displayName: channel.name, picture: channel.picture }}
					threadContinuesFromRoot={true}
				/>
				<XCrossAccountPlugsPreview items={crossAccountPlugs} />
			</div>
		{/if}
	</div>
{:else}
	<!-- Standard tweet card -->
	<div
		class="mx-auto w-full max-w-[340px] overflow-hidden rounded-xl border border-base-300 bg-base-100 text-base-content"
	>
		<div class="flex gap-3 p-4">
			<div class="relative h-10 w-10 shrink-0">
				{#if channel.picture?.trim()}
					<IntegrationChannelPicture
						profilePictureUrl={channel.picture}
						fallbackIcon={icons.User1.name}
						alt={channel.name}
						class="h-10 w-10 rounded-full bg-base-200 object-cover"
					/>
				{:else}
					<span class="flex h-10 w-10 items-center justify-center rounded-full bg-base-200">
						<AbstractIcon
							name={icons.User1.name}
							class="size-5 text-base-content/60"
							width="20"
							height="20"
						/>
					</span>
				{/if}
			</div>

			<div class="min-w-0 flex-1">
				<div class="flex items-start justify-between gap-2">
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
							<span class="truncate text-[15px] font-bold leading-5">{channel.name}</span>
							<span class="truncate text-[15px] text-base-content/50"
								>@{handle.replace(/^@/, '')}</span
							>
						</div>
						{#if previewMetaLabel?.trim()}
							<div class="mt-0.5 text-[13px] leading-4 text-base-content/45">
								{previewMetaLabel.trim()}
							</div>
						{/if}
					</div>
					<span class="inline-flex shrink-0 text-base-content/45" aria-hidden="true">
						<AbstractIcon name={icons.MoreHorizontal.name} class="size-5" width="20" height="20" />
					</span>
				</div>

				<div class="mt-1 text-[15px] leading-6">
					{#if previewText.length === 0}
						<p class="text-base-content/60">Start writing your post for a preview</p>
					{:else if usesHtmlBodyPreview && htmlBodyPreviewMode === 'html'}
						<pre
							class="max-h-40 overflow-auto rounded-lg border border-base-300 bg-base-200/60 p-2 text-xs leading-relaxed whitespace-pre-wrap break-words"
						>{previewText}</pre>
					{:else if usesHtmlBodyPreview && bodyHtml}
						<div class="x-article-preview-prose {overLimit ? 'text-error' : ''}">
							{@html bodyHtml}
						</div>
					{:else}
						<p class="whitespace-pre-wrap {overLimit ? 'text-error' : ''}">{plainBodyText}</p>
						{#if overLimit}
							<p class="mt-1 text-xs text-error">
								{effectiveWeighted}/{maximumCharacters} weighted characters
							</p>
						{/if}
					{/if}
				</div>

				{#if showTweetMedia}
					<div class="mt-3 overflow-hidden rounded-2xl border border-base-300 bg-base-200">
						<div class="relative aspect-video w-full">
							<ImageSlider
								class="absolute inset-0 h-full w-full"
								urls={mediaUrls}
								storagePaths={mediaStoragePaths}
								alt=""
								variant={sliderVariant}
							/>
						</div>
					</div>
				{/if}

				{#if scheduledRepostLabel}
					<p class="mt-3 text-[13px] leading-4 text-base-content/55">
						{scheduledRepostLabel} from other connected accounts after publish
					</p>
				{/if}

				{#if showSettingsLabels}
					<div class="mt-3 flex flex-wrap gap-2">
						{#if settings.paidPartnership}
							<span
								class="rounded-full border border-base-300 px-2 py-0.5 text-[11px] font-medium text-base-content/70"
							>
								Paid partnership
							</span>
						{/if}
						{#if settings.madeWithAi}
							<span
								class="rounded-full border border-base-300 px-2 py-0.5 text-[11px] font-medium text-base-content/70"
							>
								Made with AI
							</span>
						{/if}
						{#if communityLabel}
							<span
								class="rounded-full border border-base-300 px-2 py-0.5 text-[11px] font-medium text-base-content/70"
							>
								Community · {communityLabel}
							</span>
						{/if}
					</div>
				{/if}
			</div>
		</div>

		{#if threadReplies.length > 0 || (threadFinisher?.enabled && (threadFinisher.message ?? '').trim()) || crossAccountPlugs.length > 0}
			<div class="px-4 pb-4">
				<PreviewScheduledSocialReplies
					replies={threadReplies}
					{threadFinisher}
					variant="threads"
					replyActor={{ displayName: channel.name, picture: channel.picture }}
					threadContinuesFromRoot={true}
				/>
				<XCrossAccountPlugsPreview items={crossAccountPlugs} />
			</div>
		{/if}
	</div>
{/if}

<style>
	.x-article-preview-prose :global(h1) {
		margin: 1rem 0 0.5rem;
		font-size: 1.375rem;
		font-weight: 700;
		line-height: 1.35;
	}

	.x-article-preview-prose :global(h2) {
		margin: 0.875rem 0 0.375rem;
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.35;
	}

	.x-article-preview-prose :global(h3) {
		margin: 0.75rem 0 0.25rem;
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.35;
	}

	.x-article-preview-prose :global(p) {
		margin: 0.5rem 0;
	}

	.x-article-preview-prose :global(ul),
	.x-article-preview-prose :global(ol) {
		margin: 0.5rem 0;
		padding-left: 1.25rem;
	}

	.x-article-preview-prose :global(ul) {
		list-style-type: disc;
	}

	.x-article-preview-prose :global(ol) {
		list-style-type: decimal;
	}

	.x-article-preview-prose :global(li) {
		margin: 0.125rem 0;
	}

	.x-article-preview-prose :global(a) {
		color: var(--color-primary);
		text-decoration: underline;
	}

	.x-article-preview-prose :global(blockquote) {
		margin: 0.75rem 0;
		padding-left: 0.75rem;
		border-left: 3px solid color-mix(in oklch, var(--color-base-content) 25%, transparent);
		opacity: 0.85;
	}

	.x-article-preview-prose :global(code) {
		border-radius: 0.25rem;
		background: color-mix(in oklch, var(--color-base-content) 12%, transparent);
		padding: 0.125rem 0.25rem;
		font-size: 0.875em;
	}

	.x-article-preview-prose :global(img) {
		margin: 0.75rem 0;
		max-width: 100%;
		border-radius: 0.75rem;
	}
</style>