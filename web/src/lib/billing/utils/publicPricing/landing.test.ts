import { describe, expect, it } from 'vitest';

import { GetPublicPricingPresenter } from '$lib/billing/GetPublicPricing.presenter.svelte';
import { PUBLIC_PRICING_PLAN_META } from '$lib/billing/constants/publicPricingCatalog';
import {
	getPublicPricingLandingPlanOverrides,
	getPublicPricingLandingSection,
	publicPricingPathForProductLine,
	publicPricingPathForRouteId,
	publicPricingProductLineFromPathname,
	publicPricingRedirectPathForLineQuery,
	publicPricingRouteIdFromPathname
} from '$lib/billing/utils/publicPricing/landing';

describe('publicPricingLandingSectionConfig', () => {
	it('api posting hub description mentions Public API, MCP, and OAuth', () => {
		const section = getPublicPricingLandingSection('api-posting-hub');

		expect(section.description).toContain('Public API');
		expect(section.description).toContain('MCP');
		expect(section.description).toContain('OAuth');
		expect(section.description).toContain('Node SDK');
	});

	it('api scheduling hub description mentions Public API, MCP, and OAuth', () => {
		const section = getPublicPricingLandingSection('api-scheduling-hub');

		expect(section.description).toContain('Public API');
		expect(section.description).toContain('MCP');
		expect(section.description).toContain('OAuth');
	});

	it('platform preset interpolates platformLabel in section copy', () => {
		const section = getPublicPricingLandingSection('api-scheduling-platform', {
			platformLabel: 'YouTube'
		});

		expect(section.title).toContain('YouTube');
		expect(section.description).toContain('YouTube');
		expect(section.title).not.toContain('{platformLabel}');
		expect(section.description).not.toContain('{platformLabel}');
	});

	it('platform preset interpolates platformLabel in tab headline overrides', () => {
		const overrides = getPublicPricingLandingPlanOverrides('api-posting-platform', {
			platformLabel: 'YouTube'
		});

		expect(overrides.SOLO?.tabHeadline).toContain('YouTube');
		expect(overrides.SOLO?.tabHeadline).not.toContain('{platformLabel}');
	});

	it('platform preset without platformLabel falls back to hub section and overrides', () => {
		const hubSection = getPublicPricingLandingSection('api-posting-hub');
		const platformSection = getPublicPricingLandingSection('api-posting-platform');
		const hubOverrides = getPublicPricingLandingPlanOverrides('api-posting-hub');
		const platformOverrides = getPublicPricingLandingPlanOverrides('api-posting-platform');

		expect(platformSection).toEqual(hubSection);
		expect(platformOverrides).toEqual(hubOverrides);
	});

	it('home preset mirrors CMS landing defaults', () => {
		const section = getPublicPricingLandingSection('home');

		expect(section).toEqual({
			subtitle: 'Pricings',
			title: 'Find your perfect plan',
			description:
				'Every paid tier includes social scheduling and directory launch on the same workspace. Transparent pricing — cancel anytime. Start with a 7-day free trial, no credit card required.'
		});
	});

	it('social-scheduler preset mentions scheduling', () => {
		const section = getPublicPricingLandingSection('social-scheduler');
		const overrides = getPublicPricingLandingPlanOverrides('social-scheduler');

		expect(section.description).toMatch(/schedul/i);
		expect(overrides.SOLO?.tabHeadline).toBeTruthy();
	});

	it('directory-submission preset mentions directory launch', () => {
		const section = getPublicPricingLandingSection('directory-submission');
		const overrides = getPublicPricingLandingPlanOverrides('directory-submission');

		expect(section.description).toMatch(/directory/i);
		expect(overrides.TEAM?.tabHeadline).toBeTruthy();
	});
});

