import type { ZodIssue } from 'zod';

export type BusinessProfileComposerTab = 'general' | 'pricing' | 'discovery' | 'media' | 'socials' | 'sell';

const FIELD_LABELS: Record<string, string> = {
	name: 'Product name',
	tagline: 'Tagline',
	description: 'Rich description',
	websiteUrl: 'Website URL',
	logoUrl: 'Logo',
	'profileData.slug': 'Directory slug',
	'profileData.category': 'Category',
	'profileData.categories': 'Categories',
	'profileData.use_cases': 'Use cases',
	'profileData.target_audiences': 'Target audiences',
	'profileData.platforms': 'Platforms',
	'profileData.tech_stack': 'Tech stack',
	'profileData.pricing_type': 'Pricing type (directories)',
	'profileData.repository_url': 'Repository URL',
	'profileData.launch_video_url': 'Launch video URL',
	'profileData.social_x': 'X (Twitter)',
	'profileData.social_github': 'GitHub',
	'profileData.social_instagram': 'Instagram',
	'profileData.social_linkedin': 'LinkedIn',
	'profileData.social_tiktok': 'TikTok',
	'profileData.social_facebook': 'Facebook',
	'profileData.social_youtube': 'YouTube',
	'profileData.social_bluesky': 'Bluesky',
	'profileData.selling_reason': 'Selling reason',
	'profileData.asking_price_usd': 'Asking price',
	'profileData.ttm_revenue_usd': 'TTM revenue',
	'profileData.monthly_revenue_usd': 'Monthly revenue',
	'profileData.ttm_profit_usd': 'TTM profit',
	'profileData.monthly_profit_usd': 'Monthly profit',
	'profileData.included_assets': 'Included assets',
	'profileData.chart_changelog': 'Changelog',
	'profileData.pricing_page.summary': 'Pricing summary',
	'profileData.pricing_page.source_url': 'Official pricing URL',
	'profileData.pricing_page.plans': 'Pricing plans'
};

const PRICING_PLAN_FIELD_LABELS: Record<string, string> = {
	name: 'Name',
	price_amount: 'Amount',
	price_currency: 'Currency',
	price_period: 'Billing period',
	price_display: 'Display price override',
	description: 'Short description',
	features: 'Features',
	highlighted: 'Highlight plan',
	sort_order: 'Sort order'
};

const GENERIC_ZOD_MESSAGES = new Set([
	'Invalid input',
	'Invalid',
	'Required'
]);

export function businessProfilePricingPlanFieldKey(planIndex: number, field: string): string {
	return `profileData.pricing_page.plans.${planIndex}.${field}`;
}

export function businessProfileFieldKeyFromIssue(path: (string | number)[]): string {
	if (path.length === 0) return 'form';
	if (path[0] === 'profileData') {
		return ['profileData', ...path.slice(1).map(String)].join('.');
	}
	return String(path[0]);
}

export function businessProfileTabForFieldKey(key: string): BusinessProfileComposerTab {
	if (key.startsWith('profileData.pricing_page')) return 'pricing';
	if (
		key === 'profileData.category' ||
		key === 'profileData.categories' ||
		key === 'profileData.use_cases' ||
		key === 'profileData.target_audiences' ||
		key === 'profileData.platforms' ||
		key === 'profileData.tech_stack'
	) {
		return 'discovery';
	}
	if (key === 'profileData.social_github' || key === 'profileData.repository_url') return 'general';
	if (key.startsWith('profileData.social_')) return 'socials';
	if (key === 'logoUrl' || key === 'profileData.launch_video_url' || key === 'profileData.gallery_urls') {
		return 'media';
	}
	if (
		key === 'profileData.acquisition_listed' ||
		key === 'profileData.selling_reason' ||
		key === 'profileData.asking_price_usd' ||
		key === 'profileData.ttm_revenue_usd' ||
		key === 'profileData.monthly_revenue_usd' ||
		key === 'profileData.ttm_profit_usd' ||
		key === 'profileData.monthly_profit_usd' ||
		key === 'profileData.included_assets'
	) {
		return 'sell';
	}
	return 'general';
}

