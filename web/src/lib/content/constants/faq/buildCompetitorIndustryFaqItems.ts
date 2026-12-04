import type {
	CompareFeatureCell,
	ComparePricingPlan,
	CompareProduct,
	CompareProductCategory,
	CompareProductComparison
} from '$lib/content/constants/competitors/types';
import { getCompareProductWebsiteUrl } from '$lib/content/constants/competitors';
import type { PublicPricingCompareRowId } from '$lib/billing/constants/publicPricingCatalog';
import type { PublicFaqItem } from '$lib/content/constants/faq';
import { getRootPathPublicAlternativesTarget } from '$lib/area-public/constants/getRootPathPublicAlternatives';
import {
	faqExternalLink,
	faqHrefComparePair,
	faqLink
} from '$lib/content/utils/publicFaqLinks';
import { route } from '$lib/utils/path';

const MAX_INDUSTRY_FAQ_ROWS = 4;

type CompetitorIndustryFaqContext = 'alternatives' | 'compare';

type IndustryFaqPattern = 'worth_it' | 'cancel' | 'expensive' | 'integrate' | 'feature';

type IntegrationAngle = 'agents' | 'public_api' | 'oauth_apps';

function isDirectoryProduct(categories: readonly CompareProductCategory[]): boolean {
	return categories.includes('directory_submission') && !categories.includes('social_scheduling');
}

function lowestPositivePlanPrice(plans: readonly ComparePricingPlan[]): number | null {
	const prices = plans
		.map((plan) => plan.monthlyPrice)
		.filter((price): price is number => price != null && price > 0);
	return prices.length > 0 ? Math.min(...prices) : null;
}

function featureCellIsUsable(cell: CompareFeatureCell | undefined): boolean {
	if (!cell) return false;
	if (cell.kind === 'included') return true;
	if (cell.kind === 'text') {
		const normalized = cell.text.trim().toLowerCase();
		return normalized.length > 0 && normalized !== 'no info';
	}
	return false;
}

function featureCellIsExcluded(cell: CompareFeatureCell | undefined): boolean {
	return cell?.kind === 'excluded' || !featureCellIsUsable(cell);
}

function firstTalkingPointStrength(comparison: CompareProductComparison): string | undefined {
	for (const point of Object.values(comparison.talkingPoints)) {
		if (point?.strength) return point.strength;
	}
	return undefined;
}

function firstTalkingPointWeakness(comparison: CompareProductComparison): string | undefined {
	for (const point of Object.values(comparison.talkingPoints)) {
		if (point?.weakness) return point.weakness;
	}
	return undefined;
}

function firstWhenTheyWinSentence(product: CompareProduct): string | undefined {
	const longForm = product.alternativesLongForm ?? product.directoryLongForm;
	return longForm?.whenTheyWin.body[0];
}

function buildIndustryFaqCloser(
	name: string,
	slug: CompareProduct['slug'],
	context: CompetitorIndustryFaqContext
): string {
	if (context !== 'alternatives' && context !== 'compare') return '';
	const compareHref = faqHrefComparePair('openquok', slug);
	const alternativesHref = route(getRootPathPublicAlternativesTarget(slug));
	return ` See ${faqLink(compareHref, `OpenQuok vs ${name}`)} and ${faqLink(alternativesHref, `${name} alternatives`)}.`;
}

function resolveVendorBillingUrl(product: CompareProduct): string {
	const base = getCompareProductWebsiteUrl(product.slug);
	const billingPath = product.competitorIndustryFaq?.cancelBillingPath?.trim();
	if (!billingPath) return base;
	try {
		return new URL(billingPath.startsWith('/') ? billingPath : `/${billingPath}`, base).href;
	} catch {
		return base;
	}
}