describe('GetPublicPricingPresenter.buildLandingTabPlans', () => {
	it('applies tabHeadline overrides without changing prices', () => {
		const presenter = new GetPublicPricingPresenter();
		const overrides = getPublicPricingLandingPlanOverrides('api-posting-hub');
		const baselinePlans = presenter.buildPageVm('MONTHLY').plans;
		const landingPlans = presenter.buildLandingTabPlans('MONTHLY', { planMetaOverrides: overrides });

		expect(landingPlans).toHaveLength(baselinePlans.length);

		for (const landingPlan of landingPlans) {
			const baselinePlan = baselinePlans.find((plan) => plan.tier === landingPlan.tier);
			expect(baselinePlan).toBeDefined();
			expect(landingPlan.displayPrice).toBe(baselinePlan!.displayPrice);
			expect(landingPlan.monthPrice).toBe(baselinePlan!.monthPrice);
			expect(landingPlan.yearPrice).toBe(baselinePlan!.yearPrice);
			expect(landingPlan.features).toEqual(baselinePlan!.features);
			expect(landingPlan.tabHeadline).toBe(overrides[landingPlan.tier]?.tabHeadline);
			expect(landingPlan.tabHeadline).not.toBe(PUBLIC_PRICING_PLAN_META[landingPlan.tier].tabHeadline);
		}
	});

	it('returns catalog plans unchanged when overrides are omitted', () => {
		const presenter = new GetPublicPricingPresenter();
		const baselinePlans = presenter.buildPageVm('YEARLY').plans;
		const landingPlans = presenter.buildLandingTabPlans('YEARLY');

		expect(landingPlans).toEqual(baselinePlans);
	});

	it('filters plan features by productLine', () => {
		const presenter = new GetPublicPricingPresenter();
		const allFeatures = presenter.buildLandingTabPlans('MONTHLY', { productLine: 'all' })[0]
			.features;
		const socialFeatures = presenter.buildLandingTabPlans('MONTHLY', { productLine: 'social' })[0]
			.features;
		const directoryFeatures = presenter.buildLandingTabPlans('MONTHLY', {
			productLine: 'directory'
		})[0].features;

		expect(socialFeatures.length).toBeLessThan(allFeatures.length);
		expect(directoryFeatures.length).toBeLessThan(allFeatures.length);
		expect(socialFeatures.some((line) => /scheduling per month/i.test(line))).toBe(true);
		expect(directoryFeatures.some((line) => /competitor domains/i.test(line))).toBe(true);
		expect(directoryFeatures.some((line) => /scheduling per month/i.test(line))).toBe(false);
	});
});

describe('publicPricingPageSeo routes', () => {
	it('maps product lines to canonical paths', () => {
		expect(publicPricingPathForProductLine('all')).toBe('/pricing');
		expect(publicPricingPathForProductLine('social')).toBe('/pricing/social-scheduler');
		expect(publicPricingPathForProductLine('directory')).toBe('/pricing/directory');
		expect(publicPricingPathForProductLine('launchpad')).toBe('/pricing/launchpad');
	});

	it('parses pathname to route id and product line', () => {
		expect(publicPricingRouteIdFromPathname('/pricing')).toBe('all');
		expect(publicPricingRouteIdFromPathname('/pricing/social-scheduler')).toBe('social-scheduler');
		expect(publicPricingRouteIdFromPathname('/pricing/directory')).toBe('directory');
		expect(publicPricingRouteIdFromPathname('/pricing/launchpad')).toBe('launchpad');
		expect(publicPricingRouteIdFromPathname('/pricing/unknown')).toBeNull();

		expect(publicPricingProductLineFromPathname('/pricing/social-scheduler')).toBe('social');
		expect(publicPricingProductLineFromPathname('/pricing/directory')).toBe('directory');
		expect(publicPricingProductLineFromPathname('/pricing/launchpad')).toBe('launchpad');
	});

	it('redirects legacy line query values', () => {
		expect(publicPricingRedirectPathForLineQuery('social')).toBe('/pricing/social-scheduler');
		expect(publicPricingRedirectPathForLineQuery('directory')).toBe('/pricing/directory');
		expect(publicPricingRedirectPathForLineQuery('all')).toBeNull();
	});

	it('uses distinct meta titles per route', () => {
		expect(publicPricingPathForRouteId('social-scheduler')).toBe('/pricing/social-scheduler');
		expect(publicPricingPathForRouteId('directory')).toBe('/pricing/directory');
		expect(publicPricingPathForRouteId('launchpad')).toBe('/pricing/launchpad');
	});
});