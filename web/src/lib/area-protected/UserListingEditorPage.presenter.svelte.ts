import type { ListingRepository } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';
import { getProfilePresenter } from '$lib/account';
import { hasPublicUsername } from '$lib/account/utils/hasPublicUsername';

import type {
	ListingEditorViewModel,
	ListingCategoryViewModel,
	ListingTagViewModel
} from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { ListingFormSchemaType, ListingStackFormSchemaType } from '$lib/extensions-hub/extensions-hub.types';
import { listingExtensionFormSchema, listingStackFormSchema } from '$lib/extensions-hub/extensions-hub.types';
import { DEFAULT_LISTING_SCHEMA_TYPE } from '$lib/extensions-hub/constants/catalogListingSchemaTypes';
import type { SkillBuilderStackDraft } from '$lib/skill-builder/constants/skillBuilderDraftStorage';
import { buildStackMembersFromSlugs } from '$lib/skill-builder/utils/buildStackMembersFromSlugs';
import { workflowStepsToBlueprint } from '$lib/skill-builder/utils/workflowStepsToBlueprint';
import {
	resolveStackLicense,
	resolveStackListingHeaderSummary,
	resolveStackSkillName,
	resolveStackVersion,
	stackListingExcerptFromSummary
} from '$lib/extensions-hub/utils/resolveStackCatalogListingHeaderSummary';

export class UserListingEditorPagePresenter {
	public listing: ListingEditorViewModel | null = $state(null);
	public categoryChoices: ListingCategoryViewModel[] = $state([]);
	public tagChoices: ListingTagViewModel[] = $state([]);
	public listingKind: 'extension' | 'stack' = $state('extension');
	public loadingListing = $state(false);
	public loadingTaxonomy = $state(false);
	public submitting = $state(false);
	public showToastMessage = $state(false);
	public toastMessage = $state('');
	public redirectToList = $state(false);
	public extensionChoices: Array<{
		id: string;
		title: string;
		slug: string;
		extensionType: string | null;
	}> = $state([]);
	public skillBuilderDraft: SkillBuilderStackDraft | null = $state(null);

	constructor(private readonly extensionsHubRepository: ListingRepository) {}

	async loadListingById(listingId: string, fetch?: typeof globalThis.fetch): Promise<boolean> {
		this.loadingListing = true;
		try {
			const listing = await this.extensionsHubRepository.getMyListingById(listingId, fetch);
			this.listing = listing;
			if (listing?.listingKind === 'stack' || listing?.listingKind === 'extension') {
				this.listingKind = listing.listingKind;
			}
			return listing != null;
		} finally {
			this.loadingListing = false;
		}
	}

	async loadTaxonomy(fetch?: typeof globalThis.fetch): Promise<void> {
		this.loadingTaxonomy = true;
		try {
			const [categories, tags] = await Promise.all([
				this.extensionsHubRepository.getActiveCategories(fetch),
				this.extensionsHubRepository.getAllTags(fetch)
			]);
			this.categoryChoices = categories;
			this.tagChoices = tags;
		} finally {
			this.loadingTaxonomy = false;
		}
	}

	async init(
		listingId: string | undefined,
		listingKind: 'extension' | 'stack',
		options?: { skillBuilderDraft?: SkillBuilderStackDraft | null },
		fetch?: typeof globalThis.fetch
	): Promise<{ listingFound: boolean }> {
		this.listingKind = listingKind;
		this.skillBuilderDraft = options?.skillBuilderDraft ?? null;
		if (!listingId) {
			this.listing = null;
		}
		const loadListing = listingId ? this.loadListingById(listingId, fetch) : Promise.resolve(false);
		const loadExtensions =
			listingKind === 'stack' ? this.loadExtensionChoices(fetch) : Promise.resolve();
		await Promise.all([loadListing, this.loadTaxonomy(fetch), loadExtensions]);
		const listingFound = !listingId || this.listing != null;
		return { listingFound };
	}

