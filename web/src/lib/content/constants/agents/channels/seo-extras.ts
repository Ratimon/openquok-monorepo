/**
 * Optional per-host, per-platform keyword phrases for `/agents/{host}/{channel}`.
 * Merged into page `keywords` in `channels/general.ts` — keep phrases accurate (no false product claims).
 */
const HOST_PLATFORM_SEO_EXTRAS: Readonly<
	Record<string, Readonly<Partial<Record<string, readonly string[]>>>>
> = {
	'meta-muse': {
		Facebook: [
			'Meta Muse Facebook',
			'schedule Facebook posts Meta Muse',
			'Meta AI agent Facebook Page',
			'Facebook creator Meta personal agent'
		],
		Instagram: [
			'Meta Muse Instagram',
			'schedule Instagram Meta Muse',
			'Meta AI agent Instagram creator',
			'Instagram Reels Muse scheduling'
		],
		Threads: [
			'Meta Muse Threads',
			'schedule Threads from Meta Muse',
			'Meta Threads agent scheduling'
		]
	},
	manus: {
		Instagram: [
			'Manus Video Editor Instagram launch',
			'Manus schedule Instagram posts',
			'Manus Studio social launch'
		],
		YouTube: [
			'Manus video export YouTube schedule',
			'Manus Video Editor YouTube launch'
		],
		TikTok: ['Manus short video TikTok schedule', 'Manus launch TikTok posts'],
		LinkedIn: ['Manus B2B LinkedIn schedule', 'Manus Studio LinkedIn launch']
	},
	openclaw: {
		X: ['OpenClaw X scheduler', 'schedule X posts from Telegram OpenClaw'],
		LinkedIn: ['OpenClaw LinkedIn automation', 'self-hosted agent LinkedIn posts']
	},
	hermes: {
		X: ['Hermes Agent X scheduling', 'Hermes gateway social posts'],
		Discord: ['Hermes Discord agent schedule posts']
	},
	'grok-bot': {
		X: ['Grok Bot X scheduling', 'xAI agent schedule X posts', 'schedule X Premium articles from Grok Bot']
	},
	dots: {
		LinkedIn: ['Dots LinkedIn scheduling', 'ChatGPT dot LinkedIn drafts'],
		X: ['Dots X scheduling', 'OpenAI dot social posts'],
		Instagram: ['Dots Instagram creator scheduling', 'dot content production OpenQuok']
	},
	thinkrail: {
		'Dev.to': ['ThinkRail Dev.to scheduling', 'pi agent Dev.to posts', 'worktree IDE developer blog']
	}
};

/** Host-wide extras on every channel page (search intents that are not platform-specific). */
const HOST_GLOBAL_SEO_EXTRAS: Readonly<Record<string, readonly string[]>> = {
	'meta-muse': [
		'Meta Muse WhatsApp',
		'muse.ai social scheduling',
		'Muse Secure VM OpenQuok',
		'Meta personal agent schedule posts'
	],
	manus: [
		'Manus vs Cue social media',
		'Manus 2.0 openquok-core',
		'Manus Skills social posts',
		'Manus Cloud Computer CLI'
	],
	cue: [
		'Cue vs Manus social media',
		'Cue agent social graph OpenQuok',
		'Cue official API scheduling',
		'Cue openquok-core skill',
		'Cue CLI social posts'
	],
	openclaw: [
		'OpenClaw Telegram scheduler',
		'OpenClaw WhatsApp social posts',
		'self-hosted AI agent scheduling'
	],
	hermes: ['Hermes Telegram social scheduler', 'Nous Hermes Skills Hub posts'],
	'grok-bot': [
		'Grok Bot cloud computer social',
		'xAI Grok teammate scheduling',
		'xAI Grok Bot OpenQuok',
		'Cursor Grok Bot scheduling',
		'Cursor Pro Grok Bot social posts',
		'Cursor Teams Grok Bot OpenQuok',
		'SpaceX Grok Bot social media',
		'SuperGrok Heavy Grok Bot posts',
		'Rakazo alternative Grok Bot scheduling',
		'open-source alternative Grok Bot OpenQuok'
	],
	rakazo: [
		'Rakazo vs Grok Bot social scheduling',
		'open-source Grok Bot alternative',
		'self-hosted agent OpenQuok',
		'Rakazo sandbox openquok-core'
	],
	openbot: [
		'OpenBot BYO AI social scheduling',
		'OpenBot multi-agent OpenQuok',
		'model agnostic OpenBot scheduler',
		'OpenBot macOS openquok-core'
	],
	mausbot: [
		'MausBot open source social scheduling',
		'MausBot multi-bot OpenQuok',
		'BYO Claude Codex Grok MausBot',
		'MausBot vs Grok Bot scheduling'
	],
	tucano: [
		'Tucano multi-agent social scheduling',
		'Tucano channels OpenQuok',
		'BYO harness Tucano scheduler',
		'Tucano vs MausBot scheduling'
	],
	codync: [
		'Codync open source social scheduling',
		'Codync ACP agents OpenQuok',
		'phone approval Codync scheduler',
		'Codync vs MausBot scheduling'
	],
	dots: [
		'OpenAI Dots social scheduler',
		'ChatGPT dot OpenQuok',
		'Dots vs ChatGPT MCP scheduling',
		'Dots Slack Teams social posts',
		'Dots proactive social drafts',
		'OpenAI dot cloud computer CLI'
	],
	thinkrail: ['ThinkRail pi agent scheduler', 'git worktree social media posts'],
	orca: [
		'Orca agent IDE scheduler',
		'parallel coding agents OpenQuok',
		'Orca Claude Code social posts',
		'git worktree ADE scheduling'
	]
};

export function buildAgentChannelSeoExtras(
	hostSlug: string,
	platformLabel: string
): readonly string[] {
	const global = HOST_GLOBAL_SEO_EXTRAS[hostSlug] ?? [];
	const platform = HOST_PLATFORM_SEO_EXTRAS[hostSlug]?.[platformLabel] ?? [];
	return [...global, ...platform];
}
