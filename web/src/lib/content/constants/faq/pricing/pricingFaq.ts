import { publicPricingPathForRouteId } from '$lib/billing/constants/publicPricingPageSeo';
import type { PublicPricingRouteId } from '$lib/billing/constants/publicPricingPageSeo';
import type { PublicFaqItem, PublicFaqItemId } from '$lib/content/constants/faq';
import { resolvePublicFaqItemsByIds } from '$lib/content/constants/faq';
import {
	buildDirectoryLaunchDrGuaranteeFaqItem,
	DIRECTORY_LAUNCH_DR_GUARANTEE_FAQ_TITLE
} from '$lib/content/constants/faq/marketing/directory-submission';
import type { PublicPricingFaqSection } from '$lib/content/constants/faq/pricing/types';
import { getRootPathPublicCharts } from '$lib/area-public/constants/getRootPathPublicCharts';
import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
import {
	faqHrefDocs,
	faqLink,
	publicFaqHref
} from '$lib/content/utils/publicFaqLinks';
import { route } from '$lib/utils/path';

function buildDirectoryLaunchDrGuaranteeFaqIfMissing(items: PublicFaqItem[]): PublicFaqItem[] {
	if (items.some((item) => item.title === DIRECTORY_LAUNCH_DR_GUARANTEE_FAQ_TITLE)) {
		return items;
	}
	return [...items, buildDirectoryLaunchDrGuaranteeFaqItem()];
}

const launchpadPricingHref = publicPricingPathForRouteId('launchpad');
const socialPricingHref = publicPricingPathForRouteId('social-scheduler');
const chartsHref = route(getRootPathPublicCharts());
const productsHubHref = route(getRootPathPublicProducts());
const launchSubmitHref = route('submit/new');
const publishListingsDocHref = faqHrefDocs('publish-listings/publish-your-listing');
/** Workspace subscription / billing rows shown on Social Scheduler and Directory pricing. */
export const PUBLIC_PRICING_SHARED_BILLING_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'try-free',
	'refund',
	'change-plans',
	'cloud-billing',
	'self-host-openquok'
];

export const PUBLIC_PRICING_SOCIAL_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'agent-workspace',
	'multi-workspace',
	'oauth-app-counts',
	'ai-writer-summarizer',
	'what-is-channel',
	'duplicate-platform-channels',
	'team-members',
	'templates',
	'signatures',
	'analytics',
	'repeated-posts',
	'what-are-plugs',
	'too-many-channels',
	'agent-host-vs-mcp-billing',
	'compare-both-social-and-directory'
];

export const PUBLIC_PRICING_DIRECTORY_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'openquok-directory-submission-tool',
	'directory-launch-software-not-agency',
	'compare-both-social-and-directory'
];

const SCHEDULING_VS_POST_LISTS_FAQ: PublicFaqItem = {
	title: 'What is the difference between scheduling and post lists?',
	description: `<strong>Scheduling per month</strong> is your social scheduler — publishes to connected channels from the calendar and agents. <strong>Post lists per week</strong> are new entries on the Launchpad leaderboard for your listing. They use separate plan limits.<br><br>Solo includes 500 scheduling per month; Team and above include unlimited scheduling per month. When you are over the monthly scheduling cap, each extra queued or scheduled post can use <strong>one launch credit</strong> instead of blocking the action.<br><br>Paid workspace subscriptions (not during the 7-day scheduler trial) include <strong>unlimited post lists per week</strong> and <strong>auto-list</strong> — scheduled publishes attach to the Launchpad chart without per-channel credit charges.`
};

