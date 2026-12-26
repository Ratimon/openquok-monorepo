import { describe, expect, it } from 'vitest';

import { GetPublicPricingPresenter } from '$lib/billing/GetPublicPricing.presenter.svelte';
import {
	PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS,
	PUBLIC_PRICING_COMPARE_ROWS,
	PUBLIC_PRICING_FEATURED_TIER,
	PUBLIC_PRICING_LANDING_TAB_FEATURE_LIMIT,
	PUBLIC_PRICING_LANDING_TAB_FEATURE_LIMIT_ALL
} from '$lib/billing/constants/publicPricingCatalog';
import { PUBLIC_PRICING_COMPARE_ROW_SECTION } from '$lib/billing/constants/publicPricingCompareSections';
import {
	filterCompareRowsByProductLine,
	mergeLandingTabFeaturesForAllProductLines,
	publicPricingCardFeatureLabels
} from '$lib/billing/constants/publicPricingProductLines';
import { allowsPublicPricingOneTimeCadence } from '$lib/billing/constants/publicPricingCadence';
import { planLimitsForTier } from 'openquok-common';

describe('publicPricingProductLine catalog', () => {
	it('tags every compare row with a product line', () => {
		for (const row of PUBLIC_PRICING_COMPARE_ROWS) {
			expect(['social', 'directory', 'shared', 'launchpad']).toContain(row.line);
		}
	});

	it('tags every compare row with a compare-table section', () => {
		for (const row of PUBLIC_PRICING_COMPARE_ROWS) {
			expect(PUBLIC_PRICING_COMPARE_ROW_SECTION[row.id]).toBeTruthy();
		}
	});

	it('social filter excludes directory-only row ids and posts_per_month stays social-only', () => {
		const socialRows = filterCompareRowsByProductLine(PUBLIC_PRICING_COMPARE_ROWS, 'social');
		const socialIds = socialRows.map((row) => row.id);

		expect(socialIds).toContain('posts_per_month');
		expect(socialIds).toContain('browser_extension');
		expect(socialIds).not.toContain('directory_analytics');
		expect(socialIds).not.toContain('directory_competitor_domains');
		expect(socialIds).toContain('workspaces');
	});

	it('directory filter excludes posts_per_month and includes directory rows', () => {
		const directoryRows = filterCompareRowsByProductLine(PUBLIC_PRICING_COMPARE_ROWS, 'directory');
		const directoryIds = directoryRows.map((row) => row.id);

		expect(directoryIds).not.toContain('posts_per_month');
		expect(directoryIds).not.toContain('channels');
		expect(directoryIds).toContain('directory_business_profiles');
		expect(directoryIds).toContain('directory_competitor_domains');
		expect(directoryIds).toContain('workspaces');
	});

	it('all mode is a superset of social and directory filters', () => {
		const allIds = new Set(PUBLIC_PRICING_COMPARE_ROWS.map((row) => row.id));
		const socialIds = new Set(
			filterCompareRowsByProductLine(PUBLIC_PRICING_COMPARE_ROWS, 'social').map((row) => row.id)
		);
		const directoryIds = new Set(
			filterCompareRowsByProductLine(PUBLIC_PRICING_COMPARE_ROWS, 'directory').map((row) => row.id)
		);

		for (const id of socialIds) expect(allIds.has(id)).toBe(true);
		for (const id of directoryIds) expect(allIds.has(id)).toBe(true);
		expect(allIds.size).toBeGreaterThan(socialIds.size);
		expect(allIds.size).toBeGreaterThan(directoryIds.size);
	});

	it('mergeLandingTabFeaturesForAllProductLines unions social and directory tab bullets', () => {
		const social = ['1 agent workspace', '500 scheduling per month', 'Calendar views'];
		const directory = ['1 agent workspace', '3 competitor domains', 'Domain rating analytics'];
		const merged = mergeLandingTabFeaturesForAllProductLines(
			social,
			directory,
			PUBLIC_PRICING_LANDING_TAB_FEATURE_LIMIT,
			PUBLIC_PRICING_LANDING_TAB_FEATURE_LIMIT_ALL
		);

		expect(merged).toContain('Calendar views');
		expect(merged).toContain('Domain rating analytics');
		expect(merged.filter((line) => line === '1 agent workspace')).toHaveLength(1);
	});

	it('card feature labels respect product-line filters', () => {
		const all = publicPricingCardFeatureLabels(PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS, 'all');
		const social = publicPricingCardFeatureLabels(PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS, 'social');
		const directory = publicPricingCardFeatureLabels(
			PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS,
			'directory'
		);

		expect(social).toContain('Calendar views');
		expect(social).not.toContain('Domain rating analytics');
		expect(directory).toContain('Domain rating analytics');
		expect(directory).not.toContain('Posts per month');
		expect(all.length).toBeGreaterThan(social.length);
		expect(all.length).toBeGreaterThan(directory.length);
	});
});

