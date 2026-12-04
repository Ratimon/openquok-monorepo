import { describe, expect, it } from 'vitest';

import { getRootPathPublicComparePair } from '$lib/area-public/constants/getRootPathPublicCompare';
import { PublicComparePagePresenter } from '$lib/area-public/PublicComparePage.presenter.svelte';
import { getComparePair } from '$lib/content/constants/competitors';
import { publicFaqHref } from '$lib/content/utils/publicFaqLinks';
import { route, url } from '$lib/utils/path';

describe('PublicComparePagePresenter — directory compare smoke', () => {
	const presenter = new PublicComparePagePresenter();

	it('exposes BoringLaunch in the directory hub section with a compare pair href', () => {
		const vm = presenter.buildHubVm('openquok');
		const directorySlugs = vm.directorySection.pairs.map((pair) => pair.slug);
		const directoryHrefs = vm.directorySection.pairs.map((pair) => pair.href);

		expect(directorySlugs).toContain('boringlaunch');
		expect(directorySlugs).toContain('launchdirectories');
		expect(directorySlugs).toContain('launchrepo');
		expect(directorySlugs).toContain('submitator');
		expect(vm.socialSection.pairs.map((pair) => pair.slug)).not.toContain('boringlaunch');
		expect(vm.socialSection.title).toBe('OpenQuok vs other social schedulers');
		expect(vm.directorySection.title).toBe('OpenQuok vs other submission services');
		expect(vm.heroHighlightText).toBe('the rest');
		expect(vm.baseProductName).toBe('OpenQuok');

		const expectedPath = route(getRootPathPublicComparePair('openquok', 'boringlaunch'));
		expect(directoryHrefs.some((href) => href === url(expectedPath))).toBe(true);
	});

	it('builds a directory long-form detail VM for OpenQuok vs BoringLaunch', () => {
		const pair = getComparePair('openquok', 'boringlaunch');
		expect(pair).not.toBeNull();

		const vm = presenter.buildDetailVm(pair!);
		expect(vm).not.toBeNull();
		expect(vm!.layout).toBe('directory_long_form');
		expect(vm!.longForm?.competitorSlug).toBe('boringlaunch');
		expect(vm!.longForm?.directorySubmissionToolPath).toContain('directory-submission-tool');
		expect(vm!.channelsSection).not.toBeNull();
		const launchLabels =
			vm!.directoryCoverageSection?.launchPlatforms.map((p) => p.label) ?? [];
		expect(launchLabels).toEqual(
			expect.arrayContaining(['PeerPush', 'Uneed', 'Open Launch', 'TinyLaunch'])
		);
		expect(launchLabels.length).toBeGreaterThanOrEqual(4);
		expect(vm!.directoryCoverageSection?.competitorSummary).toContain('50');
		expect(vm!.faqItems.length).toBeGreaterThan(3);
		expect(vm!.faqItems.some((item) => item.title.includes('Domain Rating'))).toBe(true);
	});

	it('prepends Postiz blog FAQ on OpenQuok vs Postiz compare detail', () => {
		const pair = getComparePair('openquok', 'postiz');
		expect(pair).not.toBeNull();

		const vm = presenter.buildDetailVm(pair!);
		expect(vm!.faqItems[0]?.description).toContain(publicFaqHref.blogOpenquokVsPostiz);
	});

	it('builds expanded social compare FAQs for OpenQuok vs Hootsuite', () => {
		const pair = getComparePair('openquok', 'hootsuite');
		expect(pair).not.toBeNull();

		const vm = presenter.buildDetailVm(pair!);
		expect(vm!.faqItems.length).toBeGreaterThanOrEqual(8);
		expect(vm!.faqItems.some((item) => item.id === 'openquok-social-media-management')).toBe(
			true
		);
		expect(vm!.faqItems.some((item) => item.title === 'Is Hootsuite worth it?')).toBe(true);

		const cancel = vm!.faqItems.find((item) => item.title === 'How do I cancel Hootsuite?');
		expect(cancel?.description).toMatch(/hootsuite\.com/i);
		expect(cancel?.description).not.toMatch(/scam|terrible/i);
	});

	it('does not prepend industry FAQs on Buffer vs Hootsuite peer compare', () => {
		const pair = getComparePair('buffer', 'hootsuite');
		expect(pair).not.toBeNull();

		const vm = presenter.buildDetailVm(pair!);
		expect(vm!.faqItems.some((item) => item.title === 'Is Hootsuite worth it?')).toBe(false);
	});

	it('prepends industry-style FAQs on OpenQuok vs BoringLaunch directory compare', () => {
		const pair = getComparePair('openquok', 'boringlaunch');
		expect(pair).not.toBeNull();

		const vm = presenter.buildDetailVm(pair!);
		const titles = vm!.faqItems.map((item) => item.title);
		expect(titles).toContain('Is BoringLaunch worth it?');
		expect(titles).toContain('How do I cancel BoringLaunch?');

		const cancel = vm!.faqItems.find((item) => item.title === 'How do I cancel BoringLaunch?');
		expect(cancel?.description).toMatch(/boringlaunch|their site/i);
		expect(cancel?.description).not.toMatch(/scam|terrible/i);
	});

	it('builds a cross product line detail VM for Buffer vs BoringLaunch', () => {
		const pair = getComparePair('buffer', 'boringlaunch');
		expect(pair).not.toBeNull();
		expect(pair!.layout).toBe('cross_product_line');

		const vm = presenter.buildDetailVm(pair!);
		expect(vm).not.toBeNull();
		expect(vm!.layout).toBe('cross_product_line');
		expect(vm!.channelsSection).not.toBeNull();
		expect(vm!.directoryCoverageSection).not.toBeNull();
		expect(vm!.compareRows.length).toBeGreaterThan(0);
		expect(vm!.compareRows.every((row) => !row.id.startsWith('directory_'))).toBe(true);
		expect(vm!.faqItems.some((item) => item.id === 'compare-both-social-and-directory')).toBe(
			true
		);
	});
});
