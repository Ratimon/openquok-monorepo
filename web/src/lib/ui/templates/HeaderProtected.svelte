<script lang="ts">
	import type { DockItem } from '$lib/ui/floating-dock/types';
	import type { WorkspaceCardViewModel } from '$lib/settings/GetWorkspace.presenter.svelte';

	import { page } from '$app/state';
	import { accountAreaPageHeaderPresenter } from '$lib/area-protected/AccountAreaPageHeader.presenter.svelte';
	import { getRootPathPublicDocs } from '$lib/area-public/constants/getRootPathPublicDocs';
	import { PUBLIC_NAVBAR_LINKS } from '$lib/config';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { route } from '$lib/utils/path';

	import AccountAreaPageHero from '$lib/ui/components/account/AccountAreaPageHero.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import PublicNavbar from '$lib/ui/nav-bars/PublicNavbar.svelte';
	import DockCustomSlot from '$lib/ui/floating-dock/DockCustomSlot.svelte';
	import HeaderWorkspaceSwitcher from '$lib/ui/components/workspaces/HeaderWorkspaceSwitcher.svelte';
	import FeedbackPopoverForm from '$lib/ui/components/feedback/FeedbackPopoverForm.svelte';
	import FloatingDockDesktop from '$lib/ui/floating-dock/FloatingDockDesktop.svelte';
	import ThemeSwitcher from '$lib/ui/daisyui/ThemeSwitcher.svelte';
	import * as Tooltip from '$lib/ui/tooltip';

	type Props = {
		dockItems: DockItem[];

		workspaces?: WorkspaceCardViewModel[];
		currentWorkspaceId?: string | null;
		workspacesLoading?: boolean;
		onSwitchWorkspace?: (workspaceId: string) => void;

		showEditorAreaButton?: boolean;
		editorAreaHref?: string;
		showAdminAreaButton?: boolean;
		adminAreaHref?: string;
		showSecretAdminAreaButton?: boolean;
		secretAdminAreaHref?: string;
		feedbackDescription?: string;
		feedbackOpen?: boolean;
		feedbackIsSubmitting: boolean;
		feedbackIsSuccess: boolean;
		feedbackSuccessMessage: string;
		onFeedbackSubmit: (description: string, includeTechnicalDetails: boolean) => void | Promise<void>;
	};

	let {
		dockItems,
		workspaces = [],
		currentWorkspaceId = null,
		workspacesLoading = false,
		onSwitchWorkspace,
		showEditorAreaButton = false,
		editorAreaHref = '/editor/feedback-manager',
		showAdminAreaButton = false,
		adminAreaHref = '/admin',
		showSecretAdminAreaButton = false,
		secretAdminAreaHref = '/secret-admin',
		feedbackDescription = $bindable(''),
		feedbackOpen = $bindable(false),
		feedbackIsSubmitting,
		feedbackIsSuccess,
		feedbackSuccessMessage,
		onFeedbackSubmit
	}: Props = $props();

	// /docs
	const rootPathPublicDocs = getRootPathPublicDocs();
	const publicDocsHref = $derived(
		hostedMarketingHref(route(rootPathPublicDocs), page.url.origin)
	);
</script>

<header
	class="flex shrink-0 flex-col gap-3 rounded-tl-2xl border-b border-l border-base-300 bg-base-100 px-4 py-3 md:px-6"
>
	<div class="flex min-h-10 w-full items-center justify-end gap-3">
		{#if showEditorAreaButton}
			<Button variant="ghost" size="sm" class="hidden sm:inline-flex" href={editorAreaHref}>
				Editor area
			</Button>
		{/if}
		{#if showAdminAreaButton}
			<Button variant="ghost" size="sm" class="hidden sm:inline-flex" href={adminAreaHref}>
				Admin area
			</Button>
		{/if}
		{#if showSecretAdminAreaButton}
			<Button variant="ghost" size="sm" class="hidden sm:inline-flex" href={secretAdminAreaHref}>
				Secret admin
			</Button>
		{/if}

		<HeaderWorkspaceSwitcher
			{workspaces}
			{currentWorkspaceId}
			loading={workspacesLoading}
			{onSwitchWorkspace}
		/>

		<Button variant="ghost" size="sm" class="hidden sm:inline-flex" href={publicDocsHref}>
			Docs
		</Button>

		<FloatingDockDesktop items={dockItems} class="mx-0" childrenFirst>
			{#snippet customSlots({ mouseX, containerX })}
				<DockCustomSlot {mouseX} {containerX} title="">
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props: triggerProps })}
								<span
									{...triggerProps}
									class="relative flex h-full w-full items-center justify-center"
								>
									<ThemeSwitcher variant="dock" />
								</span>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content side="top" sideOffset={8}>
							Switch theme
						</Tooltip.Content>
					</Tooltip.Root>
				</DockCustomSlot>
				<DockCustomSlot {mouseX} {containerX} title="">
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props: triggerProps })}
								<span
									{...triggerProps}
									class="relative flex h-full w-full items-center justify-center"
								>
									<FeedbackPopoverForm
										bind:description={feedbackDescription}
										bind:open={feedbackOpen}
										isSubmitting={feedbackIsSubmitting}
										isSuccess={feedbackIsSuccess}
										successMessage={feedbackSuccessMessage}
										onSubmit={onFeedbackSubmit}
									/>
								</span>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content side="top" sideOffset={8}>
							Feedback
						</Tooltip.Content>
					</Tooltip.Root>
				</DockCustomSlot>
			{/snippet}
		</FloatingDockDesktop>
	</div>

	<div class="flex w-full justify-center overflow-x-auto">
		<div class="w-full max-w-5xl">
			<PublicNavbar
				pages={PUBLIC_NAVBAR_LINKS}
				tabClass="tab tab-lg tab-lifted flex-1 text-base font-bold lg:text-lg"
				whenSelected="account-link"
				whenUnselected="account-link"
			/>
		</div>
	</div>

	{#if accountAreaPageHeaderPresenter.active}
		<div
			class="flex min-w-0 flex-col gap-3 border-t border-base-300/60 pt-3 sm:flex-row sm:items-end sm:justify-between"
		>
			<AccountAreaPageHero
				variant="header"
				title={accountAreaPageHeaderPresenter.title}
				titleStyledSegments={accountAreaPageHeaderPresenter.titleStyledSegments}
				currentPageLabel={accountAreaPageHeaderPresenter.currentPageLabel}
				intermediateBreadcrumbs={accountAreaPageHeaderPresenter.intermediateBreadcrumbs}
				linkHome={accountAreaPageHeaderPresenter.linkHome}
				headingId={accountAreaPageHeaderPresenter.headingId}
				descriptionText={accountAreaPageHeaderPresenter.description}
				class="min-w-0 flex-1"
			/>
			{#if accountAreaPageHeaderPresenter.actionLabel && accountAreaPageHeaderPresenter.onAction}
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="shrink-0 self-start sm:self-auto"
					onclick={accountAreaPageHeaderPresenter.onAction}
				>
					{accountAreaPageHeaderPresenter.actionLabel}
				</Button>
			{/if}
		</div>
	{/if}
</header>
