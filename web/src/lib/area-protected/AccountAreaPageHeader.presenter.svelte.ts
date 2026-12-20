import type { PublicHeroStyledSegment } from '$lib/ui/templates/titles/publicHeroTitle.types';

export type AccountAreaBreadcrumbLink = {
	label: string;
	href: string;
};

export type AccountAreaPageHeaderConfig = {
	title: string;
	/** Highlighted {@link PublicHeroTitle} segments; when set, overrides plain `title` rendering. */
	titleStyledSegments?: PublicHeroStyledSegment[];
	currentPageLabel?: string;
	/** Segments between My Dashboard and the current page (each must include `href`). */
	intermediateBreadcrumbs?: AccountAreaBreadcrumbLink[];
	linkHome?: boolean;
	headingId?: string;
	description?: string | null;
	/** Optional compact control in the protected top bar (e.g. open Getting started). */
	actionLabel?: string | null;
	onAction?: (() => void) | null;
};

export class AccountAreaPageHeaderPresenter {
	title = $state('');
	titleStyledSegments = $state<PublicHeroStyledSegment[] | undefined>(undefined);
	currentPageLabel = $state('');
	intermediateBreadcrumbs = $state<AccountAreaBreadcrumbLink[]>([]);
	linkHome = $state(true);
	headingId = $state<string | undefined>(undefined);
	description = $state<string | null>(null);
	actionLabel = $state<string | null>(null);
	/** Not reactive — updated whenever `set` runs (same tick as actionLabel). */
	onAction: (() => void) | null = null;
	active = $state(false);

	set(config: AccountAreaPageHeaderConfig): void {
		this.title = config.title;
		this.titleStyledSegments = config.titleStyledSegments;
		this.currentPageLabel = config.currentPageLabel ?? config.title;
		this.intermediateBreadcrumbs = config.intermediateBreadcrumbs ?? [];
		this.linkHome = config.linkHome ?? true;
		this.headingId = config.headingId;
		this.description = config.description ?? null;
		this.actionLabel = config.actionLabel ?? null;
		this.onAction = config.onAction ?? null;
		this.active = true;
	}

	clear(): void {
		this.active = false;
		this.title = '';
		this.titleStyledSegments = undefined;
		this.currentPageLabel = '';
		this.intermediateBreadcrumbs = [];
		this.description = null;
		this.actionLabel = null;
		this.onAction = null;
		this.headingId = undefined;
	}
}

export const accountAreaPageHeaderPresenter = new AccountAreaPageHeaderPresenter();
