import {
	getRootPathPublicSkillBuilder,
	getRootPathPublicSkillBuilderChannel
} from '$lib/area-public/constants/getRootPathPublicTools';
import { getSkillBuilderChannelBySlug } from '$lib/content/constants/channels/tools/skill-builder/general';
import { route } from '$lib/utils/path';

/** Opportunities preview Skill Builder card — directory slugs use the hub, not `/tools/skill-builder/{slug}`. */
export function resolveSkillBuilderPreviewPath(channelSlug: string | null | undefined): string {
	const slug = channelSlug?.trim().toLowerCase() ?? '';
	if (slug && getSkillBuilderChannelBySlug(slug)) {
		return route(getRootPathPublicSkillBuilderChannel(slug));
	}
	return route(getRootPathPublicSkillBuilder());
}