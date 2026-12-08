/** Copy-paste payloads aligned with agent openquok-core JSON examples (POST /public/posts shape). */

export const FACEBOOK_TEXT_ONLY_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Hello from our Page',
	integrationIds: ['<integration-id>']
} as const;

export const FACEBOOK_LINK_PREVIEW_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Read more on our site',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			url: 'https://example.com/article'
		}
	}
} as const;

export const FACEBOOK_MULTI_PHOTO_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Two photos, one post',
	integrationIds: ['<integration-id>'],
	media: [
		{ id: '<media-id-1>', path: 'https://cdn.example.com/a.jpg' },
		{ id: '<media-id-2>', path: 'https://cdn.example.com/b.jpg' }
	]
} as const;

export const FACEBOOK_REEL_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'New Reel on our Page',
	integrationIds: ['<integration-id>'],
	media: [{ id: '<media-id>', path: 'https://cdn.example.com/reel.mp4' }]
} as const;

export const FACEBOOK_FOLLOW_UP_COMMENT_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Main post',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			facebook: {
				replies: [{ id: 'reply-1', message: 'First comment on the post', delaySeconds: 60 }]
			}
		}
	}
} as const;

export const FACEBOOK_FOLLOW_UP_COMMENT_WITH_IMAGE_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Main post',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			facebook: {
				replies: [
					{
						id: 'reply-1',
						message: 'See the chart in this comment',
						delaySeconds: 60,
						media: [{ id: '<reply-media-id>', path: 'https://cdn.example.com/comment-image.jpg' }]
					}
				]
			}
		}
	}
} as const;

export const THREADS_TEXT_ONLY_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Launch post',
	integrationIds: ['<integration-id>']
} as const;

export const THREADS_FOLLOW_UP_REPLIES_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Thread 1/3: Why we built this',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			threads: {
				replies: [
					{ id: 'reply-1', message: 'Thread 2/3: The architecture', delaySeconds: 60 },
					{ id: 'reply-2', message: 'Thread 3/3: What is next', delaySeconds: 120 }
				]
			}
		}
	}
} as const;

export const THREADS_FOLLOW_UP_REPLY_WITH_IMAGE_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Thread 1/2: Why we built this',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			threads: {
				replies: [
					{
						id: 'reply-1',
						message: 'Thread 2/2: Architecture diagram',
						delaySeconds: 60,
						media: [{ id: '<reply-media-id>', path: 'https://cdn.example.com/reply.jpg' }]
					}
				]
			}
		}
	}
} as const;

export const THREADS_CROSS_ACCOUNT_PLUG_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Main thread from channel A',
	integrationIds: ['<integration-id-1>'],
	providerSettingsByIntegrationId: {
		'<integration-id-1>': {
			threads: {
				crossAccountPlugs: [
					{
						plugName: 'threads-cross-account-comment',
						enabled: true,
						delayMs: 120000,
						integrationIds: ['<integration-id-2>'],
						fields: {
							comment: 'Great thread — sharing from our other account.'
						}
					}
				]
			}
		}
	}
} as const;

export const THREADS_GLOBAL_AUTO_PLUG_PAYLOAD = {
	func: 'autoPlugPost',
	fields: [
		{ name: 'likesAmount', value: '100' },
		{ name: 'post', value: 'Thanks for reading — what should we cover next?' }
	]
} as const;

export const X_GLOBAL_AUTO_REPOST_PAYLOAD = {
	func: 'autoRepostPost',
	fields: [{ name: 'likesAmount', value: '100' }]
} as const;

export const X_GLOBAL_AUTO_PLUG_PAYLOAD = {
	func: 'autoPlugPost',
	fields: [
		{ name: 'likesAmount', value: '100' },
		{ name: 'post', value: 'Appreciate the support — link in bio!' }
	]
} as const;

export const LINKEDIN_PAGE_GLOBAL_AUTO_PLUG_PAYLOAD = {
	func: 'autoPlugPost',
	fields: [
		{ name: 'likesAmount', value: '100' },
		{ name: 'post', value: 'Great discussion — full details in the comments.' }
	]
} as const;

