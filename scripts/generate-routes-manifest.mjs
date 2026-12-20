#!/usr/bin/env node
/**
 * Generate Routes Manifest
 *
 * Scans the SvelteKit routes directory and writes JSON for backend sitemap generation
 * when the web app tree is not available at runtime (e.g. production API host).
 *
 * Usage: pnpm backend:generate-routes-manifest
 * Output: backend/static/routes-manifest.json
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { resolveManifestRouteChangeFreq } from './sitemapRouteChangeFreq.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROUTES_DIR = path.join(__dirname, '../web/src/routes');
const WEB_CONSTANTS_DIR = path.join(__dirname, '../web/src/lib/content/constants');
const OUTPUT_FILE = path.join(__dirname, '../backend/static/routes-manifest.json');
const SITEMAP_PROGRAMMATIC_PATHS_FILE = path.join(
	__dirname,
	'../backend/static/sitemap-programmatic-paths.json'
);
const WEB_PACKAGE_DIR = path.join(__dirname, '../web');

/** Keep in sync with backend/middlewares/generateSitemap.ts bundled programmatic paths JSON. */
function exportSitemapProgrammaticPaths() {
	const exportScript = path.join(
		WEB_PACKAGE_DIR,
		'src/lib/seo/sitemap/writeSitemapProgrammaticPathsJson.export.test.ts'
	);
	if (!fs.existsSync(exportScript)) {
		console.warn(`Sitemap export script missing: ${exportScript}`);
		return false;
	}

	try {
		execSync('pnpm exec vitest run --config vitest.sitemap-export.config.ts --no-file-parallelism', {
			cwd: WEB_PACKAGE_DIR,
			stdio: 'inherit',
			env: { ...process.env, NODE_ENV: 'production' }
		});
		return fs.existsSync(SITEMAP_PROGRAMMATIC_PATHS_FILE);
	} catch (error) {
		console.warn('Failed to export sitemap programmatic paths; using existing JSON if present.', error);
		return fs.existsSync(SITEMAP_PROGRAMMATIC_PATHS_FILE);
	}
}

function loadSitemapProgrammaticPaths() {
	if (!fs.existsSync(SITEMAP_PROGRAMMATIC_PATHS_FILE)) {
		return { compare: [], agentChannel: [] };
	}

	try {
		const parsed = JSON.parse(fs.readFileSync(SITEMAP_PROGRAMMATIC_PATHS_FILE, 'utf8'));
		const compare = Array.isArray(parsed.compare) ? parsed.compare.filter((p) => typeof p === 'string') : [];
		const agentChannel = Array.isArray(parsed.agentChannel)
			? parsed.agentChannel.filter((p) => typeof p === 'string')
			: [];
		return { compare, agentChannel };
	} catch {
		return { compare: [], agentChannel: [] };
	}
}

