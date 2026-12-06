import type { CreateSocialPostChannelViewModel } from '$lib/area-protected/ProtectedHomePage.presenter.svelte';
import type { CreateSocialPostMode } from '$lib/posts/createSocialPost.types';
import { stripComposerBodyForEditor } from './stripBodyForEditor';
import {
	blueskyGraphemeLength,
	validateBlueskyCaptionLength
} from './blueskyGraphemeLength';
import { xMaxCharactersForChannel, xWeightedLength } from './xWeightedLength';
import { getLaunchProviderConfig } from '$lib/ui/components/posts/providers';
import {
	isXArticleLaunchSettings,
	readXLaunchSettings
} from '$lib/ui/components/posts/providers/x/xLaunchSettings';

type ChannelCharLimitSource = Pick<
	CreateSocialPostChannelViewModel,
	'identifier' | 'additionalSettings'
>;

/** Maximum caption length for one connected channel (X uses verified-aware limits). */
export function maxCharactersForChannel(
	channel: ChannelCharLimitSource | null | undefined,
	providerSettings?: Record<string, unknown>
): number {
	if (!channel) return getLaunchProviderConfig(null).maximumCharacters;
	const id = (channel.identifier ?? '').toLowerCase();
	if (id === 'x') return xMaxCharactersForChannel(channel, providerSettings);
	return getLaunchProviderConfig(channel.identifier).maximumCharacters;
}

/** Tightest caption limit across the currently selected channels (Global Edit). */
export function computeSoftCharLimitAcrossSelected(args: {
	selectedIds: string[];
	baseSocialChannelsVm: CreateSocialPostChannelViewModel[];
	providerSettingsByIntegrationId?: Record<string, Record<string, unknown>>;
}): number {
	let min: number | null = null;
	for (const id of args.selectedIds) {
		const ch = args.baseSocialChannelsVm.find((c) => c.id === id);
		if (!ch) continue;
		const settings = args.providerSettingsByIntegrationId?.[id];
		const limit = maxCharactersForChannel(ch, settings);
		min = min === null ? limit : Math.min(min, limit);
	}
	return min ?? getLaunchProviderConfig(null).maximumCharacters;
}

export function selectedIdsIncludeXChannel(
	selectedIds: string[],
	baseSocialChannelsVm: CreateSocialPostChannelViewModel[]
): boolean {
	for (const id of selectedIds) {
		const ch = baseSocialChannelsVm.find((c) => c.id === id);
		if ((ch?.identifier ?? '').toLowerCase() === 'x') return true;
	}
	return false;
}

export function selectedIdsIncludeBlueskyChannel(
	selectedIds: string[],
	baseSocialChannelsVm: CreateSocialPostChannelViewModel[]
): boolean {
	for (const id of selectedIds) {
		const ch = baseSocialChannelsVm.find((c) => c.id === id);
		if ((ch?.identifier ?? '').toLowerCase() === 'bluesky') return true;
	}
	return false;
}

function resolveChannelScheduleBody(args: {
	mode: CreateSocialPostMode;
	integrationId: string;
	globalBody: string;
	bodiesByIntegrationId: Record<string, string>;
}): string {
	if (args.mode === 'custom') {
		return args.bodiesByIntegrationId[args.integrationId] ?? args.globalBody;
	}
	return args.globalBody;
}

function measureChannelCaptionLength(
	channel: Pick<CreateSocialPostChannelViewModel, 'identifier' | 'editor'>,
	rawBody: string,
	providerSettings?: Record<string, unknown>
): number {
	const id = (channel.identifier ?? '').toLowerCase();
	if (id === 'x') {
		const xSettings = readXLaunchSettings(providerSettings ?? {});
		if (isXArticleLaunchSettings(xSettings)) {
			return stripComposerBodyForEditor('html', rawBody, { inlineImages: true }).length;
		}
		const stripped = stripComposerBodyForEditor('normal', rawBody);
		return xWeightedLength(stripped);
	}
	const stripped = stripComposerBodyForEditor(channel.editor ?? 'normal', rawBody);
	if (id === 'bluesky') return blueskyGraphemeLength(stripped);
	return stripped.length;
}

/** Per-channel caption caps when scheduling (custom mode bodies + global fallback). */
export function validateScheduledCaptionsForChannels(args: {
	mode: CreateSocialPostMode;
	selectedIds: string[];
	baseSocialChannelsVm: CreateSocialPostChannelViewModel[];
	globalBody: string;
	bodiesByIntegrationId: Record<string, string>;
	providerSettingsByIntegrationId?: Record<string, Record<string, unknown>>;
}): string | null {
	for (const id of args.selectedIds) {
		const ch = args.baseSocialChannelsVm.find((c) => c.id === id);
		if (!ch) continue;

		const rawBody = resolveChannelScheduleBody({
			mode: args.mode,
			integrationId: id,
			globalBody: args.globalBody,
			bodiesByIntegrationId: args.bodiesByIntegrationId
		});
		const stripped = stripComposerBodyForEditor(ch.editor ?? 'normal', rawBody);
		if (!stripped) continue;

		const channelId = (ch.identifier ?? '').toLowerCase();
		if (channelId === 'bluesky') {
			const blueskyError = validateBlueskyCaptionLength(stripped);
			if (blueskyError) {
				const label = (ch.name ?? ch.identifier ?? 'Channel').trim() || 'Channel';
				return `${label} caption ${blueskyError}`;
			}
			continue;
		}

		const channelSettings = args.providerSettingsByIntegrationId?.[id];
		const limit = maxCharactersForChannel(ch, channelSettings);
		const used = measureChannelCaptionLength(ch, rawBody, channelSettings);
		if (used > limit) {
			const label = (ch.name ?? ch.identifier ?? 'Channel').trim() || 'Channel';
			return `${label} caption exceeds ${limit} characters (${used}/${limit}).`;
		}
	}
	return null;
}
