import type { MetaTagsProps } from 'svelte-meta-tags';

import { error } from '@sveltejs/kit';

import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { publicCmsSsrFetch } from '$lib/public-cms';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createJsonLdGraph } from '$lib/seo/jsonLdSchema';

export const ssr = true;

export async function load({ params, url, fetch, parent, setHeaders }) {
	const token = typeof params.token === 'string' ? params.token.trim() : '';
	if (!token) {
		throw error(404, 'Preview not found');
	}

	setHeaders({ 'X-Robots-Tag': 'noindex, nofollow' });

	const productVm = await launchShowcaseRepository.getProductByPreviewToken(token, {
		fetch: publicCmsSsrFetch(fetch, false)
	});

	if (!productVm) {
		throw error(404, 'Preview not found');
	}

	const { companyInformationPm, marketingInformationPm } = await parent();
	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;

	const customTitle = productVm.profile.name;
	const customDescription =
		productVm.profile.tagline?.trim() ||
		productVm.profile.description?.trim()?.slice(0, 160) ||
		`Private preview of ${productVm.profile.name} on the social chart.`;

	const metaTags = await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} (preview) | ${companyName}`,
		customDescription,
		customSlug: `products/preview/${encodeURIComponent(token)}`,
		requestUrl: url
	});

	const canonical = buildCanonicalUrl(url);
	const robots = 'noindex, nofollow';

	const pageMetaTags = withCanonicalMetaTags(
		{ ...metaTags, robots },
		canonical,
		{
			openGraph: { title: `${customTitle} (preview)`, description: customDescription },
			twitter: { title: `${customTitle} (preview)`, description: customDescription }
		}
	) satisfies MetaTagsProps;

	const schemaData = createJsonLdGraph([
		{
			'@type': 'WebPage',
			'@id': `${canonical}#webpage`,
			name: `${customTitle} (preview)`,
			description: customDescription,
			url: canonical,
			isPartOf: {
				'@type': 'WebSite',
				name: companyName,
				url: url.origin
			}
		}
	]);

	return {
		productVm,
		pageMetaTags,
		schemaData,
		noindex: true
	};
}