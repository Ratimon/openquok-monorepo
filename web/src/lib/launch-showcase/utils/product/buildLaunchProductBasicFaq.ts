import type { BusinessProfileChartProductFaqItem, BusinessProfileData } from 'openquok-common';

import type { LaunchShowcaseProductPublicProfileViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import {
	getRootPathPublicProductDetail,
	getRootPathPublicProducts,
	getRootPathPublicProductsCategory,
	getRootPathPublicProductsTag,
	getRootPathPublicProductsTags
} from '$lib/area-public/constants/getRootPathPublicProducts';
import {
	LAUNCH_PRODUCTS_HUB_CATEGORIES,
	type LaunchProductsHubCategory
} from '$lib/launch-showcase/constants/launchProductsHubCategories';
import {
	emptyLaunchProductPricingPageVm,
	resolveLaunchProductPricingSummary
} from '$lib/launch-showcase/utils/product/launchProductPricingPage';
import { slugifyLaunchProductTag } from '$lib/launch-showcase/utils/shared/slugifyLaunchProductTag';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { faqLink } from '$lib/content/utils/publicFaqLinks';
import { stripHtmlToPlainText, truncatePlainText } from '$lib/utils/plainTextFromHtml';
import { route } from '$lib/utils/path';

export type LaunchProductFaqItem = {
	question: string;
	answer: string;
};

export type LaunchProductFaqReviewsSummary = {
	reviewCount: number;
	averageRating: number | null;
};

export type BuildLaunchProductBasicFaqInput = {
	productName: string;
	slug: string;
	approvedAt: string | null;
	websiteFollow: boolean;
	profile: Pick<
		LaunchShowcaseProductPublicProfileViewModel,
		| 'tagline'
		| 'description'
		| 'websiteUrl'
		| 'pricingType'
		| 'pricingPage'
		| 'pricingLabel'
		| 'tags'
		| 'categories'
		| 'alternatives'
	>;
	reviewsSummary?: LaunchProductFaqReviewsSummary | null;
	siteName?: string;
};

const DEFAULT_SITE_NAME = CONFIG_SCHEMA_COMPANY.NAME.default;

export function buildLaunchProductFaqSectionTitle(productName: string): string {
	const name = productName.trim() || 'this product';
	return `Questions about ${name}`;
}

export function resolveLaunchProductHubCategory(
	profile: Pick<LaunchShowcaseProductPublicProfileViewModel, 'tags' | 'categories'>
): LaunchProductsHubCategory | undefined {
	const tagSlugs = new Set<string>();
	for (const label of [...(profile.categories ?? []), ...(profile.tags ?? [])]) {
		const slug = slugifyLaunchProductTag(label);
		if (slug) tagSlugs.add(slug);
	}

	for (const category of LAUNCH_PRODUCTS_HUB_CATEGORIES) {
		if (category.tagSlugs.some((slug) => tagSlugs.has(slug))) {
			return category;
		}
	}

	return undefined;
}

function formatLaunchProductApprovedDate(approvedAt: string | null): string | null {
	if (!approvedAt?.trim()) return null;
	const date = new Date(approvedAt);
	if (Number.isNaN(date.getTime())) return null;
	return date.toLocaleDateString('en-US', {
		month: 'long',
		day: 'numeric',
		year: 'numeric'
	});
}

function resolveProductDisplayName(productName: string): string {
	return productName.trim() || 'This product';
}

function productsHubHref(): string {
	return route(getRootPathPublicProducts());
}

function productPricingHref(slug: string): string {
	return `${route(getRootPathPublicProductDetail(slug))}#product-pricing`;
}

function faqProductWebsiteLink(url: string, label: string, follow: boolean): string {
	const trimmed = url.trim();
	const rel = follow ? 'noopener noreferrer' : 'noopener noreferrer nofollow';
	return `<a href="${trimmed}" target="_blank" rel="${rel}">${label}</a>`;
}

function profilePlainDescription(
	description: string | null | undefined,
	maxChars = 320
): string | null {
	if (!description?.trim()) return null;
	const plain = stripHtmlToPlainText(description).trim();
	if (!plain) return null;
	return truncatePlainText(plain, maxChars);
}

function formatReviewsPhrase(summary: LaunchProductFaqReviewsSummary | null | undefined): string | null {
	if (!summary || summary.reviewCount <= 0) return null;
	const countLabel =
		summary.reviewCount === 1 ? '1 community review' : `${summary.reviewCount} community reviews`;
	if (summary.averageRating != null && Number.isFinite(summary.averageRating)) {
		const rounded = Math.round(summary.averageRating * 10) / 10;
		return `${countLabel} with an average rating of ${rounded} out of 5`;
	}
	return countLabel;
}

function pricingTypeLabel(
	pricingType: LaunchShowcaseProductPublicProfileViewModel['pricingType']
): string | null {
	if (pricingType === 'free') return 'free';
	if (pricingType === 'freemium') return 'freemium';
	if (pricingType === 'paid') return 'paid';
	return null;
}

function buildTagDiscoveryLinks(
	tags: string[],
	maxLinks = 3
): { linked: string; remainder: number } {
	const hub = productsHubHref();
	const tagsIndexHref = route(getRootPathPublicProductsTags());
	const parts: string[] = [];
	let remainder = 0;

	for (let index = 0; index < tags.length; index += 1) {
		const label = tags[index]?.trim();
		if (!label) continue;
		const slug = slugifyLaunchProductTag(label);
		if (!slug) continue;
		const anchor = faqLink(route(getRootPathPublicProductsTag(slug)), label);
		if (parts.length < maxLinks) {
			parts.push(anchor);
		} else {
			remainder += 1;
		}
	}

	if (parts.length === 0) {
		return { linked: faqLink(hub, 'chart products'), remainder: 0 };
	}

	let linked = parts.join(', ');
	if (remainder > 0) {
		linked += `, and ${faqLink(tagsIndexHref, 'more tags')} on the chart`;
	}
	return { linked, remainder };
}

export function buildLaunchProductFaqIntroDescription(
	input: Pick<BuildLaunchProductBasicFaqInput, 'productName' | 'profile'>
): string {
	const name = resolveProductDisplayName(input.productName);
	const tagline = input.profile.tagline?.trim();
	const opener = tagline
		? `${name} — ${tagline.replace(/\.$/, '')}.`
		: `${name} on the OpenQuok chart.`;

	return `<p>${opener} Expand a question for pricing, reviews, and similar listings.</p>`;
}

function buildWhatIsAnswer(input: BuildLaunchProductBasicFaqInput): string {
	const name = resolveProductDisplayName(input.productName);
	const parts: string[] = [];
	const tagline = input.profile.tagline?.trim();
	if (tagline) {
		parts.push(`${name} is ${tagline.endsWith('.') ? tagline : `${tagline}.`}`);
	} else {
		parts.push(`${name} is a product listed on the OpenQuok chart.`);
	}

	const description = profilePlainDescription(input.profile.description);
	if (description) {
		parts.push(description.endsWith('.') ? description : `${description}.`);
	}

	const category = resolveLaunchProductHubCategory(input.profile);
	if (category) {
		const categoryHref = route(getRootPathPublicProductsCategory(category.slug));
		parts.push(
			`Chart readers often discover it through the ${faqLink(categoryHref, category.name)} category.`
		);
	}

	return parts.join(' ');
}

function buildLegitAnswer(input: BuildLaunchProductBasicFaqInput): string {
	const name = resolveProductDisplayName(input.productName);
	const siteName = (input.siteName?.trim() || DEFAULT_SITE_NAME).trim();
	const parts: string[] = [
		`${siteName} lists approved chart products but does not guarantee results, endorsements, or business outcomes for ${name}.`
	];

	const approvedLabel = formatLaunchProductApprovedDate(input.approvedAt);
	if (approvedLabel) {
		parts.push(`This listing was approved on ${approvedLabel}.`);
	}

	const reviewsPhrase = formatReviewsPhrase(input.reviewsSummary);
	if (reviewsPhrase) {
		parts.push(`Readers have left ${reviewsPhrase} on the chart.`);
	}

	const website = input.profile.websiteUrl?.trim();
	if (website) {
		let host = website;
		try {
			host = new URL(website).hostname.replace(/^www\./i, '');
		} catch {
			// keep raw url as label fallback
		}
		parts.push(
			`You can verify the business on its ${faqProductWebsiteLink(website, host, input.websiteFollow)}.`
		);
	}

	parts.push('Do your own research before you buy or sign up.');
	return parts.join(' ');
}

function profileHasFreePlan(
	profile: Pick<LaunchShowcaseProductPublicProfileViewModel, 'pricingPage' | 'pricingType'>
): boolean {
	if (profile.pricingType === 'free') return true;
	const plans = profile.pricingPage?.plans ?? [];
	return plans.some((plan) => plan.pricePeriod === 'free' || plan.priceAmount === 0);
}

function buildIsFreeAnswer(input: BuildLaunchProductBasicFaqInput): string {
	const name = resolveProductDisplayName(input.productName);
	const pricingHref = faqLink(productPricingHref(input.slug), 'Pricing tab');
	const type = input.profile.pricingType;

	if (type === 'free' || profileHasFreePlan(input.profile)) {
		return `Yes. ${name} is listed as a free product on the chart. See the ${pricingHref} for plan names and limits the maker published.`;
	}

	if (type === 'freemium') {
		return `Yes, with limits. ${name} uses a freemium model, so a free tier is available and paid upgrades may apply. See the ${pricingHref} for current plans.`;
	}

	if (type === 'paid') {
		return `No. ${name} is listed as a paid product on the chart. Open the ${pricingHref} to compare plans before you subscribe.`;
	}

	return `Pricing varies. Open the ${pricingHref} on this page to see whether ${name} ships a free tier or trial.`;
}

function buildCostAnswer(input: BuildLaunchProductBasicFaqInput): string {
	const name = resolveProductDisplayName(input.productName);
	const summary = resolveLaunchProductPricingSummary(name, input.profile);
	const pricingHref = faqLink(productPricingHref(input.slug), 'Pricing tab');

	if (summary?.trim()) {
		return `${summary} Open the ${pricingHref} for the full plan table on this listing.`;
	}

	if (input.profile.pricingLabel?.trim()) {
		return `${name} is labeled “${input.profile.pricingLabel.trim()}” on the chart. Open the ${pricingHref} when the maker adds structured plan rows.`;
	}

	return `The maker has not published structured pricing on the chart yet. Check the ${pricingHref} and the official website when pricing matters for your decision.`;
}

function buildAlternativesAnswer(input: BuildLaunchProductBasicFaqInput): string {
	const name = resolveProductDisplayName(input.productName);
	const hub = productsHubHref();
	const listed = (input.profile.alternatives ?? []).map((item) => item.trim()).filter(Boolean);

	if (listed.length > 0) {
		const shortList = listed.slice(0, 6).join(', ');
		const extra =
			listed.length > 6
				? `, and ${listed.length - 6} more names on the profile`
				: '';
		return `Makers listed these alternatives to ${name}: ${shortList}${extra}. You can also browse the ${faqLink(hub, 'products chart')} to compare launches by tag, category, and pricing.`;
	}

	const hubCategory = resolveLaunchProductHubCategory(input.profile);
	if (hubCategory) {
		const categoryHref = route(getRootPathPublicProductsCategory(hubCategory.slug));
		return `No alternative names are saved on this profile yet. Browse ${faqLink(categoryHref, `${hubCategory.name} chart products`)} or the full ${faqLink(hub, 'products chart')} to find similar launches.`;
	}

	return `No alternative names are saved on this profile yet. Use the ${faqLink(hub, 'products chart')} to filter by tag or category and compare similar products.`;
}

function buildCategoryAnswer(input: BuildLaunchProductBasicFaqInput): string {
	const name = resolveProductDisplayName(input.productName);
	const hubCategory = resolveLaunchProductHubCategory(input.profile);

	if (hubCategory) {
		const categoryHref = route(getRootPathPublicProductsCategory(hubCategory.slug));
		return `${name} matches the ${faqLink(categoryHref, hubCategory.name)} chart category based on its tags and discovery fields. ${hubCategory.description}`;
	}

	const categories = (input.profile.categories ?? []).map((item) => item.trim()).filter(Boolean);
	if (categories.length > 0) {
		return `${name} is described under ${categories.join(', ')} on the product profile. Chart hub categories group listings when tags align with curated filters.`;
	}

	const primaryTag = input.profile.tags?.map((tag) => tag.trim()).find(Boolean);
	if (primaryTag) {
		const slug = slugifyLaunchProductTag(primaryTag);
		if (slug) {
			const tagHref = route(getRootPathPublicProductsTag(slug));
			return `${name} is commonly tagged ${faqLink(tagHref, primaryTag)} on the chart. Explore that tag to see peer products.`;
		}
	}

	return `${name} does not have chart category tags yet. Makers can add categories and tags in Account → Products so readers can filter the ${faqLink(productsHubHref(), 'products chart')}.`;
}

export function buildLaunchProductBasicFaq(input: BuildLaunchProductBasicFaqInput): LaunchProductFaqItem[] {
	const name = resolveProductDisplayName(input.productName);

	return [
		{ question: `What is ${name}?`, answer: buildWhatIsAnswer(input) },
		{ question: `Is ${name} legit?`, answer: buildLegitAnswer(input) },
		{ question: `Is ${name} free?`, answer: buildIsFreeAnswer(input) },
		{ question: `How much does ${name} cost?`, answer: buildCostAnswer(input) },
		{ question: `What are alternatives to ${name}?`, answer: buildAlternativesAnswer(input) },
		{ question: `What category does ${name} belong to?`, answer: buildCategoryAnswer(input) }
	];
}

function savedFaqHasVisibleRows(
	savedFaqs: BusinessProfileChartProductFaqItem[] | null | undefined
): savedFaqs is BusinessProfileChartProductFaqItem[] {
	if (!savedFaqs?.length) return false;
	return savedFaqs.some((row) => row.question.trim().length > 0);
}

export function resolveLaunchProductPageFaqItems(
	params: BuildLaunchProductBasicFaqInput & {
		savedFaqs?: BusinessProfileChartProductFaqItem[] | null;
	}
): LaunchProductFaqItem[] {
	if (savedFaqHasVisibleRows(params.savedFaqs)) {
		return params.savedFaqs.map((row) => ({
			question: row.question.trim(),
			answer: row.answer
		}));
	}
	return buildLaunchProductBasicFaq(params);
}

export function launchProductFaqItemsToPublicFaqItems(
	items: readonly LaunchProductFaqItem[]
): { title: string; description: string }[] {
	return items.map((item) => ({ title: item.question, description: item.answer }));
}

function pricingLabelFromComposerProfileData(data: BusinessProfileData): string | null {
	const pricing = (data as BusinessProfileData & { pricing?: { label?: string | null } }).pricing;
	const label = pricing?.label;
	return typeof label === 'string' && label.trim() ? label.trim() : null;
}

function pricingPageFromComposerProfileData(
	data: BusinessProfileData
): LaunchShowcaseProductPublicProfileViewModel['pricingPage'] {
	const page = data.pricing_page;
	if (!page) return emptyLaunchProductPricingPageVm();
	return {
		summary: page.summary ?? null,
		sourceUrl: page.source_url ?? null,
		verifiedAt: page.verified_at ?? null,
		plans: (page.plans ?? []).map((plan) => ({
			name: plan.name,
			priceAmount: plan.price_amount ?? null,
			priceCurrency: plan.price_currency ?? null,
			pricePeriod: plan.price_period ?? null,
			priceDisplay: plan.price_display ?? null
		}))
	};
}

export type BuildAccountLaunchProductFaqSeedParams = {
	productName: string;
	slug: string;
	approvedAt: string | null;
	websiteFollow: boolean;
	tagline: string | null;
	description: string | null;
	websiteUrl: string | null;
	profileData: BusinessProfileData;
	reviewsSummary?: LaunchProductFaqReviewsSummary | null;
};

/** Saved `chart_product_faq` when present; otherwise editable basic template for the account FAQ editor. */
export function buildAccountLaunchProductFaqSeedItems(
	params: BuildAccountLaunchProductFaqSeedParams
): LaunchProductFaqItem[] {
	return resolveLaunchProductPageFaqItems({
		productName: params.productName,
		slug: params.slug,
		approvedAt: params.approvedAt,
		websiteFollow: params.websiteFollow,
		profile: {
			tagline: params.tagline,
			description: params.description,
			websiteUrl: params.websiteUrl,
			pricingType: params.profileData.pricing_type ?? null,
			pricingLabel: pricingLabelFromComposerProfileData(params.profileData),
			pricingPage: pricingPageFromComposerProfileData(params.profileData),
			tags: params.profileData.tags ?? [],
			categories: params.profileData.categories ?? [],
			alternatives: params.profileData.alternatives ?? []
		},
		reviewsSummary: params.reviewsSummary,
		savedFaqs: params.profileData.chart_product_faq
	});
}