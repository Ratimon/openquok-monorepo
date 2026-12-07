/**
 * Build-time catalog for web-origin MCP `search_*` tools (title, slug, excerpt).
 *
 * Usage: node ./scripts/generate-catalog-mcp-index.mjs
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const repoRoot = join(webRoot, '..');
const catalogRoot = join(repoRoot, 'backend/scripts/catalog');
const outDir = join(webRoot, 'src/lib/catalog-mcp/generated');
const outFile = join(outDir, 'searchIndex.json');

const EXCERPT_MAX = 200;

function excerpt(text) {
	const plain = String(text ?? '')
		.replace(/\s+/g, ' ')
		.trim();
	if (plain.length <= EXCERPT_MAX) return plain;
	return `${plain.slice(0, EXCERPT_MAX - 1).trim()}…`;
}

function readJson(path) {
	return JSON.parse(readFileSync(path, 'utf8'));
}

function walkJsonFiles(dir, files = []) {
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) {
			walkJsonFiles(p, files);
			continue;
		}
		if (name.endsWith('.json')) files.push(p);
	}
	return files;
}

function entriesFromCatalog() {
	const entries = [];

	for (const filePath of walkJsonFiles(catalogRoot)) {
		const rel = relative(catalogRoot, filePath).replace(/\\/g, '/');
		const payload = readJson(filePath);

		if (rel.startsWith('building-blocks/') && payload.listing) {
			const listing = payload.listing;
			entries.push({
				kind: 'building_block',
				slug: listing.slug,
				title: listing.title ?? listing.slug,
				description: listing.description ?? listing.description_skills ?? '',
				excerpt: excerpt(listing.excerpt ?? listing.description ?? ''),
				ownerUsername: listing.owner_username ?? 'openquok',
				categorySlug: listing.category_slug ?? null,
				tagSlugs: Array.isArray(listing.tag_slugs) ? listing.tag_slugs : []
			});
			continue;
		}

		if (rel.startsWith('playbooks/') && payload.listing) {
			const listing = payload.listing;
			entries.push({
				kind: 'playbook',
				slug: listing.slug,
				title: listing.title ?? listing.slug,
				description: listing.description ?? '',
				excerpt: excerpt(listing.excerpt ?? listing.description ?? ''),
				ownerUsername: listing.owner_username ?? 'openquok',
				categorySlug: listing.category_slug ?? null,
				tagSlugs: Array.isArray(listing.tag_slugs) ? listing.tag_slugs : []
			});
			continue;
		}

		if (rel.startsWith('directory/') && payload.site) {
			const site = payload.site;
			if (site.is_admin_published === false) continue;
			entries.push({
				kind: 'build_backlinks',
				slug: site.slug,
				title: site.title ?? site.slug,
				description: site.short_description ?? site.long_description ?? '',
				excerpt: excerpt(site.short_description ?? ''),
				ownerUsername: null,
				categorySlug: site.category_slug ?? null,
				tagSlugs: Array.isArray(site.tag_slugs) ? site.tag_slugs : []
			});
		}
	}

	entries.sort(
		(a, b) =>
			a.kind.localeCompare(b.kind) ||
			a.slug.localeCompare(b.slug)
	);

	return entries;
}

function main() {
	const entries = entriesFromCatalog();
	mkdirSync(outDir, { recursive: true });
	writeFileSync(
		outFile,
		`${JSON.stringify({ generatedAt: new Date().toISOString(), entries }, null, 2)}\n`
	);
	console.log(
		`Wrote ${entries.length} catalog MCP index entries to ${relative(webRoot, outFile)}`
	);
}

main();