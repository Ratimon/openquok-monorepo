import type { MetaTagsProps } from 'svelte-meta-tags';

import { error } from '@sveltejs/kit';

import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { buildCanonicalUrl } from '$lib/seo/buildCanonicalUrl';

export const ssr = true;

export async function load({ params, url, fetch, setHeaders }) {
	const claimId = typeof params.claimId === 'string' ? params.claimId.trim() : '';
	const token = url.searchParams.get('token')?.trim() ?? '';
	if (!claimId || !token) {
		throw error(404, 'Claim not found');
	}

	setHeaders({ 'X-Robots-Tag': 'noindex, nofollow' });

	const claimVm = await launchShowcaseRepository.getPublicClaim(claimId, token, { fetch });
	if (!claimVm) {
		throw error(404, 'Claim not found');
	}

	const title = `Claim your listing — ${claimVm.businessName}`;
	const description =
		'Private outreach link to reserve a free social chart listing spot. This page is not indexed.';

	const pageMetaTags = Object.freeze({
		robots: 'noindex, nofollow',
		title,
		description,
		canonical: buildCanonicalUrl(url)
	}) satisfies MetaTagsProps;

	return {
		claimVm,
		claimToken: token,
		pageMetaTags
	};
}