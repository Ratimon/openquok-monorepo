import type { IntegrationEditorMode } from '$lib/integrations/integrationEditorMode';
import { normalizeIntegrationEditorMode } from '$lib/integrations/integrationEditorMode';
import type { IntegrationCatalogCustomField } from '$lib/integrations/utils/credentialsConnect';

import { ApiError } from '$lib/core/HttpGateway';
import {
	parseChannelCapLimitKind,
	type ChannelCapLimitKind
} from '$lib/ui/components/channels/channelCapContext';
import { normalizeCatalogCustomFields } from '$lib/integrations/utils/credentialsConnect';
import { userFacingChannelDeleteError } from '$lib/integrations/utils/userFacingChannelDeleteError';

export type { IntegrationCatalogCustomField } from '$lib/integrations/utils/credentialsConnect';

export type SocialProviderIdentifier = string;

/** Rows returned on `pages` after Instagram (Business) OAuth (same shape as the former list endpoint). */
export type InstagramBusinessConnectPageRow = {
	id: string;
	pageId: string;
	name: string;
	pictureUrl: string;
};

/** Rows returned on `pages` after Facebook OAuth. */
export type FacebookConnectPageRow = {
	id: string;
	name: string;
	pictureUrl: string;
	username?: string;
};

/** Programmer model for a catalog integration entry (returned by repository). */
export interface IntegrationCatalogItemProgrammerModel {
	identifier: string;
	name: string;
	toolTip?: string;
	editor?: IntegrationEditorMode;
	isExternal?: boolean;
	isWeb3?: boolean;
	isChromeExtension?: boolean;
	extensionCookies?: unknown;
	customFields?: IntegrationCatalogCustomField[];
}

export interface GetIntegrationsCatalogResponseDto {
	success?: boolean;
	data?: {
		social?: IntegrationCatalogItemProgrammerModel[];
		article?: IntegrationCatalogItemProgrammerModel[]
	};
	[key: string]: unknown;
}

/** Programmer model for a connected integration list entry (returned by repository). */
export interface ConnectedIntegrationProgrammerModel {
	id: string;
	internalId: string;
	name: string;
	identifier: string;
	picture: string | null;
	disabled: boolean;
	editor: IntegrationEditorMode;
	type: string;
	inBetweenSteps: boolean;
	refreshNeeded: boolean;
	isCustomFields: boolean;
	customFields?: IntegrationCatalogCustomField[];
	display: string | null;
	time: unknown[];
	changeProfilePicture: boolean;
	changeNickName: boolean;
	/** Instead of customer, Workspace channel group assigned to this integration (UI term: group). */
	group: { id: string; name: string } | null;
	additionalSettings: string;
}

export interface GetAuthorizeUrlResponseDto {
	/** legacy: `{ url }` */
	url?: string;
	err?: boolean;
	/** current backend: `{ success: true, data: { url } }` */
	success?: boolean;
	data?: {
		url?: string;
		err?: boolean;
	};
	[key: string]: unknown;
}

export interface ConnectSocialProgrammerModel {
	state: string;
	code: string;
	timezone: string;
	refresh?: string;
}

/** Payload returned after POST `/integrations/social-connect/:provider` succeeds. */
export interface ConnectSocialSuccessProgrammerModel {
	id: string;
	organizationId: string;
	internalId: string;
	name: string;
	picture: string | null;
	providerIdentifier: string;
	type: string;
	disabled: boolean;
	inBetweenSteps: boolean;
	refreshNeeded: boolean;
	onboarding: boolean;
	/** Signed JWT for the browser extension refresh loop (chrome-extension providers only). */
	extensionToken?: string;
	pages?: InstagramBusinessConnectPageRow[] | FacebookConnectPageRow[];
}

export interface ConnectSocialResponseDto {
	success?: boolean;
	data?: ConnectSocialSuccessProgrammerModel;
	message?: string;
	[key: string]: unknown;
}

export interface GetIntegrationListResponseDto {
	success?: boolean;
	data?: { integrations?: ConnectedIntegrationProgrammerModel[] };
	[key: string]: unknown;
}

