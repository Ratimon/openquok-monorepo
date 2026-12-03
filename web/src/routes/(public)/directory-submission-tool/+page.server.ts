import type { MetaTagsProps } from 'svelte-meta-tags';
import type {
	PublicLandingSoftwareApplicationSchemaNode,
	SoftwareApplicationWithId
} from '$lib/content/utils/createPublicTestimonialsSEOSchema';

import { getRootPathPublicDirectorySubmissionTool } from '$lib/area-public/constants/getRootPathPublicDirectorySubmissionTool';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { resolveOrganizationSameAsUrls } from '$lib/config/utils/resolveOrganizationSameAsUrls';
import {
	createOrganizationSEOSchema,
	organizationSchemaId
} from '$lib/content/utils/createOrganizationSEOSchema';
import { PUBLIC_DIRECTORY_SUBMISSION_LANDING_CONFIG } from '$lib/content/constants/marketing/directory-submission-landing';
import { getPublicMarketingLandingFaqSection } from '$lib/content/constants/marketing/publicMarketingLandingFaqs';
import {
	createPublicAudienceSectionSEOSchema,
	withSchemaOrgAudience
} from '$lib/content/utils/createPublicAudienceSEOSchema';
import { loadPublicMarketingTestimonialsSection } from '$lib/content/server/loadPublicMarketingTestimonialsSection.server';
import { createPublicFaqSEOSchema } from '$lib/content/utils/createPublicFaqSEOSchema';
import {
	attachReviewsToSoftwareApplicationNode,
	createPublicTestimonialsSEOSchema
} from '$lib/content/utils/createPublicTestimonialsSEOSchema';
import { createPublicPricingSectionSEOSchema } from '$lib/content/utils/createPublicPricingSEOSchema';
import { buildDirectorySubmissionToolLandingBreadcrumbItems } from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createBreadcrumbListSchema } from '$lib/seo/buildPublicLandingBreadcrumbJsonLd';
import { createPublicSetupStepsSEOSchema } from '$lib/seo/featuresOrderedHowToSchema';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';

export const ssr = true;

function buildDirectorySubmissionSoftwareApplicationSchema(params: {
	canonical: string;
	origin: string;
	name: string;
	description: string;
	docsPath: string;
	keywords: readonly string[];
	featureList: readonly string[];
	audienceCards: readonly (typeof PUBLIC_DIRECTORY_SUBMISSION_LANDING_CONFIG.whoIsFor.audienceCards)[number][];
	audienceSectionTitle: string;
	audienceSectionSubtitle: string;
}): PublicLandingSoftwareApplicationSchemaNode {
	const {
		canonical,
		origin,
		name,
		description,
		docsPath,
		keywords,
		featureList,
		audienceCards,
		audienceSectionTitle,
		audienceSectionSubtitle
	} = params;

	const softwareNode = {
		'@type': 'SoftwareApplication',
		'@id': `${canonical}#software`,
		name,
		description,
		url: canonical,
		applicationCategory: 'BusinessApplication',
		operatingSystem: 'Web',
		softwareHelp: {
			'@type': 'CreativeWork',
			url: new URL(docsPath, origin).href
		},
		featureList: [...featureList],
		keywords: keywords.join(', '),
		mainEntityOfPage: {
			'@id': `${canonical}#webpage`
		}
	} satisfies SoftwareApplicationWithId;

	return withSchemaOrgAudience(
		softwareNode,
		{
			cards: audienceCards,
			sectionTitle: audienceSectionTitle,
			sectionSubtitle: audienceSectionSubtitle
		},
		canonical
	);
}

export async function load({ url, cookies, parent }) {
	const accessToken = cookies.get('access_token');
	const isLoggedIn = !!accessToken;

	const { companyInformationPm, marketingInformationPm } = await parent();

	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;
	const companyUrl = companyInformationPm?.config?.URL ?? CONFIG_SCHEMA_COMPANY.URL.default;

	const organizationId = organizationSchemaId(url.origin);
	const organization = createOrganizationSEOSchema({
		name: companyName,
		url: companyUrl,
		origin: url.origin,
		logo: new URL('/pwa/favicon.svg', url.origin).href,
		sameAs: resolveOrganizationSameAsUrls(
			marketingInformationPm?.config as Record<string, string> | undefined
		)
	});

	const {
		metaTitle: customTitle,
		metaDescription: customDescription,
		keywords,
		whoIsFor,
		processSection,
		softwareApplication
	} = PUBLIC_DIRECTORY_SUBMISSION_LANDING_CONFIG;

	const faqSection = getPublicMarketingLandingFaqSection('directory-submission');

	const metaTags = (await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customSlug: getRootPathPublicDirectorySubmissionTool(),
		customTags: [...keywords],
		requestUrl: url
	})) satisfies MetaTagsProps;

	const canonical = buildCanonicalUrl(url);
	const pageMetaTags = withCanonicalMetaTags(metaTags, canonical, {
		openGraph: {
			title: customTitle,
			description: customDescription
		},
		twitter: {
			title: customTitle,
			description: customDescription
		}
	});

	const {
		items: testimonialItems,
		itemsVm: testimonialItemsVm,
		sectionVm: testimonialsSectionVm
	} = loadPublicMarketingTestimonialsSection();

	const schemaData = createJsonLdGraph(
		filterNonEmptyJsonLdNodes([
			{
				'@type': 'WebPage',
				'@id': `${canonical}#webpage`,
				name: customTitle,
				description: customDescription,
				url: canonical,
				mainEntity: { '@id': `${canonical}#software` },
				isPartOf: {
					'@type': 'WebSite',
					name: companyName,
					url: url.origin
				}
			},
			attachReviewsToSoftwareApplicationNode(
				buildDirectorySubmissionSoftwareApplicationSchema({
					canonical,
					origin: url.origin,
					name: softwareApplication.name,
					description: customDescription,
					docsPath: softwareApplication.docsPath,
					keywords,
					featureList: softwareApplication.featureList,
					audienceCards: whoIsFor.audienceCards,
					audienceSectionTitle: whoIsFor.audienceTitle,
					audienceSectionSubtitle: whoIsFor.audienceSubtitle
				}),
				testimonialItems,
				canonical,
				organizationId
			),
			organization,
			createPublicAudienceSectionSEOSchema({
				pageUrl: canonical,
				sectionTitle: whoIsFor.audienceTitle,
				sectionSubtitle: whoIsFor.audienceSubtitle,
				cards: whoIsFor.audienceCards
			}),
			createPublicFaqSEOSchema({
				pageUrl: `${canonical}#faq`,
				name: faqSection.faqTitle,
				description: faqSection.faqDescription,
				items: faqSection.faqItems
			}),
			createPublicSetupStepsSEOSchema({
				pageUrl: canonical,
				fragmentId: 'directory-submission-process',
				sectionTitle: processSection.title,
				sectionDescription: processSection.description,
				sectionSubtitle: processSection.subtitle,
				steps: processSection.steps
			}),
			createPublicPricingSectionSEOSchema({
				pageUrl: canonical,
				origin: url.origin
			}),
			createBreadcrumbListSchema(buildDirectorySubmissionToolLandingBreadcrumbItems(), url.origin),
			...createPublicTestimonialsSEOSchema({ canonical, items: testimonialItems })
		])
	);

	return {
		pageMetaTags,
		schemaData,
		isLoggedIn,
		publicTestimonialsSectionVm: {
			itemsVm: testimonialItemsVm,
			sectionVm: testimonialsSectionVm
		}
	};
}
