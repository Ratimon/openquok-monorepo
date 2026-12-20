import type { MetaTagsProps } from 'svelte-meta-tags';

import type { ProfilePage } from 'schema-dts';

import { error } from '@sveltejs/kit';

import { publicCreatorByUsernamePagePresenter } from '$lib/area-public';
import { getRootPathPublicCreatorHelpfulNotes } from '$lib/area-public/constants/getRootPathPublicCreators';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createJsonLdGraph } from '$lib/seo/jsonLdSchema';

export const ssr = true;

export async function load({ url, params, cookies, fetch, parent }) {
	const userSlug = typeof params.userSlug === 'string' ? params.userSlug.trim() : '';
	if (!userSlug) {
		throw error(404, 'Creator not found');
	}

	const isLoggedIn = !!cookies.get('access_token');
	const { companyInformationPm, marketingInformationPm } = await parent();
	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;

	const username = decodeURIComponent(userSlug);
	const { creator } = await publicCreatorByUsernamePagePresenter.loadCreatorByUsernameStateless({
		username,
		fetch
	});

	if (!creator) {
		throw error(404, 'Creator not found');
	}

	const helpfulNotes = await launchShowcaseRepository.getCreatorHelpfulNotes(username, { fetch });

	const displayName = creator.fullName || creator.username || 'Anonymous';
	const customDescription = `Community notes by ${displayName} on OpenQuok social chart posts.`;
	const slugPath = getRootPathPublicCreatorHelpfulNotes(creator.username ?? userSlug);

	const metaTags = (await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${displayName} — Helpful notes | ${companyName}`,
		customDescription,
		customTags: [displayName, 'OpenQuok creator', 'social chart'],
		customSlug: slugPath,
		requestUrl: url
	})) satisfies MetaTagsProps;

	const canonical = buildCanonicalUrl(url);
	const schemaData = createJsonLdGraph([
		{
			'@type': 'ProfilePage',
			'@id': `${canonical}#webpage`,
			name: `${displayName} — Helpful notes`,
			description: customDescription,
			url: canonical,
			isPartOf: {
				'@type': 'WebSite',
				name: companyName,
				url: url.origin
			}
		} satisfies ProfilePage
	]);

	return {
		pageMetaTags: withCanonicalMetaTags(metaTags, canonical),
		isLoggedIn,
		userSlug,
		creator,
		displayName,
		helpfulNotes,
		schemaData
	};
}