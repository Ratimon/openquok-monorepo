/**
 * Regenerates directory launch icon strips from `FEATURES_GRID_DIRECTORY_PLATFORMS`
 * and checks drift vs `BUNDLED_DIRECTORY_LOGO_SLUGS`.
 *
 * Usage:
 *   pnpm sync:readme-directory-channels
 *   pnpm sync:readme-directory-channels:check
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LANDING_PLATFORMS_TS = path.join(
	REPO_ROOT,
	'web/src/data/landing-directory-platforms.ts'
);
const TILES_TS = path.join(REPO_ROOT, 'web/src/lib/auto-launch/buildDirectoryAddChannelTiles.ts');
const README = path.join(REPO_ROOT, 'README.md');
const GETTING_STARTED = path.join(
	REPO_ROOT,
	'web/src/content/docs/getting-started/index.md'
);
const PLATFORMS_INDEX = path.join(REPO_ROOT, 'web/src/content/docs/platforms/index.md');

const MARKER_PREFIX = 'sync:readme-directory-channels';
const MARKER_ICONS = 'icons';

/** @typedef {{ channelSlug: string; label: string }} DirectoryPlatform */

/**
 * @param {string} filePath
 * @returns {DirectoryPlatform[]}
 */
function loadPlatformsFromLandingTs(filePath) {
	const source = fs.readFileSync(filePath, 'utf8');
	const arrayStart = source.indexOf('export const FEATURES_GRID_DIRECTORY_PLATFORMS');
	if (arrayStart === -1) {
		throw new Error(`${filePath}: FEATURES_GRID_DIRECTORY_PLATFORMS not found`);
	}
	const slice = source.slice(arrayStart);
	const platforms = [];
	const blockRe =
		/channelSlug:\s*'([^']+)'[\s\S]*?label:\s*'((?:\\'|[^'])*)'/g;
	let match;
	while ((match = blockRe.exec(slice)) !== null) {
		const channelSlug = match[1];
		const label = match[2].replace(/\\'/g, "'");
		platforms.push({ channelSlug, label });
	}
	if (platforms.length === 0) {
		throw new Error(`${filePath}: no directory platforms parsed`);
	}
	return platforms;
}

/**
 * @param {string} filePath
 * @returns {Set<string>}
 */
function loadBundledLogoSlugs(filePath) {
	const source = fs.readFileSync(filePath, 'utf8');
	const setStart = source.indexOf('export const BUNDLED_DIRECTORY_LOGO_SLUGS = new Set<string>([');
	if (setStart === -1) {
		throw new Error(`${filePath}: BUNDLED_DIRECTORY_LOGO_SLUGS not found`);
	}
	const close = source.indexOf(']);', setStart);
	const block = source.slice(setStart, close);
	const slugs = new Set();
	for (const match of block.matchAll(/'([^']+)'/g)) {
		slugs.add(match[1]);
	}
	return slugs;
}

/**
 * @param {string[]} labels
 */
function formatReadmeProseNameList(labels) {
	const bolded = labels.map((label) => `**${label}**`);
	if (bolded.length === 1) return bolded[0];
	if (bolded.length === 2) return `${bolded[0]} and ${bolded[1]}`;
	return `${bolded.slice(0, -1).join(', ')}, and ${bolded[bolded.length - 1]}`;
}

/**
 * @param {DirectoryPlatform[]} platforms
 */
function buildReadmeIconBlock(platforms) {
	const lines = platforms.map(
		({ channelSlug, label }) =>
			`  <a href="https://www.openquok.com/channels/${channelSlug}"><img src="./web/static/icons/link-directory/${channelSlug}.svg" alt="${label}" width="32" height="32"></a>`
	);
	return lines.join('\n');
}

/**
 * @param {DirectoryPlatform[]} platforms
 */
function buildDocsIconBlock(platforms) {
	return platforms
		.map(
			({ channelSlug, label }) =>
				`<a href="/channels/${channelSlug}" title="${label}"><img src="/icons/link-directory/${channelSlug}.svg" alt="${label}" width="32" height="32" /></a>`
		)
		.join('\n');
}

/**
 * @param {string} body
 * @param {string} markerKind
 * @param {string} replacement
 */
function replaceMarkedRegion(body, markerKind, replacement) {
	const start = `<!-- ${MARKER_PREFIX}:${markerKind}:start -->`;
	const end = `<!-- ${MARKER_PREFIX}:${markerKind}:end -->`;
	const startIdx = body.indexOf(start);
	const endIdx = body.indexOf(end);
	if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
		throw new Error(`missing ${MARKER_PREFIX}:${markerKind} markers`);
	}
	const before = body.slice(0, startIdx + start.length);
	const after = body.slice(endIdx);
	return `${before}\n${replacement}\n${after}`;
}

