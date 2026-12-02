import type {
	AutoLaunchExtensionConfig,
	DirectoryLaunchProvider,
} from '../../../../browser-extension/pageAssist.js';

export const RANDOMSAAS_HOST_PATTERNS = [
	'https://randomsaas.com/*',
	'https://www.randomsaas.com/*',
] as const;

export const RANDOMSAAS_HOST_PERMISSION = '*://*.randomsaas.com/*';

const RANDOMSAAS_CONTENT_SCRIPT_ENTRY =
	'content/directory-launch/openquok-directory-randomsaas.js';

const RANDOMSAAS_SUBMIT_MANUAL_HINT =
	'Sign in (magic link or Google), Free vs Premium plan choice, and checkout stay manual on Random SaaS.';

const RANDOMSAAS_SUBMIT_SIGN_IN_HINT =
	'Sign in on Random SaaS, then open the submit wizard before Fill.';

/** Random SaaS product submit form (`randomsaas.com/submit`). */
export const RANDOMSAAS_PREMIUM_LISTING_EXTENSION_CONFIG = {
	version: 1,
	startUrlPatterns: [...RANDOMSAAS_HOST_PATTERNS],
	readyUrlHint: 'submit',
	readyStatusHint:
		RANDOMSAAS_SUBMIT_SIGN_IN_HINT +
		' OpenQuok fills product name, website, additional note (from profile description), and other mapped fields when the submit wizard is visible. ' +
		RANDOMSAAS_SUBMIT_MANUAL_HINT +
		' After publish, confirm the website button on your live listing uses the link treatment you expect.',
	steps: [
		{
			id: 'submit_product',
			label: 'Submit product',
			fields: [
				{
					key: 'name',
					label: 'Name',
					labelAliases: ['Product name', 'SaaS name'],
					profilePath: 'name',
					fillMode: 'text',
					required: true,
					selectorHint:
						"input[name*='name' i], input[aria-label*='product name' i], input[placeholder*='product name' i], input[placeholder*='name' i]",
				},
				{
					key: 'tagline',
					label: 'Tagline',
					labelAliases: ['One-line pitch', 'Headline', 'Description'],
					profilePath: 'tagline',
					fillMode: 'text',
					required: false,
					selectorHint:
						"input[name*='tagline' i], textarea[name*='tagline' i], input[placeholder*='tagline' i], textarea[placeholder*='tell visitors about your product' i]",
				},
				{
					key: 'website',
					label: 'Website URL',
					labelAliases: ['Website', 'Product URL'],
					profilePath: 'website_url',
					fillMode: 'text',
					required: true,
					selectorHint:
						"input[type='url'], input[name*='website' i], input[name*='url' i], input[placeholder*='website' i]",
				},
				{
					key: 'description',
					label: 'Additional note',
					labelAliases: ['Additional Note', 'Additional information'],
					profilePath: 'description',
					fillMode: 'text',
					required: true,
					selectorHint:
						"textarea[name*='note' i], textarea[placeholder*='additional information' i], textarea[placeholder*='Any additional' i], textarea[aria-label*='additional note' i]",
				},
				{
					key: 'logo',
					label: 'Logo',
					profilePath: 'logo_url',
					fillMode: 'file',
					fileInputIndex: 0,
					required: true,
					selectorHint: "input[type='file'][accept*='image']",
				},
				{
					key: 'gallery',
					label: 'Screenshots',
					labelAliases: ['Product screenshots', 'Gallery'],
					profilePath: 'profile_data.gallery_urls',
					fillMode: 'files',
					fileInputIndex: 1,
					maxItems: 5,
					selectorHint: "input[type='file'][accept*='image']",
				},
				{
					key: 'category',
					label: 'Category',
					profilePath: 'profile_data.category',
					fillMode: 'select',
					required: true,
					selectorHint:
						"select[name*='categor' i], [role='combobox'][aria-label*='categor' i], button[aria-label*='categor' i]",
				},
			],
		},
	],
	proof: {
		successPathRegex: '/submit|/[a-z0-9-]+',
		listingUrlSelector: "a[href*='randomsaas.com/'][href*='http']",
	},
} as const satisfies AutoLaunchExtensionConfig;

export const RANDOMSAAS_FREE_LISTING_EXTENSION_CONFIG = {
	...RANDOMSAAS_PREMIUM_LISTING_EXTENSION_CONFIG,
	readyUrlHint: 'pricing',
	readyStatusHint:
		'Open Random SaaS pricing, sign in if needed, then continue on the Free path or upgrade to Premium before submit. ' +
		RANDOMSAAS_SUBMIT_SIGN_IN_HINT +
		' ' +
		RANDOMSAAS_SUBMIT_MANUAL_HINT,
} as const satisfies AutoLaunchExtensionConfig;

const RANDOMSAAS_PREMIUM_LISTING: DirectoryLaunchProvider = {
	identifier: 'randomsaas-premium-listing',
	name: 'Random SaaS — Premium listing',
	tierLabel: 'Paid',
	defaultStartUrl: 'https://randomsaas.com/submit',
	contentScriptEntry: RANDOMSAAS_CONTENT_SCRIPT_ENTRY,
	hostPatterns: RANDOMSAAS_HOST_PATTERNS,
	hostPermission: RANDOMSAAS_HOST_PERMISSION,
};

const RANDOMSAAS_FREE_LISTING: DirectoryLaunchProvider = {
	identifier: 'randomsaas-free-listing',
	name: 'Random SaaS — Free listing',
	tierLabel: 'Free',
	defaultStartUrl: 'https://randomsaas.com/pricing',
	contentScriptEntry: RANDOMSAAS_CONTENT_SCRIPT_ENTRY,
	hostPatterns: RANDOMSAAS_HOST_PATTERNS,
	hostPermission: RANDOMSAAS_HOST_PERMISSION,
};

export const RANDOMSAAS_DIRECTORY_LAUNCH_PROVIDERS = [
	RANDOMSAAS_FREE_LISTING,
	RANDOMSAAS_PREMIUM_LISTING,
] as const satisfies readonly DirectoryLaunchProvider[];