function buildWorthItItem(
	product: CompareProduct,
	context: CompetitorIndustryFaqContext
): PublicFaqItem {
	const { name, comparison } = product;
	const strength = firstTalkingPointStrength(comparison);
	const weakness = firstTalkingPointWeakness(comparison);
	const whenTheyWin = firstWhenTheyWinSentence(product);

	const overviewLead = product.overview.split('.').map((part) => part.trim()).find(Boolean);
	const fitLine =
		whenTheyWin ??
		(strength ? strength.endsWith('.') ? strength : `${strength}.` : `${name} ${comparison.positioningWhenLeft}.`);
	const tradeOff = weakness
		? `The trade-off is ${weakness.replace(/\.$/, '')}.`
		: `Review plans on their site if ${comparison.builtFor} does not match your workflow.`;

	const description =
		`Yes, ${name} can be worth it when ${comparison.builtFor}. ` +
		`${overviewLead ? `${overviewLead}. ` : ''}` +
		`${fitLine} ${tradeOff}` +
		buildIndustryFaqCloser(name, product.slug, context);

	return {
		title: `Is ${name} worth it?`,
		description
	};
}

function shouldEmitExpensive(product: CompareProduct): boolean {
	if (isDirectoryProduct(product.categories)) {
		return product.pricingPlans.some(
			(plan) =>
				plan.pricePeriod === 'one_time' &&
				plan.monthlyPrice != null &&
				plan.monthlyPrice >= 149
		);
	}
	if (product.pricingUnit === 'per_seat') return true;
	const lowest = lowestPositivePlanPrice(product.pricingPlans);
	return lowest != null && lowest >= 80;
}

function buildExpensiveItem(
	product: CompareProduct,
	context: CompetitorIndustryFaqContext
): PublicFaqItem {
	const { name, pricingUnit, pricingPlans, tagline } = product;
	const closer = buildIndustryFaqCloser(name, product.slug, context);

	if (isDirectoryProduct(product.categories)) {
		const lowest = lowestPositivePlanPrice(pricingPlans);
		const priceHint = lowest != null ? `Packages often start around $${lowest} as a one-time fee.` : 'Pricing is packaged as one-time campaigns.';
		return {
			title: `Why is ${name} so expensive?`,
			description:
				`${name} charges for human submission work, not software seats. ${priceHint} ` +
				`You pay for speed and done-for-you listings instead of DIY tooling in your own workspace. ` +
				`Compare total launch cost to time you would spend on forms yourself.${closer}`
		};
	}

	if (pricingUnit === 'per_seat') {
		const lowest = lowestPositivePlanPrice(pricingPlans);
		const seatHint =
			lowest != null
				? `Paid tiers often start near $${lowest} per user per month before add-ons.`
				: 'Plans scale per user or seat on their pricing page.';
		return {
			title: `Why is ${name} so expensive?`,
			description:
				`${name} uses per-seat billing, so cost grows with every teammate. ${seatHint} ` +
				`${tagline}. ` +
				`That model fits departments that share one dashboard; it is less ideal when only one person schedules posts.${closer}`
		};
	}

	const lowest = lowestPositivePlanPrice(pricingPlans);
	return {
		title: `Why is ${name} so expensive?`,
		description:
			`${name} is priced for teams that want ${product.comparison.headline}. ` +
			`${lowest != null ? `Entry paid plans can start around $${lowest} per month before bundles.` : 'List prices sit in higher tiers on their site.'} ` +
			`${firstTalkingPointWeakness(product.comparison) ?? 'Review whether you need every bundle on the invoice.'}${closer}`
	};
}

function buildCancelItem(
	product: CompareProduct,
	context: CompetitorIndustryFaqContext
): PublicFaqItem {
	const { name } = product;
	const billingUrl = resolveVendorBillingUrl(product);
	const websiteLabel = `${name} account and billing`;
	const closer = buildIndustryFaqCloser(name, product.slug, context);

	return {
		title: `How do I cancel ${name}?`,
		description:
			`Sign in on ${faqExternalLink(billingUrl, websiteLabel)} and open billing or subscription settings. ` +
			`Turn off renewal before the next charge date. Refund rules depend on your plan — check their help center for your region. ` +
			`Export any reports you need before you close the account.${closer}`
	};
}

function resolveIntegrationAngle(product: CompareProduct): IntegrationAngle | null {
	const { featureSupport: features } = product;
	const mcpUsable =
		featureCellIsUsable(features.mcp_server) || featureCellIsUsable(features.agent_integrations);
	if (mcpUsable) return 'agents';
	if (featureCellIsUsable(features.public_api)) return 'public_api';
	if (featureCellIsUsable(features.oauth_apps)) return 'oauth_apps';
	return null;
}

