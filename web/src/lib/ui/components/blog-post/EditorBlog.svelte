<script lang="ts">
	import type { BlogPostFormSchemaType, BlogSeoHowtoStep, BlogSeoProduct, TopicChoice } from '$lib/blogs/blog.types';
	import type { DatabaseName } from '$lib/core/Image.repository.svelte';

	import { untrack } from 'svelte';
	import { createForm } from '@tanstack/svelte-form';

	import { blogPostFormSchema } from '$lib/blogs/blog.types';
	import { requireBlogTopicForImageUpload } from '$lib/blogs/utils/blogEditorImageGuards';
	import { resolveBlogImageStorageKey } from '$lib/blogs/utils/blogImages';
	import { calculateReadingTimeMinutes } from '$lib/docs/utils/content/readingTime';
	import {
		isBlogTopicEligibleForGuide,
		isBlogTopicEligibleForHowTo,
		isBlogTopicEligibleForProduct
	} from '$lib/blogs/constants/blogSeoSchemaTopics';
	import { stripHtmlToPlainText } from '$lib/utils/plainTextFromHtml';
	import { toast } from '$lib/ui/sonner';
	import * as Field from '$lib/ui/field';
	import { ContentEditor } from '$lib/ui/editor';
	import { Textarea } from '$lib/ui/textarea';
	import { Switch } from '$lib/ui/switch';
	import { Alert, AlertTitle, AlertDescription } from '$lib/ui/alert';
	import Button from '$lib/ui/buttons/Button.svelte';
	import * as Select from '$lib/ui/select';
	import { imageRepository } from '$lib/core/index';
	import { DeleteImagePresenter } from '$lib/core/DeleteImage.presenter.svelte';
	import { DownloadImagePresenter } from '$lib/core/DownloadImage.presenter.svelte';
	import { SupabaseImageUploadAreaPresenter } from '$lib/core/SupabaseImageUploadArea.presenter.svelte';
	import { UploadImagePresenter } from '$lib/core/UploadImage.presenter.svelte';
	import FaqEditor from '$lib/ui/components/FaqEditor.svelte';
	import BlogImageLibraryModal from '$lib/ui/components/blog-post/BlogImageLibraryModal.svelte';
	import BlogAudienceCardEditor from '$lib/ui/components/blog-post/BlogAudienceCardEditor.svelte';
	import BlogRichTextField from '$lib/ui/components/blog-post/BlogRichTextField.svelte';
	import SupabaseImageUploadArea from '$lib/ui/supabase/SupabaseImageUploadArea.svelte';

	type Props = {
		initialValues: Partial<BlogPostFormSchemaType>;
		topicChoices: TopicChoice[];
		userId: string;
		isPlatformAdmin: boolean;
		isSubmitting: boolean;
		slugDisplay?: string;
		noPostFound?: boolean;
		/** API or transport failure (e.g. rate limit); show instead of the generic not-found card. */
		loadErrorMessage?: string | null;
		onSave: (formData: BlogPostFormSchemaType) => void | Promise<void>;
		onDiscard: () => void;
	};

	let {
		initialValues,
		topicChoices,
		userId,
		isPlatformAdmin,
		isSubmitting,
		slugDisplay = '',
		noPostFound = false,
		loadErrorMessage = null,
		onSave,
		onDiscard
	}: Props = $props();

	function resolveTopicSlug(topicId: string): string {
		return topicChoices.find((choice) => choice.value === topicId)?.slug ?? '';
	}

	function snapshotBlogFormValues(
		values: Partial<BlogPostFormSchemaType>
	): Partial<BlogPostFormSchemaType> {
		return {
			id: values.id ?? '',
			title: values.title ?? '',
			description: values.description ?? '',
			content: values.content ?? '',
			topic_id: values.topic_id ?? '',
			hero_image_filename: values.hero_image_filename ?? '',
			is_sponsored: values.is_sponsored ?? false,
			is_featured: values.is_featured ?? false,
			is_user_published: values.is_user_published ?? false,
			is_admin_approved: values.is_admin_approved ?? false,
			faq_items: values.faq_items?.map((item) => ({ ...item })) ?? null,
			howto_name: values.howto_name ?? null,
			howto_steps: values.howto_steps?.map((step) => ({ ...step })) ?? null,
			product: values.product ? { ...values.product } : null,
			audience_card: values.audience_card ? { ...values.audience_card } : null,
			reading_time_minutes: values.reading_time_minutes ?? null
		};
	}

	/** Frozen once per EditorBlog mount — prevents createForm from resetting when parent re-renders. */
	const bootValues = untrack(() => snapshotBlogFormValues(initialValues));

	const isEditingExistingPost = $derived(Boolean((bootValues.id ?? '').trim()));

	let selectedTopicId = $state(untrack(() => (initialValues.topic_id ?? '').trim()));

	$effect(() => {
		const fromInitial = (initialValues.topic_id ?? '').trim();
		if (fromInitial) selectedTopicId = fromInitial;
	});

	function guardBlogTopicForImages(): boolean {
		return requireBlogTopicForImageUpload(selectedTopicId);
	}

	const heroImagePresenter = new SupabaseImageUploadAreaPresenter(
		new DownloadImagePresenter(imageRepository),
		new UploadImagePresenter(imageRepository),
		new DeleteImagePresenter(imageRepository)
	);

	function normalizeSeoPayload(
		value: BlogPostFormSchemaType,
		topicSlug: string,
		topicId: string
	): Pick<
		BlogPostFormSchemaType,
		'faq_items' | 'howto_name' | 'howto_steps' | 'product' | 'audience_card'
	> {
		const faqItems =
			value.faq_items?.filter(
				(item) => item.question.trim() && stripHtmlToPlainText(item.answer).trim()
			) ?? [];
		const howtoSteps =
			value.howto_steps?.filter(
				(step) => step.name.trim() && stripHtmlToPlainText(step.text).trim()
			) ?? [];
		const product = value.product;
		const hasProduct =
			!!product?.name?.trim() && !!product?.description?.trim();

		const howtoName = value.howto_name?.trim() || null;
		const audienceRaw = value.audience_card;
		const audienceTitle = audienceRaw?.title?.trim() ?? '';
		const audienceDescription = audienceRaw?.description?.trim() ?? '';
		const hasAudience = Boolean(audienceTitle && audienceDescription);

		return {
			faq_items: faqItems.length > 0 ? faqItems : null,
			howto_name:
				isBlogTopicEligibleForHowTo(topicSlug, topicId) && howtoSteps.length > 0
					? howtoName
					: null,
			howto_steps:
				isBlogTopicEligibleForHowTo(topicSlug, topicId) && howtoSteps.length > 0 ? howtoSteps : null,
			product:
				isBlogTopicEligibleForProduct(topicSlug, topicId) && hasProduct
					? {
							name: product!.name.trim(),
							description: product!.description.trim(),
							brand: product!.brand?.trim() || null,
							url: product!.url?.trim() || null
						}
					: null,
			audience_card: hasAudience
				? {
						preset: audienceRaw?.preset ?? 'custom',
						title: audienceTitle,
						description: audienceDescription,
						audience_type: audienceRaw?.audience_type?.trim() || null
					}
				: null
		};
	}

	let savePhase = $state<'idle' | 'uploading' | 'saving'>('idle');
	const saveBusy = $derived(savePhase !== 'idle' || isSubmitting);
	const saveStatusLabel = $derived(
		savePhase === 'uploading'
			? 'Uploading cover…'
			: savePhase === 'saving' || isSubmitting
				? 'Saving…'
				: ''
	);

	const form = createForm(() => ({
		defaultValues: bootValues,
		onSubmit: async ({ value }) => {
			const topicId = (value.topic_id ?? '').trim();
			selectedTopicId = topicId;

			const pendingInlineImages =
				contentEditorMode === 'visual' && contentEditorRef?.hasPendingInlineImages?.();
			const pendingHeroFile = heroImageUploadRef?.hasSelectedFile?.();
			if ((pendingInlineImages || pendingHeroFile) && !topicId) {
				requireBlogTopicForImageUpload(topicId);
				return;
			}

			savePhase = 'uploading';
			try {
				if (contentEditorMode === 'visual' && contentEditorRef?.hasPendingInlineImages?.()) {
					const committed = await contentEditorRef.commitPendingInlineImages();
					if (!committed) return;
				}
				const latestContent =
					contentEditorMode === 'html'
						? value.content
						: (contentEditorRef?.getCurrentContent?.() ?? value.content);
				form.setFieldValue('content', latestContent);

				let heroImageFilename = (value.hero_image_filename ?? '').trim();

				if (heroImageUploadRef?.hasSelectedFile?.()) {
					const uploadedPath = await heroImageUploadRef.uploadSelectedImage();
					if (uploadedPath !== false) {
						heroImageFilename = uploadedPath;
						form.setFieldValue('hero_image_filename', uploadedPath);
					}
				}

				const resolvedHeroKey = heroImageFilename
					? resolveBlogImageStorageKey(heroImageFilename)
					: null;
				if (heroImageFilename && !resolvedHeroKey) {
					toast.error(
						'Hero image path is invalid. Re-upload the hero image or pick a storage object key.'
					);
					return;
				}
				heroImageFilename = resolvedHeroKey ?? '';

				const topicSlug = resolveTopicSlug(topicId);
				const seoFields = normalizeSeoPayload(
					value as BlogPostFormSchemaType,
					topicSlug,
					topicId
				);

				const payload = {
					...(value.id ? { id: value.id } : {}),
					title: value.title,
					description: value.description,
					content: latestContent,
					topic_id: value.topic_id,
					hero_image_filename: heroImageFilename || undefined,
					is_sponsored: value.is_sponsored,
					is_featured: value.is_featured,
					is_user_published: value.is_user_published,
					is_admin_approved: value.is_admin_approved,
					reading_time_minutes: value.reading_time_minutes ?? null,
					...seoFields
				};
				const result = blogPostFormSchema.safeParse(payload);
				if (!result.success) {
					result.error.issues.forEach((issue) => toast.error(issue.message));
					return;
				}
				savePhase = 'saving';
				await onSave(result.data);
			} finally {
				savePhase = 'idle';
			}
		}
	}));

	// Component reference for image upload
	let heroImageUploadRef: SupabaseImageUploadArea | undefined = $state();
	let contentEditorRef: ContentEditor | undefined = $state();
	let hasPendingHeroFile = $state(false);
	let heroLibraryOpen = $state(false);
	let contentEditorMode = $state<'visual' | 'html'>('visual');
	let htmlSourceContent = $state('');

	const emptyProductFields = (): BlogSeoProduct => ({
		name: '',
		description: '',
		brand: null,
		url: null
	});

	function normalizeProductFieldValue(product: BlogSeoProduct): BlogSeoProduct | null {
		const name = product.name.trim();
		const description = product.description.trim();
		const brand = product.brand?.trim() || null;
		const url = product.url?.trim() || null;
		if (!name && !description && !brand && !url) return null;
		return { name, description, brand, url };
	}

	function prettyFormatHtml(html: string): string {
		const trimmed = html.trim();
		if (!trimmed) return '';

		return trimmed
			.replace(/></g, '>\n<')
			.replace(/^\s*<(\/?)([^>\s/]+)([^>]*)>$/gm, (match, slash: string, tagName: string) => {
				const normalizedTag = tagName.toLowerCase();
				if (slash) return `__CLOSE__${normalizedTag}__${match}`;
				return `__OPEN__${normalizedTag}__${match}`;
			})
			.split('\n')
			.filter((line) => line.trim().length > 0)
			.reduce(
				(state, rawLine) => {
					let line = rawLine.trim();
					const closeMatch = line.match(/^__CLOSE__([a-z0-9-]+)__(.*)$/i);
					if (closeMatch) {
						state.indent = Math.max(0, state.indent - 1);
						line = closeMatch[2];
					}

					state.lines.push(`${'  '.repeat(state.indent)}${line}`);

					const openMatch = line.match(/^__OPEN__([a-z0-9-]+)__(.*)$/i);
					if (openMatch) {
						line = openMatch[2];
						const selfClosing =
							/\/>$/.test(line) ||
							/^<(br|hr|img|input|meta|link)\b/i.test(line) ||
							/^<[^/]+>.*<\/[^>]+>$/.test(line);
						if (!selfClosing) state.indent += 1;
					}

					return state;
				},
				{ indent: 0, lines: [] as string[] }
			)
			.lines.join('\n')
			.replace(/__OPEN__[a-z0-9-]+__/gi, '')
			.replace(/__CLOSE__[a-z0-9-]+__/gi, '');
	}

	function switchContentEditorMode(mode: 'visual' | 'html', currentContent: string): void {
		if (mode === contentEditorMode) return;
		if (mode === 'html') {
			htmlSourceContent = prettyFormatHtml(contentEditorRef?.getCurrentContent?.() ?? currentContent ?? '');
		}
		contentEditorMode = mode;
	}

	function handleFormSubmit(e: Event) {
		e.preventDefault();
		e.stopPropagation();
		form.handleSubmit();
	}

	function handleDiscard() {
		onDiscard();
	}

	const handleLoadImageForBlogHeroImage = async (databaseName: DatabaseName, imageUrl: string) => {
		return heroImagePresenter.loadImage(databaseName, imageUrl);
	};

	const handleUploadImageForBlogHeroImage = async (databaseName: DatabaseName, imageFile: File, uid: string) => {
		return heroImagePresenter.uploadImage(databaseName, imageFile, uid);
	};

	/** Remove previous hero object from storage before replacing (see MultiImageUpload / listing editor). */
	const deletePreviousHeroInStorage = async (databaseName: DatabaseName, imagePath: string) => {
		const result = await imageRepository.deleteImage(databaseName, imagePath);
		if (!result.success) {
			throw new Error(result.message);
		}
	};

	function handleHeroLibrarySelect(
		storagePath: string,
		onHeroFilenameChange: (value: string) => void
	) {
		const path = storagePath.trim();
		if (!path) return;
		heroImageUploadRef?.clearPendingLocalFile?.();
		hasPendingHeroFile = false;
		onHeroFilenameChange(path);
	}
