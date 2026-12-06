<script lang="ts">
	import type { CreateSocialPostChannelViewModel } from '$lib/area-protected/ProtectedHomePage.presenter.svelte';
	import type { PublicPreviewThreadReplyViewModel } from '$lib/posts/GetScheduledPost.presenter.svelte';
	import type { CrossAccountPlugPreviewItem } from '$lib/ui/components/preview/crossAccountPlugPreview';
	import { buildCrossAccountPlugPreviewFromProviderSettings } from '$lib/ui/components/preview/crossAccountPlugPreview';

	import GeneralPreviewComponent from '$lib/ui/components/posts/GeneralPreviewComponent.svelte';
	import FacebookPreview from '$lib/ui/components/posts/providers/facebook/FacebookPreview.svelte';
	import InstagramPreview from '$lib/ui/components/posts/providers/instagram/InstagramPreview.svelte';
	import LinkedInPreview from '$lib/ui/components/posts/providers/linkedin/LinkedInPreview.svelte';
	import ThreadsPreview from '$lib/ui/components/posts/providers/threads/ThreadsPreview.svelte';
	import TiktokPreview from '$lib/ui/components/posts/providers/tiktok/TiktokPreview.svelte';
	import XPreview, {
		type XHtmlBodyPreviewMode
	} from '$lib/ui/components/posts/providers/x/XPreview.svelte';
	import YoutubePreview from '$lib/ui/components/posts/providers/youtube/YoutubePreview.svelte';
	import DevtoPreview from '$lib/ui/components/posts/providers/devto/DevtoPreview.svelte';
	import RedditPreview from '$lib/ui/components/posts/providers/reddit/RedditPreview.svelte';
	import SkoolPreview from '$lib/ui/components/posts/providers/skool/SkoolPreview.svelte';
	import BlueskyPreview from '$lib/ui/components/posts/providers/bluesky/BlueskyPreview.svelte';

	type Props = {
		channel: CreateSocialPostChannelViewModel | null;
		previewText: string;
		maximumCharacters?: number;
		mediaUrls?: string[];
		/** Parallel storage paths for previews that need file extensions (e.g. TikTok photo carousels). */
		mediaStoragePaths?: string[];
		threadReplies?: PublicPreviewThreadReplyViewModel[];
		threadFinisher?: { enabled: boolean; message: string } | null;
		/** Weighted character count for X preview overflow. */
		weightedCharCount?: number;
		/** Threads only: internal delayed engagement plug preview. */
		delayedEngagementReply?: { message: string; delaySeconds: number } | null;
		/** Shown under the Threads header (e.g. scheduled date). */
		previewMetaLabel?: string | null;
		/** Per-channel provider settings used by previews that render title/cover/tags. */
		providerSettings?: Record<string, unknown>;
		crossAccountPlugs?: CrossAccountPlugPreviewItem[];
		/** X articles / HTML composer bodies — forwarded to {@link XPreview}. */
		xHtmlBodyPreviewMode?: XHtmlBodyPreviewMode;
		/** Blob preview for deferred X / YouTube / Dev.to cover images until draft save. */
		providerDeferredCoverPreviewUrl?: string | null;
	};

	let {
		channel,
		previewText,
		maximumCharacters,
		mediaUrls = [],
		mediaStoragePaths = [],
		threadReplies = [],
		threadFinisher = null,
		delayedEngagementReply = null,
		previewMetaLabel = null,
		weightedCharCount,
		providerSettings = {},
		crossAccountPlugs = [],
		xHtmlBodyPreviewMode = 'formatted',
		providerDeferredCoverPreviewUrl = null
	}: Props = $props();

	const identifier = $derived((channel?.identifier ?? '').toLowerCase());
	/** Ensures children always receive a number (avoids `undefined` vs optional-default edge cases). */
	const maxChars = $derived(maximumCharacters ?? 10_000);

	const effectiveCrossAccountPlugs = $derived.by(() => {
		if (crossAccountPlugs.length > 0) return crossAccountPlugs;
		if (!channel) return [];
		return buildCrossAccountPlugPreviewFromProviderSettings({
			channelIdentifier: channel.identifier,
			channels: [channel],
			providerSettings
		});
	});
</script>
{#if !channel}
	<GeneralPreviewComponent
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		title="Global Edit"
		{threadReplies}
		{threadFinisher}
	/>
{:else if identifier.startsWith('instagram')}
	<InstagramPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{providerSettings}
	/>
{:else if identifier === 'threads'}
	<ThreadsPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{delayedEngagementReply}
		{previewMetaLabel}
		crossAccountPlugs={effectiveCrossAccountPlugs}
	/>
{:else if identifier === 'facebook'}
	<FacebookPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{previewMetaLabel}
		{providerSettings}
	/>
{:else if identifier === 'youtube'}
	<YoutubePreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{previewMetaLabel}
		{providerSettings}
		thumbnailPreviewUrlOverride={providerDeferredCoverPreviewUrl}
	/>
{:else if identifier === 'tiktok'}
	<TiktokPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{previewMetaLabel}
		{providerSettings}
	/>
{:else if identifier === 'linkedin' || identifier === 'linkedin-page'}
	<LinkedInPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{previewMetaLabel}
		{providerSettings}
		crossAccountPlugs={effectiveCrossAccountPlugs}
	/>
{:else if identifier === 'x'}
	<XPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{weightedCharCount}
		{threadReplies}
		{threadFinisher}
		{previewMetaLabel}
		{providerSettings}
		crossAccountPlugs={effectiveCrossAccountPlugs}
		htmlBodyPreviewMode={xHtmlBodyPreviewMode}
		articleCoverPreviewUrlOverride={providerDeferredCoverPreviewUrl}
	/>
{:else if identifier === 'bluesky'}
	<BlueskyPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{previewMetaLabel}
		{providerSettings}
	/>
{:else if identifier === 'devto'}
	<DevtoPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{previewMetaLabel}
		{providerSettings}
		coverPreviewUrlOverride={providerDeferredCoverPreviewUrl}
	/>
{:else if identifier === 'skool'}
	<SkoolPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{threadReplies}
		{threadFinisher}
		{previewMetaLabel}
		{providerSettings}
	/>
{:else if identifier === 'reddit'}
	<RedditPreview
		{channel}
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{previewMetaLabel}
		{providerSettings}
	/>
{:else}
	<GeneralPreviewComponent
		{previewText}
		{mediaUrls}
		{mediaStoragePaths}
		maximumCharacters={maxChars}
		{channel}
		showVerified={false}
		{threadReplies}
		{threadFinisher}
	/>
{/if}

