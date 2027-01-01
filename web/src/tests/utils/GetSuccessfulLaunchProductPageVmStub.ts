import type {
	LaunchShowcaseProductPageViewModel,
	LaunchShowcaseProductPublicProfileViewModel
} from '$lib/launch-showcase/launch-showcase.types';

import { GetSuccessfulLaunchShowcaseNoteVmStub } from '$tests/utils/GetSuccessfulLaunchShowcaseNoteVmStub';

/** Full public profile for the approved `openquok-chart-demo` chart listing. */
export function GetSuccessfulLaunchProductPageProfileVmStub(
	overrides: Partial<LaunchShowcaseProductPublicProfileViewModel> = {}
): LaunchShowcaseProductPublicProfileViewModel {
	return {
		name: 'OpenQuok',
		tagline: 'Save hours: agentic social scheduling and directory launch.',
		description:
			'<p>OpenQuok is a Content OS for <strong>social scheduling</strong> and directory launch. Plan, draft, and approve posts from one workspace.</p>',
		websiteUrl: 'https://www.openquok.com',
		logoUrl: 'https://www.openquok.com/pwa/favicon-512.png',
		galleryUrls: [
			'https://www.openquok.com/og/og_1200x630.png',
			'https://www.openquok.com/og/og_1080x1080.png'
		],
		pricingLabel: 'Freemium',
		pricingType: 'freemium',
		pricingPage: {
			summary: 'Cloud plans plus self-hosting for teams that need control.',
			sourceUrl: 'https://www.openquok.com/pricing',
			verifiedAt: '2026-01-01T12:00:00.000Z',
			plans: [
				{
					name: 'Launchpad',
					priceAmount: 0,
					priceCurrency: 'USD',
					pricePeriod: 'month',
					priceDisplay: 'Free tier',
					description: 'Core scheduling for solo founders',
					features: ['Calendar', 'Multi-channel drafts'],
					highlighted: false,
					sortOrder: 0
				},
				{
					name: 'Growth',
					priceAmount: 29,
					priceCurrency: 'USD',
					pricePeriod: 'month',
					priceDisplay: '$29 / month',
					description: 'Workspaces and directory launch tooling',
					features: ['Approvals', 'Directory autofill', 'Agent CLI'],
					highlighted: true,
					sortOrder: 1
				}
			]
		},
		tags: ['SaaS', 'Developer tools', 'Social media'],
		launchVideoUrl: 'https://www.youtube.com/watch?v=iKNimZ9FBu8',
		categories: ['SaaS', 'Marketing automation'],
		useCases: ['Social scheduling', 'Directory launch', 'Agentic publishing'],
		targetAudiences: ['Indie founders', 'Marketing teams', 'Developer advocates'],
		platforms: ['Web', 'CLI', 'Browser extension'],
		techStack: ['TypeScript', 'Svelte', 'Node.js'],
		alternatives: ['Buffer', 'Hootsuite'],
		isOpenSource: true,
		repositoryUrl: 'https://github.com/Ratimon/openquok-monorepo',
		socialLinks: [
			{ key: 'x', label: 'X', url: 'https://x.com/openquok' },
			{ key: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@openquok' }
		],
		acquisitionListed: false,
		askingPriceUsd: null,
		sellingReason: null,
		productPageFaq: [
			{
				question: 'Is OpenQuok free to start?',
				answer: 'Yes. The Launchpad tier is free; paid plans add workspaces and directory automation.'
			},
			{
				question: 'Which social channels are supported?',
				answer: 'Meta, LinkedIn, X, YouTube, TikTok, Threads, Bluesky, and more from the channels catalog.'
			}
		],
		...overrides
	};
}

/**
 * Sparse profile for edge cases: SEO falls back to stripped HTML, empty discovery chips,
 * and JSON-LD category from tags only.
 */
export function GetSparseLaunchProductPageProfileVmStub(
	overrides: Partial<LaunchShowcaseProductPublicProfileViewModel> = {}
): LaunchShowcaseProductPublicProfileViewModel {
	return {
		name: 'Stealth Listing',
		tagline: null,
		description: '<p>Only an <em>HTML</em> blurb until marketing copy ships.</p>',
		websiteUrl: 'https://stealth.example',
		logoUrl: null,
		galleryUrls: [],
		pricingLabel: null,
		pricingType: null,
		pricingPage: { summary: null, sourceUrl: null, verifiedAt: null, plans: [] },
		tags: ['SaaS'],
		launchVideoUrl: null,
		categories: [],
		useCases: [],
		targetAudiences: [],
		platforms: [],
		techStack: [],
		alternatives: [],
		isOpenSource: false,
		repositoryUrl: null,
		socialLinks: [],
		acquisitionListed: false,
		askingPriceUsd: null,
		sellingReason: null,
		productPageFaq: [],
		...overrides
	};
}

export function GetSuccessfulLaunchProductPageVmStub(
	overrides: Partial<LaunchShowcaseProductPageViewModel> = {}
): LaunchShowcaseProductPageViewModel {
	const { profile: profileOverrides, ...restOverrides } = overrides;

	return {
		slug: 'openquok-chart-demo',
		status: 'approved',
		launchSku: 'free',
		approvedAt: '2026-01-01T00:00:00.000Z',
		websiteFollow: true,
		isOwnerPreview: false,
		isSharePreview: false,
		entryId: 'entry-openquok-chart-demo',
		listingOrganizationId: 'org-openquok-chart-demo',
		viewerIsOwner: false,
		viewerIsFollowing: false,
		connectedChannels: [
			{
				identifier: 'integration-x-openquok',
				platform: 'x',
				label: 'OpenQuok on X',
				displayHandle: '@openquok',
				profileUrl: 'https://x.com/openquok',
				pictureUrl: 'https://cdn.example.com/avatars/openquok-x.png'
			},
			{
				identifier: 'integration-youtube-openquok',
				platform: 'youtube',
				label: 'OpenQuok YouTube',
				displayHandle: '@openquok',
				profileUrl: 'https://www.youtube.com/@openquok',
				pictureUrl: null
			}
		],
		profile: GetSuccessfulLaunchProductPageProfileVmStub(profileOverrides),
		postGroups: [
			{
				id: 'post-group-chart-launch',
				onChart: true,
				publishedAt: '2026-01-02T18:00:00.000Z',
				posts: [
					{
						id: 'post-launch-thread',
						platform: 'x',
						title: 'Chart launch',
						caption: 'OpenQuok is live on the product chart.',
						postUrl: 'https://x.com/openquok/status/chart-launch',
						mediaKind: 'text',
						previewImageUrl: null,
						displayMode: 'apiFallback'
					},
					{
						id: 'post-launch-demo',
						platform: 'youtube',
						title: 'Product walkthrough',
						caption: null,
						postUrl: 'https://www.youtube.com/watch?v=iKNimZ9FBu8',
						mediaKind: 'video',
						previewImageUrl: null,
						displayMode: 'apiFallback'
					}
				],
				communityNotes: []
			}
		],
		...restOverrides
	};
}

/**
 * Approved listing with an initial Facebook chart post and a second follow-up Facebook post group.
 */
export function GetLaunchProductPageWithSecondFacebookPostGroupStub(
	overrides: Partial<LaunchShowcaseProductPageViewModel> = {}
): LaunchShowcaseProductPageViewModel {
	const { profile: profileOverrides, postGroups: postGroupOverrides, ...restOverrides } =
		overrides;

	const defaultPostGroups: LaunchShowcaseProductPageViewModel['postGroups'] = [
		{
			id: 'post-group-fb-launch',
			onChart: true,
			publishedAt: '2026-03-01T12:00:00.000Z',
			posts: [
				{
					id: 'post-fb-launch',
					platform: 'facebook',
					title: null,
					caption: 'ThinkRail + OpenQuok: we shipped the chart.',
					postUrl:
						'https://www.facebook.com/permalink.php?story_fbid=pfbidLaunch&id=61591368794883',
					mediaKind: 'text',
					previewImageUrl: null,
					displayMode: 'embed'
				}
			],
			communityNotes: [
				GetSuccessfulLaunchShowcaseNoteVmStub({
					id: 'note-on-fb-launch-group',
					body: 'Community note on the first Facebook chart post group for tests.'
				})
			]
		},
		{
			id: 'post-group-fb-follow-up',
			onChart: true,
			publishedAt: '2026-03-15T09:00:00.000Z',
			posts: [
				{
					id: 'post-fb-follow-up',
					platform: 'facebook',
					title: null,
					caption: 'Second Facebook update after approval.',
					postUrl:
						'https://www.facebook.com/permalink.php?story_fbid=pfbidFollowUp&id=61591368794883',
					mediaKind: 'image',
					previewImageUrl: 'https://cdn.example.com/fb-follow-up-preview.jpg',
					displayMode: 'embed'
				}
			],
			communityNotes: [
				GetSuccessfulLaunchShowcaseNoteVmStub({
					id: 'note-on-fb-follow-up-group',
					body: 'Community note on the second Facebook chart post group for tests.'
				})
			]
		}
	];

	return GetSuccessfulLaunchProductPageVmStub({
		connectedChannels: [
			{
				identifier: 'integration-facebook-openquok',
				platform: 'facebook',
				label: 'OpenQuok on Facebook',
				displayHandle: null,
				profileUrl: 'https://www.facebook.com/openquok',
				pictureUrl: null
			}
		],
		postGroups: postGroupOverrides ?? defaultPostGroups,
		profile: GetSuccessfulLaunchProductPageProfileVmStub(profileOverrides),
		...restOverrides
	});
}

/** Approved listing with TikTok video + Instagram image posts that carry persisted preview URLs. */
export function GetLaunchProductPageWithVisualPostPreviewsStub(
	overrides: Partial<LaunchShowcaseProductPageViewModel> = {}
): LaunchShowcaseProductPageViewModel {
	const { postGroups: postGroupOverrides, connectedChannels: channelOverrides, ...restOverrides } =
		overrides;

	const defaultPostGroups: LaunchShowcaseProductPageViewModel['postGroups'] = [
		{
			id: 'post-group-visual-launch',
			onChart: true,
			publishedAt: '2026-04-10T15:00:00.000Z',
			posts: [
				{
					id: 'post-tiktok-launch',
					platform: 'tiktok',
					title: null,
					caption: 'Product launch on TikTok.',
					postUrl: 'https://www.tiktok.com/@openquok/video/launch-visual',
					mediaKind: 'video',
					previewImageUrl: 'https://cdn.example.test/launch-showcase/tiktok-cover.webp',
					displayMode: 'apiFallback'
				},
				{
					id: 'post-ig-launch',
					platform: 'instagram',
					title: null,
					caption: 'Instagram launch still.',
					postUrl: 'https://www.instagram.com/p/launchVisual/',
					mediaKind: 'image',
					previewImageUrl: 'https://cdn.example.test/launch-showcase/ig-feed.webp',
					displayMode: 'embed'
				}
			],
			communityNotes: []
		}
	];

	return GetSuccessfulLaunchProductPageVmStub({
		connectedChannels: channelOverrides ?? [
			{
				identifier: 'integration-tiktok-openquok',
				platform: 'tiktok',
				label: 'OpenQuok on TikTok',
				displayHandle: '@openquok',
				profileUrl: 'https://www.tiktok.com/@openquok',
				pictureUrl: null
			},
			{
				identifier: 'integration-instagram-openquok',
				platform: 'instagram',
				label: 'OpenQuok on Instagram',
				displayHandle: '@openquok',
				profileUrl: 'https://www.instagram.com/openquok',
				pictureUrl: null
			}
		],
		postGroups: postGroupOverrides ?? defaultPostGroups,
		...restOverrides
	});
}

/** Queued / pre-approval listing — noindex paths, sparse discovery, no connected posts. */
export function GetQueuedLaunchProductPageVmStub(
	overrides: Partial<LaunchShowcaseProductPageViewModel> = {}
): LaunchShowcaseProductPageViewModel {
	const { profile: profileOverrides, ...restOverrides } = overrides;

	return GetSuccessfulLaunchProductPageVmStub({
		slug: 'stealth-draft',
		status: 'queued',
		approvedAt: null,
		connectedChannels: [],
		postGroups: [],
		profile: GetSparseLaunchProductPageProfileVmStub(profileOverrides),
		...restOverrides
	});
}