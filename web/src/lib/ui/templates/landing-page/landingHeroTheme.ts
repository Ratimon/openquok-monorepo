import type { IconName } from '$data/icons';
import { icons } from '$data/icons';

/** Primary marketing `<h1>` — home `HeroMain` and hub pages that share the same hero scale (`/channels`, `/agents`). */
export const PUBLIC_LANDING_MAIN_HERO_TITLE_CLASS =
	'text-4xl font-black tracking-tight text-balance sm:text-5xl lg:text-6xl';

/**
 * Two stacked title lines for `/social-media-management` (Postiz-style).
 * Lines wrap on narrow viewports; `sm+` keeps each config line on one row when it fits.
 */
export const PUBLIC_SOCIAL_AUTOPILOT_HERO_TITLE_CLASS =
	'text-2xl font-black tracking-tight text-balance sm:text-4xl lg:text-5xl flex flex-col items-center gap-y-2 sm:gap-y-3';

export const PUBLIC_SOCIAL_AUTOPILOT_HERO_TITLE_LINE_CLASS =
	'flex w-full min-w-0 max-w-[min(100%,42rem)] flex-wrap items-baseline justify-center gap-x-1 gap-y-1.5 sm:flex-nowrap sm:gap-x-2 sm:gap-y-0';

/** Rotating accent words for the main landing hero title ("Save ___"). */
export const LANDING_HERO_HOURS_ROTATE_TEXTS = [
	'hours',
	'money',
	'man-days',
	'busywork',
	'headaches'
] as const;

export type LandingHeroSocialAgentRotateOption = {
	label: string;
	iconName: IconName;
};

/**
 * Rotating platform row for `/browser-extension` hero (`extensionhost` token in line 2).
 */
export const LANDING_HERO_BROWSER_EXTENSION_ROTATE_OPTIONS: readonly LandingHeroSocialAgentRotateOption[] =
	[
		{ label: 'Skool', iconName: icons.SkoolGlyph.name },
		{ label: 'Reddit', iconName: icons.Reddit.name },
		{ label: 'PeerPush', iconName: icons.PeerPush.name },
		{ label: 'Uneed', iconName: icons.Uneed.name }
	];

export const LANDING_HERO_BROWSER_EXTENSION_ROTATE_TEXTS =
	LANDING_HERO_BROWSER_EXTENSION_ROTATE_OPTIONS.map((option) => option.label);

/** Token in `/browser-extension` `hero.title` (e.g. `with extensionhost`). */
export const LANDING_HERO_BROWSER_EXTENSION_ROTATE_TITLE_LINE = 'extensionhost';

/**
 * Rotating agent row for `/social-media-management` hero (`agenthost` token in line 2).
 * Labels mirror `agentLabel` in `content/constants/agents/hosts/*.ts`; MCP rows use branded icons.
 */
export const LANDING_HERO_SOCIAL_AGENT_ROTATE_OPTIONS: readonly LandingHeroSocialAgentRotateOption[] =
	[
		{ label: 'ChatGPT', iconName: icons.ChatGPT.name },
		{ label: 'Claude', iconName: icons.Claude.name },
		{ label: 'Claude Code', iconName: icons.ClaudeGlyph.name },
		{ label: 'Cursor', iconName: icons.Cursor.name },
		{ label: 'Grok Bot', iconName: icons.GrokBot.name },
		{ label: 'OpenClaw', iconName: icons.OpenClaw.name },
		{ label: 'Hermes Agent', iconName: icons.HermesAgent.name },
		{ label: 'Dots', iconName: icons.Dots.name },
		{ label: 'Meta Muse', iconName: icons.MetaMuse.name },
		{ label: 'ThinkRail', iconName: icons.ThinkRail.name },
		{ label: 'Orca', iconName: icons.Orca.name },
		{ label: 'Manus', iconName: icons.Manus.name },
		{ label: 'Cue', iconName: icons.Cue.name },
		{ label: 'Rakazo', iconName: icons.Rakazo.name },
		{ label: 'OpenBot', iconName: icons.OpenBot.name },
		{ label: 'MausBot', iconName: icons.MausBot.name },
		{ label: 'Tucano', iconName: icons.Tucano.name },
		{ label: 'Codync', iconName: icons.Codync.name }
	];