	async submit(formData: ListingFormSchemaType, fetch?: typeof globalThis.fetch): Promise<void> {
		this.submitting = true;
		this.showToastMessage = false;
		try {
			const id = formData.id ?? '';
			const isUpdate = !!id && id.length > 0;
			const tagSlugById = new Map(this.tagChoices.map((t) => [t.id, t.slug]));
			const listingTagsData = (formData.tag_ids ?? []).map((tagId) => ({
				id: tagId,
				slug: tagSlugById.get(tagId) ?? tagId
			}));
			const payload = {
				...formData,
				listing_kind: this.listingKind,
				is_official: false,
				is_admin_published: false
			} as ListingFormSchemaType;
			const schema =
				this.listingKind === 'extension' ? listingExtensionFormSchema : listingStackFormSchema;
			const parsed = schema.safeParse(payload);
			if (!parsed.success) {
				this.toastMessage = parsed.error.issues.map((i) => i.message).join(' ');
				this.showToastMessage = true;
				return;
			}

			if (parsed.data.is_user_published === true) {
				const profile = await getProfilePresenter.loadProfileVm();
				if (!hasPublicUsername(profile?.username)) {
					this.toastMessage =
						'Choose a public username before publishing. Go to Account → Profile or complete username setup.';
					this.showToastMessage = true;
					return;
				}
			}

			let listingPayload = parsed.data;
			if (this.listingKind === 'stack' && this.skillBuilderDraft && !isUpdate) {
				const fromDraft = workflowStepsToBlueprint(
					this.skillBuilderDraft.workflowSteps,
					(listingPayload as ListingStackFormSchemaType).content ??
						this.skillBuilderDraft.markdown
				);
				const formBlueprint = (listingPayload as ListingStackFormSchemaType).stack_blueprint;
				listingPayload = {
					...listingPayload,
					stack_blueprint: {
						...fromDraft,
						model_bindings: formBlueprint?.model_bindings ?? []
					}
				} as ListingFormSchemaType;
			}

			const resultPm = isUpdate
				? await this.extensionsHubRepository.updateMyListing(id, listingPayload, listingTagsData, fetch)
				: await this.extensionsHubRepository.createMyListing(listingPayload, listingTagsData, fetch);

			if (resultPm.ok) {
				this.toastMessage = isUpdate ? 'Listing updated.' : 'Listing created.';
				this.showToastMessage = true;
				this.redirectToList = true;
			} else {
				this.toastMessage = resultPm.error ?? 'Something went wrong.';
				this.showToastMessage = true;
			}
		} finally {
			this.submitting = false;
		}
	}

	async loadExtensionChoices(fetch?: typeof globalThis.fetch): Promise<void> {
		const { listings } = await this.extensionsHubRepository.getPublishedListings({
			listingKind: 'extension',
			limit: 500,
			skip: 0,
			fetch
		});
		this.extensionChoices = listings
			.filter((listing) => listing.listingKind === 'extension')
			.map((listing) => ({
				id: listing.id,
				title: listing.title,
				slug: listing.slug,
				extensionType: listing.extensionType
			}));
	}

