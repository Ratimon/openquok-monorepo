import type { IconName } from '$data/icons';

export interface SidebarLinkItem {
	label: string;
	href: string;
	iconName: IconName;
	/** When true, shows a lock and routes to {@link lockedHref} (or billing subscribe) instead of {@link href}. */
	locked?: boolean;
	/** Override destination when locked; defaults to billing subscribe intent in the sidebar link component. */
	lockedHref?: string;
}