const LAUNCHPAD_PRICING_TAILORED_FAQ_ITEMS: readonly PublicFaqItem[] = [
	{
		title: 'What is OpenQuok Launchpad?',
		description: `Launchpad is OpenQuok’s product discovery layer: showcase real social posts on the public ${faqLink(chartsHref, 'leaderboard')}, earn community notes and weekly top-three placement, and ship a lasting ${faqLink(productsHubHref, '/products')} page for your brand. It pairs with workspace social scheduling and directory auto-submit — but launch SKUs bill separately from the scheduler subscription.`
	},
	{
		title: 'How is Launchpad different from a one-day launch spotlight?',
		description: `A single launch day spikes traffic once. Launchpad keeps your posts competing on the weekly leaderboard, lets builders leave community notes you can turn into new angles, and keeps an approved /products page live for search — not only the day you submit. You can add more post lists each week instead of relaunching on another directory.`
	},
	{
		title: 'How do I list my product on Launchpad?',
		description: `${faqLink(publicFaqHref.signUp, 'Sign up')}, then open Account → Products and choose <strong>Launch product</strong> (or ${faqLink(launchSubmitHref, 'start the submit wizard')}). Paste your first social post URL, connect the channel that published it, and link a main business profile. Before queueing, someone on your team posts a qualifying community note on another workspace’s chart post. Step-by-step UI help is in ${faqLink(publishListingsDocHref, 'publish listings docs')}.`
	},
	{
		title: 'Can search engines and AI assistants discover my product page?',
		description: `After approval, your product gets a public page anyone can open — with your description, reviews, and FAQs. That page, the ${faqLink(chartsHref, 'leaderboard')}, and the ${faqLink(productsHubHref, 'products catalog')} are visible on the open web, so search engines and AI assistants can read them like any other site. We do not hide approved launch pages from search by default. Good copy and real engagement still matter; Launchpad does not promise a top Google rank or a mention in ChatGPT. OpenQuok’s agent tools and API help with social scheduling and directory submissions — not with filing a new Launchpad listing.`
	},
	{
		title: 'How much does it cost to list on Launchpad?',
		description: `<strong>Free Launch ($0)</strong> — one queued listing per workspace; admin review when capacity allows; up to five post lists per week after approval.<br><br><strong>Standard Launch ($19)</strong> and <strong>Premium Launch ($59)</strong> — per listing, faster review, higher weekly caps, and stronger dofollow on the primary outbound link.<br><br>Need more post lists than your cap? Buy <strong>$1</strong> or <strong>$100</strong> credit packs. Full compare rows live on ${faqLink(launchpadPricingHref, 'Launchpad pricing')}. Social scheduling is a separate workspace subscription.`
	},
	{
		title: 'What do one-time launch deals include?',
		description: `Each deal covers one public product page — leaderboard visibility, /products/{slug}, community notes, curated viral export, and tier-specific review speed, weekly post-list caps, and dofollow rules. They do not include the monthly social post calendar. Credits add post-list capacity when you hit the weekly cap and can extend scheduling when you are over your workspace monthly cap.`
	},
	{
		title: 'Do launch deals include social scheduling?',
		description: `No. One-time launch SKUs cover leaderboard listing and your /products page — not the monthly post calendar. For channels, calendars, and agent scheduling, use ${faqLink(socialPricingHref, 'Social Scheduler pricing')} on a workspace subscription.`
	},
	SCHEDULING_VS_POST_LISTS_FAQ,
	{
		title: 'What do post lists per week mean?',
		description: `Post lists are new entries on the Launchpad leaderboard on a launch listing — not social scheduler publishes. Free is 5; Standard is 10; Premium is 30 per product per rolling week on one-time SKUs. Paid workspace subscriptions include unlimited post lists while the subscription is active (not during the scheduler trial).`
	},
	{
		title: 'Do launch credits reset each week?',
		description: `<strong>No.</strong> Launch credits stay in your workspace wallet until you spend them — there is no weekly refill.<br><br><strong>Post lists per week</strong> use a separate rule: each product listing counts <em>new</em> post lists from the <strong>last 7 days</strong> (rolling, not calendar Monday). Each one drops out of the count about seven days after you add it. Over your tier cap, one credit buys one extra post list.`
	},
	{
		title: 'What is the curated viral idea feature?',
		description: `Export the winning angle from community notes on your listing, then write your own post from it. Keep the hook and why it worked — do not copy note text verbatim. Every paid launch tier on the Launchpad compare table includes it.`
	},
	{
		title: 'How do $1 and $100 credit packs work?',
		description: `After you have at least one approved listing, <strong>launch credits</strong> are workspace wallet units shared by scheduling overflow and Launchpad listing. They do not expire or reset weekly.<br><br>Each credit is one of: an extra <strong>scheduled or queued post</strong> when you are over your workspace <strong>scheduling per month</strong> cap (one credit per billable post row), an extra <strong>post list</strong> in the current week when you are over your Free, Standard, or Premium weekly cap, or one <strong>scheduled publish onto the leaderboard</strong> when OpenQuok sends a post to a channel for an existing showcased post — <strong>one credit per channel</strong> when you are not on a paid workspace subscription (refreshing view counts on a post already listed is free).<br><br>Paid workspace subscriptions (after the scheduler trial) include <strong>unlimited post lists per week</strong> and <strong>leaderboard listing from the calendar</strong> on scheduled publishes — that does not spend credits.<br><br><strong>$1</strong> = 1 credit; <strong>$100</strong> = 200 ($0.50 each). Buy from Account → Launches.`
	},
	{
		title: 'How does bundled launch work on a subscription?',
		description: `Solo and Team include one Standard Launch; Ultimate and Max include one Premium Launch after your first paid invoice (not during the 7-day scheduler trial). Launch benefits are unavailable while the workspace is on scheduler trial. See ${faqLink(socialPricingHref, 'workspace plans')} for limits that ship with the subscription.`
	},
	{
		title: 'How long does my product page stay live?',
		description: `After approval, your listing can stay on the Launchpad leaderboard and at /products/{slug} until you or an admin unpublishes it. Paid Standard and Premium one-time launches are sold as a lifetime published page — that is separate from dofollow on your primary outbound link (see the next question).`
	},
	{
		title: 'How does dofollow on the primary outbound link work?',
		description: `Dofollow applies to the main website link on your /products page. OpenQuok refreshes it daily from workspace activity — it is not a permanent purchase of a link for every tier.<br><br><strong>Premium ($59):</strong> lifetime dofollow with no ongoing community requirement.<br><br><strong>Standard ($19):</strong> dofollow for six months after approval, then at least one qualifying community note (20+ characters) on another workspace’s approved listing in every rolling 30-day window.<br><br><strong>Free:</strong> not bundled — earn dofollow through leaderboard rules, including seven days of grace after a week in the weekly top three, and/or holding the top community note on a top-three post while your team also has a qualifying outside note in the last 30 days.<br><br>See ${faqLink(launchpadPricingHref, 'Launchpad pricing')} compare table for a side-by-side view.`
	}
];