describe('GetPublicPricingPresenter product-line filters', () => {
	const presenter = new GetPublicPricingPresenter();

	it('groups compare rows into section headings for the pricing table', () => {
		const allVm = presenter.buildPageVm('MONTHLY', 'all');
		expect(allVm.compareSections.length).toBeGreaterThan(1);
		expect(allVm.compareSections.map((s) => s.title)).toContain('Publish');
		expect(allVm.compareSections.map((s) => s.title)).toContain('Automate');
		expect(allVm.compareSections.map((s) => s.title)).toContain('Collaborate');
		expect(allVm.compareSections.map((s) => s.title)).toContain('List');
		expect(allVm.compareRows.length).toBe(allVm.compareSections.reduce((n, s) => n + s.rows.length, 0));

		const socialVm = presenter.buildPageVm('MONTHLY', 'social');
		expect(socialVm.compareSections.some((s) => s.id === 'list')).toBe(false);

		const directoryVm = presenter.buildPageVm('MONTHLY', 'directory');
		expect(directoryVm.compareSections.some((s) => s.id === 'list')).toBe(true);
		expect(directoryVm.compareSections.some((s) => s.id === 'collaborate')).toBe(true);
		expect(directoryVm.compareSections.some((s) => s.id === 'publish')).toBe(false);
		expect(directoryVm.compareSections.some((s) => s.id === 'automate')).toBe(true);
	});

	it('orders directory compare rows to match featured plan card bullets', () => {
		const directoryVm = presenter.buildPageVm('MONTHLY', 'directory');
		const featuredPlan = directoryVm.plans.find((p) => p.tier === PUBLIC_PRICING_FEATURED_TIER);
		expect(featuredPlan).toBeDefined();

		const rowLabels = directoryVm.compareRows.map((row) => row.label);
		const cardFeatures = featuredPlan!.features;

		const businessIdx = cardFeatures.findIndex((f) => /business profiles/i.test(f));
		const communityIdx = cardFeatures.findIndex((f) => /community features/i.test(f));
		const darkIdx = cardFeatures.findIndex((f) => /dark \/ light mode/i.test(f));
		const businessRowIdx = rowLabels.findIndex((l) => /business profiles/i.test(l));
		const communityRowIdx = rowLabels.findIndex((l) => /community features/i.test(l));
		const darkRowIdx = rowLabels.findIndex((l) => /dark \/ light mode/i.test(l));

		expect(businessRowIdx).toBeGreaterThanOrEqual(0);
		expect(communityRowIdx).toBeGreaterThan(businessRowIdx);
		expect(rowLabels).toContain('Help articles');
		expect(rowLabels).toContain('Email support');
		expect(rowLabels).toContain('Discord chat');
		const helpRowIdx = rowLabels.findIndex((l) => /help articles/i.test(l));
		const emailRowIdx = rowLabels.findIndex((l) => /email support/i.test(l));
		const discordRowIdx = rowLabels.findIndex((l) => /discord chat/i.test(l));
		expect(emailRowIdx).toBeGreaterThan(helpRowIdx);
		expect(discordRowIdx).toBeGreaterThan(emailRowIdx);
		expect(businessIdx).toBeGreaterThanOrEqual(0);
		expect(communityIdx).toBeGreaterThan(businessIdx);
		expect(darkIdx).toBeGreaterThan(communityIdx);

		expect(rowLabels).toContain('Browser extension autofill');
		expect(rowLabels).toContain('Directory submission tracking');
		expect(rowLabels).toContain('Public API');
		expect(rowLabels).toContain('MCP server');
		expect(rowLabels).toContain('Browser extension');
		expect(rowLabels).toContain('OAuth apps');
	});

	it('filters compare rows for social and directory modes', () => {
		const allVm = presenter.buildPageVm('MONTHLY', 'all');
		const socialVm = presenter.buildPageVm('MONTHLY', 'social');
		const directoryVm = presenter.buildPageVm('MONTHLY', 'directory');

		const allIds = allVm.compareRows.map((row) => row.id);
		const socialIds = socialVm.compareRows.map((row) => row.id);
		const directoryIds = directoryVm.compareRows.map((row) => row.id);

		expect(allIds).toContain('posts_per_month');
		expect(allIds).toContain('directory_analytics');
		expect(socialIds).toContain('posts_per_month');
		expect(socialIds).toContain('browser_extension');
		expect(socialIds).not.toContain('directory_analytics');
		expect(directoryIds).not.toContain('posts_per_month');
		expect(directoryIds).toContain('directory_competitor_domains');
		expect(directoryIds).toContain('public_api');
		expect(directoryIds).toContain('oauth_apps');
		expect(directoryIds).toContain('mcp_server');
		expect(directoryIds).toContain('browser_extension');
		expect(allIds.length).toBeGreaterThan(socialIds.length);
		expect(allIds.length).toBeGreaterThan(directoryIds.length);
	});

	it('filters plan card marketing bullets by product line', () => {
		const socialPlan = presenter.buildPageVm('MONTHLY', 'social').plans.find((p) => p.tier === 'SOLO');
		const directoryPlan = presenter.buildPageVm('MONTHLY', 'directory').plans.find(
			(p) => p.tier === 'SOLO'
		);
		const allPlan = presenter.buildPageVm('MONTHLY', 'all').plans.find((p) => p.tier === 'SOLO');

		expect(socialPlan).toBeDefined();
		expect(directoryPlan).toBeDefined();
		expect(allPlan).toBeDefined();

		expect(socialPlan!.features.some((f) => /calendar views/i.test(f))).toBe(true);
		expect(socialPlan!.features.some((f) => /^browser extension$/i.test(f.trim()))).toBe(true);
		expect(socialPlan!.features.some((f) => /directory analytics/i.test(f))).toBe(false);
		expect(socialPlan!.features.some((f) => /scheduling per month/i.test(f))).toBe(true);
		expect(socialPlan!.features.some((f) => /post lists per week on launchpad/i.test(f))).toBe(
			true
		);

		expect(directoryPlan!.features.some((f) => /domain rating analytics/i.test(f))).toBe(true);
		expect(directoryPlan!.features.some((f) => /scheduling per month/i.test(f))).toBe(false);
		expect(directoryPlan!.features.some((f) => /calendar views/i.test(f))).toBe(false);
		expect(directoryPlan!.features.some((f) => /competitor domains/i.test(f))).toBe(true);
		expect(directoryPlan!.features.some((f) => /ai writer/i.test(f))).toBe(false);
		expect(directoryPlan!.features.some((f) => /footage file manager/i.test(f))).toBe(false);
		expect(directoryPlan!.features.some((f) => /group management/i.test(f))).toBe(false);

		const communityIdx = directoryPlan!.features.findIndex((f) => /community features/i.test(f));
		const businessProfilesIdx = directoryPlan!.features.findIndex((f) =>
			/business profiles & directory launch/i.test(f)
		);
		expect(businessProfilesIdx).toBeGreaterThanOrEqual(0);
		expect(communityIdx).toBeGreaterThan(businessProfilesIdx);

		expect(allPlan!.features.length).toBeGreaterThan(socialPlan!.features.length);
		expect(allPlan!.features.length).toBeGreaterThan(directoryPlan!.features.length);
	});

	it('buildLandingTabPlans forwards productLine to buildPageVm', () => {
		const socialLanding = presenter.buildLandingTabPlans('MONTHLY', { productLine: 'social' });
		const allLanding = presenter.buildLandingTabPlans('MONTHLY');

		const socialSolo = socialLanding.find((p) => p.tier === 'SOLO');
		const allSolo = allLanding.find((p) => p.tier === 'SOLO');

		expect(socialSolo).toBeDefined();
		expect(allSolo).toBeDefined();
		expect(socialSolo!.features.some((f) => /directory analytics/i.test(f))).toBe(false);
		expect(allSolo!.features.length).toBeGreaterThan(socialSolo!.features.length);
	});

	it('home landing tab merge includes directory bullets not shown on social-only tabs', () => {
		const socialSolo = presenter.buildLandingTabPlans('MONTHLY', { productLine: 'social' }).find(
			(p) => p.tier === 'SOLO'
		);
		const directorySolo = presenter.buildLandingTabPlans('MONTHLY', {
			productLine: 'directory'
		}).find((p) => p.tier === 'SOLO');

		expect(socialSolo).toBeDefined();
		expect(directorySolo).toBeDefined();

		const merged = mergeLandingTabFeaturesForAllProductLines(
			socialSolo!.features,
			directorySolo!.features,
			PUBLIC_PRICING_LANDING_TAB_FEATURE_LIMIT,
			PUBLIC_PRICING_LANDING_TAB_FEATURE_LIMIT_ALL
		);

		expect(merged.some((line) => /domain rating analytics/i.test(line))).toBe(true);
		expect(merged.some((line) => /scheduling per month/i.test(line))).toBe(true);
		expect(merged.some((line) => /business profiles/i.test(line))).toBe(true);
	});

	it('all product line includes competitor domain limits on plan cards', () => {
		const allSolo = presenter.buildPageVm('MONTHLY', 'all').plans.find((p) => p.tier === 'SOLO');
		expect(allSolo).toBeDefined();
		expect(allSolo!.features.some((line) => /competitor domains/i.test(line))).toBe(true);
	});
});