export const INSTAGRAM_FEED_POST_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Caption #hashtag',
	integrationIds: ['<integration-id>'],
	media: [{ id: '<media-id>', path: 'https://cdn.example.com/image.jpg' }],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			post_type: 'post'
		}
	}
} as const;

export const LINKEDIN_TEXT_POST_PAYLOAD = {
	scheduledAt: '2026-06-20T14:00:00.000Z',
	status: 'scheduled',
	body: 'Post body',
	integrationIds: ['<integration-id>']
} as const;

export const TIKTOK_VIDEO_DIRECT_POST_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Vertical clip — scheduled from the CLI.',
	integrationIds: ['<integration-id>'],
	media: [{ id: '<media-id>', path: 'https://cdn.example.com/clip.mp4' }],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			privacy_level: 'PUBLIC_TO_EVERYONE',
			content_posting_method: 'DIRECT_POST',
			comment: true,
			duet: false,
			stitch: false
		}
	}
} as const;

export const YOUTUBE_VIDEO_TITLE_PRIVACY_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Full product walkthrough — links in description.',
	integrationIds: ['<integration-id>'],
	media: [{ id: '<media-id>', path: 'https://cdn.example.com/walkthrough.mp4' }],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			title: 'OpenQuok walkthrough',
			type: 'public',
			selfDeclaredMadeForKids: 'no'
		}
	}
} as const;

export const X_TEXT_ONLY_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Excited to announce our new feature!',
	integrationIds: ['<integration-id>']
} as const;

export const X_ARTICLE_PAYLOAD = {
	scheduledAt: '2026-01-15T10:00:00.000Z',
	status: 'scheduled',
	body: '<p>Opening paragraph for the article.</p><h2>Section</h2><p>More detail in HTML.</p>',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			post_type: 'article',
			article_title: 'Ship notes for January',
			article_status: 'published',
			article_cover: {
				id: '<media-id>',
				path: 'media/cover.jpg'
			}
		}
	}
} as const;

export const X_REPLY_CHAIN_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Launch day.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			x: {
				replies: [{ id: 'reply-1', message: 'Details in the thread below.', delaySeconds: 60 }]
			}
		}
	}
} as const;

export const X_FOLLOW_UP_REPLY_WITH_IMAGE_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: '1/2 — setup',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			x: {
				replies: [
					{
						id: 'reply-1',
						message: '2/2 — payoff',
						delaySeconds: 90,
						media: [{ id: '<reply-media-id>', path: 'https://cdn.example.com/payoff.jpg' }]
					}
				]
			}
		}
	}
} as const;

export const X_CROSS_ACCOUNT_REPOST_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Main tweet from channel A',
	integrationIds: ['<integration-id-1>'],
	providerSettingsByIntegrationId: {
		'<integration-id-1>': {
			x: {
				crossAccountPlugs: [
					{
						plugName: 'x-repost-post-users',
						enabled: true,
						delayMs: 0,
						integrationIds: ['<integration-id-2>'],
						fields: {}
					}
				]
			}
		}
	}
} as const;

export const DEVTO_ARTICLE_DRAFT_PAYLOAD = {
	scheduledAt: '2026-02-10T09:00:00.000Z',
	status: 'scheduled',
	body: '## Work in progress\n\nPolish in the Dev.to editor before taking this live.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			title: 'Draft ship notes',
			article_status: 'draft',
			tags: ['webdev']
		}
	}
} as const;

export const DEVTO_ARTICLE_TITLE_TAGS_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Technical writing cadence — queue this markdown article before it stalls in drafts.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			devto: {
				title: 'Keep technical posts shipping',
				tags: [
					{ value: 'webdev', label: 'webdev' },
					{ value: 'productivity', label: 'productivity' }
				]
			}
		}
	}
} as const;