function buildIntegrateItem(
	product: CompareProduct,
	context: CompetitorIndustryFaqContext
): PublicFaqItem | null {
	const angle = resolveIntegrationAngle(product);
	if (!angle) return null;

	const { name, featureSupport: features } = product;
	const closer = buildIndustryFaqCloser(name, product.slug, context);
	const mcpNote =
		features.mcp_server?.kind === 'text'
			? features.mcp_server.text
			: features.agent_integrations?.kind === 'text'
				? features.agent_integrations.text
				: undefined;

	if (angle === 'agents') {
		const scope =
			mcpNote ??
			(product.comparison.talkingPoints.programmatic_access?.weakness ??
				'Agent access may be limited to in-product tools rather than your editor or terminal.');
		const capability = mcpNote ? `${name} documents ${mcpNote}.` : `${name} offers ${scope}.`;
		return {
			title: `Does ${name} integrate with AI agents or MCP?`,
			description:
				`${mcpNote ? 'Yes, with limits.' : 'Partly.'} ${capability} ` +
				`External agents still need a supported API or MCP endpoint in your workspace when you outgrow the dashboard. ` +
				`Check their docs for whether connectors are account-wide or per seat.${closer}`
		};
	}

	if (angle === 'public_api') {
		const apiNote =
			features.public_api?.kind === 'text'
				? features.public_api.text
				: 'a documented HTTP API for scheduling and media';
		return {
			title: `Does ${name} integrate with my app or CI?`,
			description:
				`Yes. ${name} exposes ${apiNote}. ` +
				`You can wire webhooks or scripts when rate limits and OAuth scopes fit your plan. ` +
				`${product.comparison.talkingPoints.programmatic_access?.weakness ?? 'There is no workspace MCP server unless their docs add one later.'}${closer}`
		};
	}

	return {
		title: `Does ${name} support OAuth apps for third-party integrations?`,
		description:
			`Yes. ${name} supports OAuth-style app integrations for approved partners. ` +
			`You register an app on their developer portal and connect workspaces your plan allows. ` +
			`Read their docs for scopes, review, and per-seat limits before you ship to customers.${closer}`
	};
}

function describeFeatureCell(featureId: PublicPricingCompareRowId, cell: CompareFeatureCell): string {
	if (cell.kind === 'included') return 'included on supported plans';
	if (cell.kind === 'text') return cell.text;
	return 'not available';
}

function buildSocialFeatureItem(
	product: CompareProduct,
	context: CompetitorIndustryFaqContext
): PublicFaqItem | null {
	const { name, featureSupport: features } = product;
	const closer = buildIndustryFaqCloser(name, product.slug, context);

	if (featureCellIsUsable(features.workspaces)) {
		return {
			title: `Can ${name} use separate workspaces for each client?`,
			description:
				`Yes. ${name} supports separate workspaces or organizations so agencies can isolate brands. ` +
				`${describeFeatureCell('workspaces', features.workspaces!)}. ` +
				`${firstTalkingPointWeakness(product.comparison) ?? 'Compare seat or workspace limits on their pricing page.'}${closer}`
		};
	}

	const publishingWeakness = product.comparison.talkingPoints.publishing_control?.weakness;
	if (publishingWeakness) {
		return {
			title: `Can ${name} require approval before a post goes live?`,
			description:
				`It depends on your plan. ${publishingWeakness} ` +
				`${firstTalkingPointStrength(product.comparison) ?? `${name} still fits teams that publish directly from the calendar.`} ` +
				`Check whether approvals need a higher tier before you move the whole team.${closer}`
		};
	}

	if (featureCellIsUsable(features.official_api)) {
		return {
			title: `Does ${name} publish through official social platform APIs?`,
			description:
				`Yes. ${name} states that it publishes through official platform APIs where networks allow it. ` +
				`${features.official_api?.kind === 'text' ? features.official_api.text : 'That is the expected path for OAuth-connected channels.'} ` +
				`${product.comparison.talkingPoints.programmatic_access?.weakness ?? 'Custom automations may still need their HTTP API or in-product connectors.'}${closer}`
		};
	}

	if (featureCellIsUsable(features.kanban_views)) {
		return {
			title: `Can ${name} manage posts on a kanban board?`,
			description:
				`Yes. ${name} includes kanban-style views for post status. ` +
				`${describeFeatureCell('kanban_views', features.kanban_views!)}. ` +
				`${firstTalkingPointWeakness(product.comparison) ?? 'Compare whether drag-and-drop status maps to your approval steps.'}${closer}`
		};
	}

	return null;
}

