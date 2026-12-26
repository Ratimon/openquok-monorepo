import type { PublicFaqItem } from '$lib/content/constants/faq';

import { getRootPathPublicCharts } from '$lib/area-public/constants/getRootPathPublicCharts';
import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected';
import { faqLink, publicFaqHref } from '$lib/content/utils/publicFaqLinks';
import { route } from '$lib/utils/path';

export const SOCIAL_CHART_COMMUNITY_FAQ_SUBTITLE = 'Community notes';

export const SOCIAL_CHART_COMMUNITY_FAQ_TITLE = 'Community notes on Launchpad, answered';

export const SOCIAL_CHART_COMMUNITY_FAQ_DESCRIPTION =
	'How community notes unlock launch review, what counts toward the gate, and how top notes appear on showcased posts.';

const chartsHref = route(getRootPathPublicCharts());
const productsHref = route(getRootPathPublicProducts());
const accountProductsHref = route(`${getRootPathAccount()}/${getRootPathProducts()}`);

export const SOCIAL_CHART_COMMUNITY_FAQ_ITEMS: readonly PublicFaqItem[] = [
	{
		title: 'What do I need to do before a listing can go to review?',
		description: `${faqLink(publicFaqHref.signUp, 'Sign up for free')} and open ${faqLink(accountProductsHref, 'Account → Products')} when you are ready to launch. Each time you submit a listing for review, post a community note on someone else’s published showcased post on the ${faqLink(chartsHref, 'leaderboard')} or rate an existing note (Helpful, Somewhat, or Not helpful). After your first submission, that contribution must be newer than your last submission for review. Note answers need at least 20 characters.`
	},
	{
		title: 'Can I follow businesses on the leaderboard?',
		description: `Yes. Signed-in viewers can follow launches on the ${faqLink(chartsHref, 'leaderboard')} to track updates. Following is optional and is not required to submit a listing for review.`
	},
	{
		title: 'Do I pick a preset question or write my own?',
		description:
			'You can choose a preset theme (for example why a post works, audience fit, hook vs payoff, or craft vs generic output) or switch to your own question. Custom questions need 10–200 characters. Answers still need at least 20 characters.'
	},
	{
		title: 'Do notes on my own listing or workspace count?',
		description: `No. The gate needs a note on another organization’s published showcased post on the leaderboard or in the submit flow. Notes on your own ${faqLink(productsHref, 'product listing')} or inside the same workspace do not satisfy the requirement.`
	},
	{
		title: 'How do top notes and ratings work on each showcased post?',
		description: `Signed-in viewers can follow a business, post a note, and rate the highlighted community note on that showcased post. The leaderboard surfaces a short excerpt of the top-rated note (question plus answer snippet) so readers see useful context next to metrics. Browse the full ${faqLink(chartsHref, 'leaderboard')} to compare posts and open a ${faqLink(productsHref, 'product')} page for detail.`
	}
] as const;

export type SocialChartCommunityFaqVm = {
	faqSubtitle: string;
	faqTitle: string;
	faqDescription: string;
	faqItems: readonly PublicFaqItem[];
};

export function buildSocialChartCommunityFaqVm(): SocialChartCommunityFaqVm {
	return {
		faqSubtitle: SOCIAL_CHART_COMMUNITY_FAQ_SUBTITLE,
		faqTitle: SOCIAL_CHART_COMMUNITY_FAQ_TITLE,
		faqDescription: SOCIAL_CHART_COMMUNITY_FAQ_DESCRIPTION,
		faqItems: SOCIAL_CHART_COMMUNITY_FAQ_ITEMS
	};
}