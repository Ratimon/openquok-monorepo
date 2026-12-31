import type { PostCommentMode } from '$lib/ui/components/posts/AddPostButton.svelte';

export type LaunchProviderId = string;

export type LaunchProviderCommentsMode = boolean | 'no-media';

export type InstagramGraduationStrategy = 'MANUAL' | 'SS_PERFORMANCE';

export type InstagramLaunchProviderSettings = {
	postType: 'post' | 'story';
	collaborators: string[];
	trialReel: boolean;
	graduationStrategy: InstagramGraduationStrategy;
	isAiGenerated?: boolean;
};

export type FacebookLaunchProviderSettings = {
	postType: 'post' | 'story';
	url?: string;
	isAiGenerated?: boolean;
};

export type YoutubePrivacyStatus = 'public' | 'private' | 'unlisted';

export type YoutubeTagOption = { value: string; label: string };

export type YoutubeLaunchProviderSettings = {
	title: string;
	type: YoutubePrivacyStatus;
	selfDeclaredMadeForKids: 'yes' | 'no';
	tags: YoutubeTagOption[];
	thumbnail?: { path: string };
	madeWithAi?: boolean;
};

export type TiktokPrivacyLevel =
	| 'PUBLIC_TO_EVERYONE'
	| 'MUTUAL_FOLLOW_FRIENDS'
	| 'FOLLOWER_OF_CREATOR'
	| 'SELF_ONLY';

export type TiktokContentPostingMethod = 'DIRECT_POST' | 'UPLOAD';

export type TiktokLaunchProviderSettings = {
	privacy_level: TiktokPrivacyLevel;
	content_posting_method: TiktokContentPostingMethod;
	title: string;
	duet: boolean;
	stitch: boolean;
	comment: boolean;
	autoAddMusic: boolean;
	brand_content_toggle: boolean;
	brand_organic_toggle: boolean;
	video_made_with_ai: boolean;
};

export type LinkedInLaunchProviderSettings = {
	postAsImagesCarousel?: boolean;
	carouselName?: string;
};

export type XReplySetting = 'following' | 'mentionedUsers' | 'subscribers' | 'verified';

export type XPostType = 'post' | 'article';

export type XArticleStatus = 'draft' | 'published';

export type XArticleCover = {
	path?: string;
	id?: string;
};

export type XLaunchProviderSettings = {
	postType?: XPostType;
	articleTitle?: string;
	articleStatus?: XArticleStatus;
	articleCover?: XArticleCover;
	whoCanReplyPost?: XReplySetting;
	communityUrl?: string;
	madeWithAi?: boolean;
	paidPartnership?: boolean;
	enabled?: boolean;
	message?: string;
};

export type DevtoTagOption = { value: string; label: string };

export type DevtoOrganizationOption = { id: number; name: string; username: string };

export type DevtoArticleStatus = 'draft' | 'published';

export type DevtoAiDisclosureLevel = 'not_disclosed' | 'no_ai' | 'some_ai' | 'fully_autonomous';

export type DevtoLaunchProviderSettings = {
	title: string;
	canonical?: string;
	organization?: number;
	/** Free-text series name; creates the series on Dev.to if missing. */
	series?: string;
	tags: DevtoTagOption[];
	mainImage?: { path: string };
	articleStatus?: DevtoArticleStatus;
	aiDisclosureLevel?: DevtoAiDisclosureLevel;
};

export type SkoolSelectOption = { value: string; label: string; groupSlug?: string };

export type SkoolLaunchProviderSettings = {
	title: string;
	group: string;
	groupLabel?: string;
	/** Community URL segment from Skool (`name` on the group), e.g. `openquok-2201`. */
	groupSlug?: string;
	label?: string;
	labelLabel?: string;
};

export type RedditLaunchProviderSettings = {
	subreddit: string;
	title: string;
};

export type ThreadsLaunchProviderSettings = {
	enabled?: boolean;
	message?: string;
	madeWithAi?: boolean;
};

export type BlueskyThreadGateSetting =
	| 'everyone'
	| 'mentioned'
	| 'following'
	| 'followers'
	| 'nobody';

export type BlueskyLaunchProviderSettings = {
	linkUrl?: string;
	linkTitle?: string;
	linkDescription?: string;
	quoteUrl?: string;
	threadGate: BlueskyThreadGateSetting;
};

export type LaunchProviderCheckMediaItem = {
	id: string;
	path: string;
	/** Known upload size for sync composer validation (bytes). */
	byteSize?: number;
	localPreviewUrl?: string;
	publicUrl?: string | null;
};

export type LaunchProviderCheckContext = {
	media: LaunchProviderCheckMediaItem[];
	/** Per-integration settings (from the Settings panel), shape is provider-specific. */
	settings: Record<string, unknown>;
	/** Follow-up reply drafts from `providerSettings.<bucket>.replies` (when validating thread parts). */
	threadReplies?: { message?: string; media?: LaunchProviderCheckMediaItem[] }[];
};

export type LaunchProviderConfig = {
	/** Provider identifier, e.g. `threads`, `instagram-business`. */
	id: LaunchProviderId;
	/** Max characters allowed for the main post body. */
	maximumCharacters: number;
	/** Minimum characters required for the main post body. */
	minimumCharacters: number;
	/** Add-post button mode (comment vs post vs both). */
	postComment: PostCommentMode;
	/**
	 * Follow-up comment affordances (Post / Comment button modes).
	 * `'no-media'` means thread replies are text-only — it does **not** limit main-post carousel attachments.
	 */
	comments?: LaunchProviderCommentsMode;
	/**
	 * Optional provider-level scheduling validation before save.
	 * Return a user-facing string on failure, or `true` when valid.
	 */
	checkValidity?: (ctx: LaunchProviderCheckContext) => true | string;
	/** Async checks (e.g. video duration) run at schedule time. */
	checkValidityAsync?: (ctx: LaunchProviderCheckContext) => Promise<true | string>;
};

