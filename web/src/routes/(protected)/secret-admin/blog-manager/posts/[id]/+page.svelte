<script lang="ts">
	import type { PageData } from './$types';

	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getRootPathSecretAdminBlogManager } from '$lib/area-admin/constants/getRootPathSecretAdminArea';
	import { url } from '$lib/utils/path';

	import { toast } from '$lib/ui/sonner';
	import { adminBlogEditorPagePresenter } from '$lib/area-admin';
	import { createSortedTopicChoices } from '$lib/blogs';
	import type { TopicChoice } from '$lib/blogs/blog.types';
	import EditorBlog from '$lib/ui/components/blog-post/EditorBlog.svelte';

	// /secret-admin/blog-manager
	const rootPathSecretAdminBlogManager = getRootPathSecretAdminBlogManager();
	const secretAdminBlogManagerHref = url(rootPathSecretAdminBlogManager);

	type Props = { data: PageData };

	let { data }: Props = $props();
	let isPlatformAdmin = $derived(data.isPlatformAdmin ?? false);
	let userId = $derived(page.data.currentUser?.id ?? '');

	let initialized = $state(false);
	let topicChoices = $state<TopicChoice[]>([]);
	const pageLoadError = $derived(adminBlogEditorPagePresenter.pageLoadErrorMessage);
	const noPostFound = $derived(
		initialized &&
			Boolean(data.postId) &&
			!pageLoadError &&
			adminBlogEditorPagePresenter.blogPost == null
	);

	const formDefaults = $derived.by(() =>
		initialized ? adminBlogEditorPagePresenter.getFormDefaults() : {}
	);
	const slugDisplay = $derived(
		initialized ? (adminBlogEditorPagePresenter.blogPost?.slug ?? '') : ''
	);

	onMount(async () => {
		const id = data.postId;
		if (!id) {
			initialized = true;
			return;
		}
		const { topics } = await adminBlogEditorPagePresenter.init(id);
		topicChoices = createSortedTopicChoices(topics);
		if (
			topicChoices.length === 0 &&
			!adminBlogEditorPagePresenter.pageLoadErrorMessage &&
			!adminBlogEditorPagePresenter.showToastMessage
		) {
			toast.error('No blog topics are configured. Open Blog manager → Topics or refresh the page.');
		}
		initialized = true;
	});

	$effect(() => {
		if (adminBlogEditorPagePresenter.showToastMessage) {
			const msg = adminBlogEditorPagePresenter.toastMessage;
			if (adminBlogEditorPagePresenter.toastIsError) {
				toast.error(msg);
			} else {
				toast.success(msg || 'Saved.');
			}
			adminBlogEditorPagePresenter.showToastMessage = false;
		}
	});

	$effect(() => {
		if (!adminBlogEditorPagePresenter.showStorageInlineToast) return;
		const msg = adminBlogEditorPagePresenter.storageInlineToastMessage;
		if (adminBlogEditorPagePresenter.storageInlineToastIsError) {
			toast.error(msg);
		} else {
			toast.success(msg);
		}
		adminBlogEditorPagePresenter.showStorageInlineToast = false;
	});

	$effect(() => {
		if (adminBlogEditorPagePresenter.redirectToManager) {
			adminBlogEditorPagePresenter.redirectToManager = false;
			goto(secretAdminBlogManagerHref, { replaceState: true });
		}
	});

	async function handleSave(formData: Parameters<typeof adminBlogEditorPagePresenter.submit>[0]) {
		await adminBlogEditorPagePresenter.submit(formData);
	}

	function handleDiscard() {
		goto(secretAdminBlogManagerHref, { replaceState: true });
	}
</script>

<div class="p-4 md:p-6">
	<div class="mb-6">
		<h1 class="text-xl font-semibold text-base-content">
			Edit blog post</h1>
		<p class="text-sm text-base-content/70">
			Update the post below.</p>
	</div>

	{#if !initialized}
		<div class="flex items-center justify-center py-12">
			<span class="loading loading-spinner loading-lg text-primary"></span>
		</div>
	{:else}
		{#key formDefaults.id ?? data.postId ?? 'loading'}
			<EditorBlog
				initialValues={formDefaults}
				topicChoices={topicChoices}
				userId={userId}
				isPlatformAdmin={isPlatformAdmin}
				isSubmitting={adminBlogEditorPagePresenter.submitting}
				slugDisplay={slugDisplay}
				noPostFound={noPostFound}
				loadErrorMessage={pageLoadError}
				onSave={handleSave}
				onDiscard={handleDiscard}
			/>
		{/key}
	{/if}
</div>
