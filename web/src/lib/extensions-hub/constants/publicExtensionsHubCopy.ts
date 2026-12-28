import type { PublicFaqItem } from '$lib/content/constants/faq';
import {
	appendPublicGeneralFaqItems,
	PUBLIC_LISTINGS_HUB_FAQ_ITEM_IDS
} from '$lib/content/constants/faq';

import { faqHrefAgent, faqLink, publicFaqHref } from '$lib/content/utils/publicFaqLinks';

export type PublicExtensionsHubFaqSection = {
	faqSubtitle: string;
	faqTitle: string;
	faqDescription: string;
	faqItems: readonly PublicFaqItem[];
};

export type PublicExtensionsHubConfig = {
	/** Eyebrow label above the H1. */
	subtitle: string;
	/** H1 and `<title>` tag headline before the company suffix. */
	title: string;
	/** Long-tail H1 / meta title suffix for category and tag filter pages. */
	filterPageTitleSuffix: string;
	/** Short lead copy for the hero and meta description. */
	description: string;
	/** Meta keywords passed to `createMetaData`. */
	seoKeywords: readonly string[];
	faqSection: PublicExtensionsHubFaqSection;
};

export const PUBLIC_BUILDING_BLOCKS_HUB = {
	subtitle: 'Building Blocks',
	title: 'Schedule Social Media Posts — Skills & MCP Servers',
	filterPageTitleSuffix: 'Social Media Scheduling Skills & MCP',
	description:
		'Schedule and manage social media posts with installable skills and MCP servers — use Cursor, Claude, OpenClaw, and the CLI to draft, queue, and approve content on your calendar. Browse OpenQuok Core and the building blocks catalog.',
	seoKeywords: [
		'social media',
		'social media schedule',
		'schedule social media posts',
		'manage social media',
		'social media scheduling tools',
		'social media scheduler MCP server',
		'schedule social media posts from Cursor',
		'OpenQuok MCP social scheduling',
		'social media scheduling CLI skill',
		'MCP tools for social media marketing',
		'install social media scheduler on Claude',
		'schedule Threads posts MCP',
		'schedule Instagram posts MCP',
		'AI social media scheduling MCP',
		'social media automation skills for agents',
		'AI agent skills directory',
		'MCP server catalog',
		'agent skills for Claude',
		'Cursor MCP extensions',
		'OpenClaw skills',
		'Codex MCP tools',
		'Model Context Protocol servers',
		'agent building blocks',
		'SKILL.md generator',
		'AI agent tools marketplace'
	],
	faqSection: {
		faqSubtitle: 'Building blocks FAQ',
		faqTitle: 'Social scheduling skills, MCP servers, and building blocks explained',
		faqDescription:
			'What building blocks are, how they help you schedule social posts, how skills differ from MCP servers, and how they connect to playbooks and Skill Builder on OpenQuok.',
		faqItems: appendPublicGeneralFaqItems(
			[
			{
				title: 'What is a building block in OpenQuok?',
				description:
					`A building block is an installable agent extension — usually a skill (SKILL.md), an MCP server, or both. Each entry includes install commands, setup docs, and tool definitions so you can add capabilities to Claude, Cursor, Codex, OpenClaw, Hermes, and other hosts. Browse ${faqLink(publicFaqHref.buildingBlocks, 'Building Blocks')} or filter by tag on ${faqLink(publicFaqHref.agents, 'Agents')}.`
			},
			{
				title: 'How do categories, tags, and the hub sidebar work?',
				description:
					`Use the left sidebar on ${faqLink(publicFaqHref.buildingBlocks, 'Building Blocks')} for search, sort, type, categories, and tags — that is the main way to filter the catalog. For full browseable indexes, open ${faqLink(publicFaqHref.buildingBlocksCategories, 'See All categories')} or ${faqLink(publicFaqHref.buildingBlocksTags, 'See All tags')}.`
			},
			{
				title: 'How do building blocks help me schedule social posts?',
				description:
					`Install OpenQuok Core as an MCP server in ${faqLink(publicFaqHref.cursorLanding, 'Cursor')} or as a skill on ${faqLink(faqHrefAgent('openclaw'), 'OpenClaw')} and ${faqLink(faqHrefAgent('hermes'), 'Hermes')}, then ask your assistant to list integrations and queue posts — or use the ${faqLink(publicFaqHref.cliSetupGuides, 'CLI')} for scripted batches. ${faqLink(publicFaqHref.signUp, 'Sign up')}, connect channels on ${faqLink(publicFaqHref.channels, 'Channels')}, and approve everything on the calendar before publish. Chain blocks into ${faqLink(publicFaqHref.playbooks, 'playbooks')} for full marketing workflows.`
			},
			{
				title: 'What is the difference between a skill and an MCP server?',
				description:
					`Skills package instructions and commands agents read from SKILL.md — common on ${faqLink(faqHrefAgent('openclaw'), 'OpenClaw')}, ${faqLink(faqHrefAgent('hermes'), 'Hermes')}, and skill-based hosts. MCP servers expose tools over the Model Context Protocol for editors and terminals like ${faqLink(publicFaqHref.cursorLanding, 'Cursor')}, Claude Code, and Codex. Some listings ship both so you can pick the install path that matches your agent. See ${faqLink(publicFaqHref.agentSetupGuides, 'agent setup guides')} and ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup guides')}.`
			},
			{
				title: 'How do I install a building block or combine several into one skill?',
				description:
					`Open a listing on ${faqLink(publicFaqHref.buildingBlocks, 'Building Blocks')}, expand the card, and copy the skill install command or MCP server config for your platform. Each entry links to a setup guide with transport details (stdio, HTTP, or SSE), auth steps, and environment variables. To merge multiple blocks, select Add on cards in ${faqLink(publicFaqHref.docsPlaybooksExplore, 'Account → Saved → Explore')} or open ${faqLink(publicFaqHref.skillBuilderTool, 'Skill Builder')} — see ${faqLink(publicFaqHref.docsPlaybooksCompose, 'Compose a playbook')}.`
			},
			{
				title: 'Where do I manage my own building blocks and playbooks?',
				description:
					`Sign in and open <a href="/account/saved">Account → Saved</a>. The **Library** tab lists your drafts and published listings. The ${faqLink(publicFaqHref.docsPlaybooksMyLibrary, 'Saved library guide')} covers stats, edit, unpublish, and delete. To go live on the hub, follow the ${faqLink(publicFaqHref.publishListingGuide, 'publish guide')}.`
			}
		],
			PUBLIC_LISTINGS_HUB_FAQ_ITEM_IDS
		)
	}
} satisfies PublicExtensionsHubConfig;

