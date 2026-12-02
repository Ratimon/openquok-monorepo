/**
 * Source of truth for `auto_launch_destinations` row seeds (503–509 SQL).
 * Consumed by `backend/scripts/sync-auto-launch-destination-seeds.mjs`.
 *
 * Next stable destination id suffix after AlternativeTo: …025
 */

export type AutoLaunchDestinationSeedGenerationMode = 'full' | 'composite';

export type AutoLaunchDestinationSeedRow = {
	/** Stable UUID for `auto_launch_destinations.id` (tier …0030-4000-a000-…). */
	destinationId: string;
	providerSlug: string;
	siteSlug: string;
	name: string;
	shortDescription: string;
	startUrl: string;
	sortOrder: number;
	pickerGroupKey: string | null;
	pickerGroupTitle: string | null;
	submissionPath?: 'extension';
} & (
	| { opportunitySlug: string; opportunitySlugPriority?: undefined; opportunitySlugInList?: undefined }
	| {
			opportunitySlug?: undefined;
			opportunitySlugPriority: readonly string[];
			/** Optional `IN (...)` slug order (defaults to `opportunitySlugPriority`). */
			opportunitySlugInList?: readonly string[];
			/** Multi-line `IN (` formatting (Uneed join-the-line row). */
			opportunitySlugInMultiline?: boolean;
	  }
);

export type AutoLaunchDestinationSeedModule = {
	/** Site key for `--site` filtering (matches `link_directory_sites.slug` when applicable). */
	siteKey: string;
	sqlFileName: string;
	generationMode: AutoLaunchDestinationSeedGenerationMode;
	moduleDate: string;
	moduleScopeLabel: string;
	/** Extra `--` comment lines after the standard extension_config note. */
	preambleComments: readonly string[];
	destinations: readonly AutoLaunchDestinationSeedRow[];
};

const UNEED_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000001',
		providerSlug: 'uneed-join-line',
		siteSlug: 'uneed',
		name: 'Uneed — Join the line',
		shortDescription:
			'Free product queue on Uneed; extension fills the listing form on Your tools.',
		startUrl: 'https://www.uneed.best/your-tools',
		sortOrder: 10,
		pickerGroupKey: 'uneed-product-listing',
		pickerGroupTitle: 'Product listing',
		opportunitySlugPriority: [
			'free-launch-join-the-line-',
			'free-launch-join-the-line',
			'free-launch',
		],
		opportunitySlugInMultiline: true,
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000002',
		providerSlug: 'uneed-paid-launch',
		siteSlug: 'uneed',
		name: 'Uneed — Paid launch',
		shortDescription:
			'Skip the line, fast-track, or relaunch tiers; same listing fields as the free queue.',
		startUrl: 'https://www.uneed.best/your-tools',
		sortOrder: 20,
		pickerGroupKey: 'uneed-product-listing',
		pickerGroupTitle: 'Product listing',
		opportunitySlug: 'paid-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000003',
		providerSlug: 'uneed-maker-profile',
		siteSlug: 'uneed',
		name: 'Uneed — Maker profile',
		shortDescription: 'Free maker profile with a website field (typically nofollow).',
		startUrl: 'https://uneed.best/',
		sortOrder: 30,
		pickerGroupKey: null,
		pickerGroupTitle: null,
		opportunitySlugPriority: ['-free-maker-profile', 'free-maker-profile', 'free-profile'],
		opportunitySlugInList: ['free-profile', 'free-maker-profile', '-free-maker-profile'],
	},
];

const PEERPUSH_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000004',
		providerSlug: 'peerpush-standard-launch',
		siteSlug: 'peerpush',
		name: 'PeerPush — Standard launch',
		shortDescription:
			'Instant publish on PeerPush; extension autofills the submit flow at peerpush.com/submit.',
		startUrl: 'https://peerpush.com/submit',
		sortOrder: 40,
		pickerGroupKey: null,
		pickerGroupTitle: null,
		opportunitySlug: 'standard-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000005',
		providerSlug: 'peerpush-free-queue',
		siteSlug: 'peerpush',
		name: 'PeerPush — Free queue',
		shortDescription:
			'Free queue on PeerPush; extension autofills after you open pricing and start submit.',
		startUrl: 'https://peerpush.com/pricing',
		sortOrder: 35,
		pickerGroupKey: null,
		pickerGroupTitle: null,
		opportunitySlug: 'free-queue',
	},
];

