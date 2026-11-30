import type { RegisterAction, WebPageElement } from 'schema-dts';

import {
	BLOG_POST_SIDEBAR_CTA_DOM_ID,
	BLOG_POST_SIDEBAR_CTA_FEATURES,
	BLOG_POST_SIDEBAR_CTA_HEADLINE,
	BLOG_POST_SIDEBAR_CTA_PRIMARY_LABEL
} from '$lib/blogs/constants/blogPostSidebarCta';
import { getRootPathSignup } from '$lib/user-auth/constants/getRootpathUserAuth';

export type CreateBlogPostSidebarCtaSchemaParams = {
	canonicalUrl: string;
	blogPostingId: string;
	/** Absolute sign-up URL on the same origin as the post (`requestUrl.origin` + base + `/sign-up`). */
	signUpAbsoluteUrl: string;
};

function blogPostSidebarCtaNodeId(canonicalUrl: string): string {
	return `${canonicalUrl}#${BLOG_POST_SIDEBAR_CTA_DOM_ID}`;
}

function blogPostSidebarCtaPlainText(): string {
	const featureLines = BLOG_POST_SIDEBAR_CTA_FEATURES.map((feature) => feature.text);
	return [BLOG_POST_SIDEBAR_CTA_HEADLINE, ...featureLines].join('\n');
}

/**
 * Identifies the public blog sidebar trial CTA in JSON-LD (`WebPageElement` + `RegisterAction`).
 * Linked from `BlogPosting.hasPart` on every `/blog/[slug]` load.
 */
export function createBlogPostSidebarCtaSchemaNode(
	params: CreateBlogPostSidebarCtaSchemaParams
): WebPageElement {
	const { canonicalUrl, blogPostingId, signUpAbsoluteUrl } = params;
	const nodeId = blogPostSidebarCtaNodeId(canonicalUrl);

	const registerAction = {
		'@type': 'RegisterAction',
		name: BLOG_POST_SIDEBAR_CTA_PRIMARY_LABEL,
		target: {
			'@type': 'EntryPoint',
			urlTemplate: signUpAbsoluteUrl,
			actionPlatform: [
				'https://schema.org/DesktopWebPlatform',
				'https://schema.org/MobileWebPlatform'
			]
		}
	} satisfies RegisterAction;

	return {
		'@type': 'WebPageElement',
		'@id': nodeId,
		url: nodeId,
		name: BLOG_POST_SIDEBAR_CTA_HEADLINE,
		text: blogPostSidebarCtaPlainText(),
		cssSelector: `#${BLOG_POST_SIDEBAR_CTA_DOM_ID}`,
		isPartOf: { '@id': blogPostingId },
		potentialAction: registerAction
	} satisfies WebPageElement;
}

/** Build absolute sign-up href for JSON-LD (matches `SidebarCtaBanner` + `url('/sign-up')` on the request origin). */
export function blogPostSidebarCtaSignUpAbsoluteUrl(origin: string, basePath: string): string {
	const base = basePath === '/' ? '' : basePath.replace(/\/$/, '');
	const segment = getRootPathSignup();
	return `${origin}${base}/${segment}`;
}