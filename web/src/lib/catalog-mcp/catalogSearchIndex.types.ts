export type CatalogMcpSearchIndexKind = 'playbook' | 'building_block' | 'build_backlinks';

export type CatalogMcpSearchIndexEntry = {
	kind: CatalogMcpSearchIndexKind;
	slug: string;
	title: string;
	description: string;
	excerpt: string;
	ownerUsername: string | null;
	categorySlug: string | null;
	tagSlugs: string[];
};

export type CatalogMcpSearchIndexFile = {
	generatedAt: string;
	entries: CatalogMcpSearchIndexEntry[];
};