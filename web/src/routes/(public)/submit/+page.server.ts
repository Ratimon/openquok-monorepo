import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createJsonLdGraph } from '$lib/seo/jsonLdSchema';

export const ssr = true;

export async function load({ url, parent }) {
	const { companyInformationPm, marketingInformationPm } = await parent();
	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;
	const customTitle = 'Launch on the social chart';
	const customDescription =
		'List your business and social posts on the OpenQuok chart. Submit in the browser or connect an agent to draft your launch.';

	const metaTags = await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customSlug: 'submit',
		requestUrl: url
	});

	const canonical = buildCanonicalUrl(url);
	const pageMetaTags = withCanonicalMetaTags(metaTags, canonical, {
		openGraph: { title: customTitle, description: customDescription },
		twitter: { title: customTitle, description: customDescription }
	});

	const schemaData = createJsonLdGraph([
		{
			'@type': 'WebPage',
			'@id': `${canonical}#webpage`,
			name: customTitle,
			description: customDescription,
			url: canonical
		}
	]);

	return { pageMetaTags, schemaData, customTitle, customDescription };
}