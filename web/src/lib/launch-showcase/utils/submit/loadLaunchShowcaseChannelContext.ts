import type {
	ConnectedIntegrationProgrammerModel,
	IntegrationCatalogItemProgrammerModel,
	IntegrationsCatalogReadOptions
} from '$lib/integrations/Integrations.repository.svelte';
import { userFacingApiErrorMessage } from '$lib/core/HttpGateway';

export const DEFAULT_LAUNCH_SHOWCASE_CHANNEL_LOAD_TIMEOUT_MS = 30_000;

export type LaunchShowcaseChannelContextRepository = {
	getCatalog: (options?: IntegrationsCatalogReadOptions) => Promise<IntegrationCatalogItemProgrammerModel[]>;
	listConnectedIntegrations: (
		organizationId: string,
		options?: IntegrationsCatalogReadOptions
	) => Promise<ConnectedIntegrationProgrammerModel[]>;
};

export type LaunchShowcaseChannelContextFlight = {
	bump: () => number;
	isCurrent: (loadId: number) => boolean;
};

export function createLaunchShowcaseChannelContextFlight(): LaunchShowcaseChannelContextFlight {
	let latestLoadId = 0;
	return {
		bump: () => {
			latestLoadId += 1;
			return latestLoadId;
		},
		isCurrent: (loadId: number) => loadId === latestLoadId
	};
}

export type LaunchShowcaseChannelContextLoadSuccess = {
	ok: true;
	socialProviders: IntegrationCatalogItemProgrammerModel[];
	connectedChannels: ConnectedIntegrationProgrammerModel[];
};

export type LaunchShowcaseChannelContextLoadFailure = {
	ok: false;
	error: string;
	stale?: boolean;
};

export type LaunchShowcaseChannelContextLoadResult =
	| LaunchShowcaseChannelContextLoadSuccess
	| LaunchShowcaseChannelContextLoadFailure;

function filterReadyConnectedChannels(
	rows: ConnectedIntegrationProgrammerModel[]
): ConnectedIntegrationProgrammerModel[] {
	return rows.filter((row) => !row.disabled && !row.inBetweenSteps);
}

export function launchShowcaseChannelLoadErrorMessage(error: unknown): string {
	if (error instanceof DOMException && error.name === 'TimeoutError') {
		return 'Loading channels timed out. Check your connection and try again.';
	}
	if (error instanceof Error && error.name === 'AbortError') {
		return 'Loading channels was canceled. Try again.';
	}
	return userFacingApiErrorMessage(error, 'Could not load connected channels.');
}

/** Low-level load; use {@link runLaunchShowcaseChannelContextLoad} in UI for loading state. */
export async function loadLaunchShowcaseChannelContext(params: {
	organizationId: string | null | undefined;
	integrationsRepository: LaunchShowcaseChannelContextRepository;
	loadId: number;
	flight: LaunchShowcaseChannelContextFlight;
	options?: { timeoutMs?: number };
}): Promise<LaunchShowcaseChannelContextLoadResult> {
	const { organizationId, integrationsRepository, loadId, flight, options } = params;
	const orgId = organizationId?.trim() ?? '';

	if (!orgId) {
		if (!flight.isCurrent(loadId)) {
			return { ok: false, error: '', stale: true };
		}
		return { ok: true, socialProviders: [], connectedChannels: [] };
	}

	const readOptions: IntegrationsCatalogReadOptions = {
		timeoutMs: options?.timeoutMs ?? DEFAULT_LAUNCH_SHOWCASE_CHANNEL_LOAD_TIMEOUT_MS,
		throwOnError: true
	};

	try {
		const [catalog, connected] = await Promise.all([
			integrationsRepository.getCatalog(readOptions),
			integrationsRepository.listConnectedIntegrations(orgId, readOptions)
		]);
		if (!flight.isCurrent(loadId)) {
			return { ok: false, error: '', stale: true };
		}
		return {
			ok: true,
			socialProviders: catalog,
			connectedChannels: filterReadyConnectedChannels(connected)
		};
	} catch (error) {
		if (!flight.isCurrent(loadId)) {
			return { ok: false, error: '', stale: true };
		}
		return { ok: false, error: launchShowcaseChannelLoadErrorMessage(error) };
	}
}

export type RunLaunchShowcaseChannelContextLoadParams = {
	organizationId: string | null | undefined;
	integrationsRepository: LaunchShowcaseChannelContextRepository;
	flight: LaunchShowcaseChannelContextFlight;
	options?: { timeoutMs?: number };
	setLoading: (loading: boolean) => void;
	setLoadError: (error: string | null) => void;
	applySuccess: (payload: {
		socialProviders: IntegrationCatalogItemProgrammerModel[];
		connectedChannels: ConnectedIntegrationProgrammerModel[];
	}) => void;
};

/** Single-flight channel catalog + connected list load with loading/error bookkeeping. */
export async function runLaunchShowcaseChannelContextLoad(
	params: RunLaunchShowcaseChannelContextLoadParams
): Promise<void> {
	const loadId = params.flight.bump();
	params.setLoading(true);
	params.setLoadError(null);

	const orgId = params.organizationId?.trim() ?? '';
	if (!orgId) {
		params.applySuccess({ socialProviders: [], connectedChannels: [] });
		params.setLoading(false);
		return;
	}

	try {
		const result = await loadLaunchShowcaseChannelContext({
			organizationId: orgId,
			integrationsRepository: params.integrationsRepository,
			loadId,
			flight: params.flight,
			options: params.options
		});
		if (!result.ok) {
			if (result.stale) return;
			params.applySuccess({ socialProviders: [], connectedChannels: [] });
			params.setLoadError(result.error);
			return;
		}
		params.applySuccess({
			socialProviders: result.socialProviders,
			connectedChannels: result.connectedChannels
		});
	} finally {
		if (params.flight.isCurrent(loadId)) {
			params.setLoading(false);
		}
	}
}