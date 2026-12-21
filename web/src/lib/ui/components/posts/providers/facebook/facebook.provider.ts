import type {
	FacebookLaunchProviderSettings,
	LaunchProviderCheckContext,
	LaunchProviderConfig,
} from '$lib/ui/components/posts/providers/provider.types';

import { normalizeHttpUrlInputIfLikely } from '$lib/utils/normalizeHttpUrlInput';

/** Facebook Page composer limits (matches backend `FacebookProvider.maxLength`). */
export const FACEBOOK_MAX_CHARACTERS = 63_206;

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

function isValidHttpUrl(value: string): boolean {
	try {
		const parsed = new URL(value);
		return parsed.protocol === 'http:' || parsed.protocol === 'https:';
	} catch {
		return false;
	}
}

function mediaExtFromPath(path: string): string {
	const raw = path.trim();
	if (!raw) return '';
	try {
		const u = new URL(raw);
		return (u.pathname.split('.').pop() ?? '').toLowerCase();
	} catch {
		return (raw.split('?')[0]?.split('#')[0]?.split('.').pop() ?? '').toLowerCase();
	}
}

function isVideoPath(path: string | undefined | null): boolean {
	if (!path) return false;
	const ext = mediaExtFromPath(path);
	return ext === 'mp4' || ext === 'mov' || ext === 'm4v';
}

function isImagePath(path: string | undefined | null): boolean {
	if (!path) return false;
	return IMAGE_EXTENSIONS.has(mediaExtFromPath(path));
}

function readFacebookPostType(settings: Record<string, unknown>): 'post' | 'story' {
	const bucket = (settings as { facebook?: Partial<FacebookLaunchProviderSettings> }).facebook;
	if (bucket?.postType === 'story') return 'story';
	if (settings.postType === 'story' || settings.post_type === 'story') return 'story';
	return 'post';
}

/** Reads Facebook compose settings from per-integration provider settings. */
export function readFacebookLaunchSettings(
	settings: Record<string, unknown>
): FacebookLaunchProviderSettings {
	const bucket = (settings as { facebook?: Partial<FacebookLaunchProviderSettings> }).facebook;
	const postType = readFacebookPostType(settings);

	const readAiFlag = (source: Record<string, unknown>): boolean =>
		source.isAiGenerated === true ||
		source.is_ai_generated === true ||
		source.is_ai_generated === 'true';

	const isAiGenerated =
		readAiFlag(settings) || (bucket ? readAiFlag(bucket as Record<string, unknown>) : false);

	const nestedUrl = typeof bucket?.url === 'string' ? bucket.url.trim() : '';
	const base = { postType, ...(isAiGenerated ? { isAiGenerated: true as const } : {}) };
	if (nestedUrl) return { ...base, url: normalizeHttpUrlInputIfLikely(nestedUrl) };

	const flatUrl = typeof settings.url === 'string' ? settings.url.trim() : '';
	return flatUrl ? { ...base, url: normalizeHttpUrlInputIfLikely(flatUrl) } : base;
}

export function checkFacebookLinkSettingsValidity(
	settings: FacebookLaunchProviderSettings
): true | string {
	const url = settings.url?.trim();
	if (!url) return true;
	if (!isValidHttpUrl(url)) return 'Embedded URL must be a valid http(s) URL';
	return true;
}

export function checkFacebookLaunchValidity(ctx: LaunchProviderCheckContext): true | string {
	const settings = readFacebookLaunchSettings(ctx.settings);

	if (settings.postType === 'story') {
		if (!ctx.media?.length) {
			return 'Story should have at least one media';
		}
		for (const reply of ctx.threadReplies ?? []) {
			if ((reply.message ?? '').trim().length > 0 || (reply.media?.length ?? 0) > 0) {
				return 'Follow-up comments are not supported for Facebook Stories';
			}
		}
		return true;
	}

	const linkCheck = checkFacebookLinkSettingsValidity(settings);
	if (linkCheck !== true) return linkCheck;

	for (const reply of ctx.threadReplies ?? []) {
		const media = reply.media ?? [];
		if (media.length === 0) continue;
		if (media.length > 1) {
			return 'Facebook follow-up comments support at most one image.';
		}
		const item = media[0];
		if (isVideoPath(item?.path)) {
			return 'Facebook follow-up comments do not support video.';
		}
		if (!isImagePath(item?.path)) {
			return 'Facebook follow-up comments only support a single image attachment.';
		}
	}

	return true;
}

export const facebookProvider: LaunchProviderConfig = {
	id: 'facebook',
	maximumCharacters: FACEBOOK_MAX_CHARACTERS,
	minimumCharacters: 0,
	postComment: 'COMMENT',
	/** Omit `comments` — Facebook follow-up replies may include one image (unlike Instagram). */
	checkValidity: checkFacebookLaunchValidity
};
