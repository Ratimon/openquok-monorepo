import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';
import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
import { submitWizardResumeSearchParams } from '$lib/launch-showcase/utils/product/accountProductsLaunchActions';
import { buildLiveProductHref } from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
import {
	hasLaunchChartListing,
	isLaunchListingPublicUrlLocked,
	resolveLaunchProductPublicUrlPreview
} from '$lib/launch-showcase/utils/product/listingSlugUiPolicy';
import { route, url } from '$lib/utils/path';

export type ProductProfilePublicUrlSectionViewModel = {
	/** When true, show the chart-listing public URL block; otherwise slug preview from the product name. */
	showSection: boolean;
	urlPreview: string | null;
	helperCopy: string;
	liveProductPageHref: string | null;
	submitWizardResumeHref: string | null;
	/** Extra copy when the listing is queued and the slug is locked in core details. */
	showQueuedWizardHint: boolean;
};

const HELPER_CHART_LISTING = 'Live link from your listing slug.';
const HELPER_QUEUED_SUFFIX = ' During review, update it in the launch wizard.';
const HELPER_NAME_DERIVED_SLUG =
	'From the product name. Your chart listing URL is chosen when you submit through the launch wizard.';

export function buildProductProfilePublicUrlSectionViewModel(options: {
	publicListingSlug?: string | null;
	directoryFormSlug: string;
	listingEntryStatus?: LaunchShowcaseEntryStatus | null;
	listingEntryId?: string | null;
}): ProductProfilePublicUrlSectionViewModel {
	const { publicListingSlug, directoryFormSlug, listingEntryStatus, listingEntryId } = options;
	const showSection = hasLaunchChartListing(publicListingSlug);
	const urlPreview = resolveLaunchProductPublicUrlPreview({
		publicListingSlug,
		directoryFormSlug
	});
	const publicUrlLocked = isLaunchListingPublicUrlLocked(publicListingSlug, listingEntryStatus);
	const showQueuedWizardHint =
		showSection && publicUrlLocked && listingEntryStatus === 'queued';

	let helperCopy = showSection ? HELPER_CHART_LISTING : HELPER_NAME_DERIVED_SLUG;
	if (showQueuedWizardHint) {
		helperCopy = `${HELPER_CHART_LISTING}${HELPER_QUEUED_SUFFIX}`;
	}

	const trimmedPublicSlug = publicListingSlug?.trim();
	const liveProductPageHref =
		showSection &&
		listingEntryStatus === 'approved' &&
		trimmedPublicSlug
			? url(buildLiveProductHref(trimmedPublicSlug))
			: null;

	const submitWizardResumeHref =
		listingEntryStatus === 'queued' && listingEntryId?.trim()
			? url(
					route(
						`${getRootPathPublicSubmit()}/new?${submitWizardResumeSearchParams({ entryId: listingEntryId.trim() })}`
					)
				)
			: null;

	return {
		showSection,
		urlPreview,
		helperCopy,
		liveProductPageHref,
		submitWizardResumeHref,
		showQueuedWizardHint
	};
}