describe('launchpad product line', () => {
	const presenter = new GetPublicPricingPresenter();

	it('buildPageVm launchpad monthly returns subscription tiers with bundled launch bullets', () => {
		const vm = presenter.buildPageVm('MONTHLY', 'launchpad');
		expect(vm.pricingKind).toBe('subscription');
		expect(vm.plans).toHaveLength(4);
		const solo = vm.plans.find((p) => p.tier === 'SOLO');
		const ultimate = vm.plans.find((p) => p.tier === 'ULTIMATE');
		expect(solo?.features.some((f) => /Standard Launch included/i.test(f))).toBe(true);
		expect(ultimate?.features.some((f) => /Premium Launch included/i.test(f))).toBe(true);
		expect(solo?.features.some((f) => /scheduling per month/i.test(f))).toBe(true);
		expect(solo?.features.some((f) => /post lists per week on launchpad/i.test(f))).toBe(true);
		expect(solo?.features.some((f) => /calendar scheduling/i.test(f))).toBe(false);
		expect(ultimate?.features.some((f) => /Unlimited scheduling per month/i.test(f))).toBe(true);
		expect(solo?.features.some((f) => /cloud storage/i.test(f))).toBe(false);
		expect(solo?.features.some((f) => /AI Writer/i.test(f))).toBe(false);
	});

	it('buildPageVm one-time returns three launch SKUs with expected prices', () => {
		const vm = presenter.buildPageVm('ONE_TIME', 'launchpad');
		expect(vm.pricingKind).toBe('launch');
		expect(vm.plans).toHaveLength(3);
		expect(vm.plans.map((p) => p.sku)).toEqual(['free', 'standard', 'premium']);
		expect(vm.plans.find((p) => p.sku === 'free')?.displayPrice).toBe(0);
		expect(vm.plans.find((p) => p.sku === 'standard')?.displayPrice).toBe(19);
		expect(vm.plans.find((p) => p.sku === 'premium')?.displayPrice).toBe(59);
		expect(vm.plans.every((p) => p.periodLabel === 'one-time')).toBe(true);
		expect(vm.compareRows.length).toBeGreaterThan(0);
	});

	it('launchpad filter includes launchpad compare rows and shared rows', () => {
		const launchRows = filterCompareRowsByProductLine(PUBLIC_PRICING_COMPARE_ROWS, 'launchpad');
		const launchIds = launchRows.map((row) => row.id);
		expect(launchIds).toContain('subscription_bundled_launch');
		expect(launchIds).toContain('workspaces');
		expect(launchIds).toContain('posts_per_month');
		expect(launchIds).toContain('calendar_views');
	});

	it('buildPageVm ALL cadence returns subscription pricing for period', () => {
		const vm = presenter.buildPageVm('ALL', 'all', 'YEARLY');
		expect(vm.pricingKind).toBe('subscription');
		expect(vm.plans[0]?.periodLabel).toBe('/ year');
	});

	it('buildLaunchSectionVm returns one-time SKUs and credit packs', () => {
		const vm = presenter.buildLaunchSectionVm();
		expect(vm.pricingKind).toBe('launch');
		expect(vm.plans).toHaveLength(3);
		expect(vm.creditPlans).toHaveLength(2);
		expect(vm.creditPlans?.[0]?.displayPrice).toBe(1);
		expect(vm.creditPlans?.[1]?.displayPrice).toBe(100);
	});
});