/** One @-mention suggestion from `POST /integrations/mentions`. */
export type IntegrationMentionProgrammerModel = {
	id: string;
	label: string;
	image: string;
	doNotCache?: boolean;
};

export interface SearchIntegrationMentionsResponseDto {
	success?: boolean;
	data?: {
		mentions?: IntegrationMentionProgrammerModel[] | { none: true };
	};
	message?: string;
	[key: string]: unknown;
}

export interface IntegrationsConfig {
	endpoints: {
		catalog: string;
		socialAuthorize: (provider: SocialProviderIdentifier) => string;
		connectSocial: (provider: SocialProviderIdentifier) => string;
		listByOrganization: string;
		customers: string;
		integrationGroup: (integrationId: string) => string;
		disable: string;
		enable: string;
		deleteChannel: string;
		providerConnect: (integrationId: string) => string;
		publicProviderConnect: (integrationId: string) => string;
		postingTimes: (integrationId: string) => string;
		internalPlugs: (providerIdentifier: string) => string;
		triggerTool: (integrationId: string) => string;
		mentions: string;
		connectPrefill: (providerIdentifier: string) => string;
	};
}

/** Hung catalog/list reads should fail fast (launch showcase channel step). */
const INTEGRATIONS_READ_TIMEOUT_MS = 30_000;

export type IntegrationsCatalogReadOptions = {
	timeoutMs?: number;
	/** When true, reject instead of returning an empty list (launch showcase channel loader). */
	throwOnError?: boolean;
};

function integrationsReadTimeoutMs(options?: IntegrationsCatalogReadOptions): number {
	return options?.timeoutMs ?? INTEGRATIONS_READ_TIMEOUT_MS;
}

function rejectIntegrationsReadIfRequested(
	options: IntegrationsCatalogReadOptions | undefined,
	error: unknown
): never | void {
	if (options?.throwOnError) {
		throw error;
	}
}

function rejectIntegrationsReadWithMessage(
	options: IntegrationsCatalogReadOptions | undefined,
	message: string
): never | void {
	if (options?.throwOnError) {
		throw new Error(message);
	}
}

export class IntegrationsRepository {
	constructor(
		private readonly httpGateway: HttpGateway,
		private readonly config: IntegrationsConfig
	) {}

	public async getCatalog(
		options?: IntegrationsCatalogReadOptions
	): Promise<IntegrationCatalogItemProgrammerModel[]> {
		try {
			const { ok, data: dto } =
				await this.httpGateway.get<GetIntegrationsCatalogResponseDto>(this.config.endpoints.catalog, undefined, {
					withCredentials: true,
					timeout: integrationsReadTimeoutMs(options)
				});
			if (ok) {
				const withCustomFields = (
					rows: IntegrationCatalogItemProgrammerModel[]
				): IntegrationCatalogItemProgrammerModel[] =>
					rows.map((item) => ({
						...item,
						customFields: normalizeCatalogCustomFields(item.customFields)
					}));
				// backend: `{ success: true, data: { social: [...] } }`
				if (dto?.success === true && Array.isArray(dto?.data?.social)) {
					return withCustomFields(dto.data.social);
				}
				// legacy fallbacks (keep flexible)
				if (Array.isArray(dto)) {
					return withCustomFields(dto as unknown as IntegrationCatalogItemProgrammerModel[]);
				}
				if (Array.isArray((dto as { integrations?: unknown })?.integrations)) {
					return withCustomFields(
						(dto as { integrations: IntegrationCatalogItemProgrammerModel[] }).integrations
					);
				}
			}
			rejectIntegrationsReadWithMessage(options, 'Failed to load integration catalog.');
			return [];
		} catch (error) {
			rejectIntegrationsReadIfRequested(options, error);
			return [];
		}
	}