export const DEVTO_SERIES_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Part of an ongoing shipping-notes series.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			devto: {
				title: 'Shipping notes — week 12',
				series: 'Shipping notes',
				tags: [{ value: 'webdev', label: 'webdev' }]
			}
		}
	}
} as const;

export const DEVTO_CANONICAL_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'This tutorial already lives on our docs site. Dev.to should point at the original.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			devto: {
				title: 'Syndicate this tutorial without losing the original URL',
				canonical: 'https://example.com/blog/tutorial',
				tags: [{ value: 'webdev', label: 'webdev' }]
			}
		}
	}
} as const;

export const DEVTO_ORGANIZATION_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Release notes for the latest workspace update.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			devto: {
				title: 'Workspace update — what shipped this week',
				organization: 12345,
				tags: [{ value: 'opensource', label: 'opensource' }],
				mainImage: { path: 'https://cdn.example.com/devto-cover.webp' }
			}
		}
	}
} as const;

export const BLUESKY_TEXT_ONLY_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Hello from Bluesky — text-only post.',
	integrationIds: ['<integration-id>']
} as const;

export const BLUESKY_IMAGES_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Two photos in one Bluesky post.',
	integrationIds: ['<integration-id>'],
	media: [
		{ id: '<media-id-1>', path: 'https://cdn.example.com/a.jpg' },
		{ id: '<media-id-2>', path: 'https://cdn.example.com/b.jpg' }
	]
} as const;

export const BLUESKY_FOLLOW_UP_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Launch post on Bluesky.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			bluesky: {
				replies: [{ id: 'reply-1', message: 'Details in the reply below.', delaySeconds: 300 }]
			}
		}
	}
} as const;

export const SKOOL_TEXT_TITLE_GROUP_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Weekly community update — queue this before you forget to post in the group feed.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			skool: {
				title: 'Week 12 — shipping notes',
				group: '<group-id>'
			}
		}
	}
} as const;

export const SKOOL_WITH_LABEL_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Pinned-style announcement for members who filter by category.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			skool: {
				title: 'Office hours this Friday',
				group: '<group-id>',
				label: '<label-id>'
			}
		}
	}
} as const;

export const SKOOL_WITH_IMAGE_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Share a screenshot or graphic with the post body.',
	integrationIds: ['<integration-id>'],
	media: [{ id: '<media-id>', path: 'https://cdn.example.com/workspace/skool-cover.png' }],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			skool: {
				title: 'New resource drop',
				group: '<group-id>'
			}
		}
	}
} as const;

export const SKOOL_FOLLOW_UP_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Main Skool post — follow-up comments publish after delays.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			skool: {
				title: 'Launch thread',
				group: '<group-id>',
				replies: [
					{
						id: 'reply-1',
						message: 'Details and link in this comment.',
						delaySeconds: 300
					}
				]
			}
		}
	}
} as const;

export const REDDIT_GLOBAL_CAPTION_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: '**Markdown caption** — paste this on reddit.com when the row is awaiting member. Pick any subreddit at post time.',
	integrationIds: ['<integration-id>']
} as const;

export const REDDIT_SUBREDDIT_TITLE_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Body and [links](https://example.com) stay in the caption. The title below is the reddit.com post title only.',
	integrationIds: ['<integration-id>'],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			reddit: {
				subreddit: 'r/openquok',
				title: 'Weekly product update'
			}
		}
	}
} as const;

export const REDDIT_WITH_IMAGE_PAYLOAD = {
	scheduledAt: '2026-01-01T12:00:00.000Z',
	status: 'scheduled',
	body: 'Screenshot walkthrough — attach media for extension handoff download; you still submit the post on reddit.com.',
	integrationIds: ['<integration-id>'],
	media: [
		{
			id: '<media-id>',
			path: 'https://cdn.example.com/workspace/reddit-screenshot.png'
		}
	],
	providerSettingsByIntegrationId: {
		'<integration-id>': {
			subreddit: 'openquok',
			title: 'New feature screenshot'
		}
	}
} as const;
