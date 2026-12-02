import { icons } from '$data/icons';

import { buildDirectoryChannelFeatureSections } from '$lib/content/constants/channels/catalog/directory-platforms/directoryChannelFeatureSections';
import {
	buildDirectoryChannelHeroDescription,
	buildDirectoryChannelHeroTitle,
	buildDirectoryChannelWhoIsFor
} from '$lib/content/constants/channels/catalog/directory-platforms/directoryChannelLandingShared';
import { buildDirectoryChannelProcessSection } from '$lib/content/constants/channels/catalog/directory-platforms/directoryChannelProcessSection';
import type { PublicChannelLandingPageViewModel } from '$lib/content/constants/channels/catalog/types';
import {
	buildChannelProgrammaticDirectoryLaunchFaqDescription,
	buildChannelProgrammaticDirectoryLaunchFaqTitle,
	faqHrefDocs,
	faqLink,
	faqLinkChromeWebStore,
	publicFaqHref
} from '$lib/content/utils/publicFaqLinks';

const RANDOMSAAS_DOCS_PATH = '/docs/directory-integration/randomsaas';

export const randomsaasDirectoryChannel = {
	slug: 'randomsaas',
	platformId: 'randomsaas',
	platformLabel: 'Random SaaS',
	icon: icons.RandomSaaS.name,
	channelKind: 'directory',
	buildBacklinksSiteSlug: 'randomsaas',
	heroTitle: buildDirectoryChannelHeroTitle('Random SaaS'),
	heroDescription: buildDirectoryChannelHeroDescription('Random SaaS', 'randomsaas.com'),
	metaTitle: 'Random SaaS Listing — SaaS Directory & Product Launch',
	metaDescription:
		'List your SaaS on Random SaaS with OpenQuok. Autofill submit after sign-in, track free vs Premium launches, and publish on randomsaas.com yourself.',
	hubDescription:
		'Autofill Random SaaS free listing and Premium launch from your business profile. You submit on randomsaas.com.',
	keywords: [
		'Random SaaS',
		'SaaS directory',
		'product launch platform',
		'randomsaas.com',
		'dofollow backlink',
		'OpenQuok directory launch'
	],
	featureSections: buildDirectoryChannelFeatureSections({
		platformLabel: 'Random SaaS',
		siteHost: 'randomsaas.com',
		discoveryFieldsLabel: 'Random SaaS product category',
		autofillDescription:
			'Pick free listing or Premium launch. The extension opens randomsaas.com/submit with your profile after you sign in. Edit fields, then choose your plan on Random SaaS — and reuse the same profile on other directories you choose.'
	}),
	processSection: buildDirectoryChannelProcessSection({
		channelSlug: 'randomsaas',
		platformLabel: 'Random SaaS',
		siteHost: 'randomsaas.com',
		safariMockContentId: 'directory-site-randomsaas',
		buildBacklinksSiteSlug: 'randomsaas',
		siteRulesStepContent:
			'Random SaaS offers a free queue (typically 30 days or longer) with a nofollow website link, or Premium for $19 one-time with a permanent dofollow link and faster go-live (~12 hours). Skim https://randomsaas.com/pricing before you launch from My Products — OpenQuok autofills submit, you publish on the site.',
		launchOpportunityStepContent:
			'Free listing can start from pricing after submit setup; Premium stays on submit through checkout. Magic link or Google sign-in, plan choice, and payment stay manual on Random SaaS. Confirm rel on your live randomsaas.com/… page after publish.'
	}),
	...buildDirectoryChannelWhoIsFor('Random SaaS'),
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'Random SaaS directory launch and extension autofill',
	faqDescription:
		'Free listing vs Premium launch, profile fields, extension handoff, dofollow links, and submission tracking — how OpenQuok supports Random SaaS today.',
	faqItems: [
		{
			title: 'Does OpenQuok submit to Random SaaS for me?',
			description:
				`No. OpenQuok autofills the Random SaaS product submit form from your business profile after you sign in. You review the page and submit on randomsaas.com. See ${faqLink(RANDOMSAAS_DOCS_PATH, 'Random SaaS directory integration')} and ${faqLink(faqHrefDocs('directory-submission'), 'directory submission')}.`
		},
		{
			title: 'What do I need before I launch on Random SaaS?',
			description:
				`${faqLink(publicFaqHref.signUp, 'Sign up for free')}, install the OpenQuok browser extension from ${faqLinkChromeWebStore()} (${faqLink(faqHrefDocs('installation/chrome-extension'), 'install guide')} or ${faqLink(publicFaqHref.browserExtensionLanding, 'product overview')}), and create a product in My Products. Sign in on Random SaaS at submit, then open Add directory launch → Random SaaS.`
		},
		{
			title: 'What is the difference between free listing and Premium launch?',
			description:
				`Free listing uses a longer review queue (typically 30 days or more) and a nofollow website CTA on published pages. Premium costs $19 one-time on https://randomsaas.com/pricing, includes a permanent dofollow link, and usually goes live within about 12 hours after checkout. OpenQuok lists each path as a separate destination. Details are in ${faqLink(RANDOMSAAS_DOCS_PATH, 'Random SaaS directory integration')}.`
		},
		{
			title: 'Are Random SaaS profile links dofollow?',
			description:
				`Premium listings get a dofollow website button per Random SaaS pricing FAQ. Free listings use nofollow on the primary website CTA. OpenQuok labels each opportunity on Build backlinks. Confirm rel on your live page after publish. See ${faqLink('/build-backlinks/randomsaas', 'Random SaaS on Build backlinks')}.`
		},
		{
			title: buildChannelProgrammaticDirectoryLaunchFaqTitle('Random SaaS directory launches'),
			description: buildChannelProgrammaticDirectoryLaunchFaqDescription({
				preparePhrase:
					'Create a product profile in your dashboard and install the OpenQuok browser extension for the randomsaas.com handoff',
				cliExamplesHref: faqHrefDocs('cli-usages/directory-launch'),
				cliExamplesLabel: 'Directory launch CLI',
				suffix:
					'Directory SEO metrics are cached — read checkedAt and manualRefreshAvailableAt in API or CLI responses.'
			})
		}
	],
	docsPath: RANDOMSAAS_DOCS_PATH,
	available: true
} satisfies PublicChannelLandingPageViewModel;