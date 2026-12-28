/**
 * Extensions Hub helpers by concern:
 *
 * - `catalogListing*` — CRUD/forms/markdown/schema tied to `/api/v1/listings` catalog records
 * - `extensionsHub*` — hub navigation, bookmarks, SEO copy-paste prompts, creator detail VMs
 * - `create*SeoSchema` / `format*FilterHeroTitle` / `hubListPagination` — public hub SSR SEO and grids
 * - `buildExtensionsHubNavigationUrl` / `buildPlaybooksHubNavigationUrl` — marketing path builders
 *
 * Import from the file path (e.g. `$lib/extensions-hub/utils/catalogListingMarkdown`) or this barrel for catalog admin helpers.
 */

export {
	createCategoryPath,
	createSortedCategoryChoices,
	sortCategories
} from '$lib/extensions-hub/utils/catalogListingCategories';
export {
	collectFormErrorMessages,
	getFieldErrorMessages
} from '$lib/extensions-hub/utils/catalogListingForm';
export {
	inlineCodeShouldRenderAsBadge,
	inlineMarkdownToHtml,
	markdownToHtml,
	parseInlineMarkdown,
	parseListingMarkdown
} from '$lib/extensions-hub/utils/catalogListingMarkdown';
export { createListingSEOSchema, mergeListingSchemaIntoGraph } from '$lib/extensions-hub/utils/catalogListingSchema';
export {
	CATALOG_LISTING_TAG_GROUP_AUTONOMOUS_AGENTS,
	CATALOG_LISTING_TAG_GROUP_PHOTOS,
	CATALOG_LISTING_TAG_GROUP_SOCIAL_PLATFORMS,
	CATALOG_LISTING_TAG_GROUP_TEXT,
	CATALOG_LISTING_TAG_GROUP_VIDEOS,
	filterMissingCatalogListingTags,
	listExpectedCatalogListingTags
} from '$lib/extensions-hub/utils/catalogListingTags';
export type {
	CatalogListingTagDraftViewModel,
	CatalogListingTagSource
} from '$lib/extensions-hub/utils/catalogListingTags';