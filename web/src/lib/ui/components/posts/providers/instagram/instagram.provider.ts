import type {
	InstagramGraduationStrategy,
	InstagramLaunchProviderSettings,
	LaunchProviderCheckContext,
	LaunchProviderConfig,
} from '$lib/ui/components/posts/providers/provider.types';

import { isVideoMediaPath } from '$lib/medias/utils/mediaDisplay';

function isMp4Path(path: string | undefined | null): boolean {
	if (!path) return false;
	return path.toLowerCase().includes('mp4');
}

/** Instagram carousel supports up to 10 items; stories and trial reels allow one. */
export const INSTAGRAM_CAROUSEL_MAX_ITEMS = 10;

export type InstagramPreviewMediaMode = 'empty' | 'video' | 'photo';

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

function isVideoStorageOrPreviewPath(path: string | undefined | null): boolean {
	if (!path?.trim()) return false;
	const trimmed = path.trim();
	if (trimmed.startsWith('blob:')) return false;
	return isVideoMediaPath(trimmed) || mediaExtFromPath(trimmed) === 'mp4';
}

/**
 * Instagram preview fit: photos letterbox inside feed (4:5) or story (9:16) frames;
 * videos fill the frame. Prefer storage paths — composer `blob:` URLs have no extension.
 */
export function classifyInstagramPreviewMediaMode(
	urls: readonly string[],
	storagePaths?: readonly string[]
): InstagramPreviewMediaMode {
	if (urls.length === 0) return 'empty';

	for (let i = 0; i < urls.length; i++) {
		const storagePath = storagePaths?.[i]?.trim();
		if (storagePath && isVideoStorageOrPreviewPath(storagePath)) {
			return 'video';
		}
		if (isVideoStorageOrPreviewPath(urls[i])) {
			return 'video';
		}
	}

	return 'photo';
}

export function readInstagramLaunchSettings(
	settings: Record<string, unknown>
): InstagramLaunchProviderSettings {
	return mergeInstagramSettings(settings);
}

export function instagramMaxMediaItems(settings: InstagramLaunchProviderSettings): number {
	if (settings.trialReel || settings.postType === 'story') return 1;
	return INSTAGRAM_CAROUSEL_MAX_ITEMS;
}

function readInstagramAiGenerated(
	source: Record<string, unknown> | undefined
): boolean {
	if (!source) return false;
	return (
		source.isAiGenerated === true ||
		source.is_ai_generated === true ||
		source.is_ai_generated === 'true'
	);
}

function mergeInstagramSettings(settings: Record<string, unknown>): InstagramLaunchProviderSettings {
	const s = (settings as { instagram?: Partial<InstagramLaunchProviderSettings> }).instagram;
	const graduation = s?.graduationStrategy;
	const isAiGenerated = readInstagramAiGenerated(s as Record<string, unknown> | undefined);
	return {
		postType: s?.postType === 'story' ? 'story' : 'post',
		collaborators: Array.isArray(s?.collaborators) ? s!.collaborators : [],
		trialReel: s?.trialReel === true,
		graduationStrategy: graduation === 'SS_PERFORMANCE' ? 'SS_PERFORMANCE' : 'MANUAL',
		...(isAiGenerated ? { isAiGenerated: true as const } : {})
	};
}

function measureVideoDurationSeconds(path: string): Promise<number> {
	return new Promise((resolve) => {
		const video = document.createElement('video');
		video.preload = 'metadata';
		video.src = path;
		video.addEventListener('loadedmetadata', () => resolve(video.duration), { once: true });
		video.addEventListener('error', () => resolve(0), { once: true });
	});
}

/** Validates Instagram launch content (media required; story and trial-reel rules). */
export function checkInstagramLaunchValidity(
	media: { path: string }[],
	settings: InstagramLaunchProviderSettings
): true | string {
	if (!media?.length) {
		return 'Should have at least one media';
	}
	const [first, ...rest] = media;
	if (!first) {
		return 'Should have at least one media';
	}

	if (settings.trialReel) {
		if (settings.postType === 'story') {
			return 'Trial Reels cannot be published as Stories';
		}
		if (rest.length > 0) {
			return 'Trial Reels can only have one video';
		}
		if (!isMp4Path(first.path)) {
			return 'Trial Reels must be a video';
		}
	}

	if (settings.postType === 'story' && settings.collaborators.length > 0) {
		return 'Collaborators are not supported for Stories';
	}

	if (settings.collaborators.length > 0 && media.length > 1) {
		return 'Collaborators are not allowed for carousel posts';
	}

	if (media.length > INSTAGRAM_CAROUSEL_MAX_ITEMS) {
		return `Instagram carousel supports at most ${INSTAGRAM_CAROUSEL_MAX_ITEMS} attachments`;
	}

	return true;
}

async function checkInstagramVideoDurations(
	media: { path: string }[],
	settings: InstagramLaunchProviderSettings
): Promise<true | string> {
	const videos = media.filter((m) => isMp4Path(m.path));
	if (videos.length === 0) return true;

	const durations = await Promise.all(videos.map((m) => measureVideoDurationSeconds(m.path)));
	for (const duration of durations) {
		if (!Number.isFinite(duration) || duration <= 0) continue;
		if (duration > 60 && settings.postType === 'story') {
			return 'Stories should be maximum 60 seconds';
		}
		if (duration > 180 && settings.postType === 'post') {
			return 'Reel should be maximum 180 seconds';
		}
	}
	return true;
}

function instagramCheckContext(ctx: LaunchProviderCheckContext) {
	const settings = mergeInstagramSettings(ctx.settings);
	return { media: ctx.media, settings };
}

export const instagramProvider: LaunchProviderConfig = {
	id: 'instagram',
	maximumCharacters: 2200,
	minimumCharacters: 0,
	postComment: 'COMMENT',
	/** Follow-up replies are text-only on Instagram; omit on Facebook (one image allowed there). */
	comments: 'no-media',
	checkValidity: (ctx) => {
		const { media, settings } = instagramCheckContext(ctx);
		return checkInstagramLaunchValidity(media, settings);
	},
	checkValidityAsync: async (ctx) => {
		const { media, settings } = instagramCheckContext(ctx);
		const sync = checkInstagramLaunchValidity(media, settings);
		if (sync !== true) return sync;
		if (typeof document === 'undefined') return true;
		return checkInstagramVideoDurations(media, settings);
	}
};
