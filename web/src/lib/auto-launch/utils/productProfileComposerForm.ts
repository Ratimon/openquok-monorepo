import type {
	AutoLaunchProductProfileDto,
	AutoLaunchProductProfileFormValues,
	BusinessProfileDataFormInput,
	BusinessProfileDataFormValues
} from '$lib/auto-launch/auto-launch.types';
import { autoLaunchProductProfileFormSchema } from '$lib/auto-launch/auto-launch.types';
import {
	type BusinessProfileComposerTab,
	parseBusinessProfileFormIssues
} from '$lib/auto-launch/businessProfileFormValidation';
import { resolveAutoLaunchProfileMediaStorageKey } from '$lib/auto-launch/utils/autoLaunchProfileMediaImages';
import {
	editorStateFromPricingPage,
	pricingPageFormInputFromEditorState,
	type PricingPlanEditorRow
} from '$lib/auto-launch/utils/businessProfilePricingPageForm';
import { suggestBusinessProfileSlug } from '$lib/auto-launch/utils/suggestBusinessProfileSlug';
import {
	alignGalleryLabelsToUrlCount,
	inferGalleryDisplayLabelsForUrls,
	BUSINESS_PROFILE_PRICING_TYPES
} from 'openquok-common';

export type ProductProfileComposerTab = BusinessProfileComposerTab;

export type ProductProfileComposerFormState = {
	name: string;
	tagline: string;
	description: string;
	websiteUrl: string;
	logoUrl: string | null;
	logoLabel: string;
	categories: string[];
	useCases: string[];
	targetAudiences: string[];
	platforms: string[];
	techStack: string[];
	pricingType: (typeof BUSINESS_PROFILE_PRICING_TYPES)[number] | '';
	pricingPageSummary: string;
	pricingPageSourceUrl: string;
	pricingPagePlans: PricingPlanEditorRow[];
	isOpenSource: boolean;
	repositoryUrl: string;
	launchVideoUrl: string;
	galleryUrls: string[];
	galleryLabels: string[];
	persistedGalleryPaths: string[];
	socialX: string;
	socialInstagram: string;
	socialLinkedin: string;
	socialTiktok: string;
	socialFacebook: string;
	socialYoutube: string;
	socialBluesky: string;
	acquisitionListed: boolean;
	askingPriceUsd: string;
	ttmRevenueUsd: string;
	monthlyRevenueUsd: string;
	ttmProfitUsd: string;
	monthlyProfitUsd: string;
	sellingReason: string;
	includedAssets: string[];
	activeTab: ProductProfileComposerTab;
	/** Ephemeral chip-field inputs (not persisted). */
	categoriesInput: string;
	useCasesInput: string;
	targetAudiencesInput: string;
	platformsInput: string;
	techStackInput: string;
};

export function emptyProductProfileComposerFormState(
	overrides: Partial<ProductProfileComposerFormState> = {}
): ProductProfileComposerFormState {
	return {
		name: '',
		tagline: '',
		description: '',
		websiteUrl: '',
		logoUrl: null,
		logoLabel: '',
		categories: [],
		useCases: [],
		targetAudiences: [],
		platforms: [],
		techStack: [],
		pricingType: '',
		pricingPageSummary: '',
		pricingPageSourceUrl: '',
		pricingPagePlans: [],
		isOpenSource: false,
		repositoryUrl: '',
		launchVideoUrl: '',
		galleryUrls: [],
		galleryLabels: [],
		persistedGalleryPaths: [],
		socialX: '',
		socialInstagram: '',
		socialLinkedin: '',
		socialTiktok: '',
		socialFacebook: '',
		socialYoutube: '',
		socialBluesky: '',
		acquisitionListed: false,
		askingPriceUsd: '',
		ttmRevenueUsd: '',
		monthlyRevenueUsd: '',
		ttmProfitUsd: '',
		monthlyProfitUsd: '',
		sellingReason: '',
		includedAssets: [],
		activeTab: 'general',
		categoriesInput: '',
		useCasesInput: '',
		targetAudiencesInput: '',
		platformsInput: '',
		techStackInput: '',
		...overrides
	};
}

