import type { IconName } from '$data/icons';

export interface SidebarLinkItem {
	label: string;
	href: string;
	iconName: IconName;
	/** When true, shows a lock and does not navigate (upgrade required). */
	locked?: boolean;
}
