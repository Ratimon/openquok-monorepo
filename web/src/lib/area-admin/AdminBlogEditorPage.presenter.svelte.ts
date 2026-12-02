import type { BlogRepository } from '$lib/blogs/Blog.repository.svelte';
import type { ImageRepository } from '$lib/core/Image.repository.svelte';

import type {
	BlogPostEditorViewModel,
	BlogTopicViewModel
} from '$lib/blogs/GetBlog.presenter.svelte';
import type { BlogPostFormSchemaType } from '$lib/blogs/blog.types';
import { BLOG_IMAGES_BUCKET } from '$lib/blogs/constants/config';
import { extractBlogImageStoragePathsFromHtml } from '$lib/blogs/utils';
import { userFacingApiErrorMessage } from '$lib/core/HttpGateway';


export class AdminBlogEditorPagePresenter {
	public blogPost: BlogPostEditorViewModel | null = $state(null);
	public topicChoices: BlogTopicViewModel[] = $state([]);
	public loadingPost = $state(false);
	public loadingTopics = $state(false);
	public submitting = $state(false);
	public showToastMessage = $state(false);
	public toastMessage = $state('');
	public toastIsError = $state(false);
	/** Non-404 load failure (rate limit, 5xx, network) for the main error alert. */
	public pageLoadErrorMessage = $state<string | null>(null);
	/** After update: optional second toast for removed inline image storage cleanup. */
	public showStorageInlineToast = $state(false);
	public storageInlineToastMessage = $state('');
	public storageInlineToastIsError = $state(false);
	public redirectToManager = $state(false);

	constructor(
		private readonly blogRepository: BlogRepository,
		private readonly imageRepository: ImageRepository
	) {}

	private getOrphanedBlogImageStoragePaths(
		previousHtml: string,
		nextHtml: string,
		options?: { reservedStoragePaths?: Iterable<string> }
	): string[] {
		const prev = extractBlogImageStoragePathsFromHtml(previousHtml);
		const next = extractBlogImageStoragePathsFromHtml(nextHtml);
		const reserved = new Set(
			[...(options?.reservedStoragePaths ?? [])].map((p) => p.replace(/^\/+/, '').trim()).filter(Boolean)
		);
		const orphans: string[] = [];
		for (const p of prev) {
			if (!next.has(p) && !reserved.has(p)) orphans.push(p);
		}
		return orphans;
	}

	/** Remove `blog_images` objects that were only referenced by previous HTML and are gone from the new body (and not the hero). */
	private async deleteOrphanedInlineBlogImages(
		previousHtml: string,
		nextHtml: string,
		reservedHeroPath: string
	): Promise<{ deleted: number; failed: number }> {
		const reserved = reservedHeroPath.trim() ? [reservedHeroPath.trim()] : [];
		const orphans = this.getOrphanedBlogImageStoragePaths(previousHtml, nextHtml, {
			reservedStoragePaths: reserved
		});
		let deleted = 0;
		let failed = 0;
		for (const path of orphans) {
			const { success, message } = await this.imageRepository.deleteImage(BLOG_IMAGES_BUCKET, path);
			if (success) {
				deleted += 1;
			} else {
				failed += 1;
				console.warn('[AdminBlogEditor] Failed to delete removed inline image', path, message);
			}
		}
		return { deleted, failed };
	}

	private showErrorToast(message: string): void {
		this.toastMessage = message;
		this.toastIsError = true;
		this.showToastMessage = true;
	}

	/** Load a single post by id (for edit). Returns true if found, false if not found or failed. */
	async loadPostById(postId: string, fetch?: typeof globalThis.fetch): Promise<boolean> {
		this.loadingPost = true;
		this.pageLoadErrorMessage = null;
		try {
			const post = await this.blogRepository.getBlogPostById(postId, fetch);
			this.blogPost = post;
			return post != null;
		} catch (error) {
			this.blogPost = null;
			const message = userFacingApiErrorMessage(error, 'Could not load this blog post.');
			this.pageLoadErrorMessage = message;
			this.showErrorToast(message);
			return false;
		} finally {
			this.loadingPost = false;
		}
	}

	/** Load all topics for the topic dropdown. */
	async loadTopics(fetch?: typeof globalThis.fetch): Promise<BlogTopicViewModel[]> {
		this.loadingTopics = true;
		try {
			const topics = await this.blogRepository.getBlogTopics(fetch);
			this.topicChoices = topics;
			return topics;
		} catch (error) {
			this.topicChoices = [];
			const message = userFacingApiErrorMessage(error, 'Could not load blog topics.');
			if (!this.pageLoadErrorMessage) {
				this.pageLoadErrorMessage = message;
			}
			this.showErrorToast(message);
			return [];
		} finally {
			this.loadingTopics = false;
		}
	}

