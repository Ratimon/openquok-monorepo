import { blogRepository, getBlogPresenter } from '$lib/blogs/index';
import { getScheduledPostsPresenter, postsRepository } from '$lib/posts/index';
import { PublicBlogPagePresenter } from '$lib/area-public/PublicBlogPage.presenter.svelte';
import { PublicBlogTopicPagePresenter } from '$lib/area-public/PublicBlogTopicPage.presenter.svelte';
import { PublicBlogTopicBySlugPagePresenter } from '$lib/area-public/PublicBlogTopicBySlugPage.presenter.svelte';
import { PublicBlogAuthorPagePresenter } from '$lib/area-public/PublicBlogAuthorPage.presenter.svelte';
import { PublicBlogAuthorByIdentifierPagePresenter } from '$lib/area-public/PublicBlogAuthorByIdentifierPage.presenter.svelte';
import { PublicBlogBySlugPagePresenter } from '$lib/area-public/PublicBlogBySlugPage.presenter.svelte';
import { PublicPreviewPostByIdPagePresenter } from '$lib/area-public/PublicPreviewPostByIdPage.presenter.svelte';
import { PublicLayoutPagePresenter } from '$lib/area-public/PublicLayoutPage.presenter.svelte';
import { PublicAgentByPagePresenter, isPublicAgentHostLandingPage, isPublicMcpLandingPage } from '$lib/area-public/PublicAgentByPage.presenter.svelte';
import { PublicAgentsPagePresenter } from '$lib/area-public/PublicAgentsPage.presenter.svelte';
import { PublicChannelByPagePresenter } from '$lib/area-public/PublicChannelByPage.presenter.svelte';
import { PublicChannelsPagePresenter } from '$lib/area-public/PublicChannelsPage.presenter.svelte';
import { PublicBuildingBlockBySlugPagePresenter } from '$lib/area-public/PublicBuildingBlockBySlugPage.presenter.svelte';
import { PublicBuildingBlocksPagePresenter } from '$lib/area-public/PublicBuildingBlocksPage.presenter.svelte';
import {
	PublicCreatorByUsernamePagePresenter,
	PublicCreatorsPagePresenter
} from '$lib/area-public/PublicCreatorsPage.presenter.svelte';
import {
	PublicPlaybookBySlugPagePresenter,
	PublicPlaybooksPagePresenter
} from '$lib/area-public/PublicPlaybooksPage.presenter.svelte';
import { PublicSkillBuilderPagePresenter } from '$lib/area-public/PublicSkillBuilderPage.presenter.svelte';
import { PublicPhotoEditorPagePresenter } from '$lib/area-public/PublicPhotoEditorPage.presenter.svelte';
import { PublicHumanizePagePresenter } from '$lib/area-public/PublicHumanizePage.presenter.svelte';
import { PublicPayloadWizardPagePresenter } from '$lib/area-public/PublicPayloadWizardPage.presenter.svelte';
import { PublicBestTimeToPostPagePresenter } from '$lib/area-public/PublicBestTimeToPostPage.presenter.svelte';
import { PublicToolsPagePresenter } from '$lib/area-public/PublicToolsPage.presenter.svelte';
import { PublicAlternativesPagePresenter } from '$lib/area-public/PublicAlternativesPage.presenter.svelte';
import { PublicComparePagePresenter } from '$lib/area-public/PublicComparePage.presenter.svelte';
import { PublicPricingPagePresenter } from '$lib/area-public/PublicPricingPage.presenter.svelte';
import { PublicRoadmapPagePresenter } from '$lib/area-public/PublicRoadmapPage.presenter.svelte';
import { GenerateMediaModalPresenter } from '$lib/canvas';
import { getPublicPricingPresenter } from '$lib/billing';
import { generalFeedbackPresenter } from '$lib/feedbacks';
import { extensionsHubPresenter, extensionsHubRepository } from '$lib/extensions-hub/index';
import { mediaRepository } from '$lib/medias';
import {
	launchShowcaseCommunityPresenter,
	launchShowcaseRepository
} from '$lib/launch-showcase/index';
import { PublicLaunchProductBySlugPagePresenter } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import { PublicLaunchProductsHubPagePresenter } from '$lib/area-public/PublicLaunchProductsHubPage.presenter.svelte';