const LAUNCHPAD_HUB_FAQ_TITLES: readonly string[] = [
	'What is OpenQuok Launchpad?',
	'How much does it cost to list on Launchpad?',
	'What do post lists per week mean?',
	'Do launch credits reset each week?',
	'How does dofollow on the primary outbound link work?'
];

function pickLaunchpadHubFaqItems(): PublicFaqItem[] {
	const byTitle = new Map(
		LAUNCHPAD_PRICING_TAILORED_FAQ_ITEMS.map((item) => [item.title, item])
	);
	return LAUNCHPAD_HUB_FAQ_TITLES.map((title) => byTitle.get(title)!);
}

function mergeUniqueFaqItems(...groups: readonly (readonly PublicFaqItem[])[]): PublicFaqItem[] {
	const seen = new Set<string>();
	const merged: PublicFaqItem[] = [];
	for (const group of groups) {
		for (const item of group) {
			const key = item.id ?? item.title;
			if (seen.has(key)) continue;
			seen.add(key);
			merged.push(item);
		}
	}
	return merged;
}

function buildLaunchpadSection(full: boolean): PublicPricingFaqSection {
	return {
		anchorId: 'pricing-faq-launchpad',
		faqSubtitle: 'Launchpad',
		faqTitle: 'Product Launchpad pricing',
		faqDescription:
			'What Launchpad is, how to submit, discovery for people and search, Free Standard and Premium pricing, and dofollow rules.',
		faqItems: full ? LAUNCHPAD_PRICING_TAILORED_FAQ_ITEMS : pickLaunchpadHubFaqItems()
	};
}

