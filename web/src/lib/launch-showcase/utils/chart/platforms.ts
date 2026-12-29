import { icons } from '$data/icons';
import type { IconName } from '$data/icons';

import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';

export type SocialChartPlatformOption = {
	id: LaunchShowcasePlatformFilter | 'all';
	label: string;
	iconName?: IconName;
};

export const SOCIAL_CHART_PLATFORM_OPTIONS: readonly SocialChartPlatformOption[] = [
	{ id: 'all', label: 'All' },
	{ id: 'x', label: 'X (twitter)', iconName: icons.X.name },
	{ id: 'facebook', label: 'Facebook', iconName: icons.Facebook.name },
	{ id: 'instagram', label: 'Instagram', iconName: icons.Instagram.name },
	{ id: 'threads', label: 'Threads', iconName: icons.Threads.name },
	{ id: 'tiktok', label: 'TikTok', iconName: icons.TikTok.name },
	{ id: 'youtube', label: 'YouTube', iconName: icons.YouTube.name }
] as const;

export function socialChartPlatformLabel(
	platform: LaunchShowcasePlatformFilter | null | undefined
): string | null {
	if (!platform) return null;
	return SOCIAL_CHART_PLATFORM_OPTIONS.find((option) => option.id === platform)?.label ?? null;
}

export function socialChartPlatformIconName(
	platform: LaunchShowcasePlatformFilter | null | undefined
): IconName | null {
	if (!platform) return null;
	return SOCIAL_CHART_PLATFORM_OPTIONS.find((option) => option.id === platform)?.iconName ?? null;
}

export const SOCIAL_CHART_WINDOW_OPTIONS = [
	{ days: 7 as const, label: '7 days' },
	{ days: 30 as const, label: '30 days' },
	{ days: 90 as const, label: '90 days' }
] as const;

export const SOCIAL_CHART_TAB_OPTIONS = [
	{ id: 'top' as const, label: 'Top' },
	{ id: 'rising' as const, label: 'Rising' },
	{ id: 'new' as const, label: 'New' },
	{ id: 'video' as const, label: 'Video' },
	{ id: 'text' as const, label: 'Text' },
	{ id: 'images' as const, label: 'Images' },
	{ id: 'useful_insights' as const, label: 'Useful Insights' }
] as const;