/**
 * @param {string} body
 * @param {string} markerKind
 * @param {string} expected
 */
function normalizeMarkedContent(text) {
	return text.replace(/^\n/, '').replace(/\n$/, '');
}

function regionMatches(body, markerKind, expected) {
	const start = `<!-- ${MARKER_PREFIX}:${markerKind}:start -->`;
	const end = `<!-- ${MARKER_PREFIX}:${markerKind}:end -->`;
	const startIdx = body.indexOf(start);
	const endIdx = body.indexOf(end);
	if (startIdx === -1 || endIdx === -1) return false;
	const inner = normalizeMarkedContent(body.slice(startIdx + start.length, endIdx));
	return inner === normalizeMarkedContent(expected);
}

/**
 * @param {DirectoryPlatform[]} platforms
 * @param {Set<string>} bundledSlugs
 */
function assertSlugParity(platforms, bundledSlugs) {
	const landingSlugs = new Set(platforms.map((p) => p.channelSlug));
	for (const slug of bundledSlugs) {
		if (!landingSlugs.has(slug)) {
			throw new Error(
				`BUNDLED_DIRECTORY_LOGO_SLUGS has "${slug}" but FEATURES_GRID_DIRECTORY_PLATFORMS does not`
			);
		}
	}
	for (const slug of landingSlugs) {
		if (!bundledSlugs.has(slug)) {
			throw new Error(
				`FEATURES_GRID_DIRECTORY_PLATFORMS has "${slug}" but BUNDLED_DIRECTORY_LOGO_SLUGS does not`
			);
		}
	}
}

function syncReadme(platforms) {
	const icons = buildReadmeIconBlock(platforms);
	const nameList = formatReadmeProseNameList(platforms.map((p) => p.label));
	const prose = `${nameList} use a product profile on [My Products](https://www.openquok.com/account/products) and the same [browser extension](https://www.openquok.com/browser-extension) ([Chrome Web Store](https://chromewebstore.google.com/detail/openquok/diloknijkhhggpfhenpoccnjbcjdoedn)) as Skool — for directory autofill, not OAuth to the directory site. You submit on the directory site yourself.`;

	let body = fs.readFileSync(README, 'utf8');
	body = replaceMarkedRegion(body, MARKER_ICONS, icons);
	body = replaceMarkedRegion(body, 'prose', prose);
	fs.writeFileSync(README, body);
}

function syncDocsIcons(filePath, platforms) {
	const icons = buildDocsIconBlock(platforms);
	let body = fs.readFileSync(filePath, 'utf8');
	body = replaceMarkedRegion(body, MARKER_ICONS, icons);
	fs.writeFileSync(filePath, body);
}

function main() {
	const check = process.argv.includes('--check');
	const platforms = loadPlatformsFromLandingTs(LANDING_PLATFORMS_TS);
	const bundledSlugs = loadBundledLogoSlugs(TILES_TS);
	assertSlugParity(platforms, bundledSlugs);

	const readmeIcons = buildReadmeIconBlock(platforms);
	const readmeProse = `${formatReadmeProseNameList(platforms.map((p) => p.label))} use a product profile on [My Products](https://www.openquok.com/account/products) and the same [browser extension](https://www.openquok.com/browser-extension) ([Chrome Web Store](https://chromewebstore.google.com/detail/openquok/diloknijkhhggpfhenpoccnjbcjdoedn)) as Skool — for directory autofill, not OAuth to the directory site. You submit on the directory site yourself.`;
	const docsIcons = buildDocsIconBlock(platforms);

	const checks = [
		[README, MARKER_ICONS, readmeIcons],
		[README, 'prose', readmeProse],
		[GETTING_STARTED, MARKER_ICONS, docsIcons],
		[PLATFORMS_INDEX, MARKER_ICONS, docsIcons],
	];

	if (check) {
		let drift = false;
		for (const [filePath, kind, expected] of checks) {
			const body = fs.readFileSync(filePath, 'utf8');
			if (!regionMatches(body, kind, expected)) {
				console.error(`drift: ${path.relative(REPO_ROOT, filePath)} (${kind}) needs sync`);
				drift = true;
			}
		}
		if (drift) process.exit(1);
		return;
	}

	syncReadme(platforms);
	syncDocsIcons(GETTING_STARTED, platforms);
	syncDocsIcons(PLATFORMS_INDEX, platforms);
	console.log(`synced directory channels (${platforms.length} sites)`);
}

main();