/** @deprecated Use `LANDING_HERO_SOCIAL_AGENT_ROTATE_OPTIONS` — labels only for `TextRotate` fallbacks. */
export const LANDING_HERO_SOCIAL_AGENT_ROTATE_TEXTS = LANDING_HERO_SOCIAL_AGENT_ROTATE_OPTIONS.map(
	(option) => option.label
);

/**
 * Token in `hero.title` (e.g. `autopilot with agenthost`) — renders icon + rotating agent label (Postiz-style).
 */
export const LANDING_HERO_SOCIAL_AGENT_ROTATE_TITLE_LINE = 'agenthost';

/** Rotating phrases for the main landing hero slogan ("___" highlight). */
export const LANDING_HERO_SLOGAN_NOT_ROTATE_TEXTS = [
	'not hours',
	'not money',
	'not man-days',
	'not busywork'
] as const;

const LANDING_HERO_TITLE_GRADIENT_PRIMARY =
	'bg-gradient-to-r from-emerald-300 via-lime-300 to-amber-300 bg-clip-text text-transparent';

const LANDING_HERO_TITLE_GRADIENT_ACCENT =
	'bg-gradient-to-r from-fuchsia-300 via-rose-300 to-orange-300 bg-clip-text text-transparent';

type LandingHeroTitleSegment = { text: string; highlight: boolean };

/** Longest first so regex alternation prefers multi-word phrases over substrings. */
const LANDING_HERO_TITLE_HIGHLIGHT_WORDS = [
	// API & programmatic SEO (longest phrases first)
	'scheduling API payload',
	'posting API payload',
	'scheduling API platforms',
	'posting API platforms',
	'best time to post calculator',
	'directly from Chrome',
	'connected channels',
	'API payload wizard',
	'structured response',
	'marketing playbooks',
	'scheduling playbooks',
	'document carousels',
	'photo carousels',
	'social media',
	'social media tools',
	'content calendar',
	'building blocks',
	'Featured Blog',
	'Latest Blog',
	'Blog',
	'social platforms',
	'social networks',
	'directory launch',
	'publish on time',
	'Scheduling API',
	'Posting API',
	'Twitter / X',
	'payload wizard',
	'thread replies',
	'trending audio',
	'inbox upload',
	'viral formats',
	'viral posts',
	'this week',
	'original content',
	'full social chart',
	'social chart',
	'full chart',
	'now',
	'winning',
	'social scheduling',
	'photo editor',
	'skill builder',
	'free tools',
	'public API',
	'post payloads',
	'every channel',
	'schedule once',
	'three steps',
	'your product',
	'one request',
	'modify further',
	'AI humanizer',
	'per-platform',
	'perfect plan',
	'viral format',
	'in action',
	'one place',
	'AI agents',
	'autopilot',
	'AI draft',
	'best fit',
	'humanize',
	// Autonomous agent hosts
	'Grok Bot',
	'Dots',
	'Meta Muse',
	'ThinkRail',
	'Orca',
	'Manus',
	'Cue',
	'Gemini Task',
	'Claude Duet',
	'Rakazo',
	'OpenBot',
	'MausBot',
	'Tucano',
	'Codync',
	'openclaw',
	'hermes',
	'agent hosts',
	'agents',
	// MCP clients & agent tooling
	'VS Code / Copilot',
	'Antigravity CLI',
	'Android Studio',
	'Devin Desktop',
	'Claude',
	'Claude Code',
	'Muse Code',
	'MCP servers',
	'MCP clients',
	'MCP-native',
	'agent-native',
	'ChatGPT',
	'Codex',
	'Cursor',
	'Claude',
	'Warp',
	'Grok Build',
	'OpenCode',
	'Amp',
	'dockerized',
	// Social channels & networks
	'instagram',
	'facebook',
	'linkedin',
	'youtube',
	'threads',
	'tiktok',
	'bluesky',
	'Dev.to',
	'channels',
	'Shorts',
	'link previews',
	'reels',
	'tweets',
	'X',
	'X articles',
	'Reel',
	'Reels',
	'Story',
	'Storys',
	'graphemes',
	'@mentions',
	'skool',
	'autofill',
	'your content',
	'from any tab',
	'from any page',
	'without copy-paste',
	'directly',
	'Chrome',
	'extension',
	'post editor',
	'avoid getting banned',
	'lower ban risk',
	'reddit.com',
	'Reddit',
	'subreddit',
	// Social channels & networks
	'alternatives',
	// Build-backlinks hub category names (before bare `directories` / `directory`)
	'maker and dev directories',
	'ai tool directories',
	'relevant directories',
	'multiple directories',
	'directories',
	'directory',
	'launch platforms',
	'product launchpad',
	'launch deals',
	'launch plan',
	'submission costs',
	'not weeks',
	'PeerPush',
	'Uneed',
	'Open Launch',
	'TinyLaunch',
	'Fazier',
	'DevHunt',
	'Nick Launches',
	'IndieHub',
	'AlternativeTo',
	'StartupInspire',
	'Random SaaS',
	'Trustpilot',
	'GetMoreBacklinks',
	'LaunchDirectories',
	'LaunchRepo',
	'BoringLaunch',
	// Protected account app heroes
	'Reusable Templates',
	'Media Library',
	'My Playbooks',
	'playbooks & backlinks',
	'backlink',
	'Backlinks',
	'backlink directory',
	'My Dashboard',
	'Auto Plugs',
	'Calendar',
	// Product & workflow terms
	'OpenQuok',
	'Buffer',
	'Postiz',
	'Mixpost',
	'Hootsuite',
	'carousels',
	'analytics',
	'Admin',
	'Member',
	'workspace',
	'thumbnail',
	'conversation',
	'effortlessly',
	'efficiently',
	'confidently',
	'peacefully',
	'correctly',
	'checklist',
	'workflow',
	'profiles',
	'terminal',
	'sessions',
	'securely',
	'approve',
	'minimal',
	'quickly',
	'winners',
	'interate',
	'editor',
	'prompt',
	'repost',
	'replies',
	'series',
	'response',
	'request',
	'typescript',
	'Node.js',
	'batch',
	'cloud',
	'craft',
	'layer',
	'plans',
	'plugs',
	'scale',
	'setup',
	'stack',
	'steps',
	'track',
	'tags',
	'bulk',
	'plan',
	'B2B',
	'cli',
	'vs',
	'questions'
] as const;