const OPEN_LAUNCH_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000006',
		providerSlug: 'open-launch-premium-launch',
		siteSlug: 'open-launch',
		name: 'Open Launch — Premium launch',
		shortDescription:
			'Premium slot on Open Launch; extension autofills the submit wizard at open-launch.com/projects/submit.',
		startUrl: 'https://open-launch.com/projects/submit',
		sortOrder: 45,
		pickerGroupKey: 'open-launch',
		pickerGroupTitle: 'Open Launch',
		opportunitySlug: 'premium-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000007',
		providerSlug: 'open-launch-free-launch',
		siteSlug: 'open-launch',
		name: 'Open Launch — Free launch',
		shortDescription:
			'Free queue on Open Launch; extension autofills after you open pricing and start submit.',
		startUrl: 'https://open-launch.com/pricing',
		sortOrder: 42,
		pickerGroupKey: 'open-launch',
		pickerGroupTitle: 'Open Launch',
		opportunitySlug: 'free-launch',
	},
];

const TINYLAUNCH_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000008',
		providerSlug: 'tinylaunch-premium-launch',
		siteSlug: 'tinylaunch',
		name: 'TinyLaunch — Premium launch',
		shortDescription:
			'Premium launch on TinyLaunch; extension autofills the create-startup form at tinylaunch.com/dashboard/startups/new.',
		startUrl: 'https://www.tinylaunch.com/dashboard/startups/new',
		sortOrder: 48,
		pickerGroupKey: 'tinylaunch',
		pickerGroupTitle: 'TinyLaunch',
		opportunitySlug: 'premium-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000009',
		providerSlug: 'tinylaunch-standard-launch',
		siteSlug: 'tinylaunch',
		name: 'TinyLaunch — Standard launch',
		shortDescription:
			'Free Standard queue on TinyLaunch; extension autofills after you open pricing and create your startup.',
		startUrl: 'https://www.tinylaunch.com/pricing',
		sortOrder: 46,
		pickerGroupKey: 'tinylaunch',
		pickerGroupTitle: 'TinyLaunch',
		opportunitySlug: 'standard-launch',
	},
];

const FAZIER_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000010',
		providerSlug: 'fazier-page',
		siteSlug: 'fazier',
		name: 'Fazier — Page',
		shortDescription:
			'Company page on Fazier; extension autofills the three-step wizard at fazier.com/page/new.',
		startUrl: 'https://fazier.com/page/new',
		sortOrder: 50,
		pickerGroupKey: null,
		pickerGroupTitle: null,
		opportunitySlug: 'company-page',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000011',
		providerSlug: 'fazier-free-product-listing',
		siteSlug: 'fazier',
		name: 'Fazier — Free product listing',
		shortDescription:
			'Basic (free) product launch on Fazier; extension autofills fazier.com/submit — badge, comments, and moderation stay manual.',
		startUrl: 'https://fazier.com/submit',
		sortOrder: 51,
		pickerGroupKey: 'fazier-product-listing',
		pickerGroupTitle: 'Product listing',
		opportunitySlug: 'free-product-listing',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000012',
		providerSlug: 'fazier-paid-product-listing',
		siteSlug: 'fazier',
		name: 'Fazier — Paid product listing',
		shortDescription:
			'Lite Plan or higher on Fazier; same product form at fazier.com/submit — checkout stays manual on Fazier.',
		startUrl: 'https://fazier.com/submit',
		sortOrder: 52,
		pickerGroupKey: 'fazier-product-listing',
		pickerGroupTitle: 'Product listing',
		opportunitySlug: 'paid-product-listing',
	},
];

