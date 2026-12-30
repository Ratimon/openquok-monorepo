import type { HttpGateway } from '$lib/core/HttpGateway';

/** Supabase Storage buckets exposed by `/api/v1/image/*`. */
export type DatabaseName =
	| 'avatars'
	| 'blog_images'
	| 'link_directory_logos'
	| 'auto_launch_profile_media';

export interface ImageUploadResponseDto {
	success: boolean;
	data: {
		filePath: string;
	};
	message: string;
}

export interface ImageProgrammerModel {
	blob: Blob;
}

export interface ImageUploadProgrammerModel {
	success: boolean;
	data: {
		filePath: string;
	};
	message: string;
}

export interface ImageDeleteResponseDto {
	success: boolean;
	message: string;
}

export interface ImageDeleteProgrammerModel {
	success: boolean;
	message: string;
}

export interface BlogImageLibraryItemDto {
	storagePath: string;
	name: string;
	createdAt?: string;
}

export interface ListBlogImagesResponseDto {
	success: boolean;
	data?: {
		items: BlogImageLibraryItemDto[];
		page: number;
		limit: number;
		hasMore?: boolean;
		total?: number;
	};
}

export interface ListBlogImagesProgrammerModel {
	items: BlogImageLibraryItemDto[];
	page: number;
	limit: number;
	hasMore: boolean;
}

export interface ImageConfig {
	endpoints: {
		getImageBlob: string;
		uploadImage: string;
		deleteImage: string;
		proxyImage: string;
		externalProxyImage: string;
		integrationAvatar: string;
		listBlogImages: string;
	};
}

/** Max file size for upload (4MB). Vercel serverless body limit is 4.5MB; multipart overhead keeps us under. */
export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Mirrored integration avatars in the `avatars` bucket (`integration-profiles/...`). */
export const INTEGRATION_PROFILE_STORAGE_PREFIX = 'integration-profiles';

export function isIntegrationProfileStoragePath(url: string | null | undefined): boolean {
	return typeof url === 'string' && url.startsWith(`${INTEGRATION_PROFILE_STORAGE_PREFIX}/`);
}

function hostnameIsOrUnder(hostname: string, root: string): boolean {
	return hostname === root || hostname.endsWith(`.${root}`);
}

/**
 * Instagram and LinkedIn CDN avatars often 403 when hotlinked from the browser.
 * Fetch them via {@link ImageRepository.fetchExternalProxiedImageBlob} (authenticated POST).
 *
 * Facebook signed CDNs 403 from our API IPs; list rows use Graph `/picture` so the browser
 * can follow a fresh redirect. Do not send Facebook URLs through this proxy.
 * Keep host matching in sync with `backend/utils/images/allowedExternalImageHosts.ts`.
 */
export function integrationProfilePictureNeedsAuthenticatedProxy(url: string): boolean {
	try {
		const h = new URL(url).hostname.toLowerCase();
		return hostnameIsOrUnder(h, 'cdninstagram.com') || hostnameIsOrUnder(h, 'licdn.com');
	} catch {
		return false;
	}
}

export class ImageRepository {
	constructor(
		private readonly httpGateway: HttpGateway,
		private readonly config: ImageConfig
	) {}

	public async getImageBlobByUrl(databaseName: DatabaseName, imageUrl: string): Promise<ImageProgrammerModel | null> {
		try {
			const params = new URLSearchParams({ databaseName, imageUrl });
			const { data, ok } = await this.httpGateway.get<Blob>(
				`${this.config.endpoints.getImageBlob}?${params.toString()}`,
				undefined,
				{
					responseType: 'blob',
					headers: { Accept: '*/*' }
				}
			);

			if (!ok || !data) return null;
			return { blob: data };
		} catch {
			return null;
		}
	}