describe('allowsPublicPricingOneTimeCadence', () => {
	it('enables one-time tab only on hub and Launchpad product lines', () => {
		expect(allowsPublicPricingOneTimeCadence('all')).toBe(true);
		expect(allowsPublicPricingOneTimeCadence('launchpad')).toBe(true);
		expect(allowsPublicPricingOneTimeCadence('social')).toBe(false);
		expect(allowsPublicPricingOneTimeCadence('directory')).toBe(false);
	});
});

describe('directory competitor caps in compare cells', () => {
	const presenter = new GetPublicPricingPresenter();

	it('maps tier caps from planLimitsForTier', () => {
		const vm = presenter.buildPageVm('MONTHLY', 'all');
		const row = vm.compareRows.find((r) => r.id === 'directory_competitor_domains');
		expect(row).toBeDefined();

		for (const tier of ['SOLO', 'TEAM', 'ULTIMATE', 'MAX'] as const) {
			const limits = planLimitsForTier(tier);
			const cell = row!.cells[tier];
			expect(cell.kind).toBe('text');
			if (cell.kind !== 'text') continue;

			const perWorkspace = limits.directory_seo_competitors_per_workspace;
			if (limits.workspaces <= 1) {
				expect(cell.text).toBe(String(perWorkspace));
			} else {
				const total = perWorkspace * limits.workspaces;
				expect(cell.text).toBe(`${total} (${perWorkspace}/ workspace)`);
			}
		}
	});
});