	public async getAuthorizeUrl(params: {
		organizationId: string;
		provider: SocialProviderIdentifier;
		refresh?: string;
		onboarding?: string;
		externalUrl?: string;
	}): Promise<{ url: string } | { error: string }> {
		try {
			const path = this.config.endpoints.socialAuthorize(params.provider);
			const { ok, data: dto } =
				await this.httpGateway.get<GetAuthorizeUrlResponseDto>(
					path,
					{
						organizationId: params.organizationId,
						...(params.refresh && { refresh: params.refresh }),
						...(params.onboarding && { onboarding: params.onboarding }),
						...(params.externalUrl && { externalUrl: params.externalUrl })
					},
					{ withCredentials: true }
				);
			if (ok) {
				// backend currently wraps: `{ success: true, data: { url } }`
				const url = dto?.data?.url ?? dto?.url;
				if (url) return { url };
				// If backend returns `{ err: true }` inside `data`, surface a better message.
				if (dto?.data?.err || dto?.err) {
					return { error: 'Failed to generate an authorization URL (provider returned an error).' };
				}
			}
			return { error: 'Failed to generate an authorization URL.' };
		} catch (error) {
			if (
				error instanceof ApiError &&
				typeof error.data === 'object' &&
				error.data !== null &&
				'message' in error.data
			) {
				return { error: String((error.data as { message: string }).message) };
			}
			return { error: 'Failed to generate an authorization URL.' };
		}
	}

	public async connectSocial(
		provider: SocialProviderIdentifier,
		body: ConnectSocialProgrammerModel
	): Promise<{ ok: true; data: ConnectSocialSuccessProgrammerModel } | { ok: false; error: string }> {
		try {
			const { ok, data: dto } =
				await this.httpGateway.post<ConnectSocialResponseDto>(
					this.config.endpoints.connectSocial(provider),
					body,
					{ withCredentials: true }
				);
			if (ok && dto?.success === true && dto.data) {
				return { ok: true, data: dto.data };
			}
			const message =
				typeof dto?.message === 'string'
					? dto.message
					: typeof (dto as { error?: string })?.error === 'string'
						? (dto as { error: string }).error
						: null;
			return { ok: false, error: message || 'Failed to connect integration.' };
		} catch (error) {
			if (
				error instanceof ApiError &&
				typeof error.data === 'object' &&
				error.data !== null &&
				('message' in error.data || 'msg' in error.data)
			) {
				return {
					ok: false,
					error: String(
						(error.data as { message?: string; msg?: string }).message ??
							(error.data as { message?: string; msg?: string }).msg
					)
				};
			}
			return { ok: false, error: 'Failed to connect integration.' };
		}
	}

	public async listConnectedIntegrations(
		organizationId: string,
		options?: IntegrationsCatalogReadOptions
	): Promise<ConnectedIntegrationProgrammerModel[]> {
		try {
			const { ok, data: dto } =
				await this.httpGateway.get<GetIntegrationListResponseDto>(
					this.config.endpoints.listByOrganization,
					{ organizationId },
					{ withCredentials: true, timeout: integrationsReadTimeoutMs(options) }
				);
			const list = dto?.data?.integrations;
			if (ok && dto?.success === true && Array.isArray(list)) {
				return list.map((row) => {
					const raw = row as Omit<ConnectedIntegrationProgrammerModel, 'group'> & {
						customer?: { id: string; name: string } | null;
						group?: { id: string; name: string } | null;
					};
					const { customer, group: groupFromPayload, ...rest } = raw;
					return {
						...rest,
						editor: normalizeIntegrationEditorMode(rest.editor),
						refreshNeeded: Boolean(rest.refreshNeeded),
						group: groupFromPayload ?? customer ?? null
					} satisfies ConnectedIntegrationProgrammerModel;
				});
			}
			rejectIntegrationsReadWithMessage(options, 'Failed to load connected integrations.');
			return [];
		} catch (error) {
			rejectIntegrationsReadIfRequested(options, error);
			return [];
		}
	}