function buildSocialSection(full: boolean): PublicPricingFaqSection {
	const catalog = resolvePublicFaqItemsByIds(
		full ? PUBLIC_PRICING_SOCIAL_FAQ_ITEM_IDS : PUBLIC_PRICING_SOCIAL_FAQ_ITEM_IDS.slice(0, 8)
	);
	const billing = resolvePublicFaqItemsByIds(
		full ? PUBLIC_PRICING_SHARED_BILLING_FAQ_ITEM_IDS : PUBLIC_PRICING_SHARED_BILLING_FAQ_ITEM_IDS.slice(0, 3)
	);
	return {
		anchorId: 'pricing-faq-social-scheduler',
		faqSubtitle: 'Social Scheduler',
		faqTitle: 'Workspace subscription FAQ',
		faqDescription:
			'Trial, plan limits, channels, team seats, plugs, and billing for social scheduling on OpenQuok Cloud.',
		faqItems: mergeUniqueFaqItems(full ? [SCHEDULING_VS_POST_LISTS_FAQ] : [], catalog, billing)
	};
}

function buildDirectorySection(full: boolean): PublicPricingFaqSection {
	const catalog = resolvePublicFaqItemsByIds(
		full ? PUBLIC_PRICING_DIRECTORY_FAQ_ITEM_IDS : PUBLIC_PRICING_DIRECTORY_FAQ_ITEM_IDS
	);
	const billing = full
		? resolvePublicFaqItemsByIds(PUBLIC_PRICING_SHARED_BILLING_FAQ_ITEM_IDS)
		: resolvePublicFaqItemsByIds(['try-free', 'change-plans', 'cloud-billing']);
	let items = mergeUniqueFaqItems(catalog, billing);
	if (full) {
		items = buildDirectoryLaunchDrGuaranteeFaqIfMissing(items);
	}
	return {
		anchorId: 'pricing-faq-directory',
		faqSubtitle: 'Auto Submit',
		faqTitle: 'Directory auto-submit on paid plans',
		faqDescription:
			'Business profiles, extension autofill, submission tracking, and DR analytics — included on the same workspace subscriptions as social scheduling.',
		faqItems: items
	};
}

export function getPublicPricingFaqSections(routeId: PublicPricingRouteId): PublicPricingFaqSection[] {
	switch (routeId) {
		case 'launchpad':
			return [buildLaunchpadSection(true)];
		case 'social-scheduler':
			return [buildSocialSection(true)];
		case 'directory':
			return [buildDirectorySection(true)];
		case 'all':
			return [
				buildLaunchpadSection(false),
				buildSocialSection(false),
				buildDirectorySection(false)
			];
		default:
			return [buildSocialSection(true)];
	}
}

export function flattenPublicPricingFaqSections(
	sections: readonly PublicPricingFaqSection[]
): PublicFaqItem[] {
	return mergeUniqueFaqItems(...sections.map((section) => section.faqItems));
}

/** Flat FAQ list for JSON-LD — scoped by pricing route (`all` = hub with three product sections). */
export function getPublicPricingFaqItems(
	routeId: PublicPricingRouteId = 'all'
): PublicFaqItem[] {
	return flattenPublicPricingFaqSections(getPublicPricingFaqSections(routeId));
}