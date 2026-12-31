<script lang="ts">
	import type { PageData } from './$types';

	import { page } from '$app/state';
	import { generalFeedbackPresenter } from '$lib/feedbacks';

	import { getRootPathPublicDocs } from '$lib/area-public/constants/getRootPathPublicDocs';
	import { getRootPathPublicRoadmap } from '$lib/area-public/constants/getRootPathPublicRoadmap';
	import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
	import {
		getOrganizationWebProfileUrl,
		ORGANIZATION_WEB_PROFILES
	} from '$lib/config/constants/organizationWebProfiles';
	import { resolveExternalLinkPolicy } from '$lib/utils/externalLinkRel';
	import { route } from '$lib/utils/path';

	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import FeedbackDialog from '$lib/ui/components/feedback/FeedbackDialog.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import SocialFollowBar from '$lib/ui/social/SocialFollowBar.svelte';
	import PublicLandingHeroStatBadges from '$lib/ui/templates/landing-page/PublicLandingHeroStatBadges.svelte';
	import PublicHeroTitle from '$lib/ui/templates/titles/PublicHeroTitle.svelte';

	// /roadmap
	const rootPathPublicRoadmap = getRootPathPublicRoadmap();
	const publicRoadmapPath = route(rootPathPublicRoadmap);
	// /docs/help
	const rootPathPublicDocs = getRootPathPublicDocs();
	const publicDocsHelpPath = route(`${rootPathPublicDocs}/help`);

	type Props = { data: PageData };

	let { data }: Props = $props();

	let isLoggedIn = $derived(data.isLoggedIn);
	let schemaData = $derived(data.schemaData);
	let companyName = $derived(data.companyName || CONFIG_SCHEMA_COMPANY.NAME.default);
	let aboutIntro = $derived(data.aboutIntro);
	let aboutStatBadges = $derived(data.aboutStatBadges);
	let heroTitle = $derived(`About ${companyName}`);
	let supportEmail = $derived(
		String(data.supportEmail || CONFIG_SCHEMA_COMPANY.SUPPORT_EMAIL.default)
	);
	let supportPhone = $derived(String(data.supportPhone || '').trim());
	let companyAddress = $derived(String(data.companyAddress || '').trim());

	let feedbackStatus = $derived(generalFeedbackPresenter.status);
	let feedbackToastMessage = $derived(generalFeedbackPresenter.toastMessage);
	/** Page URL where the user is sending feedback from (sent to API). */
	let feedbackPageUrl = $derived(page.url.href);

	async function handleCreateFeedback(
		feedbackType: 'propose' | 'report' | 'feedback',
		url: string,
		description: string,
		email: string,
		includeTechnicalDetails: boolean
	) {
		return generalFeedbackPresenter.createFeedback(feedbackType, url, description, email, {
			includeTechnicalDetails
		});
	}

	function handleResetFeedback() {
		generalFeedbackPresenter.reset();
	}
</script>

<JsonLdHead schemaData={schemaData} />

<section class="px-4 py-8 md:py-12">
	<header class="container mx-auto max-w-4xl space-y-6 px-4 text-center">
		<PublicHeroTitle
			title={heroTitle}
			headingId="about-page-heading"
			class="text-base-content sm:text-4xl lg:text-5xl"
		/>
		<p
			class="mx-auto max-w-3xl text-base font-medium leading-relaxed text-pretty text-base-content/70 sm:text-lg"
		>
			{aboutIntro}
		</p>
	</header>

	<PublicLandingHeroStatBadges
		badges={aboutStatBadges}
		includeJsonLd={false}
		ariaLabel="OpenQuok at a glance"
		class="mt-4"
	/>

	<div class="container mx-auto mt-10 max-w-3xl space-y-2 px-4 text-center text-secondary">
		<p>
			See what we are planning, building, and shipping on our
			<InternalLink href={publicRoadmapPath} class="underline hover:text-base-content">
				roadmap
			</InternalLink>.
		</p>

		<div class="space-y-2">
			<p>
				Product help and support are in our
				<InternalLink href={publicDocsHelpPath} class="underline hover:text-base-content">
					Help documentation
				</InternalLink>.
			</p>
			<p>
				Contact us at
				<a
					class="underline hover:text-base-content"
					href={'mailto:' + supportEmail}
					target="_blank"
					rel="noreferrer"
				>{supportEmail}</a>
			</p>
			{#if supportPhone}
				<p>
					Phone:
					<a class="underline hover:text-base-content" href="tel:{supportPhone.replace(/\s+/g, '')}"
						>{supportPhone}</a
					>
				</p>
			{/if}
			{#if companyAddress}
				<p class="whitespace-pre-line">
					{companyAddress}
				</p>
			{/if}
		</div>

		<div class="flex flex-col items-center gap-3 pt-4">
			<p>Follow us</p>
			<SocialFollowBar
				direction="horizontal"
				size="sm"
				class="text-sm text-base-content/80 hover:text-base-content"
			/>
		</div>

		<div class="flex flex-col items-center gap-3 pt-4">
			<p>Please leave us a review at</p>
			<div
				class="flex flex-row flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-base-content/80"
				aria-label="Review sites"
			>
				{#each ORGANIZATION_WEB_PROFILES as profile (profile.id)}
					{@const href = getOrganizationWebProfileUrl(profile)}
					{@const policy = href ? resolveExternalLinkPolicy(href) : null}
					{#if href && policy}
						<ExternalLink
							{href}
							ariaLabel={`${profile.label} listing for ${companyName}`}
							trusted={policy.trusted}
							follow={policy.follow}
							class="underline hover:text-base-content"
						>
							{profile.label}
						</ExternalLink>
					{/if}
				{/each}
			</div>
		</div>
	</div>

	<FeedbackDialog
		status={feedbackStatus}
		feedbackType="feedback"
		fixed={true}
		isLoggedIn={isLoggedIn}
		showIncludeTechnicalDetails={isLoggedIn}
		includeTechnicalDetailsDefault={isLoggedIn}
		toastMessage={feedbackToastMessage}
		feedbackTitle="Give us feedback"
		feedbackDescription="What would you like to see improved?"
		ModalSuccessMessage="Thank you for your feedback! We will review it and get back to you soon."
		url={feedbackPageUrl}
		handleCreateFeedback={handleCreateFeedback}
		handleReset={handleResetFeedback}
	/>
</section>