	public async deleteChannel(params: {
		organizationId: string;
		integrationId: string;
	}): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			await this.httpGateway.delete(this.config.endpoints.deleteChannel, {
				data: { organizationId: params.organizationId, id: params.integrationId },
				withCredentials: true
			});
			return { ok: true };
		} catch (error) {
			const status = error instanceof ApiError ? error.status : undefined;
			let message = 'Could not remove this channel.';
			if (
				error instanceof ApiError &&
				typeof error.data === 'object' &&
				error.data !== null &&
				('message' in error.data || 'msg' in error.data)
			) {
				message = String(
					(error.data as { message?: string; msg?: string }).message ??
						(error.data as { message?: string; msg?: string }).msg
				);
			}
			return { ok: false, error: userFacingChannelDeleteError(message, status) };
		}
	}

	/** POST `/integrations/provider/:id/connect` — provider-specific body (e.g. Instagram Business: `pageId`, `id`). */
	public async saveProviderPage(params: {
		organizationId: string;
		integrationId: string;
		pageId: string;
		id: string;
		/** Required only for the no-auth public route when the user has no session. */
		oauthState?: string;
	}): Promise<
		| { ok: true }
		| {
				ok: false;
				error: string;
				errorCode?: string;
				conflictIntegrationId?: string;
				existingProviderIdentifier?: string;
			}
	> {
		try {
			const { organizationId, integrationId, pageId, id, oauthState } = params;
			const usePublicOAuthStateRoute = Boolean(oauthState?.trim());
			const payload = usePublicOAuthStateRoute
				? { state: oauthState!.trim(), pageId, id }
				: { organizationId, pageId, id };
			const endpoint = usePublicOAuthStateRoute
				? this.config.endpoints.publicProviderConnect(integrationId)
				: this.config.endpoints.providerConnect(integrationId);
			const { ok, data: dto } = await this.httpGateway.post<{
				success?: boolean;
				data?: { success?: boolean };
			}>(
				endpoint,
				payload,
				{ withCredentials: true }
			);
			if (ok && dto?.success === true && dto.data?.success === true) return { ok: true };
			return { ok: false, error: 'Could not complete channel setup.' };
		} catch (error) {
			const parsed = this.parseSaveProviderPageError(error);
			return { ok: false, ...parsed };
		}
	}

	private parseSaveProviderPageError(error: unknown): {
		error: string;
		errorCode?: string;
		conflictIntegrationId?: string;
		existingProviderIdentifier?: string;
	} {
		const fallback = { error: 'Could not complete channel setup.' };
		if (!(error instanceof ApiError) || typeof error.data !== 'object' || error.data === null) {
			return fallback;
		}

		const body = error.data as Record<string, unknown>;
		const message = String(body.message ?? body.msg ?? fallback.error);
		const errObj = body.error;
		if (typeof errObj !== 'object' || errObj === null) {
			return { error: message };
		}

		const details = errObj as Record<string, unknown>;
		return {
			error: message,
			...(typeof details.errorCode === 'string' ? { errorCode: details.errorCode } : {}),
			...(typeof details.existingIntegrationId === 'string'
				? { conflictIntegrationId: details.existingIntegrationId }
				: {}),
			...(typeof details.existingProviderIdentifier === 'string'
				? { existingProviderIdentifier: details.existingProviderIdentifier }
				: {})
		};
	}

	public async listChannelCustomers(organizationId: string): Promise<{ id: string; name: string }[]> {
		try {
			const { ok, data: dto } = await this.httpGateway.get<{
				success?: boolean;
				data?: { customers?: { id: string; name: string }[] };
			}>(this.config.endpoints.customers, { organizationId }, { withCredentials: true });
			const list = dto?.data?.customers;
			if (ok && dto?.success === true && Array.isArray(list)) return list;
			return [];
		} catch {
			return [];
		}
	}

	public async createChannelCustomer(params: {
		organizationId: string;
		name: string;
	}): Promise<{ ok: true; id: string; name: string } | { ok: false; error: string }> {
		try {
			const { ok, data: dto } = await this.httpGateway.post<{
				success?: boolean;
				data?: { id: string; name: string };
				message?: string;
			}>(this.config.endpoints.customers, params, { withCredentials: true });
			if (ok && dto?.success === true && dto.data?.id && dto.data?.name) {
				return { ok: true, id: dto.data.id, name: dto.data.name };
			}
			const message = typeof dto?.message === 'string' ? dto.message : null;
			return { ok: false, error: message || 'Could not create channel group.' };
		} catch (error) {
			if (
				error instanceof ApiError &&
				typeof error.data === 'object' &&
				error.data !== null &&
				('message' in error.data || 'msg' in error.data)
			) {
				return {
					ok: false,
					error: String(
						(error.data as { message?: string; msg?: string }).message ??
							(error.data as { message?: string; msg?: string }).msg
					)
				};
			}
			return { ok: false, error: 'Could not create channel group.' };
		}
	}

	public async assignChannelCustomer(params: {
		organizationId: string;
		integrationId: string;
		customerId: string | null;
	}): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			const { organizationId, integrationId, customerId } = params;
			const { ok, data: dto } = await this.httpGateway.put<{
				success?: boolean;
				message?: string;
			}>(
				this.config.endpoints.integrationGroup(integrationId),
				{ organizationId, customerId },
				{ withCredentials: true }
			);
			if (ok && dto?.success === true) return { ok: true };
			const message = typeof dto?.message === 'string' ? dto.message : null;
			return { ok: false, error: message || 'Could not update channel group.' };
		} catch (error) {
			if (
				error instanceof ApiError &&
				typeof error.data === 'object' &&
				error.data !== null &&
				('message' in error.data || 'msg' in error.data)
			) {
				return {
					ok: false,
					error: String(
						(error.data as { message?: string; msg?: string }).message ??
							(error.data as { message?: string; msg?: string }).msg
					)
				};
			}
			return { ok: false, error: 'Could not update channel group.' };
		}
	}

	public async setIntegrationPostingTimes(params: {
		organizationId: string;
		integrationId: string;
		time: { time: number }[];
	}): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			const { ok, data: dto } = await this.httpGateway.post<{
				success?: boolean;
				data?: { ok?: boolean };
				message?: string;
			}>(
				this.config.endpoints.postingTimes(params.integrationId),
				{ time: params.time },
				{ withCredentials: true, params: { organizationId: params.organizationId } }
			);
			if (ok && dto?.success === true && dto.data?.ok === true) return { ok: true };
			const message = typeof dto?.message === 'string' ? dto.message : null;
			return { ok: false, error: message || 'Could not save time slots.' };
		} catch (error) {
			if (
				error instanceof ApiError &&
				typeof error.data === 'object' &&
				error.data !== null &&
				('message' in error.data || 'msg' in error.data)
			) {
				return {
					ok: false,
					error: String(
						(error.data as { message?: string; msg?: string }).message ??
							(error.data as { message?: string; msg?: string }).msg
					)
				};
			}
			return { ok: false, error: 'Could not save time slots.' };
		}
	}

	public async setChannelDisabled(params: {
		organizationId: string;
		integrationId: string;
		disabled: boolean;
	}): Promise<
		{ ok: true } | { ok: false; error: string; limitKind?: ChannelCapLimitKind }
	> {
		try {
			const url = params.disabled ? this.config.endpoints.disable : this.config.endpoints.enable;
			await this.httpGateway.post(url, { organizationId: params.organizationId, id: params.integrationId }, {
				withCredentials: true
			});
			return { ok: true };
		} catch (error) {
			if (
				error instanceof ApiError &&
				typeof error.data === 'object' &&
				error.data !== null &&
				('message' in error.data || 'msg' in error.data || 'error' in error.data)
			) {
				const body = error.data as {
					message?: string;
					msg?: string;
					error?: { type?: string; message?: string };
				};
				const apiMessage = String(
					body.message ??
						body.msg ??
						body.error?.message ??
						'Could not update this channel.'
				);
				const limitKind =
					body.error?.type === 'SubscriptionError'
						? parseChannelCapLimitKind(apiMessage)
						: undefined;
				return { ok: false, error: apiMessage, limitKind };
			}
			return { ok: false, error: 'Could not update this channel.' };
		}
	}

	public async getInternalPlugDefinitions(
		organizationId: string,
		providerIdentifier: string
	): Promise<
		Array<{
			identifier: string;
			methodName: string;
			title: string;
			description: string;
			pickIntegration?: string[];
			fields?: Array<{
				name: string;
				description: string;
				type: string;
				placeholder: string;
			}>;
		}>
	> {
		try {
			const path = this.config.endpoints.internalPlugs(providerIdentifier);
			const { ok, data: dto } = await this.httpGateway.get<{
				success?: boolean;
				data?: {
					internalPlugs?: Array<{
						identifier: string;
						methodName: string;
						title: string;
						description: string;
						pickIntegration?: string[];
						fields?: Array<{
							name: string;
							description: string;
							type: string;
							placeholder: string;
						}>;
					}>;
				};
			}>(path, { organizationId }, { withCredentials: true });
			const plugs = dto?.data?.internalPlugs;
			if (ok && dto?.success === true && Array.isArray(plugs)) return plugs;
			return [];
		} catch {
			return [];
		}
	}

	/** GET `/integrations/connect-prefill/:provider?field=&value=` — credentials connect form prefill. */
	public async connectPrefill(
		providerIdentifier: string,
		field: string,
		value: string
	): Promise<
		| { ok: true; skipped: true }
		| { ok: true; updates: Record<string, string>; did?: string }
		| { ok: false; error: string }
	> {
		try {
			const path = this.config.endpoints.connectPrefill(providerIdentifier);
			const { ok, data: dto } = await this.httpGateway.get<{
				success?: boolean;
				data?: { skipped?: true; updates?: Record<string, string>; did?: string };
				message?: string;
			}>(path, { field, value }, { withCredentials: true });
			if (ok && dto?.success === true && dto.data?.skipped === true) {
				return { ok: true, skipped: true };
			}
			const updates = dto?.data?.updates;
			if (ok && dto?.success === true && updates && typeof updates === 'object') {
				return { ok: true, updates, did: dto.data?.did };
			}
			const message = typeof dto?.message === 'string' ? dto.message : null;
			return { ok: false, error: message || 'Connect prefill failed.' };
		} catch (e) {
			if (e instanceof ApiError && typeof e.message === 'string') {
				return { ok: false, error: e.message };
			}
			return { ok: false, error: 'Connect prefill failed.' };
		}
	}

	/** POST `/integrations/mentions` — provider @-mention autocomplete for a connected channel. */
	public async searchIntegrationMentions(
		organizationId: string,
		integrationId: string,
		query: string
	): Promise<{ ok: true; mentions: IntegrationMentionProgrammerModel[] } | { ok: false; error: string }> {
		try {
			const { ok, data: searchMentionsDto } =
				await this.httpGateway.post<SearchIntegrationMentionsResponseDto>(
					this.config.endpoints.mentions,
					{ organizationId, integrationId, query },
					{ withCredentials: true }
				);
			const mentions = searchMentionsDto?.data?.mentions;
			if (ok && searchMentionsDto?.success === true) {
				if (Array.isArray(mentions)) {
					return { ok: true, mentions };
				}
				return { ok: true, mentions: [] };
			}
			const message = typeof searchMentionsDto?.message === 'string' ? searchMentionsDto.message : null;
			return { ok: false, error: message || 'Could not search mentions.' };
		} catch (error) {
			if (
				error instanceof ApiError &&
				typeof error.data === 'object' &&
				error.data !== null &&
				('message' in error.data || 'msg' in error.data)
			) {
				return {
					ok: false,
					error: String(
						(error.data as { message?: string; msg?: string }).message ??
							(error.data as { message?: string; msg?: string }).msg
					)
				};
			}
			return { ok: false, error: 'Could not search mentions.' };
		}
	}

	public async triggerIntegrationTool(params: {
		organizationId: string;
		integrationId: string;
		methodName: string;
		data?: Record<string, unknown>;
	}): Promise<{ ok: true; output: unknown } | { ok: false; error: string }> {
		try {
			const path = this.config.endpoints.triggerTool(params.integrationId);
			const { ok, data: dto } = await this.httpGateway.post<{
				success?: boolean;
				data?: { output?: unknown };
				message?: string;
			}>(
				path,
				{ methodName: params.methodName, data: params.data ?? {} },
				{ withCredentials: true, params: { organizationId: params.organizationId } }
			);
			if (ok && dto?.success === true) {
				return { ok: true, output: dto.data?.output };
			}
			return { ok: false, error: dto?.message ?? 'Tool invocation failed.' };
		} catch (error) {
			if (error instanceof ApiError) {
				const msg =
					typeof error.data === 'object' && error.data !== null
						? String((error.data as { message?: string }).message ?? error.message)
						: error.message;
				return { ok: false, error: msg };
			}
			return { ok: false, error: 'Tool invocation failed.' };
		}
	}
}

