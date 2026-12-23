import type { PublicLaunchProductPageTabId } from '$lib/launch-showcase/constants/publicLaunchProductPageTabs';

const DEFAULT_ACTIVATION_FALLBACK_PX = 148;
/** Headings can sit slightly below the nav bar while that section is considered active. */
const DEFAULT_HEADING_SLACK_PX = 180;

export type ProductPageScrollSpyHeading = {
	id: PublicLaunchProductPageTabId;
	topPx: number;
};

/**
 * Active tab = last heading (in tab order) that has crossed near the activation line.
 * Heading-based spy avoids tall sections keeping a previous tab active.
 */
export function resolveActiveTabFromHeadingTops(
	tabOrder: readonly PublicLaunchProductPageTabId[],
	headings: readonly ProductPageScrollSpyHeading[],
	activationLinePx: number,
	headingSlackPx = DEFAULT_HEADING_SLACK_PX
): PublicLaunchProductPageTabId {
	const threshold = activationLinePx + headingSlackPx;
	let active = tabOrder[0] ?? 'overview';

	for (const tabId of tabOrder) {
		const heading = headings.find((entry) => entry.id === tabId);
		if (!heading) continue;
		if (heading.topPx <= threshold) {
			active = tabId;
		}
	}

	return active;
}

export function isInlineTabDockOnScreen(inlineTabDockBottomPx: number | null | undefined): boolean {
	return typeof inlineTabDockBottomPx === 'number' && inlineTabDockBottomPx > 0;
}

export function measureScrollSpyActivationLinePx(input: {
	stickyNavVisible: boolean;
	stickyNavBottomPx: number | null | undefined;
	inlineTabDockBottomPx: number | null | undefined;
	fallbackPx?: number;
}): number {
	const fallback = input.fallbackPx ?? DEFAULT_ACTIVATION_FALLBACK_PX;
	const stickyBottom = input.stickyNavBottomPx;
	const inlineBottom = input.inlineTabDockBottomPx;
	const inlineOnScreen = isInlineTabDockOnScreen(inlineBottom);
	const useSticky =
		input.stickyNavVisible || !inlineOnScreen;

	if (useSticky) {
		if (typeof stickyBottom === 'number' && stickyBottom > 0) {
			return stickyBottom;
		}
		return fallback;
	}

	return inlineBottom as number;
}