const DEVHUNT_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000014',
		providerSlug: 'devhunt-standard-launch',
		siteSlug: 'devhunt',
		name: 'DevHunt — Free listing',
		shortDescription:
			'Free listing on DevHunt with a nofollow tool-page link; extension autofills after you sign in.',
		startUrl: 'https://devhunt.org/account/tools/new',
		sortOrder: 53,
		pickerGroupKey: 'devhunt',
		pickerGroupTitle: 'DevHunt',
		opportunitySlug: 'standard-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000013',
		providerSlug: 'devhunt-paid-launch',
		siteSlug: 'devhunt',
		name: 'DevHunt — Paid launch',
		shortDescription:
			'$49 launch week on DevHunt for a dofollow link; extension autofills account/tools/new after you sign in.',
		startUrl: 'https://devhunt.org/account/tools/new',
		sortOrder: 55,
		pickerGroupKey: 'devhunt',
		pickerGroupTitle: 'DevHunt',
		opportunitySlug: 'paid-launch',
	},
];

const NICK_LAUNCHES_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000016',
		providerSlug: 'nick-launches-free-launch',
		siteSlug: 'nick-launches',
		name: 'Nick Launches — Free launch',
		shortDescription:
			'Free listing on Nick Launches; weekly upvotes and a live Featured badge are required for a dofollow link. Extension autofills the listing form after you sign in.',
		startUrl: 'https://nicklaunches.com/submit/new/',
		sortOrder: 56,
		pickerGroupKey: 'nick-launches',
		pickerGroupTitle: 'Nick Launches',
		opportunitySlug: 'free-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000017',
		providerSlug: 'nick-launches-paid-launch',
		siteSlug: 'nick-launches',
		name: 'Nick Launches — Paid launch',
		shortDescription:
			'Paid launch tiers on Nick Launches ($19, $39, $99, or $199). Extension autofills the listing form; plan checkout stays manual.',
		startUrl: 'https://nicklaunches.com/submit/new/',
		sortOrder: 58,
		pickerGroupKey: 'nick-launches',
		pickerGroupTitle: 'Nick Launches',
		opportunitySlug: 'paid-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000018',
		providerSlug: 'nick-launches-maker-profile',
		siteSlug: 'nick-launches',
		name: 'Nick Launches — Maker profile',
		shortDescription:
			'Maker profile on Nick Launches. Extension autofills headline, bio, website, avatar, and known socials.',
		startUrl: 'https://nicklaunches.com/profile/',
		sortOrder: 60,
		pickerGroupKey: null,
		pickerGroupTitle: null,
		opportunitySlug: 'maker-profile',
	},
];

const INDIEHUB_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000019',
		providerSlug: 'indiehub-basic-launch',
		siteSlug: 'indiehub',
		name: 'IndieHub — Basic launch',
		shortDescription:
			'Basic listing ($4.9) on IndieHub with dofollow links and no badge requirement. Extension autofills submit step 1 (Details) after you sign in.',
		startUrl: 'https://indiehub.best/submit',
		sortOrder: 62,
		pickerGroupKey: 'indiehub',
		pickerGroupTitle: 'IndieHub',
		opportunitySlug: 'basic-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000020',
		providerSlug: 'indiehub-pro-launch',
		siteSlug: 'indiehub',
		name: 'IndieHub — Pro launch',
		shortDescription:
			'Pro listing ($9.9) on IndieHub with stronger placement and more dofollow links than Basic. Extension autofills step 1; payment and publish stay manual.',
		startUrl: 'https://indiehub.best/submit',
		sortOrder: 64,
		pickerGroupKey: 'indiehub',
		pickerGroupTitle: 'IndieHub',
		opportunitySlug: 'pro-launch',
	},
];

