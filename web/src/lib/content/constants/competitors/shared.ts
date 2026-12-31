import { socialPlatformIconForLabel } from '$data/social-providers';

import type { ComparisonPoint } from '$lib/ui/templates/WithWithout.svelte';
import type { CompareProductCategory, CompareTalkingPointId } from '$lib/content/constants/competitors/types';

export const COMPARE_CHANNELS_SECTION = {
	subtitle: 'platform coverage',
	title: 'Supported channels',
	description:
		'See which social networks each product supports. An hourglass means the channel is on our roadmap.'
};

/** Display order for topic-keyed comparison rows. */
export const COMPARE_TALKING_POINT_ORDER: readonly CompareTalkingPointId[] = [
	'agent_workflow',
	'pricing_model',
	'workspace_isolation',
	'product_focus',
	'programmatic_access',
	'publishing_control',
	'submission_model',
	'pace_and_control',
	'dr_outcomes'
];

/** Default left-side product slug for the public compare hub and related-pair links. */
export const COMPARE_HUB_BASE_SLUG = 'openquok' as const;

export const COMPARE_PRODUCT_CATEGORIES_SOCIAL_SCHEDULING: readonly CompareProductCategory[] = [
	'social_scheduling'
];

export const COMPARE_PRODUCT_CATEGORIES_DIRECTORY_SUBMISSION: readonly CompareProductCategory[] = [
	'directory_submission'
];

export const COMPARE_PRODUCT_CATEGORIES_OPENQUOK: readonly CompareProductCategory[] = [
	'social_scheduling',
	'directory_submission'
];

/** Official marketing sites for compare / alternatives surfaces. */
export const COMPARE_PRODUCT_WEBSITE_URLS = {
	openquok: 'https://www.openquok.com',
	adaptlypost: 'https://adaptlypost.com',
	hootsuite: 'https://www.hootsuite.com',
	heropost: 'https://heropost.ai',
	'hopper-hq': 'https://www.hopperhq.com',
	influence: 'https://influence.so',
	later: 'https://later.com',
	buffer: 'https://buffer.com',
	boringlaunch: 'https://www.boringlaunch.com/',
	getmorebacklinks: 'https://www.getmorebacklinks.org/',
	launchdirectories: 'https://launchdirectories.com/',
	launchrepo: 'https://launchrepo.dev/',
	submitator: 'https://submitator.com/',
	blastra: 'https://blastra.io/',
	blotato: 'https://www.blotato.com',
	breakreach: 'https://www.breakreach.com',
	'bulk-publish': 'https://www.bulkpublish.com',
	'claw-post': 'https://clawpost.net',
	mixpost: 'https://mixpost.app',
	openpost: 'https://openpo.st',
	'post-bridge': 'https://www.post-bridge.com',
	postfast: 'https://postfa.st',
	postpeer: 'https://www.postpeer.dev',
	post2all: 'https://www.post2all.com',
	posthive: 'https://posthive.co',
	postiz: 'https://postiz.com',
	postking: 'https://postking.app',
	postpone: 'https://www.postpone.app',
	publer: 'https://publer.com',
	recurpost: 'https://recurpost.com',
	socialclaw: 'https://getsocialclaw.com',
	socialync: 'https://www.socialync.io',
	'sprout-social': 'https://sproutsocial.com',
	typefully: 'https://typefully.com',
	trypost: 'https://trypost.it/en',
	usebard: 'https://usebard.com'
} as const satisfies Record<
	| typeof COMPARE_HUB_BASE_SLUG
	| 'adaptlypost'
	| 'hootsuite'
	| 'heropost'
	| 'hopper-hq'
	| 'influence'
	| 'later'
	| 'buffer'
	| 'boringlaunch'
	| 'getmorebacklinks'
	| 'launchdirectories'
	| 'launchrepo'
	| 'submitator'
	| 'blastra'
	| 'blotato'
	| 'breakreach'
	| 'bulk-publish'
	| 'claw-post'
	| 'mixpost'
	| 'openpost'
	| 'post-bridge'
	| 'postfast'
	| 'postpeer'
	| 'post2all'
	| 'posthive'
	| 'postiz'
	| 'postking'
	| 'postpone'
	| 'publer'
	| 'recurpost'
	| 'socialclaw'
	| 'socialync'
	| 'sprout-social'
	| 'typefully'
	| 'trypost'
	| 'usebard',
	string
>;

export function buildCompareChannelPoints(
	openquokChannels: readonly string[],
	competitorChannels: readonly string[]
): ComparisonPoint[] {
	const openquokSet = new Set(openquokChannels);
	const competitorSet = new Set(competitorChannels);
	const seen = new Set<string>();
	const ordered: string[] = [];

	for (const channel of competitorChannels) {
		if (!seen.has(channel)) {
			ordered.push(channel);
			seen.add(channel);
		}
	}

	for (const channel of openquokChannels) {
		if (!seen.has(channel)) {
			ordered.push(channel);
			seen.add(channel);
		}
	}

	return ordered.map((channel) => ({
		pain: channel,
		feature: channel,
		platformIcon: socialPlatformIconForLabel(channel),
		painIcon: competitorSet.has(channel) ? 'check' : 'x',
		featureIcon: openquokSet.has(channel) ? 'check' : 'hourglass'
	}));
}
