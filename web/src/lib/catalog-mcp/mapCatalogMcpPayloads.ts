import type {
	ListingDetailPublicViewModel,
	ListingPublicViewModel,
	StackCardViewModel,
	StackDetailViewModel
} from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { LinkDirectorySiteDto } from '$lib/link-directory/link-directory.types';

export type CatalogListingSearchHit = {
	kind: 'playbook' | 'building_block';
	title: string;
	slug: string;
	excerpt: string | null;
	url: string;
	isOfficial: boolean;
	category: { name: string; slug: string } | null;
	tags: Array<{ name: string; slug: string }>;
};

export type CatalogBuildBacklinksSearchHit = {
	title: string;
	slug: string;
	shortDescription: string | null;
	url: string;
	domainRating: number | null;
	domainAuthority: number | null;
	category: { name: string; slug: string } | null;
	tagSlugs: string[];
};

export function mapPlaybookCardToSearchHit(
	stack: StackCardViewModel,
	url: string
): CatalogListingSearchHit {
	return {
		kind: 'playbook',
		title: stack.title,
		slug: stack.slug,
		excerpt: stack.excerpt,
		url,
		isOfficial: stack.isOfficial,
		category: stack.category
			? { name: stack.category.name, slug: stack.category.slug }
			: null,
		tags: stack.tags.map((tag) => ({ name: tag.name, slug: tag.slug }))
	};
}

export function mapBuildingBlockCardToSearchHit(
	listing: ListingPublicViewModel,
	url: string
): CatalogListingSearchHit {
	return {
		kind: 'building_block',
		title: listing.title,
		slug: listing.slug,
		excerpt: listing.excerpt,
		url,
		isOfficial: listing.isOfficial,
		category: listing.category
			? { name: listing.category.name, slug: listing.category.slug }
			: null,
		tags: listing.tags.map((tag) => ({ name: tag.name, slug: tag.slug }))
	};
}

export function mapBuildBacklinksSiteToSearchHit(
	site: LinkDirectorySiteDto,
	url: string
): CatalogBuildBacklinksSearchHit {
	return {
		title: site.title,
		slug: site.slug,
		shortDescription: site.shortDescription,
		url,
		domainRating: site.domainRating,
		domainAuthority: site.domainAuthority,
		category: site.category ? { name: site.category.name, slug: site.category.slug } : null,
		tagSlugs: site.tagSlugs
	};
}

export function mapBuildingBlockDetailPayload(
	listing: ListingDetailPublicViewModel
): Record<string, unknown> {
	return {
		id: listing.id,
		title: listing.title,
		slug: listing.slug,
		excerpt: listing.excerpt,
		description: listing.description,
		descriptionSkills: listing.descriptionSkills,
		descriptionMcp: listing.descriptionMcp,
		extensionType: listing.extensionType,
		installCommandSkills: listing.installCommandSkills,
		installCommandMcp: listing.installCommandMcp,
		clickUrl: listing.clickUrl,
		clickUrlSkills: listing.clickUrlSkills,
		clickUrlMcp: listing.clickUrlMcp,
		mcpTools: listing.mcpTools,
		skillCommands: listing.skillCommands,
		mcpTransport: listing.mcpTransport,
		isOfficial: listing.isOfficial,
		category: listing.category,
		tags: listing.tags,
		ownerUsername: listing.owner?.username ?? null
	};
}

export function mapPlaybookDetailPayload(stack: StackDetailViewModel): Record<string, unknown> {
	return {
		id: stack.id,
		title: stack.title,
		slug: stack.slug,
		excerpt: stack.excerpt,
		description: stack.description,
		isOfficial: stack.isOfficial,
		category: stack.category,
		tags: stack.tags,
		ownerUsername: stack.owner?.username ?? null,
		stackMembers: stack.stackMembers
	};
}

export function mapBuildBacklinksSiteDetailPayload(
	site: LinkDirectorySiteDto
): Record<string, unknown> {
	return {
		id: site.id,
		slug: site.slug,
		title: site.title,
		siteUrl: site.siteUrl,
		shortDescription: site.shortDescription,
		longDescription: site.longDescription,
		domainRating: site.domainRating,
		domainAuthority: site.domainAuthority,
		monthlyVisits: site.monthlyVisits,
		category: site.category,
		tagSlugs: site.tagSlugs,
		opportunities: site.opportunities.map((opportunity) => ({
			slug: opportunity.slug,
			title: opportunity.title,
			effort: opportunity.effort,
			approvalMode: opportunity.approvalMode,
			dofollow: opportunity.dofollow,
			costTier: opportunity.costTier,
			costNote: opportunity.costNote,
			description: opportunity.description
		}))
	};
}