	/** Initial load: fetch post (if id) and topics. Call from page load. */
	async init(
		postId: string | undefined,
		fetch?: typeof globalThis.fetch
	): Promise<{ postFound: boolean; topics: BlogTopicViewModel[] }> {
		if (!postId) {
			this.blogPost = null;
		}
		let topics: BlogTopicViewModel[] = [];
		try {
			const loadPost = postId ? this.loadPostById(postId, fetch) : Promise.resolve(false);
			const [, loadedTopics] = await Promise.all([loadPost, this.loadTopics(fetch)]);
			topics = loadedTopics;
		} catch (error) {
			const message = userFacingApiErrorMessage(error, 'Could not load the blog editor.');
			this.pageLoadErrorMessage = message;
			this.showErrorToast(message);
			return { postFound: false, topics: [] };
		}
		const postFound = !postId || this.blogPost != null;
		return { postFound, topics };
	}

	/** Submit form: create or update. Sets toast and redirectToManager on success. */
	async submit(
		formData: BlogPostFormSchemaType,
		fetch?: typeof globalThis.fetch
	): Promise<void> {
		this.submitting = true;
		this.showToastMessage = false;
		this.showStorageInlineToast = false;
		try {
			const id = formData.id ?? '';
			const isUpdate = !!id && id.length > 0;
			const resultPm = isUpdate
				? await this.blogRepository.updateBlogPost(id, formData, fetch)
				: await this.blogRepository.createBlogPost(formData, fetch);

			if (resultPm.ok) {
				this.toastIsError = false;
				const { deleted, failed } = await this.deleteOrphanedInlineBlogImages(
					isUpdate ? (this.blogPost?.content ?? '') : '',
					formData.content ?? '',
					(formData.hero_image_filename ?? '').trim()
				);
				this.toastMessage = isUpdate ? 'Blog post updated.' : 'Blog post created.';
				this.showToastMessage = true;
				this.redirectToManager = true;

				if (isUpdate && (deleted > 0 || failed > 0)) {
					if (failed === 0) {
						this.storageInlineToastMessage =
							deleted === 1
								? 'Removed 1 unused inline image from storage.'
								: `Removed ${deleted} unused inline images from storage.`;
						this.storageInlineToastIsError = false;
					} else {
						this.storageInlineToastIsError = true;
						if (deleted === 0) {
							this.storageInlineToastMessage =
								failed === 1
									? 'Could not delete 1 removed inline image from storage.'
									: `Could not delete ${failed} removed inline images from storage.`;
						} else {
							this.storageInlineToastMessage = `Removed ${deleted} from storage; ${failed} could not be deleted.`;
						}
					}
					this.showStorageInlineToast = true;
				}
			} else {
				this.toastMessage = resultPm.error ?? 'Something went wrong.';
				this.toastIsError = true;
				this.showToastMessage = true;
			}
		} finally {
			this.submitting = false;
		}
	}

	/** Map current blog post to form default values. */
	getFormDefaults(): Partial<BlogPostFormSchemaType> {
		const p = this.blogPost;
		if (!p) {
			return {
				title: '',
				description: '',
				content: '',
				topic_id: '',
				hero_image_filename: '',
				is_sponsored: false,
				is_featured: false,
				is_user_published: false,
				is_admin_approved: false,
				faq_items: null,
				howto_name: null,
				howto_steps: null,
				product: null,
				audience_card: null,
				reading_time_minutes: null
			};
		}
		return {
			id: p.id,
			title: p.title,
			description: p.description ?? '',
			content: p.content ?? '',
			topic_id: p.topicId,
			hero_image_filename: p.heroImageFilename ?? '',
			is_sponsored: p.isSponsored,
			is_featured: p.isFeatured,
			is_user_published: p.isUserPublished,
			is_admin_approved: p.isAdminApproved,
			faq_items: p.faqItems?.length ? [...p.faqItems] : null,
			howto_name: p.howtoName?.trim() || null,
			howto_steps: p.howtoSteps?.length ? [...p.howtoSteps] : null,
			product: p.product ?? null,
			audience_card: p.audienceCard ?? null,
			reading_time_minutes: p.readingTimeMinutes ?? null
		};
	}
}
