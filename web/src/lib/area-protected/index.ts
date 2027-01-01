export {
	getRootPathAccount,
	getRootPathCalendar,
	getRootPathAnalytics,
	getRootPathMedia,
	getRootPathPlugs,
	getRootPathProducts,
	getRootPathTemplates,
	getRootPathSavedHub,
	getRootPathBuildingBlockEditor,
	getRootPathPlaybookEditor,
	getRootPathNewListing,
	getAccountSavedHubPath,
	getAccountNewBuildingBlockPath,
	getAccountNewPlaybookPath,
	getAccountPlaybookEditorPath,
	getAccountBuildingBlockEditorPath
} from '$lib/area-protected/getRootPathProtectedArea';
import { ProtectedSettingsPagePresenter, UpdateProfileStatus, WorkspaceSettingsStatus } from './ProtectedSettingsPage.presenter.svelte';
import { ProtectedLayoutPagePresenter } from '$lib/area-protected/ProtectedLayoutPage.presenter.svelte';
import { ProtectedHomePagePresenter } from '$lib/area-protected/ProtectedHomePage.presenter.svelte';
import { GetHomeWorkspacesPresenter } from '$lib/area-protected/GetHomeWorkspaces.presenter.svelte';
import { ProtectedCalendarPagePresenter } from '$lib/area-protected/ProtectedCalendarPage.presenter.svelte';
import { ProtectedMediaPagePresenter } from '$lib/area-protected/ProtectedMediaPage.presenter.svelte';
import { ProtectedAnalyticsPagePresenter } from '$lib/area-protected/ProtectedAnalyticsPage.presenter.svelte';
import { ProtectedPlugsPagePresenter } from '$lib/area-protected/ProtectedPlugsPage.presenter.svelte';
import { ProtectedTemplatesPagePresenter } from '$lib/area-protected/ProtectedTemplatesPage.presenter.svelte';
import { ProtectedAccountProductsPagePresenter } from '$lib/area-protected/ProtectedAccountProductsPage.presenter.svelte';
import { ProtectedAccountProductCoreDetailsPagePresenter } from '$lib/area-protected/ProtectedAccountProductCoreDetailsPage.presenter.svelte';
import { ProtectedAccountProductOverviewPagePresenter } from '$lib/area-protected/ProtectedAccountProductOverviewPage.presenter.svelte';
import { ProtectedAccountProductAddPostPagePresenter } from '$lib/area-protected/ProtectedAccountProductAddPostPage.presenter.svelte';
import { ProtectedAccountProductLayoutPagePresenter } from '$lib/area-protected/ProtectedAccountProductLayoutPage.presenter.svelte';
import { ProtectedAccountProductHistoryPagePresenter } from '$lib/area-protected/ProtectedAccountProductHistoryPage.presenter.svelte';
import { ProtectedAccountProductFaqPagePresenter } from '$lib/area-protected/ProtectedAccountProductFaqPage.presenter.svelte';
import { ProtectedPayloadWizardPagePresenter } from '$lib/area-protected/ProtectedPayloadWizardPage.presenter.svelte';
import { ProtectedBillingPagePresenter } from '$lib/area-protected/ProtectedBillingPage.presenter.svelte';
import { ProtectedAccountBuildingBlocksPagePresenter } from '$lib/area-protected/ProtectedAccountBuildingBlocksPage.presenter.svelte';
import { UserListingEditorPagePresenter } from '$lib/area-protected/UserListingEditorPage.presenter.svelte';
import { UserListingsManagerPagePresenter } from '$lib/area-protected/UserListingsManagerPage.presenter.svelte';
import { launchShowcaseOwnerPresenter, launchShowcaseRepository } from '$lib/launch-showcase/index';
import { HumanizePresenter } from '$lib/ai-humanize';
import { SummarizerPresenter } from '$lib/ai-summarizer';
import { WriterPresenter } from '$lib/ai-writer';
import { billingPresenter, protectedAppBillingPresenter, getBillingPresenter } from '$lib/billing';
import { extensionsHubPresenter, extensionsHubRepository } from '$lib/extensions-hub';
import { GenerateMediaModalPresenter } from '$lib/canvas';
import { editorAccountSettingsPresenter } from '$lib/account';
import { integrationsRepository } from '$lib/integrations';
import { getMediaPresenter, mediaRepository } from '$lib/medias';
import { CreateSocialPostPresenter } from '$lib/posts/CreateSocialPost.presenter.svelte';
import { PostKanbanBoardPresenter } from '$lib/posts/PostKanbanBoard.presenter.svelte';
import { getScheduledPostsPresenter, postsRepository } from '$lib/posts';
import { SchedulerPresenter } from '$lib/posts/Scheduler.presenter.svelte';
import { getNotificationPresenter, notificationRepository } from '$lib/notifications';
import { getSignaturesPresenter, signaturesRepository } from '$lib/signatures';
import { getSetPresenter, upsertSetPresenter } from '$lib/sets';
import { SetGridTablePresenter } from '$lib/sets/SetGridTable.presenter.svelte';
import {
	settingsRepository,
	workspaceSettingsPresenter,
	approvedAppsSettingsPresenter
} from '$lib/settings';
import { DevelopersSettingsPresenter } from '$lib/settings/DevelopersSettings.presenter.svelte';
import { authenticationRepository } from '$lib/user-auth/index';
import { SignaturesPresenter } from '$lib/signatures/Signature.presenter.svelte';
import { getAnalyticsPresenter } from '$lib/platform-analytics';
import { getPlugPresenter, upsertGlobalPlugPresenter, plugRepository } from '$lib/plugs';
import { PlugGridTablePresenter } from '$lib/plugs/PlugGridTable.presenter.svelte';
import { PlugGridFilterBuilderPresenter } from '$lib/plugs/PlugGridFilterBuilder.presenter.svelte';
import { SetGridFilterBuilderPresenter } from '$lib/sets/SetGridFilterBuilder.presenter.svelte';
import {
	HomeChannelsGridFilterBuilderPresenter,
	HomeChannelsGridTablePresenter,
	getChannelPresenter
} from '$lib/channels';
import { AutoLaunchProductsPresenter, autoLaunchRepository } from '$lib/auto-launch';
import { directorySeoRepository, getDirectorySeoPresenter } from '$lib/directory-seo';

