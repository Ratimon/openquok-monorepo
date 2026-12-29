/** Platforms supported for native post URL import on the social chart. */
export type ShowcasePostPlatform = 'x' | 'youtube' | 'facebook' | 'instagram' | 'threads' | 'tiktok';

export type ParsedSocialPostUrl = {
	platform: ShowcasePostPlatform;
	externalId: string;
	graphLookupUrl?: string;
};

function normalizeUrl(rawUrl: string): URL | null {
	const trimmed = rawUrl.trim();
	if (!trimmed) return null;
	try {
		return new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
	} catch {
		return null;
	}
}

function hostOf(url: URL): string {
	return url.hostname.replace(/^www\./, '').toLowerCase();
}

/** Page id from `permalink.php?id=` or `/123/posts/…` — used to pick the right Facebook Page channel. */
export function facebookPageIdFromPermalinkUrl(url: string): string | null {
	try {
		const parsed = new URL(url.includes('://') ? url : `https://${url}`);
		const fromQuery = parsed.searchParams.get('id')?.trim();
		if (fromQuery) return fromQuery;
		const pathPosts = parsed.pathname.match(/^\/(\d+)\/posts\/(\d+)/);
		if (pathPosts?.[1]) return pathPosts[1];
		return null;
	} catch {
		return null;
	}
}

function parseFacebookUrl(url: URL, raw: string): ParsedSocialPostUrl | null {
	if (url.pathname.toLowerCase().includes('/stories')) return null;

	const numericPosts = url.pathname.match(/^\/(\d+)\/posts\/(\d+)\/?$/);
	if (numericPosts?.[1] && numericPosts[2]) {
		return { platform: 'facebook', externalId: `${numericPosts[1]}_${numericPosts[2]}` };
	}

	const slugTrailPosts = url.pathname.match(/^\/(\d+)\/posts\/[^/]+\/(\d+)\/?$/);
	if (slugTrailPosts?.[1] && slugTrailPosts[2]) {
		return { platform: 'facebook', externalId: raw, graphLookupUrl: raw };
	}

	const storyFbid = url.searchParams.get('story_fbid')?.trim();
	const pageId = url.searchParams.get('id')?.trim();

	if (
		url.pathname.includes('permalink.php') ||
		(storyFbid && storyFbid.toLowerCase().startsWith('pfbid'))
	) {
		return { platform: 'facebook', externalId: raw, graphLookupUrl: raw };
	}

	if (storyFbid && pageId) {
		return { platform: 'facebook', externalId: `${pageId}_${storyFbid}` };
	}

	if (
		url.pathname.includes('/posts/') ||
		url.pathname.includes('/videos/') ||
		url.pathname.includes('/reel/')
	) {
		return { platform: 'facebook', externalId: raw, graphLookupUrl: raw };
	}

	return null;
}

function parseInstagramUrl(url: URL, raw: string): ParsedSocialPostUrl | null {
	if (url.pathname.toLowerCase().includes('/stories/')) return null;
	const m = url.pathname.match(/\/(p|reel|tv)\/([^/?#]+)/i);
	if (!m?.[2]) return null;
	return { platform: 'instagram', externalId: m[2], graphLookupUrl: raw };
}

function parseThreadsUrl(url: URL): ParsedSocialPostUrl | null {
	const m = url.pathname.match(/\/post\/([^/?#]+)/i);
	if (!m?.[1]) return null;
	return { platform: 'threads', externalId: m[1] };
}

function parseTiktokUrl(url: URL): ParsedSocialPostUrl | null {
	const m = url.pathname.match(/\/video\/(\d+)/i);
	if (!m?.[1]) return null;
	return { platform: 'tiktok', externalId: m[1] };
}

/** Parses supported social post URLs into platform + external id. */
export function parseSocialPostUrl(rawUrl: string): ParsedSocialPostUrl | null {
	const url = normalizeUrl(rawUrl);
	if (!url) return null;
	const raw = url.href;
	const host = hostOf(url);

	if (host === 'youtu.be') {
		const id = url.pathname.replace(/^\//, '').split('/')[0]?.trim();
		return id ? { platform: 'youtube', externalId: id } : null;
	}

	if (host === 'youtube.com' || host === 'm.youtube.com') {
		const v = url.searchParams.get('v')?.trim();
		if (v) return { platform: 'youtube', externalId: v };
		const shorts = url.pathname.match(/^\/shorts\/([^/?#]+)/);
		if (shorts?.[1]) return { platform: 'youtube', externalId: shorts[1] };
		return null;
	}

	if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.twitter.com') {
		const m = url.pathname.match(/\/status\/(\d+)/i);
		if (m?.[1]) return { platform: 'x', externalId: m[1] };
		return null;
	}

	if (host === 'facebook.com' || host === 'fb.com' || host === 'm.facebook.com' || host === 'fb.watch') {
		return parseFacebookUrl(url, raw);
	}

	if (host === 'instagram.com') {
		return parseInstagramUrl(url, raw);
	}

	if (host === 'threads.net') {
		return parseThreadsUrl(url);
	}

	if (host === 'tiktok.com' || host === 'vm.tiktok.com') {
		return parseTiktokUrl(url);
	}

	return null;
}

export function providerIdentifierToShowcasePlatform(identifier: string): ShowcasePostPlatform | null {
	const id = identifier.trim().toLowerCase();
	if (id === 'x' || id === 'twitter') return 'x';
	if (id === 'youtube') return 'youtube';
	if (id === 'facebook') return 'facebook';
	if (id === 'instagram' || id === 'instagram-business' || id === 'instagram-standalone') {
		return 'instagram';
	}
	if (id === 'threads') return 'threads';
	if (id === 'tiktok') return 'tiktok';
	return null;
}

export function showcasePlatformLabel(platform: ShowcasePostPlatform): string {
	switch (platform) {
		case 'x':
			return 'X';
		case 'youtube':
			return 'YouTube';
		case 'facebook':
			return 'Facebook';
		case 'instagram':
			return 'Instagram';
		case 'threads':
			return 'Threads';
		case 'tiktok':
			return 'TikTok';
		default:
			return platform;
	}
}