export const PUBLIC_PLAYBOOKS_HUB = {
	subtitle: 'Playbooks',
	title: 'Social Media Scheduling Playbooks',
	filterPageTitleSuffix: 'Scheduling Playbooks',
	description:
		'Browse step-by-step marketing playbooks for drafting, batching, and scheduling social posts — viral formats, content calendars, and cross-platform workflows you run on OpenQuok and approve before anything goes live.',
	seoKeywords: [
		'social media scheduling playbooks',
		'social media marketing workflow templates',
		'schedule social media posts step by step',
		'viral social media content playbooks',
		'cross-platform social media scheduling',
		'TikTok carousel scheduling playbook',
		'Threads posting workflow template',
		'Instagram content scheduling playbook',
		'social media automation for marketers',
		'AI social media scheduler workflows',
		'AI agent workflow templates',
		'agent playbook directory',
		'reusable agent automations',
		'skills and MCP workflows',
		'step-by-step agent workflows',
		'Claude agent playbooks',
		'Cursor workflow templates',
		'OpenClaw automation playbooks',
		'agent orchestration templates',
		'AI automation playbooks'
	],
	faqSection: {
		faqSubtitle: 'Playbooks FAQ',
		faqTitle: 'Social media scheduling agent playbooks and workflows explained',
		faqDescription:
			'What marketing playbooks are, how they help you schedule social posts, how they differ from building blocks, and how to publish your own workflow on OpenQuok.',
		faqItems: appendPublicGeneralFaqItems(
			[
			{
				title: 'What is a social media scheduling playbook?',
				description:
					`A playbook is a published, step-by-step workflow on OpenQuok that walks you from idea to scheduled post — viral formats, carousel batches, reply chains, and content-calendar queues you can rerun. Each playbook chains building blocks (skills and MCP tools) into an ordered sequence for the CLI, MCP chat, or your agent. Browse ${faqLink(publicFaqHref.playbooks, 'Playbooks')} or filter by platform tag.`
			},
			{
				title: 'How do categories, tags, and the hub sidebar work?',
				description:
					`Use the left sidebar on ${faqLink(publicFaqHref.playbooks, 'Playbooks')} for search, sort, categories, and tags — that is the main way to filter the catalog. For full browseable indexes, open ${faqLink(publicFaqHref.playbooksCategories, 'See All categories')} or ${faqLink(publicFaqHref.playbooksTags, 'See All tags')}.`
			},
			{
				title: 'How do playbooks help me schedule social posts?',
				description:
					`Playbooks encode repeatable marketing workflows: draft copy, format per platform, queue on the calendar, and approve before publish. Run OpenQuok Core from the ${faqLink(publicFaqHref.cliSetupGuides, 'CLI getting started guide')} or MCP in ${faqLink(publicFaqHref.cursorLanding, 'Cursor')}, connect channels on ${faqLink(publicFaqHref.channels, 'Channels')}, then follow the playbook steps to batch weeks of content in one session.`
			},
			{
				title: 'How are playbooks different from building blocks?',
				description:
					`Building blocks are single installable capabilities — one skill or MCP server from ${faqLink(publicFaqHref.buildingBlocks, 'Building Blocks')}. Playbooks compose multiple blocks in order with context about when and why to run each step. Start with a playbook when you want a turnkey scheduling workflow; start with building blocks when you want to assemble your own in ${faqLink(publicFaqHref.skillBuilderTool, 'Skill Builder')}.`
			},
			{
				title: 'Which social platforms do playbooks cover?',
				description:
					`Filter ${faqLink(publicFaqHref.playbooks, 'Playbooks')} by tag for Threads, TikTok, Instagram, YouTube, LinkedIn, X, and other networks on ${faqLink(publicFaqHref.channels, 'Channels')}. Each channel landing page links platform-specific playbooks and scheduling features. ${faqLink(publicFaqHref.signUp, 'Sign up for free')} to connect accounts and approve drafts on the calendar before anything goes live.`
			},
			{
				title: 'How do I bookmark or manage playbooks in my account?',
				description:
					`Open <a href="/account/saved">Account → Saved</a>. Use **Browse** to search the hub, bookmark favorites (free; sign in to sync), and start a stack from selected building blocks. **Your library** holds your drafts and published workflows. Read the ${faqLink(publicFaqHref.docsPlaybooks, 'Saved docs')} — ${faqLink(publicFaqHref.docsPlaybooksExplore, 'Browse and bookmarks')} and ${faqLink(publicFaqHref.docsPlaybooksMyLibrary, 'Saved library')}.`
			},
			{
				title: 'How do I publish my own playbook?',
				description:
					`Compose blocks in ${faqLink(publicFaqHref.skillBuilderTool, 'Skill Builder')} or select **New playbook** on **Library**, then enable **Publish** when metadata and stack members are ready. Step-by-step: ${faqLink(publicFaqHref.docsPlaybooksCompose, 'Compose a playbook')} and the ${faqLink(publicFaqHref.publishListingGuide, 'publish guide')}. Community listings need admin approval before they appear on ${faqLink(publicFaqHref.playbooks, 'Playbooks')}.`
			}
		],
			PUBLIC_LISTINGS_HUB_FAQ_ITEM_IDS
		)
	}
} satisfies PublicExtensionsHubConfig;