const publicLayoutPagePresenter = new PublicLayoutPagePresenter();
const publicBlogPagePresenter = new PublicBlogPagePresenter(getBlogPresenter);
const publicBlogTopicPagePresenter = new PublicBlogTopicPagePresenter(getBlogPresenter);
const publicBlogTopicBySlugPagePresenter = new PublicBlogTopicBySlugPagePresenter(getBlogPresenter);
const publicBlogAuthorPagePresenter = new PublicBlogAuthorPagePresenter(getBlogPresenter);
const publicBlogAuthorByIdentifierPagePresenter = new PublicBlogAuthorByIdentifierPagePresenter(getBlogPresenter);
const publicBlogBySlugPagePresenter = new PublicBlogBySlugPagePresenter(getBlogPresenter, blogRepository);
const publicPreviewPostByIdPagePresenter = new PublicPreviewPostByIdPagePresenter(getScheduledPostsPresenter, postsRepository);
const publicPricingPagePresenter = new PublicPricingPagePresenter(getPublicPricingPresenter);
const publicAgentsPagePresenter = new PublicAgentsPagePresenter();
const publicAgentByPagePresenter = new PublicAgentByPagePresenter();
const publicChannelsPagePresenter = new PublicChannelsPagePresenter();
const publicChannelByPagePresenter = new PublicChannelByPagePresenter();
const publicBuildingBlocksPagePresenter = new PublicBuildingBlocksPagePresenter(
	extensionsHubPresenter,
	extensionsHubRepository
);
const publicBuildingBlockBySlugPagePresenter = new PublicBuildingBlockBySlugPagePresenter(
	extensionsHubPresenter,
	extensionsHubRepository
);
const publicPlaybooksPagePresenter = new PublicPlaybooksPagePresenter(extensionsHubPresenter, extensionsHubRepository);
const publicPlaybookBySlugPagePresenter = new PublicPlaybookBySlugPagePresenter(
	extensionsHubPresenter,
	extensionsHubRepository
);
const publicCreatorsPagePresenter = new PublicCreatorsPagePresenter(extensionsHubPresenter, extensionsHubRepository);
const publicCreatorByUsernamePagePresenter = new PublicCreatorByUsernamePagePresenter(
	extensionsHubPresenter,
	extensionsHubRepository
);
const publicToolsPagePresenter = new PublicToolsPagePresenter();
const publicAlternativesPagePresenter = new PublicAlternativesPagePresenter();
const publicComparePagePresenter = new PublicComparePagePresenter();
const publicRoadmapPagePresenter = new PublicRoadmapPagePresenter(generalFeedbackPresenter);
const publicSkillBuilderPagePresenter = new PublicSkillBuilderPagePresenter(extensionsHubPresenter);
const publicPhotoEditorPagePresenter = new PublicPhotoEditorPagePresenter();
const publicHumanizePagePresenter = new PublicHumanizePagePresenter();
const publicPayloadWizardPagePresenter = new PublicPayloadWizardPagePresenter();
const publicBestTimeToPostPagePresenter = new PublicBestTimeToPostPagePresenter();
const publicPhotoEditorCanvasPresenter = new GenerateMediaModalPresenter(mediaRepository);
const publicLaunchProductBySlugPagePresenter = new PublicLaunchProductBySlugPagePresenter(
	launchShowcaseRepository,
	launchShowcaseCommunityPresenter
);
const publicLaunchProductsHubPagePresenter = new PublicLaunchProductsHubPagePresenter();

export {
	publicAgentByPagePresenter,
	publicAgentsPagePresenter,
	publicChannelByPagePresenter,
	publicChannelsPagePresenter,
	publicBuildingBlockBySlugPagePresenter,
	publicBuildingBlocksPagePresenter,
	publicPlaybooksPagePresenter,
	publicPlaybookBySlugPagePresenter,
	publicCreatorsPagePresenter,
	publicCreatorByUsernamePagePresenter,
	publicToolsPagePresenter,
	publicAlternativesPagePresenter,
	publicComparePagePresenter,
	publicRoadmapPagePresenter,
	publicSkillBuilderPagePresenter,
	publicPhotoEditorPagePresenter,
	publicHumanizePagePresenter,
	publicPayloadWizardPagePresenter,
	publicBestTimeToPostPagePresenter,
	publicPhotoEditorCanvasPresenter,
	publicPricingPagePresenter,
	publicLayoutPagePresenter,
	publicBlogPagePresenter,
	publicBlogTopicPagePresenter,
	publicBlogTopicBySlugPagePresenter,
	publicBlogAuthorPagePresenter,
	publicBlogAuthorByIdentifierPagePresenter,
	publicBlogBySlugPagePresenter,
	publicPreviewPostByIdPagePresenter,
	publicLaunchProductBySlugPagePresenter,
	publicLaunchProductsHubPagePresenter,
	PublicPricingPagePresenter,
	isPublicAgentHostLandingPage,
	isPublicMcpLandingPage
};
