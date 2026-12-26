import { describe, expect, it } from 'vitest';

import { parseBusinessProfileFormIssues } from '$lib/auto-launch/businessProfileFormValidation';
import { autoLaunchProductProfileFormSchema } from '$lib/auto-launch/auto-launch.types';

describe('parseBusinessProfileFormIssues', () => {
	it('maps issues to field labels for toast copy', () => {
		const result = autoLaunchProductProfileFormSchema.safeParse({
			name: '',
			websiteUrl: 'bad',
			profileData: { is_open_source: true, repository_url: null }
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			const parsed = parseBusinessProfileFormIssues(result.error.issues);
			expect(parsed.toastMessage).toContain('Product name');
			expect(parsed.toastMessage).toContain('Website URL');
			expect(parsed.toastMessage).toContain('Repository URL');
			expect(parsed.firstTabWithError).toBe('general');
		}
	});

	it('routes legacy single category errors to the discovery tab', () => {
		const result = autoLaunchProductProfileFormSchema.safeParse({
			name: 'Acme',
			profileData: {
				category: 'x'.repeat(201)
			}
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			const parsed = parseBusinessProfileFormIssues(result.error.issues);
			expect(parsed.fieldErrors['profileData.category']).toBeTruthy();
			expect(parsed.firstTabWithError).toBe('discovery');
		}
	});

	it('routes discovery field errors to the discovery tab', () => {
		const result = autoLaunchProductProfileFormSchema.safeParse({
			name: 'Acme',
			profileData: {
				categories: ['a', 'b', 'c', 'd']
			}
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			const parsed = parseBusinessProfileFormIssues(result.error.issues);
			expect(parsed.fieldErrors['profileData.categories']).toBeTruthy();
			expect(parsed.firstTabWithError).toBe('discovery');
		}
	});

	it('surfaces nested pricing plan field errors with readable labels', () => {
		const result = autoLaunchProductProfileFormSchema.safeParse({
			name: 'Acme',
			profileData: {
				pricing_page: {
					plans: [{ name: '', price_amount: null, price_period: 'month' }]
				}
			}
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			const parsed = parseBusinessProfileFormIssues(result.error.issues);
			expect(parsed.toastMessage).toContain('Plan 1');
			expect(parsed.toastMessage).toContain('Name');
			expect(parsed.toastMessage).toContain('Required');
			expect(parsed.fieldErrors['profileData.pricing_page.plans.0.name']).toBe('Required');
			expect(parsed.firstTabWithError).toBe('pricing');
		}
	});

	it('requires amount or display override for paid billing periods', () => {
		const result = autoLaunchProductProfileFormSchema.safeParse({
			name: 'Acme',
			profileData: {
				pricing_page: {
					plans: [{ name: 'Pro', price_amount: null, price_period: 'month' }]
				}
			}
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			const parsed = parseBusinessProfileFormIssues(result.error.issues);
			expect(parsed.toastMessage).toContain('Plan 1');
			expect(parsed.toastMessage).toContain('Amount');
			expect(parsed.toastMessage).toContain('Enter an amount or a display price override');
			expect(parsed.firstTabWithError).toBe('pricing');
		}
	});

	it('humanizes null pricing plans for toast copy', () => {
		const result = autoLaunchProductProfileFormSchema.safeParse({
			name: 'Acme',
			profileData: {
				pricing_page: {
					summary: 'Paid',
					plans: null,
				},
			},
		});
		expect(result.success).toBe(true);
	});

	it('routes tech stack errors to the discovery tab', () => {
		const result = autoLaunchProductProfileFormSchema.safeParse({
			name: 'Acme',
			profileData: {
				tech_stack: ['a', 'b', 'c', 'd', 'e', 'f']
			}
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			const parsed = parseBusinessProfileFormIssues(result.error.issues);
			expect(parsed.fieldErrors['profileData.tech_stack']).toBeTruthy();
			expect(parsed.toastMessage).toContain('Tech stack');
			expect(parsed.firstTabWithError).toBe('discovery');
		}
	});
});