const AGENT_HOST_PAGE_REGEX =
	/pageType:\s*['"]agent-host['"][\s\S]*?slug:\s*['"]([^'"]+)['"][\s\S]*?available:\s*(true|false)/g;

/** Host seed files omit `pageType`; they still export `slug` + `available`. */
const AGENT_HOST_SEED_REGEX =
	/slug:\s*['"]([^'"]+)['"][\s\S]*?available:\s*(true|false)/g;

const CHANNEL_PAGE_REGEX =
	/slug:\s*['"]([^'"]+)['"],\s*\n\s*platformId:[\s\S]*?available:\s*(true|false)/g;

const CATALOG_TS_SKIP = new Set(['index.ts', 'types.ts', 'shared.ts', 'hub.ts', 'builders.ts']);

const EXCLUDED_PATTERNS = {
	includes: ['(protected)', '(auth)', 'not-found'],
	startsWith: ['_', '[']
};

const EXCLUDED_PATHS = ['sitemap.xml', 'robots.txt', 'api', 'favicon.ico'];

/** Keep in sync with backend/middlewares/generateSitemap.ts (MANIFEST_NON_INDEXABLE_*). */
const COMPARE_HUB_BASE_SLUG = 'openquok';

const MANIFEST_NON_INDEXABLE_EXACT = new Set([
	'/p',
	'/docs/markdown',
	'/llms.txt',
	'/llms-full.txt',
	'/rss.xml'
]);

const MANIFEST_NON_INDEXABLE_PREFIXES = [
	'/oauth',
	'/integration',
	'/join-org',
	'/cli',
	'/claim',
	'/products/preview'
];

/** Keep in sync with backend/middlewares/generateSitemap.ts. */
const PUBLIC_TOOL_CHANNEL_PATHS = [
	'/tools/photo-editor',
	'/tools/skill-builder',
	'/tools/best-time-to-post',
	'/tools/humanizer',
	'/tools/payload-wizard'
];

/** Humanizer rewrites locally, so coming-soon scheduler slugs still get sample pages. */
const PUBLIC_TOOL_CHANNEL_PATH_HUMANIZER = '/tools/humanizer';

/** Payload Wizard channel pages follow API marketing platform slugs. */
const PUBLIC_TOOL_CHANNEL_PATH_PAYLOAD_WIZARD = '/tools/payload-wizard';

const LISTING_HUB_PREFIXES = ['/playbooks', '/building-blocks'];

/** Keep in sync with backend/middlewares/generateSitemap.ts and channels/api/index.ts. */
const PUBLIC_API_MARKETING_HUB_PATHS = [
	'/social-media-posting-api',
	'/social-media-scheduling-api'
];

const PUBLIC_API_POSTING_PLATFORM_SLUGS_REGEX =
	/export const PUBLIC_API_POSTING_PLATFORM_SLUGS:\s*readonly[^=]*=\s*\[([\s\S]*?)\]/;

const CHANNEL_SLUG_REGEX = /slug:\s*['"]([^'"]+)['"],\s*\n\s*platformId:/g;

const COMPARE_PRODUCT_SLUG_REGEX = /slug:\s*['"]([^'"]+)['"],/;

function isIndexableManifestPath(routePath) {
	if (MANIFEST_NON_INDEXABLE_EXACT.has(routePath)) return false;

	for (const prefix of MANIFEST_NON_INDEXABLE_PREFIXES) {
		if (routePath === prefix || routePath.startsWith(`${prefix}/`)) {
			return false;
		}
	}

	return true;
}

function scanRoutes(dirPath, previousFolder = '') {
	const routes = [];

	try {
		const dirents = fs.readdirSync(dirPath, { withFileTypes: true });

		for (const dirent of dirents) {
			if (!dirent.isDirectory()) continue;

			const dirName = dirent.name;

			if (
				EXCLUDED_PATTERNS.includes.some((pattern) => dirName.includes(pattern)) ||
				EXCLUDED_PATTERNS.startsWith.some((pattern) => dirName.startsWith(pattern)) ||
				EXCLUDED_PATHS.includes(dirName)
			) {
				continue;
			}

			const fullPath = path.join(dirPath, dirName);
			const isRouteGroup = dirName.match(/^\(.*\)$/);

			if (!isRouteGroup) {
				const routePath = previousFolder === '' ? `/${dirName}` : `/${previousFolder}/${dirName}`;

				if (
					!EXCLUDED_PATHS.some(
						(excluded) => routePath.includes(`/${excluded}`) || routePath === `/${excluded}`
					)
				) {
					routes.push({
						path: routePath,
						priority: 0.7,
						changeFreq: resolveManifestRouteChangeFreq(routePath, 'static'),
						type: 'static'
					});
				}
			}

			const childRoutes = scanRoutes(
				fullPath,
				isRouteGroup ? previousFolder : previousFolder ? `${previousFolder}/${dirName}` : dirName
			);
			routes.push(...childRoutes);
		}
	} catch (error) {
		console.error(`Error reading directory ${dirPath}:`, error.message);
	}

	return routes;
}

function isCatalogSeedTsFile(name) {
	if (!name.endsWith('.ts')) return false;
	if (name.endsWith('.test.ts') || name.endsWith('.d.ts')) return false;
	return !CATALOG_TS_SKIP.has(name);
}

function readCatalogDirFiles(dirPath) {
	if (!fs.existsSync(dirPath)) return [];

	const contents = [];

	const walk = (currentDir) => {
		for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
			const fullPath = path.join(currentDir, entry.name);
			if (entry.isDirectory()) {
				walk(fullPath);
				continue;
			}
			if (entry.isFile() && isCatalogSeedTsFile(entry.name)) {
				contents.push(fs.readFileSync(fullPath, 'utf-8'));
			}
		}
	};

	walk(dirPath);
	return contents;
}

function readCatalogFiles(constantsDir, preferredSegments, fallbackSegment) {
	const preferredDir = path.join(constantsDir, ...preferredSegments);
	if (fs.existsSync(preferredDir)) {
		const preferredFiles = readCatalogDirFiles(preferredDir);
		if (preferredFiles.length > 0) return preferredFiles;
	}
	return readCatalogDirFiles(path.join(constantsDir, fallbackSegment));
}

function extractAgentHostSlugs(content) {
	const fromPageType = extractAvailableSlugs(content, AGENT_HOST_PAGE_REGEX);
	if (fromPageType.length > 0) return fromPageType;
	return extractAvailableSlugs(content, AGENT_HOST_SEED_REGEX);
}

function extractMcpSeedSlugs(content) {
	const slugs = [];
	const slugRegex = /slug:\s*['"]([^'"]+)['"]/g;

	for (const match of content.matchAll(slugRegex)) {
		if (match[1]) slugs.push(match[1]);
	}

	return slugs;
}

function extractAvailableSlugs(content, regex) {
	const slugs = [];

	for (const match of content.matchAll(regex)) {
		const slug = match[1];
		const available = match[2];
		if (slug && available === 'true') {
			slugs.push(slug);
		}
	}

	return slugs;
}

function extractPublicCatalogSlugs(constantsDir = WEB_CONSTANTS_DIR) {
	const agentFiles = readCatalogFiles(constantsDir, ['agents', 'hosts'], 'agents');
	const channelFiles = readCatalogFiles(
		constantsDir,
		['channels', 'catalog', 'platforms'],
		'channels'
	);
	const mcpFiles = readCatalogFiles(constantsDir, ['mcps', 'hosts'], 'mcps');

	const agentHosts = agentFiles.flatMap((content) => extractAgentHostSlugs(content));
	const mcpClients = mcpFiles.flatMap((content) => extractMcpSeedSlugs(content));
	const channels = channelFiles.flatMap((content) =>
		extractAvailableSlugs(content, CHANNEL_PAGE_REGEX)
	);

	return {
		agents: [...new Set([...agentHosts, ...mcpClients])],
		channels: [...new Set(channels)]
	};
}

function extractAllChannelSlugs(constantsDir = WEB_CONSTANTS_DIR) {
	const channelFiles = readCatalogFiles(
		constantsDir,
		['channels', 'catalog', 'platforms'],
		'channels'
	);
	const slugs = [];

	for (const content of channelFiles) {
		for (const match of content.matchAll(CHANNEL_SLUG_REGEX)) {
			if (match[1]) slugs.push(match[1]);
		}
	}

	return [...new Set(slugs)];
}

function extractCompareProductSlugs(constantsDir = WEB_CONSTANTS_DIR) {
	const competitorFiles = readCatalogDirFiles(path.join(constantsDir, 'competitors'));
	const slugs = [];

	for (const content of competitorFiles) {
		const match = content.match(COMPARE_PRODUCT_SLUG_REGEX);
		if (match?.[1]) slugs.push(match[1]);
	}

	return [...new Set(slugs)];
}

function extractPublicApiPlatformSlugs(constantsDir = WEB_CONSTANTS_DIR) {
	const indexPath = path.join(constantsDir, 'apis', 'index.ts');
	if (!fs.existsSync(indexPath)) return [];

	const content = fs.readFileSync(indexPath, 'utf-8');
	const blockMatch = content.match(PUBLIC_API_POSTING_PLATFORM_SLUGS_REGEX);
	if (!blockMatch?.[1]) return [];

	const slugs = [];
	const slugRegex = /['"]([^'"]+)['"]/g;

	for (const match of blockMatch[1].matchAll(slugRegex)) {
		if (match[1]) slugs.push(match[1]);
	}

	return [...new Set(slugs)];
}

function buildPublicApiMarketingRoutes(constantsDir = WEB_CONSTANTS_DIR) {
	const platformSlugs = extractPublicApiPlatformSlugs(constantsDir);
	const routes = [];

	for (const hubPath of PUBLIC_API_MARKETING_HUB_PATHS) {
		routes.push({
			path: hubPath,
			priority: 0.8,
			changeFreq: resolveManifestRouteChangeFreq(hubPath, 'programmatic-api-marketing-hub'),
			type: 'programmatic-api-marketing-hub'
		});

		for (const slug of platformSlugs) {
			const path = `${hubPath}/${encodeURIComponent(slug)}`;
			routes.push({
				path,
				priority: 0.75,
				changeFreq: resolveManifestRouteChangeFreq(path, 'programmatic-api-marketing-platform'),
				type: 'programmatic-api-marketing-platform'
			});
		}
	}

	return routes;
}

function buildProgrammaticRoutes(constantsDir = WEB_CONSTANTS_DIR) {
	const catalog = extractPublicCatalogSlugs(constantsDir);
	const compareSlugs = extractCompareProductSlugs(constantsDir);
	const allChannels = extractAllChannelSlugs(constantsDir);
	const { compare: comparePaths, agentChannel: agentChannelPaths } = loadSitemapProgrammaticPaths();
	const routes = [];

	for (const comparePath of comparePaths) {
		routes.push({
			path: comparePath,
			priority: 0.75,
			changeFreq: resolveManifestRouteChangeFreq(comparePath, 'programmatic-compare'),
			type: 'programmatic-compare'
		});
	}

	for (const slug of compareSlugs) {
		if (slug !== COMPARE_HUB_BASE_SLUG) {
			const path = `/alternatives/${encodeURIComponent(slug)}`;
			routes.push({
				path,
				priority: 0.75,
				changeFreq: resolveManifestRouteChangeFreq(path, 'programmatic-alternatives'),
				type: 'programmatic-alternatives'
			});
		}
	}

	for (const agentChannelPath of agentChannelPaths) {
		routes.push({
			path: agentChannelPath,
			priority: 0.7,
			changeFreq: resolveManifestRouteChangeFreq(agentChannelPath, 'programmatic-agent-channel'),
			type: 'programmatic-agent-channel'
		});
	}

	const apiPlatformSlugs = extractPublicApiPlatformSlugs(constantsDir);

	for (const toolPrefix of PUBLIC_TOOL_CHANNEL_PATHS) {
		const channelSlugs =
			toolPrefix === PUBLIC_TOOL_CHANNEL_PATH_HUMANIZER
				? allChannels
				: toolPrefix === PUBLIC_TOOL_CHANNEL_PATH_PAYLOAD_WIZARD
					? apiPlatformSlugs
					: catalog.channels;
		for (const channelSlug of channelSlugs) {
			const path = `${toolPrefix}/${encodeURIComponent(channelSlug)}`;
			routes.push({
				path,
				priority: 0.7,
				changeFreq: resolveManifestRouteChangeFreq(path, 'programmatic-tool-channel'),
				type: 'programmatic-tool-channel'
			});
		}
	}

	routes.push(...buildPublicApiMarketingRoutes(constantsDir));

	return routes;
}

function publicCatalogSlugsToRoutes(catalog) {
	const routes = [];

	for (const slug of catalog.agents) {
		const path = `/agents/${encodeURIComponent(slug)}`;
		routes.push({
			path,
			priority: 0.8,
			changeFreq: resolveManifestRouteChangeFreq(path, 'public-catalog'),
			type: 'public-catalog'
		});
	}

	for (const slug of catalog.channels) {
		const path = `/channels/${encodeURIComponent(slug)}`;
		routes.push({
			path,
			priority: 0.8,
			changeFreq: resolveManifestRouteChangeFreq(path, 'public-catalog'),
			type: 'public-catalog'
		});
	}

	return routes;
}

function generateManifest() {
	console.log('Scanning routes directory...');
	console.log(`   Source: ${ROUTES_DIR}`);

	if (!fs.existsSync(ROUTES_DIR)) {
		console.error(`Routes directory not found: ${ROUTES_DIR}`);
		process.exit(1);
	}

	const routes = scanRoutes(ROUTES_DIR)
		.filter((route) => isIndexableManifestPath(route.path));
	const catalogRoutes = publicCatalogSlugsToRoutes(extractPublicCatalogSlugs());
	const programmaticRoutes = buildProgrammaticRoutes();
	routes.push(...catalogRoutes, ...programmaticRoutes);

	const manifest = {
		generated: new Date().toISOString(),
		version: '1.0.0',
		routes,
		metadata: {
			totalRoutes: routes.length,
			excludedPatterns: EXCLUDED_PATTERNS,
			excludedPaths: EXCLUDED_PATHS
		}
	};

	const outputDir = path.dirname(OUTPUT_FILE);
	if (!fs.existsSync(outputDir)) {
		fs.mkdirSync(outputDir, { recursive: true });
	}

	fs.writeFileSync(OUTPUT_FILE, JSON.stringify(manifest, null, 2));

	console.log(`Routes manifest written: ${OUTPUT_FILE}`);
	console.log(`   Routes found: ${routes.length} (${catalogRoutes.length} catalog + ${programmaticRoutes.length} programmatic)`);
	if (routes.length > 0) {
		console.log('\nSample routes:');
		routes.slice(0, 8).forEach((route) => console.log(`   - ${route.path}`));
		if (routes.length > 8) {
			console.log(`   ... and ${routes.length - 8} more`);
		}
	}
	if (catalogRoutes.length > 0) {
		console.log('\nPublic catalog routes:');
		catalogRoutes.forEach((route) => console.log(`   - ${route.path}`));
	}
	if (programmaticRoutes.length > 0) {
		console.log(`\nProgrammatic SEO routes: ${programmaticRoutes.length} (compare, alternatives, agent×channel, tool×channel)`);
	}
}

try {
	exportSitemapProgrammaticPaths();
	generateManifest();
} catch (error) {
	console.error('Failed to generate routes manifest:', error);
	process.exit(1);
}