const ALTERNATIVETO_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000021',
		providerSlug: 'alternativeto-free-listing',
		siteSlug: 'alternativeto',
		name: 'AlternativeTo — Free listing',
		shortDescription:
			'Free listing queue on AlternativeTo; extension autofills manage-item after you sign in with a verified email.',
		startUrl: 'https://alternativeto.net/manage-item/',
		sortOrder: 66,
		pickerGroupKey: 'alternativeto',
		pickerGroupTitle: 'AlternativeTo',
		opportunitySlug: 'free-listing',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000022',
		providerSlug: 'alternativeto-priority-review',
		siteSlug: 'alternativeto',
		name: 'AlternativeTo — Priority review',
		shortDescription:
			'Priority Review ($15) on AlternativeTo after manage-item submit; extension autofills the listing form.',
		startUrl: 'https://alternativeto.net/manage-item/',
		sortOrder: 68,
		pickerGroupKey: 'alternativeto',
		pickerGroupTitle: 'AlternativeTo',
		opportunitySlug: 'priority-review',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000023',
		providerSlug: 'alternativeto-finish-listing',
		siteSlug: 'alternativeto',
		name: 'AlternativeTo — We finish it',
		shortDescription:
			'We finish it ($29) concierge tier on AlternativeTo; extension prefills manage-item before checkout.',
		startUrl: 'https://alternativeto.net/manage-item/',
		sortOrder: 70,
		pickerGroupKey: 'alternativeto',
		pickerGroupTitle: 'AlternativeTo',
		opportunitySlug: 'finish-listing',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000024',
		providerSlug: 'alternativeto-user-profile',
		siteSlug: 'alternativeto',
		name: 'AlternativeTo — User profile',
		shortDescription:
			'Public profile social handles and LinkedIn on AlternativeTo; extension autofills user edit.',
		startUrl: 'https://alternativeto.net/user/edit/',
		sortOrder: 72,
		pickerGroupKey: null,
		pickerGroupTitle: null,
		opportunitySlug: 'user-profile',
	},
];

const TRUSTPILOT_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000025',
		providerSlug: 'trustpilot-company-profile',
		siteSlug: 'trustpilot',
		name: 'Trustpilot — Company profile',
		shortDescription:
			'Free Trustpilot Business company profile; extension autofills company settings and description after you sign in.',
		startUrl: 'https://businessapp.b2b.trustpilot.com/company-settings/',
		sortOrder: 74,
		pickerGroupKey: 'trustpilot',
		pickerGroupTitle: 'Trustpilot',
		opportunitySlug: 'company-profile',
	},
];

const RANDOMSAAS_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000028',
		providerSlug: 'randomsaas-premium-listing',
		siteSlug: 'randomsaas',
		name: 'Random SaaS — Premium listing',
		shortDescription:
			'Premium listing on Random SaaS; extension autofills submit at randomsaas.com/submit after you sign in.',
		startUrl: 'https://randomsaas.com/submit',
		sortOrder: 80,
		pickerGroupKey: 'randomsaas',
		pickerGroupTitle: 'Random SaaS',
		opportunitySlug: 'premium-listing',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000029',
		providerSlug: 'randomsaas-free-listing',
		siteSlug: 'randomsaas',
		name: 'Random SaaS — Free listing',
		shortDescription:
			'Free listing queue on Random SaaS; extension autofills submit after you open pricing and sign in.',
		startUrl: 'https://randomsaas.com/pricing',
		sortOrder: 79,
		pickerGroupKey: 'randomsaas',
		pickerGroupTitle: 'Random SaaS',
		opportunitySlug: 'free-listing',
	},
];

const STARTUPINSPIRE_DESTINATIONS: readonly AutoLaunchDestinationSeedRow[] = [
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000026',
		providerSlug: 'startupinspire-paid-listing',
		siteSlug: 'startupinspire',
		name: 'StartupInspire — Starter launch',
		shortDescription:
			'Paid Starter launch on StartupInspire; extension autofills the dashboard startup create form after you sign in.',
		startUrl: 'https://www.startupinspire.com/dashboard/startup/create',
		sortOrder: 78,
		pickerGroupKey: 'startupinspire',
		pickerGroupTitle: 'StartupInspire',
		opportunitySlug: 'starter-launch',
	},
	{
		destinationId: 'd5f7d000-0030-4000-a000-000000000027',
		providerSlug: 'startupinspire-free-listing',
		siteSlug: 'startupinspire',
		name: 'StartupInspire — Free listing',
		shortDescription:
			'Free StartupInspire listing queue; extension autofills after you open the dashboard create form (use pricing when you need the free tier).',
		startUrl: 'https://www.startupinspire.com/dashboard',
		sortOrder: 76,
		pickerGroupKey: 'startupinspire',
		pickerGroupTitle: 'StartupInspire',
		opportunitySlug: 'free-listing',
	},
];

