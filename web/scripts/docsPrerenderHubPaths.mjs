import { readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const contentRoots = [
	join(webRoot, 'src/content/docs'),
	join(webRoot, 'src/content/docs-es')
];

/** `@type {Set<string>}` — full paths like `/docs/documentation-contribution` and `/docs/es/…`. */
const hubPaths = new Set();

/** `@type {Set<string>}` — doc slugs under `src/content/docs` (English). */
const englishDocSlugs = new Set();

/** `@type {Map<string, Set<string>>}` — locale code → slugs under `src/content/docs-<locale>`. */
const localizedDocSlugsByLocale = new Map();

function slugFromRelativeMd(relPath) {
	return relPath
		.replace(/\.(md|svx)$/, '')
		.replace(/(?:^|\/)index$/, '')
		.replace(/\\/g, '/');
}

function localePrefixForRoot(root) {
	return root.endsWith('docs-es') ? '/docs/es' : '/docs';
}

function walkMarkdownFiles(root, onFile) {
	function walk(dir) {
		for (const name of readdirSync(dir)) {
			const full = join(dir, name);
			if (statSync(full).isDirectory()) {
				walk(full);
			} else if (/\.(md|svx)$/.test(name)) {
				onFile(relative(root, full));
			}
		}
	}

	walk(root);
}

function collectHubPaths(root) {
	const hrefPrefix = localePrefixForRoot(root);
	const mdFiles = [];

	walkMarkdownFiles(root, (rel) => mdFiles.push(rel));

	const slugs = mdFiles.map((rel) => slugFromRelativeMd(rel));
	for (const slug of slugs) {
		if (!slug) continue;
		const isHub = slugs.some((other) => other !== slug && other.startsWith(`${slug}/`));
		if (isHub) {
			hubPaths.add(slug ? `${hrefPrefix}/${slug}` : hrefPrefix);
		}
	}
}

function localeCodeForRoot(root) {
	return root.endsWith('docs-es') ? 'es' : null;
}

function collectDocSlugs(root) {
	const mdFiles = [];
	walkMarkdownFiles(root, (rel) => mdFiles.push(rel));
	const slugs = mdFiles.map((rel) => slugFromRelativeMd(rel));
	const locale = localeCodeForRoot(root);
	if (locale) {
		localizedDocSlugsByLocale.set(locale, new Set(slugs));
	} else {
		for (const slug of slugs) {
			englishDocSlugs.add(slug);
		}
	}
}

for (const root of contentRoots) {
	collectHubPaths(root);
	collectDocSlugs(root);
}

/** English SSR-only hubs linked under `/docs/<locale>/…` when that locale has no translation. */
for (const hubPath of [...hubPaths]) {
	if (!hubPath.startsWith('/docs/')) continue;
	const segments = hubPath.slice('/docs'.length).split('/').filter(Boolean);
	if (segments.length === 0) continue;
	const [first] = segments;
	if (first && localizedDocSlugsByLocale.has(first)) continue;

	const enSlug = segments.join('/');
	for (const [locale, slugs] of localizedDocSlugsByLocale) {
		if (!slugs.has(enSlug)) {
			hubPaths.add(enSlug ? `/docs/${locale}/${enSlug}` : `/docs/${locale}`);
		}
	}
}

/**
 * Prerender may crawl links to `/docs/<locale>/<slug>` when only English exists (header tabs, partial translations).
 * @param {string} pathname
 */
export function isUntranslatedLocalizedDocsPath(pathname) {
	const path = pathname.replace(/\/$/, '') || pathname;
	const match = path.match(/^\/docs\/([a-z]{2}(?:-[a-z]{2})?)\/(.+)$/);
	if (!match) return false;

	const [, locale, slug] = match;
	const localized = localizedDocSlugsByLocale.get(locale);
	if (!localized) return false;
	if (localized.has(slug)) return false;

	return englishDocSlugs.has(slug);
}

/**
 * Section index URLs are omitted from prerender `entries()` but may still appear in sidebars or markdown.
 * @param {string} pathname
 */
export function isDocsSectionHubPathForPrerender(pathname) {
	const path = pathname.replace(/\/$/, '') || pathname;
	return hubPaths.has(path);
}

/** @param {string} pathname */
export function isIgnoredDocsPrerenderHttp404(pathname) {
	return (
		isDocsSectionHubPathForPrerender(pathname) || isUntranslatedLocalizedDocsPath(pathname)
	);
}