	public async uploadImage(
		databaseName: DatabaseName,
		imageFile: File,
		uid: string
	): Promise<ImageUploadProgrammerModel> {
		if (imageFile.size > MAX_IMAGE_UPLOAD_BYTES) {
			return {
				success: false,
				data: { filePath: '' },
				message: `Image must be 4 MB or smaller (file is ${(imageFile.size / (1024 * 1024)).toFixed(1)} MB).`
			};
		}

		try {
			const formData = new FormData();
			formData.append('databaseName', databaseName);
			formData.append('imageFile', imageFile);
			// Backend uses JWT auth uid for the storage path (may differ from public.users.id from /me).
			formData.append('uid', uid);

			const { data: imageUploadDto, ok } = await this.httpGateway.post<ImageUploadResponseDto>(
				this.config.endpoints.uploadImage,
				formData,
				{ withCredentials: true }
			);

			if (ok && imageUploadDto?.data) {
				return { success: true, data: imageUploadDto.data, message: imageUploadDto.message };
			}

			return { success: false, data: { filePath: '' }, message: 'Error uploading image' };
		} catch (error) {
			return {
				success: false,
				data: { filePath: '' },
				message: error instanceof Error ? error.message : 'Error uploading image'
			};
		}
	}

	/** Paginated `blog_images` bucket listing for blog CMS editors (`GET .../image/blog-library`). */
	public async listBlogImages(params: {
		page?: number;
		limit?: number;
		search?: string;
	} = {}): Promise<ListBlogImagesProgrammerModel> {
		const page = params.page ?? 1;
		const limit = params.limit ?? 48;

		try {
			const query: Record<string, string | number> = { page, limit };
			const trimmedSearch = params.search?.trim();
			if (trimmedSearch) {
				query.search = trimmedSearch;
			}

			const { data: listBlogImagesDto, ok } = await this.httpGateway.get<ListBlogImagesResponseDto>(
				this.config.endpoints.listBlogImages,
				query,
				{ withCredentials: true }
			);

			if (ok && listBlogImagesDto?.data) {
				return {
					items: listBlogImagesDto.data.items ?? [],
					page: listBlogImagesDto.data.page ?? page,
					limit: listBlogImagesDto.data.limit ?? limit,
					hasMore: listBlogImagesDto.data.hasMore ?? false
				};
			}

			return { items: [], page, limit, hasMore: false };
		} catch {
			return { items: [], page, limit, hasMore: false };
		}
	}

	public async deleteImage(databaseName: DatabaseName, imagePath: string): Promise<ImageDeleteProgrammerModel> {
		try {
			const { data: deleteResponse, ok } = await this.httpGateway.delete<ImageDeleteResponseDto>(
				this.config.endpoints.deleteImage,
				{ data: { databaseName, imagePath } }
			);

			if (ok) return { success: true, message: deleteResponse.message };
			return { success: false, message: deleteResponse?.message || 'Error deleting image' };
		} catch (error) {
			return { success: false, message: error instanceof Error ? error.message : 'Error deleting image' };
		}
	}

	public async proxyImage(url: string): Promise<Blob | null> {
		try {
			const { data, ok } = await this.httpGateway.get<Blob>(this.config.endpoints.proxyImage, { url }, {
				responseType: 'blob',
				headers: { Accept: '*/*' }
			});

			if (!ok || !data) return null;
			return data;
		} catch {
			return null;
		}
	}

	/**
	 * Allowlisted CDN avatar proxy (`POST .../image/external-proxy`); requires Bearer auth via HttpGateway interceptors.
	 * Body `{ url }` avoids WAF blocks on long signed CDN query strings. GET remains supported on the API.
	 */
	public async fetchExternalProxiedImageBlob(remoteUrl: string): Promise<Blob | null> {
		try {
			const { data, ok } = await this.httpGateway.post<Blob>(
				this.config.endpoints.externalProxyImage,
				{ url: remoteUrl },
				{
					responseType: 'blob',
					headers: { Accept: '*/*' },
					timeout: 20_000
				}
			);

			if (!ok || !data) return null;
			return data;
		} catch {
			return null;
		}
	}

	/** Provider OAuth avatar (`GET .../image/integration-avatar`); for expired LinkedIn / Meta CDN URLs. */
	public async fetchIntegrationAvatarBlob(
		organizationId: string,
		integrationId: string
	): Promise<Blob | null> {
		try {
			const params = new URLSearchParams({ organizationId, integrationId });
			const { data, ok } = await this.httpGateway.get<Blob>(
				`${this.config.endpoints.integrationAvatar}?${params.toString()}`,
				undefined,
				{
					responseType: 'blob',
					headers: { Accept: '*/*' }
				}
			);

			if (!ok || !data) return null;
			return data;
		} catch {
			return null;
		}
	}
}