export const AUTO_LAUNCH_DESTINATION_SEED_MODULES: readonly AutoLaunchDestinationSeedModule[] = [
	{
		siteKey: 'uneed',
		sqlFileName: '503_20261013_seed_uneed.sql',
		generationMode: 'composite',
		moduleDate: '20261013',
		moduleScopeLabel: 'Seed (Uneed destinations + editorial opportunity flags)',
		preambleComments: [
			'-- Idempotent: matches opportunities on link_directory_sites.slug = \'uneed\' + known opportunity',
			'-- slugs (production CMS rows use random UUIDs; local exemplar uses fixed UUIDs).',
		],
		destinations: UNEED_DESTINATIONS,
	},
	{
		siteKey: 'peerpush',
		sqlFileName: '504_20261016_seed_peerpush_destination.sql',
		generationMode: 'full',
		moduleDate: '20261016',
		moduleScopeLabel: 'Seed (PeerPush free queue + Standard launch destinations)',
		preambleComments: [
			'-- PeerPush submit form: logo file upload uses extension file fill (no fillMode on file steps).',
			'-- Tag-style discovery fields use fillMode "tags"; product description is plain text (profile HTML is stripped at fill/compare).',
		],
		destinations: PEERPUSH_DESTINATIONS,
	},
	{
		siteKey: 'open-launch',
		sqlFileName: '505_20261109_seed_open_launch_destination.sql',
		generationMode: 'full',
		moduleDate: '20261108',
		moduleScopeLabel: 'Seed (Open Launch premium + free queue destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug open-launch (CMS / listing manager in production).',
			'-- Launch date and Review steps are user-completed in v1 (no autofilled fields).',
		],
		destinations: OPEN_LAUNCH_DESTINATIONS,
	},
	{
		siteKey: 'tinylaunch',
		sqlFileName: '506_20261117_seed_tinylaunch_destination.sql',
		generationMode: 'full',
		moduleDate: '20261117',
		moduleScopeLabel: 'Seed (TinyLaunch premium + Standard queue destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug tinylaunch (catalog backfill / listing manager).',
			'-- Scheduling, payment, and upvote pledge stay manual after the create-startup form is filled.',
		],
		destinations: TINYLAUNCH_DESTINATIONS,
	},
	{
		siteKey: 'fazier',
		sqlFileName: '507_20261120_seed_fazier_destination.sql',
		generationMode: 'full',
		moduleDate: '20261120',
		moduleScopeLabel: 'Seed (Fazier page + free/paid product listing destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug fazier (catalog backfill / listing manager).',
			'-- Post-submit badge, comments, homepage link, and Lite Plan checkout stay manual in v1.',
			"-- Upgrade fazier-launch → free product listing (preserve destination id for submissions FK).",
			"UPDATE public.auto_launch_destinations SET provider_slug = 'fazier-free-product-listing' WHERE provider_slug = 'fazier-launch';",
		],
		destinations: FAZIER_DESTINATIONS,
	},
	{
		siteKey: 'devhunt',
		sqlFileName: '508_20261121_seed_devhunt_destination.sql',
		generationMode: 'full',
		moduleDate: '20261121',
		moduleScopeLabel: 'Seed (DevHunt free listing + paid launch destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug devhunt (catalog backfill / listing manager).',
			'-- Launch week, $49 checkout, and maker comment stay manual after the tool form is filled.',
		],
		destinations: DEVHUNT_DESTINATIONS,
	},
	{
		siteKey: 'nick-launches',
		sqlFileName: '509_20261124_seed_nick_launches_destination.sql',
		generationMode: 'full',
		moduleDate: '20261124',
		moduleScopeLabel: 'Seed (Nick Launches free launch, paid launch, and maker profile destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug nick-launches (catalog backfill / listing manager).',
			'-- Plan selection, checkout, weekly upvotes, Featured badge, and admin review stay manual after the listing form is filled.',
		],
		destinations: NICK_LAUNCHES_DESTINATIONS,
	},
	{
		siteKey: 'indiehub',
		sqlFileName: '510_20261125_seed_indiehub_destination.sql',
		generationMode: 'full',
		moduleDate: '20261125',
		moduleScopeLabel: 'Seed (IndieHub Basic and Pro launch destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug indiehub (catalog backfill / listing manager).',
			'-- Payment (step 2) and Publish (step 3) stay manual after OpenQuok fills submit step 1 (Details).',
		],
		destinations: INDIEHUB_DESTINATIONS,
	},
	{
		siteKey: 'alternativeto',
		sqlFileName: '511_20261125_seed_alternativeto_destination.sql',
		generationMode: 'full',
		moduleDate: '20261125',
		moduleScopeLabel:
			'Seed (AlternativeTo free listing, Priority review, We finish it, and user profile destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug alternativeto (catalog backfill / listing manager).',
			'-- Post-submit Stripe upsell, features, languages, and final Submit stay manual after OpenQuok fills manage-item.',
		],
		destinations: ALTERNATIVETO_DESTINATIONS,
	},
	{
		siteKey: 'trustpilot',
		sqlFileName: '512_20261126_seed_trustpilot_destination.sql',
		generationMode: 'full',
		moduleDate: '20261126',
		moduleScopeLabel: 'Seed (Trustpilot company profile destination)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug trustpilot (catalog backfill / listing manager).',
			'-- Contact info, Save and publish, domain/business-email verification, and homepage screenshot stay manual.',
		],
		destinations: TRUSTPILOT_DESTINATIONS,
	},
	{
		siteKey: 'startupinspire',
		sqlFileName: '513_20261126_seed_startupinspire_destination.sql',
		generationMode: 'full',
		moduleDate: '20261126',
		moduleScopeLabel: 'Seed (StartupInspire free listing + Starter launch destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug startupinspire (catalog backfill / listing manager).',
			'-- Starter checkout, manual review queue, social links, reCAPTCHA, and publish stay manual after the form is filled.',
		],
		destinations: STARTUPINSPIRE_DESTINATIONS,
	},
	{
		siteKey: 'randomsaas',
		sqlFileName: '514_20261202_seed_randomsaas_destination.sql',
		generationMode: 'full',
		moduleDate: '20261202',
		moduleScopeLabel: 'Seed (Random SaaS free listing + Premium listing destinations)',
		preambleComments: [
			'-- Joins link_directory_opportunities on site slug randomsaas (catalog backfill / listing manager).',
			'-- Sign-in, Free vs Premium plan choice, checkout, and queue timing stay manual after the submit form is filled.',
		],
		destinations: RANDOMSAAS_DESTINATIONS,
	},
];

export const AUTO_LAUNCH_DESTINATION_SEED_ROWS: readonly AutoLaunchDestinationSeedRow[] =
	AUTO_LAUNCH_DESTINATION_SEED_MODULES.flatMap((module) => module.destinations);

export const AUTO_LAUNCH_DESTINATION_SEED_PROVIDER_SLUGS: readonly string[] =
	AUTO_LAUNCH_DESTINATION_SEED_ROWS.map((row) => row.providerSlug);

/** SQL splice markers for modules with `generationMode: 'composite'` (hand-written prelude + generated destinations). */
export const AUTO_LAUNCH_DESTINATION_SEEDS_GENERATED_MARKER_START =
	'-- GENERATED:auto_launch_destinations — pnpm sync:auto-launch-destinations';

export const AUTO_LAUNCH_DESTINATION_SEEDS_GENERATED_MARKER_END =
	'-- END GENERATED:auto_launch_destinations';