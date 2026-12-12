import type { IconName } from '$data/icons';
import { icons } from '$data/icons';

export type CodyncMessagingChannel = {
	id: string;
	title: string;
	description: string;
	icon: IconName;
	iconClass?: string;
	iconWidth?: string;
	iconHeight?: string;
	containerClass?: string;
};

/** Primary Codync surfaces. */
export const CODYNC_CORE_MESSAGING_CHANNELS: CodyncMessagingChannel[] = [
	{
		id: 'iphone',
		title: 'iPhone app',
		description: 'Native SwiftUI client—chat, approve cards, widgets, and Live Activities',
		icon: icons.Phone.name,
		containerClass: 'bg-gradient-to-br from-neutral-800 to-neutral-950 text-white',
		iconClass: 'size-7'
	},
	{
		id: 'desktop',
		title: 'macOS, Windows & Linux',
		description: 'Desktop chat window with menu bar or tray host on your sandbox',
		icon: icons.CustomizedDrawnLaptop.name,
		containerClass: 'bg-neutral-800 text-white',
		iconClass: 'size-7'
	},
	{
		id: 'rooms',
		title: 'Group rooms',
		description: 'Several bots in one thread—each answers with its own session',
		icon: icons.Users.name,
		containerClass: 'bg-stone-700 text-white',
		iconClass: 'size-7'
	}
];

export const CODYNC_EXTENSION_MESSAGING_CHANNELS: CodyncMessagingChannel[] = [
	{
		id: 'acp',
		title: 'ACP agents',
		description: 'Claude Code, Codex, Cursor, Gemini CLI, Copilot, OpenCode, and more',
		icon: icons.Sparkles.name,
		containerClass: 'bg-violet-900/80 text-white',
		iconClass: 'size-7'
	},
	{
		id: 'routines',
		title: 'Routines',
		description: 'Scheduled or webhook runs that post results as messages',
		icon: icons.CalendarClock.name,
		containerClass: 'bg-emerald-900/70 text-white',
		iconClass: 'size-7'
	},
	{
		id: 'approvals',
		title: 'Approval cards',
		description: 'Allow once, always allow, or deny edits and commands from your phone',
		icon: icons.ShieldCheck.name,
		containerClass: 'bg-zinc-800 text-white',
		iconClass: 'size-7'
	}
];