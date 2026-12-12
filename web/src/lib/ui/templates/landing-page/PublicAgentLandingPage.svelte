<script lang="ts">
	import type { PublicAgentHostLandingPageViewModel } from '$lib/content/constants/agents';
	import type { PublicAgentChannelHubLinkViewModel } from '$lib/content/constants/agents/channels';
	import type { PublicOpportunitiesPreviewVm } from '$lib/opportunities/server/loadAgentOpportunitiesPreview.server';

	import {
		GROK_BOT_CORE_MESSAGING_CHANNELS,
		GROK_BOT_EXTENSION_MESSAGING_CHANNELS
	} from '$data/grok-bot-messaging-channels';
	import {
		DOTS_CORE_MESSAGING_CHANNELS,
		DOTS_EXTENSION_MESSAGING_CHANNELS
	} from '$data/dots-messaging-channels';
	import {
		META_MUSE_CORE_MESSAGING_CHANNELS,
		META_MUSE_EXTENSION_MESSAGING_CHANNELS
	} from '$data/meta-muse-messaging-channels';
	import {
		MANUS_CORE_MESSAGING_CHANNELS,
		MANUS_EXTENSION_MESSAGING_CHANNELS
	} from '$data/manus-messaging-channels';
	import {
		CUE_CORE_MESSAGING_CHANNELS,
		CUE_EXTENSION_MESSAGING_CHANNELS
	} from '$data/cue-messaging-channels';
	import {
		GEMINI_CORE_MESSAGING_CHANNELS,
		GEMINI_EXTENSION_MESSAGING_CHANNELS
	} from '$data/gemini-messaging-channels';
	import {
		CLAUDE_DUET_CORE_MESSAGING_CHANNELS,
		CLAUDE_DUET_EXTENSION_MESSAGING_CHANNELS
	} from '$data/claude-duet-messaging-channels';
	import {
		THINKRAIL_CORE_MESSAGING_CHANNELS,
		THINKRAIL_EXTENSION_MESSAGING_CHANNELS
	} from '$data/thinkrail-messaging-channels';
	import {
		HERMES_CORE_MESSAGING_CHANNELS,
		HERMES_EXTENSION_MESSAGING_CHANNELS
	} from '$data/hermes-messaging-channels';
	import {
		OPENCLAW_CORE_MESSAGING_CHANNELS,
		OPENCLAW_EXTENSION_MESSAGING_CHANNELS
	} from '$data/openclaw-messaging-channels';
	import {
		RAKAZO_CORE_MESSAGING_CHANNELS,
		RAKAZO_EXTENSION_MESSAGING_CHANNELS
	} from '$data/rakazo-messaging-channels';
	import {
		OPENBOT_CORE_MESSAGING_CHANNELS,
		OPENBOT_EXTENSION_MESSAGING_CHANNELS
	} from '$data/openbot-messaging-channels';
	import {
		MAUSBOT_CORE_MESSAGING_CHANNELS,
		MAUSBOT_EXTENSION_MESSAGING_CHANNELS
	} from '$data/mausbot-messaging-channels';
	import {
		TUCANO_CORE_MESSAGING_CHANNELS,
		TUCANO_EXTENSION_MESSAGING_CHANNELS
	} from '$data/tucano-messaging-channels';
	import {
		CODYNC_CORE_MESSAGING_CHANNELS,
		CODYNC_EXTENSION_MESSAGING_CHANNELS
	} from '$data/codync-messaging-channels';

	import { page } from '$app/state';
	import { getRootPathSignup } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { route } from '$lib/utils/path';
	import { PUBLIC_LANDING_GETTING_STARTED_GUIDE_CTA } from '$lib/content/constants/landing/hero-copy';
	import { getPublicAgentSetupStepsFooter } from '$lib/content/constants/landing/setup-steps-footer';
	import { landingHeroTheme } from '$lib/ui/templates/landing-page/landingHeroTheme';
	import {
		CENTERED_DARK_CTA_BANNER_DESCRIPTION,
		CENTERED_DARK_CTA_BANNER_TITLE,
		PUBLIC_BANNER_CTA_TEXT,
		PUBLIC_DOCS_BANNER_CTA_TEXT,
		accentSplitDocsCtaBannerDescription,
		accentSplitDocsCtaBannerTitle
	} from '$lib/config/constants/config';

	import FeaturesOrdered from '$lib/ui/templates/FeaturesOrdered.svelte';
	import PublicLandingWorkflowSection from '$lib/ui/templates/landing-page/PublicLandingWorkflowSection.svelte';
	import PublicOpportunitiesPreviewGrid from '$lib/ui/templates/opportunities-preview/PublicOpportunitiesPreviewGrid.svelte';
	import FeatureSimpleCard from '$lib/ui/templates/feature-grid/FeatureSimpleCard.svelte';
	import SimpleCardGrid from '$lib/ui/templates/feature-grid/SimpleCardGrid.svelte';
	import WhoIsFor from '$lib/ui/templates/WhoIsFor.svelte';
	import PublicFaq from '$lib/ui/templates/faq/PublicFaq.svelte';
	import PublicAgentFeatureSection from '$lib/ui/templates/landing-page/PublicAgentFeatureSection.svelte';
	import { isPublicDirectoryChannelSlug } from '$lib/content/constants/channels';
	import { isPublicBrowserExtensionHeroChannelSlug } from '$lib/content/constants/landing/browser-extension-chrome-cta';
	import PublicAgentHero from '$lib/ui/templates/landing-page/PublicAgentHero.svelte';
	import PublicComingSoonIntegrationPage from '$lib/ui/templates/landing-page/PublicComingSoonIntegrationPage.svelte';
	import AccentSplitCtaBanner from '$lib/ui/templates/banners/AccentSplitCtaBanner.svelte';
	import CenteredDarkCtaBanner from '$lib/ui/templates/banners/CenteredDarkCtaBanner.svelte';
	import WithWithout from '$lib/ui/templates/WithWithout.svelte';
	import CliCommandReference from '$lib/ui/templates/CliCommandReference.svelte';
	import PublicChannelSiblingGrid from '$lib/ui/templates/landing-page/PublicChannelSiblingGrid.svelte';
	import PublicAgentIntegrationsSiblingGrid from '$lib/ui/templates/landing-page/PublicAgentIntegrationsSiblingGrid.svelte';

	type Props = {
		agentVm: PublicAgentHostLandingPageViewModel;
		opportunitiesPreviewVm: PublicOpportunitiesPreviewVm | null;
		heroCtaText: string;
		featureCtaText: string;
		secondaryCtaHref: string;
		channelLinksVm?: PublicAgentChannelHubLinkViewModel[];
		activeChannelSlug?: string | null;
		activeChannelLabel?: string | null;
		isChannelComingSoon?: boolean;
		comingSoonPlatformLabel?: string;
	};

	let {
		agentVm,
		opportunitiesPreviewVm,
		heroCtaText,
		featureCtaText,
		secondaryCtaHref,
		channelLinksVm = [],
		activeChannelSlug = null,
		activeChannelLabel = null,
		isChannelComingSoon = false,
		comingSoonPlatformLabel = ''
	}: Props = $props();

	const resolvedSecondaryCtaHref = $derived(
		hostedMarketingHref(secondaryCtaHref, page.url.origin)
	);

	// /sign-up
	const rootPathSignUp = getRootPathSignup();
	const signUpPath = route(rootPathSignUp);

	let accentBannerTitle = $derived(accentSplitDocsCtaBannerTitle(agentVm.agentLabel));
	let accentBannerDescription = $derived(accentSplitDocsCtaBannerDescription(agentVm.agentLabel));

	const showDirectoryLaunchSkill = $derived(
		Boolean(activeChannelSlug && isPublicDirectoryChannelSlug(activeChannelSlug))
	);

	const showExtensionChromeCta = $derived(
		Boolean(activeChannelSlug && isPublicBrowserExtensionHeroChannelSlug(activeChannelSlug))
	);

	const messagingChannelsByHostSlug = {
		openclaw: {
			core: OPENCLAW_CORE_MESSAGING_CHANNELS,
			extension: OPENCLAW_EXTENSION_MESSAGING_CHANNELS
		},
		hermes: {
			core: HERMES_CORE_MESSAGING_CHANNELS,
			extension: HERMES_EXTENSION_MESSAGING_CHANNELS
		},
		'grok-bot': {
			core: GROK_BOT_CORE_MESSAGING_CHANNELS,
			extension: GROK_BOT_EXTENSION_MESSAGING_CHANNELS
		},
		dots: {
			core: DOTS_CORE_MESSAGING_CHANNELS,
			extension: DOTS_EXTENSION_MESSAGING_CHANNELS
		},
		thinkrail: {
			core: THINKRAIL_CORE_MESSAGING_CHANNELS,
			extension: THINKRAIL_EXTENSION_MESSAGING_CHANNELS
		},
		'meta-muse': {
			core: META_MUSE_CORE_MESSAGING_CHANNELS,
			extension: META_MUSE_EXTENSION_MESSAGING_CHANNELS
		},
		manus: {
			core: MANUS_CORE_MESSAGING_CHANNELS,
			extension: MANUS_EXTENSION_MESSAGING_CHANNELS
		},
		cue: {
			core: CUE_CORE_MESSAGING_CHANNELS,
			extension: CUE_EXTENSION_MESSAGING_CHANNELS
		},
		gemini: {
			core: GEMINI_CORE_MESSAGING_CHANNELS,
			extension: GEMINI_EXTENSION_MESSAGING_CHANNELS
		},
		'claude-duet': {
			core: CLAUDE_DUET_CORE_MESSAGING_CHANNELS,
			extension: CLAUDE_DUET_EXTENSION_MESSAGING_CHANNELS
		},
		rakazo: {
			core: RAKAZO_CORE_MESSAGING_CHANNELS,
			extension: RAKAZO_EXTENSION_MESSAGING_CHANNELS
		},
		openbot: {
			core: OPENBOT_CORE_MESSAGING_CHANNELS,
			extension: OPENBOT_EXTENSION_MESSAGING_CHANNELS
		},
		mausbot: {
			core: MAUSBOT_CORE_MESSAGING_CHANNELS,
			extension: MAUSBOT_EXTENSION_MESSAGING_CHANNELS
		},
		tucano: {
			core: TUCANO_CORE_MESSAGING_CHANNELS,
			extension: TUCANO_EXTENSION_MESSAGING_CHANNELS
		},
		codync: {
			core: CODYNC_CORE_MESSAGING_CHANNELS,
			extension: CODYNC_EXTENSION_MESSAGING_CHANNELS
		}
	} as const;

	const coreMessagingChannels = $derived(
		messagingChannelsByHostSlug[agentVm.slug as keyof typeof messagingChannelsByHostSlug]?.core ??
			[]
	);
	const extensionMessagingChannels = $derived(
		messagingChannelsByHostSlug[agentVm.slug as keyof typeof messagingChannelsByHostSlug]
			?.extension ?? []
	);

	const telegramAgentBranding = $derived({
		agentIcon: agentVm.icon,
		agentLabel: agentVm.telegramBotLabel ?? agentVm.agentLabel
	});

	const setupStepsFooter = $derived(getPublicAgentSetupStepsFooter(agentVm.docsPath));
	const setupStepsFooterHref = $derived(
		hostedMarketingHref(setupStepsFooter.footerLinkHref, page.url.origin)
	);