const developersSettingsPresenter = new DevelopersSettingsPresenter(settingsRepository, workspaceSettingsPresenter);

const protectedSettingsPagePresenter = new ProtectedSettingsPagePresenter(
	editorAccountSettingsPresenter,
	workspaceSettingsPresenter,
	developersSettingsPresenter,
	approvedAppsSettingsPresenter,
	authenticationRepository
);

const protectedLayoutPagePresenter = new ProtectedLayoutPagePresenter(
	notificationRepository,
	workspaceSettingsPresenter,
	getNotificationPresenter
);

const protectedMediaPagePresenter = new ProtectedMediaPagePresenter(
	mediaRepository,
	workspaceSettingsPresenter,
	getMediaPresenter
);

/** Settings: stateful presenter (items/status/toasts). */
const signatureSettingPresenter = new SignaturesPresenter(signaturesRepository, getSignaturesPresenter);

/** Design / background surface for the social post composer (see {@link CreateSocialPostPresenter}). */
const composerMediaModalPresenter = new GenerateMediaModalPresenter(mediaRepository);

/** On-device AI Writer for the social post composer (see {@link CreateSocialPostPresenter}). */
const composerWriterPresenter = new WriterPresenter();

/** On-device AI Summarizer for the social post composer (see {@link CreateSocialPostPresenter}). */
const composerSummarizerPresenter = new SummarizerPresenter();

/** On-device Humanize (Sound more human) for the social post composer (see {@link CreateSocialPostPresenter}). */
const composerHumanizePresenter = new HumanizePresenter();

/** Same canvas stack for the account media library page. */
const mediaLibraryMediaModalPresenter = new GenerateMediaModalPresenter(mediaRepository);

/** Account calendar / Schedule‑X (see {@link SchedulerPresenter}). */
const schedulerPresenter = new SchedulerPresenter(postsRepository, getScheduledPostsPresenter);

/** Shared create-post composer (posts repository + composer media modal + AI Writer / Summarizer / Humanize). */
const createSocialPostPresenter = new CreateSocialPostPresenter(
	postsRepository,
	composerMediaModalPresenter,
	composerWriterPresenter,
	composerSummarizerPresenter,
	composerHumanizePresenter,
	getSignaturesPresenter,
	getScheduledPostsPresenter,
	upsertSetPresenter,
	schedulerPresenter
);