export type ProductProfileComposerValidationViewModel =
	| {
			status: 'valid';
			values: AutoLaunchProductProfileFormValues;
	  }
	| {
			status: 'invalid';
			fieldErrors: Record<string, string>;
			toastMessage: string;
			firstTabWithError: ProductProfileComposerTab | null;
	  };

function emptyToUndefined(value: string): string | undefined {
	return value.trim() ? value.trim() : undefined;
}

export function hydrateComposerFormFromProfile(
	source: Partial<AutoLaunchProductProfileDto> | null,
	options?: { initialTab?: ProductProfileComposerTab | null }
): ProductProfileComposerFormState {
	const pd = source?.profileData ?? {};
	const initialLogo = source?.logoUrl ?? null;
	const logoUrl =
		initialLogo != null
			? resolveAutoLaunchProfileMediaStorageKey(initialLogo) ?? initialLogo
			: null;

	const categories =
		pd.categories && pd.categories.length > 0
			? [...pd.categories]
			: pd.category
				? [pd.category]
				: [];

	const galleryUrls = pd.gallery_urls
		? pd.gallery_urls
				.map((entry) => resolveAutoLaunchProfileMediaStorageKey(entry) ?? entry.trim())
				.filter((entry) => entry.length > 0)
		: [];
	const alignedGalleryLabels = alignGalleryLabelsToUrlCount(galleryUrls, pd.gallery_labels);
	const galleryLabels =
		alignedGalleryLabels && alignedGalleryLabels.some((entry) => entry.trim())
			? alignedGalleryLabels
			: inferGalleryDisplayLabelsForUrls(galleryUrls, alignedGalleryLabels ?? pd.gallery_labels);

	const pricingEditorState = editorStateFromPricingPage(pd.pricing_page ?? undefined);

	return {
		name: source?.name ?? '',
		tagline: source?.tagline ?? '',
		description: source?.description ?? '',
		websiteUrl: source?.websiteUrl ?? '',
		logoUrl,
		logoLabel: typeof pd.logo_label === 'string' ? pd.logo_label.trim() : '',
		categories,
		useCases: pd.use_cases ? [...pd.use_cases] : [],
		targetAudiences: pd.target_audiences ? [...pd.target_audiences] : [],
		platforms: pd.platforms ? [...pd.platforms] : [],
		techStack: pd.tech_stack ? [...pd.tech_stack] : [],
		pricingType: pd.pricing_type ?? '',
		pricingPageSummary: pricingEditorState.summary,
		pricingPageSourceUrl: pricingEditorState.sourceUrl,
		pricingPagePlans: pricingEditorState.plans,
		isOpenSource: Boolean(pd.is_open_source),
		repositoryUrl: pd.repository_url ?? pd.social_github ?? '',
		launchVideoUrl: pd.launch_video_url ?? '',
		galleryUrls,
		galleryLabels,
		persistedGalleryPaths: galleryUrls.map((entry) => entry.trim()).filter((entry) => entry.length > 0),
		socialX: pd.social_x ?? '',
		socialInstagram: pd.social_instagram ?? '',
		socialLinkedin: pd.social_linkedin ?? '',
		socialTiktok: pd.social_tiktok ?? '',
		socialFacebook: pd.social_facebook ?? '',
		socialYoutube: pd.social_youtube ?? '',
		socialBluesky: pd.social_bluesky ?? '',
		acquisitionListed: Boolean(pd.acquisition_listed),
		askingPriceUsd: pd.asking_price_usd != null ? String(pd.asking_price_usd) : '',
		ttmRevenueUsd: pd.ttm_revenue_usd != null ? String(pd.ttm_revenue_usd) : '',
		monthlyRevenueUsd: pd.monthly_revenue_usd != null ? String(pd.monthly_revenue_usd) : '',
		ttmProfitUsd: pd.ttm_profit_usd != null ? String(pd.ttm_profit_usd) : '',
		monthlyProfitUsd: pd.monthly_profit_usd != null ? String(pd.monthly_profit_usd) : '',
		sellingReason: pd.selling_reason ?? '',
		includedAssets: pd.included_assets ? [...pd.included_assets] : [],
		activeTab: options?.initialTab ?? 'general',
		categoriesInput: '',
		useCasesInput: '',
		targetAudiencesInput: '',
		platformsInput: '',
		techStackInput: ''
	};
}

