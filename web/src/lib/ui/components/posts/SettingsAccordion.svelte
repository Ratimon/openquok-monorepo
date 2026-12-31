<script lang="ts">
	import type { CreateSocialPostChannelViewModel } from '$lib/area-protected/ProtectedHomePage.presenter.svelte';
	import type { CrossAccountPlugState } from '$lib/posts/utils/create-post';
	import type {
		BlueskyThreadGateSetting,
		DevtoAiDisclosureLevel,
		DevtoArticleStatus,
		DevtoTagOption,
		TiktokContentPostingMethod,
		TiktokPrivacyLevel,
		XArticleCover,
		XArticleStatus,
		XPostType,
		XReplySetting,
		YoutubeTagOption
	} from '$lib/ui/components/posts/providers/provider.types';

	import { icons } from '$data/icons';
	import { integrationsRepository } from '$lib/integrations';
	import { readDevtoLaunchSettings } from '$lib/ui/components/posts/providers/devto/devto.provider';
	import { readRedditLaunchSettings } from '$lib/ui/components/posts/providers/reddit/reddit.provider';
	import { normalizeSubredditInput } from '$lib/utils/normalizeSubredditInput';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import * as Accordion from '$lib/ui/accordion';

	import ThreadFinisher from '$lib/ui/components/posts/thread/ThreadFinisher.svelte';
	import SameAccountEngagementPlug from '$lib/ui/components/posts/thread/SameAccountEngagementPlug.svelte';
	import InstagramCollaborators from '$lib/ui/components/posts/providers/instagram/InstagramCollaborators.svelte';
	import FacebookSettings from '$lib/ui/components/posts/providers/facebook/FacebookSettings.svelte';
	import LinkedInSettings from '$lib/ui/components/posts/providers/linkedin/LinkedInSettings.svelte';
	import CrossAccountPlugs from '$lib/ui/components/posts/plugs/CrossAccountPlugs.svelte';
	import YoutubeSettings from '$lib/ui/components/posts/providers/youtube/YoutubeSettings.svelte';
	import DevtoSettings from '$lib/ui/components/posts/providers/devto/DevtoSettings.svelte';
	import SkoolSettings from '$lib/ui/components/posts/providers/skool/SkoolSettings.svelte';
	import RedditSettings from '$lib/ui/components/posts/providers/reddit/RedditSettings.svelte';
	import TiktokSettings from '$lib/ui/components/posts/providers/tiktok/TiktokSettings.svelte';
	import XSettings from '$lib/ui/components/posts/providers/x/XSettings.svelte';
	import BlueskySettings from '$lib/ui/components/posts/providers/bluesky/BlueskySettings.svelte';
	import ThreadsAiDisclosure from '$lib/ui/components/posts/providers/threads/ThreadsAiDisclosure.svelte';

	type ProviderSettings = {
		threads: {
			enabled: boolean;
			message: string;
			internalEngagementPlug: {
				enabled: boolean;
				delaySeconds: number;
				message: string;
				plugName: string;
				integrationId: string;
			};
			crossAccountPlugs?: CrossAccountPlugState[];
			madeWithAi?: boolean;
		};
		instagram: {
			postType: 'post' | 'story';
			collaborators: string[];
			trialReel: boolean;
			graduationStrategy: 'MANUAL' | 'SS_PERFORMANCE';
			isAiGenerated?: boolean;
		};
		facebook: {
			postType: 'post' | 'story';
			url?: string;
			isAiGenerated?: boolean;
		};
		youtube: {
			title: string;
			type: 'public' | 'private' | 'unlisted';
			selfDeclaredMadeForKids: 'yes' | 'no';
			tags: YoutubeTagOption[];
			thumbnail?: { path: string };
			madeWithAi?: boolean;
		};
		tiktok: {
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
		linkedin: {
			postAsImagesCarousel: boolean;
			carouselName?: string;
			crossAccountPlugs?: CrossAccountPlugState[];
		};
		x: {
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
			crossAccountPlugs?: CrossAccountPlugState[];
		};
		devto: {
			title: string;
			canonical?: string;
			organization?: number;
			series?: string;
			tags: DevtoTagOption[];
			mainImage?: { path: string };
			articleStatus?: DevtoArticleStatus;
			aiDisclosureLevel?: DevtoAiDisclosureLevel;
		};
		skool: {
			title: string;
			group: string;
			groupLabel?: string;
			groupSlug?: string;
			label?: string;
			labelLabel?: string;
		};
		reddit: {
			subreddit: string;
			title: string;
		};
		bluesky: {
			linkUrl?: string;
			linkTitle?: string;
			linkDescription?: string;
			quoteUrl?: string;
			threadGate?: BlueskyThreadGateSetting;
		};
	};

	type CrossAccountPlugDefinition = {
		identifier: string;
		title: string;
		description: string;
		pickIntegration?: string[];
		fields?: Array<{
			name: string;
			description: string;
			type: string;
			placeholder: string;
		}>;
	};

	type Props = {
		open?: boolean;
		channel: CreateSocialPostChannelViewModel;
		allChannels?: CreateSocialPostChannelViewModel[];
		value?: Partial<ProviderSettings>;
		onChange: (next: Partial<ProviderSettings>) => void;
		organizationId?: string | null;
		uploadUid?: string;
		disabled?: boolean;
		/** When true, render the open panel inline (for landing previews) instead of a fixed overlay. */
		embedded?: boolean;
		/** Shorter nested editors for landing previews. */
		compactEditors?: boolean;
		/** Static internal-plug catalog for landing mocks (skips API fetch when set). */
		crossAccountPlugDefinitionsOverride?: CrossAccountPlugDefinition[];
		/** Landing cross-account bento: only render cross-account plug controls. */
		panelScope?: 'full' | 'crossAccountPlugsOnly';
		deferredCoverPreviewUrl?: string | null;
		onStageDeferredProviderCover?: (file: File) => void;
		onClearDeferredProviderCover?: () => void;
	};

	let {
		open = $bindable(false),
		channel,
		allChannels = [],
		value = {},
		onChange,
		organizationId = null,
		uploadUid = '',
		disabled = false,
		embedded = false,
		compactEditors = false,
		crossAccountPlugDefinitionsOverride = undefined,
		panelScope = 'full',
		deferredCoverPreviewUrl = null,
		onStageDeferredProviderCover = undefined,
		onClearDeferredProviderCover = undefined
	}: Props = $props();

	const identifier = $derived((channel.identifier ?? '').toLowerCase());
	const title = $derived(`${channel.name} Settings`);

	let threadsEnabled = $state(false);
	let threadsMessage = $state("That's a wrap!");
	let threadsMadeWithAi = $state(false);
	let igPlugEnabled = $state(false);
	let igPlugDelaySeconds = $state(120);
	let igPlugMessage = $state('');

	let igPostType = $state<'post' | 'story'>('post');
	let igCollaborators = $state<string[]>([]);
	let igTrialReel = $state(false);
	let igGraduationStrategy = $state<'MANUAL' | 'SS_PERFORMANCE'>('MANUAL');
	let igIsAiGenerated = $state(false);

	let fbPostType = $state<'post' | 'story'>('post');
	let fbUrl = $state('');
	let fbIsAiGenerated = $state(false);

	let ytTitle = $state('');
	let ytType = $state<'public' | 'private' | 'unlisted'>('public');
	let ytMadeForKids = $state<'yes' | 'no'>('no');
	let ytMadeWithAi = $state(false);
	let ytTags = $state<YoutubeTagOption[]>([]);
	let ytThumbnail = $state<{ path: string } | undefined>(undefined);

	let ttPrivacyLevel = $state<TiktokPrivacyLevel>('PUBLIC_TO_EVERYONE');
	let ttPostingMethod = $state<TiktokContentPostingMethod>('DIRECT_POST');
	let ttTitle = $state('');
	let ttDuet = $state(true);
	let ttStitch = $state(true);
	let ttComment = $state(true);
	let ttAutoAddMusic = $state(false);
	let ttBrandContent = $state(false);
	let ttBrandOrganic = $state(false);
	let ttVideoMadeWithAi = $state(false);

	let liCarousel = $state(false);
	let liCarouselName = $state('');
	let threadsCrossAccountPlugs = $state<CrossAccountPlugState[]>([]);
	let liCrossAccountPlugs = $state<CrossAccountPlugState[]>([]);
	let xCrossAccountPlugs = $state<CrossAccountPlugState[]>([]);

	let xPostType = $state<XPostType>('post');
	let xArticleTitle = $state('');
	let xArticleStatus = $state<XArticleStatus | ''>('');
	let xArticleCover = $state<XArticleCover | undefined>(undefined);
	let xWhoCanReply = $state<XReplySetting | ''>('');
	let xCommunityUrl = $state('');
	let xMadeWithAi = $state(false);
	let xPaidPartnership = $state(false);
	let xFinisherEnabled = $state(false);
	let xFinisherMessage = $state("That's a wrap!");

	let dtTitle = $state('');
	let dtCanonical = $state('');
	let dtOrganization = $state<number | undefined>(undefined);
	let dtSeries = $state('');
	let dtTags = $state<DevtoTagOption[]>([]);
	let dtArticleStatus = $state<DevtoArticleStatus>('published');
	let dtAiDisclosureLevel = $state<DevtoAiDisclosureLevel>('not_disclosed');
	let dtMainImage = $state<{ path: string } | undefined>(undefined);

	let skTitle = $state('');
	let skGroup = $state('');
	let skGroupLabel = $state('');
	let skGroupSlug = $state('');
	let skLabel = $state('');
	let skLabelLabel = $state('');

	let rdSubreddit = $state('');
	let rdTitle = $state('');

	let bskyLinkUrl = $state('');
	let bskyLinkTitle = $state('');
	let bskyLinkDescription = $state('');
	let bskyQuoteUrl = $state('');
	let bskyThreadGate = $state<BlueskyThreadGateSetting>('everyone');

	let crossAccountPlugDefs = $state<CrossAccountPlugDefinition[]>([]);

	const crossAccountDefsProviderKey = $derived.by(() => {
		if (identifier === 'threads') return 'threads';
		if (identifier === 'x') return 'x';
		if (identifier === 'linkedin' || identifier === 'linkedin-page') return 'linkedin';
		return null;
	});

	$effect(() => {
		const override = crossAccountPlugDefinitionsOverride;
		if (override) {
			crossAccountPlugDefs = override;
			return;
		}
		const providerKey = crossAccountDefsProviderKey;
		const orgId = organizationId;
		if (!providerKey || !orgId) {
			crossAccountPlugDefs = [];
			return;
		}
		void integrationsRepository.getInternalPlugDefinitions(orgId, providerKey).then((defs) => {
			crossAccountPlugDefs = defs.filter((d) => (d.pickIntegration?.length ?? 0) > 0);
		});
	});

	// Pull values from the passed value object.
	$effect(() => {
		const s = value as Partial<ProviderSettings>;
		if (s.threads) {
			threadsEnabled = s.threads.enabled;
			threadsMessage = s.threads.message;
			const ig = s.threads.internalEngagementPlug;
			if (ig && typeof ig === 'object') {
				igPlugEnabled = ig.enabled === true;
				igPlugDelaySeconds =
					typeof ig.delaySeconds === 'number' && Number.isFinite(ig.delaySeconds) ? ig.delaySeconds : 120;
				igPlugMessage = typeof ig.message === 'string' ? ig.message : '';
			} else {
				igPlugEnabled = false;
				igPlugDelaySeconds = 120;
				igPlugMessage = '';
			}
			threadsCrossAccountPlugs = Array.isArray(s.threads.crossAccountPlugs)
				? (s.threads.crossAccountPlugs as CrossAccountPlugState[])
				: [];
			const thAi = s.threads as {
				madeWithAi?: unknown;
				made_with_ai?: unknown;
			};
			threadsMadeWithAi =
				thAi.madeWithAi === true ||
				thAi.made_with_ai === true ||
				(s as { made_with_ai?: unknown }).made_with_ai === true ||
				(s as { madeWithAi?: unknown }).madeWithAi === true;
		} else if (identifier === 'threads') {
			threadsMadeWithAi =
				(s as { made_with_ai?: unknown }).made_with_ai === true ||
				(s as { madeWithAi?: unknown }).madeWithAi === true;
		}
		if (s.instagram) {
			const pt = (s.instagram as any).postType;
			igPostType = pt === 'story' ? 'story' : 'post';
			igCollaborators = Array.isArray(s.instagram.collaborators)
				? s.instagram.collaborators
				: typeof (s.instagram as any).collaborators === 'string'
					? (s.instagram as any).collaborators
							.split(',')
							.map((x: string) => x.trim())
							.filter(Boolean)
					: [];
			igTrialReel = s.instagram.trialReel === true;
			const gs = (s.instagram as { graduationStrategy?: unknown }).graduationStrategy;
			igGraduationStrategy = gs === 'SS_PERFORMANCE' ? 'SS_PERFORMANCE' : 'MANUAL';
			const igAi = s.instagram as {
				isAiGenerated?: unknown;
				is_ai_generated?: unknown;
			};
			igIsAiGenerated = igAi.isAiGenerated === true || igAi.is_ai_generated === true;
		}
		if (s.facebook && typeof s.facebook === 'object') {
			const fb = s.facebook as {
				postType?: unknown;
				url?: unknown;
				isAiGenerated?: unknown;
				is_ai_generated?: unknown;
			};
			const pt = fb.postType;
			fbPostType = pt === 'story' ? 'story' : 'post';
			fbUrl = typeof fb.url === 'string' ? fb.url : '';
			fbIsAiGenerated = fb.isAiGenerated === true || fb.is_ai_generated === true;
		} else if (typeof (s as { url?: unknown }).url === 'string') {
			fbUrl = (s as { url: string }).url;
		} else {
			fbUrl = '';
		}
		const flatPostType =
			(s as { postType?: unknown }).postType ?? (s as { post_type?: unknown }).post_type;
		if (!(s.facebook && typeof s.facebook === 'object')) {
			fbPostType = flatPostType === 'story' ? 'story' : 'post';
		}
		const flatAi =
			(s as { isAiGenerated?: unknown; is_ai_generated?: unknown }).isAiGenerated === true ||
			(s as { is_ai_generated?: unknown }).is_ai_generated === true;
		if (flatAi) fbIsAiGenerated = true;
		if (s.youtube && typeof s.youtube === 'object') {
			ytTitle = typeof s.youtube.title === 'string' ? s.youtube.title : '';
			const pt = s.youtube.type;
			ytType = pt === 'private' || pt === 'unlisted' ? pt : 'public';
			ytMadeForKids = s.youtube.selfDeclaredMadeForKids === 'yes' ? 'yes' : 'no';
			const ytAi = s.youtube as {
				madeWithAi?: unknown;
				made_with_ai?: unknown;
			};
			ytMadeWithAi =
				ytAi.madeWithAi === true ||
				ytAi.made_with_ai === true ||
				(s as { made_with_ai?: unknown }).made_with_ai === true ||
				(s as { madeWithAi?: unknown }).madeWithAi === true;
			ytTags = Array.isArray(s.youtube.tags) ? s.youtube.tags : [];
			ytThumbnail =
				s.youtube.thumbnail &&
				typeof s.youtube.thumbnail === 'object' &&
				typeof s.youtube.thumbnail.path === 'string'
					? { path: s.youtube.thumbnail.path }
					: undefined;
		} else {
			ytTitle = typeof (s as { title?: unknown }).title === 'string' ? (s as { title: string }).title : '';
			const flatType = (s as { type?: unknown }).type;
			ytType =
				flatType === 'private' || flatType === 'unlisted' || flatType === 'public' ? flatType : 'public';
			const flatKids = (s as { selfDeclaredMadeForKids?: unknown }).selfDeclaredMadeForKids;
			ytMadeForKids = flatKids === 'yes' ? 'yes' : 'no';
			ytTags = Array.isArray((s as { tags?: unknown }).tags)
				? ((s as { tags: YoutubeTagOption[] }).tags ?? [])
				: [];
			const flatThumb = (s as { thumbnail?: { path?: string } }).thumbnail;
			ytThumbnail =
				flatThumb && typeof flatThumb.path === 'string' ? { path: flatThumb.path } : undefined;
			ytMadeWithAi =
				(s as { made_with_ai?: unknown }).made_with_ai === true ||
				(s as { madeWithAi?: unknown }).madeWithAi === true;
		}
		if (s.tiktok && typeof s.tiktok === 'object') {
			const pl = s.tiktok.privacy_level;
			ttPrivacyLevel =
				pl === 'MUTUAL_FOLLOW_FRIENDS' || pl === 'FOLLOWER_OF_CREATOR' || pl === 'SELF_ONLY'
					? pl
					: 'PUBLIC_TO_EVERYONE';
			const pm = s.tiktok.content_posting_method;
			ttPostingMethod = pm === 'UPLOAD' ? 'UPLOAD' : 'DIRECT_POST';
			ttTitle = typeof s.tiktok.title === 'string' ? s.tiktok.title : '';
			ttDuet = s.tiktok.duet !== false;
			ttStitch = s.tiktok.stitch !== false;
			ttComment = s.tiktok.comment !== false;
			ttAutoAddMusic = s.tiktok.autoAddMusic === true;
			ttBrandContent = s.tiktok.brand_content_toggle === true;
			ttBrandOrganic = s.tiktok.brand_organic_toggle === true;
			ttVideoMadeWithAi = s.tiktok.video_made_with_ai === true;
		} else {
			const flat = s as Record<string, unknown>;
			const pl = flat.privacy_level ?? flat.privacyLevel;
			ttPrivacyLevel =
				pl === 'MUTUAL_FOLLOW_FRIENDS' || pl === 'FOLLOWER_OF_CREATOR' || pl === 'SELF_ONLY'
					? pl
					: 'PUBLIC_TO_EVERYONE';
			const pm = flat.content_posting_method ?? flat.contentPostingMethod;
			ttPostingMethod = pm === 'UPLOAD' || pm === 'MEDIA_UPLOAD' ? 'UPLOAD' : 'DIRECT_POST';
			ttTitle = typeof flat.title === 'string' ? flat.title : '';
			ttDuet = flat.duet !== false;
			ttStitch = flat.stitch !== false;
			ttComment = flat.comment !== false;
			ttAutoAddMusic = flat.autoAddMusic === true || flat.auto_add_music === true;
			ttBrandContent = flat.brand_content_toggle === true || flat.brandContentToggle === true;
			ttBrandOrganic = flat.brand_organic_toggle === true || flat.brandOrganicToggle === true;
			ttVideoMadeWithAi = flat.video_made_with_ai === true || flat.videoMadeWithAi === true;
		}
		if (s.linkedin && typeof s.linkedin === 'object') {
			liCarousel = s.linkedin.postAsImagesCarousel === true;
			liCarouselName = typeof s.linkedin.carouselName === 'string' ? s.linkedin.carouselName : '';
			liCrossAccountPlugs = Array.isArray(s.linkedin.crossAccountPlugs)
				? (s.linkedin.crossAccountPlugs as CrossAccountPlugState[])
				: [];
		} else {
			const flat = s as Record<string, unknown>;
			liCarousel =
				flat.post_as_images_carousel === true ||
				flat.postAsImagesCarousel === true ||
				flat.post_as_images_carousel === 'true';
			liCarouselName =
				typeof flat.carousel_name === 'string'
					? flat.carousel_name
					: typeof flat.carouselName === 'string'
						? flat.carouselName
						: '';
			liCrossAccountPlugs = [];
		}
		if (s.x && typeof s.x === 'object') {
			const pt = (s.x as { postType?: unknown }).postType;
			xPostType = pt === 'article' ? 'article' : 'post';
			xArticleTitle =
				typeof (s.x as { articleTitle?: unknown }).articleTitle === 'string'
					? (s.x as { articleTitle: string }).articleTitle
					: '';
			const as = (s.x as { articleStatus?: unknown }).articleStatus;
			xArticleStatus = as === 'draft' || as === 'published' ? as : '';
			const cover = (s.x as { articleCover?: { path?: string } }).articleCover;
			xArticleCover =
				cover && typeof cover.path === 'string' ? { path: cover.path } : undefined;
			const who = (s.x as { whoCanReplyPost?: unknown }).whoCanReplyPost;
			xWhoCanReply =
				who === 'following' ||
				who === 'mentionedUsers' ||
				who === 'subscribers' ||
				who === 'verified'
					? who
					: '';
			xCommunityUrl =
				typeof (s.x as { communityUrl?: unknown }).communityUrl === 'string'
					? (s.x as { communityUrl: string }).communityUrl
					: '';
			xMadeWithAi = (s.x as { madeWithAi?: unknown }).madeWithAi === true;
			xPaidPartnership = (s.x as { paidPartnership?: unknown }).paidPartnership === true;
			xFinisherEnabled = (s.x as { enabled?: unknown }).enabled === true;
			xFinisherMessage =
				typeof (s.x as { message?: unknown }).message === 'string'
					? (s.x as { message: string }).message
					: "That's a wrap!";
			xCrossAccountPlugs = Array.isArray((s.x as { crossAccountPlugs?: unknown }).crossAccountPlugs)
				? ((s.x as { crossAccountPlugs: CrossAccountPlugState[] }).crossAccountPlugs ?? [])
				: [];
		} else {
			const flat = s as Record<string, unknown>;
			const flatPostType = flat.post_type ?? flat.postType;
			xPostType = flatPostType === 'article' ? 'article' : 'post';
			xArticleTitle =
				typeof flat.article_title === 'string'
					? flat.article_title
					: typeof flat.articleTitle === 'string'
						? flat.articleTitle
						: '';
			const flatArticleStatus = flat.article_status ?? flat.articleStatus;
			xArticleStatus =
				flatArticleStatus === 'draft' || flatArticleStatus === 'published'
					? flatArticleStatus
					: '';
			const flatCover = flat.article_cover ?? flat.articleCover;
			if (typeof flatCover === 'string' && flatCover.trim()) {
				xArticleCover = { path: flatCover.trim() };
			} else if (
				flatCover &&
				typeof flatCover === 'object' &&
				typeof (flatCover as { path?: string }).path === 'string'
			) {
				xArticleCover = { path: (flatCover as { path: string }).path };
			} else {
				xArticleCover = undefined;
			}
			const flatWho = flat.who_can_reply_post ?? flat.whoCanReplyPost;
			xWhoCanReply =
				flatWho === 'following' ||
				flatWho === 'mentionedUsers' ||
				flatWho === 'subscribers' ||
				flatWho === 'verified'
					? flatWho
					: '';
			xCommunityUrl =
				typeof flat.community === 'string'
					? flat.community
					: typeof flat.community_url === 'string'
						? flat.community_url
						: '';
			xMadeWithAi = flat.made_with_ai === true || flat.madeWithAi === true;
			xPaidPartnership = flat.paid_partnership === true || flat.paidPartnership === true;
			xFinisherEnabled = false;
			xFinisherMessage = "That's a wrap!";
			xCrossAccountPlugs = [];
		}
		if (s.devto && typeof s.devto === 'object') {
			const launch = readDevtoLaunchSettings(s as Record<string, unknown>);
			dtTitle = launch.title;
			dtCanonical = launch.canonical ?? '';
			dtOrganization = launch.organization;
			dtSeries = launch.series ?? '';
			dtTags = launch.tags;
			dtArticleStatus = launch.articleStatus ?? 'published';
			dtAiDisclosureLevel = launch.aiDisclosureLevel ?? 'not_disclosed';
			dtMainImage = launch.mainImage;
		} else {
			dtTitle = '';
			dtCanonical = '';
			dtOrganization = undefined;
			dtSeries = '';
			dtTags = [];
			const flatDevto = readDevtoLaunchSettings(s as Record<string, unknown>);
			dtArticleStatus = flatDevto.articleStatus ?? 'published';
			dtAiDisclosureLevel = flatDevto.aiDisclosureLevel ?? 'not_disclosed';
			dtMainImage = undefined;
		}
		if (s.skool && typeof s.skool === 'object') {
			skTitle = typeof s.skool.title === 'string' ? s.skool.title : '';
			skGroup = typeof s.skool.group === 'string' ? s.skool.group : '';
			skGroupLabel = typeof s.skool.groupLabel === 'string' ? s.skool.groupLabel : '';
			skGroupSlug = typeof s.skool.groupSlug === 'string' ? s.skool.groupSlug : '';
			skLabel = typeof s.skool.label === 'string' ? s.skool.label : '';
			skLabelLabel = typeof s.skool.labelLabel === 'string' ? s.skool.labelLabel : '';
		} else {
			skTitle = '';
			skGroup = '';
			skGroupLabel = '';
			skGroupSlug = '';
			skLabel = '';
			skLabelLabel = '';
		}
		const redditSettings = readRedditLaunchSettings(s as Record<string, unknown>);
		rdSubreddit = redditSettings.subreddit;
		rdTitle = redditSettings.title;
		if (s.bluesky && typeof s.bluesky === 'object') {
			bskyLinkUrl = typeof s.bluesky.linkUrl === 'string' ? s.bluesky.linkUrl : '';
			bskyLinkTitle = typeof s.bluesky.linkTitle === 'string' ? s.bluesky.linkTitle : '';
			bskyLinkDescription =
				typeof s.bluesky.linkDescription === 'string' ? s.bluesky.linkDescription : '';
			bskyQuoteUrl = typeof s.bluesky.quoteUrl === 'string' ? s.bluesky.quoteUrl : '';
			const tg = s.bluesky.threadGate;
			bskyThreadGate =
				tg === 'mentioned' ||
				tg === 'following' ||
				tg === 'followers' ||
				tg === 'nobody' ?
					tg
				:	'everyone';
		} else {
			bskyLinkUrl = '';
			bskyLinkTitle = '';
			bskyLinkDescription = '';
			bskyQuoteUrl = '';
			bskyThreadGate = 'everyone';
		}
	});

	let lastEmitted = $state('');
	$effect(() => {
		let next: Partial<ProviderSettings> = {};
		if (identifier === 'threads') {
			const activeThreadsCrossPlugs = threadsCrossAccountPlugs.filter(
				(p) => p.enabled && p.integrationIds.length > 0
			);
			next = {
				threads: {
					enabled: threadsEnabled,
					message: threadsMessage,
					internalEngagementPlug: {
						enabled: igPlugEnabled,
						delaySeconds: igPlugDelaySeconds,
						message: igPlugMessage,
						plugName: 'threads-internal-follow-up',
						integrationId: channel.id
					},
					...(activeThreadsCrossPlugs.length ? { crossAccountPlugs: activeThreadsCrossPlugs } : {}),
					...(threadsMadeWithAi ? { madeWithAi: true } : {})
				}
			};
		} else if (identifier.startsWith('instagram')) {
			next = {
				instagram: {
					postType: igPostType,
					collaborators: igCollaborators,
					trialReel: igTrialReel,
					graduationStrategy: igGraduationStrategy,
					...(igIsAiGenerated ? { isAiGenerated: true } : {})
				}
			};
		} else if (identifier === 'facebook') {
			next = {
				facebook: {
					postType: fbPostType,
					...(fbPostType !== 'story' ? { url: fbUrl.trim() } : {}),
					...(fbPostType !== 'story' && fbIsAiGenerated ? { isAiGenerated: true } : {}),
					...(fbPostType === 'story' ? { replies: [] } : {})
				}
			};
		} else if (identifier === 'youtube') {
			next = {
				youtube: {
					title: ytTitle.trim(),
					type: ytType,
					selfDeclaredMadeForKids: ytMadeForKids,
					tags: ytTags,
					...(ytThumbnail?.path ? { thumbnail: ytThumbnail } : {}),
					...(ytMadeWithAi ? { madeWithAi: true } : {})
				}
			};
		} else if (identifier === 'tiktok') {
			next = {
				tiktok: {
					privacy_level: ttPrivacyLevel,
					content_posting_method: ttPostingMethod,
					title: ttTitle.trim(),
					duet: ttDuet,
					stitch: ttStitch,
					comment: ttComment,
					autoAddMusic: ttAutoAddMusic,
					brand_content_toggle: ttBrandContent,
					brand_organic_toggle: ttBrandOrganic,
					video_made_with_ai: ttVideoMadeWithAi
				}
			};
		} else if (identifier === 'linkedin' || identifier === 'linkedin-page') {
			const name = liCarouselName.trim();
			const activePlugs = liCrossAccountPlugs.filter((p) => p.enabled && p.integrationIds.length > 0);
			next = {
				linkedin: {
					postAsImagesCarousel: liCarousel,
					...(name ? { carouselName: name } : {}),
					...(activePlugs.length ? { crossAccountPlugs: activePlugs } : {})
				}
			};
		} else if (identifier === 'x') {
			const activeXCrossPlugs = xCrossAccountPlugs.filter(
				(p) => p.enabled && p.integrationIds.length > 0
			);
			const articleMode = xPostType === 'article';
			const title = xArticleTitle.trim();
			next = {
				x: {
					postType: xPostType,
					...(articleMode && title ? { articleTitle: title } : {}),
					...(articleMode ? { articleStatus: xArticleStatus || 'published' } : {}),
					...(articleMode && xArticleCover?.path ? { articleCover: xArticleCover } : {}),
					...(!articleMode && xWhoCanReply ? { whoCanReplyPost: xWhoCanReply } : {}),
					...(!articleMode ? { communityUrl: xCommunityUrl.trim() } : {}),
					...(!articleMode && xMadeWithAi ? { madeWithAi: true } : {}),
					...(!articleMode && xPaidPartnership ? { paidPartnership: true } : {}),
					...(!articleMode
						? { enabled: xFinisherEnabled, message: xFinisherMessage }
						: { enabled: false, message: xFinisherMessage }),
					...(activeXCrossPlugs.length ? { crossAccountPlugs: activeXCrossPlugs } : {})
				}
			};
		} else if (identifier === 'devto') {
			const series = dtSeries.trim();
			next = {
				devto: {
					title: dtTitle.trim(),
					tags: dtTags,
					canonical: dtCanonical.trim(),
					articleStatus: dtArticleStatus || 'published',
					...(dtAiDisclosureLevel && dtAiDisclosureLevel !== 'not_disclosed'
						? { aiDisclosureLevel: dtAiDisclosureLevel }
						: {}),
					...(dtOrganization ? { organization: dtOrganization } : {}),
					...(series ? { series } : {}),
					...(dtMainImage?.path ? { mainImage: dtMainImage } : {})
				}
			};
		} else if (identifier === 'skool') {
			const group = skGroup.trim();
			const groupLabel = skGroupLabel.trim();
			const groupSlug = skGroupSlug.trim();
			const label = skLabel.trim();
			const labelLabel = skLabelLabel.trim();
			next = {
				skool: {
					title: skTitle.trim(),
					group,
					...(groupLabel ? { groupLabel } : {}),
					...(groupSlug ? { groupSlug } : {}),
					...(label && label !== 'none' ? { label } : {}),
					...(labelLabel ? { labelLabel } : {})
				}
			};
		} else if (identifier === 'reddit') {
			const subreddit = normalizeSubredditInput(rdSubreddit);
			const title = rdTitle.trim();
			next = {
				reddit: {
					subreddit,
					title
				}
			};
		} else if (identifier === 'bluesky') {
			next = {
				bluesky: {
					threadGate: bskyThreadGate,
					quoteUrl: bskyQuoteUrl.trim(),
					linkUrl: bskyLinkUrl.trim(),
					linkTitle: bskyLinkTitle.trim(),
					linkDescription: bskyLinkDescription.trim()
				}
			};
		} else {
			return;
		}
		const sig = JSON.stringify(next);
		if (sig === lastEmitted) return;
		lastEmitted = sig;
		onChange(next);
	});
</script>

<!-- Trigger bar (inline). When opened, we render a full overlay panel (or embedded panel). -->
{#if !(embedded && open)}
	<Accordion.Root class="w-full">
		<Accordion.Item bind:open class="rounded-lg overflow-hidden border border-base-300">
			<Accordion.Trigger
				class="bg-[#5b2dd6] text-white flex w-full items-center justify-between px-4 py-3 text-sm font-semibold"
			>
				<span class="inline-flex items-center gap-2">
					<AbstractIcon name={icons.Cog.name} class="size-4" width="16" height="16" />
					{title}
				</span>
				<AbstractIcon name={open ? icons.ChevronUp.name : icons.ChevronDown.name} class="size-4" width="16" height="16" />
			</Accordion.Trigger>
		</Accordion.Item>
	</Accordion.Root>
{/if}

{#snippet settingsPanelBody()}
	{#if identifier === 'threads'}
		{#if panelScope !== 'crossAccountPlugsOnly'}
			<ThreadFinisher
				bind:enabled={threadsEnabled}
				bind:message={threadsMessage}
				{disabled}
				compact={compactEditors}
			/>
			<SameAccountEngagementPlug
				bind:enabled={igPlugEnabled}
				bind:delaySeconds={igPlugDelaySeconds}
				bind:message={igPlugMessage}
				{disabled}
				compact={compactEditors}
			/>
			<ThreadsAiDisclosure bind:madeWithAi={threadsMadeWithAi} {disabled} />
		{/if}
		<CrossAccountPlugs
			currentChannel={channel}
			allChannels={allChannels}
			plugs={crossAccountPlugDefs}
			bind:value={threadsCrossAccountPlugs}
			{disabled}
			compact={compactEditors}
		/>
	{:else if identifier.startsWith('instagram')}
		<InstagramCollaborators
			bind:postType={igPostType}
			bind:collaborators={igCollaborators}
			bind:trialReel={igTrialReel}
			bind:graduationStrategy={igGraduationStrategy}
			bind:isAiGenerated={igIsAiGenerated}
			{disabled}
		/>
	{:else if identifier === 'facebook'}
		<FacebookSettings
			bind:postType={fbPostType}
			bind:url={fbUrl}
			bind:isAiGenerated={fbIsAiGenerated}
			{disabled}
		/>
	{:else if identifier === 'youtube'}
		<YoutubeSettings
			bind:title={ytTitle}
			bind:type={ytType}
			bind:selfDeclaredMadeForKids={ytMadeForKids}
			bind:madeWithAi={ytMadeWithAi}
			bind:tags={ytTags}
			bind:thumbnail={ytThumbnail}
			{organizationId}
			{uploadUid}
			{disabled}
			{deferredCoverPreviewUrl}
			onStageDeferredCover={onStageDeferredProviderCover}
			onClearDeferredCover={onClearDeferredProviderCover}
		/>
	{:else if identifier === 'tiktok'}
		<TiktokSettings
			bind:privacyLevel={ttPrivacyLevel}
			bind:contentPostingMethod={ttPostingMethod}
			bind:title={ttTitle}
			bind:duet={ttDuet}
			bind:stitch={ttStitch}
			bind:comment={ttComment}
			bind:autoAddMusic={ttAutoAddMusic}
			bind:brandContentToggle={ttBrandContent}
			bind:brandOrganicToggle={ttBrandOrganic}
			bind:videoMadeWithAi={ttVideoMadeWithAi}
			{disabled}
		/>
	{:else if identifier === 'linkedin' || identifier === 'linkedin-page'}
		{#if panelScope !== 'crossAccountPlugsOnly'}
			<LinkedInSettings
				bind:postAsImagesCarousel={liCarousel}
				bind:carouselName={liCarouselName}
				showCarousel={true}
			/>
		{/if}
		<CrossAccountPlugs
			currentChannel={channel}
			allChannels={allChannels}
			plugs={crossAccountPlugDefs}
			bind:value={liCrossAccountPlugs}
			{disabled}
			compact={compactEditors}
		/>
	{:else if identifier === 'x'}
		{#if panelScope !== 'crossAccountPlugsOnly'}
			<XSettings
				bind:postType={xPostType}
				bind:articleTitle={xArticleTitle}
				bind:articleStatus={xArticleStatus}
				bind:articleCover={xArticleCover}
				bind:whoCanReplyPost={xWhoCanReply}
				bind:communityUrl={xCommunityUrl}
				bind:madeWithAi={xMadeWithAi}
				bind:paidPartnership={xPaidPartnership}
				{organizationId}
				{uploadUid}
				{disabled}
				{deferredCoverPreviewUrl}
				onStageDeferredCover={onStageDeferredProviderCover}
				onClearDeferredCover={onClearDeferredProviderCover}
			/>
			{#if xPostType !== 'article'}
				<ThreadFinisher
					bind:enabled={xFinisherEnabled}
					bind:message={xFinisherMessage}
					{disabled}
					compact={compactEditors}
					softCharLimit={280}
				/>
			{/if}
		{/if}
		<CrossAccountPlugs
			currentChannel={channel}
			allChannels={allChannels}
			plugs={crossAccountPlugDefs}
			bind:value={xCrossAccountPlugs}
			{disabled}
			compact={compactEditors}
		/>
	{:else if identifier === 'devto'}
		<DevtoSettings
			bind:title={dtTitle}
			bind:canonical={dtCanonical}
			bind:organization={dtOrganization}
			bind:series={dtSeries}
			bind:tags={dtTags}
			bind:articleStatus={dtArticleStatus}
			bind:aiDisclosureLevel={dtAiDisclosureLevel}
			bind:mainImage={dtMainImage}
			{organizationId}
			integrationId={channel.id}
			{deferredCoverPreviewUrl}
			onStageDeferredCover={onStageDeferredProviderCover}
			onClearDeferredCover={onClearDeferredProviderCover}
			{uploadUid}
			{disabled}
		/>
	{:else if identifier === 'skool'}
		<SkoolSettings
			bind:title={skTitle}
			bind:group={skGroup}
			bind:groupLabel={skGroupLabel}
			bind:groupSlug={skGroupSlug}
			bind:label={skLabel}
			bind:labelLabel={skLabelLabel}
			{organizationId}
			integrationId={channel.id}
			{disabled}
		/>
	{:else if identifier === 'reddit'}
		<RedditSettings bind:subreddit={rdSubreddit} bind:title={rdTitle} {disabled} />
	{:else if identifier === 'bluesky'}
		<BlueskySettings
			bind:linkUrl={bskyLinkUrl}
			bind:linkTitle={bskyLinkTitle}
			bind:linkDescription={bskyLinkDescription}
			bind:quoteUrl={bskyQuoteUrl}
			bind:threadGate={bskyThreadGate}
		/>
	{:else}
		<p class="text-sm text-base-content/60">No settings available for this provider yet.</p>
	{/if}
{/snippet}

{#if open}
	{#if embedded}
		<div class="bg-base-100 w-full overflow-hidden rounded-xl border border-base-300 shadow-lg">
			<div class="bg-[#5b2dd6] flex items-center justify-between px-4 py-3 text-sm font-semibold text-white">
				<span class="inline-flex items-center gap-2">
					<AbstractIcon name={icons.Cog.name} class="size-4" width="16" height="16" />
					{title}
				</span>
			</div>

			<div class="p-4 sm:p-6">
				{@render settingsPanelBody()}
			</div>
		</div>
	{:else}
		<!-- Backdrop covers the whole modal context (and beyond), like original. -->
		<div class="fixed inset-0 z-[1000] bg-black/75" onclick={() => (open = false)} aria-hidden="true"></div>

		<!-- Panel: full-height, top-aligned, dark enough to hide underlying UI. -->
		<div class="fixed inset-0 z-[1001] flex items-start justify-center p-4 sm:p-6">
			<div class="bg-base-100 w-full max-w-[min(100vw-2rem,980px)] overflow-hidden rounded-xl shadow-2xl">
				<div class="bg-[#5b2dd6] flex items-center justify-between px-4 py-3 text-sm font-semibold text-white">
					<span class="inline-flex items-center gap-2">
						<AbstractIcon name={icons.Cog.name} class="size-4" width="16" height="16" />
						{title}
					</span>
					<button
						type="button"
						class="rounded-md p-2 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60"
						onclick={() => (open = false)}
						aria-label="Close settings"
					>
						<AbstractIcon name={icons.X2.name} class="size-5" width="20" height="20" />
					</button>
				</div>

				<div class="max-h-[calc(100vh-8rem)] overflow-y-auto p-4 sm:p-6">
					{@render settingsPanelBody()}
				</div>
			</div>
		</div>
	{/if}
{/if}