/**
 * Exact section titles (compare/alternatives detail) where the trailing substring
 * gets the white chip; remainder uses gradient segments.
 */
const LANDING_HERO_FULL_TITLE_TRAILING_CHIP: Record<string, string> = {
	'Platform overview': 'overview',
	'Pricing & plans': 'plans',
	'Feature comparison': 'comparison',
	'Directory launch features': 'features',
	'Supported social channels': 'channels',
	'Supported directory channels': 'channels',
	'More comparisons': 'comparisons'
};

function parseFullTitleTrailingChipSegments(text: string): LandingHeroTitleSegment[] | null {
	const trailing = LANDING_HERO_FULL_TITLE_TRAILING_CHIP[text.trim()];
	if (!trailing) return null;

	const highlightStart = text.lastIndexOf(trailing);
	if (highlightStart < 0) return null;

	const before = text.slice(0, highlightStart);
	const after = text.slice(highlightStart + trailing.length);

	return [
		before ? { text: before, highlight: false } : null,
		{ text: trailing, highlight: true },
		after ? { text: after, highlight: false } : null
	].filter((segment): segment is LandingHeroTitleSegment => segment !== null);
}

function escapeRegExpLiteral(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** `@` is not a word character, so `\b` never matches before tokens like `@mentions`. */
function buildHighlightSplitPattern(word: string): string {
	const escaped = escapeRegExpLiteral(word);
	if (word.startsWith('@')) {
		return `(?<=[\\s,]|^)${escaped}(?=$|[\\s,])`;
	}
	return `\\b${escaped}\\b`;
}

const TITLE_PART_HIGHLIGHT_PHRASE = new RegExp(
	`^(?:${LANDING_HERO_TITLE_HIGHLIGHT_WORDS.map(escapeRegExpLiteral).join('|')})$`,
	'i'
);

const TITLE_PART_HIGHLIGHT_SPLIT = new RegExp(
	`(${LANDING_HERO_TITLE_HIGHLIGHT_WORDS.map(buildHighlightSplitPattern).join('|')})`,
	'gi'
);

function parseLandingHeroTitlePartSegments(text: string): LandingHeroTitleSegment[] {
	if (!text) return [];

	const trailingChip = parseFullTitleTrailingChipSegments(text);
	if (trailingChip) return trailingChip;

	const parts = text.split(TITLE_PART_HIGHLIGHT_SPLIT);
	const out: LandingHeroTitleSegment[] = [];
	for (const p of parts) {
		if (p === '') continue;
		out.push({ text: p, highlight: TITLE_PART_HIGHLIGHT_PHRASE.test(p) });
	}
	return out;
}

function landingHeroTitlePartHasHighlight(segments: LandingHeroTitleSegment[]): boolean {
	return segments.some((segment) => segment.highlight);
}

function titleNonHighlightGradientClass(nonHighlightIndex: number): string {
	return nonHighlightIndex === 0
		? LANDING_HERO_TITLE_GRADIENT_PRIMARY
		: LANDING_HERO_TITLE_GRADIENT_ACCENT;
}

function titleSegmentClass(
	segmentIndex: number,
	segments: LandingHeroTitleSegment[]
): string {
	return titleSegmentClassWithOffset(segmentIndex, segments, 0);
}

function titleSegmentClassWithOffset(
	segmentIndex: number,
	segments: LandingHeroTitleSegment[],
	nonHighlightOffset: number
): string {
	let nonHighlightBefore = nonHighlightOffset;
	for (let i = 0; i < segmentIndex; i++) {
		if (!segments[i].highlight) nonHighlightBefore++;
	}
	return titleNonHighlightGradientClass(nonHighlightBefore);
}

export const landingHeroTheme = {
	hoursRotateTexts: LANDING_HERO_HOURS_ROTATE_TEXTS,
	sloganNotRotateTexts: LANDING_HERO_SLOGAN_NOT_ROTATE_TEXTS,
	subtitleClass: 'text-xs font-bold tracking-wider text-primary uppercase sm:text-sm',
	descriptionClass:
		'pt-2 text-base font-medium leading-relaxed text-pretty text-base-content/70 sm:text-lg',
	ctaButtonClass:
		'my-2 w-full max-w-full justify-center rounded-full px-5 text-sm sm:w-auto sm:max-w-xs sm:px-10 sm:text-base lg:text-lg',
	/** Docs CTA uses a longer label — skip max-w-xs so glitch text is not clipped. */
	docsCtaButtonClass:
		'my-2 w-full max-w-none justify-center rounded-full px-5 text-sm whitespace-normal text-center sm:px-10 sm:w-auto sm:whitespace-nowrap sm:text-base lg:text-lg',
	/** Hero CTAs: stack full-width on small screens; row + wrap from `sm`. */
	dualCtaRowClass:
		'flex w-full max-w-md flex-col items-stretch gap-2 pt-2 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center lg:justify-start',
	/** Three hero CTAs (API hub): one centered row from `sm` (no orphan button on a second line). */
	tripleCtaRowClass:
		'flex w-full flex-col items-stretch gap-2 pt-2 sm:flex-row sm:flex-nowrap sm:items-center sm:justify-center',
	compactCtaButtonClass:
		'w-full max-w-full justify-center rounded-full px-5 text-sm sm:w-auto sm:max-w-none sm:shrink-0 sm:px-7 sm:text-base',
	compactDocsCtaButtonClass:
		'w-full max-w-full justify-center rounded-full px-5 text-sm sm:w-auto sm:max-w-none sm:shrink-0 sm:px-7 sm:text-base',
	imageClass: 'h-auto w-full rounded-lg shadow-2xl ring-1 ring-base-content/10',
	titlePartClass: (index: number, total: number) => {
		if (index === 0) return 'text-base-content';
		if (total >= 3 && index === total - 1) return LANDING_HERO_TITLE_GRADIENT_ACCENT;
		return LANDING_HERO_TITLE_GRADIENT_PRIMARY;
	},
	titleSegmentClass,
	titleSegmentClassWithOffset,
	parseLandingHeroTitlePartSegments,
	landingHeroTitlePartHasHighlight
};

export type LandingHeroTheme = typeof landingHeroTheme;