</script>

{#if isChannelComingSoon && comingSoonPlatformLabel && agentVm.heroSecondaryIcon}
	<PublicComingSoonIntegrationPage
		heroOnly
		platformLabel={comingSoonPlatformLabel}
		icon={agentVm.heroSecondaryIcon}
		agentLabel={agentVm.agentLabel}
		agentSlug={agentVm.slug}
		agentsBreadcrumbVariant="agent-host"
	/>
{:else}
	<PublicAgentHero
		{agentVm}
		heroTheme={landingHeroTheme}
		ctaText={heroCtaText}
		ctaHref={resolvedSecondaryCtaHref}
		docsCtaText={PUBLIC_LANDING_GETTING_STARTED_GUIDE_CTA}
		docsCtaHref={agentVm.docsPath}
		channelLabel={activeChannelLabel}
		{showDirectoryLaunchSkill}
		{showExtensionChromeCta}
	/>
{/if}

{#if agentVm.workflowSection}
	<PublicLandingWorkflowSection
		section={agentVm.workflowSection}
		ctaText={featureCtaText}
		ctaHref={resolvedSecondaryCtaHref}
		{telegramAgentBranding}
	/>
{/if}

<WhoIsFor
	heroTheme={landingHeroTheme}
	landingSubtitle={agentVm.audienceSubtitle}
	landingTitle={agentVm.audienceTitle}
	cards={agentVm.audienceCards}
/>

{#if agentVm.setupSteps.length > 0}
	<FeaturesOrdered
		steps={agentVm.setupSteps}
		heroTheme={landingHeroTheme}
		sectionSubtitle={agentVm.setupStepsSubtitle}
		sectionTitle={agentVm.setupStepsTitle}
		footerPrompt={setupStepsFooter.footerPrompt}
		footerLinkLabel={setupStepsFooter.footerLinkLabel}
		footerLinkHref={setupStepsFooterHref}
		{telegramAgentBranding}
	/>
{/if}


{#each agentVm.featureSections as section, index (index)}
	<PublicAgentFeatureSection
		{section}
		{index}
		ctaText={featureCtaText}
		ctaHref={resolvedSecondaryCtaHref}
		{telegramAgentBranding}
		activeChannelSlug={activeChannelSlug}
	/>
{/each}

{#if opportunitiesPreviewVm}
	<PublicOpportunitiesPreviewGrid
		heroTheme={landingHeroTheme}
		previewVm={opportunitiesPreviewVm}
	/>
{/if}

{#if agentVm.comparisonSection}
	<WithWithout
		heroTheme={landingHeroTheme}
		landingSubtitle={agentVm.comparisonSection.subtitle}
		landingTitle={agentVm.comparisonSection.title}
		landingDescription={agentVm.comparisonSection.description}
		withoutTitle={agentVm.comparisonSection.withoutTitle}
		withTitle={agentVm.comparisonSection.withTitle}
		points={agentVm.comparisonSection.points}
	/>
{/if}

{#if agentVm.commandReferenceSection}
	<CliCommandReference
		heroTheme={landingHeroTheme}
		landingSubtitle={agentVm.commandReferenceSection.subtitle}
		landingTitle={agentVm.commandReferenceSection.title}
		landingDescription={agentVm.commandReferenceSection.description}
		commands={agentVm.commandReferenceSection.commands ?? []}
	/>
{/if}

{#if agentVm.supportedChannelsSection}
	<SimpleCardGrid
		heroTheme={landingHeroTheme}
		headingId="agent-supported-channels-heading"
		title={agentVm.supportedChannelsSection.title}
		description={agentVm.supportedChannelsSection.description}
		subtitle={agentVm.supportedChannelsSection.subtitle}
		extensionLabel={agentVm.supportedChannelsSection.extensionLabel}
		items={coreMessagingChannels}
		extensionItems={extensionMessagingChannels}
		getItemKey={(item) => item.id}
	>
		{#snippet card(item, context)}
			<FeatureSimpleCard
				{item}
				pattern={context.pattern}
				patternComponent={context.patternComponent}
				patternClass={context.patternClass}
				compact={context.index >= coreMessagingChannels.length}
			/>
		{/snippet}
	</SimpleCardGrid>
{/if}

{#if channelLinksVm.length > 0}
	<PublicChannelSiblingGrid
		channelsVm={channelLinksVm}
		{activeChannelSlug}
		activePlatformLabel={comingSoonPlatformLabel}
		agentLabel={agentVm.agentLabel}
		hostSlug={agentVm.slug}
	/>
{/if}

<PublicAgentIntegrationsSiblingGrid
	agentLabel={agentVm.agentLabel}
	activeAgentSlug={agentVm.slug}
	channelSlug={activeChannelSlug}
/>

<div class="container mx-auto px-4">
	<PublicFaq
		heroTheme={landingHeroTheme}
		faqSubtitle={agentVm.faqSubtitle}
		faqTitle={agentVm.faqTitle}
		faqDescription={agentVm.faqDescription}
		faqItems={agentVm.faqItems}
		sectionClass="py-16 sm:py-20"
	/>

	<AccentSplitCtaBanner
		title={accentBannerTitle}
		description={accentBannerDescription}
		ctaText={PUBLIC_DOCS_BANNER_CTA_TEXT}
		ctaHref={agentVm.docsPath}
	/>

	<CenteredDarkCtaBanner
		title={CENTERED_DARK_CTA_BANNER_TITLE}
		description={CENTERED_DARK_CTA_BANNER_DESCRIPTION}
		ctaText={PUBLIC_BANNER_CTA_TEXT}
		ctaHref={signUpPath}
		sectionClass="pb-16 sm:pb-20"
	/>
</div>
