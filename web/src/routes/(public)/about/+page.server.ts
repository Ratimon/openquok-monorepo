import type { MetaTagsProps } from 'svelte-meta-tags';

import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { resolveOrganizationSameAsUrls } from '$lib/config/utils/resolveOrganizationSameAsUrls';
import { createOrganizationSEOSchema,
	organizationSchemaId
} from '$lib/content/utils/createOrganizationSEOSchema';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createJsonLdGraph } from '$lib/seo/jsonLdSchema';

export const ssr = true;

export async function load({ url, cookies, parent }) {
	const accessToken = cookies.get('access_token');
	const isLoggedIn = !!accessToken;

	const { companyInformationPm, marketingInformationPm } = await parent();

	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;
	const companyUrl = companyInformationPm?.config?.URL ?? CONFIG_SCHEMA_COMPANY.URL.default;
	const supportEmail =
		companyInformationPm?.config?.SUPPORT_EMAIL ?? CONFIG_SCHEMA_COMPANY.SUPPORT_EMAIL.default;
	const supportPhone =
		companyInformationPm?.config?.SUPPORT_PHONE ?? CONFIG_SCHEMA_COMPANY.SUPPORT_PHONE.default;
	const companyAddress =
		companyInformationPm?.config?.COMPANY_ADDRESS ?? CONFIG_SCHEMA_COMPANY.COMPANY_ADDRESS.default;
	const responsiblePerson =
		companyInformationPm?.config?.RESPONSIBLE_PERSON ??
		CONFIG_SCHEMA_COMPANY.RESPONSIBLE_PERSON.default;

	const customTitle = 'About Us';
	const customDescription =
		'Learn about our engineering and product-focused team and how to contact us.';

	const metaTags = (await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customSlug: 'about',
		requestUrl: url
	})) satisfies MetaTagsProps;

	const canonical = buildCanonicalUrl(url);
	const pageMetaTags = withCanonicalMetaTags(metaTags, canonical);

	const organizationId = organizationSchemaId(url.origin);
	const trimmedPhone = String(supportPhone ?? '').trim();
	const organization = createOrganizationSEOSchema({
		name: companyName,
		url: companyUrl,
		origin: url.origin,
		email: supportEmail,
		logo: new URL('/pwa/favicon.svg', url.origin).href,
		sameAs: resolveOrganizationSameAsUrls(
			marketingInformationPm?.config as Record<string, string> | undefined
		),
		contactPoint: [
			{
				'@type': 'ContactPoint',
				contactType: 'customer support',
				email: supportEmail,
				...(trimmedPhone ? { telephone: trimmedPhone } : {}),
				url: canonical
			}
		]
	});

	const schemaData = createJsonLdGraph([
		{
			'@type': 'AboutPage',
			'@id': `${canonical}#webpage`,
			name: customTitle,
			description: customDescription,
			url: canonical,
			mainEntity: {
				'@id': organizationId
			},
			about: {
				'@id': organizationId
			},
			isPartOf: {
				'@type': 'WebSite',
				name: companyName,
				url: url.origin
			}
		},
		organization
	]);

	return {
		pageMetaTags,
		schemaData,
		isLoggedIn,
		companyInformationPm,
		companyName,
		companyUrl,
		supportEmail,
		supportPhone,
		companyAddress,
		responsiblePerson
	};
}