const homeChannelsGridTable = new HomeChannelsGridTablePresenter();
const homeChannelsGridFilterBuilder = new HomeChannelsGridFilterBuilderPresenter();

const postKanbanBoardPresenter = new PostKanbanBoardPresenter(
	postsRepository,
	getScheduledPostsPresenter,
	schedulerPresenter
);

const getHomeWorkspacesPresenter = new GetHomeWorkspacesPresenter();

const autoLaunchProductsPresenter = new AutoLaunchProductsPresenter(
	autoLaunchRepository,
	workspaceSettingsPresenter
);

const protectedHomePagePresenter = new ProtectedHomePagePresenter(
	integrationsRepository,
	settingsRepository,
	workspaceSettingsPresenter,
	autoLaunchProductsPresenter,
	createSocialPostPresenter,
	postKanbanBoardPresenter,
	homeChannelsGridTable,
	homeChannelsGridFilterBuilder,
	getChannelPresenter,
	getHomeWorkspacesPresenter
);

const protectedCalendarPagePresenter = new ProtectedCalendarPagePresenter(
	protectedHomePagePresenter,
	workspaceSettingsPresenter,
	schedulerPresenter,
	createSocialPostPresenter,
	getAnalyticsPresenter,
	postsRepository
);

const protectedAnalyticsPagePresenter = new ProtectedAnalyticsPagePresenter(
	protectedHomePagePresenter,
	workspaceSettingsPresenter,
	getAnalyticsPresenter,
	integrationsRepository,
	autoLaunchRepository,
	directorySeoRepository,
	getDirectorySeoPresenter,
	getBillingPresenter
);

const protectedAccountProductsPagePresenter = new ProtectedAccountProductsPagePresenter(
	workspaceSettingsPresenter,
	launchShowcaseOwnerPresenter
);

const protectedAccountProductCoreDetailsPagePresenter =
	new ProtectedAccountProductCoreDetailsPagePresenter(
		autoLaunchProductsPresenter,
		launchShowcaseOwnerPresenter,
		workspaceSettingsPresenter
	);

const protectedAccountProductOverviewPagePresenter =
	new ProtectedAccountProductOverviewPagePresenter(launchShowcaseOwnerPresenter);

const protectedAccountProductAddPostPagePresenter =
	new ProtectedAccountProductAddPostPagePresenter();

const protectedAccountProductLayoutPagePresenter =
	new ProtectedAccountProductLayoutPagePresenter();

const protectedAccountProductHistoryPagePresenter =
	new ProtectedAccountProductHistoryPagePresenter(launchShowcaseRepository);

const protectedAccountProductFaqPagePresenter = new ProtectedAccountProductFaqPagePresenter(
	launchShowcaseRepository,
	autoLaunchProductsPresenter,
	launchShowcaseOwnerPresenter
);

const protectedPayloadWizardPagePresenter = new ProtectedPayloadWizardPagePresenter(
	integrationsRepository,
	workspaceSettingsPresenter,
	createSocialPostPresenter,
	getChannelPresenter
);

const plugGridTable = new PlugGridTablePresenter(
	getPlugPresenter,
	plugRepository
);
const plugGridFilterBuilder = new PlugGridFilterBuilderPresenter();

const protectedPlugsPagePresenter = new ProtectedPlugsPagePresenter(
	integrationsRepository,
	workspaceSettingsPresenter,
	plugRepository,
	upsertGlobalPlugPresenter,
	plugGridTable,
	plugGridFilterBuilder
);

const setGridTable = new SetGridTablePresenter(getSetPresenter, protectedHomePagePresenter);
const setGridFilterBuilder = new SetGridFilterBuilderPresenter();

const protectedBillingPagePresenter = new ProtectedBillingPagePresenter(
	getBillingPresenter,
	workspaceSettingsPresenter,
	billingPresenter,
	protectedAppBillingPresenter,
	launchShowcaseOwnerPresenter
);

const protectedTemplatesPagePresenter = new ProtectedTemplatesPagePresenter(
	workspaceSettingsPresenter,
	getSetPresenter,
	upsertSetPresenter,
	protectedHomePagePresenter,
	setGridTable,
	setGridFilterBuilder
);

