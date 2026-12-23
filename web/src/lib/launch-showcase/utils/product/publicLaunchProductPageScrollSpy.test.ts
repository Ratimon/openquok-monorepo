import { describe, expect, it } from 'vitest';

import {
	measureScrollSpyActivationLinePx,
	resolveActiveTabFromHeadingTops
} from '$lib/launch-showcase/utils/product/publicLaunchProductPageScrollSpy';

const tabOrder = ['overview', 'posts', 'pricing', 'sell'] as const;

describe('resolveActiveTabFromHeadingTops', () => {
	it('keeps overview when later headings are far below the nav', () => {
		const active = resolveActiveTabFromHeadingTops(
			tabOrder,
			[
				{ id: 'overview', topPx: 100 },
				{ id: 'pricing', topPx: 500 },
				{ id: 'posts', topPx: 640 },
				{ id: 'sell', topPx: 1200 }
			],
			132
		);
		expect(active).toBe('overview');
	});

	it('selects posts when its heading is in the active band', () => {
		const active = resolveActiveTabFromHeadingTops(
			tabOrder,
			[
				{ id: 'overview', topPx: -240 },
				{ id: 'posts', topPx: 200 },
				{ id: 'pricing', topPx: 420 },
				{ id: 'sell', topPx: 920 }
			],
			132
		);
		expect(active).toBe('posts');
	});

	it('selects sell when posts heading has scrolled past', () => {
		const active = resolveActiveTabFromHeadingTops(
			tabOrder,
			[
				{ id: 'overview', topPx: -600 },
				{ id: 'pricing', topPx: -120 },
				{ id: 'posts', topPx: -80 },
				{ id: 'sell', topPx: 180 }
			],
			132
		);
		expect(active).toBe('sell');
	});

	it('does not keep overview when a tall overview section still spans the nav line', () => {
		const active = resolveActiveTabFromHeadingTops(
			tabOrder,
			[
				{ id: 'overview', topPx: -400 },
				{ id: 'pricing', topPx: 160 },
				{ id: 'posts', topPx: 400 },
				{ id: 'sell', topPx: 900 }
			],
			132
		);
		expect(active).toBe('pricing');
	});
});

describe('measureScrollSpyActivationLinePx', () => {
	it('uses sticky bottom when inline dock scrolled off screen', () => {
		expect(
			measureScrollSpyActivationLinePx({
				stickyNavVisible: false,
				stickyNavBottomPx: 140,
				inlineTabDockBottomPx: -16
			})
		).toBe(140);
	});
});