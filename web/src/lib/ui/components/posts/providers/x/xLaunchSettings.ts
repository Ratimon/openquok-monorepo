import type {
	XArticleStatus,
	XLaunchProviderSettings,
	XPostType,
	XReplySetting
} from '$lib/ui/components/posts/providers/provider.types';

import { normalizeXCommunityUrlInput } from '$lib/utils/normalizeHttpUrlInput';

const REPLY_SETTING_VALUES = new Set<XReplySetting>([
	'following',
	'mentionedUsers',
	'subscribers',
	'verified'
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(source: Record<string, unknown>, ...keys: string[]): string {
	for (const key of keys) {
		const value = source[key];
		if (typeof value === 'string' && value.trim()) return value.trim();
	}
	return '';
}

function readBoolean(source: Record<string, unknown>, ...keys: string[]): boolean {
	for (const key of keys) {
		const value = source[key];
		if (value === true || value === 'true') return true;
		if (value === false || value === 'false') return false;
	}
	return false;
}

function normalizeReplySetting(raw: string): XReplySetting | undefined {
	const normalized = raw.trim() as XReplySetting;
	return REPLY_SETTING_VALUES.has(normalized) ? normalized : undefined;
}

function normalizePostType(raw: string): XPostType | undefined {
	const normalized = raw.trim() as XPostType;
	return normalized === 'post' || normalized === 'article' ? normalized : undefined;
}

function normalizeArticleStatus(raw: string): XArticleStatus | undefined {
	const normalized = raw.trim() as XArticleStatus;
	return normalized === 'draft' || normalized === 'published' ? normalized : undefined;
}

function readArticleCover(source: Record<string, unknown>): XLaunchProviderSettings['articleCover'] {
	const raw = source.article_cover ?? source.articleCover;
	if (typeof raw === 'string' && raw.trim()) {
		return { path: raw.trim() };
	}
	if (isPlainObject(raw)) {
		const path = readString(raw, 'path');
		const id = readString(raw, 'id');
		if (path || id) {
			return { ...(path ? { path } : {}), ...(id ? { id } : {}) };
		}
	}
	return undefined;
}

/** True when compose settings target an X long-form article (Premium). */
export function isXArticleLaunchSettings(settings: XLaunchProviderSettings): boolean {
	return settings.postType === 'article';
}

/** Parses community URLs such as `https://x.com/i/communities/123456789`. */
export function parseXCommunityIdFromUrl(url: string): string | undefined {
	const trimmed = url.trim();
	if (!trimmed) return undefined;
	const match = trimmed.match(/\/communities\/(\d+)/i);
	if (match?.[1]) return match[1];
	if (/^\d+$/.test(trimmed)) return trimmed;
	return undefined;
}

function mergeXSettings(target: XLaunchProviderSettings, source: Record<string, unknown>): XLaunchProviderSettings {
	const who = readString(source, 'who_can_reply_post', 'whoCanReplyPost');
	const normalizedWho = who ? normalizeReplySetting(who) : undefined;
	if (normalizedWho) target.whoCanReplyPost = normalizedWho;

	const communityUrl =
		readString(source, 'community', 'community_url', 'communityUrl') ||
		readString(source, 'community_id', 'communityId');
	if (communityUrl) target.communityUrl = normalizeXCommunityUrlInput(communityUrl);

	if (readBoolean(source, 'made_with_ai', 'madeWithAi')) target.madeWithAi = true;
	if (readBoolean(source, 'paid_partnership', 'paidPartnership')) target.paidPartnership = true;

	const postTypeRaw = readString(source, 'post_type', 'postType');
	const postType = postTypeRaw ? normalizePostType(postTypeRaw) : undefined;
	if (postType) target.postType = postType;

	const articleTitle = readString(source, 'article_title', 'articleTitle');
	if (articleTitle) target.articleTitle = articleTitle;

	const articleStatusRaw = readString(source, 'article_status', 'articleStatus');
	const articleStatus = articleStatusRaw ? normalizeArticleStatus(articleStatusRaw) : undefined;
	if (articleStatus) target.articleStatus = articleStatus;

	const articleCover = readArticleCover(source);
	if (articleCover) target.articleCover = articleCover;

	if (source.enabled === true || source.enabled === 'true') target.enabled = true;
	if (source.enabled === false || source.enabled === 'false') target.enabled = false;
	const message = readString(source, 'message');
	if (message) target.message = message;

	return target;
}

/** Reads X compose settings from flat CLI keys and nested `x` bucket. */
export function readXLaunchSettings(settings: Record<string, unknown>): XLaunchProviderSettings {
	const out: XLaunchProviderSettings = {};
	mergeXSettings(out, settings);

	const xBucket = (settings as { x?: Record<string, unknown> }).x;
	if (isPlainObject(xBucket)) {
		mergeXSettings(out, xBucket);
	}

	return out;
}