</script>

{#if loadErrorMessage}
	<div class="flex size-full items-center">
		<Alert variant="error" class="mx-auto max-w-lg">
			<AlertTitle>Could not load blog editor</AlertTitle>
			<AlertDescription class="font-mono text-sm whitespace-pre-wrap break-words">
				{loadErrorMessage}
			</AlertDescription>
		</Alert>
	</div>
{:else if noPostFound}
	<div class="flex size-full items-center">
		<Alert variant="error" class="mx-auto max-w-md">
			<AlertTitle>Blog post not found</AlertTitle>
			<AlertDescription>
				The blog post you're looking for doesn't exist or you don't have permission to edit it.
			</AlertDescription>
		</Alert>
	</div>
{:else}
	<form onsubmit={handleFormSubmit} class="space-y-8">
		<div class="sticky top-0 z-40 flex items-center justify-end">
			<div class="flex flex-col items-center gap-2">
				<form.Subscribe
					selector={(state) => ({
						isDirty: state.isDirty,
						values: state.values,
						isSubmitting: state.isSubmitting
					})}
				>
					{#snippet children(state)}
						{@const stickyBusy = saveBusy || state.isSubmitting}
						{#if stickyBusy && saveStatusLabel}
							<p class="text-xs text-base-content/70">{saveStatusLabel}</p>
						{:else if state.isDirty || hasPendingHeroFile}
							<p class="text-xs text-base-content/70">
								Unsaved changes</p>
						{/if}
						<div class="flex flex-wrap items-center justify-end gap-2 rounded-lg bg-base-200 p-4">
							<Button type="button" variant="outline" disabled={stickyBusy} onclick={handleDiscard}>
								Discard
							</Button>
							<Button
								type="submit"
								class="gap-2"
								disabled={(!state.isDirty && !hasPendingHeroFile) || stickyBusy}
								aria-busy={stickyBusy}
							>
								{#if stickyBusy}
									<span class="loading loading-spinner loading-sm shrink-0"></span>
								{/if}
								{state.values?.id ? 'Update' : 'Create'}
							</Button>
						</div>
					{/snippet}
				</form.Subscribe>
			</div>
		</div>

		{#if isPlatformAdmin}
			<section class="space-y-4">
				<div class="mb-4">
					<h3 class="text-xl font-bold text-base-content">
						Admin</h3>
					<p class="text-sm font-medium text-base-content/70">
						Admin-only flags (featured, sponsored, approval).
					</p>
				</div>
				<div class="divider"></div>
				<div class="grid gap-6 sm:grid-cols-1 md:grid-cols-2">
					<form.Field name="is_admin_approved">
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<Field.Label>Admin approved</Field.Label>
								<Field.Description>
									{field.state.value ? 'Post is published (admin approved).' : 'Approve to publish.'}
								</Field.Description>
								<label class="label cursor-pointer gap-2 justify-start">
									<Switch
										checked={field.state.value}
										onblur={field.handleBlur}
										onchange={(e) =>
											field.handleChange((e.currentTarget as HTMLInputElement).checked)}
									/>
									<span class="label-text">{field.state.value ? 'Approved' : 'Not approved'}</span>
								</label>
								<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
							</div>
						{/snippet}
					</form.Field>
					<form.Field name="is_featured">
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<Field.Label>Featured</Field.Label>
								<Field.Description>Show this post as featured.</Field.Description>
								<label class="label cursor-pointer gap-2 justify-start">
									<Switch
										checked={field.state.value}
										onblur={field.handleBlur}
										onchange={(e) =>
											field.handleChange((e.currentTarget as HTMLInputElement).checked)}
									/>
									<span class="label-text">{field.state.value ? 'Yes' : 'No'}</span>
								</label>
								<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
							</div>
						{/snippet}
					</form.Field>
					<form.Field name="is_sponsored">
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<Field.Label>Sponsored</Field.Label>
								<Field.Description>Mark as sponsored content.</Field.Description>
								<label class="label cursor-pointer gap-2 justify-start">
									<Switch
										checked={field.state.value}
										onblur={field.handleBlur}
										onchange={(e) =>
											field.handleChange((e.currentTarget as HTMLInputElement).checked)}
									/>
									<span class="label-text">{field.state.value ? 'Yes' : 'No'}</span>
								</label>
								<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
							</div>
						{/snippet}
					</form.Field>
				</div>
			</section>
		{/if}

		<section class="space-y-4">
			<div class="mb-4">
				<h3 class="text-xl font-bold text-base-content">
					Publish</h3>
				<form.Subscribe selector={(s) => s.values?.is_user_published}>
					{#snippet children(state)}
						<p class="text-sm font-medium text-base-content/70">
							{state ? 'This post is set as published by the author.' : 'Draft.'}
						</p>
					{/snippet}
				</form.Subscribe>
			</div>
			<div class="divider"></div>
			<div class="grid gap-6 sm:grid-cols-1 md:grid-cols-2">
				<form.Field name="is_user_published">
					{#snippet children(field)}
						<div class="flex flex-col gap-2">
							<Field.Label>User published</Field.Label>
							<Field.Description>
								{field.state.value ? 'Author marked as published.' : 'Mark as published to submit for approval.'}
							</Field.Description>
							<label class="label cursor-pointer gap-2 justify-start">
								<Switch
									checked={field.state.value}
									onblur={field.handleBlur}
									onchange={(e) =>
										field.handleChange((e.currentTarget as HTMLInputElement).checked)}
								/>
								<span class="label-text">{field.state.value ? 'Published' : 'Draft'}</span>
							</label>
							<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
						</div>
					{/snippet}
				</form.Field>
			</div>
		</section>

		<section class="space-y-4">
			<div class="mb-4">
				<h3 class="text-xl font-bold text-base-content">
					Blog details</h3>
				<p class="text-sm font-medium text-base-content/70">
					Title, description, topic, and content.</p>
			</div>
			<div class="divider"></div>
			<div class="space-y-6">
				<div class="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
					<form.Field name="title">
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<Field.Label>Title</Field.Label>
								<Field.Description>
									{isEditingExistingPost
										? 'Post title. The public URL slug is fixed for this post so existing links keep working.'
										: 'Post title; used to generate the URL slug when you create the post.'}
								</Field.Description>
								<input
									id="blog-title"
									type="text"
									class="input input-bordered w-full"
									placeholder="Enter post title"
									value={field.state.value}
									onblur={field.handleBlur}
									oninput={(e) => field.handleChange(e.currentTarget.value)}
								/>
								<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
							</div>
						{/snippet}
					</form.Field>
				</div>
				<form.Field name="description">
					{#snippet children(field)}
						<div class="flex flex-col gap-2">
							<Field.Label>Description</Field.Label>
							<Field.Description>Short description or excerpt (e.g. for meta or cards).</Field.Description>
							<Textarea
								id="blog-description"
								class="min-h-24"
								placeholder="Enter description"
								value={field.state.value}
								onblur={field.handleBlur}
								oninput={(e) => field.handleChange(e.currentTarget.value)}
								maxlength={500}
							/>
							<p class="text-xs text-base-content/60">
								{(field.state.value ?? '').length}/500</p>
							<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
						</div>
					{/snippet}
				</form.Field>
				<form.Subscribe selector={(state) => state.values.content ?? ''}>
					{#snippet children(contentForEstimate)}
						{@const estimatedMinutes = calculateReadingTimeMinutes(contentForEstimate)}
						<form.Field name="reading_time_minutes">
							{#snippet children(field)}
								<div class="flex flex-col gap-2 max-w-xs">
									<Field.Label>Reading time (minutes)</Field.Label>
									<Field.Description>
										Leave empty to calculate from content when you save (about {estimatedMinutes} min
										from the current body). Enter a number to override, or clear a wrong value and save
										to recalculate.
									</Field.Description>
									<input
										id="blog-reading-time"
										type="number"
										min="1"
										max="999"
										step="1"
										class="input input-bordered w-full"
										placeholder={`Auto (~${estimatedMinutes} min)`}
										value={field.state.value ?? ''}
										onblur={field.handleBlur}
										oninput={(e) => {
											const raw = e.currentTarget.value.trim();
											field.handleChange(raw === '' ? null : Number.parseInt(raw, 10));
										}}
									/>
									{#if field.state.value != null}
										<p class="text-xs text-base-content/60">
											Manual override: {field.state.value} min read
										</p>
									{:else}
										<p class="text-xs text-base-content/60">
											Estimated: {estimatedMinutes} min read
										</p>
									{/if}
									<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
								</div>
							{/snippet}
						</form.Field>
					{/snippet}
				</form.Subscribe>
				<div class="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
					<form.Field name="topic_id">
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<Field.Label>Topic</Field.Label>
								<Field.Description>
									Choose the topic for this post. You must select a topic before you upload hero or inline images.
								</Field.Description>
								<Select.Root
									type="single"
									disabled={topicChoices.length === 0}
									value={field.state.value || undefined}
									onValueChange={(v) => {
										const next = v ?? '';
										field.handleChange(next);
										selectedTopicId = next.trim();
									}}
								>
									<Select.Trigger type="button" class="w-full max-w-md justify-between">
										<span class="truncate text-left">
											{topicChoices.find((c) => c.value === field.state.value)?.label ??
												'Select topic'}
										</span>
									</Select.Trigger>
									<Select.Content class="max-h-72">
										{#each topicChoices as choice (choice.value)}
											<Select.Item value={choice.value} label={choice.label}>
												{choice.label}
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
								{#if topicChoices.length === 0}
									<p class="text-sm text-error">
										No topics loaded. Add topics under Blog manager → Topics, then refresh this page.
									</p>
								{/if}
								<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
								{#if !field.state.value}
									<p class="text-sm text-base-content/60">
										Choose a topic to unlock the audience card and Structured SEO fields below. FAQ, How-to steps, and product summary are optional for every topic. Feature Walkthroughs by Use Case also adds Guide on the BlogPosting in JSON-LD automatically—no extra fields.
									</p>
								{/if}
							</div>
						{/snippet}
					</form.Field>
				</div>

				<form.Subscribe selector={(state) => (state.values.topic_id ?? '').trim()}>
					{#snippet children(topicIdForAudience)}
						{#if topicIdForAudience}
							<form.Field name="audience_card">
								{#snippet children(field)}
									<BlogAudienceCardEditor
										value={field.state.value ?? null}
										onChange={(next) => field.handleChange(next)}
									/>
								{/snippet}
							</form.Field>
						{/if}
					{/snippet}
				</form.Subscribe>

				<form.Field name="content">
					{#snippet children(field)}
						<div class="flex flex-col gap-2">
							<Field.Label>Content</Field.Label>
							<Field.Description>
								Main post body. Use the toolbar for headings, lists, tables, code blocks, and links. Prefer Visual mode;
								HTML source is for edits. Paste a full HTML <code>&lt;table&gt;</code> in HTML source, then switch to Visual to edit cells. Each inline image has an alt text field under the preview;
								you can also use the toolbar alt button when an image is selected. External links get
								nofollow on save; internal paths stay followable.
							</Field.Description>
							<div class="flex items-center gap-2">
								<Button
									type="button"
									variant={contentEditorMode === 'visual' ? 'primary' : 'outline'}
									size="sm"
									onclick={() => switchContentEditorMode('visual', field.state.value ?? '')}
								>
									Visual
								</Button>
								<Button
									type="button"
									variant={contentEditorMode === 'html' ? 'primary' : 'outline'}
									size="sm"
									onclick={() => switchContentEditorMode('html', field.state.value ?? '')}
								>
									HTML source
								</Button>
							</div>
							{#if contentEditorMode === 'visual'}
								<ContentEditor
									bind:this={contentEditorRef}
									content={field.state.value ?? ''}
									onChange={(v) => field.handleChange(v)}
									outputType="html"
									showMenu={true}
									userId={userId}
									beforeInlineImageAction={guardBlogTopicForImages}
									placeholder="Enter content"
									class="prose-sm min-h-48 font-mono text-sm"
								/>
							{:else}
								<Textarea
									id="blog-content-html"
									class="min-h-[24rem] font-mono text-sm"
									placeholder="Edit raw HTML source"
									value={htmlSourceContent}
									onblur={field.handleBlur}
									oninput={(e) => {
										htmlSourceContent = e.currentTarget.value;
										field.handleChange(e.currentTarget.value);
									}}
								/>
							{/if}
							<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
						</div>
					{/snippet}
				</form.Field>
			</div>
		</section>

		<form.Subscribe selector={(state) => state.values.topic_id ?? ''}>
			{#snippet children(topicIdFromForm)}
				{@const topicSlug = resolveTopicSlug(topicIdFromForm)}
				{@const showFaqSection = !!topicIdFromForm}
				{@const showHowToSection = isBlogTopicEligibleForHowTo(topicSlug, topicIdFromForm)}
				{@const showProductSection = isBlogTopicEligibleForProduct(topicSlug, topicIdFromForm)}
				{@const showGuideTopic = isBlogTopicEligibleForGuide(topicSlug, topicIdFromForm)}
				{#if !!topicIdFromForm.trim()}
					<section class="space-y-4">
				<div class="mb-4">
					<h3 class="text-xl font-bold text-base-content">
						Structured SEO
					</h3>
					<p class="text-sm font-medium text-base-content/70">
						Optional audience card, FAQ, How-to steps, and product summary for any topic. Visible on the public post and included in JSON-LD when filled in. Feature Walkthroughs by Use Case posts add Guide on the BlogPosting automatically—no extra fields.
					</p>
					{#if showGuideTopic}
						<p class="text-sm text-base-content/60">
							This topic adds Guide structured data to the BlogPosting JSON-LD automatically; no additional fields are required below.
						</p>
					{/if}
				</div>
				<div class="divider"></div>

				{#if showFaqSection}
					<form.Field name="faq_items">
						{#snippet children(field)}
							<div class="rounded-lg border border-base-300 p-4">
								<FaqEditor
									faqs={field.state.value ?? []}
									onChange={(faqs) => field.handleChange(faqs.length > 0 ? faqs : null)}
									label="FAQ items"
									description="Questions stay plain text. Answers use Visual or HTML source so you can link Skill Builder and other first-party pages. JSON-LD stores the answer as plain text. Use the arrows on each card to reorder items."
									richTextAnswers={true}
									userId={userId}
									beforeInlineImageAction={guardBlogTopicForImages}
								/>
							</div>
						{/snippet}
					</form.Field>
				{/if}

				{#if showHowToSection}
					<form.Field name="howto_name">
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<Field.Label>How-to title</Field.Label>
								<Field.Description>
									Shown above the step list on the public post and as the HowTo name in JSON-LD. Leave empty to use the post title.
								</Field.Description>
								<input
									type="text"
									class="input input-bordered w-full"
									placeholder="Defaults to post title when empty"
									value={field.state.value ?? ''}
									maxlength={200}
									oninput={(e) => field.handleChange(e.currentTarget.value || null)}
								/>
							</div>
						{/snippet}
					</form.Field>
					<form.Field name="howto_steps">
						{#snippet children(field)}
							{@const steps = field.state.value ?? []}
							<div class="space-y-4">
								<div>
									<Field.Label>How-to steps</Field.Label>
									<Field.Description>
										Step name stays plain text. Instructions use Visual or HTML source for internal links. HowTo JSON-LD uses the stripped text.
									</Field.Description>
								</div>
								{#each steps as _step, index (index)}
									<div class="rounded-lg border border-base-300 p-4 space-y-3">
										<div class="flex items-center justify-between gap-2">
											<p class="text-sm font-medium text-base-content/80">Step {index + 1}</p>
											<Button
												type="button"
												variant="outline"
												size="sm"
												onclick={() => {
													const next = steps.filter((_, i) => i !== index);
													field.handleChange(next.length > 0 ? next : null);
												}}
											>
												Remove
											</Button>
										</div>
										<div class="flex flex-col gap-2">
											<Field.Label>Step name</Field.Label>
											<input
												type="text"
												class="input input-bordered w-full"
												placeholder="Enter step name"
												value={steps[index]?.name ?? ''}
												oninput={(e) => {
													const next = [...steps];
													next[index] = {
														...(next[index] ?? { name: '', text: '' }),
														name: e.currentTarget.value
													};
													field.handleChange(next);
												}}
											/>
										</div>
										<div class="flex flex-col gap-2">
											<Field.Label>Step text</Field.Label>
											<BlogRichTextField
												textareaId="howto-step-text-{index}"
												value={steps[index]?.text ?? ''}
												placeholder="Paste HTML or use Visual → link. Example: /tools/skill-builder"
												userId={userId}
												beforeInlineImageAction={guardBlogTopicForImages}
												onChange={(next) => {
													const updated = [...steps];
													updated[index] = {
														...(updated[index] ?? { name: '', text: '' }),
														text: next
													};
													field.handleChange(updated);
												}}
											/>
										</div>
									</div>
								{/each}
								<Button
									type="button"
									variant="outline"
									size="sm"
									onclick={() => {
										const next: BlogSeoHowtoStep[] = [
											...(steps ?? []),
											{ name: '', text: '' }
										];
										field.handleChange(next);
									}}
								>
									Add step
								</Button>
							</div>
						{/snippet}
					</form.Field>
				{/if}

				{#if showProductSection}
					<form.Field name="product">
						{#snippet children(field)}
							{@const product = field.state.value ?? emptyProductFields()}
							<div class="space-y-4">
								<div>
									<Field.Label>Product summary</Field.Label>
									<Field.Description>
										Name, description, and optional link shown on the post and in Product structured data. JSON-LD adds a free Offer and links OpenQuok&apos;s refund policy automatically.
									</Field.Description>
								</div>
								<div class="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
									<div class="flex flex-col gap-2">
										<Field.Label>Product name</Field.Label>
										<input
											type="text"
											class="input input-bordered w-full"
											placeholder="Enter product name"
											value={product.name ?? ''}
											oninput={(e) =>
												field.handleChange(
													normalizeProductFieldValue({
														...product,
														name: e.currentTarget.value
													})
												)}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Field.Label>Brand</Field.Label>
										<input
											type="text"
											class="input input-bordered w-full"
											placeholder="Enter brand name"
											value={product.brand ?? ''}
											oninput={(e) =>
												field.handleChange(
													normalizeProductFieldValue({
														...product,
														brand: e.currentTarget.value || null
													})
												)}
										/>
									</div>
								</div>
								<div class="flex flex-col gap-2">
									<Field.Label>Product description</Field.Label>
									<Textarea
										class="min-h-24"
										placeholder="Enter product description"
										value={product.description ?? ''}
										oninput={(e) =>
											field.handleChange(
												normalizeProductFieldValue({
													...product,
													description: e.currentTarget.value
												})
											)}
									/>
								</div>
								<div class="flex flex-col gap-2">
									<Field.Label>Product URL (optional)</Field.Label>
									<input
										type="url"
										class="input input-bordered w-full"
										placeholder="https://example.com/product"
										value={product.url ?? ''}
										oninput={(e) =>
											field.handleChange(
												normalizeProductFieldValue({
													...product,
													url: e.currentTarget.value || null
												})
											)}
									/>
								</div>
							</div>
						{/snippet}
					</form.Field>
				{/if}
					</section>
				{/if}
			{/snippet}
		</form.Subscribe>

		<section class="space-y-4">
			<div class="mb-4">
				<h3 class="text-xl font-bold text-base-content">
					Visuals</h3>
				<p class="text-sm font-medium text-base-content/70">
					Hero image for the post — upload a new file or choose one from the blog image library.</p>
			</div>
			<div class="divider"></div>
			<div class="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
				<form.Field name="hero_image_filename">
					{#snippet children(field)}
						<div class="flex flex-col gap-2">
							<Field.Label>Hero image filename</Field.Label>
							<Field.Description>
								Upload a hero image or choose from the blog image library. The storage path is saved on
								the post when you save.
							</Field.Description>
							{#if field.state.value}
								<p class="break-all font-mono text-xs text-base-content/70">
									Current file: {field.state.value}
								</p>
							{/if}
							<SupabaseImageUploadArea
								bind:this={heroImageUploadRef}
								duid={userId}
								url={field.state.value}
								width={1200}
								height={630}
								aspectRatio="1200/630"
								databaseName="blog_images"
								deletePreviousStorage={deletePreviousHeroInStorage}
								resetOnDestroy={false}
								beforeLocalFileSelect={guardBlogTopicForImages}
								onFormTouch={(url) => field.handleChange(url)}
								onPendingFileChange={(pending) => {
									hasPendingHeroFile = pending;
								}}
								uploadAreaVm={heroImagePresenter.uploadAreaVm}
								onLoadImage={handleLoadImageForBlogHeroImage}
								onUploadImage={handleUploadImageForBlogHeroImage}
								onToastMessageChange={(show) => (heroImagePresenter.uploadAreaVm.showToastMessage = show)}
								onReset={() => heroImagePresenter.reset()}
							/>
							<div class="flex items-center gap-3">
								<div class="bg-base-300 h-px flex-1"></div>
								<span class="text-base-content/50 text-xs">or</span>
								<div class="bg-base-300 h-px flex-1"></div>
							</div>
							<Button
								type="button"
								variant="outline"
								class="w-full sm:w-auto"
								disabled={saveBusy}
								onclick={() => (heroLibraryOpen = true)}
							>
								Choose from blog image library
							</Button>
							<BlogImageLibraryModal
								bind:open={heroLibraryOpen}
								disabled={saveBusy}
								onSelect={(path) => handleHeroLibrarySelect(path, field.handleChange)}
							/>
							<Field.Error errors={field.state.meta.errors as unknown as Array<{ message?: string }>} />
						</div>
					{/snippet}
				</form.Field>
			</div>
		</section>

		<form.Subscribe selector={(s) => s.values?.id}>
			{#snippet children(state)}
				{#if state && slugDisplay}
					<section class="space-y-4">
						<div class="mb-4">
							<h3 class="text-xl font-bold text-base-content">
								Other</h3>
							<p class="text-sm font-medium text-base-content/70">
								Fixed public URL path — it does not change when you edit the title.</p>
						</div>
						<div class="divider"></div>
						<div class="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
							<div class="flex flex-col gap-2">
							<Field.Label>Slug</Field.Label>
								<input
									id="blog-slug"
									type="text"
									class="input input-bordered w-full input-disabled"
									value={slugDisplay}
									disabled
									readonly
								/>
							</div>
						</div>
						<input type="hidden" name="id" value={state} />
					</section>
				{/if}
			{/snippet}
		</form.Subscribe>
	</form>
{/if}
