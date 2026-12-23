import { slugifyLaunchProductTag } from '$lib/launch-showcase/utils/shared/slugifyLaunchProductTag';

/** Category (and multi-tag hub) filter: match when any profile tag slug is in `memberTagSlugs`. */
export function launchProductProfileTagsMatchMemberSlugs(
	profileTagLabels: readonly string[],
	memberTagSlugs: readonly string[]
): boolean {
	if (memberTagSlugs.length === 0) return false;
	const tagSet = new Set(memberTagSlugs);
	return profileTagLabels.some((label) => tagSet.has(slugifyLaunchProductTag(label)));
}