export function businessProfileFieldLabel(key: string): string {
	if (FIELD_LABELS[key]) return FIELD_LABELS[key];

	const planMatch = key.match(/^profileData\.pricing_page\.plans\.(\d+)\.(.+)$/);
	if (planMatch) {
		const planNum = Number(planMatch[1]) + 1;
		const field = planMatch[2].split('.')[0] ?? planMatch[2];
		const fieldLabel = PRICING_PLAN_FIELD_LABELS[field] ?? field.replace(/_/g, ' ');
		return `Pricing · Plan ${planNum} · ${fieldLabel}`;
	}

	if (key.startsWith('profileData.pricing_page.')) {
		const leaf = key.slice('profileData.pricing_page.'.length).replace(/_/g, ' ');
		return `Pricing · ${leaf}`;
	}

	return key.replace(/^profileData\./, '').replace(/_/g, ' ');
}

function humanizeZodIssueMessage(issue: ZodIssue, fieldKey: string): string {
	const raw = issue.message?.trim() ?? '';
	if (raw && !GENERIC_ZOD_MESSAGES.has(raw)) {
		if (raw === 'String must contain at least 1 character(s)') {
			return 'Required';
		}
		if (/^Expected .+, received null$/i.test(raw)) {
			if (fieldKey === 'profileData.pricing_page.plans') {
				return 'Optional — leave plans empty or add at least one plan with a name';
			}
			return 'Optional — leave this blank';
		}
		if (/^Expected .+, received undefined$/i.test(raw)) {
			return 'Enter a valid value';
		}
		return raw;
	}

	const planMatch = fieldKey.match(/^profileData\.pricing_page\.plans\.\d+\.(.+)$/);
	const leafField = planMatch?.[1] ?? fieldKey.split('.').pop() ?? '';

	if (issue.code === 'too_small' && issue.type === 'string') {
		return 'Required';
	}
	if (issue.code === 'invalid_type') {
		if (
			fieldKey === 'profileData.pricing_page.plans' &&
			issue.expected === 'array' &&
			issue.received === 'null'
		) {
			return 'Optional — leave plans empty or add at least one plan with a name';
		}
		if (leafField === 'price_amount' || leafField.endsWith('_usd')) {
			return 'Enter a valid amount (0 or greater)';
		}
		if (leafField.includes('url') || fieldKey === 'websiteUrl') {
			return 'Enter a valid URL (https://…)';
		}
		return 'Enter a valid value';
	}
	if (issue.code === 'invalid_union') {
		if (leafField.includes('url') || fieldKey === 'websiteUrl') {
			return 'Enter a valid URL (https://…)';
		}
		if (leafField === 'price_period') {
			return 'Choose a billing period';
		}
		return 'Enter a valid value';
	}
	if (issue.code === 'invalid_enum') {
		return 'Choose a valid option';
	}

	return 'Enter a valid value';
}

export type BusinessProfileFormValidationResult = {
	fieldErrors: Record<string, string>;
	toastMessage: string;
	firstTabWithError: BusinessProfileComposerTab | null;
};

const TOAST_ERROR_LIMIT = 4;

export function parseBusinessProfileFormIssues(issues: ZodIssue[]): BusinessProfileFormValidationResult {
	const fieldErrors: Record<string, string> = {};
	let firstTabWithError: BusinessProfileComposerTab | null = null;

	for (const issue of issues) {
		const key = businessProfileFieldKeyFromIssue(issue.path);
		const message = humanizeZodIssueMessage(issue, key);
		if (!fieldErrors[key]) {
			fieldErrors[key] = message;
			if (!firstTabWithError) {
				firstTabWithError = businessProfileTabForFieldKey(key);
			}
		}
	}

	const toastLines = Object.entries(fieldErrors).map(
		([key, message]) => `${businessProfileFieldLabel(key)}: ${message}`
	);

	let toastMessage =
		toastLines.length > 0 ? toastLines.join(' · ') : 'Fix the highlighted fields and try again.';
	if (toastLines.length > TOAST_ERROR_LIMIT) {
		const shown = toastLines.slice(0, TOAST_ERROR_LIMIT).join(' · ');
		const remaining = toastLines.length - TOAST_ERROR_LIMIT;
		toastMessage = `${shown} · +${remaining} more`;
	}

	return {
		fieldErrors,
		toastMessage,
		firstTabWithError
	};
}