function buildDirectoryFeatureItem(
	product: CompareProduct,
	context: CompetitorIndustryFaqContext
): PublicFaqItem | null {
	const { name, featureSupport: features, directoryCoverageSummary } = product;
	const closer = buildIndustryFaqCloser(name, product.slug, context);
	const diyAutofill = features.directory_extension_autofill;

	if (featureCellIsExcluded(diyAutofill)) {
		const coverage =
			directoryCoverageSummary ??
			(product.directoryLongForm?.yourOptions.body[0] ?? 'Their team submits listings for you.');
		return {
			title: `Can I submit directories myself with ${name}?`,
			description:
				`No. ${name} is a done-for-you service — you send product details and their team submits sites for you. ` +
				`${coverage} ` +
				`OpenQuok DIY directory launch keeps profiles and extension autofill in your workspace when you prefer to control each form.${closer}`
		};
	}

	if (featureCellIsUsable(features.directory_submission_tracking)) {
		return {
			title: `Can ${name} track directory submission status?`,
			description:
				`Yes, with limits. ${describeFeatureCell('directory_submission_tracking', features.directory_submission_tracking!)}. ` +
				`${firstTalkingPointWeakness(product.comparison) ?? 'Confirm whether status lives in a dashboard or only in emailed reports.'} ` +
				`Ask for a sample report before you buy a package.${closer}`
		};
	}

	return null;
}

function buildFeatureItem(
	product: CompareProduct,
	context: CompetitorIndustryFaqContext
): PublicFaqItem | null {
	if (isDirectoryProduct(product.categories)) {
		return buildDirectoryFeatureItem(product, context);
	}
	return buildSocialFeatureItem(product, context);
}

function isPatternSkipped(
	product: CompareProduct,
	pattern: IndustryFaqPattern
): boolean {
	const skips = product.competitorIndustryFaq?.skipPatterns ?? [];
	if (pattern === 'worth_it' || pattern === 'cancel') return false;
	if (pattern === 'expensive') return skips.includes('expensive');
	if (pattern === 'integrate') return skips.includes('integrate');
	return skips.includes('feature');
}

/**
 * Industry-style FAQ rows for alternatives and OpenQuok-led compare detail pages.
 * Skips OpenQuok — callers should not invoke this for the OpenQuok product slug.
 */
export function buildCompetitorIndustryFaqItems(
	product: CompareProduct,
	context: CompetitorIndustryFaqContext
): PublicFaqItem[] {
	if (product.slug === 'openquok') return [];

	const items: PublicFaqItem[] = [];
	const seenTitles = new Set<string>();

	const push = (item: PublicFaqItem | null) => {
		if (!item || seenTitles.has(item.title)) return;
		seenTitles.add(item.title);
		items.push(item);
	};

	push(buildWorthItItem(product, context));

	if (!isPatternSkipped(product, 'cancel')) {
		push(buildCancelItem(product, context));
	}

	if (!isPatternSkipped(product, 'expensive') && shouldEmitExpensive(product)) {
		push(buildExpensiveItem(product, context));
	}

	if (!isPatternSkipped(product, 'integrate')) {
		push(buildIntegrateItem(product, context));
	}

	if (!isPatternSkipped(product, 'feature')) {
		push(buildFeatureItem(product, context));
	}

	for (const extra of product.competitorIndustryFaq?.extraItems ?? []) {
		push({
			title: extra.title,
			description:
				extra.description +
				(extra.description.includes('OpenQuok vs')
					? ''
					: buildIndustryFaqCloser(product.name, product.slug, context))
		});
	}

	return items.slice(0, MAX_INDUSTRY_FAQ_ROWS);
}