export function buildProfileDataFormInput(
	form: Pick<
		ProductProfileComposerFormState,
		| 'name'
		| 'categories'
		| 'useCases'
		| 'targetAudiences'
		| 'platforms'
		| 'techStack'
		| 'pricingType'
		| 'pricingPageSummary'
		| 'pricingPageSourceUrl'
		| 'pricingPagePlans'
		| 'isOpenSource'
		| 'repositoryUrl'
		| 'launchVideoUrl'
		| 'galleryUrls'
		| 'galleryLabels'
		| 'logoLabel'
		| 'socialX'
		| 'socialInstagram'
		| 'socialLinkedin'
		| 'socialTiktok'
		| 'socialFacebook'
		| 'socialYoutube'
		| 'socialBluesky'
		| 'acquisitionListed'
		| 'askingPriceUsd'
		| 'ttmRevenueUsd'
		| 'monthlyRevenueUsd'
		| 'ttmProfitUsd'
		| 'monthlyProfitUsd'
		| 'sellingReason'
		| 'includedAssets'
	>
): BusinessProfileDataFormInput {
	const directoryFormSlug = suggestBusinessProfileSlug(form.name);
	const syncedCategories = [...form.categories];
	const primaryCategory = syncedCategories[0] ?? undefined;
	const pricing_page = pricingPageFormInputFromEditorState({
		summary: form.pricingPageSummary,
		sourceUrl: form.pricingPageSourceUrl,
		plans: form.pricingPagePlans
	});

	return {
		slug: directoryFormSlug ? directoryFormSlug : undefined,
		category: primaryCategory,
		categories: syncedCategories,
		use_cases: form.useCases,
		target_audiences: form.targetAudiences,
		platforms: form.platforms,
		tech_stack: form.techStack,
		pricing_type: form.pricingType === '' ? undefined : form.pricingType,
		is_open_source: form.isOpenSource,
		repository_url: emptyToUndefined(form.repositoryUrl),
		launch_video_url: emptyToUndefined(form.launchVideoUrl),
		gallery_urls: form.galleryUrls,
		gallery_labels: form.galleryLabels,
		logo_label: form.logoLabel,
		social_x: emptyToUndefined(form.socialX),
		social_github: emptyToUndefined(form.repositoryUrl),
		social_instagram: emptyToUndefined(form.socialInstagram),
		social_linkedin: emptyToUndefined(form.socialLinkedin),
		social_tiktok: emptyToUndefined(form.socialTiktok),
		social_facebook: emptyToUndefined(form.socialFacebook),
		social_youtube: emptyToUndefined(form.socialYoutube),
		social_bluesky: emptyToUndefined(form.socialBluesky),
		acquisition_listed: form.acquisitionListed,
		asking_price_usd: form.askingPriceUsd,
		ttm_revenue_usd: form.ttmRevenueUsd,
		monthly_revenue_usd: form.monthlyRevenueUsd,
		ttm_profit_usd: form.ttmProfitUsd,
		monthly_profit_usd: form.monthlyProfitUsd,
		selling_reason: emptyToUndefined(form.sellingReason),
		included_assets: form.includedAssets as BusinessProfileDataFormValues['included_assets'],
		...(pricing_page !== undefined ? { pricing_page } : {})
	};
}

export function validateProductProfileComposerForm(input: {
	name: string;
	tagline: string;
	description: string;
	websiteUrl: string;
	logoUrl: string | null;
	integrationCustomerId?: string | null;
	profileData: BusinessProfileDataFormInput;
}): ProductProfileComposerValidationViewModel {
	const result = autoLaunchProductProfileFormSchema.safeParse({
		name: input.name,
		tagline: input.tagline,
		description: input.description,
		websiteUrl: input.websiteUrl,
		logoUrl: input.logoUrl,
		integrationCustomerId: input.integrationCustomerId ?? null,
		profileData: input.profileData
	});

	if (result.success) {
		return { status: 'valid', values: result.data };
	}

	const validation = parseBusinessProfileFormIssues(result.error.issues);
	return {
		status: 'invalid',
		fieldErrors: validation.fieldErrors,
		toastMessage: validation.toastMessage,
		firstTabWithError: validation.firstTabWithError
	};
}