	getFormDefaults(): Partial<ListingFormSchemaType> {
		const listing = this.listing;
		const draft = this.skillBuilderDraft;

		if (!listing && draft && this.listingKind === 'stack') {
			const supplementalCatalog = draft.extensionSlugs
				.filter((slug) => !this.extensionChoices.some((choice) => choice.slug === slug))
				.map((slug) => ({
					id: draft.extensionIdsBySlug[slug] ?? '',
					slug,
					extensionType: draft.extensionTypesBySlug?.[slug] ?? null
				}))
				.filter((entry) => entry.id);
			const stackMembers = buildStackMembersFromSlugs(draft.extensionSlugs, [
				...this.extensionChoices,
				...supplementalCatalog
			]);
			const stackBlueprint = workflowStepsToBlueprint(draft.workflowSteps, draft.markdown);
			const summary = resolveStackListingHeaderSummary({
				excerpt: '',
				description: '',
				content: draft.markdown
			});
			const skillMetadata = {
				content: draft.markdown,
				skillName: '',
				version: '',
				license: ''
			};

			return {
				title: draft.title,
				excerpt: stackListingExcerptFromSummary(summary),
				click_url: '',
				click_url_skills: '',
				click_url_mcp: '',
				description: summary ?? '',
				description_skills: '',
				description_mcp: '',
				content: draft.markdown,
				content_skills: '',
				content_mcp: '',
				listing_kind: 'stack',
				install_command_skills: '',
				install_command_mcp: '',
				is_official: false,
				source_repo_url: '',
				skill_source_url: '',
				skill_name: resolveStackSkillName(skillMetadata) ?? '',
				license: resolveStackLicense(skillMetadata) ?? '',
				version: resolveStackVersion(skillMetadata) ?? '',
				skill_commands: [],
				mcp_tools: [],
				mcp_transport: null,
				mcp_server_config: null,
				stack_blueprint: stackBlueprint,
				listing_category_id: '',
				tag_ids: [],
				is_user_published: false,
				is_admin_published: false,
				schema_type: DEFAULT_LISTING_SCHEMA_TYPE,
				faq: [],
				stack_members: stackMembers
			} satisfies Partial<ListingStackFormSchemaType>;
		}

		if (!listing) {
			return {
				title: '',
				excerpt: '',
				click_url: '',
				click_url_skills: '',
				click_url_mcp: '',
				description: '',
				description_skills: '',
				description_mcp: '',
				content: '',
				content_skills: '',
				content_mcp: '',
				listing_kind: this.listingKind,
				extension_type: this.listingKind === 'extension' ? 'skills' : undefined,
				install_command_skills: '',
				install_command_mcp: '',
				is_official: false,
				source_repo_url: '',
				skill_source_url: '',
				skill_name: '',
				license: '',
				version: '',
				skill_commands: [],
				mcp_tools: [],
				mcp_transport: null,
				mcp_server_config: null,
				listing_category_id: '',
				tag_ids: [],
				is_user_published: false,
				is_admin_published: false,
				schema_type: DEFAULT_LISTING_SCHEMA_TYPE,
				faq: [],
				stack_members: []
			};
		}

		const schemaType =
			(listing.schemaType as ListingFormSchemaType['schema_type']) ?? DEFAULT_LISTING_SCHEMA_TYPE;
		const faq =
			listing.faq?.map((item) => ({
				question: item.question ?? '',
				answer: item.answer ?? ''
			})) ?? [];

		return {
			id: listing.id,
			title: listing.title,
			excerpt: listing.excerpt ?? '',
			click_url: listing.clickUrl ?? '',
			click_url_skills: listing.clickUrlSkills ?? '',
			click_url_mcp: listing.clickUrlMcp ?? '',
			description: listing.description ?? '',
			description_skills: listing.descriptionSkills ?? '',
			description_mcp: listing.descriptionMcp ?? '',
			content: listing.content ?? '',
			content_skills: listing.contentSkills ?? '',
			content_mcp: listing.contentMcp ?? '',
			listing_kind: listing.listingKind as 'extension' | 'stack',
			extension_type: (listing.extensionType as 'skills' | 'mcp' | 'both' | null) ?? 'skills',
			install_command_skills: listing.installCommandSkills ?? '',
			install_command_mcp: listing.installCommandMcp ?? '',
			is_official: false,
			source_repo_url: listing.sourceRepoUrl ?? '',
			skill_source_url: listing.skillSourceUrl ?? '',
			skill_name: listing.skillName ?? '',
			skill_metadata: listing.skillMetadata,
			source_synced_at: listing.sourceSyncedAt,
			source_content_hash: listing.sourceContentHash,
			license: listing.license ?? '',
			version: listing.version ?? '',
			skill_commands: listing.skillCommands ?? [],
			mcp_tools: listing.mcpTools ?? [],
			mcp_transport: (listing.mcpTransport as 'stdio' | 'sse' | 'http' | null) ?? null,
			mcp_server_config: listing.mcpServerConfig,
			stack_blueprint: listing.stackBlueprint,
			listing_category_id: listing.listingCategoryId ?? '',
			tag_ids: listing.tags.map((t) => t.id),
			is_user_published: listing.isUserPublished,
			is_admin_published: false,
			schema_type: schemaType,
			faq,
			stack_members: (listing.stackMembers ?? []).map((member, index) => ({
				member_listing_id: member.memberListingId,
				member_role: member.memberRole as 'skills' | 'mcp',
				sort_order: member.sortOrder ?? index
			}))
		};
	}
}