const protectedAccountBuildingBlocksPagePresenter = new ProtectedAccountBuildingBlocksPagePresenter(
	extensionsHubPresenter,
	extensionsHubRepository
);

/** Edit playbook: `/account/saved/playbook/[id]` */
const userListingStackEditorPagePresenter = new UserListingEditorPagePresenter(extensionsHubRepository);
/** New playbook: `/account/saved/playbook/new` */
const userListingNewStackPagePresenter = new UserListingEditorPagePresenter(extensionsHubRepository);
/** Edit building block: `/account/saved/building-block/[id]` */
const userListingExtensionEditorPagePresenter = new UserListingEditorPagePresenter(extensionsHubRepository);
/** New building block: `/account/saved/building-block/new` */
const userListingNewExtensionPagePresenter = new UserListingEditorPagePresenter(extensionsHubRepository);

const userListingStacksManagerPagePresenter = new UserListingsManagerPagePresenter(
	extensionsHubPresenter,
	extensionsHubRepository
);

const userListingExtensionsManagerPagePresenter = new UserListingsManagerPagePresenter(
	extensionsHubPresenter,
	extensionsHubRepository
);

export type { ProtectedMediaPagePresenterMediaSettingsVmPublic } from './ProtectedMediaPage.presenter.svelte';
export type { DeleteListedPostModalDataViewModel } from '$lib/area-protected/ProtectedAccountProductHistoryPage.presenter.svelte';
export {
	accountAreaPageHeaderPresenter,
	AccountAreaPageHeaderPresenter
} from '$lib/area-protected/AccountAreaPageHeader.presenter.svelte';
export type { AccountAreaPageHeaderConfig } from '$lib/area-protected/AccountAreaPageHeader.presenter.svelte';
export {
	ProtectedSettingsPagePresenter,
	UpdateProfileStatus,
	WorkspaceSettingsStatus,
	protectedSettingsPagePresenter,
	ProtectedLayoutPagePresenter,
	protectedLayoutPagePresenter,
	ProtectedHomePagePresenter,
	protectedHomePagePresenter,
	ProtectedCalendarPagePresenter,
	protectedCalendarPagePresenter,
	ProtectedAnalyticsPagePresenter,
	protectedAnalyticsPagePresenter,
	ProtectedPlugsPagePresenter,
	protectedPlugsPagePresenter,
	ProtectedTemplatesPagePresenter,
	protectedTemplatesPagePresenter,
	ProtectedAccountBuildingBlocksPagePresenter,
	protectedAccountBuildingBlocksPagePresenter,
	UserListingEditorPagePresenter,
	userListingStackEditorPagePresenter,
	userListingNewStackPagePresenter,
	userListingExtensionEditorPagePresenter,
	userListingNewExtensionPagePresenter,
	UserListingsManagerPagePresenter,
	userListingStacksManagerPagePresenter,
	userListingExtensionsManagerPagePresenter,
	ProtectedBillingPagePresenter,
	protectedBillingPagePresenter,
	ProtectedMediaPagePresenter,
	protectedMediaPagePresenter,
	ProtectedAccountProductsPagePresenter,
	protectedAccountProductsPagePresenter,
	ProtectedAccountProductCoreDetailsPagePresenter,
	protectedAccountProductCoreDetailsPagePresenter,
	ProtectedAccountProductOverviewPagePresenter,
	protectedAccountProductOverviewPagePresenter,
	ProtectedAccountProductAddPostPagePresenter,
	protectedAccountProductAddPostPagePresenter,
	ProtectedAccountProductLayoutPagePresenter,
	protectedAccountProductLayoutPagePresenter,
	ProtectedAccountProductHistoryPagePresenter,
	protectedAccountProductHistoryPagePresenter,
	ProtectedAccountProductFaqPagePresenter,
	protectedAccountProductFaqPagePresenter,
	ProtectedPayloadWizardPagePresenter,
	protectedPayloadWizardPagePresenter,
	autoLaunchProductsPresenter,
	GenerateMediaModalPresenter,
	composerMediaModalPresenter,
	mediaLibraryMediaModalPresenter,
	WriterPresenter,
	composerWriterPresenter,
	SummarizerPresenter,
	composerSummarizerPresenter,
	HumanizePresenter,
	composerHumanizePresenter,
	schedulerPresenter,
	signatureSettingPresenter
};
